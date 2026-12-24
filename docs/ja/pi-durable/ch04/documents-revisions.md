---
title: "Ch 04 · 型付きドキュメント・必須 checkpointWhen・組み込みドキュメント"
---

<div class="section-kicker">PI DURABLE · CH 04 · DOCUMENTS & REVISIONS</div>

# Ch 04: 型付きドキュメント・必須 `checkpointWhen`・組み込みドキュメント

## 壊れる瞬間を見る：無制限の差分リプレイと消える失敗状態

エージェント拡張が構造化状態（例：ライブのタスク計画、ストリーミング出力バッファ、ネストされたツールレジストリ）を Durable ストレージ内に保存するとします。素朴な設計では、2 つの典型的なバグがすぐに表面化します。

1. **50,000 デルタのリプレイ崖**：増分の JSON パッチ（`delta`）だけを保存すると書き込みは極小になりますが、50,000 回のストリーミング更新の後、ドキュメントを開き直すだけで現在値を計算するために `seq 1` から 50,000 件の差分をリプレイする羽目になります。逆に、トークンごとに完全なスナップショット（`base`）を保存するとディスク使用量が 100× に膨れ上がります。
2. **「アイドル ＝ 空」バグ**：実行がモデルエラーで失敗し `pi.live.run` をクリアしたとき、クライアントが `Object.keys(pi.live).length === 0` でアイドル状態を推測していると、Harness は実行終了後に `runFailure` を `pi.live` 上に残せなくなります。その結果、UI は再読み込みでエラーメッセージを失うか、永久に「ビジー」のまま固まったように見えてしまいます！

Pi Durable `v1.11.0` は、**明示的な `checkpointWhen` を必須とする型付きドキュメント**、Base+Delta のプルーニングとフォーク・タイムトラベル、そして **`LiveDoc` v4** ＋ **`NestedCallDoc`** によって、この両方を解決します。

---

## 1. `defineDoc` と `defineDocFamily`：必須の `checkpointWhen`

Pi Durable のすべての構造化状態は、`packages/durable/src/types.ts:75` の **`defineDoc<T>()`**（シングルトン）または **`defineDocFamily<T, Seed>()`**（キー付きマップ）で型付きトークンとして宣言します。

<<< @/snippets/pi-durable/define-doc.ts

### セマンティクス一覧

| スコープ | `history` | `fork` ポリシー | 典型的な用途 |
| --- | --- | --- | --- |
| **`session`** | *（暗黙の latest）* | *（セッション全体で共有）* | セッション全体の設定やレジストリ |
| **`conversation`** | **`"latest"`** | `"current"` または `"initial"` | ライブの一時的な UI 状態（`pi.live` は `history: "latest", fork: "initial"` を使用）— 新しいベースがコミットされると古いリビジョンはプルーニングされる |
| **`conversation`** | **`"rewindable"`** | **`"asOf"`**、`"current"`、または `"initial"` | ブランチ対応の作業状態（例：todo / plan ドキュメント）— 過去のベースと差分を保持するため、**`fork: "asOf"`** で `parent.at` 時点の厳密なドキュメント状態を再構築できる！ |
| **`task`** | *（暗黙の latest）* | *（所有する `TaskId` にスコープ）* | タスク単位のスクラッチパッドおよび **`NestedCallDoc`**（タスク終了時に自動退役） |

::: rule 核心不変条件
すべての永続ドキュメント定義において **`checkpointWhen(value, ops, { deltasSinceBase })` は必須**です（`packages/durable/src/types.ts:81`）。`true` を返すと新しい完全な `base` リビジョンが書き込まれ、`false` を返すとコンパクトな `@earendil-works/chord/delta` の `delta` リビジョンが追記されます。`"latest"` ドキュメントでは、新しい `base` を書き込んだ時点で、それによって置き換えられた古いリビジョンをストレージが即座にプルーニングできます。
:::

---

## 2. 組み込みドキュメント：`LiveDoc` v4 と `NestedCallDoc`

Pi Durable 自身もドッグフーディングを徹底しています。Harness の UI 状態全体は、アドホックな補助テーブルではなく、型付きの組み込みドキュメントに格納されます。

