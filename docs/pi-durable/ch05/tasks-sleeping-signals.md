---
title: "Ch 05 · 6-State Tasks, sleeping / Signals, Side-Effect Sandwich & Concurrency"
---

<div class="section-kicker">PI DURABLE · CH 05 · TASKS & CONCURRENCY</div>

# Ch 05: 6-State Tasks, `sleeping` / Signals, Side-Effect Sandwich & Concurrency

## Watch It Break: Three Long-Running Agent Failures

Take a real multi-step coding workflow: *"Run tests, ask a human to approve production deploy, and wait for a subagent security scan."* Without durable task states and structured concurrency, three things immediately break:

1. **Sleeping in RAM**: A naive `await new Promise(...)` for a 4-hour human approval pins a Node worker or blocks Cloudflare Durable Object hibernation — and vanishes if the host restarts.
2. **Double-firing side effects**: After `SIGKILL` during `deploy()`, you have no way to know whether the remote deploy API executed before the crash.
3. **Orphaned child trees & lost system prompts**: Cancelling a parent run leaves subagent child tasks burning tokens in the background — or wipes out a queued system/plugin message that should have survived a human's Stop button.

Pi Durable `v1.11.0` solves all three with a **6-state task machine**, typed durable **signals**, the **Side-Effect Sandwich**, **3-policy structured concurrency**, and explicit **abort cascades + `onAbort: "keep"`**.

---

## 1. The 6-State Task Machine & Step-Check Priority

In `v1.4.0`–`v1.11.0`, `TaskState` (`packages/durable/src/types.ts` + SQLite schema v2) expanded from 5 states to **6 states**:

```text
pending ──▶ running ──▶ waiting    (blocked on child TaskIds under JoinPolicy)
               │    └──▶ sleeping  (NEW: durable wake at `until?` or typed `signals?`)
               │    └──▶ completing (running final cleanup/abort phase)
               └──────▶ terminal   (succeeded | failed | aborted | faulted | orphaned)
```

| State | Meaning & Recovery Behavior |
| --- | --- |
| **`pending`** | Ready to run on the scheduler's next tick (also where clean `harness.close()` returns running tasks *without* incrementing `restarts`). |
| **`running`** | Actively executing a phase off the commit line. If found `running` on reboot after `SIGKILL`, recovery increments **`restarts`**! |
| **`waiting`** | Durably parked waiting on child tasks under **`JoinPolicy: "failFast" \| "allSettled" \| "any"`** (`"any"` added in `v1.6.0` for racing tasks). |
| **`sleeping`** | **New (`v1.4.0`/`v1.6.0`)**: Durably parked with `{ checkpoint, until?, signals? }` and resumes with `wake?: WakeReason` (`"time" \| "expired" \| "signal" \| "tasks"`). Replaces legacy `TaskRuntime.sleep()` — retry backoffs, polling, and approvals now hibernate cleanly to 0 RAM! Pairs with `Harness.wake()`, `onWake`, and `setTimer`. |
| **`completing`** | Holding a terminal decision while running finalization/abort handlers (`onAbort`). |
| **`terminal`** | Immutable end state; triggers parent joins and wakes any waiting tasks. |

### `restartLimit = 5` (No `retryTask()`)
In `v1.4.0`, Pi briefly experimented with parking crash-looping tasks behind `Harness.retryTask()`. In **`v1.5.0`, parking and `retryTask()` were completely removed**. Once a task hits **`settings.restartLimit` (default `5`)** consecutive crash interruptions, it transitions directly into a visible failure (`task_interrupted` / `runFailure` / `compactionFailure` / tool error result) — zero stuck zombie tasks and zero hidden infinite retry loops.

### Interactive Lab: 6-State Task Machine & Step-Check Priority Debugger (`LAB D.5.2`)

Step through the scheduler's 6-rule step-check precedence (abort check, migration check, `restartLimit`, `sleeping` wakeup, `waiting` join, phase execution) to see which rule wins first:

<LiveLab id="D.5.2" />

---

## 2. Typed Signals (`defineSignal`), `sleepUntil` & `SubmissionSettled`

Instead of polling databases in a loop, tasks sleep durably until a timer or typed signal arrives:

