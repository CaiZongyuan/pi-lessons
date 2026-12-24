---
title: "Page ホスト・Apps・ネイティブシェル・不透明 Widgets・永続端末"
---

<div class="section-kicker">PI ROAM / CH 06 · APPS, WIDGETS & TERMINALS</div>

# Page ホスト・Apps・ネイティブシェル・不透明 Widgets・永続端末

---

1 つの Pi Roam ブラウザタブまたはネイティブデスクトップウィンドウは、**セキュリティ特性もスループット特性も根本的に異なる 3 本の独立した通信チャネル**を同時に協調動作させます。すなわち、Chord 制御 WebSocket、`postMessage` 経由の不透明オリジン HTML Widget iframe、そして Rust 製 `pi-env` デーモンに接続する専用のバイトストリーム端末 WebSocket です。

## 1. Page ホスト・`HeldStore`・`pickApp` vs `pickHomeApp`・7 つの `keepMounted` ビュー

ブラウザホストは React 19 + `@base-ui/react` + Elanor 上で動作し、**Navigation API**（`"navigation" in window`：Chrome 102+、Safari 26.2+、Firefox 147+。非対応の旧ブラウザは `<TooOld />` を描画）を必須要件とします。

- **`HeldStore`（30 秒保持）**：ビューがリモートの Chord 参照をアンマウントしても、`HeldStore` が背後の Hold を **30 秒間**生かし続けることで、セッションやドキュメントを素早く切り替えた際の画面のちらつきを解消します。
- **`Locate` + App ルーティング（`apps/roam/src/things/app-order.ts`）**：`/at/w/<workspace>?from=<app>` のような到達 URL は 1–2 ラウンドトリップで祖先経路とデフォルト設定を解決し、次の 2 つのルーティング規則を明確に分離します。
  - **`pickApp`（`app-order.ts:24`、対象ワークスペース／Thing ルート）**：`?view=`（単独ビューの場合は `NONE` を返す）、次に `?app=`、次に最も深い祖先ワークスペースの `"Opens with"` 設定の順に確認し、**いずれも一致しなければ `NONE` を返します**。
  - **`pickHomeApp`（`app-order.ts:101`、Home ルート）**：明示的な指定／インストール時のデフォルトを確認したうえで、**App 登録順**にフォールバックします。
- **`PaneLayout` と 7 つの `keepMounted: true` プラグイン**：マルチペイン分割（`plugins/layout/`。`useTitleRow` のセーフエリア計算による `extendIntoTitleBar: true` をサポート）では、**7 つの状態保持ビュー**——**`canvas`**、**`files`**、**`html-widgets`**、**`markdown-documents`**、**`terminals`**、**`transcript`**、**`vcs`**——に **`keepMounted: true`** を設定し、タブ切り替えをまたいで DOM・WASM・iframe・スクロール状態をそのまま保持します。

### 3 つの UI 拡張機構とネイティブデスクトップ Apps

UI プラグインは DOM スクレイピングやモンキーパッチではなく、ホットリロード可能な 3 つのフック（`apps/roam/docs/ui-extension-points.md`）を通じてワークスペースを拡張します。
1. **コンポーネントトークン置換**：`componentOf(Token, Impl, { replaces: true })`（`TitleBarView`、`RailView`、`PaneTab`、`ComposerFooterView`、`AnswerFoot`）。
2. **ポジションレジストリ**：`CodingRailSections`、`SessionParts`、`ComposerParts`、`HomeParts`、`ToolCards`、`EntryRenderers`、`FileViewers`、`MentionTypes` へカードやレンダラを `contribute` します（例：全 12 ステップの *"Build your Pi"* ガイド `plugins/onboarding/` は、ベースコードに `if (onboarding)` 分岐を一切入れずに Home へ織り込まれます）。
3. **宣言的インプレース注入**：`<TitleBarItem>`、`<TitleBarTitle>`、`useChrome`。

2 つの薄いネイティブシェルがまったく同じ Web サーフェスを包み込み、**`plugins/host-bridge/`** を介してセーフエリアとちらつきゼロの初回描画表示（zero-flash first-paint reveal）を協調制御します。
- **`apps/roam-mac`**：SwiftUI + `WebView`（Navigation API 対応のための macOS 26.2+ / WebKit 26.2+ Apple Silicon）、フローティングのネイティブ信号機ボタン、戻る／進む、Home、およびローカル Pi と Radius 連携 Pi を横断するマルチ Pi スイッチャーを搭載。
- **`apps/roam-windows`**：C# + WinUI 3（Windows App SDK 2.7）+ WebView2（Windows 11 x64/ARM64、Native AOT + MSIX 自動更新）。`Pi.Core/LocalPiChannel.cs` が Windows の **Named Pipe + HMAC チャレンジ**（`apps/roam/src/local-pipe.ts`）越しにローカル Pi を認証し、Pi サービス自体の起動／停止には一切関与せずにオリジンとオーナーリンクを取得します。

## 2. 不透明オリジン・サンドボックス HTML Widgets（`plugins/html-widgets/`）

