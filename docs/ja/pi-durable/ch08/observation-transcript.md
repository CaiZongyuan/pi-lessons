---
title: "Ch 08 · ウィンドウ化 watch()・ConversationTranscript・10,000 op 畳み込み"
---

<div class="section-kicker">PI DURABLE · CH 08 · OBSERVATION & TRANSCRIPT</div>

# Ch 08: ウィンドウ化 `watch()`・`ConversationTranscript`・10,000 op 畳み込み

## Watch It Break: 遅いブラウザタブがサーバを OOM させる

4,000 件のトランスクリプトエントリを抱えた長いコーディングセッションで、ストリーミングモデルが毎秒 80 回のトークン更新を 3 つのブラウザタブへ配信していると想像してみてください——そのうち 1 つは、不安定な 3G 回線上のスマートフォンのバックグラウンドに回っています。

1. **上限のないイベントバッファ**：イベントストリーム API（`watchEvents()`）では、取りこぼされたトークン差分がすべてサーバメモリにキューイングされます。モバイルタブが 10 分間停滞しただけで 48,000 件のイベントバックログが膨れ上がり、ホストを OOM に追い込みます！
2. **全履歴ペイロードの嵐**：再接続のたびに全 4,000 件のエントリを一括送信する（`viewState()`）と、ブラウザの UI スレッドが固まり、数メガバイト単位の JSON シリアライズ負荷が発生します。
3. **二重バッファのアダプタ**：Chord v2（`self.follow`）が Durable の非同期 `WatchHandle` をラップしていた頃は、更新が二重にネストされた非同期キューを通過するため、レイテンシとメモリオーバーヘッドが余計に積み上がっていました。

**`v1.5.0`–`v1.11.0`** において、Pi Durable は思い切った破壊的単純化を断行しました。**イベントストリーム系および旧状態スナップショット系の API を丸ごと削除**し、**ウィンドウ化された状態観測**、**`ConversationTranscript`**、**アドレス追従型 `DocumentWatch`**、**ゼロコピー同期 `Observer<T>`**、そして **10,000-op 畳み込み（コアレッシング）** へと置き換えたのです。

---

## 1. `v1.5.0` で削除された API（とその置き換え）

::: footgun 破壊的変更（v1.5.0）
`Session.documentState()`、`Conversation.viewState()`、`Harness.taskGraph()`、`DocumentState`、および **`watchEvents()` / `AgentEvent` / `AgentEventStream`** サブシステム全体（旧仕様 §9.4）は**恒久的に削除**されました。UI 状態は以後、並行するイベントログからではなく、永続化された状態ウィンドウとドキュメントのみから厳密に導出されます。
:::

| 削除（`v1.0.3`） | 置き換え（`v1.11.0`） | 優れている理由 |
| --- | --- | --- |
| `watchEvents()` / `AgentEventStream` | `Conversation.watch()` + `pi.live` ドキュメント監視 | 重複するイベントストリームがゼロ。再接続すれば常に最新の正確な状態へ直接着地できる |
| `Conversation.viewState()`（全履歴） | ウィンドウ化 `ConversationView`（`ConversationWindow`: `{ from?, min = 50, max = 2 * min }`、`before` カーソル） + **`ConversationTranscript`** | 定数時間の初期読み込み。アクティブな末尾を削らずに上方向へ滑らかに無限スクロール可能 |
| `Session.documentState()` | アドレス追従型 **`DocumentWatch<T>`** | ドキュメントの退役と再生成をまたいでも購読を維持できる |
| `Harness.taskGraph()` | **`TaskGraphNode.blocked`** を備えた `observeTaskGraph()` / `inspect()` | ポーリングなしでマイグレーション／レジストリ由来のブロック理由をリアルタイムに表示 |
| `subscribeCommits()` | 同期 **`observeCommits()`**（`Observer<T>`） | Chord v2 の `self.follow` とゼロバッファで直結 |

---

## 2. ウィンドウ化 `Conversation.watch()` と `ConversationTranscript`

すべての UI クライアントにページネーションのマージや再接続時のギャップ復旧を自前実装させる代わりに、`packages/durable/src/harness/transcript.ts` が **`ConversationTranscript`** を標準提供します。

