---
title: "Pi Agent · Zero to Hero"
outline: false
---

<div class="section-kicker">PI TECHNICAL SERIES · BOOK 01 · v1.11.0</div>

# Pi Agent: Zero to Hero

<div class="book-lede">Build a production coding agent from first principles — from a 15-line streaming call to a branchable, compactable, eval-free, micro-VM-isolated agent runtime.</div>

Synchronized 100% with **Pi Monorepo `v1.11.0`** (commit `a6f957f279`). Rather than dropping you into 265,427 lines of TypeScript and Rust at once, every chapter follows a **Zero-to-Hero progression**:

1. **Watch It Break** — run a real coding prompt (`"Add tests to src/utils.ts and deploy"`) and watch the naive implementation fail under concrete production stress.
2. **The Minimal Fix from Source** — inspect the exact `v1.11.0` data structure, constant, and source path in `packages/*` that fixes it cleanly.
3. **Interactive Lab** — manipulate the invariant live in your browser with `<LiveLab>` and `<ManualFigure>` simulators.
4. **Try Breaking This** — test edge cases before moving to the next layer.

> **Key Invariant**
> Every layer of Pi Agent exists because the simpler version before it failed on a real coding-agent invariant: `toolUse` needs a loop, mid-run interjections need Steering/Follow-up queues, 80-turn histories need safe compaction cuts, cross-provider handoffs need two-pass `transformMessages()`, and edge/CSP runtimes need eval-free `pi-schema` closures.

## Zero-to-Hero Learning Roadmap

| Lesson | Topic | Production Failure It Solves | Interactive Labs |
| --- | --- | --- | --- |
| [Lesson 0: Zero to Hero](/pi-agent/zero-to-hero) | Build a 60-Line Mini-Pi from Scratch | Single-shot `stream()` dies on `toolUse`; naive `while` loop breaks on steering, overflow & model switch | `LAB Z.0` |
| [Ch 01 · Architecture & Monorepo](/pi-agent/ch01/monorepo) | 12-Package Monorepo `v1.11.0` & Lifecycle | Untangling 265,427 LOC across 4 dependency layers from prompt to `agent_settled` | — |
| [Ch 02.1 · Streaming & Wire APIs](/pi-agent/ch02/streaming-and-wire-apis) | 11 Chat APIs, `O(n)` JSON & Handoff | `O(n²)` partial-JSON stalls, foreign `thinking` blocks, orphaned `toolCall` IDs | `LAB 2.3`, `LAB 2.5` |
| [Ch 02.2 · Auth, Cost, Retries & Catalog](/pi-agent/ch02/auth-cost-retries) | Tiered Pricing, 10 OAuth Flows & Overflow | Bedrock throttling misclassified as overflow, tiered price cliffs, silent truncation | `PiOverflowCostLab` |
| [Ch 03 · `runLoop`, Queues & Tools](/pi-agent/ch03/agent-loop) | Nested Loops, Parallel Batches & `agent_settled` | Mid-batch aborts leaving dangling `toolCall`s, UI firing "done" before retries finish | `LAB 3.1`, `LAB 3.2`, `LAB 3.7`, `LAB 3.8` |
| [Ch 04 · Coding Agent Core](/pi-agent/ch04/coding-agent-core) | 10-Section Prompt, 8 Tools, JSONL Tree & Compaction | Cache-busting prompt edits, fuzzy-dup file overwrites, compaction splitting `toolResult`s | `FIG 4.1`, `4.3`, `4.6`, `4.8` |
| [Ch 05 · Config, Trust, Extensions & Modes](/pi-agent/ch05/config-trust-extensions) | 5 Schemas, 6-Rung Trust, 35-Method API & 33 RPC Cmds | Untrusted repo hijacking `.pi/` hooks, fail-open security hooks, headless UI hangs | `LAB 5.6`, `LAB 5.9` |
| [Ch 06 · MCP `2026-07-28`, Codemode & TUI](/pi-agent/ch06/mcp-codemode-tui) | Stateless MCP, QuickJS `api()` & `pi-tui` | 50 MCP schemas drowning context, slow terminal redraws, SSH MCP plumbing | `LAB 6.4`, `LAB 6.6` |
| [Ch 07 · Security, Telemetry & Evals](/pi-agent/ch07/security-telemetry) | Local Trust Boundary, `pi-telemetry` & 9 Evals | Invisible provider latency, unverified doc drift, removed install telemetry | — |
| [Ch 08 · `pi-schema` & Gondolin](/pi-agent/ch08/v111-pi-schema-gondolin) | Eval-Free Compiler & 4 Isolation Patterns | CSP/`--disallow-code-generation` crashes, prompt-injection escaping to host FS/keys | — |

## Start Here

- **New to Pi?** Begin with [Lesson 0: Build a 60-Line Mini-Pi from Scratch](/pi-agent/zero-to-hero) and trace `"Add tests to src/utils.ts and deploy"` end to end.
- **Ready for crash safety (`SIGKILL`)?** Continue to Book 02: [Pi Durable](/pi-durable/).
- **Ready for multi-process personal OS architecture?** Continue to Book 03: [Pi Roam](/pi-roam/).
- **Looking for the encyclopedic Chinese reference edition?** Read the full 39-section [Pi Agent Chinese Reference (`/zh-CN/pi-agent/`)](/zh-CN/pi-agent/).

> **Sources**: `packages/ai/`, `packages/agent/`, `packages/coding-agent/`, `packages/schema/`, `packages/mcp/`, `packages/codemode/`, `packages/tui/`, `packages/telemetry/`, `packages/evals/` at `v1.11.0` (`a6f957f279`). See also [Changelog](/changelog) and [Contributing](/contributing).
