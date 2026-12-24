---
title: "Page Host, Apps, Native Shells, Opaque Widgets & Terminals"
---

<div class="section-kicker">PI ROAM / CH 06 · APPS, WIDGETS & TERMINALS</div>

# Page Host, Apps, Native Shells, Opaque Widgets & Terminals

---

A single Pi Roam browser tab or native desktop window simultaneously coordinates **three distinct communication channels with radically different security and throughput profiles**: the Chord control WebSocket, opaque-origin HTML Widget iframes over `postMessage`, and dedicated byte-stream terminal WebSockets attached to Rust `pi-env` daemons.

## 1. Page Host, `HeldStore`, `pickApp` vs `pickHomeApp` & 7 `keepMounted` Views

The browser host runs React 19 + `@base-ui/react` + Elanor and requires the **Navigation API** (`"navigation" in window`: Chrome 102+, Safari 26.2+, Firefox 147+; older browsers render `<TooOld />`).

- **`HeldStore` (30s retention)**: When a view unmounts a remote Chord reference, `HeldStore` keeps the underlying Hold alive for **30 seconds**, eliminating flicker when switching rapidly between sessions or docs.
- **`Locate` + App Routing (`apps/roam/src/things/app-order.ts`)**: Arrival URLs like `/at/w/<workspace>?from=<app>` resolve ancestry and defaults in 1–2 round trips, then separate two routing rules cleanly:
  - **`pickApp` (`app-order.ts:24`, target workspace/Thing routes)**: checks `?view=` (returns `NONE` for standalone view), then `?app=`, then the deepest ancestor workspace's `"Opens with"` setting—and **returns `NONE` if nothing matches**.
  - **`pickHomeApp` (`app-order.ts:101`, Home route)**: checks explicit request / install default, then falls back in **app registration order**.
- **`PaneLayout` & 7 `keepMounted: true` Plugins**: Multi-pane splits (`plugins/layout/`, supporting `extendIntoTitleBar: true` with `useTitleRow` safe-area math) set **`keepMounted: true`** on **7 stateful views**—**`canvas`**, **`files`**, **`html-widgets`**, **`markdown-documents`**, **`terminals`**, **`transcript`**, and **`vcs`**—preserving DOM, WASM, iframe, and scroll state across tab switches.

### Three UI Extension Mechanisms & Native Desktop Apps

Rather than DOM scraping or monkey-patching, UI plugins extend the workspace via three hot-reloadable hooks (`apps/roam/docs/ui-extension-points.md`):
1. **Component Token Replacement**: `componentOf(Token, Impl, { replaces: true })` (`TitleBarView`, `RailView`, `PaneTab`, `ComposerFooterView`, `AnswerFoot`).
2. **Position Registries**: `contribute` cards or renderers to `CodingRailSections`, `SessionParts`, `ComposerParts`, `HomeParts`, `ToolCards`, `EntryRenderers`, `FileViewers`, `MentionTypes` (e.g., the 12-step *"Build your Pi"* `plugins/onboarding/` guide weaves into Home with zero `if (onboarding)` branches in base code).
3. **Declarative In-Place Injection**: `<TitleBarItem>`, `<TitleBarTitle>`, and `useChrome`.

Two thin native shells wrap the exact same web surface and coordinate safe areas + zero-flash first-paint reveal through **`plugins/host-bridge/`**:
- **`apps/roam-mac`**: SwiftUI + `WebView` (macOS 26.2+ / WebKit 26.2+ Apple Silicon for Navigation API), floating native traffic lights, Back/Forward, Home, and multi-Pi switcher across local Pis and Radius-linked Pis.
- **`apps/roam-windows`**: C# + WinUI 3 (Windows App SDK 2.7) + WebView2 (Windows 11 x64/ARM64, Native AOT + MSIX auto-updates). `Pi.Core/LocalPiChannel.cs` authenticates the local Pi over its Windows **Named Pipe + HMAC challenge** (`apps/roam/src/local-pipe.ts`) to fetch its origin and owner links without ever starting/stopping the Pi service itself.

## 2. Opaque-Origin Sandboxed HTML Widgets (`plugins/html-widgets/`)

