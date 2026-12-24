---
title: "Ch 02.1 · Providers, O(n) Streaming & Cross-Provider Handoff"
---

<div class="section-kicker">PI AGENT · CH 02.1 · PI-AI WIRE LAYER</div>

# Ch 02.1: Providers, `O(n)` Streaming & Cross-Provider Handoff

## Watch It Break: Three Wire-Layer Bugs That Kill Coding Agents

Take Mini-Pi from [Lesson 0](/pi-agent/zero-to-hero) and run it on real repositories across multiple providers. Within an hour you hit three nasty bugs:

1. **The `O(n²)` partial-JSON cliff**: The model calls `write` with a 150 KB file. Every 100-byte SSE `toolcall_delta` triggers a full-string `JSON.parse()` from byte 0 to render live arguments. Parsing 1,500 chunks of an average 75 KB string burns >110 MB of parser work and pegs a CPU core for seconds.
2. **Cross-model `thinking` contamination**: Turn 1 ran on Claude Opus (emitting signed `thinking` blocks). On Turn 2 you switch to GPT-5 or Gemini. If you forward the Claude `thinkingSignature`, the new provider rejects it; if you downgrade the thinking text into plain assistant prose (as Pi `v1.0.4` used to do), the new model treats internal scratchpad reasoning as part of the visible user-facing answer!
3. **Orphaned `toolCall`s & oversized IDs**: OpenAI Responses emits 450-character tool call IDs containing `|`. Anthropic requires `^[a-zA-Z0-9_-]+$` (max 64 chars). Worse, if a tool batch was aborted or a mid-conversation `SystemMessage` landed between `toolCall` and `toolResult`, strict providers reject the entire request.

`@earendil-works/pi-ai` (`28,609` LOC) solves all three behind one normalized streaming protocol.

---

## 11 Chat Wire APIs (Plus 3 Image & 5 Classifier APIs)

Pi separates **Wire API** (how bytes move over HTTP/WebSocket) from **Provider** (base URL, auth, model catalog, compat quirks). Forty-four built-in providers (`KnownProvider`) multiplex onto just **11 chat wire APIs** (`KnownApi` in `packages/ai/src/types.ts`):

| Wire API (`KnownApi`) | Transport & Notable `v1.11.0` Capabilities |
| --- | --- |
| `anthropic-messages` | Shared SSE parser; **Anthropic Message Threads** (`message-threads-2026-08-12` Beta) enabled automatically when `sessionId` is set — sends only incremental messages and releases thread resources via `@earendil-works/pi-ai/session-resources` |
| `openai-responses` | Stateful/stateless Responses API; encrypted reasoning replay; GPT-6 `configuration_update` reasoning-effort updates without breaking prompt cache |
| `openai-codex-responses` | SSE + persistent WebSocket (`Transport: "sse" \| "websocket" \| "websocket-cached" \| "auto"`) with **`SESSION_WEBSOCKET_MAX_AGE_MS = 45 * 60 * 1000` (45 min)** max session socket lifetime |
| `azure-openai-responses` | Azure deployment routing over Responses wire format |
| `openai-completions` | Broadest compatibility layer (`OpenAICompletionsCompat` flags for DeepSeek, Groq, xAI, OpenRouter, vLLM, Ollama, Qwen, Xiaomi, etc.) |
| `google-generative-ai` | Gemini Developer API (`thoughtSignature` replay on same model) |
| `google-vertex` | Vertex AI (API key or ADC via `GOOGLE_APPLICATION_CREDENTIALS` / `gcloud` default path) |
| `google-interactions` | **New (`v1.9.0`–`v1.11.0`)** — Google Interactions API; pairs with `google-ai-ultra` (explicit opt-in import `@earendil-works/pi-ai/providers/google-ai-ultra` with OAuth DPoP proofs) |
| `bedrock-converse-stream` | AWS Bedrock binary event stream; formats `ThrottlingException` as `"Throttling error: ..."` — **now retryable** via `^throttling error:` (`packages/ai/src/utils/retry.ts`) and excluded from overflow detection |
| `mistral-conversations` | Shared SSE parser for Mistral Conversations |
| `pi-messages` | Radius / Pi gateway wire protocol with native server-side cost attribution |

Alongside chat, `v1.11.0` standardizes **3 Image APIs** (`openrouter-chat-images`, `openrouter-images`, `pi-image`) and **5 Classifier/Decision APIs** (`typesafe-system-one`, `cloudflare-workers-ai-system-one`, `llama-cpp-classify`, `openai-decisions`, `pi-decision`), plus **`CHARS_PER_TOKEN = 3.5`** (`packages/ai/src/utils/estimate.ts`) as the shared fast token estimator used before exact provider usage arrives.

---

## `O(n)` Incremental Streaming & Shared `partial` References

In `v1.5.0`–`v1.6.1`, `pi-ai` replaced repeated full-buffer JSON parsing with **`StreamingJsonParser`** and **`ToolCallArgumentsStream`**, and unified Anthropic, OpenAI Codex, Mistral, and `pi-messages` onto a single SSE parser:

- Each arriving chunk advances an incremental state machine in **strictly `O(n)` total time** across the stream, repairing partial strings/objects in place without re-scanning earlier bytes.
- Every `AssistantMessageEvent` (`start`, `text_start/delta/end`, `thinking_start/delta/end`, `toolcall_start/delta/end`, `done`, `error`) carries `partial: AssistantMessage` — a **single mutated reference** across the stream. Consumers that snapshot earlier frames must clone `partial`, not retain the pointer!
- **Async Auth & `onResponse` on Retries**: Authentication resolves asynchronously inside the stream setup (supporting OAuth refresh and DPoP signing without blocking `stream()` creation), and **`onResponse` hooks now fire on retried attempts as well**, so telemetry and header inspectors see every actual HTTP response, not only the last one.

### Interactive Lab: Streaming Event Grammar, Async Auth & Shared `partial` (`LAB 2.3`)

Step through the unified event grammar, watch async auth resolution, and verify how mutating the shared `partial` object affects naive vs. cloning subscribers:

<LiveLab id="2.3" />

---

## Cross-Provider Handoff: Two-Pass `transformMessages()`

Whenever a session switches models or providers mid-conversation — or replays after an aborted tool batch — every provider adapter runs **`transformMessages(messages, model, normalizeToolCallId)`** (`packages/ai/src/api/transform-messages.ts`).

### Pass 1: Normalize Content & Drop Foreign Thinking (`v1.3+`)

First, `downgradeUnsupportedImages()` replaces image blocks with explicit text placeholders (`(image omitted: model does not support images)` / `(tool image omitted: model does not support images)`) when `model.input` lacks `"image"`. (For Anthropic & Claude on Bedrock, `splitErrorToolResultImages()` also lifts images out of `isError: true` tool results into a captioned follow-up block so the API doesn't reject them.)

Then Pass 1 checks `isSameModel = (msg.provider === model.provider && msg.api === model.api && msg.model === model.id)`:

| Content Block | Same Model (`isSameModel === true`) | Different Model (`isSameModel === false`) |
| --- | --- | --- |
| `thinking` | Kept if `redacted \|\| thinkingSignature` (even when text is empty for OpenAI encrypted reasoning), or if non-empty text | **Dropped (`return []`) since `v1.3.0`** — foreign signatures are invalid, and downgrading scratchpad thoughts into visible text misleads the target model |
| `text` | Kept verbatim (preserving provider-specific signature fields) | Stripped down to clean `{ type: "text", text }` |
| `toolCall` | Kept verbatim (preserving `thoughtSignature`) | Deletes `thoughtSignature`; runs `normalizeToolCallId` and records `originalId → normalizedId` in `toolCallIdMap` so subsequent `toolResult`s remap cleanly |

### Pass 2: Orphan Repair, Error Stripping & Held System Messages

Pass 2 walks the transformed array sequentially:
1. **Errored / aborted assistant turns are skipped**: Any assistant message with `stopReason === "error" || stopReason === "aborted"` is dropped so partial reasoning or broken tool calls never poison the next provider request.
2. **Mid-batch `system` messages are held, not treated as orphans**: If a `SystemMessage` (like a section patch) lands between an assistant's `toolCall` and its `toolResult`s, Pass 2 buffers it in `heldSystemMessages` and emits it *after* the tool results — avoiding false orphan synthesis.
3. **Orphaned `toolCall`s get synthetic error results**: If another `assistant` or `user` message arrives (or history ends) while `pendingToolCalls` still lacks matching `toolResult`s, Pass 2 inserts `{ role: "toolResult", isError: true, content: [{ type: "text", text: "No result provided" }] }`.

> **Key Invariant**
> In `v1.3.0+`, cross-model `thinking` blocks are **always dropped**, never converted to plain text. Meanwhile, same-model `thinking` blocks with `redacted: true` or `thinkingSignature` are preserved *even when `thinking` text is empty* so OpenAI encrypted reasoning and Anthropic redacted thinking round-trip safely.

### Interactive Lab: Two-Pass Cross-Provider `transformMessages()` (`LAB 2.5`)

Switch target models mid-conversation, inject an aborted assistant turn or an orphaned `toolCall`, and inspect Pass 1 and Pass 2 side by side:

<LiveLab id="2.5" />

---

## Try Breaking This

1. **Shared `partial` bug**: Push `ev.partial` directly into a `historyLog.push(ev.partial)` array during a stream and inspect `historyLog[0]` after the stream finishes. Why does `historyLog[0]` show the *completed* response instead of the first token?
2. **Same provider, different model**: Suppose Turn 1 ran `anthropic/claude-opus-4-6` and Turn 2 switches to `anthropic/claude-sonnet-4-5` (same provider and wire API, different `model.id`). Does `isSameModel` evaluate to `true` or `false`, and what happens to Turn 1's `thinking` blocks?
3. **Anthropic Thread leak**: If you create 50 short-lived sessions with unique `sessionId`s and never release session resources, what accumulates in `@earendil-works/pi-ai/session-resources` (and what bounds Codex WebSockets at 45 minutes)?

**Next**: [Ch 02.2 · Auth, Tiered Cost, Retries & Catalog →](/pi-agent/ch02/auth-cost-retries)

> **Sources**: `packages/ai/src/types.ts`, `packages/ai/src/api/transform-messages.ts`, `packages/ai/src/api/anthropic-messages.ts`, `packages/ai/src/api/openai-codex-responses.ts`, `packages/ai/src/utils/estimate.ts`, `packages/ai/src/utils/retry.ts`.