- **`sleepUntil(timestamp)` / `sleep({ until?, signals? })`**: Commits `{ status: "sleeping", checkpoint, until, signals }` and returns control to the host immediately.
- **`defineSignal<T>(name, { version, migrate? })`**: Defines a versioned, typed signal channel.
  - External callers or other tasks deliver signals via `harness.signal()` / `tx.signal()`, receiving an explicit outcome: **`"delivered" \| "duplicate" \| "invalid" \| "closed" \| "not_found"`**.
  - Inside the woken task, `readSignal(token, key, ctx)` returns **`{ kind: "value", value } \| { kind: "expired" }`** (distinguishing an explicit signal delivery from a deadline expiration!).
- **Built-in `SubmissionSettled` signal**: Paired with `SubmissionDraft.notify`, a parent agent spawns a subagent conversation and immediately enters `sleeping` on `SubmissionSettled`. When the child run settles, the Harness delivers the signal atomically and wakes the parent — zero polling!

---

## 3. The Side-Effect Sandwich & Indistinguishable Crash Window

Every external side effect (`deploy()`, HTTP POST, shell command) runs strictly **outside** storage transactions, wrapped in two durable commits:

1. **Top Bread (Intent Commit)**: Atomically record validated arguments and `replay` policy (`"unsafe"` by default) *before* touching the outside world.
2. **Filling (External I/O)**: Run the side effect off the commit line, optionally streaming deferred progress.
3. **Bottom Bread (Result Commit)**: Atomically record the outcome and advance phase.

> **Key Invariant**
> **The Indistinguishable Crash Window**: If `SIGKILL` arrives *between* the Top Bread and Bottom Bread, the bytes on disk look **100% identical** whether the external API never started, failed halfway, or succeeded 1 ms before the kill. Only **idempotency keys** (external) or explicit **`replay: "safe"`** (read-only tools) can resolve that window — which is why Pi Durable defaults strictly to `"unsafe"` and never guesses!

### Interactive Lab: Side-Effect Sandwich & Crash Window (`LAB D.5.3`)

Drop `SIGKILL` at each millisecond inside the sandwich and compare `replay: "unsafe"` (fail closed with salvaged progress) vs. `replay: "safe"` (automatic rerun):

<LiveLab id="D.5.3" />

---

## 4. Structured Concurrency, Abort Cascades & `onAbort: "keep"`

Every child task and owned sub-conversation belongs to its parent's **ownership tree**:
- **`JoinPolicy`**:
  - `"failFast"` — the moment one child fails/aborts, cascade abort to all sibling children and wake the parent once they settle.
  - `"allSettled"` — wait for every child to reach `terminal` regardless of individual failures.
  - `"any"` (`v1.6.0`) — resolve as soon as the first child succeeds and cancel remaining racers.
- **Two-phase abort cascade**: Calling `abort()` sets `abortRequested = true` down the subtree; running tasks receive `AbortSignal`, execute cleanup (`tool.cancel()` / `completing`), and only mark `terminal` after cleanup commits (if a task's definition vanished, it becomes `orphaned`).
- **`onAbort: "keep"`**: Queued submissions marked `onAbort: "keep"` (e.g., system/extension control messages) are spared when a human hits Stop, whereas ordinary user queued items are withdrawn cleanly!

### Interactive Lab: Structured Concurrency & Two-Phase Abort Tree (`LAB D.5.7`)

Toggle `failFast`, `allSettled`, and `any`, fail a child branch, or fire a root abort to watch two-phase `completing` transitions and `orphaned` handling:

<LiveLab id="D.5.7" />

---

## Try Breaking This

1. **Kill during `completing`**: What happens if `SIGKILL` kills a task's abort handler 5 times in a row? Look at `ReportInfo` (`packages/durable/src/types.ts:154`): it transitions to `faulted` with `reason: "restart_limit"`.
2. **Test `JoinPolicy: "any"`**: In `LAB D.5.7`, race 3 subtasks with `"any"` and let subtask #2 succeed first. What happens to subtasks #1 and #3?
3. **Deliver a signal twice**: If an approval webhook retries and calls `harness.signal()` twice with the same signal key, which status string does the second call return (`delivered` vs `duplicate` vs `closed`)?

**Next**: [Ch 06 · Inbox, `pi.live`, Dual `replay: "safe"` & Compaction Races →](/pi-durable/ch06/runs-replay-compaction)

> **Sources**: `packages/durable/docs/spec.md` (§5), `packages/durable/src/types.ts`, `packages/durable/src/signals.ts`, `packages/durable/src/harness/scheduler.ts`, `packages/durable/src/harness/tool.ts`.
