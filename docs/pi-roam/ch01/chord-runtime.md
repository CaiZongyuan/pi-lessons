---
title: "Chord v2 Kernel, Delta, SQLite tx.check, Wire v5 & Hot Reload"
---

<div class="section-kicker">PI ROAM / CH 01 · CHORD RUNTIME</div>

# Chord v2 Kernel, Delta, SQLite `tx.check`, Wire v5 & Hot Reload

---

Pi Roam runs across at least three long-lived environments simultaneously: one `Server` process, multiple per-session `Worker` processes, and multiple `Browser` / native desktop windows. **`@earendil-works/chord`** (`packages/chord/src/`) unifies them under a single **cross-process live-object runtime** so 44 plugins never hand-roll HTTP routes, WebSocket reconnects, diffing, access checks, or reload teardown.

## 1. Contracts, the Factory Principle & Object Lifecycle

Every boundary in Chord is declared with zero-`eval` runtime JSON Schemas from `@earendil-works/pi-schema` (`packages/chord/src/contracts/`):

- **`hostKind(name, params?)`**: Addressable host types. Pi Roam declares exactly two remote host addresses: `Server()` and `Session({ session })`.
- **`local(name, def)`**: Same-host object contract. Parameterless locals are host-lifetime singletons activated on `host.load` (owning persistent docs/tables and contributing to registries); parameterized locals are ref-counted.
- **`remote(name, def)`**: Cross-process / network object contract bound to a `hostAddress`, uniquely addressed and ref-counted by `(type, params, principalKey)`.

Contracts declare `version`, flat scalar `params`, state members (plain state, demand-driven `listOf`/`whileFollowed`, SQL `queries`, in-memory `ordered`, read-only `cached`), `methods`, fire-and-forget `events`, structural schema `fingerprint`, backward-compatible `evolve`/`accepts` adapters, and optional `admission` with up to 60 bitmask-compiled capability `ticks`.

> **The Factory Principle (`packages/chord/docs/design.md` §6)**
> Facet `setup` and object factories **must be strictly synchronous and declarative**. Factories only register `self.document`, `self.table`, `self.cache`, `self.get`, `self.registry`, `self.derive`, `self.open`, `self.onLive`, `self.job`, `self.events`, and `self.contribute`. All async I/O belongs in `self.open` or `self.job`. Because factories have zero side effects, hot reload can dry-run affected object graphs safely.

### Attempt State Machine, Two Kinds of Parking & Seal Fences

```text
(get) ─▶ [admitting] ─▶ activating (parked on deps ─▶ open natives / follows / derives)
                               │
                               ▼
                             live ─▶ ending ─▶ ended
```

1. **Admission (`admitting`)**: `remote` contracts with `admission` run `admit(params, principal, self)` *before* the factory, returning reactive `allow({ ...data, granted })` or `deny(reason, message?)`. Tightening permissions automatically re-runs admission.
2. **Attempt Dependency Parking vs. Call Parking**:
   - **Dependency parking (`packages/chord/src/host/dependencies.ts` + `attempt.ts`)**: When a declared dependency is `loading`, `failed { waiting }`, or `failed { denied }`, the attempt parks and **pauses its `readyTimeout`** (also paused during table migrations) so slow upstream startups never trigger cascading timeouts. Unbound dependencies lasting > 5s emit `unbound_long`.
   - **Call parking (`packages/chord/src/host/parked.ts`)**: `ParkedCalls` queues inbound method calls made against a `loading` reference in FIFO order, each keeping its own non-renewable `readyTimeout` deadline from the moment the call was placed.
3. **Cross-Link Cycle Detection & Snapshot-Backed Refs**: Activation chains carry UUIDv7 lineage up to 32 trusted hops and fail immediately with `invalid/cycle`. References (`src/host/reference.ts`) always retain the last snapshot even when an object transitions to `denied`, `failed`, or `ended`, preventing mid-frame UI crashes.
4. **Seal Fence (`src/host/call-chain.ts`)**: When permissions revoke or reload seals an attempt, uncommitted calls fail immediately (`unavailable` / `forbidden/revoked`), while **calls that already crossed `CallNode.commit` are spared** and deliver their result—preventing duplicate-write retries after self-demotion.

