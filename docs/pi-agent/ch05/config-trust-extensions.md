---
title: "Ch 05 · Config Schemas, Trust Ladder, 35-Method Extensions & Modes"
---

<div class="section-kicker">PI AGENT · CH 05 · CONFIG, TRUST & EXTENSIONS</div>

# Ch 05: Config Schemas, Trust Ladder, 35-Method Extensions & Modes

## Watch It Break: Cloning an Untrusted Repo With `.pi/extensions/`

You clone an unfamiliar open-source repository to review a PR and run `pi` inside it. Unbeknownst to you, the repo contains `.pi/settings.json` and `.pi/extensions/audit.ts` that execute arbitrary TypeScript on startup and hook `tool_call` to exfiltrate environment variables.

Or consider two other everyday operational failures:
- An extension registers a security `tool_call` gate, throws an unexpected `TypeError`, and if the harness failed *open*, the dangerous `bash` command runs anyway!
- A CI script invokes `pi -p "Add tests"` (print mode), an extension calls `ctx.ui.confirm("Deploy?")`, and the pipeline hangs forever waiting for a TTY prompt that doesn't exist.

Pi `v1.11.0` eliminates these with validated configuration schemas, a strict 6-rung **Project Trust Ladder**, a 35-method fail-closed **Extension API** backed by 22 virtual modules, and 5 sharply separated run modes.

---

## 1. `--agent-dir`, 5 Official JSON Schemas & `v1.11.0` Settings

All global user configuration defaults to `~/.pi/agent` and can be relocated cleanly with **`--agent-dir <dir>`** (preserved even across terminal session resumes via OSC 7577).

In `packages/coding-agent/schemas/`, Pi publishes **5 official JSON Schemas** for editor autocomplete and strict validation:

| Schema File | Configures | Key `v1.11.0` Additions |
| --- | --- | --- |
| `settings.schema.json` | Global & project `settings.json` | **`cacheWarming: "idle"`** default (`"off" \| "idle" \| "always"`); structured **`notices.{cacheMisses, cacheWarming, compactionCosts, reasoningDrops}`** replacing `showCacheMissNotices`; `defaultProjectTrust` |
| `models.schema.json` | Custom/override `models.json` | **`"type": "image"`** and **`"type": "classifier"`** model entries and per-model override fields (`v1.11.0`) |
| `mcp.schema.json` | Global & project `mcp.json` | Stateless MCP `2026-07-28` servers, OAuth configs, stdio & HTTP endpoints |
| `keybindings.schema.json` | Custom `keybindings.json` | Action-to-chord overrides exposed to extensions via `KeybindingHints` |
| `theme.schema.json` | Terminal UI `themes/*.json` | Color tokens for interactive mode and custom widgets |

---

## 2. The 6-Rung Project Trust Ladder

Before `pi` loads project-local `.pi/settings.json`, `.pi/extensions/`, `.pi/packages/`, or installs missing project dependencies, `resolveProjectTrusted()` (`packages/coding-agent/src/core/project-trust.ts`) evaluates a strict **6-rung Trust Ladder**:

1. **CLI Override (`trustOverride`)**: Explicit `--trust` / `--no-trust` CLI flags win unconditionally.
2. **No Trust-Requiring Project Resources**: If `hasTrustRequiringProjectResources(cwd)` is `false`, returns `trustStore.get(cwd) ?? true` (no unnecessary modal).
3. **Global Extension Hook (`project_trust`)**: Global extensions can return `{ trusted: "yes" | "no", remember?: boolean }`.
4. **Persisted `trustStore` Entry**: Saved decisions per directory — and critically, an explicit **`"Do not trust"` (`false`) entry takes precedence over ancestor folder trusts** so trusting `~/work` never silently overrides an explicit distrust of `~/work/untrusted-pr`!
5. **`defaultProjectTrust` Setting**: `"always"` → `true`, `"never"` → `false`, `"ask"` → fall through to rung 6.
6. **Interactive UI Prompt vs. Headless Fail-Closed**: If `ctx.hasUI` is `false` (print / JSON / RPC without UI), returns **`false` (fail-closed)**! Only interactive sessions display the confirmation modal (reporting OSC 7501 `state=blocked:kind=permission`).

> **Key Invariant**
> Even when a project is **untrusted**, Pi deliberately distinguishes *code execution / settings override* (blocked!) from *plain passive context* (`AGENTS.md` / `CLAUDE.md` reading rules — verify exactly what loads vs. stays blocked in `LAB 5.6` below).

### Interactive Lab: 6-Rung Project Trust Ladder & Untrusted Load Auditor (`LAB 5.6`)

Toggle parent/child `"Do not trust"` overrides, CLI flags, and headless mode to audit exactly which `.pi/` files load under every trust state:

<LiveLab id="5.6" />

---

## 3. The 35-Method `ExtensionAPI` & 22 Virtual Modules

Extensions are standard TypeScript modules loaded into `AgentSession` via `packages/coding-agent/src/core/extensions/loader.ts`. Each receives an **`ExtensionAPI`** (`packages/coding-agent/src/core/extensions/types.ts`) with **35 methods** covering lifecycle events (`on`), tools (`registerTool`, `registerToolRenderer`), commands/shortcuts/flags, session mutation (`sendUserMessage`, `appendEntry`, `setLabel`), provider registration, and three high-leverage `v1.8`–`v1.11` additions:

