---
title: "Zero to Hero: From an 80-Line Server to One Pi per Person"
---

<div class="section-kicker">PI ROAM / 0.1 · ZERO TO HERO</div>

# Zero to Hero: From an 80-Line Server to One Pi per Person

---

If [Pi Agent](/pi-agent/) shows how a single-process agent turns prompts into tool calls, and [Pi Durable](/pi-durable/) shows how a single session survives an arbitrary `SIGKILL` without losing state, **Pi Roam** answers the next question:

**How do you turn dozens of long-lived, isolated, shareable, plugin-extensible agent sessions into a personal operating system—one Pi per person—that stays fast, secure, and live-editable on your own machine?**

At first glance, the answer feels deceptively easy: wrap your agent loop in an HTTP + WebSocket server, keep sessions in a `Map`, authenticate with a cookie, stream JSON deltas, spawn PTYs with `child_process`, and reload plugins with dynamic `import()`. That works for an afternoon with two browser tabs. Under real daily load, it shatters along **four concrete fault lines**—and every core primitive in Pi Roam (`v1.11.0`, commit `a6f957f279`) exists directly to repair one of them.

## Starting Point: 80 Lines of `mini-roam.ts`

```ts
// mini-roam.ts — clean on day 1, breaks in 4 distinct ways in production
import http from "node:http";
import { spawn } from "node:child_process";
import { WebSocketServer } from "ws";

type Session = {
  id: string;
  role: "admin" | "editor" | "viewer";
  messages: { role: string; text: string }[];
  pty?: ReturnType<typeof spawn>;
  pendingApproval?: (approved: boolean) => void; // Pins the call stack & heap while waiting for a human
};

const sessions = new Map<string, Session>();
const plugins = new Map<string, { onTool?: (name: string, args: unknown) => Promise<unknown> }>();
const secrets = { openaiKey: process.env.OPENAI_API_KEY! }; // Lives in the same heap as every session & tool

const server = http.createServer(async (req, res) => {
  // 1) Cookie auth: browsers scope cookies by host, NEVER by port on localhost!
  if (req.url === "/login") {
    res.setHeader("Set-Cookie", "pi_session=secret-owner-token; HttpOnly; Path=/");
    return res.end("ok");
  }
  if (!req.headers.cookie?.includes("pi_session=secret-owner-token")) {
    res.statusCode = 401;
    return res.end("unauthorized");
  }
  // 2) Serving agent-generated HTML on the same origin as the Pi UI
  if (req.url?.startsWith("/widget/")) {
    res.setHeader("Content-Type", "text/html");
    return res.end(renderAgentHtml(req.url)); // Same-origin XSS steals auth & APIs
  }
  // 3) Naive plugin reload: no staging, no rollback, tears active RPCs in half
  if (req.url === "/reload") {
    const mod = await import(`./plugins/custom.js?t=${Date.now()}`);
    plugins.set("custom", mod);
    return res.end("reloaded");
  }
  // 4) Sidebar listing forces every session object to stay resident in RAM
  res.end(JSON.stringify([...sessions.values()].map((s) => ({ id: s.id, n: s.messages.length }))));
});

const wss = new WebSocketServer({ server });
wss.on("connection", (ws, req) => {
  if (!req.headers.cookie?.includes("pi_session=secret-owner-token")) return ws.close(1008);
  ws.on("message", async (raw) => {
    const msg = JSON.parse(raw.toString());
    const s = sessions.get(msg.sessionId) ?? { id: msg.sessionId, role: "editor", messages: [] };
    sessions.set(s.id, s);

    if (msg.type === "open_pty") {
      // Child process dies whenever the Node server crashes or restarts
      s.pty = spawn("bash", ["-i"]);
      s.pty.stdout?.on("data", (buf) => ws.send(JSON.stringify({ type: "pty", data: buf.toString() })));
      return;
    }
    if (msg.type === "prompt") {
      // Check-then-write (TOCTOU) + agent inherits unrestricted access to global state
      const reply = { role: "assistant", text: "" };
      s.messages.push({ role: "user", text: msg.text }, reply);
      for await (const tok of streamModel(secrets.openaiKey, s.messages)) {
        reply.text += tok;
        // ~98 B JSON envelope per token (~196 KiB for 2,000 tokens), zero flow control
        ws.send(JSON.stringify({ type: "delta", sessionId: s.id, index: s.messages.length - 1, text: tok }));
      }
    }
    if (msg.type === "tool_call" && msg.needsApproval) {
      // Waiting 3 hours for approval holds RAM hostage and dies on restart
      const ok = await new Promise<boolean>((r) => (s.pendingApproval = r));
      if (ok) await plugins.get("custom")?.onTool?.(msg.name, msg.args);
    }
  });
});

server.listen(8799, "127.0.0.1");
```

