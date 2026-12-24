---
title: "Ch 02.2 · Auth, Tiered Cost, Retries & Catalog"
---

<div class="section-kicker">PI AGENT · CH 02.2 · AUTH, COST & RETRIES</div>

# Ch 02.2: Auth, Tiered Cost, Retries & Catalog

## Watch It Break: When a Rate Limit Triggers Compaction

Suppose your agent is running on Amazon Bedrock and hits a brief burst limit. Bedrock responds with:

```text
ThrottlingException: Too many tokens, please wait before trying again.
```

Watch what happens in a naive agent:
1. Its overflow regex checks `/too many tokens/i` — **it matches!**
2. Instead of waiting 2 seconds and retrying, the agent thinks the context window is full and triggers an expensive lossy **auto-compaction**, throwing away half your conversation history because of a 429 throttle!
3. Worse, if the user crosses a model's 200K-token long-context pricing cliff (where input and output rates jump 2× across the *entire* request), a flat `tokens * rate` estimator silently under-reports actual spend by half.

Pi `v1.11.0` solves these failures with strict failure triage (`NON_OVERFLOW_PATTERNS` before `OVERFLOW_PATTERNS`), unified `retryProviderRequest()`, tiered `calculateCost()`, and an explicit 41-key + 10-OAuth credential resolution chain.

---

## Credential Resolution: 41 Env API Key Vars + 10 OAuth Flows

`@earendil-works/pi-ai` resolves credentials without coupling to Node globals at module load (browser/Vite builds stay clean via guarded dynamic imports in `packages/ai/src/env-api-keys.ts`).

### 1. Environment API Key Discovery (`findEnvKeys` / `getEnvApiKey`)
`packages/ai/src/env-api-keys.ts` maps built-in providers across **41 environment API key variables** (including per-plan fallbacks like `QWEN_TOKEN_PLAN_TEAM_API_KEY` → `QWEN_TOKEN_PLAN_API_KEY`, `XIAOMI_TOKEN_PLAN_{CN,AMS,SGP}_API_KEY`, `ANTHROPIC_AUTH_TOKEN` / `ANTHROPIC_OAUTH_TOKEN` / `ANTHROPIC_API_KEY`, plus ambient credential detection for Vertex ADC and Bedrock AWS profiles/IAM/bearer tokens).

> **Footgun**
> `ANTHROPIC_AUTH_TOKEN` participates in env discovery (`findEnvKeys("anthropic")`), **but `getEnvApiKey("anthropic")` intentionally skips it** because Anthropic requires `ANTHROPIC_AUTH_TOKEN` to travel in `Authorization: Bearer`, not `x-api-key`.

### 2. Ten Built-in OAuth Flows (Including `google-ai-ultra` DPoP)
Every OAuth provider loads lazily via `lazyOAuth()` in `packages/ai/src/providers/*.ts`:

| # | Provider | OAuth Mode / Special Notes (`v1.11.0`) |
| --- | --- | --- |
| 1 | `anthropic` | OAuth login + refresh token flow |
| 2 | `openai` | OpenAI account OAuth |
| 3 | `openai-codex` | ChatGPT / Codex subscription OAuth |
| 4 | `github-copilot` | Device-code subscription OAuth (`isSubscription: true`) |
| 5 | `google-ai-ultra` | **New (`v1.9.0`–`v1.11.0`)** — OAuth with **DPoP (Demonstrating Proof-of-Possession)** cryptographic key binding; opt-in via `@earendil-works/pi-ai/providers/google-ai-ultra` |
| 6 | `openrouter` | PKCE OAuth key exchange |
| 7 | `radius` | Radius gateway OAuth (`loadRadiusOAuth`) |
| 8 | `xai` | xAI OAuth flow |
| 9 | `kimi-coding` | Kimi For Coding OAuth flow |
| 10 | `meta` | Meta OAuth flow |

---

## Tiered Cost Accounting: `calculateCost()`, `imageOutput` & `totalFromProvider`

`calculateCost(model, usage)` (`packages/ai/src/models.ts`) computes per-turn USD cost across five token buckets:

```ts
usage.cost = {
  input:       (rates.input       / 1_000_000) * usage.input,
  output:      (rates.output      / 1_000_000) * usage.output,
  cacheRead:   (rates.cacheRead   / 1_000_000) * usage.cacheRead,
  cacheWrite:  (rates.cacheWrite  / 1_000_000) * usage.cacheWrite,
  imageOutput: (rates.imageOutput / 1_000_000) * (usage.imageOutput ?? 0), // v1.8.0+
  total:       ...,
  totalFromProvider: false,
};
```

Two `v1.11.0` details matter enormously for accurate billing:
1. **Long-context pricing tiers (`ModelCostTier`)**: When `totalInput = usage.input + usage.cacheRead + usage.cacheWrite` crosses a model's tier threshold (e.g. `> 200,000` tokens), `calculateCost` switches to the tier's rates rather than the base rates.
2. **Provider-reported billing (`totalFromProvider: true`)**: Gateways like OpenRouter and `pi-messages` return the exact billed dollar amount (including dynamic routing discounts or image token surcharges via `Usage.imageOutput`). When present, Pi sets `usage.cost.totalFromProvider = true` and preserves the gateway's exact `total` instead of overwriting it with catalog estimates.

