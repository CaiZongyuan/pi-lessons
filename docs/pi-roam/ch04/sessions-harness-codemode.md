---
title: "Sessions, Harness, Code Mode, Subagents & Search"
---

<div class="section-kicker">PI ROAM / CH 04 · SESSIONS, HARNESS & CODE MODE</div>

# Sessions, Harness, Code Mode, Subagents & Search

---

Pi Roam runs one isolated 55 MiB Worker per active session while keeping hundreds of sleeping sessions instantly browsable and searchable in the sidebar. This chapter walks from Server-side Desired/Observed metadata and route gating, down into the Worker's Acting/Shaping Durable Harness, 64 MiB QuickJS Code Mode durable parking, same-worker Subagents, cross-session Agent-to-Agent networks, and derived FTS search.

## 1. Desired/Observed Split, `admitRoute` & Return-to-Draft

Creating a session workspace (`pi.sessions.session`, `leaf: true`, `agent: true`) atomically creates its fixed Thing **`AgentKind`** (`pi.sessions.agent`), setting the creator as `Admin` and the session's agent as `Editor`. Crucially, **`AgentKind` lives on the Server, not in the Worker**:

| Plane | Writer | Key Fields | Wakes Worker? |
| --- | --- | --- | --- |
| **Desired** | Humans, settings UI, authorized agents | `model`, `location`, `main` conversation ID, `settings`, `subagents` | **No** (Server SQLite cache) |
| **Observed** | Session Worker via internal `OwnAgent { session }` | `conversations` summaries, `busy`, `active`, `wakeAt` | **No** (sidebar & search read Server) |

Every `OwnAgent` report carries a monotonic **`(ctx.incarnation, seq)`** fence so a slow-exiting old Worker can never overwrite a restarted Worker's observations.

### Server Route Gating (`admitRoute` at `apps/roam/src/server.ts:1273-1284`)

Before relaying any hold to `Session({ session })`, the Server enforces `admitRoute`:
- **Server principal**: always allowed.
- **Any other Session Worker**: **always denied** (`"a worker reaches no other session's worker"`)—zero lateral movement between sessions.
- **Human caller**: reactively observes `SessionAccess { session, callerKey }` and `WorkerRefusals[session]`. Revoking access cuts the relay live.

Inside the Worker, `AgentConversation` (`plugins/sessions/agent-conversation.ts`) maps session access via `admitBySessionAccess` into four Chord ticks: `read` (`view`, `entries`, `image`), `send` (`submit`, `withdraw`), `stop` (`abort`, `cancelCompaction`), and `configure` (`compact`). An internal `SessionControl` contract lets Server-side plugins (HTML Widget `pi.send`, `agent-to-agent`, timers) safely inject messages.

When a user hits **Stop** (`plugins/sessions/stop.ts`), the Worker increments `StopsDoc`, aborts the Durable run, and writes withdrawn **human** inputs into `ReturnsDoc` so they reappear as editable drafts on every open tab for that user—while queued messages from plugins, widgets, or subagents carrying **`onAbort: "keep"`** remain intact.

## 2. Acting (`thingTools`) vs. Shaping (`thingHarness`) & 12 `AgentTools`

Inside each Worker, **`plugins/harness/`** runs `@earendil-works/pi-durable@1.11.0`. Because workspace Things and grants change dynamically at runtime, agent capabilities split into two primitives (`apps/roam/docs/harness.md`):

| Dimension | Acting (`thingTools`) | Shaping (`thingHarness`) |
| --- | --- | --- |
| **Applies to** | Operable entity Kinds (docs, HTML widgets, workspaces, comments) | Environment-shaping Kinds/Interfaces (tool suites, machines, providers, prompts, hooks) |
| **Mounting** | **Always installed**; never opens concrete Things eagerly | **Recomputed reactively** whenever workspace Things or Grants change |
| **Auth & Readiness** | Calls `getThingWith(Kind, id, tick, ctx)` per tool invocation | Reactive `againWhen` & `ready()` wait (capped at `READY_MS = 10s`) |
| **Approval Gates** | Relies on underlying Thing `tx.check` | Registers Durable `beforeTool` hooks that park tasks on **`RequestSettled`** for human approval |

All **12 built-in tool suites** implement the `AgentTools` interface as `override: true` Global seeds (toggleable per-tool or agent-managed via `manage`): `pi.tools.coding`, `pi.model-tools.tools`, `pi.subagents.tools`, **`pi.agent-to-agent.messages`**, `pi.harness.codemode`, `pi.context.tools`, `pi.harness.places`, `pi.docs.tools`, `pi.terminals.tools`, `pi.vcs.tools`, `pi.control.tools`, and `pi.ports.forwards`.

