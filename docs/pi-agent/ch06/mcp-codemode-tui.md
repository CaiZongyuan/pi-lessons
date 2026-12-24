---
title: "Ch 06 · MCP 2026-07-28, Codemode api() & pi-tui"
---

<div class="section-kicker">PI AGENT · CH 06 · MCP, CODEMODE & TUI</div>

# Ch 06: MCP `2026-07-28`, Codemode `api()` & `pi-tui`

## Watch It Break: Three Integration Bottlenecks at Scale

Connect Mini-Pi to real developer infrastructure — 6 MCP servers totaling 140 tools, multi-step API aggregations, and a 50,000-line streaming terminal session — and three walls appear immediately:

1. **Context drowning & stateful MCP drops**: Dumping 140 raw MCP JSON Schemas into every prompt burns 35,000+ input tokens before the user types a word, and legacy stateful MCP sessions break behind stateless HTTP load balancers.
2. **Ping-pong tool latency**: Filtering 50 GitHub issues and posting 3 comments via individual LLM tool turns takes 53 sequential model round-trips instead of one 12-line script.
3. **Terminal CPU pegs**: Re-rendering a 50,000-line scrollback buffer and re-wrapping a 1,000-line editor on every 10 ms SSE token peg a CPU core and stutter keystrokes.

Pi `v1.11.0` solves these across three focused packages: `@earendil-works/pi-mcp` (5,430 LOC), `@earendil-works/pi-codemode` (3,965 LOC), and `@earendil-works/pi-tui` (18,805 LOC).

---

## 1. `@earendil-works/pi-mcp`: Stateless `2026-07-28`, `PipeTransport` & Two-Half `/oauth`

