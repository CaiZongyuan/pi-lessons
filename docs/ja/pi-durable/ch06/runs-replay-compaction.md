---
title: "Ch 06 · Inbox・pi.live・二重 replay: safe・圧縮競合"
---

<div class="section-kicker">PI DURABLE · CH 06 · RUNS, REPLAY & COMPACTION</div>

# Ch 06: Inbox・`pi.live`・二重 `replay: "safe"`・圧縮競合

## Watch It Break：マルチターン実行に潜む 4 つの微細なバグ

実際のユーザートラフィックのもとでエージェントを継続稼働させると、何が壊れるか見てみましょう。
1. **取り残された入力（Stranded inputs）**：最後のツールが完了するちょうどその瞬間にユーザーが追加プロンプトを送信したり、インボックスに 2 件の待機プロンプトが残ったまま実行を中断したりします。明示的なドレイン境界（`postTools` と `final`）および `abort().withdrawn` がなければ、メッセージは黙って消失するか、ゴースト実行を引き起こします。
2. **アップグレード後の危険なリプレイ**：v1 で `replay: "safe"` と宣言されていたツールが実行途中でクラッシュし、実際にはデータベースを書き換えていたため v2 で `replay: "unsafe"` へ格下げされました。古いチェックポイントだけを見て判定すると、危険な書き換え操作が再実行されてしまいます！
3. **イベントループを塞ぐ承認ゲート**：`beforeTool` フックで `bash("rm -rf ...")` の実行前に人間の承認を取りたいのに、`beforeTool` が `{ block }` か `{ allow }` しか返せないと、壊れやすい場当たり的な待機ループを組む羽目になります。
4. **stale な圧縮の競合**：バックグラウンド圧縮がエントリ `40` で開始され、要約に 6 秒かかっている間に、ユーザーがエントリ `45` で会話をリセットします。圧縮側が盲目的に `seq 50` へ `head` マーカーを追記してしまうと、リセット前の履歴が蘇ってしまいます！

Pi Durable `v1.11.0` は、`packages/durable/src/harness/` の内部でこれら 4 つすべてをきれいに解決します。

---

## 1. 3 つの投入種別・`admit(tx, draft)`・`abort().withdrawn`

会話への外部からの入力はすべて、**3 つの投入種別**（submission kinds）のいずれかとして `pi.inbox` を通過します。

| 投入種別 | 役割 | アイドル時 vs. ビジー時 |
| --- | --- | --- |
| **`input`** | ユーザーメッセージ（および任意の添付ファイル）を追加し、アシスタントの応答を期待する。 | アイドル時：即座に実行を開始する（`whenIdle: "reject"` の場合を除く → `ConversationIdle` を送出）。ビジー時：`pi.inbox` にキュー投入する（または `ConversationBusy` で拒否）。 |
| **`write`** | LLM 生成を強制する*ことなく*、永続エントリをトランスクリプトへ追記する。 | 次のインボックスドレイン境界（`postTools` または `final`）で配置される。 |
| **`continue`** | 既存のトランスクリプトから生成を再開する（例：`runFailure` 後の再試行、または未応答のユーザーエントリの継続）。 | 重複するユーザーメッセージを追加せずに実行を開始または継続する。 |

`v1.6.1`〜`v1.11.0` における 2 つの重要な API 改善：
- **`admit(tx, draft)`**（`v1.6.1` で `submit(tx, draft)` から改名）：呼び出し元が*自身のストレージトランザクションの内部で*業務ドキュメントの更新と一緒に投入を原子的に受理できるようになり、アプリ状態の更新とエージェントプロンプトのキュー投入の間の隙間を完全にゼロにします！
- **`Conversation.abort()` が `{ withdrawn }` を返す**（`v1.11.0`）：キューに入っていた投入のうち、どれが取り下げられたかを明示的に報告します（`onAbort: "keep"` を尊重し、保護された制御用投入はキューに残します）。

### インボックスドレイン境界（`postTools` vs. `final`）と `pi.live` の遅延進捗
`pi.generation` は厳密に 2 つの境界で `pi.inbox` をドレインします。
- **`postTools` 境界**：ツールラウンドの完了後（および任意の `control.handoff` リセット後）に、次の LLM ターンへ進む前にステアリング用の `input` と `write` をドレインします。
- **`final` 境界**：モデルがツール呼び出しゼロの最終回答を返した際、`pi.live.run` をクリアする前に残存するキュー待機入力（および `onYield` 継続／`afterRun` 子タスク）を確認します。

実行中を通して、ストリーミングトークンとライブのツール標準出力は**遅延永続化**（`persistWithinMs = 1000`）を用いて `pi.live` へコミットされるため、ディスク IOPS を飽和させることなく観測者へ滑らかなリアルタイム更新を届けられます。

### 対話ラボ：インボックスドレイン境界・`pi.live` ロック・取り残された入力（`LAB D.6.2`）

ツールラウンド中と最終回答時に `input` や `write` をキュー投入し、中断（abort）を発動させて、`postTools` と `final` のドレイン規則を検証してください。

<LiveLab id="D.6.2" />

---

## 2. 二重 `replay: "safe"`・`ToolPark`・`beforeTool` スリープゲート・`afterTool`

`packages/durable/src/harness/tool.ts` の内部で、`pi.tool` は 3 つの厳格な不変条件を強制します。