- **`Conversation.watch(window)`** は可視エントリのライブなスライディングウィンドウを配信します（デフォルト `min = 50`。新しいエントリがその場に追記されるにつれ、末尾を切り落とすことなく最大 `max = 2 * min = 100` まで拡張）。
- クライアント側の **`ConversationTranscript`** は、次の 4 つの明快な操作を提供します。
  - **`merge(view)`**：届くウィンドウ化スナップショット／差分を、描画中のリストへ継ぎ目なく適用します。
  - **`loadEarlier()`**：`Conversation.entries()` 経由で `before` カーソルを使い、より古いエントリを上方向へページング取得します。
  - **`fillGap()`** と **`resume` ウィンドウ**：長時間の切断後に再接続し、クライアントのキャッシュ済みエントリとサーバの最新ウィンドウの間にギャップが生じた場合、`ConversationTranscript` がそのギャップを明示的に追跡・修復するため、行のちらつきや重複が発生しません！

---

## 3. アドレス追従型 `DocumentWatch`、同期 `Observer<T>`、10,000-op 畳み込み

### アドレス追従型 `DocumentWatch<T>`
`DocumentWatch` が追従するのは一時的な単一の `DocumentId` インスタンスではなく、**論理ドキュメントアドレス** `(kind, scope, ownerId, key?)` です。
- ドキュメントが退役すると、watch は **`{ kind: "value", value, ops: [], retired: true }`** を送出しつつ、**購読を開いたまま維持**します。
- のちにまったく同じアドレスに新しいインスタンスが生成されると、watch は透過的にルート置換 **`[["r", newValue]]`** を送出します——クライアント側で手動の再購読ループを書く必要は一切ありません！

### 同期 `Observer<T>` と `PendingOps` の 10,000-op 畳み込み
Durable は `WatchHandle`・`WatchCall`・`WatchEnd` を `@earendil-works/chord/watch` から直接再エクスポートしており、まったく同一の **`PendingOps`** バックプレッシャエンジンを共有しています。
- **同期 `Observer<T>`**（`observeDoc`、`observeConversation`、`observeTaskGraph`、`observeCommits`）：コミット公開バッチの内部で更新を同期配送する（中間の非同期キューがゼロ！）ため、Chord v2 の `self.follow` が差分をそのまま Wire v5 上へ直接転送できます。
- **10,000-op 畳み込み（Collapse）**：非同期 `WatchHandle` 消費者（遅いモバイルブラウザタブなど）に対しては、到着する JSON 差分 op が `PendingOps` 内でコアレッシングされます。未読の op が **10,000 ops** を超えると、`PendingOps` は**キュー全体を単一のルート置換 op `["r", latestSnapshot]` に畳み込みます**——これにより消費者がどれだけ遅くても、サーバのメモリ使用量は厳密に `O(size of latest state)` に抑えられます！

### `TaskGraphNode.blocked`（`packages/durable/src/harness/scheduler.ts`）
稼働中のタスクを検査または観測する際、すべてのノードは **`blocked?: BlockedReason`**（`missing_task | task_too_old | migration_failed`）を公開します。これはレジストリ再読込とマイグレーション失敗の双方で自動更新されるため、運用ダッシュボード上で保留中タスクが *なぜ* 先へ進めないのかを即座に把握できます。

---

## 4. 対話ラボ：Observer パイプラインと 10,000-op 畳み込み（`LAB D.8.4`）

遅い消費者タブにスロットルをかけ、高速なストリーミング差分を **10,000-op しきい値**を超えて送り込み、`PendingOps` が RAM をリークさせずにバックログを単一のルート置換 `["r", value]` へ畳み込む様子を観察してみてください。

<LiveLab id="D.8.4" />

---

## Try Breaking This

1. **10,000 ops を突破してみる**：`LAB D.8.4` で消費者を一時停止し、10,001 件のストリーミング差分を発行してから再開してください。消費者が 10,001 個の細かいパッチではなく 1 件のルート置換だけを受け取り、しかも最新状態と完全に一致していることを確認しましょう！
2. **ドキュメントの退役と再生成**：タスクスコープのドキュメントが退役（`retired: true`）し、その 2 秒後に同じアドレスへ新しいインスタンスが作成されたと仮定します。`DocumentWatch` を開いたまま維持することで、クライアントが再購読する間に更新を取りこぼす競合状態がなぜ解消されるのかを考えてみてください。
3. **なぜ `watchEvents()` を削除したのか？**：ツール呼び出しのリアルタイム進行状況を一時的なイベントストリームから描画している UI で、ツール実行の途中でブラウザをリロードした場合に何が起きるかを考えてみてください。`pi.live` と `ConversationTranscript` の監視に切り替えると、なぜページリロード対応が驚くほど簡単になるのでしょうか？

**次章**: [Ch 09 · 5 つのストレージバックエンド、SQLite スキーマ v3、JSONL `flushDir` →](/ja/pi-durable/ch09/storage-backends)

> **出典**: `packages/durable/src/harness/{transcript,view,task-graph,scheduler}.ts`, `packages/durable/docs/spec.md` (§9), `packages/chord/src/watch/`.