Now run `mini-roam.ts` like a real user and watch four failure modes unfold one after another.

---

## Break #1: 50 Sessions + a 4000×3000 PNG OOM + Dead PTYs

### What Breaks

Two weeks in, you have 50 sessions in your sidebar. In Session #42, you drop five 4000×3000 PNG screenshots for review while Session #7 is 18 minutes into a Rust build inside an interactive terminal.

1. **Single-heap blast radius**: All 50 sessions and native image buffers share one V8 heap. V8 lingers on released native image instances, spikes memory, and OOM-kills the server—taking every other session down with it.
2. **Sidebar wake storm**: If you naively isolate sessions into child processes, rendering the sidebar wakes all 50 processes just to fetch titles and busy flags.
3. **PTYs die on every restart**: Restarting `mini-roam.ts` to upgrade code sends `SIGHUP` to every `spawn("bash")` child, killing running dev servers, editors, and builds.

### How Pi Roam Solves It

- **55 MiB USS Session Workers (`apps/roam/src/install.ts:85-92`, `src/worker.ts`)**:
  Each active session forks its own Worker process tuned with `WORKER_V8_FLAGS` (`install.ts:85-92`):
  - `--liftoff-only` specifically disables V8's second-tier optimizing compiler for **WebAssembly (`undici`'s HTTP parser)**—not JavaScript;
  - `--optimize-for-size`, `--max-semi-space-size=4`, `--gc-memory-reducer-start-delay-ms=8000`, and `--managed-zone-memory`;
  - `--expose-gc` lets `pi-images` immediately collect dropped image instances after a burst (measured settling back to ~35 MiB instead of 43–44 MiB after a 4000×3000 PNG).
  Each Worker stays **`<= 55 MiB USS`**, cannot connect to any other Worker (`admitRoute` in `src/server.ts:1273-1284`), and sleeps automatically after **`IDLE_MS = 300_000`** (5 minutes, `src/server.ts:316`).
- **Desired / Observed Split (`AgentKind` on the Server)**:
  Session metadata (`pi.sessions.agent`) lives in Server SQLite, split into **Desired** state (model, location, settings) and **Observed** state (busy flags, conversation summaries, `wakeAt`, guarded by `(ctx.incarnation, seq)`). Rendering 80 sidebar rows and searching `server/search.sqlite` wakes **0 Workers**.
- **Persistent PTYs via `pi-env hold`**:
  Terminals live inside the machine's Rust **`pi-env` daemon** (with a **4 MiB** output ring buffer), attached over a dedicated byte-stream WebSocket `/x/pi.terminals/attach/:session/:terminal`. Worker crashes, plugin reloads, and full Server restarts leave every running shell untouched.

---

## Break #2: Localhost Cookie Leak + 3G 196 KiB Stall + HTML Widget XSS

### What Breaks

You open an untrusted frontend demo on `localhost:3000` alongside Pi on `localhost:8799`, read a 2,000-token reply over cellular 3G on your phone, and ask the agent to generate an interactive HTML dashboard widget.

