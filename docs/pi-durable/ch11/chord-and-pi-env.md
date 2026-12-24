---
title: "Ch 11 · Chord v2 Integration & Rust @earendil-works/pi-env Daemon"
---

<div class="section-kicker">PI DURABLE · CH 11 · CHORD v2 & PI-ENV DAEMON</div>

# Ch 11: Chord v2 Integration & Rust `@earendil-works/pi-env` Daemon

## Watch It Break: Taking a Durable Engine Beyond One Local Process

Your Durable engine now survives arbitrary `SIGKILL`s on SQLite. Now try using it as the backbone of a real multi-machine personal platform ([Pi Roam](/pi-roam/)):

1. **Duplicate state & split transactions**: Your platform has live UI/workspace objects in Chord v2 *and* conversations in Pi Durable. If they write to separate SQLite databases with separate sync logs, plugin reloads race against running tasks and backups split across two inconsistent snapshots.
2. **Fragile remote execution**: Running tools over ad-hoc `ssh host "bash -c ..."` dies the instant Wi-Fi blips, drops remote dev servers and `vim` PTYs on restart, leaks orphan grandchild processes on Windows, and cannot reach private internal HTTP/stdio MCP servers behind a corporate NAT without opening inbound ports!

Pi `v1.11.0` solves both halves cleanly via **3 sharp Chord v2 integration seams** and an **18,480-line Rust `@earendil-works/pi-env` daemon**.

---

## 1. Three Chord v2 Integration Seams

In `v1.11.0`, `@earendil-works/chord` grew >10× (to **85,749 LOC**) into a full live-object, delta-store, and 4-phase hot-reload runtime. Rather than tangling internals, `pi-durable` meets Chord v2 along **three explicit seams** (plus shared utility subpaths `@earendil-works/chord/{context,delta,output,sqlite,telemetry-sqlite}`):

| Seam | Source File | Exact Mechanism |
| --- | --- | --- |
| **1. `StoreStorage`** | `packages/durable/src/storage/store/storage.ts` | Claims an exclusive `owner` namespace inside `ChordStore` for all Durable tables (`Conversations`, `Entries`, `EntryHeads`, `RecordIds`, `Submissions`, `Tasks`, documents). Maps Durable Group Commits straight into **`ChordStore.commitSeries(...)`** (one unified SQLite txn + Outbox log!) and wires `Storage.publishing()` into Chord's `batch.within(...)` so all watching Chord objects update in one atomic publication batch. |
| **2. `registryReader()`** | `packages/durable/src/harness/registry-reader.ts` | Adapts Chord's reactive `RegistryValue<RegistrySnapshot>` into Durable's `RegistryReader` (`snapshot()` + synchronous `subscribe()`). The moment Chord finishes a 4-phase plugin hot reload, Durable Harness adopts the new tools, hooks, and prompt sections inside the exact same host batch. |
| **3. `Observer<T>` Bridge** | `packages/durable/src/harness/` + `@earendil-works/chord/watch` | Synchronous `observeDoc` / `observeConversation` / `observeTaskGraph` / `observeCommits` feed Chord's `self.follow` / `whileFollowed` directly with **zero double buffering**, sharing the exact 10,000-op `PendingOps` coalescer and emitting immediate `failed` termination if the underlying Session closes. |

---

## 2. Rust `@earendil-works/pi-env` Daemon (`18,480` Rust LOC + `3,591` TS LOC)

`@earendil-works/pi-env` (`packages/env/daemon/src/`, 53 Rust files) replaces fragile shell-over-SSH plumbing with a single self-deploying cross-platform Rust binary supporting three `ExecutionEnv` clients:
- **`RemoteExecutionEnv`**: Talks over SSH (`connectSsh` with SHA-256 auto-deploy, strict `knownHostsFile`, `controlPath`) or a Radius relay transport to remote `pi-env serve`.
- **`LocalExecutionEnv`**: Pairs local `NodeExecutionEnv` with local `pi-env` for Rust-speed `.gitignore`-aware `listFiles()` (`ignore` crate) and millisecond fuzzy `openFileSearch()` (`nucleo-matcher`).
- **`DaemonCommandsExecutionEnv`** (`v1.11.0`): Routes local files through Node while executing all child commands inside local `pi-env` — **strongly recommended on Windows** so Windows Job Objects prevent orphan grandchild leaks.

### Binary Framing v1 (`packages/env/docs/protocol.md`)
1. **Sync handshake**: Daemon prints `PI-ENV <token>\n` so the client discards arbitrary `.bashrc` / MOTD banner noise before binary framing starts.
2. **13-byte big-endian frame header** (16 MiB max frame):
   ```text
   | u32 length | u8 type (1=req, 2=res, 3=err, 4=evt, 5=cancel, 6=ping) | u32 id | u32 jsonLen | UTF-8 JSON | raw payload |
   ```