1. **二重 `replay: "safe"` チェック**：`execute` フェーズからのクラッシュ復旧時にツールが再実行されるのは、**以下の両方を満たす場合に限られます**。
   - **現在登録されているツール定義**が `replay: "safe"` を宣言していること、**かつ**
   - 実行開始前に記録された**永続意図チェックポイント**にも `replay: "safe"` が記録されていること。
   *どちらか一方*でも `"unsafe"`（デフォルト）であれば、Pi Durable はそれまでにコミット済みの途中経過をすべて引き継いだ明示的な中断結果を合成し、**非安全な副作用を二度発火させることは絶対にありません**。
2. **`ToolPark` と `beforeTool` の `{ sleep }` ゲート（`v1.6.0`〜`v1.6.1`）**：
   - `ToolRegistration.execute()` **および** `beforeTool` フックの双方が、**`{ kind: "sleep", checkpoint?, until?, signals? }`** または **`{ kind: "wait", checkpoint?, on, policy }`** を返せます！
   - これにより人間による承認が第一級のクラッシュ安全なプリミティブへと変わります。`beforeTool` が承認シグナル待ちでツール呼び出しを `sleeping` へ退避（パーク）させれば、ワーカーは何時間でも再起動や休止ができ、シグナル到達時にツールが目覚めてそのまま実行するか、きれいに拒否します。
   - ツールは中断時に外部リソース（例：リモートコンテナの停止や API ジョブのキャンセル）を解放するための `cancel(args, api, context)` を宣言することもできます。
   - **Codemode の一時停止（`v1.11.0`）**：`@earendil-works/pi-durable/codemode` 内で保留中のネストしたツール呼び出しがすべてパーク状態になると、QuickJS スクリプト全体が `sleeping` へ移行してワーカーメモリを解放し、復帰時には `NestedCallDoc` から決定論的にリプレイします！
3. **`afterTool` はすべての結果に対して発火する**：`v1.11.0` では、`afterTool` フックが**あらゆる**ツール結果――スキーマ検証失敗、`beforeTool` ブロック、クラッシュ中断、未提供ツールといった Harness が合成したエラーを含む――に対して一律に発火するため、監査ログや UI 詳細の正規化処理が失敗経路を取りこぼすことはありません。

### 対話ラボ：`pi.tool` 二重 `replay: "safe"` 検証器（`LAB D.6.5`）

`tool.replay` と `checkpoint.replay` を個別に切り替え、`SIGKILL` を注入して、リプレイか中断かの厳密な判定結果を確認してください。

<LiveLab id="D.6.5" />

---

## 3. 二重閾値圧縮・stale 競合・ブロッキング `model_error`

`packages/durable/src/harness/compaction.ts` は、ユーザーを待たせずに長いセッションを高速に保つため、**2 つのトークン閾値**を使います。

| 閾値 | トリガー挙動 | 障害時の処理 |
| --- | --- | --- |
| **`backgroundTokens`**（ソフト） | ユーザーが会話を続けている裏で、バックグラウンドの `pi.compaction` タスクを並行起動する。 | ノンブロッキング：エラー時は `pi.live.compactionFailure` を記録し、会話自体はそのまま利用可能。 |
| **`reserveTokens`** / **オーバーフロー**（ハード・ブロッキング） | 圧縮が要約を生成して `head` を進めるまで、次の生成をブロックする。 | **ブロッキング障害時は `reason: "model_error"` で実行を確定終了させ**（`compaction.ts:221`, `generation.ts:569`）、無限ループに陥る代わりに `pi.live.runFailure` + `compactionFailure` を永続化する。 |

**stale 圧縮ガード（`spec.md` §8.7）**：新しい `pi.compaction` の `head` マーカーをコミットする直前に、圧縮処理は会話の最新 `head` が自身の `firstKept` ターゲットより先へ進んで**いない**こと（たとえば並行する `reset()` や先に完了した別の圧縮によって進んでいないこと）を検証します。stale であれば圧縮は陳腐化した要約をきれいに破棄するため、古い履歴が新しい `head` を上書きすることは決してありません！

### 対話ラボ：二重閾値圧縮と stale 競合（`LAB D.6.6`）

コンテキストトークン数を `backgroundTokens` と `reserveTokens` をまたいで調整し、バックグラウンド圧縮と `reset()` を競合させて、stale 拒否の挙動をリアルタイムで確認してください。

<LiveLab id="D.6.6" />

---

## Try Breaking This（壊して確かめる）

1. **二重 `"safe"` ルールの検証**：`LAB D.6.5` で、*チェックポイント*を `"safe"`（v1 コードを模擬）、*登録済みツール*を `"unsafe"`（v2 の緊急修正を模擬）に設定してみてください。なぜ Pi Durable は再実行を拒否するのでしょうか？
2. **stale な圧縮の競合**：`LAB D.6.6` で、エントリ 20 でバックグラウンド圧縮を開始し、圧縮が終わる前にエントリ 25 で `reset()` を実行してから、圧縮を完了させてみてください。なぜ圧縮のコミットは破棄されなければならないのでしょうか？
3. **`beforeTool` スリープ + 中断**：`beforeTool` フックが `{ kind: "sleep", signals: [ApprovalSignal] }` を返し、スリープ中にユーザーが停止（`abort()`）をクリックしたとします。このとき、ツールの `execute()` が実行されることはあるでしょうか？

**次章**：[Ch 07 · 10 フック・`pi-schema` ツール・熱再読込・休眠サブエージェント →](/ja/pi-durable/ch07/extensions-agents-subagents)

> **出典**: `packages/durable/src/harness/{inbox,live,tool,generation,compaction}.ts`, `packages/durable/src/codemode/codemode.ts`, `packages/durable/docs/spec.md` (§6–§8).
