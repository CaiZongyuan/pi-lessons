<div align="center">

# Pi Technical Library

**Understand modern coding agents from first principles — from a 15-line LLM stream to a crash-safe, hot-reloadable personal agentic OS.**

[![Deploy to GitHub Pages](https://github.com/CaiZongyuan/pi-lessons/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/CaiZongyuan/pi-lessons/actions/workflows/deploy-pages.yml)
[![Pi Monorepo](https://img.shields.io/badge/Pi%20Monorepo-v1.11.0%20(a6f957f)-24405e?style=flat-square)](https://github.com/earendil-works/pi)
[![Interactive Labs](https://img.shields.io/badge/Interactive%20Labs-28%20%40ui--sdk%2Fvue-2b6e6c?style=flat-square)](https://caizongyuan.github.io/pi-lessons/)
[![Languages](https://img.shields.io/badge/Languages-EN%20%7C%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87%20%7C%20%E6%97%A5%E6%9C%AC%E8%AA%9E%20%7C%20%ED%95%9C%EA%B5%AD%EC%96%B4-5b4578?style=flat-square)](https://caizongyuan.github.io/pi-lessons/)
[![License: MIT](https://img.shields.io/badge/License-MIT-8c6428?style=flat-square)](LICENSE)

**English** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

[**Read Online (Live Site) ↗**](https://caizongyuan.github.io/pi-lessons/) · [**Changelog**](CHANGELOG.md) · [**Contributing & Translations**](CONTRIBUTING.md)

</div>

---

## Learning Path: Zero to Hero

**Pi Technical Library** teaches the real systems engineering underneath [Pi](https://github.com/earendil-works/pi) (`v1.11.0`) from the ground up:

> **Start with the simplest working prototype → Trigger a real production failure → See why it breaks → Inspect the exact Pi source mechanism that fixes it → Verify the invariant in an interactive lab.**

```text
Stage 0–2 · Pi Agent             Stage 3–4 · Pi Durable + pi-env       Stage 5 · Pi Roam + Chord v2
─────────────────────────        ────────────────────────────────      ─────────────────────────────────
15-line stream()                 Atomic commit gate (17 commits)       "One Pi per person" personal OS
 └─▶ 60-line tool loop            └─▶ Side-effect sandwich              └─▶ Chord 4-phase hot reload
      └─▶ Steering/Follow-up           └─▶ 6-state sleeping + signals        └─▶ <= 55 MiB isolated Workers
           └─▶ JSONL branch tree            └─▶ Group + deferred commits          └─▶ Things/World Rule (c)
                └─▶ Compaction                   └─▶ Rust pi-env daemon                └─▶ Zero-cookie WS auth
                     └─▶ pi-schema / Gondolin         └─▶ Kept PTYs + PQ relay              └─▶ Opaque HTML Widgets
```

---

## Three Complete Books (Synced to Pi `v1.11.0` / `a6f957f`)

| # | Book | Focus & Key Mechanisms | Interactive Labs | Live Entry |
| :-: | --- | --- | :-: | --- |
| **01** | **Pi Agent** | Multi-provider streaming (`pi-ai`), `runLoop` steering/follow-up queues, 10-section system prompt, JSONL branch trees, compaction cuts, `pi-schema` eval-free compiler, MCP `2026-07-28`, Codemode `api()`, TUI diff rendering, and Gondolin micro-VM isolation. | **11 labs** + `LAB Z.0` | [`/pi-agent/`](https://caizongyuan.github.io/pi-lessons/pi-agent/) |
| **02** | **Pi Durable** | Atomic commit gate, `SessionFailed` vs `StorageRequestError`, 10-rule context derivation, 6-state `sleeping` & typed signals (`defineSignal`), side-effect sandwich & dual `replay: "safe"`, group/deferred commits, Chord `StoreStorage`, and the Rust `pi-env` daemon. | **12 labs** | [`/pi-durable/`](https://caizongyuan.github.io/pi-lessons/pi-durable/) |
| **03** | **Pi Roam** | Chord v2 live object kernel, `tx.check` cached tables, Wire v5 `K=2` flow control & zero-parse relays, 4-phase hot reload (`old: true` drain), 55 MiB session workers, zero-cookie auth & Radius `host.v6`, Things/World `Rule (c)`, sandboxed HTML Widgets, and persistent PTYs. | **4 labs** | [`/pi-roam/`](https://caizongyuan.github.io/pi-lessons/pi-roam/) |

---

## Highlights & Interactive Architecture

- **28 Pedagogical Interactive Labs (`@ui-sdk/vue` + `motion-v` + `gsap`)**: Manipulate real invariants—inject `SIGKILL` mid-deploy, test `Rule (c)` vs `here: true` permission ticks, watch Chord `K=2` state-before-result bypass flushes, or simulate Code Mode durable approval parking.
- **Full 4-Language Reading & Interactive Experience**: Complete chapters across **English (`/`)**, **Simplified Chinese (`/zh-CN/`)**, **Japanese (`/ja/`)**, and **Korean (`/ko/`)**, with all **28 interactive labs**, `ManualFigure` diagrams, shared `docs/snippets/` code imports, language-agnostic semantic containers (`::: takeaway`, `::: footgun`, `::: rule`), and a smart cross-locale switcher that maps directly to matching chapters with zero 404s.
- **Wide Ivory-Paper Layout & Independent Collapsible Sidebars**: Independently fold the left book directory (`Hide Menu`) and right outline (`Hide Outline`) with `localStorage` persistence, adaptive zero-scrollbar tables (`ResizeObserver`), and collapsed-by-default source citations.
- **WebMCP Agent-Ready**: Exposes structured `snapshot` / `query` / `act` tools via `document.modelContext` alongside a built-in **Agent View** inspector drawer and `Ctrl/⌘ + K` cross-book command search.
- **Lightweight Lazy Vector Pipeline**: Vector figures split into per-figure lazy JSON payloads (`docs/public/figure-data/`), with zero legacy raster scan bloat.

---

## Local Development & Verification

Requires **Node.js >= 20.19** (22/24 recommended) and **pnpm 11+** (`corepack enable`).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Run the complete CI verification suite locally:

```sh
pnpm prepare:figures                    # Split lazy figure JSONs & build 4-locale search index
pnpm check:assets                       # Verify lazy vector payloads & clean public assets
pnpm typecheck                          # vue-tsc --noEmit
pnpm test                               # Vitest SSR + WebMCP agent compliance tests
PI_PAGES_BASE=/pi-lessons/ pnpm build   # Production VitePress static build
PI_PAGES_BASE=/pi-lessons/ pnpm test:e2e # Playwright Chromium E2E & contrast audit
```

---

## Changelog & Contributing

- See **[CHANGELOG.md](CHANGELOG.md)** for full release history and upstream Pi commit alignments.
- Want to **add another language**, translate deep-dive chapters, or propose a new interactive lab? Read **[CONTRIBUTING.md](CONTRIBUTING.md)**—PRs are very welcome!

---

## Origins, Credits & License

This project originally began as Chinese web reading editions of two publicly released PDF technical manuals on the Pi ecosystem, and has since grown into a multilingual, interactive, source-aligned engineering library covering **Pi Agent**, **Pi Durable**, and **Pi Roam** (`v1.11.0`).

Grateful credit to the creators whose work made this library possible:

- **[Pi Monorepo](https://github.com/earendil-works/pi)** — Built by **Earendil** (Mario Zechner & the Earendil team), the upstream open-source codebase for `pi-ai`, `pi-agent-core`, `pi-coding-agent`, `pi-durable`, `pi-env`, `chord`, `pi-schema`, and `pi-roam`.
- **Pi Technical Manual** — Authored and publicly shared by **Caleb Fahlgren** ([original announcement ↗](https://x.com/calebfahlgren/status/2107199330926899652)), the original foundation of Book 01 (**Pi Agent**).
- **Pi Durable Technical Manual** — Authored and publicly shared by **Lucataco** ([original announcement ↗](https://x.com/lucataco/status/2107230736403013653)), the original foundation of Book 02 (**Pi Durable**).

Site code, interactive labs, build tooling, and original Zero-to-Hero / Pi Roam / `v1.11.0` materials in this repository are released under the **[MIT License](LICENSE)**. Copyrights for the original manuals remain with their respective authors.
