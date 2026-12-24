---
title: 翻訳・コントリビュートガイド
---

<div class="section-kicker">PI 技術ライブラリ · コントリビュート</div>

# 翻訳・コントリビュートガイド

Pi 技術ライブラリは [MIT ライセンス](https://github.com/CaiZongyuan/pi-lessons/blob/main/LICENSE) のオープンソースプロジェクトです。**日本語版の各章の拡充**、**新しい言語版の追加**、**上流 Pi ソースコードとの照合更新**、**`@ui-sdk/vue` 対話ラボの作成**など、あらゆるコントリビューションを歓迎します。

## 日本語版の章を拡充する

現在の日本語版（`/ja/`）は、3 冊それぞれの **Zero-to-Hero 導入章（Lesson 0）** とロードマップを収録しています。第 1 章以降の詳細チャプターを日本語化する手順は次の通りです。

1. **参照元を確認する**：英語版（`/`）や簡体字中国語完全版（`/zh-CN/`）の該当ページを参考にしつつ、必ず `.references/pi`（対象タグ `v1.11.0`・コミット `a6f957f279`、または最新タグ）の一次ソースでファイルパス・定数・挙動を裏取りしてください。
2. **`docs/ja/` 配下に章ファイルを作成する**：ルート構造（例：`docs/ja/pi-agent/ch03/agent-loop.md`、`docs/ja/pi-durable/ch05/section-03.md`、`docs/ja/pi-roam/ch01/chord-wire-reload.md`）を揃え、すべてのサイト内リンクに `/ja/...` プレフィックスを使用します。
3. **サイドバーに登録する**：`docs/.vitepress/config.mts` の `locales.ja.themeConfig.sidebar` へ新設ページを追加します。

## 新しい言語を追加する（4 ステップ）

1. **UI 文字列を翻訳する**：`docs/.vitepress/theme/lib/i18n.ts` の `SiteLocale`・`normalizeLocale()`・`MESSAGES` に新ロケールを追加し、必要に応じて `glossary.ts` と `ZeroToHeroEvolutionLab.vue` も更新します。
2. **VitePress ロケールを登録する**：`docs/.vitepress/config.mts` の `locales` に `nav`・`sidebar`・`outline`・`docFooter` を定義します。
3. **Markdown ページを作成する**：`docs/<locale>/` 配下に `index.md`（`<BookLibrary />`）、`changelog.md`、`contributing.md`、および 3 冊の `pi-agent/`・`pi-durable/`・`pi-roam/` それぞれの `index.md` と `zero-to-hero.md` を配置します。
4. **ルート README を追加する**：`README.<locale>.md` を作成し、全 `README*.md` 上部の言語スイッチャーへリンクを追加します。

> **翻訳と記述のルール**
> - コード識別子・ファイルパス・CLI フラグ・プロトコル定数は**英語のまま保持**してください（例：`runLoop`、`SIGKILL`、`tx.check`、`Rule (c)`、`pi-env hold`、`v1.11.0`）。
> - 上流ソースの一次参照（`packages/...`、`apps/roam/...`）を必ず残し、**「最小実装 → 実運用障害の注入 → Pi の設計解 → 対話ラボ検証」** のリズムを大切にしてください。
> - 機械翻訳調の直訳は避け、日本語の技術書として自然に読める表現に整えてください。

## `@ui-sdk/vue` 対話ラボを追加・改善する

対話ラボは `docs/.vitepress/theme/labs/` に配置し、`docs/.vitepress/theme/labs/registry.ts` へ登録します。

- すべてのインタラクティブ部品は `@ui-sdk/vue`（`Button`、`Switch`、`Stepper`、`SegmentedControl` など）を用い、キーボード操作・ARIA 属性・フォーカスリングを担保してください。
- Markdown 側からは `<LiveLab id="..." />` で埋め込みます。同一ページ内で同じ ID や重複する HTML ID を配置しないよう注意してください。

## PR 作成前のローカル検証

変更後は、必ず以下の `pnpm` チェック一式がすべて通ることを確認してください。

```sh
pnpm install --frozen-lockfile
pnpm prepare:figures
pnpm check:assets
pnpm typecheck
pnpm test
PI_PAGES_BASE=/pi-lessons/ pnpm build
PI_PAGES_BASE=/pi-lessons/ pnpm test:e2e
```

## コミット規約（英語 Conventional Commits）

コミットメッセージおよび PR タイトルは、**英語の Conventional Commits** に統一しています。

- `docs(ja): translate Pi Agent Ch 03 agent loop`
- `feat(i18n): add German Zero-to-Hero edition`
- `docs(pi-durable): verify sleeping signals against Pi v1.12.0`
- `feat(lab): add Wire v5 flow-control simulator`

ユーザー向けの変更点は `CHANGELOG.md` と各言語の `changelog.md`（日本語版は [`/ja/changelog`](/ja/changelog)）にも追記してください。リポジトリ全体の英語ガイドラインは [`CONTRIBUTING.md`](https://github.com/CaiZongyuan/pi-lessons/blob/main/CONTRIBUTING.md) を参照してください。

---

[ライブラリトップへ戻る →](/ja/) · [変更履歴 →](/ja/changelog)
