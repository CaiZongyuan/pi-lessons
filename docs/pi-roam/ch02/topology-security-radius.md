---
title: "Topology, 55 MiB Workers, Zero-Cookie Auth, Secrets & Radius"
---

<div class="section-kicker">PI ROAM / CH 02 · TOPOLOGY, SECURITY & RADIUS</div>

# Topology, 55 MiB Workers, Zero-Cookie Auth, Secrets & Radius

---

Pi Roam splits a personal agent host into four cooperating layers—**Supervisor**, **Server**, **per-session 55 MiB Workers**, and the **Rust `pi-env` daemon**—bound together by zero-cookie browser authentication, out-of-band AES-256-GCM Secrets, fail-closed Device Policy, and zero-coupling Radius sharing.

## 1. Four-Layer Process Topology & `startCheck`

```text
[Browser / macOS & Windows Native Apps / Radius Shell]
   ├── WebSocket /chord (subprotocol: ["pi-roam", "pi.token.<token>"])  ──▶ Chord Link
   ├── WebSocket /x/pi.terminals/attach/:session/:terminal              ──▶ Dedicated PTY WS
   ├── Sandboxed <iframe> /x/pi.html-widgets/frame (opaque origin)      ──▶ postMessage bridge
   └── HTTP /_pi-roam/* (compat /_p4/*), /x/<plugin>/*
          │
          ▼
[Supervisor (supervisor.ts)] ──monitors──▶ [pi-roam Server (server.ts)]
   │  lock: <data>/supervisor.sock            │  lock: <data>/server.sock (Win: Named Pipe + HMAC)
   │  log:  <state>/logs/server.log           │  store: <data>/server/store.sqlite + search.sqlite
   │  fail: <state>/start.json                │  runs: Chord HTTP / ObservedPlugins / World
          │                                          │
          │                                          ▼  IPC Link + Session({ session }) admitRoute
          │                                 [Session Worker (worker.ts)] (1 per active session)
          │                                    ├── store: <data>/workers/<session>/store.sqlite
          │                                    ├── budget: <= 55 MiB USS (WORKER_V8_FLAGS)
          │                                    ├── runs: Durable Harness + SessionObjects
          │                                    └── thread: codemode-worker.ts (QuickJS WASI 64 MiB)
          │                                          │
          ▼                                          ▼
[pi-env Daemon (Rust)]  (local / SSH / Radius: persistent PTYs & remote files/commands)
```

### Supervisor Backoff & Pre-Restart Gate (`supervisor.ts`, `start-check.ts`)

`supervisor.ts` tracks whether the Server emitted IPC `{ kind: "listening", port }` to distinguish bad startup config from runtime crashes:
- Exit `0`: clean shutdown; Supervisor exits too.
- Exit `75` (`RESTART_EXIT`) after serving: **immediate restart** with no backoff.
- Crash after serving: exponential backoff `1s → 2s → 4s → … → 30s` (`FIRST_DELAY_MS = 1000`, `LONGEST_DELAY_MS = 30_000`), reset after `60s` (`SETTLED_MS`).
- Exit before ever serving: exits immediately and writes structured `<state>/start.json` (`config | policy | sources | plugins | port | other`) so bad config never boot-loops.
- Startup failure after a previous successful run: retries up to `TRIES = 5` (1/2/4/8/16s) and reports `FAILED_STARTS` to the next live instance.

Before any controlled restart, **`apps/roam/src/start-check.ts`** verifies: (1) Device Policy parses cleanly, (2) `package-lock.json` matches `node_modules/.package-lock.json`, (3) no workspace `dist/` is older than `src/`, (4) dry-runs of `bin.ts --version`, `worker.ts`, and `supervisor.ts` exit `0`, and (5) no files changed mid-check. If any step fails, **the running Server refuses to restart** and returns the exact remediation command.

### Keeping Every Session Worker Within `<= 55 MiB USS`

Per-session process isolation stays affordable on personal laptops thanks to **`WORKER_V8_FLAGS`** in **`apps/roam/src/install.ts:85-92`**:
- **`--liftoff-only`**: specifically disables V8's second-tier optimizing compilation for **WebAssembly (`undici`'s HTTP parser)**—not JavaScript—saving megabytes of compiled Wasm code per worker;
- `--optimize-for-size`, `--max-semi-space-size=4`, `--gc-memory-reducer-start-delay-ms=8000`, `--managed-zone-memory`;
- `--expose-gc`: lets `pi-images` immediately trigger GC after bursts like a 4000×3000 PNG (measured settling at ~35 MiB instead of 43–44 MiB).

Workers mount `<cache>/workers` compile cache and immediately delete `NODE_COMPILE_CACHE` from their environment so agent shell commands never pollute it, run with zero `esbuild` overhead, and self-stop on three timers: `SERVER_SILENCE_MS = 300_000`, **`IDLE_MS = 300_000`** (**`apps/roam/src/server.ts:316`**), and `FORCED_EXIT_MS = 3000`.

### Local Command Channel (`local-socket.ts`, `local-pipe.ts`)

CLI commands bypass HTTP over a private local channel:
- **POSIX (macOS / Linux)**: `0700` data dir with atomic temp-socket + `rename` onto `server.sock` (falling back to a short symlink in `DARWIN_USER_TEMP_DIR` or `$XDG_RUNTIME_DIR` if path length exceeds `MAX_SOCKET_PATH_BYTES`: 103 B macOS / 108 B Linux).
- **Windows**: Named pipe `\\.\pipe\pi-roam-<hash>` paired with a random `server.key` in `<data>`. The CLI sends a random nonce and **requires a valid HMAC proof from the Server** before sending any command (`unproven` otherwise), preventing local pipe-squatting attacks.

