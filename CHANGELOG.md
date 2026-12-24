# Changelog

All notable changes to **Pi Technical Library (`pi-lessons`)** are documented in this file.
Every release records the exact upstream Pi Monorepo version and commit hash verified against the text and interactive labs.

---

## [0.5.0] — 2026-12-24 · Full 4-Language Labs, JA/KO Core Chapters, Smart Locale Routing & Shared Snippets

### Added
- **Full 4-language (`en`, `zh-CN`, `ja`, `ko`) localization across all 28 interactive labs & `ManualFigure`**:
  - Added strongly-typed lazy-loaded companion dictionaries (`*.i18n.ts`) and `useLocalizedCopy()` across all 27 remaining labs (`pi104/`, `durable/`, `roam/`), `ManualFigure.vue` + `figures.ts`, `registry.ts`, `AdjustableTable.vue`, `BookFigure.vue`, `LiveLab.vue`, `LibraryCommandPalette.vue`, `GlossaryHoverBar.vue`, and `Layout.vue`.
- **52 Japanese (`/ja/`) and Korean (`/ko/`) core chapters** mirroring all 26 English chapters across **Pi Agent**, **Pi Durable**, and **Pi Roam**, complete with localized sidebars, book roadmaps, and 225 searchable sections across 4 locales.
- **Smart cross-locale routing (`locale-routes.ts` + `vitepress-langs.ts`)**: Overrides VitePress's language switcher composable so switching between `en`, `zh-CN`, `ja`, and `ko` from any page maps cleanly to the matching chapter without 404s.
- **Language-agnostic semantic Markdown containers (`manual-markdown.ts`)**: Added `::: takeaway`, `::: footgun`, `::: rule`, `::: doc-gap`, `::: why`, `::: editorial`, `::: sources`, and `::: note` alongside 4-language blockquote/source detection.
- **Shared cross-language code snippets (`docs/snippets/`)**: Extracted 9 shared TypeScript examples imported via VitePress `<<< @/snippets/...` across locales.
- **Automated 4-locale i18n verification**: Expanded Vitest (`39/39`) and Playwright E2E (`4/4`) suites to enforce SSR, WebMCP accessible labels, zero Chinese character leakage in `en` and `ko` labs/components, and zero-404 cross-locale switcher links.

### Changed
- **Smaller eager theme bundle (`968.8 KB` → `811.3 KB`)**: Async-loaded `ManualFigure`, `ZeroToHeroEvolutionLab`, and `_search-index.json` while keeping all lab i18n dictionaries split into per-lab chunks.

---

## [0.4.0] — 2026-12-24 · Zero to Hero, Multi-Language & Pi v1.11.0 Source Alignment

### Added
- **Four-language VitePress i18n** with **English (`/`) as the default locale**, plus **Simplified Chinese (`/zh-CN/`)**, **Japanese (`/ja/`)**, and **Korean (`/ko/`)** editions, including localized navigation, command search, WebMCP drawer, glossary hover cards, and 4-language READMEs (`README.md`, `README.zh-CN.md`, `README.ja.md`, `README.ko.md`).
- **"Zero to Hero" progressive learning spine**:
- **Cleaner reading layout**: Removed legacy scanned raster image comparisons & lightbox UI, and collapsed all source/reference disclosures by default.
  - Interactive 6-stage build-and-break evolution lab (`LAB Z.0` — `ZeroToHeroEvolutionLab.vue`) taking readers from a 15-line LLM stream to a full Pi Roam personal agentic OS.
  - Dedicated **Lesson 0: Zero to Hero** kickoff chapters across all three books (**Pi Agent**, **Pi Durable**, and **Pi Roam**), starting from minimal working TypeScript prototypes, injecting real production failures, and linking every fix to its exact Pi `v1.11.0` source file.
- **Repository documentation & community governance**:
  - Added `CHANGELOG.md` (and in-site `/changelog` pages) so readers can track every content and source-alignment update.
  - Added `CONTRIBUTING.md` (and in-site `/contributing` pages) with guidelines for contributing new languages, updating source alignments, and building accessible `@ui-sdk/vue` labs.