エージェントが生成する対話型 HTML/JS/CSS ダッシュボードは、ブラウザで最も厳格なサンドボックス内で実行されます（`apps/roam/plugins/html-widgets/frame.ts:142-156`）。

1. **不透明オリジン（`origin === "null"`）**：署名付きワンショット `/x/pi.html-widgets/frame` から `FRAME_CSP` 付きで配信されます。
   ```http
   Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https:; ...
   sandbox allow-scripts allow-modals
   ```
   **`allow-same-origin` を意図的に省く**ことで、すべてのウィジェットに不透明オリジンを与え、Pi ページの `localStorage`（`pi.token`）、IndexedDB、同一オリジン API へのアクセスをブラウザエンジン境界で遮断します。生の HTML `source` へのアクセスは **エージェント専用** の tick です（`plugins/html-widgets/README.md:97-105`）。
2. **2 段階 `postMessage` ブリッジと Flight Ordering**：不透明オリジンからは Pi の静的アセットを取得できないため、Server がごく小さな `BRIDGE_SCRIPT` をインライン埋め込みします。準備完了後、親（`widget-frame.tsx`）が約 40 KB の Chord Delta `state-bridge.ts` を iframe へ `postMessage` で送り込み、次の API を公開します。
   - **`pi.state`**（1 MiB の同期 JSON。**flight ordering** で保護され、楽観的書き込みとサーバ ACK が二重適用されるのを防ぎます）、
   - **`pi.presence`**（10 Hz の揮発的なマルチユーザーカーソル／フォーカス共有）、
   - **`pi.send`**（`SessionControl.send` 経由でルーティングされる 64 KiB の構造化ユーザー意図）、
   - 上位 20 件のランタイムエラー通知と、エージェント向け検査ツール（`frames()` およびライブ実行 `run(code)`）。

## 3. 永続端末：`pi-env hold`・分割 `ghostty-vt` WASM・`CLOSE_ACCESS`

対話型端末は数メガバイト規模のバイトバーストを発生させるため、低遅延の Chord JSON 状態と WebSocket を共有してはなりません（`plugins/terminals/`）。

- **クラッシュ・再起動耐性のある PTY**：PTY は対象マシン上の Rust 製 **`pi-env` デーモン**内部に `pi-env hold` 経由で常駐します（**4 MiB** の出力リングバッファ付き）。ブラウザを閉じても、プラグインをホットリロードしても、Worker が墜落しても、Server 全体を再起動しても、実行中の `vim` セッションやビルド処理はそのまま生き残ります。
- **分割された `libghostty-vt` WASM ローディング**：
  - **ブラウザ**：静的な Vite `?url` アセットインポート（**`plugins/terminals/ghostty-module.ts:5`**）で `ghostty-vt.wasm` を読み込み、最初の端末表示時にウィンドウあたり 1 回だけインスタンス化し、ページ CSP に `'wasm-unsafe-eval'` を寄与します。
  - **Server**：Chord の **`pluginFile`**（**`plugins/terminals/ghostty-wasm.ts`**）を、もっぱら **Server 側のヘッドレス端末エミュレーション**（エージェントの `read`/`capture`）専用に使用します。
- **専用 WS とライブ権限降格（`attach.ts`、`socket-protocol.ts`）**：ブラウザは `/x/pi.terminals/attach/:session/:terminal` へ直接接続し、バイト単位の `ACK_BATCH` フロー制御と 3-ping サイレント再接続を行いながら `Machines` 権限の変化を監視します。
  - **`Use`（`here: true`）**：読み書きアクセス。**最後に入力したタイピストが Resize Ownership を獲得します**。
  - **`Use` と `Read` 間の降格／変更**：Server は直ちに **`CLOSE_ACCESS = 4409`** で切断し、クライアントが読み取り専用モードでクリーンに再接続するよう促します。
  - **アクセス権の完全喪失**：Server は **`CLOSE_FORBIDDEN = 4403`** で恒久切断します（`FINAL_CLOSES`——クライアントは再接続しません）。
- **エージェント端末の上限**：`pi__terminals__tools`（`open`、`send`、`read`、`capture`、`list`、`close`。コールキー単位で冪等）は、1 セッションあたり**エージェントが開いた端末**に対してのみ **`MAX_AGENT_TERMINALS = 8`**（**`tools-object.ts:47`**）を強制します（人間が開いた端末に上限はありません）。

<LiveLab id="R.3" />

> **次章：** [リファレンス：CLI コマンド・クロスプラットフォームパス・44 組み込みプラグイン・SDK・性能予算 →](/ja/pi-roam/reference/cli-plugins-budgets)

> **出典**: `apps/roam/docs/ui-extension-points.md`, `src/things/app-order.ts`, `plugins/layout/`, `plugins/html-widgets/frame.ts`, `widget-frame.tsx`, `plugins/terminals/ghostty-module.ts`, `ghostty-wasm.ts`, `attach.ts`, `socket-protocol.ts`, `tools-object.ts`, `apps/roam-mac/README.md`, `apps/roam-windows/README.md`