3. **Priority scheduling & liveness watchdog**: Control responses, errors, pings, and `watch` events **preempt** bulk stdout; payloads >64 KiB yield behind output; 4 MiB per-stream backpressure; **5 s ping / 30 s silence self-kill** prevents remote zombie daemons after network cuts.
4. **Feature negotiation (`hello.features`)**: Dynamically advertises `listFiles`, `process`, `fsyncdir`, `search`, `pty`, `keptPty`, `forwards`, `http`, plus `hello.exe` and `hello.dataHome`.

### The `serve` / `agent` / `http` Feature Split & Core Capabilities

| Subcommand / Mode | What It Runs | Critical Engineering Details |
| --- | --- | --- |
| **`pi-env serve --token <hex>`** | Primary multiplexed RPC daemon (FS, `fsyncdir`, `nucleo-matcher` search, `exec`, `openProcess`, PTYs) | Linux kills full process groups via `pidfd`; **Windows** uses **`PI_BASH_COMMAND`** env transport (avoiding 8 KB `argv` limits), **Windows Job Objects** (zero orphan grandchildren), and embedded **Microsoft ConPTY** (`conpty.dll` + `OpenConsole.exe` unpacked on first use to `conpty-<hash>` in Tools). `openProcess()` plugs directly into `pi-mcp`'s `PipeTransport` for remote stdio MCP! |
| **`pi-env hold`** | Detached keeper process for persistent interactive PTYs (`keep: true`) | Maintains a **4 MiB circular output ring buffer** surviving disconnects, server restarts, and worker kills (`ptyAttach` / `ptyList` / `ptyClose`). |
| **`pi-env http --token <hex>`** | Local/remote HTTP carrier (`openHttp()` / `connectionFetch()`) | 1 MiB `httpCredit` flow control, 64-slot keep-alive pool, and OS root CA store — lets local agents and MCP OAuth transparently call private internal APIs on the remote machine without manual SSH tunnels. |
| **`pi-env agent`** (`install \| enroll \| status \| uninstall \| paths`) | Outbound **Radius reverse relay** (`pi-server.host.v5`) | **Zero open inbound ports, zero SSH required!** Maintains a persistent outbound WebSocket over `rustls` + `aws-lc-rs` with hybrid post-quantum key exchange **`X25519MLKEM768`**, multiplexing environment channels and public/private HTTP+WS port forwards; natively managed by `systemd-user` / `launchd` / `schtasks` / `termux`. |

---

## 3. Hardcoded Non-XDG Linux Paths (`packages/env/docs/paths.md`)

> **Key Invariant (Why `pi-env` Deliberately Ignores `$XDG_*` on Linux!)**
> While **Pi Roam** respects `$XDG_CONFIG_HOME`, `$XDG_DATA_HOME`, `$XDG_STATE_HOME`, and `$XDG_CACHE_HOME` on Linux, **`pi-env` explicitly reads NO `XDG_*` variables on Linux**!
> Its Linux paths are **always** hardcoded relative to `$HOME`:
> - Data (enrollment, credentials, installed binary): **`~/.local/share/pi/env`**
> - State (`agent.log`, `status.json`): **`~/.local/state/pi/env`**
> - Deployed SSH binaries (`pi-env-<hash>`): **`~/.local/share/pi/tools`**
> - Uploads (`uploads/<session>`): **`~/.local/share/pi/uploads/<session>`**
>
> **Why?** Because `pi-env` commands are invoked from interactive login shells, non-interactive `ssh host command` sessions, `cron`, and `systemd-user` service managers — which routinely set different `XDG_*` variables (or none at all!). Hardcoding relative to `$HOME` guarantees every invocation finds the **exact same machine enrollment** (instead of accidentally re-enrolling in one shell and failing to uninstall in another). *(On Windows, `%LOCALAPPDATA%\Pi\{env,logs\env,tools,uploads}` IS consistent across every process of a user, so `LOCALAPPDATA` is respected; on macOS, `~/Library/Application Support/Pi/{env,tools,uploads}` and `~/Library/Logs/Pi/env` are always used.)*

---

## Try Breaking This

1. **Why 30-second self-kill on `pi-env serve` but NOT on `pi-env hold`?**: If a laptop loses Wi-Fi for 2 minutes during an SSH session, what happens to the ephemeral `pi-env serve` process vs. the detached `pi-env hold` PTY holding your running `pnpm dev` server?
2. **Test the non-XDG Linux rule**: Suppose you run `XDG_DATA_HOME=/tmp/alt pi-env enroll` on a Linux box. Where does `pi-env` write its enrollment files, and what happens if you run `pi-env paths`?
3. **Complete the 3-Book Arc**: You now have single-agent loops ([Book 01 · Pi Agent](/pi-agent/)), crash-safe durable state + remote Rust execution (Book 02 · Pi Durable), and Chord v2 integration. Continue to **[Book 03 · Pi Roam](/pi-roam/)** to see how all of them assemble into a 44-plugin, 55 MiB-worker personal agentic OS!

> **Sources**: `packages/durable/src/storage/store/storage.ts`, `packages/durable/src/harness/registry-reader.ts`, `packages/env/docs/{protocol,http,agent,paths}.md`, `packages/env/src/index.ts`, `packages/env/daemon/src/`.
