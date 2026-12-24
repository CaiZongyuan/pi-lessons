---
title: "Pi Roam · 日本語完全版"
outline: false
---

<div class="section-kicker">PI / TECHNICAL SERIES · 03 · v1.11.0</div>

# Pi Roam

<div class="book-lede">一人一台の Pi：Chord v2 活オブジェクト基盤から、ホットリロード可能なマルチプロセス個人用エージェント OS へ。</div>

Pi Monorepo `v1.11.0`（コミット `a6f957f279`）の実ソースコードに直接準拠しています。単一プロセスサーバが破綻する 4 つの現実の壁から出発し、全 6 章のアーキテクチャ解説・完全リファレンス・4 つの対話ラボ（`R.1`–`R.4`）で Pi Roam の全貌を解き明かします。

[Lesson 0: 単一プロセスから「一人一台の Pi」へ →](/ja/pi-roam/zero-to-hero)

::: takeaway バージョンと依存境界
本書は `@earendil-works/pi-roam@1.11.0` と `@earendil-works/chord@1.11.0`（Node.js `>= 26.15.1` および Navigation API 対応ブラウザ）に完全対応しています。Pi Roam は旧 `apps/p2` を置き換え、**`pi-coding-agent` には依存せず**、`chord`・`pi-durable`・`pi-ai`・`pi-env`・`pi-codemode`・`pi-mcp`・`pi-schema` 上に 44 個のホットリロード可能な組み込みプラグインとして構築されています。
:::

<div class="chapter-title"><span>00</span><h2>Zero to Hero</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-roam/zero-to-hero"><span>0.1</span><strong>単一プロセスから「一人一台の Pi」へ（4 つの破綻と対話ラボ R.1–R.4）</strong><small>LAB R.1–R.4</small><b>→</b></a>
</div>

<div class="chapter-title"><span>01</span><h2>Chord ランタイム基盤</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-roam/ch01/chord-runtime"><span>1.1</span><strong>Chord v2 カーネル・7-Op Delta・SQLite tx.check・Wire v5 K=2・4 段階ホットリロード</strong><small>LAB R.1</small><b>→</b></a>
</div>

<div class="chapter-title"><span>02</span><h2>トポロジ・セキュリティ・Radius</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-roam/ch02/topology-security-radius"><span>2.1</span><strong>Supervisor・55 MiB Worker・ゼロ Cookie 認証・Secrets・Device Policy・Radius v6</strong><small>apps/roam/src</small><b>→</b></a>
</div>

<div class="chapter-title"><span>03</span><h2>Things 層と World エンジン</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-roam/ch03/things-and-world"><span>3.1</span><strong>ワークスペース木・継承/上書き・Rule (c) vs here: true・ゼロ SQL World</strong><small>LAB R.2</small><b>→</b></a>
</div>

<div class="chapter-title"><span>04</span><h2>セッション・Harness・Code Mode</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-roam/ch04/sessions-harness-codemode"><span>4.1</span><strong>Desired/Observed セッション・Acting/Shaping・64 MiB QuickJS 休眠・サブエージェント・検索</strong><small>LAB R.4</small><b>→</b></a>
</div>

<div class="chapter-title"><span>05</span><h2>プラグインと Apply ループ</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-roam/ch05/plugins-and-apply"><span>5.1</span><strong>3 Facet・コピー境界契約・RootSet 乗っ取り防止・PluginChanges・無再読込 Remount</strong><small>v1 SDK · apply</small><b>→</b></a>
</div>

<div class="chapter-title"><span>06</span><h2>Apps・Widgets・永続端末</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-roam/ch06/apps-widgets-terminals"><span>6.1</span><strong>Page ホスト・HeldStore・7 keepMounted・ネイティブ Apps・不透明 Widgets・pi-env PTY</strong><small>LAB R.3</small><b>→</b></a>
</div>

<div class="chapter-title"><span>R</span><h2>リファレンス</h2></div>

<div class="chapter-contents">
<a href="/ja/pi-roam/reference/cli-plugins-budgets"><span>R.1</span><strong>CLI コマンド・macOS/Linux/Windows パス・44 組み込みプラグイン・SDK・性能予算</strong><small>reference</small><b>→</b></a>
</div>

---

[ライブラリトップへ戻る →](/ja/)
