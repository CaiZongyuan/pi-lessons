---
title: "Ch 04 · 10-Section System Prompt, 8 Built-in Tools, JSONL Tree & Compaction"
---

<div class="section-kicker">PI AGENT · CH 04 · CODING AGENT CORE</div>

# Ch 04: 10-Section System Prompt, 8 Built-in Tools, JSONL Tree & Compaction

## Watch It Break: Four Core Coding-Agent Failure Modes

Even with a rock-solid `runLoop` ([Ch 03](/pi-agent/ch03/agent-loop)), four real-world coding scenarios immediately shatter a naive agent:

1. **Prompt cache thrashing**: Rewriting one flat `systemPrompt` string every time a skill or tool changes invalidates 100% of Anthropic/OpenAI prompt caching on every turn.
2. **Silent file corruption & Windows truncation**: `str.replace()` matches only the first occurrence (even when a curly-quote twin exists 30 lines below), `rg` picks up a user's `RIPGREP_CONFIG_PATH` flags and breaks JSON parsing, and Windows Git Bash truncates shell commands longer than 8 KB when passed via `argv`.
3. **Destructive undo**: Overwriting a flat `messages.json` array makes branching impossible — once you backtrack from a failed deploy, the earlier branch is gone forever.
4. **Mid-tool compaction splits**: Cutting conversation history right before a `toolResult` leaves an assistant `toolCall` dangling in the summary and an orphaned `toolResult` in the kept messages — triggering HTTP 400 on the very next turn.

`packages/coding-agent/src/core/` solves all four with deterministic, append-only data structures.

---

## 1. The 10-Section System Prompt (Including `<model>`)

In Pi `v1.11.0`, the system prompt is **not** a monolithic string — it is an **ordered map of named sections** (`SystemPromptSections = Record<string, string>`) constructed by `buildSystemPromptSections()` (`packages/coding-agent/src/core/system-prompt.ts:138`). `preamble` is untagged text; every other section is wrapped in `<name>\n...\n</name>` so subsequent turns can diff and patch individual sections without rewriting earlier messages.

| Order | Section Key | Default Prompt? | Omitted When / Special `v1.11.0` Behavior |
| --- | --- | --- | --- |
| 1 | `preamble` | Yes (1 of 6) | Untagged. Replaced verbatim by `SYSTEM.md` or `--system-prompt`, which also omits sections 2–4. |
| 2 | `tools` | Yes (2 of 6) | Default prompt only. Lists `- name: promptSnippet` for non-hidden declared tools (or `(none)`). |
| 3 | `rules` | Yes (3 of 6) | Default prompt only. Deduplicated rules from `buildRules()` (adapts to `bash` / `powershell` / `grep` / `find` / `ls`). |
| 4 | `docs` | Yes (4 of 6) | Default prompt only. Pointers to `README`, `docs/`, `examples/` — read only when asked about Pi itself. |
| 5 | `addendum` | Optional | From `APPEND_SYSTEM.md` / `--append-system-prompt`; omitted when empty. |
| 6 | `project_context` | Optional | Wraps `AGENTS.md` / `CLAUDE.md` files in `<project_instructions path="...">`; omitted when empty. |
| 7 | `skills` | Optional | Included only when `read` or `bash` is selected (even if hidden behind Codemode → `"indirect"`) and skills exist. |
| 8 | `model` | **Yes (5 of 6, New!)** | Renders `You are powered by the model ${name} (id: ${id}, provider: ${provider}).` Follows model switches! Added because models like Qwen4 reason significantly less when unnamed. |
| 9 | `cwd` | Yes (6 of 6) | Always emitted with `/` separators. Deliberately omits wall-clock time/date so prefix caches stay stable! |
| 10 | `<custom>` | Optional | Extension sections via `systemPromptOptions.sections` matching `/^[a-z][a-z0-9_-]*$/` (cannot be `preamble`). |

When any section changes mid-session (e.g., switching models updates `<model>`, or loading an MCP server updates `<tools>`), `diffSystemPromptSections(prev, cur)` emits a **section patch** (`{ sectionName: fullNewText }` or `{ sectionName: null }` to remove) in a new `SystemMessage` — never mutating earlier messages.

<ManualFigure id="4.1" />

---

## 2. The 8 Built-in Tools & `edit`'s 6-Gate Algorithm

`packages/coding-agent/src/core/tools/index.ts` ships **8 built-in tools** (`createCodingTools()` enables 4 by default: `read`, `bash`, `edit`, `write`; `createReadOnlyTools()` selects `read`, `grep`, `find`, `ls`; plus Windows-native `powershell`):

| Tool | Source | Key `v1.11.0` Engineering Invariant |
| --- | --- | --- |
| `read` | `tools/read.ts` | **Streaming chunk reader** (`ops.createReadStream` for streamable `offset`/`limit` ranges) avoids buffering massive files into RAM; auto-detects and resizes images. |
| `bash` | `tools/bash.ts` | Supports `commandTransport: "env"` — on Windows Git Bash, passes the script through **`PI_BASH_COMMAND`** env var (`v1.8.0`), eliminating >8 KB `argv` truncation and newline corruption. |
| `powershell` | `tools/powershell.ts` | Native PowerShell execution for Windows hosts (`createPowerShellToolDefinition`). |
| `grep` | `tools/grep.ts` | Invokes **`rg --no-config --json --line-number --color=never --hidden`** so a user's `RIPGREP_CONFIG_PATH` can never violate tool contract flags. |
| `find` / `ls` | `tools/find.ts`, `tools/ls.ts` | Bounded, `.gitignore`-aware file discovery with deterministic truncation metadata. |
| `write` | `tools/write.ts` | Serialized through `file-mutation-queue.ts` per realpath so parallel tool calls never race on the same file. |
| `edit` | `tools/edit.ts`, `edit-diff.ts` | **6-gate algorithm** (below) + **`widenReplacementsToLines()`** + **keeps leading `@`** in real file paths (only CLI `@file` args strip leading `@`, preventing `@types` / `@scope` breakage). |

