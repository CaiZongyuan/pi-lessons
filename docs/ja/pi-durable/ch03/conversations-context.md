---
title: "Ch 03 · トランスクリプトエントリ・10 個のコンテキスト導出規則・ハンドオフ"
---

<div class="section-kicker">PI DURABLE · CH 03 · CONVERSATIONS & CONTEXT</div>

# Ch 03: トランスクリプトエントリ・10 個のコンテキスト導出規則・ハンドオフ

## 壊れる瞬間を見る：圧縮やユーザー入力の直後にプロンプトキャッシュが壊れる理由

会話の開始時や圧縮（コンパクション）時に、永続イベントがどの順序で起きるかを正確に見てみましょう。
1. ユーザーが `"Add tests to src/utils.ts and deploy"` を送信すると、Harness はまず **最初に `pi.user` エントリをコミット**します（LLM エージェントが解決される前に入力を永続化するためです！）。
2. *その後に初めて*、`pi.generation` がシステムプロンプトをレンダリングし、**2 番目に `pi.system` をコミット**します。
3. ここでディスク上の生のエントリ順序を見てください：`[user, system, ...]` になっています。
4. 圧縮後も同様に、アクティブ範囲は保持されたエントリ（`assistant` メッセージを含むこともあります！）から始まり、その後に圧縮後の新しい `pi.system` ベースラインが続きます：`[compaction_summary, kept_assistant, ..., pi.system_baseline]`。

この生のエントリ順序をそのまま Anthropic や OpenAI に送信すると、**プロバイダは先頭の `system` メッセージだけを初期システムプロンプトおよびツールセットとして認識します**。先頭以外に置かれた `pi.system` は次のターンでアダプタにツール一覧を書き換えさせ、**プロンプトキャッシュの 100% を無効化**してしまいます！

Pi Durable は、フォーク、編集、順不同のツール結果、失敗したアシスタントターン、リセット、ベースラインの引き上げといったトランスクリプトのあらゆるエッジケースを、**10 個の決定論的コンテキスト導出規則**（`packages/durable/docs/spec.md §2.1`、実装は `packages/durable/src/harness/context.ts`）で根絶します。

---

## 1. トランスクリプトエントリと組込種別

すべてのトランスクリプトエントリは `{ id, conversationId, kind, data, model?, head?, edits? }` を持つ不変の `EntryRecord` です。組込種別には次が含まれます。
- **`pi.user`** / **`pi.assistant`** / **`pi.toolResult`**：モデル入力に寄与する標準メッセージ。
- **`pi.system`**：位置依存のシステムプロンプト・ベースライン、またはセクション／ツールの差分パッチ。
- **`pi.compaction`** / **`pi.reset`**：古いエントリをストレージから*削除せずに*アクティブコンテキストの開始位置を前へ進める**ヘッドマーカー**（`entry.head = EntryId`）。
- **`pi.edit`**（または `entry.edits[]`）：より前の `EntryId` を対象とする、ブランチ局所の `omit` または `replace` コンテキスト編集。

UI ビュー（`Conversation.watch()`）はヘッドマーカーを含んだ生の可視ウィンドウを読み取り、モデル呼び出しは **`Conversation.context()`** を読み取ることで、UI 描画と LLM コンテキスト導出をきれいに分離しています。

---

## 2. 10 個の決定論的トランスクリプト→コンテキスト規則（`spec.md §2.1`）

会話と任意のカットオフ `EntryId` を受け取ると、`deriveRange()`（`packages/durable/src/harness/context.ts:192`）は**厳密に 10 個の決定論的規則**を実行します（さらに `readContextFrom()` / `advanceRange()` によってキャッシュ済み範囲を増分拡張するため、通常ターンで履歴全体を再スキャンすることはありません！）。

