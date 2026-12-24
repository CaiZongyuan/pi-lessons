---
title: Pi Durable · Zero to Hero
outline: false
---

<div class="section-kicker">PI / TECHNICAL SERIES · 02 · v1.11.0</div>

# Pi Durable

<div class="book-lede">任意の SIGKILL・端末スリープ・ネットワーク断を「決定的な一時停止」に変える、クラッシュセーフな永続エージェントエンジン。</div>

Pi Monorepo `v1.11.0`（コミット `a6f957f279`）の実ソースコードに準拠した第 2 巻です。`Mini-Pi` が `deploy()` の 6/10 ステップ目で突然死する瞬間から出発し、原子コミット、副作用サンドイッチ、二重 `replay: "safe"` 契約、6 状態 `sleeping`/シグナル、グループ＆遅延コミット、Chord `StoreStorage`、Rust 製 `pi-env` デーモンまでを一気通貫で構築します。

[Lesson 0: SIGKILL で壊れない Mini-Durable をゼロから組む →](./zero-to-hero)

> **本巻がカバーする Pi Durable `v1.11.0` のコア範囲**
> 単一シリアライズ変更キューと原子 `commit(tx)`、不変条件 #4（トランザクション外での副作用実行）、第 6 タスク状態 `sleeping` と型付きシグナル `defineSignal`、`JoinPolicy: "any"`、`ToolPark` / `beforeTool` 承認ゲート、遅延コミット（`persistWithinMs = 1000`）とグループコミット、`watchEvents()` 廃止後のウィンドウ化 `ConversationTranscript`、Chord `StoreStorage` / `registryReader`、そして 18.5K 行の Rust 製 `pi-env` リモート実行デーモンを網羅します。

<div class="chapter-title"><span>00</span><h2>日本語版 Zero to Hero ロードマップ</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-durable/zero-to-hero"><span>L0</span><strong>SIGKILL で壊れない Mini-Durable をゼロから組む（対話ラボ D.1.4 / D.5.3 / D.6.5 内蔵）</strong><small>日本語 · 完全版</small><b>→</b></a>
<a href="/ja/pi-agent/zero-to-hero"><span>Prev</span><strong>第 1 巻に戻る：60 行の Mini-Pi から学ぶ Pi Agent v1.11.0</strong><small>Pi Agent · L0</small><b>→</b></a>
<a href="/ja/pi-roam/zero-to-hero"><span>Next</span><strong>第 3 巻へ進む：単一プロセスから「一人一台の Pi」へ</strong><small>Pi Roam · L0</small><b>→</b></a>
</div>

<div class="chapter-title"><span>∞</span><h2>さらに深く読む（英語版・簡体字中国語完全版）</h2></div>

Lesson 0 でクラッシュリカバリの核心を掴んだら、英語版や全 11 章 + リファレンスを収録する簡体字中国語完全版で全仕様を掘り下げられます。

<div class="chapter-contents">
<a href="/pi-durable/"><span>EN</span><strong>Pi Durable — English Edition Overview &amp; Zero to Hero</strong><small>English</small><b>→</b></a>
<a href="/zh-CN/pi-durable/"><span>ZH</span><strong>Pi Durable — 简体中文完整手册（全 11 章 + 参考资料）</strong><small>Full Manual</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch01/section-04"><span>1.4</span><strong>一次输入得到回答的全过程（17-Commit 全周期）</strong><small>ZH · LAB D.1.4</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch05/section-03"><span>5.3</span><strong>副作用三明治（クラッシュ窓と冪等キー）</strong><small>ZH · LAB D.5.3</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch06/section-04"><span>6.4</span><strong>工具调用与重放（二重 replay: "safe" 契約）</strong><small>ZH · LAB D.6.5</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch11/section-01"><span>11.1</span><strong>从 1.0.3 到 v1.11.0：Durable 内核演进</strong><small>ZH · v1.11.0</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch11/section-02"><span>11.2</span><strong>Chord v2 深度集成：StoreStorage 与 registryReader</strong><small>ZH · v1.11.0</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch11/section-03"><span>11.3</span><strong>pi-env：远程执行守护进程与中继架构</strong><small>ZH · v1.11.0</small><b>→</b></a>
</div>

> **日本語版の翻訳に参加しませんか？**
> 第 1 章〜第 11 章の日本語翻訳プルリクエストを歓迎しています。ガイドラインは [翻訳・コントリビュートガイド](/ja/contributing) をご覧ください。

---

[ライブラリトップへ戻る →](/ja/)