## 3. Code Mode: 64 MiB QuickJS Thread & Durable Approval Parking

Code Mode (`plugins/harness/codemode.ts`, `src/codemode-worker.ts`, and **`codemodeWorker`** at **`apps/roam/src/worker.ts:193-204`**) executes multi-step agent scripts inside `@earendil-works/pi-codemode@1.11.0`:

1. **`tools` global & bijective naming**: Inside Code Mode scripts, direct coding tools sit on `tools` (`tools.read`, `tools.write`, `tools.edit`, `tools.bash`), alongside both flat names (`tools.pi__markdown_documents__document__edit(...)`) and namespaced dot calls (`tools.pi.markdown_documents.document.edit(...)`). Lazy namespaces load on demand via `api(...)` without bloating every prompt.
2. **Lazy 64 MiB QuickJS WASI thread**: Spawns a Node `worker_threads` worker only on first script run with **`CODEMODE_HEAP_BYTES = 64 MiB`** and compile-cache bootstrap (~40 ms → ~20 ms cold start).
3. **Zero-RAM human approval sleep + deterministic replay**: Scripts run under `sandbox.start()`'s deterministic virtual clock/PRNG; every nested tool call runs as a Durable `pi.tool` subtask. When a script hits a `beforeTool` approval gate, pending calls enter Durable `sleeping`—**the 64 MiB QuickJS thread exits immediately, and the entire Session Worker can idle-sleep**. Hours later, human approval triggers **`RequestSettled`**, waking the Worker and replaying the script deterministically: completed `tools.read` calls replay from the durable journal without re-executing, resuming cleanly at the approved line.

<LiveLab id="R.4" />

## 4. Same-Worker Subagents & Cross-Session Agent-to-Agent

- **Subagents (`plugins/subagents`)**: Helper conversations run **inside the exact same 55 MiB Session Worker** (metadata stored on `pi.sessions.agent`), exposed under Code Mode `pi__subagents__tools`. Only the main agent gets `spawn`/`update`/`stop` (`scope: "main"`, blocking recursive spawning); `context: "fork"` forks conversation history **at the turn-entry checkpoint** (or `"fresh"` starts clean) with per-subagent `model`, `location`, and `tools` allowlist.
- **Agent-to-Agent (`plugins/agent-to-agent`)**: Governed by `override: true` **`pi.agent-to-agent.messages`**—each active Thing defines an isolated agent network (overriding in a project creates a fenced network; hiding disables networking). Each session's inbox is `open` or `replies` (automatically tightening to `replies` when a session is `Private`). Every initiated message grants the target a **one-shot `reply`** (`send` back once—no `answer` or `stop`), routed through Server-side `SessionControl` so Workers never connect directly.

## 5. Virtualized Transcript & Zero-Wake Derived Search

- **Transcript (`plugins/transcript/`)**: Uses Durable windowed views (`ConversationWindow` + `ConversationTranscript`) plus native CSS `content-visibility: auto` and `contain-intrinsic-block-size: auto 0px` (`KEEP_ROWS = 30`, `STEP_ROWS = 10`, `TRIM_PAST = 100`), with reverse-flex scroll anchoring for Safari `< 27`, 4 `DetailLevel`s, Elanor `Ticker`/`TextReveal` smoothing, and lazy Shiki/KaTeX/Pele engines with **64-line windowed syntax highlighting (`BLOCK_LINES = 64` at `apps/roam/src/api/v1/web/code-colors.ts:50`)**.
- **Derived Search (`plugins/search/`)**: Open Workers batch-push committed messages into **`<data>/server/search.sqlite`** (intentionally excluded from `pi.backup` because it is rebuildable). `SessionSearch` runs FTS directly on the Server and filters through in-memory `SessionAccess`—waking **0 Workers** with zero existence leaks.

> **Next:** [Chapter 5: Plugin Architecture, RootSet Anti-Hijack & The Apply Loop →](/pi-roam/ch05/plugins-and-apply)

> Sources: `apps/roam/src/server.ts`, `worker.ts`, `codemode-worker.ts`, `src/api/v1/web/code-colors.ts`, `apps/roam/docs/harness.md`, `plugins/sessions/`, `plugins/harness/`, `plugins/subagents/README.md`, `plugins/agent-to-agent/README.md`, `plugins/transcript/`, `plugins/search/`
