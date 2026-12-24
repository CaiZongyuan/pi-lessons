---
title: Changelog
---

<div class="section-kicker">PI TECHNICAL LIBRARY · CHANGELOG</div>

# Changelog

Every release tracks exact upstream **Pi Monorepo** versions and commit hashes verified against our chapters and interactive labs.

## v0.4.0 — 2026-12-24 · Zero to Hero, 4 Languages & Pi `v1.11.0` Alignment

- **Four-language site & READMEs**: **English (`/`)** is now the default locale, joined by **Simplified Chinese (`/zh-CN/`)**, **Japanese (`/ja/`)**, and **Korean (`/ko/`)** with localized UI chrome, search, glossary hover cards, and 4-language READMEs.
- **"Zero to Hero" learning spine**:
- **Cleaner reading surfaces**: Removed legacy scanned image comparisons and collapsed source disclosures by default.
  - Added interactive 6-stage build-and-break lab **`LAB Z.0`** on the home page taking readers from a 15-line `stream()` to Pi Roam.
  - Added hands-on **Lesson 0: Zero to Hero** kickoff chapters to **Pi Agent**, **Pi Durable**, and **Pi Roam** across all four languages.
- **Renamed `Pi 1.04` → `Pi Agent`**: Updated routes (`/pi-agent/`), book covers, navigation, search, and tests.
- **Full source alignment to Pi `v1.11.0` (`a6f957f`)**:
  - **Pi Agent**: 12 packages + `apps/`, 11 chat / 3 image / 5 classifier APIs, 44 providers, 10 OAuth flows (`+google-ai-ultra` DPoP), `transformMessages()` cross-model thinking drop, Bedrock throttling retryable, 10-section system prompt (`+model`), `pi-schema` eval-free compiler, Codemode `api()` & `inlineBudget = 0`, stateless MCP `2026-07-28`, TUI `readonly string[]` & OSC 7501/7577, Gondolin `0.14.0`, and real `pi-telemetry` producers.
  - **Pi Durable**: 6-state `sleeping` + typed signals, `JoinPolicy: "any"`, `ToolPark` & `beforeTool` sleep gate, deferred commits & group commit, removal of `watchEvents()`/`documentState()`/`retryTask()`, windowed `ConversationTranscript`, 10,000-op coalescing, SQLite schema v3 plain-text strings, `FileSystem.flushDir`, Chord `StoreStorage` / `registryReader`, and Rust `pi-env` daemon.
  - **Pi Roam**: Full source audit of Chord v2 reload invariants, 55 MiB Worker flags, zero-cookie WS auth, Radius `host.v6`, Things/World `Rule (c)` & `here: true` ticks, opaque-origin HTML Widgets, and `pi-env` kept PTYs.
- **Community governance**: Added `CHANGELOG.md` and `CONTRIBUTING.md` (with multi-language translation guide).

## v0.3.0 — 2026-12-24 · Pi Roam Book, Wide Layout & Cleanup

- Added the third book **Pi Roam** (6 chapters, 2 reference sections, 4 interactive labs `R.1`–`R.4`).
- Added independent left/right collapsible sidebars (`Hide Menu` / `Hide Outline`) and eliminated redundant table/figure scrollbars.
- Removed obsolete `sources/` export directories and 20 legacy Python scripts; switched asset verification to pure Node.js.

## v0.2.0 — 2026-12-24 · pnpm, `@ui-sdk/vue` & 23 Interactive Labs

- Migrated to `pnpm@11.22.0`, `@ui-sdk/vue`, `motion-v`, `gsap`, `vue-tsc`, Vitest, and Playwright E2E CI.
- Built 23 interactive labs, WebMCP `Agent View` drawer, `Ctrl/⌘ + K` global search, and lazy per-figure JSON loading.

## v0.1.0 — 2026-12-20 · Initial Reading Editions

- Initial VitePress reading site for Pi and Pi Durable with 129 WebP figures and GitHub Pages deployment.
