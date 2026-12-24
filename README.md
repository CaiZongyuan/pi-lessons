# Pi 技术文库

中文说明：[README.zh-CN.md](README.zh-CN.md)

Local-first VitePress technical reading library powered by **pnpm**, **@ui-sdk/vue**, **motion-v**, and **gsap**, covering three complete books synchronized against Pi Monorepo `v1.11.0` (`a6f957f`):

- **Pi 1.04 (+ v1.11 evolution)**: 39 reading/reference sections plus preface, 62 diagrams (11 upgraded to pedagogical interactive labs), and Chapter 8 covering `1.0.4 → 1.11.0`, `@earendil-works/pi-schema`, and Containerization/Gondolin.
- **Pi Durable (+ v1.11 evolution)**: 56 reading/reference sections plus preface, 67 diagrams (12 upgraded to interactive labs), and Chapter 11 covering Durable v1.11 (`sleeping`, signals, deferred/group commits), Chord v2 `StoreStorage`, and the Rust `@earendil-works/pi-env` daemon.
- **Pi Roam (`v1.11.0`)**: 17 reading/reference sections plus preface and 4 mechanism-level interactive labs covering Chord v2 hot reload, process isolation (55 MiB workers), zero-cookie auth & Radius sharing, Things/World authorization, Code Mode durable parking, sandboxed HTML Widgets, and persistent `pi-env` terminals.

## Run locally

Install Node.js LTS (`>= 20.19`, Node 22/24 recommended) and `pnpm` (`corepack enable`):

```sh
pnpm install --frozen-lockfile
pnpm dev
```

For production build, typecheck, unit tests, and Playwright E2E verification:

```sh
pnpm prepare:figures
pnpm typecheck
pnpm test
pnpm build
pnpm preview
```

## Architecture highlights

- **Wide paper-edition layout with foldable sidebars**: Independent desktop toggles for collapsing the left book directory (`收起目录`) and right page outline (`收起大纲`), persisted in `localStorage`, plus one-click full-width reading inside interactive labs.
- **Zero unnecessary table/figure scrollbars**: Adaptive column-fit tables (`ResizeObserver` + keyboard/pointer column resizing) and fluid full-width SVG diagrams with optional `1:1` zoom and full-screen lightbox (`@ui-sdk/vue/dialog`).
- **27 pedagogical interactive labs + WebMCP**: Built with `@ui-sdk/vue`, `motion-v`, and `gsap`, exposing structured `snapshot` / `query` / `act` tools via `document.modelContext` and an inspectable `Agent 视图` drawer.
- **Lazy figure catalog**: Static figure geometry is split into per-figure JSON files under `docs/public/figure-data/`, keeping the main theme chunk lightweight.

## Original manual sources & license

The Pi 1.04 and Pi Durable 1.0.3 manuals were publicly released by their authors; this repository hosts the Chinese reading editions along with source-verified v1.11.0 chapters and the Pi Roam volume:

- **Pi Technical Manual** — <https://x.com/calebfahlgren/status/2107199330926899652>
- **Pi Durable Technical Manual** — <https://x.com/lucataco/status/2107230736403013653>

Site code, interactive labs, and build scripts are licensed under the [MIT License](LICENSE). Original manual copyrights remain with their respective authors.