## 2. Zero-Cookie Token Auth, Secrets Vault & Two-Tier Policy

Because browser cookies isolate by host and **never by port**—turning any `localhost:3000` dev server into a CSRF/leak vector against `localhost:8799`—Pi Roam bans cookies completely:

1. **Per-tab token pinning**: Opaque tokens live in `localStorage` (`pi.sign-in`) and pin into each tab's `sessionStorage` (`pi-roam.page-sign-in`).
2. **WebSocket subprotocol auth**: `/chord` authenticates via `["pi-roam", "pi.token.<token>"]`; the Server echoes only `"pi-roam"`. Reconnects verify `GET /_pi-roam/signed-in` with `Authorization: Bearer <token>`, and `POST /_pi-roam/sign-out` closes only connections belonging to that sign-in via `SignInLinks`.
3. **Two 10-minute hash-only links vs. Collaborator Invite links**:
   - **2 single-use, 10-minute, hash-only links** (secret discarded after hashing):
     - **Owner link**: `/_pi-roam/sign-in/owner/` (one-shot owner sign-in on this machine).
     - **Device link**: `/_pi-roam/sign-in/link/` (`plugins/sign-in/device-link.ts:36`, `DEVICE_LINK_MS = 10 * 60_000`, binds another device for the same person).
   - **Collaborator Invite link** (`/_pi-roam/invite/#<id>.<secret>`, `src/things/invites.ts:48`): defaults to **7 days** (configurable **1 min–90 days**, **1 to unlimited uses**). The secret sits in the URL fragment `#` (never hitting HTTP logs/proxies), and unlike Owner/Device links, the server stores the **secret alongside its hash** so Share holders can re-copy the invite link later.

### Out-of-Band AES-256-GCM Secrets (`plugins/secrets/`)

Provider API keys and OAuth tokens are encrypted with **AES-256-GCM** in Server SQLite and bound to Thing lifecycles via `ThingRecords`/`ThingCleanups`. The master key lives **outside `<data>` and outside backups**:
- POSIX / file vault (`plugins/secrets/file-vault.ts:208`): **`<dirname(dataDir)>/.<basename(dataDir)>.secrets-key-<sha256(vault)>/key`** (single leading dot, dir `0700`, file `0600`).
- macOS: optional system Keychain via `security` CLI (read on demand, no resident plaintext copy) plus Crockford Base32 recovery key export.
- **Hard isolation**: Session Workers and Agent tools can **never** read plaintext Secrets; privileged Server capabilities inject credentials on their behalf.

### Device Policy (Fail-Closed) > Pi Config (`src/config/`)

| Layer | Platform Paths | Trust & Failure Semantics |
| --- | --- | --- |
| **Device Policy** | Linux `/etc/pi/<file>` + `<stem>.d/*.json`<br>macOS `/Library/Application Support/Pi/...` & managed prefs `com.earendil.pi`<br>Windows `HKLM\SOFTWARE\Policies\Pi\Policy` | Root/Admin owned; **fail-closed** (any parse error refuses startup) |
| **Pi Config** | `<config>/pi.json`, `mcp.json`, `models.json`, `keybindings.json` | User owned; Nix / `home-manager` read-only friendly (never `chmod`ed) |

Device Policy provides `policy.restrict` (`make`/`allow`/`deny` per Kind/Interface) and `policy.value` + `lock: true` on `Global` seeds—piercing every hide switch and Quiet Place, and enforced atomically inside SQLite `tx.check` via `checkLocks`.

## 3. Cross-Network Sharing via Radius (`pi-server.host.v6`)

Optional plugin `plugins/radius/` connects your local Pi to Radius using host protocol **`pi-server.host.v6`** (replacing `p2`'s v5) under two invariants (`apps/roam/docs/radius-sharing.md`):

1. **Pi Decides, Radius Mirrors**: Pi remains the sole authorization source of truth and pushes its full access table on change via `PUT /v1/servers/:id/access` (`{ users, admissions }`).
2. **Channel-Bound Sign-In**: Every relayed connection carries a cloud-verified channel identity (`owner`, `user`, `admission`, `joining` / `joiningUser`). Pi verifies that the `pi.token` principal strictly matches the channel identity—a stolen token cannot be replayed over any other Radius channel. Anonymous invite redemption attaches `x-radius-admit: <id>` on the single redemption response so Radius edge and Pi mint credentials atomically.

### Zero-Coupling Boundary: 3 Chord Registries + 1 Things Local Object

The base runtime and `plugins/sign-in` know nothing about Radius (enforced in CI by `apps/roam/test/radius-boundary.test.ts`). Decoupling runs through exactly four contracts:
- **3 Chord registries**: `PublicAddresses`, `PiRelays`, and `RelayedIdentities`;
- **1 Things-layer `local` object**: **`RolePersons`** (`apps/roam/src/things/contract.server.ts:1224`), a live World-backed object reporting the people holding roles under a workspace so `plugins/radius` can compute its mirrored access list.

> **Next:** [Chapter 3: Things Layer & The World Engine →](/pi-roam/ch03/things-and-world)

> Sources: `apps/roam/src/install.ts`, `supervisor.ts`, `start-check.ts`, `server.ts`, `worker.ts`, `local-socket.ts`, `local-pipe.ts`, `src/config/`, `src/things/invites.ts`, `src/things/contract.server.ts`, `plugins/sign-in/device-link.ts`, `plugins/secrets/file-vault.ts`, `plugins/radius/`, `apps/roam/test/radius-boundary.test.ts`
