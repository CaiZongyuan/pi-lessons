---
title: Contributing & Translations
---

<div class="section-kicker">PI TECHNICAL LIBRARY · CONTRIBUTING</div>

# Contributing & Adding Languages

Pi Technical Library is open source under the [MIT License](https://github.com/CaiZongyuan/pi-lessons/blob/main/LICENSE). Contributions that improve **source accuracy**, **Zero-to-Hero clarity**, **interactive labs**, or **new language translations** are warmly welcomed.

## Adding a New Language (4 Steps)

1. **Translate UI strings** in `docs/.vitepress/theme/lib/i18n.ts` (add your locale key to `SiteLocale`, `normalizeLocale()`, and `MESSAGES`), plus optional entries in `glossary.ts` and `ZeroToHeroEvolutionLab.vue`.
2. **Register the locale** in `docs/.vitepress/config.mts` under `locales` with localized `nav`, `sidebar`, `outline`, and `docFooter`.
3. **Create localized Markdown pages** under `docs/<locale>/`:
   - `index.md` (`<BookLibrary />`), `changelog.md`, `contributing.md`
   - `pi-agent/{index,zero-to-hero}.md`, `pi-durable/{index,zero-to-hero}.md`, `pi-roam/{index,zero-to-hero}.md` (plus any deeper chapters!)
4. **Add `README.<locale>.md`** at the repo root and add it to the top language switcher bar across `README*.md`.

> **Translation Rules**
> Keep code identifiers, file paths, CLI flags, and protocol constants in English (`runLoop`, `SIGKILL`, `tx.check`, `Rule (c)`, `pi-env hold`). Preserve real upstream source citations (`packages/...`, `apps/roam/...`) and the "problem → break → minimal fix → lab" cadence.

## Local Verification Before Opening a PR

```sh
pnpm install --frozen-lockfile
pnpm prepare:figures
pnpm check:assets
pnpm typecheck
pnpm test
PI_PAGES_BASE=/pi-lessons/ pnpm build
PI_PAGES_BASE=/pi-lessons/ pnpm test:e2e
```

## Commit Conventions

Use **English Conventional Commits** for all commits and PR titles (for example, `feat(i18n): add Spanish Zero-to-Hero edition`, `docs(pi-agent): sync Ch 03 with Pi v1.12.0`, `feat(lab): add Chord Delta visualizer`), and record user-facing updates in `CHANGELOG.md` and `docs/changelog.md`.

Full repository guidelines: [`CONTRIBUTING.md`](https://github.com/CaiZongyuan/pi-lessons/blob/main/CONTRIBUTING.md).
