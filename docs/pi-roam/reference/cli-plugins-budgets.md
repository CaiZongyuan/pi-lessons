---
title: "Reference: CLI, Paths, 44 Built-in Plugins, SDK & Budgets"
---

<div class="section-kicker">PI ROAM / REFERENCE · v1.11.0</div>

# Reference: CLI, Paths, 44 Built-in Plugins, SDK & Budgets

---

Complete operational reference for `@earendil-works/pi-roam@1.11.0` (commit `a6f957f279`). Runtime requires **Node.js `>= 26.15.1`**.

## 1. Complete `pi-roam` CLI & Global Flags (`apps/roam/src/bin.ts`)

| Command | Category | Behavior |
| --- | --- | --- |
| `pi-roam [start]` | Lifecycle | Starts Pi Roam under Supervisor (`--pi default` listens on `8799` by default; named Pis allocate free port `0` and persist it in `<data>/port.json`) |
| `pi-roam server` | Lifecycle | Runs Server in foreground without Supervisor (debugging or external service manager) |
| `pi-roam status` | Lifecycle | Queries status & port over local command channel (Unix socket / Win Named Pipe HMAC) |
| `pi-roam stop [--wait <s>]` | Lifecycle | Gracefully stops Server and active Workers |
| `pi-roam restart` | Lifecycle | Runs `startCheck` gate; on pass exits `75` (`RESTART_EXIT`) for immediate Supervisor restart |
| `pi-roam apply` | Lifecycle | Hot-reloads pending plugin/config changes through `PluginChanges` across Server → Workers → Clients |
| `pi-roam list [--json]` | Lifecycle | Lists configured/running Pi instances on this machine |
| `pi-roam paths [--json]` | Lifecycle | Prints resolved Config / Data / State / Cache directories |
| `pi-roam login [--radius \| --link]` | Auth & Ops | Signs into the Pi (starting it if stopped). `--radius`: sign Pi into Radius; `--link`: mints a **fresh 10-minute single-use Owner link** that opens on this machine (not a device link) |
| `pi-roam logout` | Auth & Ops | Signs the running Pi **out of Radius** (stopping Radius models, tools, machines & remote access); **local browsers signed in to the Pi stay signed in** |
| `pi-roam config [check] [--json]` | Auth & Ops | Prints merged Device Policy + Pi Config or validates configuration |
| `pi-roam restore [--from <dir> \| --radius] [--device <id>]` | Auth & Ops | Restores Server and session stores (requires Crockford Base32 recovery key for Secrets) |
| `pi-roam migrate [--dry-run]` | Auth & Ops | Runs forward-only data migrations (`--dry-run` previews) |
| `pi-roam plugin new <dir> --name ... --description ...` | Plugin Dev | Scaffolds a 3-facet plugin (`plugin.json`, `package.json`, facet entrypoints) |
| `pi-roam plugin check [<dir>] [--json]` | Plugin Dev | Validates manifest, import boundaries, and esbuild output |
| `pi-roam plugin off\|on <names...> [--only]` | Plugin Mgmt | Disables/enables plugins (subject to `BASE_REQUIRED` and policy locks) |
| `pi-roam plugin list [--json]` | Plugin Mgmt | Lists discovered plugins, roots, enabled state, and diagnostics |
| `pi-roam plugin install\|remove\|update\|retry\|check-updates\|sources` | Sources | Manages npm / Git / folder external plugin sources |

**Global flags**: `--pi <name>` (default `default`), `--dir <path>` (collapse all 4 directories into one folder), `--port <n>` (`8799` **only for `default` Pi**; named Pis default to `0`, priority: `--port` > `pi.json` > `<data>/port.json` > default), `--host <addr>` (`127.0.0.1`), `--public-host <name>`, `--json`, `--version`, `--help`.

## 2. Cross-Platform Directory Layout (`src/files.ts`, `packages/env/docs/paths.md`)