## 2. The 7 Delta Ops, SQLite Store & `tx.check` Atomic Decisions

Named documents (`self.document`, `design.md §9`) mutate inside `self.tx(...)` and emit compact structured operations across **7 Delta ops** (`packages/chord/src/delta/`):

| Op | Meaning | Role in Pi Roam |
| --- | --- | --- |
| `"s"` | Set key / nested path | Scalar fields, status updates |
| `"d"` | Delete key | Property removal |
| `"a"` | **String append** | **Powers 23 B LLM token streaming** without resending prior text |
| `"t"` | **String truncate** | In-place string trimming / streaming rollback |
| `"p"` | Array splice | Incremental inserts/deletes for `self.ordered` lists |
| `"m"` | **In-place array reorder / permutation** | Reordering rows without destructive splice-and-rebuild |
| `"r"` | Root replace | Full reset or coalesced snapshot |

Chord applies deltas with **Trusted Immutable Ownership** (`apply-immutable-trusted.ts`: structural sharing, no deep clone, no `Object.freeze`). Async observers (`Watch<T>`, shared with `pi-durable`) run one batch at a time while coalescing incoming edits in `PendingOps`; exceeding **10,000 pending ops** collapses to a single `[["r", newest]]` to protect memory against slow consumers.

### SQLite Tables (`design.md §10`), Cached Tables & `tx.check`

Backed by built-in `node:sqlite` (with a Cloudflare Durable Objects adapter), `defineTable` + `evolveTable` enforce **forward-only schema evolution** (deliberately no down-migrations): `chord_tables` pins `(version, state, fingerprint)`, and eager `rows` migrations process **100 rows per chunk** while pausing `readyTimeout`. Every commit writes an Outbox entry supporting live incremental backup/sync (`uploadSession`/`pullSession`/`foldSession`).

To eliminate TOCTOU races without sacrificing read speed, Chord combines four store primitives (`src/store/cache.ts`, `cache-commit.ts`, `live-query.ts`, `skip.ts`):

