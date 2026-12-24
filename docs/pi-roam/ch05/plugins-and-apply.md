---
title: "Plugin Architecture, RootSet Anti-Hijack & The Apply Loop"
---

<div class="section-kicker">PI ROAM / CH 05 · PLUGINS & APPLY LOOP</div>

# Plugin Architecture, `RootSet` Anti-Hijack & The Apply Loop

---

Pi Roam keeps its base kernel (`apps/roam/src/`) strictly minimal—bootstrap, Chord host glue, Things/World, and plugin management—while shipping every product feature as **44 hot-reloading built-in plugins** (`apps/roam/plugins/`) alongside user-authored and third-party plugins.

## 1. Three Facets, Copy-Boundary Contracts & 6 `BASE_REQUIRED` Plugins

Unlike `p2`, Pi Roam's `KINDS` (**`apps/roam/src/app.ts:36-61`**) defines exactly **three facets**: **`server`**, **`worker`**, and **`web`**. Its SDK packaging split enables hot-reloading across plugin contracts without Server restarts:

| Import Entrypoint | Bundling Strategy | Engineering Rationale |
| --- | --- | --- |
| `@earendil-works/pi-roam/v1`<br>`/v1/server` · `/v1/worker` · `/v1/web` · `/v1/web/kit`<br>`react` / `react-dom` / `@earendil-works/elanor-*` / `@base-ui/react` / `marked` (`web` only) | **Process singleton (External)** | Shares one React context tree, Chord host API, and base type identity; editing base code requires a Server restart |
| `@earendil-works/pi-roam/v1/<plugin>`<br>`/v1/<facet>/<plugin>` | **Tracked copy bundled into importer (`PLUGIN_API_FILES`, `src/install.ts:144-148`)** | **Key to hot reload**: editing a built-in plugin's public contract triggers esbuild to rebuild every importer and hot-reload it—**no Server restart needed** |
| `@earendil-works/pi-roam/v1/testing*` | **Never copied; refused to runtime facets** | Testing utilities (`testing`, `testing/component`, `testing/register`) install process-wide hooks and are restricted to test runners |
| Third-party npm deps | Bundled from nearest `package.json` | Isolates dependency versions (except `chord.external` native modules) |

Because copied contracts do not share JS module identity across bundles, browser plugins share identity via **`namedContext`** (string-keyed React Context), **`Components`** tokens, and **Chord contract name + version**.

### Six `BASE_REQUIRED` Plugins & Pre-Boot `readSelectionStore`

Users can disable nearly any built-in plugin except **6 base-required plugins** (`apps/roam/src/required-plugins.ts:27-34`), their transitive `requires` closure, and Device Policy locks:
- `pi.sign-in` (`server`), `pi.chrome` (`web`), `pi.things` (`web`), `pi.host-bridge` (`server`, `web`), `pi.control` (`server`), and `pi.runner` (`server`, `worker`).

To break the chicken-and-egg boot loop—the enabled-plugin and source tables (`pi.plugin-state.store`) live inside `server/store.sqlite`, yet Chord needs the plugin list *before* starting the host—**`readSelectionStore`** (`apps/roam/src/selection-store.ts`) executes raw SQL directly against `server/store.sqlite` before host boot, verifies schema `fingerprint`s in `chord_tables`, constructs the initial `RootSet`, and then hands ownership back to Chord.

## 2. `RootSet`: Discovery Order & Anti-Hijack Rules (Not an Override Ladder!)

A critical security property in **`apps/roam/src/root-set.ts`** is that Pi Roam's 5 plugin roots define **discovery order—NOT a global "last root wins" override ladder**:

1. **Shipped built-ins**: the 44 plugins distributed with `@earendil-works/pi-roam` (`origin: "earendil"`).
2. **Device Policy admin repositories**: organization plugin directories mandated by admin policy (`required: true`).
3. **Managed plugin sources (`<data>/plugin-sources`)**: third-party npm / Git / folder sources installed via `pi-roam plugin install`, staged first in `<data>/plugin-copies/` (`.pi-roam-copy` marker) and verified before symlinking into `<data>/plugin-sources/`.
4. **Test roots**: `testServer({ plugins })` only.
5. **Owner plugin stack (`stack: "owner"`)**: per-Pi `<config>/plugins/` and shared `~/.config/pi/plugins/`.

Four strict anti-hijack invariants govern discovery across these roots:
- **Shadowing occurs ONLY inside the Owner stack**: within `stack: "owner"`, per-Pi `<config>/plugins/` shadows shared `~/.config/pi/plugins/` for the same plugin name.
- **Reserved namespace refusal**: any non-shipped plugin claiming a `pi.*` or `earendil.*` name is refused outright—third-party or owner folders can never impersonate core plugins.
- **Cross-root duplicate refusal (both sides refused)**: if two different roots define the same plugin name, **both duplicates are refused** rather than silently overriding an admin or shipped plugin.
- **Device Policy & symlink protection**: setting `policy.ownFolder.on = false` disables Owner plugin folders completely (`ownRootsOf` returns `[]`). `RootSet.resolve`/`judging` also resolves realpaths on every scan, throwing `UntrustedFolder` if an owner root symlinks into another root class and `RootMoved` if a root moves mid-discovery.

## 3. `PluginChanges`, `BaseRecords` & `RemountAtApplies`

All mutations that change running code (toggle switches, source installs/updates, `pi.json` edits, `apply`) serialize through one exclusive queue, **`PluginChanges`** (`apps/roam/src/plugin-changes.ts`), maintaining **`OwedState`** (unapplied changes) and supporting targeted **`applyOnly`** rollouts. **`acceptInstalls`** (`src/accepted-installs.ts`) detects fresh `npm install` runs by diffing lockfiles and automatically marks `chord.external` native `.node` packages as restart-required.

Meanwhile, **`BaseRecords`** (`apps/roam/src/base-code.ts`) tracks every loaded base source file across Server, Worker, and Web:

| Edit Scope | Action | Runtime Protection |
| --- | --- | --- |
| Any plugin's `server` / `worker` / `web` code or `/v1/<plugin>` contract | **`pi-roam apply`** | Chord 4-phase hot reload (`Server → Workers → Browser`), zero page reload |
| Base files under `apps/roam/src/` | **`pi-roam restart`** | `apply` sets **`restartNeeded`** and **holds back Web bundle publication** so new clients never talk to an old base; `startCheck` gates the restart |
| Native `chord.external` package install/upgrade | **`pi-roam restart`** | `acceptInstalls` flags restart required; refuses loading duplicate native binaries in-process |

When new web bundles apply in the browser, **`RemountAtApplies`** (`apps/roam/src/api/v1/web/remount.ts`, `src/web/page.tsx`) cleanly remounts the React root **without `location.reload()`**, keeping the current URL/history, warm Chord references in `HeldStore`, scroll positions, and unsent drafts persisted in versioned `PageSlot` browser storage (`evict: "last"` LRU).

> **Next:** [Chapter 6: Page Host, Apps, Native Shells, Opaque Widgets & Persistent Terminals →](/pi-roam/ch06/apps-widgets-terminals)

> Sources: `apps/roam/src/app.ts`, `install.ts`, `required-plugins.ts`, `selection-store.ts`, `root-set.ts`, `plugin-changes.ts`, `accepted-installs.ts`, `base-code.ts`, `src/api/v1/web/remount.ts`