| Category | macOS | Linux (XDG) | Windows | Permissions & Agent Visibility |
| --- | --- | --- | --- | --- |
| **Config** | `~/.config/pi/server/<name>`<br>Shared plugins: `~/.config/pi/plugins/` | `$XDG_CONFIG_HOME/pi/server/<name>`<br>Shared plugins: `~/.config/pi/plugins/` | `%USERPROFILE%\.config\pi\server\<name>`<br>Shared plugins: `%USERPROFILE%\.config\pi\plugins\` | User-owned; **never `chmod`ed** (Nix/`home-manager` safe); **visible to Agents** for live plugin editing |
| **Data** | `~/Library/Application Support/Pi/pis/<name>` | `$XDG_DATA_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\pis\<name>` | `0700` private; in `MachineHost.hidden` (**hidden from Agents**) |
| **State** | `~/Library/Logs/Pi/pis/<name>` | `$XDG_STATE_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\logs\pis\<name>` | `0700` private; in `MachineHost.hidden` |
| **Cache** | `~/Library/Caches/Pi/pis/<name>` | `$XDG_CACHE_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\cache\pis\<name>` | `0700` private; safely purgeable |

> **Out-of-Band Secrets Key**: File-vault master keys live outside `<data>` and outside backups at **`<dirname(dataDir)>/.<basename(dataDir)>.secrets-key-<sha256(vault)>/key`** (single leading dot, `plugins/secrets/file-vault.ts:208`), or in macOS Keychain. `<data>/server/search.sqlite` is derived and excluded from backups.

## 3. SDK Exports (`@earendil-works/pi-roam/v1*`) & 44 Built-in Plugins

| Export Path | Facet | Bundling | Purpose |
| --- | --- | --- | --- |
| `@earendil-works/pi-roam/v1` | Shared | External singleton | Common schemas, Things IDs, `pi-schema` builders |
| `@earendil-works/pi-roam/v1/server` | `server` | External singleton | Things registration (`workspace`/`thing`/`interface`/`seed`/`keyed`/`kept`/`thingValue`), World admission |
| `@earendil-works/pi-roam/v1/worker` | `worker` | External singleton | `admitBySessionAccess`, Worker context, Harness hooks |
| `@earendil-works/pi-roam/v1/web` · `/v1/web/kit` | `web` | External singleton | `namedContext`, `componentOf`, Chrome hooks, `PageSlot`, `HeldStore`, Elanor UI kit |
| `@earendil-works/pi-roam/v1/testing`<br>`/v1/testing/component` · `/v1/testing/register` | Test harnesses only | **Never copied; refused to runtime facets** | `testServer`, component testing utilities, and global test hook registration (`PLUGIN_API_FILES`, `install.ts:144-148`) |
| `@earendil-works/pi-roam/v1/<plugin>`<br>`/v1/<facet>/<plugin>` | Matching facet | **Tracked copy (hot-reloads)** | Built-in plugin public contracts & UI tokens |

**All 44 Built-in Plugins (`apps/roam/plugins/`)**:
- **Base Required (6)**: `sign-in`, `chrome`, `things`, `host-bridge`, `control`, `runner`
- **Sessions & Agents (9)**: `sessions`, `harness`, `tools`, `model-tools`, `subagents`, `agent-to-agent`, `prompt`, `context`, `commands`
- **Models, Creds & Connectivity (8)**: `providers`, `auth`, `secrets`, `mcp`, `environments`, `ssh`, `shell-env`, `ports`
- **Coding & Rich Surfaces (11)**: `coding`, `home`, `layout`, `transcript`, `files`, `git`, `vcs`, `terminals`, `markdown-documents`, `html-widgets`, `canvas`
- **Search, Sharing & Polish (10)**: `search`, `mentions`, `docs`, `radius`, `public-address`, `backup`, `preferences`, `translations`, `onboarding`, `debug`

## 4. Hard Engineering Thresholds & Performance Budgets

| Subsystem | Constant / Metric | Value | Purpose |
| --- | --- | --- | --- |
| Session Worker | `WORKER_V8_FLAGS` (`install.ts:85-92`) | **`<= 55 MiB USS`** (`--liftoff-only` for undici WASM, `--expose-gc`) | Makes 1-process-per-session viable on personal hardware |
| Session Worker | `IDLE_MS` (`server.ts:316`) / `SERVER_SILENCE_MS` / `FORCED_EXIT_MS` | `5 min` / `5 min` / `3 s` | Idle sleep, orphan self-stop, forced exit |
| Code Mode | `CODEMODE_HEAP_BYTES` (`worker.ts:193-204`) | **`64 MiB`** QuickJS WASI thread | Bounds scripts; thread exits during human approval sleep |
| Wire v5 | Streamed token / 2,000-token reply | **23 B** (`binaryCodec`) vs 34 B (`textCodec`) vs ~98 B (JSON framing); **~196 KiB → ~45–46 KiB** | Compact Delta `"a"` streaming over cellular links |
| Wire v5 | Compression & untrusted limits (`part.ts:61`, `provider.ts:657,740`) | `> 16 KiB` raw deflate; untrusted `child` links reject compressed `call` args (`hold.params` rejected everywhere); **`16 MiB` wire / `64 MiB` decoded** | Stops decompression bombs from browsers/TUIs (trusted IPC uncapped) |
| Wire v5 | Flow windows (`state` / untrusted `call` / `event`) | **`K = 2`** / **`N = 10,000`** / **`32`** | Zero stale state buildup; state flushed before `result`/`error` |
| Chord Delta / Store | `PendingOps` collapse / `rows` chunks / `PROBES_PER_READ` (`skip.ts:34`) | **`10,000` ops** / **`100` rows/chunk** / **`8` probes** | Protects slow observers, avoids long locks & probe storms |
| Chord Hot Reload | `reloadDrainTimeout` / `unbound_long` (`host.ts:843-1185`) | **`5 s`** / **`5 s`** | Bounded `old: true` draining + instant `reload-cycle.ts` cycle break |
| HTML Widgets | `pi.state` / `pi.send` / `pi.presence` (`frame.ts:142-156`) | `1 MiB` / `64 KiB` / `10 Hz` | Bounded opaque-origin (`origin === "null"`) messaging |
| Terminals | `MAX_AGENT_TERMINALS` (`tools-object.ts:47`) / ring buffer / close codes | **`8` agent-opened** / **`4 MiB`** / `CLOSE_ACCESS = 4409`, `CLOSE_FORBIDDEN = 4403` | Caps agent spawns, survives restarts, distinguishes downgrade vs revoke |
| Transcript / Page Host | `KEEP_ROWS` / `STEP_ROWS` / `TRIM_PAST` / `BLOCK_LINES` / `HeldStore` | `30` / `10` / `100` / **`64`** (`code-colors.ts:50`) / **`30 s`** | Smooth long threads & flicker-free tab switching |

---

[Back to Pi Roam Home →](/pi-roam/) · [中文完整版 →](/zh-CN/pi-roam/)