1. **Cross-port cookie leak**: Browser cookies isolate by host, **not by port**—`localhost:3000` shares cookie scope with `localhost:8799`.
2. **196 KiB streaming stall**: Wrapping every token in a JSON envelope (~98 B/token) inflates a **2,000-token reply to ~196 KiB**. Without per-origin ACK flow control, a 10-second mobile stall piles thousands of stale frames into socket buffers.
3. **Same-origin widget XSS**: Serving agent-written HTML on the Pi's origin (or inside an `allow-same-origin` iframe) hands any script full access to your auth tokens and backend APIs.

### How Pi Roam Solves It

- **Zero-Cookie WebSocket Subprotocol Auth (`src/app.ts`, `plugins/sign-in/`)**:
  Pi Roam uses **zero cookies**. Opaque tokens live in `localStorage` (pinned per tab in `sessionStorage`) and travel on `/chord` via the WebSocket subprotocol `["pi-roam", "pi.token.<token>"]` (the server echoes only `"pi-roam"`). Sign-in and device linking use **two 10-minute, single-use, hash-only links** (Owner and Device links). AES-256-GCM Secrets store their master key outside `<data>` at `<dirname(dataDir)>/.<basename(dataDir)>.secrets-key-<sha256(vault)>/key` (`plugins/secrets/file-vault.ts:208`) or macOS Keychain, completely unreachable from Workers and Agents.
- **Wire v5 `K = 2` Flow Control & 23 B Binary Tokens (`packages/chord/src/link/binary.ts`, `remote/provider.ts`)**:
  Pairing Chord's Delta **`"a"`** (string append) op with sorted member indices shrinks a single streamed token to **23 B** in `binaryCodec` (vs **34 B** in `textCodec` and **~98 B** with full JSON framing), cutting a **2,000-token reply from ~196 KiB down to ~45–46 KiB**. Each `(link, origin)` enforces a **`K = 2`** ACK-clocked state window: excess updates coalesce in `PendingOps` (collapsing to `[["r", newest]]` past 10,000 ops), and `result`/`error` replies always flush pending state first. To stop decompression bombs, **untrusted `child` links (`role === "child"`, browser/TUI)** reject inbound compressed `call` arguments (`DeflatedPart`), `hold.params` are rejected compressed on all links, and untrusted links cap parts at **`16 MiB` wire / `64 MiB` decoded** (`packages/chord/src/link/part.ts:61`).
- **Opaque-Origin Sandboxed `<iframe>` (`plugins/html-widgets/frame.ts:142-156`)**:
  `FRAME_CSP` sets `sandbox allow-scripts allow-modals` and **deliberately omits `allow-same-origin`**, isolating every widget in an opaque origin (`origin === "null"`). A two-stage `postMessage` bridge exposes only bounded `pi.state` (1 MiB), `pi.presence` (10 Hz), and `pi.send` (64 KiB).

---

## Break #3: Live Plugin Edit Crashes the Server and Wipes Unsent Drafts

### What Breaks

Mid-conversation, you ask the agent to tweak a custom plugin in `~/.config/pi/plugins/`. With naive `import()`:
- A schema typo throws halfway through initialization, leaving half-mutated singletons and crashing active sessions.
- In-flight tool RPCs break mid-call.
- The browser forces a hard `location.reload()`, destroying your half-typed prompt draft, pane layout, and scroll position.

### How Pi Roam Solves It

- **The Factory Principle (`packages/chord/docs/design.md` §6)**:
  Every plugin `setup` and object factory must be **strictly synchronous and declarative** (async I/O lives in `self.open` and `self.job`). Because factories have zero side effects, Chord can dry-run the entire affected object graph before touching live state.
