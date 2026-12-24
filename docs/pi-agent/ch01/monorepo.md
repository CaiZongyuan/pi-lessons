---
title: "Ch 01 · Architecture & 12-Package Monorepo v1.11"
---

<div class="section-kicker">PI AGENT · CH 01 · ARCHITECTURE</div>

# Ch 01: Architecture & 12-Package Monorepo (`v1.11.0`)

## The Problem: Why Doesn't Everything Live Inside One Package?

If you keep bolting features onto our 60-line Mini-Pi — provider adapters, OAuth login, terminal diff rendering, MCP servers, QuickJS sandboxing, crash-safe storage, and multi-process live workspaces — into a single `coding-agent` package, three things break immediately:

1. **Runtime lock-in**: A Cloudflare Worker or browser tab cannot import Node `fs` or terminal escape-sequence drivers just to validate a tool schema or stream Claude tokens.
2. **Circular dependencies**: If extensions, durable workflows, and the CLI all import each other's globals, changing one tool signature breaks every consumer.
3. **Leaky abstractions**: In Pi `v1.0.4`, an experimental client/server stack (`pi-server`, `pi-client`, `pi-protocol`, and ~9.9K LOC under `packages/coding-agent/src/experimental/`) sat tangled inside the coding agent.

In **`v1.11.0` (`a6f957f279`)**, Pi solved this by deleting the legacy experimental stack (`v1.2.0`), adding eval-free `@earendil-works/pi-schema` (`v1.5.0`), and organizing the entire repository into **12 cleanly layered library packages** totaling **265,427 lines of source** (246,947 TypeScript + 18,480 Rust in `pi-env`) plus a separate top-level **`apps/`** directory (`apps/roam`, `apps/roam-mac`, `apps/roam-windows`, and retiring prototype `apps/p2`).

---

## The 12-Package Monorepo (`v1.11.0`)

| Package Dir | npm Package (`v1.11.0`) | Source LOC | Layer | Responsibility |
| --- | --- | --- | --- | --- |
| `packages/schema` | `@earendil-works/pi-schema` | 4,307 | L0 · Foundation | Zero-dep, eval-free JSON Schema Draft 2020-12 / 7 closure compiler (8.5 KB gzip) |
| `packages/telemetry` | `@earendil-works/pi-telemetry` | 1,473 | L0 · Foundation | Context propagation, span links, metrics, `TelemetryStore`, `renderTrace()` |
| `packages/ai` | `@earendil-works/pi-ai` | 28,609 | L1 · Model Wire | 11 chat APIs, 3 image APIs, 5 classifier APIs, 44 providers, 10 OAuth flows, `O(n)` streaming |
| `packages/tui` | `@earendil-works/pi-tui` | 18,805 | L1 · Terminal UI | Diff renderer (`readonly string[]`), adaptive `[16ms, 100ms]` pacing, incremental `Editor`, OSC 7501/7577 |
| `packages/agent` | `@earendil-works/pi-agent-core` | 2,328 | L2 · Loop Core | Minimal `runLoop`, Steering/Follow-up queues, parallel tool batches, `Agent` class |
| `packages/mcp` | `@earendil-works/pi-mcp` | 5,430 | L2 · Protocols | Stateless MCP `2026-07-28` (`server/discover`), `PipeTransport`, two-half `/oauth` |
| `packages/codemode` | `@earendil-works/pi-codemode` | 3,965 | L2 · Sandbox | QuickJS script runner, `api()` discovery, deterministic `sandbox.start()`, `/portable`, `/cloudflare` |
| `packages/env` | `@earendil-works/pi-env` | 3,591 TS + 18,480 Rust | L2 · Execution | Cross-OS execution daemon, binary framing v1, `pi-env hold` kept PTYs, `X25519MLKEM768` Radius relay |
| `packages/chord` | `@earendil-works/chord` | 85,749 | L3 · Live Runtime | Cross-process live objects, SQLite delta store, Wire v5 `K=2`, 4-phase hot reload |
| `packages/durable` | `@earendil-works/pi-durable` | 35,426 | L3 · Durable Engine | Atomic commit gate, 6-state tasks (`sleeping` + signals), group/deferred commits, 5 storage backends |
| `packages/coding-agent` | `@earendil-works/pi-coding-agent` | 74,394 | L4 · CLI Harness | `AgentSession`, 10-section prompt, 8 tools, JSONL tree, compaction, 35-method extensions, 5 modes |
| `packages/evals` | `@earendil-works/pi-evals` | 1,348 | L4 · Verification | Dockerized benchmark runner: 3 host evals + 6 docs evals |

