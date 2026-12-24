---
title: "Pi Durable · 日本語完全版"
outline: false
---

<div class="section-kicker">PI TECHNICAL SERIES · BOOK 02 · v1.11.0</div>

# Pi Durable: Zero to Hero

<div class="book-lede">任意の `SIGKILL`・端末スリープ・ネットワーク断を耐え抜く：インメモリ循環を、原子コミット・グループコミット・シグナル休眠を備えた永続エージェントエンジンへ昇華する。</div>

**Pi Monorepo `v1.11.0`**（`packages/durable` 35,426 行 TS + 7,744 行仕様書、`packages/env` 3,591 行 TS + 18,480 行 Rust、コミット `a6f957f279`）に 100% 準拠した第 2 巻です。

::: takeaway 核心ルール（The Core Rule）
すべての永続状態変更は単一の原子コミットゲート（`Storage.commit`）を通過し、すべての外部副作用（LLM 呼び出し・シェル実行・HTTP 通信）は**必ずストレージトランザクションの外側**で**副作用サンドイッチ**（意図チェックポイント → 外部実行 → 結果コミット）に挟んで実行します。
:::

## Zero-to-Hero 学習ロードマップ（全 11 章 + 12 個の対話ラボ）

| レッスン | トピック | 解決する実運用障害 | 対話ラボ |
| --- | --- | --- | --- |
| [Lesson 0: Zero to Hero](/ja/pi-durable/zero-to-hero) | SIGKILL で壊れない Mini-Durable をゼロから組む | `deploy()` 6/10 ステップでの `SIGKILL` 後、JSONL だけでは副作用実行済みか判定不能 | `LAB D.1.4`, `D.5.3`, `D.6.5` |
| [Ch 01 · 原子コミットゲート](/ja/pi-durable/ch01/atomic-commit-gate) | 核心ルール・改訂不変条件・17 コミットターン | transcript/docs/tasks の分断書込、fsync ボトルネック（`persistWithinMs = 1000`）、無限再起動ループ | `LAB D.1.4` |
| [Ch 02 · 変更キューと障害処理](/ja/pi-durable/ch02/mutation-queue-failures) | レコード・グループコミット・`SessionFailed` | コミット失敗後のスプリットブレイン、4 ms ディスク遅延による ~5 runs/s 上限 | `LAB D.2.4` |
| [Ch 03 · 会話とコンテキスト](/ja/pi-durable/ch03/conversations-context) | エントリ・10 個の文脈規則・`control.handoff` | キャッシュを壊す非先頭システムプロンプト、分岐上の孤児ツール呼び出し | `LAB D.3.2` |
| [Ch 04 · ドキュメントとリビジョン](/ja/pi-durable/ch04/documents-revisions) | 型付き Doc・必須 `checkpointWhen`・`LiveDoc` v4 | 無限に伸びる差分鎖、分岐タイムトラベル欠落、アイドル時の `runFailure` 消失 | `LAB D.4.5` |
| [Ch 05 · タスク・`sleeping`・シグナル](/ja/pi-durable/ch05/tasks-sleeping-signals) | 6 状態タスク・`defineSignal`・サンドイッチ・並行性 | 人間承認待ちでのメモリ占有、非安全副作用の二重実行、無限クラッシュループ | `LAB D.5.2`, `D.5.3`, `D.5.7` |
| [Ch 06 · 実行・リプレイ・圧縮](/ja/pi-durable/ch06/runs-replay-compaction) | Inbox・`pi.live`・二重 `replay: "safe"`・圧縮競合 | キュー滞留入力、破壊的ツールの自動再実行、並行圧縮の stale 競合 | `LAB D.6.2`, `D.6.5`, `D.6.6` |
| [Ch 07 · 拡張・エージェント・サブエージェント](/ja/pi-durable/ch07/extensions-agents-subagents) | 10 フック・`pi-schema` ツール・熱再読込・休眠サブエージェント | ポーリングによる CPU 浪費、実行中プラグイン更新によるタスク破損 | `LAB D.7.3` |
| [Ch 08 · 観測と Transcript](/ja/pi-durable/ch08/observation-transcript) | ウィンドウ化 `watch()`・`ConversationTranscript`・10,000 op 畳み込み | 遅いタブによるサーバ OOM、二重バッファ（`watchEvents()` は `v1.5.0` で撤去） | `LAB D.8.4` |
| [Ch 09 · 5 つのストレージバックエンド](/ja/pi-durable/ch09/storage-backends) | `Memory`・`Sqlite` v3・`Jsonl` `flushDir`・`IndexedDb`・`StoreStorage` | 停電時の JSONL 末尾切り詰め、孤立サロゲート破損、ブラウザ永続化 | `LAB D.9.5` |
| [Ch 11 · Chord v2 と Rust `pi-env`](/ja/pi-durable/ch11/chord-and-pi-env) | `StoreStorage`・`registryReader`・18.5K 行 Rust デーモン | SSH 切断による端末消失、Windows 孤児子プロセス、ポート開放不要の NAT 越え | — |

## ここから始める

- **第 1 巻（Pi Agent）から続く方**：[Lesson 0: SIGKILL で壊れない Mini-Durable をゼロから組む](/ja/pi-durable/zero-to-hero) からどうぞ。
- **Pi Durable + Chord v2 の上に立つ個人用 OS へ**：第 3 巻 [Pi Roam](/ja/pi-roam/) へ。

> **出典**: `packages/durable/docs/spec.md`, `packages/durable/docs/group-commit.md`, `packages/durable/src/`, `packages/env/daemon/src/` (`v1.11.0` / `a6f957f279`). [変更履歴](/ja/changelog) · [コントリビュート](/ja/contributing)