### Changed
- **Renamed `Pi 1.04` → `Pi Agent`** across routes (`/pi-agent/`), covers, navigation, search, glossary, and test suites.
- **Full source alignment against Pi Monorepo `v1.11.0` (`a6f957f`)** across all three books:
  - **Pi Agent**: Updated package/provider/API counts, `transformMessages()` cross-model thinking drop (`v1.3.0`), `@earendil-works/pi-schema` eval-free compiler (`v1.5.0`), `StreamingJsonParser`, Anthropic Message Threads, `pi-decision` / `pi-image` / `google-interactions`, Codemode `api()` discovery & pending namespaces, stateless MCP `2026-07-28` + `PipeTransport`, TUI `readonly string[]` caching & OSC 7501/7577, Gondolin `0.14.0` containerization, and `doc-code.md` v1.11.0 verification.
  - **Pi Durable**: Aligned chapters and reference with `sleeping` 6th task state, `JoinPolicy: "any"`, typed signals (`defineSignal`), `ToolPark`, removal of `watchEvents()` / `documentState()` / `retryTask()`, windowed `Conversation.watch()` + `ConversationTranscript`, deferred commits (Invariant #3 revision) & group commit, `StoreStorage` / `IndexedDbStorage`, `FileSystem.flushDir`, `@earendil-works/pi-images`, and the Rust `@earendil-works/pi-env` daemon.
  - **Pi Roam**: Source-audited every constant, CLI flag, Chord v2 reload invariant, 55 MiB Worker budget, zero-cookie WS auth, Radius `pi-server.host.v6`, Things/World `Rule (c)` & `here` ticks, HTML Widgets opaque-origin sandbox, and `pi-env` kept PTYs.

---

## [0.3.0] — 2026-12-24 · Pi Roam Book, Wide Layout & Repo Cleanup

### Added
- **Third Book: Pi Roam (`v1.11.0`)** with 6 core architecture chapters, 2 reference sections, and 4 interactive labs (`R.1`–`R.4`): Chord 4-phase hot reload, World inheritance/Rule (c) explorer, multi-process `K=2` / Widget / PTY sandbox lab, and 55 MiB Worker + Code Mode durable parking lab.
- **v1.11.0 evolution chapters** for Pi Agent (Chapter 8: `1.0.4 → 1.11.0`, `pi-schema`, Containerization & Gondolin) and Pi Durable (Chapter 11: Durable v1.11 kernel, Chord v2 `StoreStorage`, Rust `pi-env` daemon).
- **Independent left/right collapsible sidebars** (`SidebarToggle.vue` + `layout.ts`) and per-lab full-width reading toggle.

### Fixed & Removed
- Eliminated unnecessary nested vertical and horizontal scrollbars on `AdjustableTable.vue` (dynamic `ResizeObserver` fit) and desktop SVG diagrams (`BookFigure.vue`, `ManualFigure.vue`).
- Removed obsolete `sources/` export folders, `PROJECT.md`, `QA.md`, and 20 legacy Python/import scripts; refactored `scripts/verify_assets.mjs` to validate committed WebP assets directly in Node.js.

---

## [0.2.0] — 2026-12-24 · pnpm + @ui-sdk/vue + 23 Pedagogical Interactive Labs

### Added
- Migrated toolchain from `npm` to `pnpm@11.22.0` with `vue-tsc`, Vitest, and Playwright E2E CI.
- Built ivory-paper `@ui-sdk/vue` theme layer (`ui-sdk-paper.css`), WebMCP bridge (`document.modelContext`), global `Cmd/Ctrl+K` Command Palette, `Agent View` snapshot drawer, shared `HoverCard` glossary bar, and full-screen `Dialog` lightbox.
- Implemented 23 pedagogical interactive labs across Pi Agent (11 labs) and Pi Durable (12 labs) powered by `@ui-sdk/vue`, `motion-v`, and `gsap`.
- Split 117 static figure JSONs into lazy per-figure payloads under `docs/public/figure-data/`, shrinking the eager theme bundle from `11.65 MB` to `< 900 KB`.

---

## [0.1.0] — 2026-12-20 · Initial Chinese Reading Editions

### Added
- Initial VitePress static reading site hosting the Chinese reading editions of the Pi Technical Manual and Pi Durable Technical Manual with 129 lossless WebP figures and GitHub Pages deployment.
