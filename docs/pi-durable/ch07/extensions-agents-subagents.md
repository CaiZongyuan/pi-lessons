---
title: "Ch 07 · 10 Hooks, pi-schema Tools, Hot Reload & Parked Subagents"
---

<div class="section-kicker">PI DURABLE · CH 07 · EXTENSIONS, AGENTS & SUBAGENTS</div>

# Ch 07: 10 Hooks, `pi-schema` Tools, Hot Reload & Parked Subagents

## Watch It Break: Hot-Reloading a Plugin Mid-Run & Polling Subagents

Imagine two classic production failures in extensible agent platforms:
1. **Live plugin reload breaks in-flight runs**: You update a tool extension or system prompt section while 12 conversations are mid-turn. A naive server either restarts the whole process (dropping streams) or silently mutates an old task's schema mid-flight, causing a crash on the next phase.
2. **Polling subagent storms**: A parent coding agent delegates 4 parallel subagents (e.g., test runner, linter, security audit, docs checker). If the parent loops `while (!done) await sleep(2000)`, every waiting parent pins a worker and hammers SQLite with redundant reads!

Pi Durable `v1.11.0` solves both with **10 composable task hooks**, **`pi-schema`-validated typed tools**, **single-entry `pi.system` diffing**, **`registryReader()` live reload**, and **signal-parked subagents (`SubmissionSettled`)**.

---

## 1. The 10 Durable Hooks (`packages/durable/docs/spec.md` §8.3)

Extensions register hooks with `hook(TaskToken, handlers)`. Dispatch matches by task name (so hooks survive task reloads), runs off the commit line in extension order, and records durable first-writer-wins decisions via `api.memo(...)`:

| # | Hook | Composition Semantics | On Ordinary Throw | Added / Updated |
| --- | --- | --- | --- | --- |
| 1 | **`beforeRequest`** | Replacement chain over model request context | Report, continue | Core |
| 2 | **`beforeProviderRequest`** | Replacement chain over raw provider request body | Report, continue | **New (`v1.11.0`)** |
| 3 | **`afterResponse`** | All observers run | Report, continue | Core |
| 4 | **`onYield`** | First non-undefined result wins: continuation or spawned tasks (`live.run.yield`) | Report, continue | Enhanced (`v1.6+`) |
| 5 | **`beforeTool`** | Argument replacement chain; first `{ block }` or `{ sleep }` / `{ wait }` park wins | **Fail-closed: block tool with error text!** | Park gate (`v1.6+`) |
| 6 | **`afterTool`** | Result replacement chain (runs on **all** tool results, including synthetic errors) | Report, continue | Expanded (`v1.11`) |
| 7 | **`afterTools`** | All run; requested `hookTask()`s concatenated in extension order | Report, continue | Subtasks (`v1.6+`) |
| 8 | **`afterRun`** | All observers; requested `hookTask()`s keep `pi.live.run.afterRun` busy until terminal | Report, continue | **New (`v1.6+`)** |
| 9 | **`onRunEnd`** | Read-only post-commit observer (`RunEndApi`), called by *no task*, never awaited/rerun | Report, continue | **New (`v1.11.0`)** |
| 10 | **`beforeCompact`** | First decision wins (override or skip compaction) | Report, continue | Core |

> **Key Invariant**
> Notice **`beforeTool`** is the **only fail-closed hook**: if a `beforeTool` security gate throws an unhandled error, Pi Durable blocks the tool with error text rather than letting an unvetted call execute!

---

## 2. `pi-schema` Tools: `output`, `structuredOutput` & `subject`