| 規則 | 正確な変換内容（`packages/durable/docs/spec.md §2.1`） |
| --- | --- |
| **1. ヘッド `H` の特定** | カットオフ以前で `head` ポインタを持つ最新の可視エントリ `H`（`pi.compaction` または `pi.reset`）を見つける。 |
| **2. 開始位置の算出** | `from = H.head` を設定する。`H` が存在しない場合はトランスクリプトの先頭を開始位置とする。 |
| **3. 可視範囲のスキャン** | `from` からカットオフまでの全可視エントリをスキャンする（子エントリを辿り、各フォークの `parent.at` を上限として親エントリへ遡る）。 |
| **4. 最新編集の適用** | 対象となる各 `EntryId` について、**範囲内で最新の編集が勝つ**（より古いヘッドマーカーに載っている編集も含む）。`omit` は `[]` を寄与し、`replace` は `edit.messages` で置換する。 |
| **5. アクティブエントリの選択** | `H` が存在する場合、アクティブエントリは **`[H, ...non-head entries in range]`**（`H` と範囲内の非ヘッドエントリ群）。それ以外はスキャンした範囲全体とする。 |
| **6. システムパッチの保持** | 位置依存のすべての `system` メッセージと、そのセクション／ツール変更をその位置に保持する。 |
| **7. ツール結果の整列** | 各アシスタントの `toolResult`（次のアシスタントメッセージより前に出現したもの）を、間に挟まったユーザーまたはシステムメッセージより前へ移し、該当アシスタントメッセージの直後に**厳密な `toolCall` 順**で並べる。 |
| **8. 欠落結果の合成／未対応結果の破棄** | 結果が欠落している `toolCall`（フォーク境界での切断や中断された末尾など）には、エラー `toolResult`（`"Tool result unavailable: history ends before this call completed."`、`details: { reason: "missing_result" }`）を合成する。先行する呼び出しがない孤立した `toolResult` は破棄する。 |
| **9. 除外メッセージのフィルタ** | モデル寄与のないエントリと、`stopReason` が **`"aborted"`、`"error"`、`"deferred"`** のいずれかであるアシスタントメッセージを除外する。 |
| **10. ベースライン `pi.system` の先頭移動（`leadWithSystem`）** | **その手前が `user` メッセージだけ**である場合、**または**それが**ベースライン `pi.system`**（`H` 以降の最初の `pi.system`、あるいはそれより前に `system` メッセージを含むエントリがない最初の `pi.system`。ただし編集対象になっている場合を除く）である場合に限り、**最初の** `system` メッセージをインデックス `0` へ移動する。アシスタントメッセージの後に置かれた*非ベースライン*の `system` メッセージは元の位置に留まる！ |

::: takeaway 重要な不変条件
ルール 10（`context.ts:242-279` の `findBaseline` + `leadWithSystem`）こそが、永続実行全体でプロンプトキャッシュの安定性を守る要です。`pi.user` や圧縮後に保持された `assistant` メッセージが `pi.system` より*前に*コミットされていても、ルール 10 がストレージ上のエントリには一切手を加えず、プロバイダへの毎リクエスト前にベースラインの `pi.system` を決定論的にインデックス `0` へ引き上げます。
:::

---

## 3. フォーク・リセット・同一実行を継続する `control.handoff`

- **フォーク（`parent: { conversationId, at }`）**：フォークは不変な祖先 `EntryId`（`parent.at`）を指す新しい `ConversationId` を作成します。エントリは一切コピーされず、コンテキストスキャンは子エントリを辿って `parent.at` まで遡り、親履歴をシームレスに引き継ぎます。
- **リセット（`Conversation.reset(handoff?)`）**：UI のスクロールバック用に過去の履歴をすべて保持したまま、まったく新しいコンテキストを開始する `pi.reset` ヘッドマーカー（`head = self.id`）を追記します（任意で `user` ハンドオフメッセージを初期投入できます）。
- **ツールの `control.handoff`（`packages/durable/src/harness/generation.ts:1316`）**：ツールは `{ control: { handoff: "Summary of phase 1; now deploy..." } }` を返せます。ツールラウンド終了時、呼び出し順で最後の `handoff` が**キュー待ちの書き込み／ステアリングより前に** `pi.reset` ヘッドマーカーを追記し、新しいコンテキストで**まったく同じアクティブ実行をそのまま継続**します。これにより、長大な多段階ワークフローでもユーザーの実行を終了させたり送信を早期完了させたりせずに、コンテキスト予算をきれいにリセットできます！

---

## 4. 対話ラボ：トランスクリプト → モデルコンテキスト規則ステッパー（`LAB D.3.2`）

圧縮ヘッドマーカー、ブランチ局所編集、中断されたアシスタントターン、孤立したツール呼び出し、入力後の `pi.system` ベースラインを含む実トランスクリプト上で、全 10 個の導出規則を 1 ステップずつ追ってみましょう。

<LiveLab id="D.3.2" />

---

## 壊して試してみよう

1. **ルール 10 のガードを検証する**：`LAB D.3.2` で、アシスタントターンの手前にあるベースライン `pi.system` の*さらに前*へカスタム `system` メッセージを挿入してみてください。なぜ `findBaseline()` は `null` を返し、後続の `pi.system` の先頭移動を拒否するのでしょうか？
2. **ツール実行途中でフォークする**：2 個の `toolCall` を発行した `assistant` エントリを指す `parent.at` で、`toolResult` エントリが書き込まれる*前*に会話をフォークしたとします。フォーク後の会話を次の LLM リクエストに対して有効な状態に保つのは、厳密にどの規則ですか？
3. **2 つのツールが `control.handoff` を返す**：3 つのツールからなる並列バッチで、ツール #1 とツール #3 の両方が `control.handoff` を返しました。`generation.ts:1317` によればどちらが勝ちますか？また、なぜリセットエントリはキュー待ちの Steering メッセージの*前*に配置されるのでしょうか？

**次章**: [Ch 04 · 型付きドキュメント・必須 `checkpointWhen`・組込ドキュメント →](/ja/pi-durable/ch04/documents-revisions)

> **出典**: `packages/durable/docs/spec.md` (§2.1), `packages/durable/src/harness/context.ts`, `packages/durable/src/harness/generation.ts`, `packages/durable/src/entries.ts`.
