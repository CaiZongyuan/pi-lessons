---
title: 変更履歴
---

<div class="section-kicker">PI 技術ライブラリ · 変更履歴</div>

# 変更履歴

すべてのリリースは、上流 **Pi Monorepo** のバージョンおよびコミットハッシュと突き合わせて検証されたうえで記録されています。

## v0.4.0 — 2026-12-24 · Zero to Hero、4 言語対応、Pi `v1.11.0` 完全準拠

- **4 言語サイト & README 整備**：デフォルト言語を **English (`/`)** とし、**簡体字中国語 (`/zh-CN/`)**・**日本語 (`/ja/`)**・**韓国語 (`/ko/`)** を追加しました。UI 文言・横断検索・用語ホバーカード・4 言語 README をすべてローカライズしています。
- **「Zero to Hero」段階的学習導線の導入**：
- **洗練された読書体験**：旧式のスキャン画像比較とライトボックスを削除し、出典・ソース参照をデフォルトで折りたたみ表示に変更しました。
  - トップページに 6 段階ビルド＆ブレイク型ラボ **`LAB Z.0`** を新設し、15 行の `stream()` から Pi Roam までの必然性を体験できるようにしました。
  - **Pi Agent**・**Pi Durable**・**Pi Roam** の全 3 冊・全 4 言語にハンズオン導入章 **Lesson 0: Zero to Hero** を追加しました。
- **`Pi 1.04` → `Pi Agent` への名称統一**：ルート（`/pi-agent/`・`/ja/pi-agent/` など）、表紙、ナビゲーション、検索インデックス、E2E テストを一括移行しました。
- **Pi `v1.11.0`（コミット `a6f957f279`）ソースコード完全同期**：
  - **Pi Agent**：12 パッケージ + `apps/` 構成、11 チャット / 3 画像 / 5 分類器 API、44 プロバイダ、10 OAuth フロー（`+google-ai-ultra` DPoP）、`transformMessages()` による他モデル `thinking` ブロック破棄（`v1.3+`）、Bedrock スロットリング再試行、10 セクション構成のシステムプロンプト（`+model`）、eval 不要の `pi-schema`（`v1.5+`）、Codemode `api()` と `inlineBudget = 0`、ステートレス MCP `2026-07-28`、TUI `readonly string[]` と OSC 7501/7577、Gondolin `0.14.0`、`pi-telemetry` 実プロデューサを反映。
  - **Pi Durable**：第 6 タスク状態 `sleeping` と型付きシグナル `defineSignal`、`JoinPolicy: "any"`、`ToolPark` と `beforeTool` スリープゲート、遅延コミット・グループコミット、`watchEvents()`/`documentState()`/`retryTask()` の廃止、ウィンドウ化 `ConversationTranscript`、10,000-op 畳み込み、SQLite スキーマ v3 プレーンテキスト列、`FileSystem.flushDir`、Chord `StoreStorage` / `registryReader`、Rust 製 `pi-env` デーモンを反映。
  - **Pi Roam**：Chord v2 の 4 段階ホットリロード不変条件、55 MiB Worker フラグ、ゼロ Cookie WS 認証、Radius `host.v6`、Things/World の `Rule (c)` と `here: true` Tick、不透明オリジン HTML Widgets、`pi-env` 永続 PTY を実ソース基準で精査。
- **コミュニティ運用ドキュメント整備**：`CHANGELOG.md` および多言語翻訳ガイド付き `CONTRIBUTING.md` を追加しました。

## v0.3.0 — 2026-12-24 · Pi Roam 追加、ワイド折りたたみレイアウト、リポジトリ整理

- 第 3 巻 **Pi Roam**（全 6 章・参考資料 2 節・対話ラボ `R.1`–`R.4`）を追加しました。
- 左右サイドバーの独立折りたたみ（`目次を隠す` / `見出しを隠す`）を導入し、表・図解の不要なスクロールバーを解消しました。
- 旧 `sources/` 出力と 20 本の旧 Python スクリプトを撤去し、アセット検証を純粋な Node.js スクリプトへ統一しました。

## v0.2.0 — 2026-12-24 · `pnpm` + `@ui-sdk/vue` と 23 個の対話ラボ

- `pnpm@11.22.0`、`@ui-sdk/vue`、`motion-v`、`gsap`、`vue-tsc`、Vitest、Playwright E2E CI へ移行しました。
- 23 個の対話ラボ、WebMCP `Agent ビュー` ドロワー、`Ctrl/⌘ + K` 横断検索、図解 JSON の遅延読み込みを構築しました。

## v0.1.0 — 2026-12-20 · 初版リーディングエディション

- Pi および Pi Durable の VitePress 閲覧サイト（129 枚の WebP 図解・GitHub Pages 自動デプロイ付き）を公開しました。

---

[ライブラリトップへ戻る →](/ja/) · [翻訳・コントリビュートガイド →](/ja/contributing)
