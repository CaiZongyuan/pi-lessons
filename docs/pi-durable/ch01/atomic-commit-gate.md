---
title: "Ch 01 · Atomic Commit Gate, Revised Invariants & 17-Commit Turn"
---

<div class="section-kicker">PI DURABLE · CH 01 · CORE MODEL</div>

# Ch 01: Atomic Commit Gate, Revised Invariants & 17-Commit Turn

## Watch It Break: Torn Writes, Fsync Storms & Infinite Crash-Retries

Suppose you try to scale Mini-Durable without strict commit boundaries:
1. **Torn state**: You append the assistant's `toolCall` entry to SQLite, then crash *before* spawning the `pi.tool` task record or updating `pi.live.tools`. On reboot, the transcript shows a pending tool call that no scheduler will ever run.
2. **Fsync storm**: You flush every single streamed text delta (`100` chunks/sec across `128` conversations) with a durable `fsync` before observers can see it. Disk latency turns a fast LLM stream into a 5 runs/s crawl.
3. **Unbounded retry loop on crash**: Every time a generation request triggers an OOM crash inside a provider SDK, the restarted process resets its retry counter to `0` and immediately hits the same crashing payload forever — burning API bills indefinitely!

Pi Durable `v1.11.0` solves all three through the **Core Rule**, a crisp set of **revised invariants**, and deterministic commit accounting across every turn.

---

## 1. The Core Rule & Revised `v1.11.0` Invariants

> **Key Invariant**
> **The Core Rule (`packages/durable/docs/spec.md:36`)**: Every mutation to conversations, entries, tasks, submissions, and documents passes through one atomic commit gate (`Storage.commit`) producing a strictly increasing `seq`. External I/O (provider HTTP streams, tool execution, hook calls) runs strictly *outside* commits.

Here are the architectural invariants — including the critical **`v1.5.0+` revision to Invariant #3** for high-throughput streaming:

| Invariant | Exact `v1.11.0` Guarantee |
| --- | --- |
| **#1 Atomic multi-table commits** | A single commit atomically writes entries, task state transitions, submission updates, and document deltas together — never torn across a crash. |
| **#2 Side effects outside transactions** | `tx` callbacks execute pure reads/writes against the storage snapshot. Calling a read after a table write throws `ReadAfterWrite` (`packages/durable/src/errors.ts`). |
| **#3 Revised (`v1.5.0+`): Durable vs. Deferred Commits** | Core durable state (entries, intent checkpoints, final tool results, business docs) commits durably before visibility. **Streaming progress** (partial assistant text, live tool stdout, generation attempts) uses **`CommitPersistence: { kind: "deferred", withinMs? }`** (default **`settings.progress.persistWithinMs = 1000`**): immediately visible in memory to observers, batched to disk either when the next non-deferred commit reads `pi.live` or within 1 second — cutting SQLite txns **5.7×–27×** and disk writes **2.9×–9×** (trade-off: at most ~1 s of un-flushed streaming UI progress can be lost on `SIGKILL`). |
| **#4 Group Commit concurrency** | Non-conflicting batches across conversations overlap off-line and flush together via `Storage.commit(batches, receive)` (128 sessions @ 4 ms disk latency: ~5 → **~440 runs/s**; 2,048 sessions with O(1) scheduler: 100 → **805 runs/s**). |
| **#5 Crash-in-`request` retry charging** | If a crash interrupts a `pi.generation` task while its provider request is in flight, recovery increments the attempt/restart counters and **charges the crash against `settings.retry` and `settings.restartLimit` (default 5)** — guaranteeing crash loops terminate visibly with `task_interrupted` / `runFailure` instead of burning API quota forever. |

---

## 2. Anatomy of One Complete Durable Turn (~17 Atomic Commits)

Trace a single turn of `"Add tests to src/utils.ts and deploy"` (one user input → one tool call → final assistant answer) across the commit sequence:

1. **Admit & Start Run**: Commit user submission into `pi.inbox`, transition it to `placed`, append user entry, create `pi.generation` task, and set `pi.live.run`.
2. **Baseline System Prompt**: Generation resolves the agent, computes sections/tools, and commits `pi.system` entry + generation `request` intent checkpoint.
3. **Streaming Progress (Deferred)**: Incremental `pi.live.generation.message` deltas publish immediately to observers and coalesce under `persistWithinMs = 1000`.
4. **Assistant Answer + Tool Spawn**: Atomically commits the `assistant` entry (`stopReason: "toolUse"`), spawns child `pi.tool` task(s), registers `pi.live.tools[]` slots, and transitions `pi.generation` to `waiting` on its child tool tasks.
5. **Tool Side-Effect Sandwich**: Each `pi.tool` task commits its `execute` intent checkpoint (with validated `args` + `replay` policy), streams deferred progress outside the tx, then commits its `ToolResultEntry` and `terminal` outcome.
6. **Follow-up Generation & Settlement**: Parent `pi.generation` wakes, streams the final answer, commits the final `assistant` entry, drains `pi.inbox` (post-tools and final boundaries), settles submissions `done`, clears `pi.live.run`, and triggers any `afterRun` tasks + post-commit `onRunEnd` observers.

---

## 3. Interactive Lab: 17-Commit Single-Turn Scrubber & Arbitrary `SIGKILL` Preview (`LAB D.1.4`)

Scrub through every single commit `seq` of a complete tool-using turn and drop a `SIGKILL` at *any* point — before intent, mid-tool, between assistant entry and tool spawn, or during final settlement — to verify exact recovery behavior:

<LiveLab id="D.1.4" />

---

## Try Breaking This

1. **Drop `SIGKILL` right between LLM streaming and commit**: In `LAB D.1.4`, inject `SIGKILL` mid-generation while `pi.live.generation.message` holds deferred partial text. Verify what survives on reboot and why the interrupted attempt still counts against `settings.retry` and `restartLimit`.
2. **Trigger a `ReadAfterWrite` violation**: Why does Pi Durable enforce *"read all rows and call `admit()` before the first table write"* inside a transaction? Think about how Group Commit computes conflict keys!
3. **Calculate the deferred trade-off**: If you set `settings.progress.persistWithinMs = 0`, what happens to streaming UI recovery on crash vs. SQLite disk IOPS?

**Next**: [Ch 02 · Records, Group Commit & `SessionFailed` →](/pi-durable/ch02/mutation-queue-failures)

> **Sources**: `packages/durable/docs/spec.md`, `packages/durable/docs/group-commit.md`, `packages/durable/src/harness/agent.ts`, `packages/durable/src/harness/generation.ts`, `packages/durable/src/errors.ts`.
