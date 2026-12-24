---
title: Pi Agent · Zero to Hero
outline: false
---

<div class="section-kicker">PI / TECHNICAL SERIES · 01 · v1.11.0</div>

# Pi Agent

<div class="book-lede">15 行のストリーム呼び出しから 60 行のツールループ、そして分岐・圧縮・スキーマ検証・マイクロ VM 隔離まで——単一プロセス型コーディングエージェントの全仕組みをゼロから掴む。</div>

Pi Monorepo `v1.11.0`（コミット `a6f957f279`）の実ソースコードに準拠した第 1 巻です。まずはハンズオン導入章 **Lesson 0: Zero to Hero** で最小の `Mini-Pi` を組みながら本番障害を再現し、Pi Agent の各レイヤーが「なぜその設計なのか」を体感してください。

[Lesson 0: 60 行の Mini-Pi から学ぶ Pi Agent v1.11.0 →](./zero-to-hero)

> **本巻がカバーする Pi `v1.11.0` のコア範囲**
> 12 パッケージ + `apps/` のモノレポ構造、11 チャット / 3 画像 / 5 分類器 API と 44 プロバイダ、10 OAuth フロー（`+google-ai-ultra` DPoP）、`runLoop` の二層キュー、`transformMessages()` による他モデル `thinking` ブロック破棄（`v1.3+`）、eval 不要の `pi-schema`（`v1.5+`）、ステートレス MCP `2026-07-28`、Codemode `api()` と `inlineBudget = 0`、`pi-tui`、そして Gondolin `0.14.0` マイクロ VM 隔離までを網羅します。

<div class="chapter-title"><span>00</span><h2>日本語版 Zero to Hero ロードマップ</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-agent/zero-to-hero"><span>L0</span><strong>60 行の Mini-Pi から学ぶ Pi Agent v1.11.0（対話ラボ 3.1 / 2.5 / 6.4 内蔵）</strong><small>日本語 · 完全版</small><b>→</b></a>
<a href="/ja/pi-durable/zero-to-hero"><span>Next</span><strong>第 2 巻へ進む：SIGKILL で壊れない Mini-Durable をゼロから組む</strong><small>Pi Durable · L0</small><b>→</b></a>
<a href="/ja/pi-roam/zero-to-hero"><span>OS</span><strong>第 3 巻へ進む：単一プロセスから「一人一台の Pi」へ</strong><small>Pi Roam · L0</small><b>→</b></a>
</div>

<div class="chapter-title"><span>∞</span><h2>さらに深く読む（英語版・簡体字中国語完全版）</h2></div>

Lesson 0 で全体像を掴んだら、英語版トップや全 8 章 + リファレンスを収録する簡体字中国語完全版でソースコード 1 行レベルの深掘りに進めます。

<div class="chapter-contents">
<a href="/pi-agent/"><span>EN</span><strong>Pi Agent — English Edition Overview &amp; Zero to Hero</strong><small>English</small><b>→</b></a>
<a href="/zh-CN/pi-agent/"><span>ZH</span><strong>Pi Agent — 简体中文完整手册（全 8 章 + 参考资料）</strong><small>Full Manual</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch02/wire-apis"><span>2.3</span><strong>传输 API 与跨提供商交接（transformMessages 詳解）</strong><small>ZH · LAB 2.5</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch03/agent-loop"><span>3.1</span><strong>智能体循环（runLoop 状態遷移と双キュー）</strong><small>ZH · LAB 3.1</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch06/codemode"><span>6.2</span><strong>Codemode：调用工具的脚本（QuickJS サンドボックス境界）</strong><small>ZH · LAB 6.4</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch08/evolution-104-to-111"><span>8.1</span><strong>从 1.0.4 到 v1.11.0 架构全景演进</strong><small>ZH · v1.11.0</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch08/pi-schema"><span>8.2</span><strong>pi-schema：无 eval 的 JSON Schema 编译器</strong><small>ZH · v1.11.0</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch08/containerization-gondolin"><span>8.3</span><strong>容器化与 Gondolin 微型虚拟机隔离</strong><small>ZH · v1.11.0</small><b>→</b></a>
</div>

> **日本語版の翻訳に参加しませんか？**
> 第 1 章〜第 8 章の日本語翻訳プルリクエストを歓迎しています。手順や用語ルールは [翻訳・コントリビュートガイド](/ja/contributing) をご覧ください。

---

[ライブラリトップへ戻る →](/ja/)