### Top-Level `apps/` Directory

| App Dir | Role in `v1.11.0` |
| --- | --- |
| `apps/roam` | `@earendil-works/pi-roam@1.11.0` — personal agentic OS ("One Pi per Person") built directly on `chord`, `pi-durable`, `pi-ai`, `pi-env`, `pi-codemode`, `pi-mcp`, and `pi-schema` (zero dependency on `pi-coding-agent`). See [Book 03 · Pi Roam](/pi-roam/). |
| `apps/roam-mac` / `apps/roam-windows` | Native desktop shells hosting Pi Roam. |
| `apps/p2` | Retiring transitional prototype superseded by `apps/roam`. |

### Headline Numbers Verified Against `v1.11.0` (`a6f957f279`)

| Dimension | Exact Count | Where Defined |
| --- | --- | --- |
| Chat / Generation Wire APIs | **11** | `KnownApi` in `packages/ai/src/types.ts` |
| Image Generation Wire APIs | **3** | `KnownImageApi` (`openrouter-chat-images`, `openrouter-images`, `pi-image`) |
| Classifier / Decision APIs | **5** | `KnownClassifierApi` (`typesafe-system-one`, `cloudflare-workers-ai-system-one`, `llama-cpp-classify`, `openai-decisions`, `pi-decision`) |
| Built-in Model Providers | **44** | `KnownProvider` in `packages/ai/src/types.ts` |
| Built-in OAuth Flows | **10** | `packages/ai/src/providers/*.ts` (incl. `google-ai-ultra` DPoP) |
| Built-in Coding Agent Tools | **8** | `read`, `bash`, `powershell`, `edit`, `write`, `grep`, `find`, `ls` |
| `ExtensionAPI` Methods | **35** | `packages/coding-agent/src/core/extensions/types.ts` |
| RPC Commands | **33** | `packages/coding-agent/src/modes/rpc/rpc-types.ts` |

---

## The 4-Layer Dependency Graph

Notice how clean the DAG is — arrows point strictly downward, and **Pi Agent** (`coding-agent`) and **Pi Durable / Pi Roam** share the exact same L0–L2 foundation without dragging each other's runtime assumptions along:

```text
Layer 4 (Applications & Harnesses)
  ├── packages/coding-agent (CLI / TUI / RPC / SDK) ───▶ packages/evals
  └── apps/roam (Pi Roam OS) ──────────────────────────▶ (NO dep on coding-agent!)

Layer 3 (State & Live Object Runtimes)
  ├── packages/durable (atomic commits, sleeping/signals, 5 storage backends)
  └── packages/chord   (live objects, Wire v5, 4-phase hot reload, SQLite store)

Layer 2 (Agent Loop, Protocols & Execution)
  ├── packages/agent    (2.3K LOC minimal runLoop + Steering/Follow-up)
  ├── packages/mcp      (stateless 2026-07-28, PipeTransport, /oauth)
  ├── packages/codemode (QuickJS sandbox, api() discovery)
  └── packages/env      (Rust binary daemon, kept PTYs, Radius relay)

Layer 1 & 0 (Wire, Terminal & Zero-Dep Primitives)
  ├── packages/ai       (11 chat / 3 image / 5 classifier APIs, 44 providers)
  ├── packages/tui      (cached diff renderer, incremental Editor, OSC 7501/7577)
  ├── packages/schema   (eval-free closure compiler, 0 runtime deps)
  └── packages/telemetry (spans, metrics, TelemetryStore, renderTrace)
```

