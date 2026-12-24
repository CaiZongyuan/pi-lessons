---
title: "Ch 03 · Transcript Entries, 10-Rule Context Derivation & Handoff"
---

<div class="section-kicker">PI DURABLE · CH 03 · CONVERSATIONS & CONTEXT</div>

# Ch 03: Transcript Entries, 10-Rule Context Derivation & Handoff

## Watch It Break: Why Prompt Caches Break After a Compaction or User Input

Look at the exact order in which durable events happen when a conversation starts or compacts:
1. When a user sends `"Add tests to src/utils.ts and deploy"`, the Harness commits the **`pi.user` entry FIRST** (so the input is durable even before the LLM agent resolves!).
2. Only *then* does `pi.generation` render the system prompt and commit **`pi.system` SECOND**.
3. Now look at the raw entry order on disk: `[user, system, ...]`.
4. After compaction, the active range starts with the kept entries (which may include `assistant` messages!) followed by the new post-compaction `pi.system` baseline: `[compaction_summary, kept_assistant, ..., pi.system_baseline]`.

If you send that raw entry order straight to Anthropic or OpenAI, **providers only recognize a leading `system` message as the initial system prompt and tool set**. A non-leading `pi.system` forces adapters to rewrite the tool list on the next turn and **invalidates 100% of your prompt cache**!

Pi Durable eliminates every transcript edge case — forks, edits, out-of-order tool results, failed assistant turns, resets, and baseline hoisting — with **10 deterministic context derivation rules** (`packages/durable/docs/spec.md §2.1`, implemented in `packages/durable/src/harness/context.ts`).

---

## 1. Transcript Entries & Built-in Kinds

Every transcript entry is an immutable `EntryRecord` with `{ id, conversationId, kind, data, model?, head?, edits? }`. Built-in kinds include:
- **`pi.user`** / **`pi.assistant`** / **`pi.toolResult`**: Standard model-contributing messages.
- **`pi.system`**: Positional system-prompt baseline or section/tool diff patch.
- **`pi.compaction`** / **`pi.reset`**: **Head markers** (`entry.head = EntryId`) that advance where active context begins *without deleting* older entries from storage.
- **`pi.edit`** (or `entry.edits[]`): Branch-local `omit` or `replace` context edits targeting earlier `EntryId`s.

UI views (`Conversation.watch()`) read the raw visible window with head markers in place, while model calls read **`Conversation.context()`** — keeping UI rendering and LLM context derivation cleanly decoupled.

---

## 2. The 10 Deterministic Transcript-to-Context Rules (`spec.md §2.1`)

Given a conversation and an optional cutoff `EntryId`, `deriveRange()` (`packages/durable/src/harness/context.ts:192`) executes **exactly 10 deterministic rules** (and incrementally extends cached ranges via `readContextFrom()` / `advanceRange()` so normal turns don't re-scan history!):

| Rule | Exact Transformation (`packages/durable/docs/spec.md §2.1`) |
| --- | --- |
| **1. Find Head `H`** | Find the newest visible entry `H` at or before the cutoff that carries a `head` pointer (`pi.compaction` or `pi.reset`). |
| **2. Compute Start** | Set `from = H.head`, or the start of the transcript when no `H` exists. |
| **3. Scan Visible Range** | Scan all visible entries from `from` through the cutoff (traversing child entries then parent entries capped at each fork's `parent.at`). |
| **4. Apply Latest Edits** | For every target `EntryId`, the **newest edit in the range wins** (including edits carried on older head markers). `omit` contributes `[]`; `replace` substitutes `edit.messages`. |
| **5. Select Active Entries** | If `H` exists, active entries are **`[H, ...non-head entries in range]`**; otherwise the full scanned range. |
| **6. Preserve System Patches** | Keep every positional `system` message and its section/tool changes in place. |
| **7. Order Tool Results** | Move each assistant's `toolResult`s (found before the next assistant message) directly after that assistant message in **exact `toolCall` order**, ahead of any intervening user or system messages. |
| **8. Synthesize Missing / Drop Unmatched** | For any `toolCall` lacking a result (e.g., fork cut or interrupted tail), synthesize an error `toolResult` (`"Tool result unavailable: history ends before this call completed."`, `details: { reason: "missing_result" }`). Drop stray `toolResult`s with no preceding call. |
| **9. Filter Excluded Messages** | Drop model-less entries and assistant messages whose `stopReason` is **`"aborted"`, `"error"`, or `"deferred"`**. |
| **10. Hoist Baseline `pi.system` (`leadWithSystem`)** | Move the **first** `system` message to index `0` when **either** only `user` messages precede it **or** it is the **baseline `pi.system`** (the first `pi.system` after `H`, or the first `pi.system` with no prior entry carrying a system message, unless targeted by an edit). Any *non-baseline* system message preceded by an assistant message stays in place! |

> **Key Invariant**
> Rule 10 (`findBaseline` + `leadWithSystem` in `context.ts:242-279`) is what preserves prompt-cache stability across durable runs: even though `pi.user` or compaction-kept `assistant` messages were committed *before* `pi.system`, Rule 10 deterministically hoists the baseline `pi.system` to index `0` before every provider request while leaving stored entries untouched.

---

## 3. Forks, Resets & `control.handoff` Continuing the Same Run

- **Forks (`parent: { conversationId, at }`)**: Forking creates a new `ConversationId` pointing at an immutable ancestor `EntryId` (`parent.at`). No entries are copied; context scans simply walk child entries up to `parent.at` and seamlessly inherit parent history.
- **Resets (`Conversation.reset(handoff?)`)**: Appends a `pi.reset` head marker (`head = self.id`) that starts a brand-new context (optionally seeded with a `user` handoff message) while preserving all prior history for UI scrollback.
- **Tool `control.handoff` (`packages/durable/src/harness/generation.ts:1316`)**: A tool can return `{ control: { handoff: "Summary of phase 1; now deploy..." } }`. At the end of the tool round, the last `handoff` in call order appends a `pi.reset` head marker **preceding queued writes/steers** and **continues the exact same active run** in the fresh context — letting long multi-phase workflows reset context budgets cleanly without terminating the user's run or settling submissions early!

---

## 4. Interactive Lab: Transcript → Model Context Rule Stepper (`LAB D.3.2`)

Step through all 10 derivation rules on a real transcript containing a compaction head marker, branch-local edits, an aborted assistant turn, an orphaned tool call, and a post-input `pi.system` baseline:

<LiveLab id="D.3.2" />

---

## Try Breaking This

1. **Test Rule 10's guard**: In `LAB D.3.2`, insert a custom `system` message *before* the baseline `pi.system` ahead of an assistant turn. Why does `findBaseline()` return `null` and refuse to hoist the later `pi.system`?
2. **Fork mid-tool**: Suppose you fork a conversation at `parent.at` pointing to an `assistant` entry that emitted 2 `toolCall`s, *before* the `toolResult` entries were written. Which exact rule makes the forked conversation valid for the next LLM request?
3. **Two tools return `control.handoff`**: In a parallel batch of 3 tools, tool #1 and tool #3 both return `control.handoff`. Which one wins according to `generation.ts:1317`, and why does the reset entry land *before* queued Steering messages?

**Next**: [Ch 04 · Typed Documents, Required `checkpointWhen` & Built-in Docs →](/pi-durable/ch04/documents-revisions)

> **Sources**: `packages/durable/docs/spec.md` (§2.1), `packages/durable/src/harness/context.ts`, `packages/durable/src/harness/generation.ts`, `packages/durable/src/entries.ts`.