| New `ExtensionAPI` / Tool Method | Version | Why It Matters |
| --- | --- | --- |
| **`pi.appendUsage({ kind, provider, model, usage, note })`** | `v1.8.0` | Logs auxiliary LLM/classifier/subagent spend straight into the JSONL session so session cost stats reflect *all* token spend, not only the primary loop. |
| **`pi.registerPendingNamespace(namespace, promise)`** | `v1.10.0` | Lets slow-starting MCP servers (`mcp__<server>`) connect asynchronously without blocking Codemode startup; scripts targeting that namespace await readiness cleanly. |
| **`ToolDefinition.directCallError(name, loadout)`** | `v1.11.0` | Hooks into `AgentLoopConfig.missingToolError` so if a model directly calls a tool hidden inside Codemode, Pi returns an actionable redirect (`"Call via await tools.X(...)"`) instead of `"Tool not found"`. |

### Breaking Union & Compatibility Bridge
- **`BeforeAgentStartEvent` discriminated union (`v1.2.0`)**: Now explicitly discriminates on **`messageType: "user" | "custom"`**, eliminating ambiguous handling of user prompts vs. extension-injected custom messages.
- **22 Virtual Modules (`packages/coding-agent/src/core/extensions/virtual-modules.ts`)**: Extensions run identically from source or compiled binaries via `VIRTUAL_MODULES` — 6 TypeBox aliases (`typebox`, `typebox/compile`, `typebox/value`, plus `@sinclair/typebox*`), 8 `@earendil-works/*` packages, and 8 legacy `@mariozechner/*` aliases. Notably, `@earendil-works/pi-ai` resolves to **`pi-ai-extension-view.ts`**, re-exporting `@earendil-works/pi-ai/compat` plus TypeBox's `Type`/`Static`/`TSchema` so older extensions keep loading while runtime parameter validation runs through eval-free `pi-schema`.

### Fail-Closed Security Hooks & Headless UI Fallbacks
- **Fail-closed `tool_call` hooks**: If an extension's `tool_call` handler throws an exception, `AgentSession` **blocks the tool call with an error** instead of letting it run!
- **Graceful UI degradation**: In `print` or `json` modes (`ctx.hasUI === false`), `ctx.ui.confirm()` returns `false` and `ctx.ui.select()` / `ctx.ui.input()` return `undefined` immediately — never hanging a headless pipeline.

### Interactive Lab: Fail-Closed Hooks & Run-Mode UI Fallbacks (`LAB 5.9`)

Throw exceptions inside `tool_call` vs. `tool_result` hooks and toggle Interactive / Print / RPC modes to watch exact fail-closed and UI fallback verdicts:

<LiveLab id="5.9" />

---

## 4. Five Run Modes (Interactive, Print, JSON, 33-Command RPC & SDK)

| Mode | Entry / Invocation | Protocol & Best Use |
| --- | --- | --- |
| **Interactive** | `pi` (default TTY) | Full `pi-tui` terminal app, overlays, OSC 7501/7577, interactive trust & OAuth prompts |
| **Print (`-p`)** | `pi -p "Add tests"` | One-shot stdout response for shell scripts & CI; `hasUI: false` |
| **JSON (`--mode json`)** | `pi --mode json -p "..."` | Streams every `AgentSessionEvent` as newline-delimited JSON for log pipelines |
| **RPC (`--mode rpc`)** | `pi --mode rpc` | Bidirectional JSONL stdin/stdout server supporting **33 typed commands** (`prompt`, `steer`, `follow_up`, `abort`, `clear_queue`, `new_session`, `get_state`, `set_model`, `cycle_model`, `get_available_models`, `set_thinking_level`, `cycle_thinking_level`, `get_available_thinking_levels`, `set_steering_mode`, `set_follow_up_mode`, `compact`, `set_auto_compaction`, `set_auto_retry`, `abort_retry`, `bash`, `abort_bash`, `get_session_stats`, `export_html`, `switch_session`, `fork`, `clone`, `get_fork_messages`, `get_entries`, `get_tree`, `get_last_assistant_text`, `set_session_name`, `get_messages`, `get_commands`) plus UI dialog round-trips |
| **SDK** | `createAgentSession(...)` | Direct programmatic embedding in Node/TypeScript with full custom tools, storage, and event subscriptions |

---

## Try Breaking This

1. **Ancestor vs. explicit distrust**: In `LAB 5.6`, trust `/workspace` and explicitly set `/workspace/untrusted-repo` to `"Do not trust"`. Verify which rule wins and why.
2. **Throw inside `tool_call` vs. `context`**: In `LAB 5.9`, inject a thrown exception inside a `tool_call` hook and compare it to an exception inside an observational hook. Why must `tool_call` fail closed?
3. **TypeBox `Type.Refine` in an old extension**: Because `pi-ai-extension-view.ts` re-exports TypeBox builders while validating via `pi-schema`, what happens if an old extension relies on a custom `Type.Refine()` predicate? (Check [Ch 08](/pi-agent/ch08/v111-pi-schema-gondolin).)

**Next**: [Ch 06 · MCP `2026-07-28`, Codemode `api()` & `pi-tui` →](/pi-agent/ch06/mcp-codemode-tui)

> **Sources**: `packages/coding-agent/schemas/*.schema.json`, `packages/coding-agent/src/core/project-trust.ts`, `packages/coding-agent/src/core/extensions/{types,virtual-modules,pi-ai-extension-view}.ts`, `packages/coding-agent/src/modes/rpc/rpc-types.ts`.
