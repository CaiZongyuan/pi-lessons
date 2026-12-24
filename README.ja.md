<div align="center">

# Pi 技術ライブラリ

**15 行の LLM ストリーム呼び出しから「一人一台の Pi」個人用エージェント OS まで――実ソースコードからゼロから学ぶ。**

[![Deploy to GitHub Pages](https://github.com/CaiZongyuan/pi-lessons/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/CaiZongyuan/pi-lessons/actions/workflows/deploy-pages.yml)
[![Pi Monorepo](https://img.shields.io/badge/Pi%20Monorepo-v1.11.0%20(a6f957f)-24405e?style=flat-square)](https://github.com/earendil-works/pi)
[![Interactive Labs](https://img.shields.io/badge/Interactive%20Labs-28%20%40ui--sdk%2Fvue-2b6e6c?style=flat-square)](https://caizongyuan.github.io/pi-lessons/ja/)
[![License: MIT](https://img.shields.io/badge/License-MIT-8c6428?style=flat-square)](LICENSE)

[English](README.md) · [简体中文](README.zh-CN.md) · **日本語** · [한국어](README.ko.md)

[**オンラインで読む（日本語版）↗**](https://caizongyuan.github.io/pi-lessons/ja/) · [**変更履歴**](CHANGELOG.md) · [**翻訳・コントリビュートガイド**](CONTRIBUTING.md)

</div>

---

## Zero to Hero で学ぶ 3 冊のシリーズ（Pi `v1.11.0` / `a6f957f` 準拠）

> **最小プロトタイプを書く → 実運用の障害を注入して壊す → なぜ壊れるかを体感する → Pi の実ソースコードで最小解決策を読む → 対話ラボで不変条件を検証する。**

| # | 書籍 | 扱うコア仕組み | 対話ラボ | リンク |
| :-: | --- | --- | :-: | --- |
| **01** | **Pi Agent** | `pi-ai` マルチプロバイダ・ストリーム、`runLoop` 割り込みキュー、JSONL 分岐ツリーと圧縮、`pi-schema`（eval レス JSON Schema）、MCP `2026-07-28`、Codemode `api()`、Gondolin Micro-VM。 | **11 個** + `LAB Z.0` | [`/ja/pi-agent/`](https://caizongyuan.github.io/pi-lessons/ja/pi-agent/) |
| **02** | **Pi Durable** | 原子コミット単一ゲート、6 状態タスク（`sleeping` + 型付きシグナル）、副作用サンドイッチと二重 `replay: "safe"`、グループ/遅延コミット、Chord `StoreStorage`、Rust 製 `pi-env` デーモン。 | **12 個** | [`/ja/pi-durable/`](https://caizongyuan.github.io/pi-lessons/ja/pi-durable/) |
| **03** | **Pi Roam** | 一人一台の Pi：Chord v2 4 段階ホットリロード、Wire v5 `K=2` フロー制御、55 MiB 分離 Worker、ゼロ Cookie 認証と Radius `host.v6`、Things/World `Rule (c)`、不透明オリジン HTML ウィジェット、永続 PTY。 | **4 個** | [`/ja/pi-roam/`](https://caizongyuan.github.io/pi-lessons/ja/pi-roam/) |

## 主な特徴

- **28 個の対話型メカニズム・ラボ**（`pnpm` + VitePress + `@ui-sdk/vue` + `motion-v` / `gsap`）
- **4 言語対応**（デフォルト英語 `/`、簡体字中国語 `/zh-CN/`、日本語 `/ja/`、韓国語 `/ko/`）
- **ワイド画面最適化 & 左右独立折りたたみサイドバー**、自動列幅テーブル、既定折りたたみの出典パネル、WebMCP `Agent ビュー` 対応

## ローカル起動・検証

**Node.js >= 20.19** と **pnpm 11+** が必要です。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

```sh
pnpm prepare:figures && pnpm check:assets && pnpm typecheck && pnpm test
PI_PAGES_BASE=/pi-lessons/ pnpm build && PI_PAGES_BASE=/pi-lessons/ pnpm test:e2e
```

## 変更履歴とコントリビュート

- 更新履歴は **[CHANGELOG.md](CHANGELOG.md)** をご覧ください。
- 日本語詳細章の拡充や新しい言語の追加は **[CONTRIBUTING.md](CONTRIBUTING.md)** を参照のうえ、ぜひ PR をお寄せください。

## プロジェクトの由来・クレジット・ライセンス

本プロジェクトは、Pi エコシステムに関して公開されていた 2 冊の PDF 技術マニュアルの Web 閲覧版から出発し、現在は最新の `v1.11.0` ソースに準拠した **Pi Agent / Pi Durable / Pi Roam** の多言語・対話型ライブラリへと発展しています。

以下の原作者およびプロジェクトに深く感謝いたします：

- **[Pi Monorepo](https://github.com/earendil-works/pi)** — **Earendil**（Mario Zechner 氏およびチーム）によるオープンソース基盤。
- **Pi Technical Manual** — **Caleb Fahlgren** 氏による公開マニュアル（[原投稿 ↗](https://x.com/calebfahlgren/status/2107199330926899652)）、第 1 冊（**Pi Agent**）の原点。
- **Pi Durable Technical Manual** — **Lucataco** 氏による公開マニュアル（[原投稿 ↗](https://x.com/lucataco/status/2107230736403013653)）、第 2 冊（**Pi Durable**）の原点。

サイト実装・対話ラボ・ビルドスクリプトは **[MIT License](LICENSE)** で公開されています。原著マニュアルの著作権は各著者に帰属します。