---

## Retries & 28-Pattern Context Overflow Triage

### 1. Request-Level Retries (`retryProviderRequest`)
`packages/ai/src/utils/provider-retry.ts` and `packages/ai/src/utils/retry.ts` wrap every provider call:
- Honors HTTP `Retry-After` / `retry-after-ms` headers and exponential backoff with jitter.
- Retries transient HTTP statuses (`408`, `429`, `500`, `502`, `503`, `504`, `529`), network drops, and in `v1.11.0` explicitly matches **`^throttling error:`** (`packages/ai/src/utils/retry.ts:57`) so AWS Bedrock's human-formatted `ThrottlingException` (`"Throttling error: ..."`) retries cleanly instead of aborting the turn.
- Fires `onResponse` on *every* attempt (including retries) so observability hooks see the true retry waterfall.

### 2. Three-Case Context Overflow Detection (`isContextOverflow`)
`packages/ai/src/utils/overflow.ts` determines whether an assistant failure should trigger **auto-compaction** instead of a normal error or retry:

1. **Exclusion gate FIRST (`NON_OVERFLOW_PATTERNS`)**: Matches `/^(Throttling error|Service unavailable):/i`, `/rate limit/i`, and `/too many requests/i`. Any match **immediately returns `false`** — preventing Bedrock's `"Throttling error: Too many tokens..."` from ever mis-triggering compaction!
2. **28 `OVERFLOW_PATTERNS` + Cerebras bodyless 400/413**: Covers token-window and byte-size limits across Anthropic (`prompt is too long`, `request_too_large`), OpenAI (`exceeds the context window`), Bedrock (`input is too long for requested model`), Google, xAI, Groq, OpenRouter, Together, GitHub Copilot, llama.cpp, LM Studio, MiniMax, Kimi, DS4, Mistral, z.ai, Ollama, DashScope/Qwen, OpenCode Go (`decoded body exceeds N bytes`), and raw HTTP `413`.
3. **Silent & Length-Stop Overflows**:
   - **Silent overflow (z.ai style)**: `stopReason === "stop"` yet `usage.input + usage.cacheRead > contextWindow`.
   - **Length-stop overflow (Xiaomi MiMo style)**: `stopReason === "length"`, `usage.output === 0`, and `usage.input + usage.cacheRead >= contextWindow * 0.99`.
   - Plus `isRecoverableLength(message, desiredMaxOutput)` for bounded compact-and-retry when a response hits `length` below the caller's intended output budget.

---

## Model Catalog (`packages/ai/catalog/`)

Static provider metadata lives under **`packages/ai/catalog/`** and compiles into typed per-provider `*.models.ts` modules (stamped by `model-data-generated-at.ts`). Each entry declares `id`, `api`, `provider`, `contextWindow`, `maxTokens`, `input` modalities (`"text" | "image"`), `reasoning` / `thinkingLevels`, tiered `cost`, `promptCache` support, and provider `compat` overrides — keeping runtime startup fast without hitting remote discovery endpoints on boot.

> **Key Invariant**
> Failure triage always runs in strict order: **Auth/4xx fatal** vs. **Non-overflow throttle (`NON_OVERFLOW_PATTERNS` → retry)** vs. **Overflow (`OVERFLOW_PATTERNS` / silent / length-0 → compact & retry)**. Swapping steps 2 and 3 destroys conversation history on transient 429s.

---

## Interactive Lab: Failure Triage & Tiered Pricing Cliff

Scroll right below to manipulate **`PiOverflowCostLab`** (mounted automatically for this chapter): test Bedrock `"Throttling error: Too many tokens"` against `NON_OVERFLOW_PATTERNS`, trigger Xiaomi MiMo length-0 overflow, and drag input tokens across the 200K tiered pricing cliff!

## Try Breaking This

1. **Test the Bedrock trap**: In the lab below, feed `"Throttling error: Too many tokens, please wait"` and compare what happens *with* vs. *without* `NON_OVERFLOW_PATTERNS`.
2. **Silent overflow check**: Pass a response with `stopReason: "stop"`, `input: 180_000`, `cacheRead: 30_000`, and `contextWindow: 200_000`. Why does `isContextOverflow` check `input + cacheRead` instead of `input` alone?
3. **OpenRouter image billing**: When `usage.cost.totalFromProvider === true`, why should downstream dashboards *never* re-run `calculateCost()` over it?

**Next**: [Ch 03 · `runLoop`, Queues, Parallel Tools & `agent_settled` →](/pi-agent/ch03/agent-loop)

> **Sources**: `packages/ai/src/env-api-keys.ts`, `packages/ai/src/models.ts`, `packages/ai/src/utils/overflow.ts`, `packages/ai/src/utils/provider-retry.ts`, `packages/ai/src/utils/retry.ts`, `packages/ai/catalog/`.
