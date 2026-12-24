---
title: "Pi Durable · Zero to Hero"
outline: false
---

<div class="section-kicker">PI TECHNICAL SERIES · BOOK 02 · v1.11.0</div>

# Pi Durable: Zero to Hero

<div class="book-lede">Survive any `SIGKILL`, laptop sleep, or network cut: turn an in-memory coding loop into a crash-safe, group-committed, signal-parked durable agent engine.</div>

Synchronized 100% with **Pi Monorepo `v1.11.0`** (`packages/durable` — 35,426 LOC TypeScript + 7,744-line spec — and `packages/env` — 3,591 LOC TypeScript + 18,480 LOC Rust, commit `a6f957f279`).

Every chapter follows a **Zero-to-Hero progression**: inject a real `SIGKILL`, storage fault, or compaction race into the previous design, trace why it breaks on disk, examine the exact `v1.11.0` invariant that eliminates it, and verify it live in the embedded interactive lab.

> **Key Invariant**
> **The Core Rule**: Every durable state change passes through one atomic commit gate (`Storage.commit`), and every external side effect (LLM call, shell command, HTTP request) runs **strictly outside** any storage transaction — bracketed inside a **Side-Effect Sandwich** (`intent checkpoint → external call → result commit`).

## Zero-to-Hero Learning Roadmap

| Lesson | Topic | Production Failure It Solves | Interactive Labs |
| --- | --- | --- | --- |
| [Lesson 0: Zero to Hero](/pi-durable/zero-to-hero) | Build a Crash-Safe Mini-Durable from Scratch | `SIGKILL` at `deploy()` step 6/10 leaves JSONL blind to whether side effects fired | — |
| [Ch 01 · Atomic Commit Gate](/pi-durable/ch01/atomic-commit-gate) | Core Rule, Revised Invariants & 17-Commit Turn | Torn writes across transcript/docs/tasks, fsync bottleneck (`persistWithinMs = 1000`), crash-retry loops | `LAB D.1.4` |
| [Ch 02 · Mutation Queue & Failures](/pi-durable/ch02/mutation-queue-failures) | Records, Group Commit & `SessionFailed` | Split-brain writes after failed commits, 4 ms disk latency capping throughput at ~5 runs/s | `LAB D.2.4` |
| [Ch 03 · Conversations & Context](/pi-durable/ch03/conversations-context) | Entries, 10 Context Rules & `control.handoff` | Cache-busting non-leading system prompts, orphaned tool calls on forks, multi-branch races | `LAB D.3.2` |
| [Ch 04 · Documents & Revisions](/pi-durable/ch04/documents-revisions) | Typed Docs, Required `checkpointWhen` & `LiveDoc` v4 | Unbounded delta chains, lost fork time-travel, losing `runFailure` when idle | `LAB D.4.5` |
| [Ch 05 · Tasks, `sleeping` & Signals](/pi-durable/ch05/tasks-sleeping-signals) | 6-State Tasks, `defineSignal`, Sandwich & Concurrency | Hanging processes during human approvals, double-running unsafe side effects, infinite crash loops | `LAB D.5.2`, `D.5.3`, `D.5.7` |
| [Ch 06 · Runs, Replay & Compaction](/pi-durable/ch06/runs-replay-compaction) | Inbox, `pi.live`, Dual `replay: "safe"` & Compaction Races | Stranded queued inputs, auto-replaying destructive tools, stale concurrent compactions | `LAB D.6.2`, `D.6.5`, `D.6.6` |
| [Ch 07 · Extensions, Agents & Subagents](/pi-durable/ch07/extensions-agents-subagents) | 10 Hooks, `pi-schema` Tools, Hot Reload & Parked Subagents | Polling subagent loops wasting CPU/workers, mid-run plugin upgrades breaking tasks | `LAB D.7.3` |
| [Ch 08 · Observation & Transcript](/pi-durable/ch08/observation-transcript) | Windowed `watch()`, `ConversationTranscript` & 10,000-Op Coalescing | Slow browser tabs OOMing servers, double-buffered event streams (`watchEvents()` removed in `v1.5.0`) | `LAB D.8.4` |
| [Ch 09 · 5 Storage Backends](/pi-durable/ch09/storage-backends) | `Memory`, `Sqlite` v3, `Jsonl` `flushDir`, `IndexedDb` & `StoreStorage` | Truncated JSONL tails on power loss, lone-surrogate SQLite corruption, edge/browser persistence | `LAB D.9.5` |
| [Ch 11 · Chord v2 & Rust `pi-env`](/pi-durable/ch11/chord-and-pi-env) | `StoreStorage`, `registryReader` & 18.5K-LOC Rust Daemon | Dropped SSH terminals, Windows orphan grandchildren, NAT-behind machines without open ports | — |

## Start Here

- **Coming from Book 01 (`Pi Agent`)?** Jump straight into [Lesson 0: Build a Crash-Safe Mini-Durable from Scratch](/pi-durable/zero-to-hero) and watch `SIGKILL` hit `deploy()` at step 6/10.
- **Ready for the full multi-process personal OS built on Pi Durable + Chord v2?** Continue to [Book 03 · Pi Roam](/pi-roam/).
- **Looking for the encyclopedic 50-section Chinese reference edition?** Read [Pi Durable Chinese Reference (`/zh-CN/pi-durable/`)](/zh-CN/pi-durable/).

> **Sources**: `packages/durable/docs/spec.md` (7,744 lines), `packages/durable/docs/group-commit.md`, `packages/durable/src/`, `packages/env/docs/`, `packages/env/daemon/src/` at `v1.11.0` (`a6f957f279`). See also [Changelog](/changelog) and [Contributing](/contributing).
