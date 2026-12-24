# Contributing to Pi Technical Library

Thank you for helping make **Pi Technical Library** clearer, more accurate, and accessible in more languages!

This project follows two core principles:
1. **Source-truth first**: Every technical claim, API signature, constant, and file path must be verified against the real [Pi Monorepo](https://github.com/earendil-works/pi) source code — never guessed.
2. **Zero-to-Hero pedagogy**: Prefer concrete, build-it-yourself mental models (minimal working code → real failure injection → exact Pi mechanism → interactive lab) over dry encyclopedia listings.

---

## 1. Ways to Contribute

| Track | What You Can Do | Key Paths |
| --- | --- | --- |
| **Add a New Language** | Translate the UI shell, README, and Zero-to-Hero lessons into Spanish (`es`), French (`fr`), German (`de`), Portuguese (`pt-BR`), etc. | `docs/.vitepress/theme/lib/i18n.ts`, `docs/.vitepress/config.mts`, `docs/<locale>/`, `README.<locale>.md` |
| **Expand Translations** | Translate additional deep-dive chapters in `en`, `ja`, `ko`, or refine technical terminology in `zh-CN`. | `docs/pi-*/`, `docs/ja/`, `docs/ko/`, `docs/zh-CN/` |
| **Upstream Source Sync** | Track new Pi releases beyond `v1.11.0`, update changed behaviors/counts, and record entries in `CHANGELOG.md`. | `docs/`, `CHANGELOG.md` |
| **Interactive Labs** | Build or improve pedagogical `@ui-sdk/vue` + `motion-v`/`gsap` visualizers for non-obvious invariants. | `docs/.vitepress/theme/labs/` |

---

## 2. How to Add a New Language (Locale Guide)

Pi Technical Library uses VitePress native `locales` plus a lightweight reactive UI dictionary.

### Step 1: Add UI & Lab Strings
Edit `docs/.vitepress/theme/lib/i18n.ts`:
1. Add your locale code to `SiteLocale` (e.g., `'fr'`).
2. Add a branch in `normalizeLocale(lang)` and an entry in `MESSAGES['fr']`.
3. Add localized strings in `docs/.vitepress/theme/lib/glossary.ts`, `docs/.vitepress/theme/labs/registry.ts`, `docs/.vitepress/theme/components/figures.ts`, `docs/.vitepress/theme/components/ManualFigure.vue`, and each lab's sibling `*.i18n.ts` dictionary (plus `ZeroToHeroEvolutionLab.vue`).
4. Update `docs/.vitepress/theme/lib/locale-routes.ts` and `docs/.vitepress/manual-markdown.ts` so cross-locale switching and semantic containers (`::: takeaway`, `::: footgun`, `::: rule`, `::: doc-gap`, `::: sources`) recognize the new locale.

### Step 2: Register the Locale in VitePress
Edit `docs/.vitepress/config.mts`:
- Add your locale block under `locales` (`label`, `lang`, `link: '/<locale>/'`, `themeConfig.nav`, `themeConfig.sidebar`, `outline`, `docFooter`).

### Step 3: Create Localized Pages
Create `docs/<locale>/` mirroring the Zero-to-Hero structure:
```text
docs/<locale>/
├── index.md                     # Library home (<BookLibrary />)
├── changelog.md                 # Localized release notes
├── contributing.md              # Localized contribution guide
├── pi-agent/
│   ├── index.md
│   └── zero-to-hero.md          # Lesson 0: Build a 60-line Mini-Pi
├── pi-durable/
│   ├── index.md
│   └── zero-to-hero.md          # Lesson 0: Crash-safe Mini-Durable
└── pi-roam/
    ├── index.md
    └── zero-to-hero.md          # Lesson 0: One Pi per Person
```

### Step 4: Add a Localized README
Create `README.<locale>.md` in the repository root and add a link to the language bar at the top of `README.md` and existing `README.*.md` files.

### Translation Style Guidelines
- **Keep code identifiers, CLI flags, file paths, and protocol names in English** (e.g., `runLoop`, `tx.check`, `SIGKILL`, `pi-env hold`, `Rule (c)`).
- **Preserve the Zero-to-Hero cadence**: Show *why* the simpler design breaks before introducing Pi's abstraction.
- **Prefer shared code snippets**: Place cross-language TypeScript/config code examples in `docs/snippets/` and import them via VitePress `<<< @/snippets/...` so code stays in a single source of truth across locales.
- **Prefer language-agnostic semantic containers**: Use `::: takeaway`, `::: footgun`, `::: rule`, `::: doc-gap`, `::: why`, or `::: sources` instead of relying on language-specific prose prefixes.

---

## 3. Authoring Interactive Labs (`@ui-sdk/vue`)

Every interactive lab must follow these standards:
1. **Pedagogical clarity over eye-candy**: Only visualize genuine state machines, race conditions, invariants, or counterfactual manipulations.
2. **Entry-point imports only**: Import from `@ui-sdk/vue/<component>` (e.g., `@ui-sdk/vue/stepper`, `@ui-sdk/vue/switch`) — never package roots or `@ui-sdk/core/internal/*`.
3. **Accessible & WebMCP-ready**: Every control must have a clear, unique accessible name (`aria-label` or visible label) so `createAgent().snapshot()` and `act()` work cleanly, and must render under SSR (`renderToString`) with zero dangling `aria-describedby` / `aria-labelledby` references.
4. **Register & test**: Register the lab in `docs/.vitepress/theme/labs/registry.ts` and add it to `tests/labs-agent-ready.test.ts`.

---

## 4. Local Setup & Verification Checklist

Requires **Node.js >= 20.19** (22/24 recommended) and **pnpm 11+**.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Before opening a Pull Request, every command below **must exit with code `0`**:

```sh
pnpm prepare:figures
pnpm check:assets
pnpm typecheck
pnpm test
PI_PAGES_BASE=/pi-lessons/ pnpm build
PI_PAGES_BASE=/pi-lessons/ pnpm test:e2e
```

---

## 5. Commit & Pull Request Conventions

- **Write all commit messages and PR titles in English** using [Conventional Commits](https://www.conventionalcommits.org/):
  - `feat(i18n): add French Zero-to-Hero edition and README.fr.md`
  - `docs(pi-durable): align Ch 06 retry semantics with Pi v1.12.0`
  - `feat(lab): add interactive Chord Delta op-folding visualizer`
  - `fix(layout): prevent wide code block overflow on 1280px viewports`
- Update **`CHANGELOG.md`** under an `Unreleased` or new version heading for user-visible content, lab, or translation additions.
- Keep PRs focused and include screenshots or Playwright E2E confirmation for UI/layout changes.
