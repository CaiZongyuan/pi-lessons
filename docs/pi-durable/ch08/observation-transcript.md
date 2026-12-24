---
title: "Ch 08 · Windowed watch(), ConversationTranscript & 10,000-Op Coalescing"
---

<div class="section-kicker">PI DURABLE · CH 08 · OBSERVATION & TRANSCRIPT</div>

# Ch 08: Windowed `watch()`, `ConversationTranscript` & 10,000-Op Coalescing

## Watch It Break: Slow Browser Tabs OOMing the Server

Picture a long coding session with 4,000 transcript entries and a streaming model emitting 80 token updates per second across 3 browser tabs — one of which is backgrounded on a phone on flaky 3G:

1. **Unbounded event buffers**: With an event-stream API (`watchEvents()`), every missed token delta queues in server memory. Ten minutes on a stalled mobile tab builds a 48,000-event backlog and OOMs the host!
2. **Full-history payload storms**: Sending all 4,000 entries on every reconnect (`viewState()`) freezes the browser UI thread and burns megabytes of JSON serialization.
3. **Double-buffered adapters**: When Chord v2 (`self.follow`) wrapped Durable's async `WatchHandle`, updates passed through two nested async queues, adding latency and memory overhead.

In **`v1.5.0`–`v1.11.0`**, Pi Durable performed a decisive breaking simplification: **it deleted the entire event-stream and legacy state-snapshot APIs** and replaced them with **windowed state observation**, **`ConversationTranscript`**, **address-following `DocumentWatch`**, **zero-copy synchronous `Observer<T>`**, and **10,000-op coalescing**.

---

## 1. What Was Removed in `v1.5.0` (And What Replaced It)

> **Breaking Change (`v1.5.0`)**
> `Session.documentState()`, `Conversation.viewState()`, `Harness.taskGraph()`, `DocumentState`, and the entire **`watchEvents()` / `AgentEvent` / `AgentEventStream`** subsystem (former spec §9.4) were **permanently deleted**. UI state is now strictly derived from durable state windows and documents — never from a parallel event log.

| Removed (`v1.0.3`) | Replacement (`v1.11.0`) | Why It's Better |
| --- | --- | --- |
| `watchEvents()` / `AgentEventStream` | `Conversation.watch()` + `pi.live` document watch | Zero duplicate event stream; reconnects always land on exact current truth |
| `Conversation.viewState()` (full history) | Windowed `ConversationView` (`ConversationWindow`: `{ from?, min = 50, max = 2 * min }`, `before` cursor) + **`ConversationTranscript`** | Constant-time initial load; smooth infinite scroll upward without truncating active tails |
| `Session.documentState()` | Address-following **`DocumentWatch<T>`** | Stays subscribed across document retirements and recreations |
| `Harness.taskGraph()` | `observeTaskGraph()` / `inspect()` with **`TaskGraphNode.blocked`** | Surfaces live migration/registry blocking reasons without polling |
| `subscribeCommits()` | Synchronous **`observeCommits()`** (`Observer<T>`) | Zero-buffer integration with Chord v2 `self.follow` |

---

## 2. Windowed `Conversation.watch()` & `ConversationTranscript`

Instead of forcing every UI client to hand-roll pagination merging and reconnect gap recovery, `packages/durable/src/harness/transcript.ts` ships **`ConversationTranscript`**:

- **`Conversation.watch(window)`** delivers a live sliding window of visible entries (default `min = 50`, growing up to `max = 2 * min = 100` as new entries append in place without slicing the bottom).
- **`ConversationTranscript`** on the client provides four clean operations:
  - **`merge(view)`**: Applies each incoming windowed snapshot/delta seamlessly into the rendered list.
  - **`loadEarlier()`**: Pages older entries upward using the `before` cursor via `Conversation.entries()`.
  - **`fillGap()`** & **`resume` window**: If a client reconnects after a long disconnect and a gap exists between its cached entries and the server's latest window, `ConversationTranscript` explicitly tracks and heals the gap without flashing or duplicating rows!

---

## 3. Address-Following `DocumentWatch`, Synchronous `Observer<T>` & 10,000-Op Collapse

### Address-Following `DocumentWatch<T>`
A `DocumentWatch` follows a **logical document address** `(kind, scope, ownerId, key?)`, not one ephemeral `DocumentId` incarnation:
- When a document is retired, the watch emits **`{ kind: "value", value, ops: [], retired: true }`** and **keeps the subscription open**.
- If a new incarnation is later created at that exact address, the watch transparently emits a root replacement **`[["r", newValue]]`** — clients never need manual resubscribe loops!

### Synchronous `Observer<T>` & `PendingOps` 10,000-Op Collapse
Durable re-exports `WatchHandle`, `WatchCall`, and `WatchEnd` directly from `@earendil-works/chord/watch`, sharing the exact **`PendingOps`** backpressure engine:
- **Synchronous `Observer<T>`** (`observeDoc`, `observeConversation`, `observeTaskGraph`, `observeCommits`): Delivers updates synchronously inside the commit publication batch (zero intermediate async queue!), letting Chord v2's `self.follow` forward deltas directly over Wire v5.
- **10,000-Op Collapse**: For asynchronous `WatchHandle` consumers (like a slow mobile browser tab), incoming JSON delta ops coalesce in `PendingOps`. If unread ops exceed **10,000 ops**, `PendingOps` **collapses the entire queue into a single root-replacement op `["r", latestSnapshot]`** — bounding server memory strictly in `O(size of latest state)` no matter how slow the consumer is!

### `TaskGraphNode.blocked` (`packages/durable/src/harness/scheduler.ts`)
When inspecting or observing live tasks, every node exposes **`blocked?: BlockedReason`** (`missing_task \| task_too_old \| migration_failed`), refreshed automatically on both registry reloads and failed migrations so operator dashboards immediately explain *why* a pending task isn't advancing.

---

## 4. Interactive Lab: Observer Pipeline & 10,000-Op Coalescing (`LAB D.8.4`)

Throttle a slow consumer tab, pump rapid streaming deltas past the **10,000-op threshold**, and watch `PendingOps` collapse the backlog into a single root replacement `["r", value]` without leaking RAM:

<LiveLab id="D.8.4" />

---

## Try Breaking This

1. **Push past 10,000 ops**: In `LAB D.8.4`, pause the consumer, emit 10,001 streaming deltas, and then resume. Verify that the consumer receives 1 root replacement instead of 10,001 tiny patches — and stays completely consistent with the latest state!
2. **Document retire & recreate**: Suppose a task-scoped document retires (`retired: true`) and a new incarnation is created at the same address 2 seconds later. Why does keeping `DocumentWatch` open eliminate a race condition where a client misses updates while re-subscribing?
3. **Why delete `watchEvents()`?**: Think about what happens if a UI renders a tool call's live progress from an ephemeral event stream and the browser refreshes mid-tool. How does watching `pi.live` + `ConversationTranscript` make page refreshes trivial?

**Next**: [Ch 09 · 5 Storage Backends, SQLite Schema v3 & JSONL `flushDir` →](/pi-durable/ch09/storage-backends)

> **Sources**: `packages/durable/src/harness/{transcript,view,task-graph,scheduler}.ts`, `packages/durable/docs/spec.md` (§9), `packages/chord/src/watch/`.