| Capability | `v1.11.0` Mechanism | Problem Solved |
| --- | --- | --- |
| **Stateless MCP `2026-07-28`** | Automatically falls back from stateful `initialize` to **`server/discover`** (`packages/mcp/src/`) | Works cleanly behind serverless gateways and load balancers with zero server-side session affinity. |
| **`PipeTransport`** | Speaks JSON-RPC over arbitrary bidirectional byte streams (plugs directly into `pi-env`'s `openProcess()`) | Runs stdio MCP servers *on a remote Linux/SSH/Radius machine* without opening extra ports. |
| **Two-half `/oauth` (`@earendil-works/pi-mcp/oauth`)** | Splits OAuth login into start (redirect URL + PKCE state) and callback completion, supporting custom `fetch` (including `pi-env`'s `connectionFetch()`) | Enables browser/web/remote OAuth against private internal MCP servers. |
| **Pending namespaces (`mcp__<server>`)** | Integrates with `pi.registerPendingNamespace("mcp__<server>", readyPromise)` (`v1.10.0`) | Slow MCP servers connect in the background without blocking startup; Codemode calls to `mcp__<server>` cleanly wait until ready. |
| **Config schema (`/config-schema`)** | Dedicated `@earendil-works/pi-mcp/config-schema` entrypoint | Shared validation across `coding-agent` and `Pi Roam`. |

---

## 2. `@earendil-works/pi-codemode`: QuickJS Dual Boundary, `inlineBudget = 0` & `api()`

Instead of forcing the model to ping-pong through 140 tool schemas, **Codemode** gives the model a single script-execution tool running inside an isolated **QuickJS** worker pool:

- **Dual Execution Boundary**: JavaScript logic, loops, filters, and temporary variables live **strictly inside QuickJS private memory** (no filesystem, no `process.env`, no raw network). Host side effects happen **only** by awaiting explicitly bridged host tools (`await tools.github.listIssues(...)`), each still guarded by host schema validation and `beforeToolCall` hooks!
- **`inlineBudget = 0` + `api()` Discovery (`@earendil-works/pi-codemode/discovery`)**: Rather than inlining full TypeScript declarations for every MCP tool into the system prompt (`inlineBudget = 0` keeps prompt overhead near zero), Codemode exposes a lightweight **`api()`** discovery helper that shrinks tool-description volume to roughly **1/3** and lets the model inspect only the namespaces/signatures it actually needs on demand.
- **Deterministic `sandbox.start()`**: Separates script setup from async host-call resumption so durable runtimes ([Pi Durable](/pi-durable/) and [Pi Roam](/pi-roam/)) can park a running QuickJS script while an approval tool sleeps, terminate the worker thread, and replay deterministically from its journal on wake!
- **Bounded Worker Pool**: `PI_CODEMODE_MAX_WORKERS = 2` caps concurrent QuickJS worker isolates by default so heavy tool scripts cannot starve the host event loop.
- **Zero-Node Subpaths**: Ships `/portable` (browser/edge-safe) and `/cloudflare` (Cloudflare Durable Objects sandbox).

### Interactive Lab: Codemode Dual Boundary (`LAB 6.4`)

Watch how variables and control flow stay trapped inside QuickJS while bridged `await tools.*()` calls cross into the host's permission and hook boundary:

<LiveLab id="6.4" />

---

## 3. `@earendil-works/pi-tui`: Cached Diff Rendering, Adaptive Pacing & OSC 7501/7577

`pi-tui` renders rich interactive coding sessions directly in the user's terminal without sacrificing native scrollback or burning CPU during fast token streams:

| Optimization / Protocol | `v1.11.0` Implementation | Measured Impact |
| --- | --- | --- |
| **`readonly string[]` Render Cache** | `Component.render()` returns cached immutable `readonly string[]` slices; `TuiMainScreen` caches off-screen lines | 50,000-line redraw drops from **57 ms → 8 ms** and saves **~40 MB** of allocations |
| **Adaptive Frame Pacing `[16ms, 100ms]`** | Computes frame interval as `2×` the median of the last 5 render frames, clamped to **`[16ms, 100ms]`** | Smooth 60 fps when fast, automatically backs off to 10 fps on massive diffs — keeping streaming CPU under half a core |
| **Incremental `Editor` Layout** | Re-wraps only modified paragraphs/lines on cursor movement and edits | Moving the cursor up inside a 1,000-line prompt drops from **365 ms → 0.5 ms** |
| **OSC 7501 Program Status** | `packages/tui/src/program-status.ts`: `\x1b]7501;state=...:app=...:kind=...:msg=...\x1b\\` across 6 states: **`idle \| working \| blocked \| done \| error \| clear`** (with `blocked` kinds `permission \| question \| auth`) | Terminal tabs/status bars natively show when Pi is working, blocked waiting for approval, done, or errored (detected via `OSC 7501;?` query or `PI_PROGRAM_STATUS=1`) |
| **OSC 7577 Session Resume** | Emits opaque resume tokens preserving restricted flags (`--agent-dir`, `--tools`, `--no-extensions`) | Supporting terminals can seamlessly restore an interrupted Pi session with identical isolation flags |

> **Footgun**
> `TuiMainScreen` explicitly strips **OSC 133** shell-prompt markers (`packages/tui/src/tui-main-screen.ts:233`) from tool output, because modern terminals interpret `OSC 133;A` as a new shell prompt — which prematurely clears your active **OSC 7501** program status!

### Interactive Lab: `TuiMainScreen` vs. `TuiAltScreen` Diff Renderer (`LAB 6.6`)

Compare main-screen scrollback rendering against alt-screen full-frame diffs, inject wide CJK/emoji lines, and watch minimal ANSI delta patches:

<LiveLab id="6.6" />

---

## Try Breaking This

1. **Try escaping QuickJS**: In `LAB 6.4`, attempt to read `process.env.ANTHROPIC_API_KEY` or `fs.readFileSync()` directly inside the Codemode script. Why does every side effect *have* to cross an explicit `await tools.*()` bridge?
2. **Direct call to a Codemode-hidden tool**: Suppose `inlineBudget = 0` hides `github_list_issues` from top-level tool declarations so it's only reachable via Codemode `api()`. If the model hallucinates a direct `toolCall("github_list_issues")`, which `v1.11.0` hook rescues the turn? (See `directCallError` in [Ch 05](/pi-agent/ch05/config-trust-extensions).)
3. **Why clamp adaptive pacing at `[16ms, 100ms]`?**: What happens if the upper clamp is removed (e.g., `2000ms`), or if the lower clamp drops to `0ms` during a 300-tokens/sec Groq stream?

**Next**: [Ch 07 · Security Boundaries, `pi-telemetry` Producers & Evals →](/pi-agent/ch07/security-telemetry)

> **Sources**: `packages/mcp/src/`, `packages/codemode/src/discovery.ts`, `packages/tui/src/{tui-main-screen,program-status}.ts`, `packages/coding-agent/src/modes/interactive/program-status-reporter.ts`.