- **4-Phase `host.reload` + Closure Rollback (`packages/chord/src/host/host.ts:843-1185`, `staging.ts`, `old-work.ts`, `reload-cycle.ts`)**:
  1. **Load**: Evaluate updated facets independently; broken builds stay isolated while old code keeps running.
  2. **Synchronous Staging**: Dry-run affected factories with a recording `self`. Under the **Closure Rule**, if plugin A fails staging and reverts, any simultaneously updated plugin B whose recorded dependencies conflict with old A also rolls back cleanly, while unrelated plugin C still upgrades.
  3. **Atomic Commit**: Swap served contracts, registries, and contributions in one atomic batch.
  4. **Per-Object Fates & Old-Work Drain**: Live objects transition to `restarted`—old attempts finish in-flight `old: true` RPCs (up to `reloadDrainTimeout = 5s`, with `reload-cycle.ts` immediately breaking self-waiting deadlocks via `unavailable/reload_cycle`) before sealing and handing off to the successor.
- **Copy-Boundary Contracts & `BaseRecords` Gate**:
  Built-in plugin contracts (`@earendil-works/pi-roam/v1/<plugin>`, `PLUGIN_API_FILES` at `src/install.ts:144-148`) are copied and tracked into consumers so contract edits hot-reload without restarting the Server. If `BaseRecords` detects edits to `apps/roam/src/` base files, `apply` sets `restartNeeded`, holds back web bundles to prevent client/base skew, and requires `startCheck` + `restart`.
- **Zero-Refresh Browser Swap (`RemountAtApplies` + `HeldStore` 30s)**:
  When new web bundles apply, `RemountAtApplies` cleanly remounts React **without `location.reload()`**, preserving URL/history, live Chord holds in `HeldStore` (kept warm 30s across unmounts), scroll positions, and unsent drafts in `PageSlot`.

Inject staging throws, slow calls (> 5s), or base `src/` edits below to trace all four reload phases live:

<LiveLab id="R.1" />

---

## Break #4: Confused Deputy + TOCTOU Race + 3-Hour Approval Hang

### What Breaks

You share a project workspace with a teammate and let a session agent help refactor it:
1. **Confused deputy**: The session's agent is `Editor` of its own session. Following workspace inheritance up to `Project` or `Global`, it mutates shared team docs or global settings—yet if you block all inherited access, human session `Editor`s lose the ability to use `Global` execution machines.
2. **TOCTOU & existence oracle**: Checking permissions before writing to SQLite opens a race window where a revoked user's write slips through, and returning `404` vs `403` lets guests enumerate private workspace IDs.
3. **3-hour approval wait**: A Code Mode script reads 15 files and hits a gated write requiring human approval. You tap Approve from your phone three hours later; `mini-roam` either wasted RAM for three hours or lost the whole script on restart.

### How Pi Roam Solves It

- **Things Inheritance + World Zero-SQL `tx.check` (`apps/roam/src/things/`)**:
  `ThingsStore` runs all permission and policy-lock checks (`checkLocks`) inside Chord's synchronous **`tx.check((read) => ...)`**—reading committed cache tables plus the current commit group's uncommitted overlay in phase 1 of the SQLite commit. `World` mirrors commits via `subscribeCommit` for **0-SQL admission** (`Gives`) and a **zero existence oracle** (missing, hidden, and unauthorized all return the identical `denied`).
- **Rule (c) Cap (`thing-rung.ts:41-50`) vs `here: true` (`rules.ts:147-156`) & Auto-`Private` Elevation (`elevations.ts:53-57`)**:
  - **Rule (c)** caps a descendant `Editor` (whether human or session agent) down to **`Participant`** when accessing an ancestor Thing, protecting `Project`/`Global` assets while preserving any higher home role the caller already has at the ancestor.
  - **`here: true`** (`ticksThrough`) evaluates specific ticks against the caller's uncapped role at the *descendant* workspace: `Machine.use` (`for: "people", atLeast: editor, here: true`) lets human Project/Session `Editor`s use Global machines, while `Machine.work` (`for: "agents", atLeast: viewer`) lets agents work on inherited machines naturally.
  - **Agent elevation safety**: When an agent requests temporary elevation via **`pi__things__workspace__ask_elevation`** above/outside its session, `elevations.ts:53-57` atomically marks that session **`Private`** so other collaborators cannot piggyback on the elevated agent.
