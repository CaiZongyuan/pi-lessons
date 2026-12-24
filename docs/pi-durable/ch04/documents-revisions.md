---
title: "Ch 04 · Typed Documents, Required checkpointWhen & Built-in Docs"
---

<div class="section-kicker">PI DURABLE · CH 04 · DOCUMENTS & REVISIONS</div>

# Ch 04: Typed Documents, Required `checkpointWhen` & Built-in Docs

## Watch It Break: Unbounded Delta Replay & Vanishing Failure States

Suppose an agent extension stores structured state (e.g., a live task plan, streaming output buffer, or nested tool registry) inside Durable storage. Two classic bugs appear quickly in naive designs:

1. **The 50,000-delta replay cliff**: Storing only incremental JSON patches (`delta`) makes writes tiny, but after 50,000 streaming updates, reopening the document requires replaying 50,000 deltas from `seq 1` just to compute the current value. Conversely, storing a full snapshot (`base`) on every token bloats disk 100×.
2. **The "idle means empty" bug**: A run fails with a model error, clears `pi.live.run`, and if the client infers idle via `Object.keys(pi.live).length === 0`, the Harness can't leave `runFailure` visible on `pi.live` after the run ends — so the UI either loses the error message on refresh or looks permanently stuck "busy"!

Pi Durable `v1.11.0` fixes both with **typed documents requiring explicit `checkpointWhen`**, Base+Delta pruning & fork time-travel, and **`LiveDoc` v4** + **`NestedCallDoc`**.

---

## 1. `defineDoc` & `defineDocFamily`: Required `checkpointWhen`

Every piece of structured state in Pi Durable is declared with a typed token via **`defineDoc<T>()`** (singleton) or **`defineDocFamily<T, Seed>()`** (keyed map) in `packages/durable/src/types.ts:75`:

```ts
export const PlanDoc = defineDoc<PlanState>({
  kind: "app.plan",
  version: 2,
  scope: "conversation",    // "session" | "conversation" | "task"
  history: "rewindable",    // "latest" | "rewindable" (conversation docs only)
  fork: "asOf",             // "asOf" | "current" | "initial"
  initial: () => ({ steps: [] }),
  migrate: (old, fromVersion) => ({ ...old, steps: old.steps ?? [] }),
  // REQUIRED in v1.11.0: controls Base vs Delta compaction!
  checkpointWhen: (_value, _ops, { deltasSinceBase }) => deltasSinceBase >= 50,
});
```

### Semantics Matrix

| Scope | `history` | `fork` Policy | Typical Use |
| --- | --- | --- | --- |
| **`session`** | *(implicit latest)* | *(shared across session)* | Session-wide configuration or registries |
| **`conversation`** | **`"latest"`** | `"current"` or `"initial"` | Live ephemeral UI state (`pi.live` uses `history: "latest", fork: "initial"`) — old revisions pruned once a new base commits |
| **`conversation`** | **`"rewindable"`** | **`"asOf"`**, `"current"`, or `"initial"` | Branch-aware working state (e.g. todo/plan docs) — retains historical bases/deltas so **`fork: "asOf"`** reconstructs the exact document state at `parent.at`! |
| **`task`** | *(implicit latest)* | *(scoped to owning `TaskId`)* | Per-task scratchpads and **`NestedCallDoc`** (retired automatically when the task ends) |

> **Key Invariant**
> **`checkpointWhen(value, ops, { deltasSinceBase })` is mandatory** on every durable document definition (`packages/durable/src/types.ts:81`). Returning `true` writes a fresh full `base` revision; returning `false` appends a compact `@earendil-works/chord/delta` `delta` revision. For `"latest"` documents, writing a new `base` immediately lets storage prune superseded older revisions.

---

## 2. Built-in Documents: `LiveDoc` v4 & `NestedCallDoc`

Pi Durable itself eats its own dog food — the entire Harness UI state lives in typed built-in documents rather than ad-hoc side tables:

### `LiveDoc` (`kind: "pi.live"`, **version 4**, `packages/durable/src/harness/live.ts:215`)
- **Semantics**: `scope: "conversation"`, `history: "latest"`, `fork: "initial"`.
- **Key fields of `LiveState`**:
  - `run?: LiveRun` — `{ taskId, inputs, turns, first?, afterRun?, yield? }`. **Present *if and only if* the conversation is busy** (including while `afterRun` or `onYield` child tasks run!).
  - `generation?: { attempt, message?, retry?: { from, at, error }, deferred?: { pollAt } }` — v4 added `retry.from` so joining clients can render exact backoff progress bars.
  - `tools?: ToolSlot[]` — current tool round in call order.
  - `nestedTools?: NestedToolSlot[]` — live nested calls spawned via `ToolExecutionApi.executeTool()` (such as Codemode tool calls), ordered parent-before-child and removed when the parent call settles.
  - `compactions?: CompactionStatus[]` & `compactionFailure?: CompactionFailure` — v2+ renamed `reason` → `trigger`.
  - **`runFailure?: RunFailure`** — **persists even after the conversation goes idle!** Set in the commit that ends a failed run and cleared only when a *later* commit starts a fresh run.

> **Footgun**
> Never check `Object.keys(live).length === 0` to decide whether a conversation is idle! Because **`runFailure`** and **`compactionFailure`** intentionally persist on `pi.live` after failure so reloading clients still see what went wrong, **always check `live.run === undefined`**.

### `NestedCallDoc` (`packages/durable/src/harness/tool.ts`)
- A task-scoped `defineDocFamily` keyed per nested tool call (e.g., `c0`, `c1`, ... inside Codemode scripts).
- Records the child `TaskId` and settled result of every nested `executeTool()` call so that if a QuickJS Codemode script parks for approval or crashes mid-run, deterministic replay reads settled results directly out of `NestedCallDoc` without re-invoking already-completed nested tools!

---

## 3. Interactive Lab: Document Semantics Matrix, Base+Delta Pruning & Fork Time-Travel (`LAB D.4.5`)

Switch between `latest` and `rewindable` documents, adjust `checkpointWhen` thresholds, watch Base+Delta pruning, and fork back to an earlier `EntryId` using `asOf` time-travel:

<LiveLab id="D.4.5" />

---

## Try Breaking This

1. **Fork time-travel test**: In `LAB D.4.5`, commit 6 mutations to a `rewindable` doc (`fork: "asOf"`), then fork at `seq 3`. Now switch the doc to `fork: "current"` and fork at `seq 3` again — compare what the child conversation sees!
2. **Setting `checkpointWhen: () => false`**: Look at `packages/durable/src/codemode/codemode.ts` where small finite docs use `checkpointWhen: () => false` while high-churn docs use `deltasSinceBase >= 64`. What happens if you set `() => false` on a `pi.live` streaming document?
3. **Idle check migration**: A client written against `v1.0.3` checked `isEmpty(pi.live)` to re-enable the Send button. Why does that UI freeze permanently after a single `model_error` in `v1.11.0`?

**Next**: [Ch 05 · 6-State Tasks, `sleeping` / Signals, Side-Effect Sandwich & Concurrency →](/pi-durable/ch05/tasks-sleeping-signals)

> **Sources**: `packages/durable/src/types.ts`, `packages/durable/src/harness/live.ts`, `packages/durable/src/harness/tool.ts`, `packages/durable/src/codemode/codemode.ts`.