### `LiveDoc`（`kind: "pi.live"`、**バージョン 4**、`packages/durable/src/harness/live.ts:215`）
- **セマンティクス**：`scope: "conversation"`、`history: "latest"`、`fork: "initial"`。
- **`LiveState` の主要フィールド**：
  - `run?: LiveRun` — `{ taskId, inputs, turns, first?, afterRun?, yield? }`。**会話がビジーな場合に限り（必要十分条件として）存在します**（`afterRun` や `onYield` の子タスクが実行中の間も含みます！）。
  - `generation?: { attempt, message?, retry?: { from, at, error }, deferred?: { pollAt } }` — v4 で `retry.from` が追加され、途中参加したクライアントでも正確なバックオフ進捗バーを描画できるようになりました。
  - `tools?: ToolSlot[]` — 呼び出し順の現在のツールラウンド。
  - `nestedTools?: NestedToolSlot[]` — `ToolExecutionApi.executeTool()` 経由で起動されたライブのネスト呼び出し（Codemode ツール呼び出しなど）。親が子より先に来る順序で並び、親呼び出しが確定（settle）すると削除されます。
  - `compactions?: CompactionStatus[]` および `compactionFailure?: CompactionFailure` — v2 以降で `reason` → `trigger` にリネームされました。
  - **`runFailure?: RunFailure`** — **会話がアイドル状態になった後も残存します！** 失敗した実行を終了するコミットで設定され、*後続の*コミットで新しい実行が開始されたときにのみクリアされます。

::: footgun
会話がアイドル状態かどうかを判定するために `Object.keys(live).length === 0` を使ってはいけません！**`runFailure`** と **`compactionFailure`** は、再読み込みしたクライアントでも何が失敗したか確認できるように、失敗後も意図的に `pi.live` 上に残されます。したがって、**必ず `live.run === undefined` をチェックしてください**。
:::

### `NestedCallDoc`（`packages/durable/src/harness/tool.ts`）
- ネストされたツール呼び出しごとにキー付けされるタスクスコープの `defineDocFamily` です（例：Codemode スクリプト内の `c0`、`c1`、...）。
- すべてのネストされた `executeTool()` 呼び出しについて子 `TaskId` と確定結果を記録するため、QuickJS の Codemode スクリプトが承認待ちで休眠（park）したり実行途中でクラッシュしたりしても、決定的リプレイはすでに完了したネストツールを再呼び出しすることなく、`NestedCallDoc` から確定結果を直接読み出します！

---

## 3. 対話ラボ：ドキュメントセマンティクス一覧・Base+Delta プルーニング・フォークタイムトラベル（`LAB D.4.5`）

`latest` と `rewindable` のドキュメントを切り替え、`checkpointWhen` のしきい値を調整し、Base+Delta プルーニングを観察しながら、`asOf` タイムトラベルで過去の `EntryId` へフォークしてみましょう。

<LiveLab id="D.4.5" />

---

## 壊して確かめてみよう

1. **フォーク・タイムトラベル検証**：`LAB D.4.5` で `rewindable` ドキュメント（`fork: "asOf"`）に 6 回の変更をコミットした後、`seq 3` でフォークしてみてください。次にドキュメントを `fork: "current"` に切り替えてもう一度 `seq 3` でフォークし、子会話に見える状態を比較してみましょう！
2. **`checkpointWhen: () => false` の設定**：`packages/durable/src/codemode/codemode.ts` を見てみると、小さく有限なドキュメントでは `checkpointWhen: () => false` を使う一方、高頻度で更新されるドキュメントでは `deltasSinceBase >= 64` を使っています。ストリーミング更新される `pi.live` ドキュメントに `() => false` を設定すると何が起きるでしょうか？
3. **アイドル判定の移行**：`v1.0.3` 向けに書かれたクライアントが送信ボタンを再び有効化するために `isEmpty(pi.live)` をチェックしていました。`v1.11.0` で 1 回の `model_error` が起きただけで、その UI が永久に固まってしまうのはなぜでしょうか？

**次章**：[Ch 05 · 6 状態タスク・`sleeping` / シグナル・副作用サンドイッチと並行性 →](/ja/pi-durable/ch05/tasks-sleeping-signals)

> **出典**: `packages/durable/src/types.ts`, `packages/durable/src/harness/live.ts`, `packages/durable/src/harness/tool.ts`, `packages/durable/src/codemode/codemode.ts`.