- **Code Mode 64 MiB QuickJS Durable Parking (`plugins/harness/codemode.ts`, `src/worker.ts:193-204`)**:
  When a script inside the 64 MiB QuickJS WASI thread hits a `beforeTool` approval gate, pending calls park in Durable `sleeping` state—**the QuickJS thread exits immediately, and the entire Session Worker can idle-sleep**. Three hours later, approving fires `RequestSettled`, wakes the Worker, and deterministically replays the script: the first 15 `tools.read` calls replay instantaneously from the durable journal without re-running, and execution resumes cleanly at the approved line.
- **Radius `pi-server.host.v6` Remote Access (`plugins/radius/`)**:
  Your phone approves remotely without exposing public ports or uploading API keys: **Pi decides, Radius mirrors** (`PUT /v1/servers/:id/access`), and every relayed connection enforces **channel-bound sign-in** (`owner`, `user`, `admission`, `joining`/`joiningUser`) so a stolen token cannot be replayed over a different channel.

Experiment with workspace inheritance, Private fences, Device Policy locks, Rule (c) capping, and `here: true` ticks below:

<LiveLab id="R.2" />

---

## Failure → Primitive → Chapter & Lab Map

| Real-World Break | Pi Roam Primitive | Deep-Dive Chapter & Lab |
| --- | --- | --- |
| **#1 · 50 sessions + PNG OOM + dead PTYs** | `<= 55 MiB USS` Workers (`WORKER_V8_FLAGS`, `--liftoff-only` for undici WASM, `IDLE_MS = 300_000`) · Server `AgentKind` Desired/Observed split · `pi-env hold` Rust daemon PTYs (4 MiB ring buffer) | [Ch 2: Topology & 55 MiB Workers](/pi-roam/ch02/topology-security-radius) · [Ch 4: Sessions & Workers](/pi-roam/ch04/sessions-harness-codemode) · [Ch 6: Terminals (LAB R.3)](/pi-roam/ch06/apps-widgets-terminals) |
| **#2 · Localhost cookie leak + 196 KiB stall + Widget XSS** | Zero-cookie WS subprotocol `pi.token.<token>` · Wire v5 `K = 2` + Delta `"a"` 23 B tokens (196 KiB → 45–46 KiB for 2,000 tokens) + untrusted `child` link compression ban · Opaque-origin `<iframe>` (no `allow-same-origin`) | [Ch 1: Chord Runtime](/pi-roam/ch01/chord-runtime) · [Ch 2: Zero-Cookie Auth & Secrets](/pi-roam/ch02/topology-security-radius) · [Ch 6: HTML Widgets (LAB R.3)](/pi-roam/ch06/apps-widgets-terminals) |
| **#3 · Live plugin edit crashes Server & loses drafts** | Synchronous Factory Principle · 4-phase `host.reload` + closure rollback + `old: true` 5s drain (`reload-cycle.ts`) · Copy-boundary `/v1/<plugin>` · `BaseRecords` `restartNeeded` · `RemountAtApplies` + `HeldStore` 30s | [Ch 1: Chord Runtime (LAB R.1)](/pi-roam/ch01/chord-runtime) · [Ch 5: Plugins & Apply Loop](/pi-roam/ch05/plugins-and-apply) |
| **#4 · Confused deputy + TOCTOU + 3-hour approval wait** | Things tree + World 0-SQL `tx.check` + zero existence oracle · `Rule (c)` vs `here: true` · Auto-`Private` agent elevation · 64 MiB QuickJS durable parking (`RequestSettled`) · Radius `host.v6` channel binding | [Ch 2: Radius Sharing](/pi-roam/ch02/topology-security-radius) · [Ch 3: Things & World (LAB R.2)](/pi-roam/ch03/things-and-world) · [Ch 4: Harness & Code Mode (LAB R.4)](/pi-roam/ch04/sessions-harness-codemode) |

Ready to open the engine hood? Continue to [Chapter 1: Chord Runtime Foundation](/pi-roam/ch01/chord-runtime).
