---
title: "Ch 03 · runLoop, Queues, Parallel Tools & agent_settled"
---

<div class="section-kicker">PI AGENT · CH 03 · AGENT LOOP & SESSION</div>

# Ch 03: `runLoop`, Queues, Parallel Tools & `agent_settled`

## Watch It Break: Three Concurrency & Lifecycle Bugs in Mini-Pi

Upgrade Mini-Pi to run multiple tool calls concurrently (`Promise.all`) and wire it to a terminal UI. Three subtle bugs immediately surface on `"Add tests to src/utils.ts and deploy"`:

1. **Out-of-order `toolResult`s & aborted holes**: The model calls `[read("a.ts"), bash("pnpm test"), read("b.ts")]`. `read("b.ts")` finishes in 2 ms, `read("a.ts")` in 5 ms, and the user hits `Esc` while `bash` is still running. If you emit results as they resolve and forget `bash`, `messages[]` gets scrambled results and an orphaned `toolCall`.
2. **Wrong queue semantics**: The user types `"Skip deploy"` *during* `pnpm test`, and also queues `"Now open a PR"` for *after* the current task completes. With one FIFO queue, either `"Open a PR"` interrupts mid-test or `"Skip deploy"` waits until *after* `deploy` already ran!
3. **Premature "Done" signal**: Turn 3 hits HTTP 429. The loop emits `agent_end`, the UI unlocks the composer and rings the terminal bell — and 1.5 seconds later `AgentSession`'s auto-retry starts streaming again on top of the user's new prompt.

`packages/agent/src/agent-loop.ts` (2,328 LOC total in `pi-agent-core`) and `packages/coding-agent/src/core/agent-session.ts` eliminate all three with surgical precision.

---

## 1. The Nested `runLoop` & Steering vs. Follow-Up Queues

`runLoop()` (`packages/agent/src/agent-loop.ts:154`) is a **two-level nested loop** driven by two distinct user queues:

```ts
// Outer loop: wakes ONLY when the agent would otherwise stop cleanly
while (true) {
  let hasMoreToolCalls = true;

  // Inner loop: runs tool turns and drains high-priority Steering interjections
  while (hasMoreToolCalls || pendingMessages.length > 0) {
    if (lastCompletedTurn) {
      await config.prepareNextTurn?.(lastCompletedTurn); // e.g., auto-compaction
      if (pendingMessages.length === 0) {
        pendingMessages = (await config.getSteeringMessages?.()) || [];
      }
      await emit({ type: "turn_start" });
    }
    // Emit & append preparedMessages + pendingMessages
    await config.prepareRequest?.({ context, model, thinkingLevel }, signal);
    const assistantMsg = await streamAssistantResponse(...);
    // Execute toolCalls (parallel or sequential), collect toolResults
    // Poll steering queue again; if Steering arrived, stay in inner loop
    hasMoreToolCalls = toolCalls.length > 0;
  }

  // Inner loop finished cleanly: NOW poll Follow-up queue
  const followUp = (await config.getFollowUpMessages?.()) || [];
  if (followUp.length > 0) {
    pendingMessages = followUp;
    continue; // Re-enter inner loop for the next queued task
  }
  break;
}
```

| Queue | Polled Where | Delivery Mode (`all` vs `one-at-a-time`) | Purpose |
| --- | --- | --- | --- |
| **Steering** (`getSteeringMessages`) | Start of loop, after `prepareNextTurn`, and after each tool round (inner loop) | Configurable (`setSteeringMode`) | Redirect an in-flight run immediately (`"Skip deploy, only lint"`) |
| **Follow-up** (`getFollowUpMessages`) | Only when inner loop has zero pending tools and zero steering (outer loop) | Configurable (`setFollowUpMode`) | Queue the next task without derailing the current one (`"Then draft changelog"`) |

### Interactive Lab: Nested `runLoop` & Dual-Queue Simulator (`LAB 3.1`)

Inject Steering and Follow-up messages mid-turn, toggle `one-at-a-time` vs `all` delivery, and watch exact turn transitions:

<LiveLab id="3.1" />

---

## 2. Parallel Tool Batches: Preflight → Concurrent Run → Source-Order Reorder

When an assistant turn emits `N` tool calls, `runLoop` runs a strict **3-phase pipeline** (default `toolExecution: "parallel"`, configurable to `"sequential"`):

1. **Serial Preflight (in source order)**:
   - Look up the tool. If missing, call **`config.missingToolError?.(toolCall)`** (`v1.11.0`) — which lets extensions like Codemode return a targeted hint (`directCallError`) guiding the model to call `await tools.X(...)` instead of a generic `"Tool X not found"`.
   - Run tool-specific `prepareArguments` and validate parameters with `pi-schema` (`validateToolArguments`).
   - Run `beforeToolCall` hooks serially; any `{ block: true, reason }` converts that slot into an error result before execution starts.
2. **Concurrent Execution (`Promise.all`)**:
   - Every prepared, unblocked tool runs concurrently with a shared `AbortSignal`, streaming live `tool_execution_update` events and recording **`ToolResultMessage.durationMs`** (matching `AssistantMessage.durationMs`).
   - **Mid-batch abort safety (`v1.6+`)**: If `signal` aborts mid-batch, every aborted or not-yet-executed slot synthesizes **`createErrorToolResult("Operation aborted")`** (`agent-loop.ts:626, 721, 750`). Every `toolCall` in the assistant message is guaranteed a matching `toolResult` — zero orphaned IDs!
