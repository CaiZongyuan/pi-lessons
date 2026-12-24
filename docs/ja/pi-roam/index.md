---
title: Pi Roam · Zero to Hero
outline: false
---

<div class="section-kicker">PI / TECHNICAL SERIES · 03 · v1.11.0</div>

# Pi Roam

<div class="book-lede">一人一台の Pi：Chord v2 クロスプロセス活オブジェクト基盤から、55 MiB 分離 Worker・階層権限・熱再読込プラグインで組み上がる個人用エージェント OS。</div>

Pi Monorepo `v1.11.0`（コミット `a6f957f279`）の実ソースコードに準拠した第 3 巻です。1 プロセスの Durable サーバが 30 セッション同時運用・`localhost` Cookie 漏洩・プラグイン即時編集・複数人共有の壁に突き当たる瞬間から、Pi Roam がすべての制約をどう解きほぐしたかをハンズオンで追体験します。

[Lesson 0: 単一プロセスから「一人一台の Pi」へ →](./zero-to-hero)

> **バージョンと依存境界**
> `@earendil-works/pi-roam@1.11.0` と `@earendil-works/chord@1.11.0`（Node `>= 26.15.1` および Navigation API 対応ブラウザ）に完全対応しています。Pi Roam は旧プロトタイプ `apps/p2` を置き換える正式プラットフォームであり、**`pi-coding-agent` には依存しません**——`chord`・`pi-durable`・`pi-ai`・`pi-env`・`pi-codemode`・`pi-mcp`・`pi-schema` の上に 44 個の組み込みプラグインとして構築されています。

<div class="chapter-title"><span>00</span><h2>日本語版 Zero to Hero ロードマップ</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-roam/zero-to-hero"><span>L0</span><strong>単一プロセスから「一人一台の Pi」へ（対話ラボ R.1 / R.2 / R.3 / R.4 全内蔵）</strong><small>日本語 · 完全版</small><b>→</b></a>
<a href="/ja/pi-durable/zero-to-hero"><span>Prev</span><strong>第 2 巻に戻る：SIGKILL で壊れない Mini-Durable をゼロから組む</strong><small>Pi Durable · L0</small><b>→</b></a>
<a href="/ja/pi-agent/zero-to-hero"><span>Start</span><strong>第 1 巻から通しで読む：60 行の Mini-Pi から学ぶ Pi Agent v1.11.0</strong><small>Pi Agent · L0</small><b>→</b></a>
</div>

<div class="chapter-title"><span>∞</span><h2>さらに深く読む（英語版・簡体字中国語完全版）</h2></div>

Lesson 0 で 4 つの対話ラボ（`R.1`–`R.4`）を操作した後は、英語版や全 6 章 + リファレンス 2 節の簡体字中国語完全版で内部実装を隅々まで確認できます。

<div class="chapter-contents">
<a href="/pi-roam/"><span>EN</span><strong>Pi Roam — English Edition Overview &amp; Zero to Hero</strong><small>English</small><b>→</b></a>
<a href="/zh-CN/pi-roam/"><span>ZH</span><strong>Pi Roam — 简体中文完整手册（全 6 章 + 参考资料）</strong><small>Full Manual</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch01/chord-wire-reload"><span>1.3</span><strong>Wire v5 流控中继与四阶段热重载</strong><small>ZH · LAB R.1</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch02/process-topology"><span>2.1</span><strong>CLI、Supervisor、Server 与 55 MiB 会话 Worker</strong><small>ZH · apps/roam</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch03/roles-world-engine"><span>3.2</span><strong>角色阶梯、Rule (c) 封顶与 World 内存权限引擎</strong><small>ZH · LAB R.2</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch04/harness-codemode"><span>4.2</span><strong>Acting/Shaping 扩展与 QuickJS 持久化重放</strong><small>ZH · LAB R.4</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch06/widgets-terminals"><span>6.2</span><strong>沙箱 HTML Widgets 与 pi-env 持久化终端</strong><small>ZH · LAB R.3</small><b>→</b></a>
</div>

> **日本語版の翻訳に参加しませんか？**
> 第 1 章〜第 6 章の日本語翻訳プルリクエストを歓迎しています。ガイドラインは [翻訳・コントリビュートガイド](/ja/contributing) をご覧ください。

---

[ライブラリトップへ戻る →](/ja/)