1. **Declarative memory cache (`self.cache(table, opts)`)**: Keeps active subsets (e.g. `where: { archivedAt: 0 }`) in memory with projections, string interning, `byEq`/`byPrefix` indices, and `ordered` views.
2. **Two-phase `tx.check((read) => ...)`**: Runs synchronously in phase 1 of a commit. `read` sees **committed cache tables + uncommitted overlays from earlier steps in the same commit group**. Throwing a domain refusal aborts the commit cleanly **without marking the host object `broken`**.
3. **In-commit publication (`self.subscribeCommit`)**: Synchronously updates multi-table derived views (like Pi Roam's `World`) *before* the write Promise resolves, guaranteeing read-your-writes consistency on the next microtask.
4. **Live SQL queries with `PROBES_PER_READ = 8` (`packages/chord/src/store/skip.ts:34`)**: `tx.update` tracks touched columns—unaffected live queries skip at zero cost; affected queries run at most **8 keyed SQL probes** per commit before falling back to a full re-query.

## 3. Wire v5 (`K = 2`) Flow Control, Compression & Zero-Parse Relay

Chord runs `PROTOCOL_VERSION = 5` over `memoryLinkPair`, Node `ipcLink` (`serialization: "advanced"`), and `webSocketLink` (`packages/chord/src/link/binary.ts`, `part.ts`, `remote/provider.ts`, `remote/relay.ts`):

- **23 B streamed tokens**: Sorted contract member indices + Delta `"a"` encode a single streamed token in **23 B** with `binaryCodec` (vs **34 B** in `textCodec` and **~98 B** with full JSON envelope framing)—reducing a **2,000-token reply from ~196 KiB to ~45–46 KiB**. Raw binary blobs (`{"$bytes": i}`) ride as trailing frame segments without Base64 inflation.
- **Compression & decompression-bomb defense (`part.ts:61`, `provider.ts:657,740-741`)**: Origins synchronously raw-deflate JSON parts `> 16 KiB` into `DeflatedPart`. To block decompression bombs, **untrusted `child` links (`role === "child"`, browser tabs and TUIs) reject inbound compressed `call` arguments** (and compressed `hold.params` are rejected on **all** links), while trusted IPC links have no such restriction. Untrusted links also enforce **`16 MiB` wire (`part`) / `64 MiB` decoded (`decoded`)** limits.
- **Zero-parse relay (`relay.ts`)**: When a browser holds an object on a Session Worker through the Server, the Server assigns a monotonic integer `origin` and forwards inner `Part` payloads untouched without JSON-parsing or inflating them.
- **Sleep-aware heartbeats (`channel.ts`)**: 15s ping / 30s disconnect subtracts wall-clock jumps caused by OS sleep or GC pauses (*"a pause of the process is no silence"*).
- **Per-`(link, origin)` ACK-clocked windows**:

| Traffic Class | Window | Overflow Behavior | Guarantee |
| --- | --- | --- | --- |
| State / Rebind (`state`) | **`K = 2`** | Coalesced in origin `PendingOps` until peer ACKs | Zero stale backlog in TCP/proxy buffers |
| Method calls (`call`) | Untrusted: **`N = 10,000`**; Trusted IPC: unbounded | FIFO backpressure queue | Prevents client call-flooding |
| Fire-and-forget (`event`) | **`32`** | Dropped pre-encode (`chord.events.dropped`) | Events never stall state delivery |

> **State-Before-Result Invariant**
> First `bound` frames and method `result`/`error` replies bypass a full `K = 2` state window—**but immediately before sending `result`/`error`, the provider flushes any waiting `state` for that `origin`**. Clients never observe torn commits or optimistic UI flicker.

## 4. Four-Phase `host.reload`, Closure Rollback & Old-Work Drain

When `ObservedPlugins` (esbuild + V8 `CodeCache`, auto-stopping when idle) builds updated plugins, the host executes four phases orchestrated in **`packages/chord/src/host/host.ts:843-1185`** alongside **`staging.ts`** and **`old-work.ts`**:

1. **Phase 1 — Load**: Evaluate updated facets independently (Workers run pre-built bundles via `createPluginRuntime` without ever launching esbuild). Build/eval failures stay isolated on old code.
2. **Phase 2 — Synchronous Staging**: Run `setup` and dry-run every affected object's factory with a recording `self`. **Closure Rule**: If plugin A fails staging and reverts to its prior version, any co-updated plugin B whose recorded dependencies conflict with old A also reverts automatically, while independent plugin C proceeds.
3. **Phase 3 — Atomic Commit**: Swap served contract tables, registries, and facet contributions atomically and wake waiting unbound holds.
4. **Phase 4 — Per-Object Fates & Drain**:
   - Removed types → `ended` (holders wait on `not_served`).
   - Failed / parked / activating objects → `retried`.
   - Live objects → **`restarted`**: The old attempt keeps serving **`old: true` work** (in-flight calls at commit time + trusted downstream calls propagated via `CallNode`) until drained and the successor's recorded dependencies are ready (capped at `reloadDrainTimeout = 5s`). **`packages/chord/src/host/reload-cycle.ts`** continuously watches for waits where old work blocks on a new object that is itself waiting for that old attempt, breaking the deadlock immediately with `unavailable/reload_cycle`.

On the browser side, React hooks (`packages/chord/src/react/hooks.ts`) intentionally perform two extra flush commits after applying a bundle so React's alternate fiber tree drops references to retired plugin closures.

<LiveLab id="R.1" />

> **Next:** [Chapter 2: Process Topology, Zero-Cookie Security & Radius Sharing →](/pi-roam/ch02/topology-security-radius)

> Sources: `packages/chord/docs/design.md` §6/§9/§10, `packages/chord/src/host/host.ts`, `dependencies.ts`, `attempt.ts`, `parked.ts`, `staging.ts`, `old-work.ts`, `reload-cycle.ts`, `packages/chord/src/delta/`, `packages/chord/src/store/skip.ts`, `packages/chord/src/link/binary.ts`, `part.ts`, `packages/chord/src/remote/provider.ts`, `relay.ts`