### Why `edit` Needs 6 Gates + `widenReplacementsToLines()`

`edit` executes every mutation behind a per-realpath queue (`file-mutation-queue.ts`) and validates **all edits against the original file** through 6 sequential gates:
1. **Read & BOM/LF normalize**: Strip UTF-8 BOM, detect CRLF vs. LF, reject empty `oldText`.
2. **Exact-first, fuzzy-fallback match**: Try exact matching on every edit; if any edit misses, normalize the whole batch via `normalizeForFuzzyMatch()` (NFKC, strip trailing line whitespace, smart quotes → ASCII, Unicode dashes → `-`, special spaces → space).
3. **Uniqueness check in fuzzy space**: Even if exact matching found 1 hit, uniqueness is verified in fuzzy space so a smart-quote twin on another line cannot hide silently!
4. **Sort & overlap rejection**: Sort spans by offset and reject overlapping ranges (`edits[i] and edits[j] overlap`).
5. **No-op rejection & `widenReplacementsToLines()`**: On the fuzzy path, `widenReplacementsToLines()` expands each replacement strictly to the lines it touches, rewriting only those lines while preserving original bytes/formatting on every untouched line; rejects byte-identical no-ops.
6. **Single atomic write path**: Restore BOM and per-line original endings (`applyReplacementsToOriginal`), write disk once, and return a 4-line-context unified diff.

<ManualFigure id="4.3" />

---

## 3. Append-Only JSONL Tree & `SessionManager.open()` Scoping

Every session file (`~/.pi/agent/sessions/.../*.jsonl`) is an **append-only tree** where line 1 is a `session` header (version 3, **not** a tree node) and every subsequent line carries `{ id, parentId, type, ... }`.

- **Branching never rewrites history**: Calling `branch(entryId)` moves only the in-memory `leaf` pointer. Existing lines on disk are immutable.
- **Reopening deterministically picks the last appended line**: On reopen, `_buildIndex()` walks file order and sets the active leaf to the final entry, reconstructing the active context path from `leaf → root` via `parentId` links (`buildSessionProjection()`).
- **Scoped `SessionManager.open(path, sessionDir?, cwdOverride?)`**: Reopening a session explicitly scopes its persistence directory (`sessionDir`) and working-directory override (`cwdOverride`) so imported or resumed trees never leak into the wrong workspace folder.

<ManualFigure id="4.6" />

---

## 4. Compaction Cuts, `turnPrefixMessages` & `notices.compactionCosts`

When projected context tokens approach `contextWindow - reserveTokens` (or after `isContextOverflow()` triggers recovery), `packages/coding-agent/src/core/compaction/compaction.ts` compresses older history **by appending one `compaction` entry** — again never mutating earlier JSONL lines:

1. **Backward token walk**: Counts backward from the newest entry to preserve `keepRecentTokens` verbatim.
2. **Valid cut-point alignment (`findProjectedCutPoint`)**: **A cut point can NEVER land on a `toolResult`!** If the candidate falls on a `toolResult`, the cut slides forward to the next valid user or assistant boundary so `toolCall` and `toolResult` stay on the same side.
3. **Split-turn prefix summarization (`turnPrefixMessages`)**: If a single giant agent turn spans more tokens than `keepRecentTokens`, the cut lands mid-turn (on an `assistant` message). Messages from that turn's `user` prompt up to the cut become **`turnPrefixMessages`**, summarized in a dedicated call (`≤ 0.5 × reserveTokens`, default 8,192) separately from older history (`≤ 0.8 × reserveTokens`, default 13,107).
4. **Full system-prompt snapshot + cost visibility**: The appended `compaction` entry stores `{ summary, firstKeptEntryId, systemMessage }` (replacing older pre-cut system messages during projection). In `v1.6.1+`, setting `notices.compactionCosts` surfaces the exact dollar and token cost of compaction LLM calls directly in the UI.

<ManualFigure id="4.8" />

---

## Try Breaking This

1. **Test the fuzzy-dup footgun**: In `FIG. 4.3` above, select the *"精确唯一但模糊重复"* preset. Why does `edit` refuse to write even though exact string search matched exactly once?
2. **Branch without appending**: In `FIG. 4.6`, switch between `branch(u1)` and `reopen`. If you call `branch(u1)` and immediately exit Pi *without* sending a new message, which leaf is active when you reopen the file?
3. **Drag the compaction slider onto `T` (`toolResult`)**: In `FIG. 4.8`, slide the candidate cut onto a green `T` entry. Watch how the scissors jump forward and check when `turnPrefixMessages` appears vs. stays empty.

**Next**: [Ch 05 · Config Schemas, Trust Ladder, 35-Method Extensions & Modes →](/pi-agent/ch05/config-trust-extensions)

> **Sources**: `packages/coding-agent/src/core/system-prompt.ts`, `packages/coding-agent/src/core/tools/{index,read,bash,grep,edit,edit-diff,path-utils}.ts`, `packages/coding-agent/src/core/session-manager.ts`, `packages/coding-agent/src/core/compaction/compaction.ts`.