> **Key Invariant**
> `packages/agent` is intentionally frozen at ~2,328 lines. It knows nothing about files, JSONL sessions, compaction, terminals, or extensions. All coding-agent features live in `AgentSession` (`packages/coding-agent`), which plugs into `runLoop` strictly through 6 callback hooks.

---

## One Prompt's Lifecycle: From `prompt()` to `agent_settled`

Trace `"Add tests to src/utils.ts and deploy"` across the 4 layers inside `pi-coding-agent`:

1. **Preflight (`AgentSession.prompt()`)**: Passes 10 preflight gates — checks busy state + `streamingBehavior`, runs `input` extension hooks (which can transform or handle slash commands), expands `@file` references and prompt templates, verifies model & auth credentials, and fires `before_agent_start`.
2. **System Prompt Patching**: `buildSystemPromptSections()` builds the ordered 10-section map; `diffSystemPromptSections()` appends a patch `SystemMessage` only for sections that actually changed, keeping earlier prefix bytes cache-warm.
3. **Loop & Context Pipeline (`packages/agent`)**: `runLoop` calls `prepareRequest`, `transformContext` (extensions' `context` / `context_with_system` hooks), `convertToLlm`, and hands the array to `streamFn`.
4. **Wire & `O(n)` Streaming (`packages/ai`)**: `transformMessages()` cleans cross-provider state, `retryProviderRequest()` handles transient 429/5xx/Bedrock throttling, and `StreamingJsonParser` emits incremental `AssistantMessageEvent`s with shared `partial` references.
5. **Parallel Tool Batch**: When the model emits `toolCall`s, `runLoop` validates schemas via `pi-schema` closures, runs serial `beforeToolCall` hooks, executes tools concurrently (default parallel mode), runs `afterToolCall`, and reorders `toolResult`s back into exact source order.
6. **Recovery & Settlement**: If the model overflows or hits a retryable error, `AgentSession` fires `agent_end` with `willRetry: true`, runs auto-compaction or exponential backoff retry, and re-enters `agentLoopContinue`. Only when *no* retry, steering, or follow-up remains does `AgentSession` emit the single terminal **`agent_settled { aborted }`** event.

> **Footgun**
> Never treat `agent_end` as "the agent is finished." During auto-retry or auto-compaction recovery, `agent_end` fires with `willRetry: true` *before* the next attempt begins. UI stop spinners, RPC automation, and OSC 7501 `done` signals must wait for **`agent_settled`**.

---

## Try Breaking This

1. **Dependency boundary check**: Why does `apps/roam` depend on `packages/durable`, `packages/ai`, `packages/mcp`, `packages/codemode`, and `packages/env`, yet have **zero** dependency on `packages/coding-agent`? Trace which capabilities belong to a local terminal harness vs. a multi-session personal OS.
2. **Where does `pi-schema` sit?**: Look at Layer 0. If `packages/ai` validates tool arguments using `pi-schema`, what happens to an older third-party `coding-agent` extension that still writes `import { Type } from "@earendil-works/pi-ai"`? (Preview: `pi-ai-extension-view.ts` in [Ch 05](/pi-agent/ch05/config-trust-extensions) and [Ch 08](/pi-agent/ch08/v111-pi-schema-gondolin).)
3. **Trace the retry boundary**: If a provider returns HTTP 529 on Turn 3, which layer retries *inside* a single request (`retryProviderRequest` in `pi-ai`), and which layer retries *across* turns (`AgentSession` auto-retry)? See [Ch 02.2](/pi-agent/ch02/auth-cost-retries) and [Ch 03](/pi-agent/ch03/agent-loop).

**Next**: [Ch 02.1 · Providers, `O(n)` Streaming & Cross-Provider Handoff →](/pi-agent/ch02/streaming-and-wire-apis)

> **Sources**: `packages/*/package.json`, `packages/ai/src/types.ts`, `packages/agent/src/agent-loop.ts`, `packages/coding-agent/src/core/agent-session.ts`, `packages/coding-agent/src/core/extensions/types.ts`.