Agent-generated interactive HTML/JS/CSS dashboards execute inside the browser's strictest sandbox (`apps/roam/plugins/html-widgets/frame.ts:142-156`):

1. **Opaque Origin (`origin === "null"`)**: Served via signed one-shot `/x/pi.html-widgets/frame` with `FRAME_CSP`:
   ```http
   Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https:; ...
   sandbox allow-scripts allow-modals
   ```
   **Omitting `allow-same-origin`** gives every widget an opaque origin—blocking access to the Pi page's `localStorage` (`pi.token`), IndexedDB, or same-origin APIs at the browser engine boundary. Raw HTML `source` access is an **agents-only** tick (`plugins/html-widgets/README.md:97-105`).
2. **Two-Stage `postMessage` Bridge & Flight Ordering**: Because an opaque origin cannot fetch Pi static assets, the Server inlines a tiny `BRIDGE_SCRIPT`; on ready, the parent (`widget-frame.tsx`) posts the ~40 KB Chord Delta `state-bridge.ts` into the iframe, exposing:
   - **`pi.state`** (1 MiB synced JSON, protected by **flight ordering** so optimistic writes and server acks never double-apply),
   - **`pi.presence`** (10 Hz ephemeral multi-user cursors/focus),
   - **`pi.send`** (64 KiB structured user intent routed via `SessionControl.send`),
   - Top-20 runtime error feedback plus agent inspection tools (`frames()` and live `run(code)`).

## 3. Persistent Terminals: `pi-env hold`, Split `ghostty-vt` WASM & `CLOSE_ACCESS`

Interactive terminals produce multi-megabyte byte bursts that must never share a WebSocket with low-latency Chord JSON state (`plugins/terminals/`):

- **Crash- and Restart-Proof PTYs**: PTYs live inside the target machine's Rust **`pi-env` daemon** via `pi-env hold` (with a **4 MiB** output ring buffer). Browser closes, plugin reloads, Worker crashes, and full Server restarts leave running `vim` sessions and builds intact.
- **Split `libghostty-vt` WASM Loading**:
  - **Browser**: loads `ghostty-vt.wasm` via a static Vite `?url` asset import (**`plugins/terminals/ghostty-module.ts:5`**), instantiating once per window on first terminal display and contributing `'wasm-unsafe-eval'` to page CSP.
  - **Server**: uses Chord **`pluginFile`** (**`plugins/terminals/ghostty-wasm.ts`**) strictly for **Server-side headless terminal emulation** (agent `read`/`capture`).
- **Dedicated WS & Live Permission Downgrades (`attach.ts`, `socket-protocol.ts`)**: Browsers attach directly to `/x/pi.terminals/attach/:session/:terminal` with byte-level `ACK_BATCH` flow control and 3-ping silent reconnect while watching `Machines` access:
  - **`Use` (`here: true`)**: read/write access; the **most recent typist claims Resize Ownership**.
  - **Downgrade/change between `Use` and `Read`**: Server closes immediately with **`CLOSE_ACCESS = 4409`**, prompting the client to reconnect cleanly in read-only mode.
  - **Total access loss**: Server closes permanently with **`CLOSE_FORBIDDEN = 4403`** (`FINAL_CLOSES`—client does not reconnect).
- **Agent Terminal Cap**: `pi__terminals__tools` (`open`, `send`, `read`, `capture`, `list`, `close`, idempotent by call key) enforces **`MAX_AGENT_TERMINALS = 8`** (**`tools-object.ts:47`**) specifically on **agent-opened** terminals per session (human-opened terminals are uncapped).

<LiveLab id="R.3" />

> **Next:** [Reference: CLI Commands, Cross-Platform Paths, 44 Plugins, SDK & Budgets →](/pi-roam/reference/cli-plugins-budgets)

> Sources: `apps/roam/docs/ui-extension-points.md`, `src/things/app-order.ts`, `plugins/layout/`, `plugins/html-widgets/frame.ts`, `widget-frame.tsx`, `plugins/terminals/ghostty-module.ts`, `ghostty-wasm.ts`, `attach.ts`, `socket-protocol.ts`, `tools-object.ts`, `apps/roam-mac/README.md`, `apps/roam-windows/README.md`