3. **Source-Order Finalization & Reorder**:
   - Even if tool #3 finishes in 2 ms and tool #1 takes 4 seconds, `runLoop` runs `afterToolCall` and emits/appends final `toolResult` messages in **strict source order `[call_0, call_1, call_2]`** so deterministic replay and provider validation always match the assistant's call sequence.

### Interactive Lab: Parallel Tool Batch Waterfall (`LAB 3.2`)

Compare parallel vs. sequential execution, trigger a `beforeToolCall` block, and inject a mid-batch abort to watch `"Operation aborted"` synthesis and source-order reordering:

<LiveLab id="3.2" />

---

## 3. `AgentSession`: The 6 Loop Hooks & `prompt()`'s 10 Preflight Gates

`AgentSession` (`packages/coding-agent/src/core/agent-session.ts`) wraps `Agent` without modifying `packages/agent`, wiring itself in via **6 loop hooks**:

| Hook on `AgentLoopConfig` | What `AgentSession` Wires Into It |
| --- | --- |
| `prepareNextTurn` | Runs threshold auto-compaction between tool turns and checks model/thinking changes |
| `prepareRequest` | Computes `diffSystemPromptSections()` and appends system-prompt/tool-declaration patches |
| `transformContext` | Runs extension `context` and `context_with_system` hooks on the message projection |
| `convertToLlm` | Filters/converts `AgentMessage` (custom messages, branch summaries, compaction summaries) into wire `Message[]` |
| `beforeToolCall` / `afterToolCall` | Runs extension `tool_call` (fail-closed) and `tool_result` hooks, then resizes returned images |
| `missingToolError` | Delegates to active tools' `directCallError(name, loadout)` (`v1.11.0`) |

Before `AgentSession.prompt(text, options)` even enters `runLoop`, it passes through **10 ordered preflight gates**:
1. Reject or route if already streaming (`streamingBehavior`: `"steer"` | `"followUp"` vs. error when omitted).
2. Expand interactive/CLI prompt templates and `@file` attachments.
3. Run extension `input` hooks (may return `{ action: "handled" }` or `{ action: "transform", text, images }`).
4. Parse and dispatch built-in or extension slash commands if applicable.
5. Wait for or abort active auto-retry / compaction states cleanly.
6. Ensure a model is selected and valid for the session.
7. Resolve provider authentication / OAuth token availability.
8. Run `before_agent_start` extension hooks (can inject messages or replace system prompt).
9. Persist initial entries to `SessionManager` (JSONL tree).
10. Dispatch `agent.prompt()` (or `agent.continue()`) and arm settlement tracking.

### Interactive Lab: `prompt()` 10-Gate Preflight Probe (`LAB 3.7`)

Toggle busy state, `streamingBehavior`, missing API keys, and `input` hook interception to see which exact gate accepts, queues, transforms, or rejects a prompt:

<LiveLab id="3.7" />

---

## 4. `agent_end (willRetry)` vs. `agent_settled { aborted }`

A single user prompt can trigger **multiple** underlying `runLoop` executions — for example:
- Attempt 1 hits an overflow → `runLoop` emits `agent_end` (`willRetry: true`), `AgentSession` compacts, and calls `agentLoopContinue`.
- Attempt 2 hits HTTP 529 → `runLoop` emits `agent_end` (`willRetry: true`), `AgentSession` sleeps with backoff, and retries.
- Attempt 3 succeeds → `runLoop` emits `agent_end` (`willRetry: false`), and `AgentSession` emits **`agent_settled { aborted: false }`**.

> **Key Invariant**
> `agent_end` means **one `runLoop` invocation ended** (and may carry `willRetry: true`). **`agent_settled`** fires **exactly once per settled prompt lifecycle**, carrying `{ aborted: boolean }`, *after* all retries, compactions, steering, and follow-ups finish.

### Interactive Lab: `agent_end (willRetry)` vs. `agent_settled` Trace (`LAB 3.8`)

Inject an overflow + compaction or transient 529 retry and watch `agent_end` fire multiple times while `agent_settled` fires strictly once at the end:

<LiveLab id="3.8" />

---

## Try Breaking This

1. **Steering during `prepareNextTurn`**: Suppose auto-compaction takes 3 seconds inside `prepareNextTurn`, and the user submits a Steering message while compaction is running. Look back at the snippet from `agent-loop.ts`: why does `runLoop` poll `getSteeringMessages()` again right after `prepareNextTurn` *only* when `pendingMessages.length === 0`?
2. **Parallel vs. Sequential race**: Two parallel `edit` calls target the *same* file path `src/utils.ts`. Since `runLoop` executes tools concurrently with `Promise.all`, what stops both `edit` calls from clobbering each other's disk writes? (Hint: `file-mutation-queue.ts` in [Ch 04](/pi-agent/ch04/coding-agent-core)!)
3. **Aborted settlement**: If the user hits `Esc` during a 5-second retry backoff, what is the value of `aborted` on the final `agent_settled` event?

**Next**: [Ch 04 · 10-Section System Prompt, 8 Built-in Tools, JSONL Tree & Compaction →](/pi-agent/ch04/coding-agent-core)

> **Sources**: `packages/agent/src/agent-loop.ts`, `packages/agent/src/types.ts`, `packages/coding-agent/src/core/agent-session.ts`.