`defineTool()` (`packages/durable/src/harness/define.ts`) uses `@earendil-works/pi-schema` end to end (zero `eval`, zero TypeBox dependency):
- **`parameters`**: Validated via compiled `pi-schema` closures before `beforeTool` and `execute`.
- **`output` + `structuredOutput`**: Tools can declare an output schema (`output`) and return machine-validated **`structuredOutput`** alongside human-readable text/images. Invalid `structuredOutput` emits `onReport({ kind: "extension_error" })` rather than silently corrupting downstream consumers (like Codemode scripts or subagent callers).
- **`subject(args)`**: Computes a concise human-readable label (e.g., file path or command snippet) surfaced in `pi.live.tools[]` and `pi.live.nestedTools[]` so UIs display meaningful progress summaries immediately.
- **`wrapTool()` / `wrapSection()`**: Composable decorators for intercepting tools or prompt sections. *(Footgun: wrappers must never introduce their own `ToolPark` — a wrapper that parks independently ends the call with `invalid_park`!)*

---

## 3. Agent Resolution, Single-Entry `pi.system` Diff & `registryReader()` Hot Reload

Every conversation resolves its effective `Agent` (model, tools, sections, hooks, settings) deterministically at phase boundaries:

1. **Single-entry `pi.system` diffing**: Before each LLM request, `pi.generation` compares the desired sections and tool declarations against the replayed transcript state. If nothing changed, **zero** new `pi.system` entries are committed! If a section or tool changed (e.g., after a plugin hot reload), Pi Durable appends **one compact positional `pi.system` diff entry** — keeping earlier transcript entries immutable and prompt caches warm.
2. **Hot reload via `registryReader()` (`packages/durable/src/harness/registry-reader.ts`)**: Adapts reactive registries (such as Chord v2's `RegistryValue<RegistrySnapshot>`) into Durable's `RegistryReader` (`snapshot()` + synchronous `subscribe()`).
   - Running tasks whose definition changed or was uninstalled emit `task_outdated` (`missing_task \| task_too_old \| migration_failed`) and finish cleanly under their old definition or block cleanly (`TaskGraphNode.blocked`) until a compatible definition returns — zero process restarts!

### Interactive Lab: 4-Step Agent Resolution, `pi.system` Diff & Hot Reload (`LAB D.7.3`)

Edit an extension's tools or prompt sections mid-conversation and watch 4-step agent resolution, minimal `pi.system` positional diffing, and cache impact:

<LiveLab id="D.7.3" />

---

## 4. The Parked Subagent Pattern (`SubmissionSettled`)

In `v1.11.0`, delegating work to a subagent requires **zero polling loops** and **zero pinned RAM**:

1. Parent tool creates (or locates) an owned child `ConversationId` (`owner: { taskId }`).
2. Parent atomically admits a submission to the child conversation with **`notify: { taskId: parentTaskId, signal: SubmissionSettled, key }`**.
3. Parent tool returns **`{ kind: "sleep", signals: [{ token: SubmissionSettled, key }] }`** (`ToolPark`).
4. The parent task enters **`sleeping`** — if running in Pi Roam or Cloudflare Durable Objects, the parent worker can hibernate completely!
5. When the child conversation's run finishes (or fails/aborts), the Harness atomically delivers `SubmissionSettled` to the parent task, waking it straight into its continuation phase with the child's final answer entry ID!

---

## Try Breaking This

1. **Wrapper parking trap**: Suppose you use `wrapTool(bashTool, ...)` to add an approval prompt that returns `{ kind: "sleep" }` from inside the wrapper itself instead of using a `beforeTool` hook. Look at `define.ts:53`: what error terminates the call?
2. **Test `onRunEnd` vs. `afterRun`**: If you want to spawn a follow-up durable compaction or summary task *while keeping the conversation visibly busy (`pi.live.run` set)*, should you use `afterRun` or `onRunEnd`? What if you only want to send a fire-and-forget webhook notification after commit?
3. **Subagent abort cascade**: In the parked subagent pattern, if the human clicks Stop on the *parent* conversation while the child subagent is running, what happens to the owned child conversation?

**Next**: [Ch 08 · Windowed `watch()`, `ConversationTranscript` & 10,000-Op Coalescing →](/pi-durable/ch08/observation-transcript)

> **Sources**: `packages/durable/docs/spec.md` (§7–§8), `packages/durable/src/harness/{define,registry-reader,agent,prompt,tool}.ts`.
