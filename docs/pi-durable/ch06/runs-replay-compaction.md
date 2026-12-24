---
title: "Ch 06 · Inbox, pi.live, Dual replay: safe & Compaction Races"
---

<div class="section-kicker">PI DURABLE · CH 06 · RUNS, REPLAY & COMPACTION</div>

# Ch 06: Inbox, `pi.live`, Dual `replay: "safe"` & Compaction Races

## Watch It Break: Four Subtle Multi-Turn Run Bugs

Watch what breaks when an agent runs continuously under real user traffic:
1. **Stranded inputs**: A user submits a follow-up right as the last tool finishes, or aborts a run while 2 queued prompts sit in the inbox. Without explicit drain boundaries (`postTools` vs `final`) and `abort().withdrawn`, messages silently vanish or trigger ghost runs.
2. **Dangerous replay after upgrade**: A tool was marked `replay: "safe"` in v1, crashed mid-run, and was downgraded to `replay: "unsafe"` in v2 because it actually mutated a database. Checking only the old checkpoint replays a dangerous mutation!
3. **Approval gates blocking the event loop**: A `beforeTool` hook wants human approval before running `bash("rm -rf ...")`, but `beforeTool` can only return `{ block }` or `{ allow }` — forcing fragile ad-hoc loops.
4. **Stale compaction race**: A background compaction starts at entry `40`, takes 6 seconds to summarize, and meanwhile a user resets the conversation at entry `45`. If the compaction blindly appends its head marker at `seq 50`, it resurrects pre-reset history!

Pi Durable `v1.11.0` solves every single one cleanly inside `packages/durable/src/harness/`.

---

## 1. Three Submission Types, `admit(tx, draft)` & `abort().withdrawn`

Every external entry into a conversation goes through `pi.inbox` as one of **3 submission kinds**:

| Submission Kind | What It Does | When Idle vs. Busy |
| --- | --- | --- |
| **`input`** | Adds a user message (and optional attachments) and expects an assistant answer. | Idle: starts a run immediately (unless `whenIdle: "reject"` → throws `ConversationIdle`). Busy: queues in `pi.inbox` (or rejects with `ConversationBusy`). |
| **`write`** | Appends durable entries to the transcript *without* forcing an LLM generation. | Placed at the next inbox drain boundary (`postTools` or `final`). |
| **`continue`** | Resumes generation from the existing transcript (e.g., retrying after a `runFailure` or continuing an unanswered user entry). | Starts or continues a run without adding a duplicate user message. |

Two crisp `v1.6.1`–`v1.11.0` API upgrades:
- **`admit(tx, draft)`** (renamed from `submit(tx, draft)` in `v1.6.1`): Lets callers atomically admit a submission *inside their own storage transaction* alongside business document updates — ensuring zero gap between updating app state and enqueueing the agent prompt!
- **`Conversation.abort()` returns `{ withdrawn }`** (`v1.11.0`): Explicitly reports which queued submissions were withdrawn (respecting `onAbort: "keep"` so protected control submissions stay queued).

### Inbox Drain Boundaries (`postTools` vs. `final`) & `pi.live` Deferred Progress
`pi.generation` drains `pi.inbox` at two exact boundaries:
- **`postTools` boundary**: After a tool round completes (and after any `control.handoff` reset), drains steering inputs and writes before the next LLM turn.
- **`final` boundary**: When the model returns a final answer with zero tool calls, checks for remaining queued inputs (and `onYield` continuations / `afterRun` child tasks) before clearing `pi.live.run`.

Throughout the run, streaming tokens and live tool stdout commit to `pi.live` using **deferred persistence (`persistWithinMs = 1000`)** so observers see smooth real-time updates without saturating disk IOPS.

### Interactive Lab: Inbox Drain Boundaries, `pi.live` Lock & Stranded Inputs (`LAB D.6.2`)

Enqueue `input` and `write` submissions during tool rounds vs. final answers, trigger an abort, and verify `postTools` vs. `final` drain rules:

<LiveLab id="D.6.2" />

---

## 2. Dual `replay: "safe"`, `ToolPark`, `beforeTool` Sleep Gate & `afterTool`

Inside `packages/durable/src/harness/tool.ts`, `pi.tool` enforces three strict invariants:

1. **Dual `replay: "safe"` Check**: On crash recovery from the `execute` phase, a tool reruns **if and only if**:
   - The **currently registered tool definition** declares `replay: "safe"`, **AND**
   - The **durable intent checkpoint** recorded `replay: "safe"` before execution started.
   If *either* side says `"unsafe"` (the default), Pi Durable synthesizes an explicit interrupted result carrying all previously committed progress — **never double-firing an unsafe side effect**.
2. **`ToolPark` & `beforeTool` `{ sleep }` Gate (`v1.6.0`–`v1.6.1`)**:
   - Both `ToolRegistration.execute()` **and** `beforeTool` hooks can return **`{ kind: "sleep", checkpoint?, until?, signals? }`** or **`{ kind: "wait", checkpoint?, on, policy }`**!
   - This turns human approval into a first-class, crash-safe primitive: `beforeTool` parks the tool call in `sleeping` waiting on an approval signal, the worker can restart or hibernate for hours, and when the signal arrives, the tool wakes and either runs or rejects cleanly.
   - Tools can also declare `cancel(args, api, context)` to release external resources (e.g., killing a remote container or cancelling an API job) on abort.
   - **Codemode suspension (`v1.11.0`)**: When all pending nested tool calls inside `@earendil-works/pi-durable/codemode` are parked, the entire QuickJS script parks into `sleeping`, frees its worker memory, and deterministically replays from `NestedCallDoc` on wake!
3. **`afterTool` Runs on ALL Results**: In `v1.11.0`, `afterTool` hooks fire uniformly on **every** tool result — including Harness-synthesized errors (schema validation failures, `beforeTool` blocks, crash interruptions, unoffered tools) — so auditing and UI detail normalizers never miss failure paths.

### Interactive Lab: `pi.tool` Dual `replay: "safe"` Verifier (`LAB D.6.5`)

Flip `tool.replay` and `checkpoint.replay` independently, inject a `SIGKILL`, and watch the exact replay vs. interrupted verdict:

<LiveLab id="D.6.5" />

---

## 3. Dual-Threshold Compaction, Stale Races & Blocking `model_error`

`packages/durable/src/harness/compaction.ts` uses **two token thresholds** to keep long sessions fast without stalling the user:

| Threshold | Trigger Behavior | Failure Handling |
| --- | --- | --- |
| **`backgroundTokens`** (soft) | Spawns a background `pi.compaction` task concurrently while the user keeps chatting. | Non-blocking: records `pi.live.compactionFailure` on error; conversation stays usable. |
| **`reserveTokens`** / **overflow** (hard/blocking) | Blocks the next generation until compaction produces a summary and advances `head`. | **Blocking failure settles the run with `reason: "model_error"`** (`compaction.ts:221`, `generation.ts:569`) and persists `pi.live.runFailure` + `compactionFailure` instead of looping endlessly. |

**Stale Compaction Guard (`spec.md` §8.7)**: Before committing its new `pi.compaction` head marker, compaction verifies that the conversation's newest `head` has **not** advanced past its `firstKept` target (for example, via a concurrent `reset()` or an earlier compaction finishing first). If stale, the compaction discards its obsolete summary cleanly so old history can never overwrite a newer head!

### Interactive Lab: Dual-Threshold Compaction & Stale Race (`LAB D.6.6`)

Adjust context tokens across `backgroundTokens` and `reserveTokens`, race a background compaction against a `reset()`, and inspect stale rejection in real time:

<LiveLab id="D.6.6" />

---

## Try Breaking This

1. **Test the dual `"safe"` rule**: In `LAB D.6.5`, set the *checkpoint* to `"safe"` (simulating v1 code) and the *registered tool* to `"unsafe"` (simulating a v2 hotfix). Why does Pi Durable refuse to rerun?
2. **Stale compaction race**: In `LAB D.6.6`, start a background compaction at entry 20, trigger `reset()` at entry 25 before compaction finishes, and let compaction complete. Why must the compaction's commit be discarded?
3. **`beforeTool` sleep + abort**: Suppose a `beforeTool` hook returns `{ kind: "sleep", signals: [ApprovalSignal] }`, and while sleeping the user clicks Stop (`abort()`). Does the tool's `execute()` ever run?

**Next**: [Ch 07 · 10 Hooks, `pi-schema` Tools, Hot Reload & Parked Subagents →](/pi-durable/ch07/extensions-agents-subagents)

> **Sources**: `packages/durable/src/harness/{inbox,live,tool,generation,compaction}.ts`, `packages/durable/src/codemode/codemode.ts`, `packages/durable/docs/spec.md` (§6–§8).
