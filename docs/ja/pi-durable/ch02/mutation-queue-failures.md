---
title: "Ch 02 · レコード、グループコミット & SessionFailed"
---

<div class="section-kicker">PI DURABLE · CH 02 · SESSION & COMMITS</div>

# Ch 02: レコード、グループコミット & `SessionFailed`

## 破綻の瞬間を見る：1 件の失敗コミットがインメモリ状態を汚染するとき

永続セッションエンジンで起こり得る 2 つの障害を想像してみてください。
1. **一本道の大渋滞（単一シリアルキュー）**：遅延 4 ms のリモート SQLite / Durable Object ディスクをバックエンドに持つ 1 台のサーバ内で、128 個の独立したユーザー会話が同時に動いています。すべてのコミットが単一キューで直列に順番待ちすると（`tx1 → 4ms fsync → tx2 → 4ms fsync`）、最大スループットは ~250 commits/sec（128 セッション合計で ~5 フルターン/sec）まで落ち込みます。
2. **スプリットブレインを引き起こすロールバックバグ**：あるトランザクションがインメモリキャッシュを書き換え、ID `42` と `43` を採番した直後に、`Storage.commit()` が `EIO` / ディスク満杯 / プラットフォームリセットのエラーを送出します。しかもこの時点では、ディスクに実際にバイト列が永続化されたのかどうかが*分からない*のです。もしプロセスがこの不確かなインメモリ状態のまま後続のコミットを処理し続ければ、メモリとディスクは誰にも気づかれず永久に乖離してしまいます。

Pi Durable `v1.11.0` は、**5 種類の強く型付けされたレコード群**、**キー単位で競合を追跡するグループコミット（Group Commit）**、そして致命的な **`SessionFailed`** と回復可能な **`StorageRequestError`** の明確な分離によって、この両方を解決します。

---

## 1. 5 種類のレコードと単調増加する公称 ID

`Session` 内で永続化されるすべてのオブジェクトは 5 種類のレコードのいずれかに属し（`packages/durable/src/types.ts`）、`Session` 全体で単調増加する公称整数型 `Id<Kind>`（`recordIds` に格納）によって識別されます。

| レコード種別 | 公称型 | 予約・順序規則 |
| --- | --- | --- |
| **Conversation** | `ConversationId` | `ROOT_CONVERSATION_ID = 1` はルート会話用に予約。子会話には任意の `parent` 分岐元と `owner` タスク/会話を記録する。 |
| **Entry** | `EntryId` | `Session` ごとに厳密に昇順。コミット後は不変（変更には追記専用の `edits` または `head` マーカーを使用）。 |
| **Task** | `TaskId<Result>` | 6 状態マシン（`pending \| running \| waiting \| sleeping \| completing \| terminal`）、`restarts`、`abortRequested`、`background` を追跡する。 |
| **Submission** | `SubmissionId` | 任意の `requestId` による重複排除と状態（`queued \| placed \| done \| unanswered`）を持つ受信箱アイテム（`input \| write \| continue`）。 |
| **Document** | `DocumentId` | `session \| conversation \| task` のスコープに属し、`(documentId, seq)` で索引付けされたベース（Base）+ 差分（Delta）リビジョンを保持する。 |

すべての原子コミットには厳密に増加する **`Seq`**（`next_seq`）が付与されます。なお、**ID や `Seq` の欠番は仕様上明示的に許容されています**。トランザクションがストレージに到達する*前*に中断された場合（たとえば `tx` コールバック内でアプリケーションが `throw` した場合）、発行済みの ID は二度と再利用されず、状態も一切書き込まれません。

---

## 2. グループコミット（`Storage.commit(batches, receive, context)`）

`v1.5.0+`（`packages/durable/docs/group-commit.md`）において、`Session` は単一の直列変更キューを**競合を認識するグループコミット（Group Commit）**へと進化させました。

- **互いに素なキー**（例：Conversation #12 と Conversation #87）に触れるコールバックは、それぞれの書き込みバッチを並行して準備し、まとめたバッチ配列を **`Storage.commit(batches, receive, context)`** へ渡します。
- 未公開の実行中バッチによってすでに変更（dirty 化）されているキーを読み取ろうとしたトランザクションは、そのバッチが確定するまで `Session` の待機列できれいに待ち合わせます。
- `Storage.commit()` は `{ kind: "stored", stored }`（すべてのバッチが連続する `seq` で原子的に永続化された）または `{ kind: "refused", stored, refused }`（拒否されたバッチがあれば、`Session` を汚染することなく新しく公開された状態に対して安全にリトライされる）のいずれかを返します。
- 遅延進捗コミット（`persistWithinMs = 1000`）とコミットあたり O(1) のスケジューラと組み合わせることで、128 並行セッションのスループットは **~5 runs/s → ~440 runs/s** へ、2,048 セッションでは **100 → 805 runs/s** へと飛躍的に向上します。

---

## 3. `SessionFailed` と `StorageRequestError`（そしてクリーンな `close()`）

`v1.11.0` では、従来の `StorageRejected` エラーが廃止され、明確な二層構造のエラー契約へと置き換えられました（`packages/durable/src/errors.ts`）。

| エラークラス | 送出タイミング | Session への影響 |
| --- | --- | --- |
| **`StorageRequestError`** | 永続的な副作用を一切伴わない**読み取り**メソッドが、不正な呼び出し元リクエスト（未知の会話 ID、不一致のスキャンカーソルなど）を拒否したとき。 | **読み取りでは非致命的**：*その読み取りのみ*が失敗し、`Session` は稼働を継続する。*（注意：`commit()` から送出された場合は、他のコミットエラーと同様に致命的となる。）* |
| **`SessionFailed`** | いずれかの `Storage` メソッドが予期しない I/O / プラットフォームエラーを送出したとき、コミットを反映できないとき、または内部の `Harness` 管理処理（`scheduler` コミット、内部リスナー、`registry.snapshot()`）が例外を送出したとき。 | **`Session` を永久に汚染（poison）する**：`onReport({ kind: "storage_failed", error })` を発火し、以後のすべてのコミットと実行を拒否してクリーンに終了する。**対処法：`Session` を閉じて再度開く**——再オープンすれば、ディスク上に実際にコミットされた状態から決定論的に回復する。 |
| **`ReadOnlySession`** | `{ readOnly: true }` で開かれた `Harness` に対して、状態を変更するコミットやタスク実行を試みたとき。 | 書き込みを安全に拒否する。`Session` は読み取り用として引き続き利用可能。 |

### 正常な `close()` は `restarts` をインクリメントしない
ホストが正常にシャットダウンする際（`harness.close()`）、実行中のタスクは `restarts` カウンタを増やすことなく **`pending`** 状態へ戻されます。これに対して突然の `SIGKILL` では、ディスク上にタスクが `running` のまま残されるため、次回起動時にクラッシュが検知され、`restartLimit`（デフォルト `5`）に対して `restarts` がインクリメントされます。したがって、正常なデプロイやスケール・トゥ・ゼロ（scale-to-zero）による休止によって、クラッシュループ保護が誤作動することはありません。

::: footgun
`SessionFailed` を捕捉（catch）して同じ `Session` / `Harness` インスタンスのメソッドを呼び出し続けてはいけません。失敗した `Storage.commit()` は、再読み込みされるまでディスク状態が曖昧なままとなるため、汚染されたインスタンスは静かなスプリットブレイン破損を防ぐ目的で意図的に今後のすべての変更をブロックします。
:::

---

## 4. 対話ラボ：変更キュー、ID 欠番 & `SessionFailed` インジェクタ（`LAB D.2.4`）

`tx` 内部でのアプリケーション例外（未使用の ID 欠番を残して安全にロールバックし、`Session` は健全なまま）と、`Storage.commit()` での I/O 障害（クリーンな再オープンを必要とする致命的な `SessionFailed` 汚染）を比較してみてください。

<LiveLab id="D.2.4" />

---

## 壊して確かめる

1. **ID 欠番を観察する**：`LAB D.2.4` で、ID `14` が採番された直後のトランザクション #2 内でアプリケーションエラーを注入してください。トランザクション #3 が `14` を再利用せず、ID `15` を受け取るのはなぜでしょうか？
2. **汚染と非致命的読み取りの差**：呼び出し元が `storage.scanEntries()` に不正なカーソルを渡した場合（`StorageRequestError` を送出）と、`storage.commit()` が `StorageRequestError` を送出した場合とで、挙動はどう異なりますか？
3. **正常再起動と `SIGKILL`**：長時間実行タスクが稼働している間に、ローリングデプロイを 10 回連続で実施しました。正常な `close()` ではタスクが `restartLimit = 5` に達しないのに対し、OOM による `SIGKILL` が 5 回連続で起きるとタスクが終了するのはなぜでしょうか？

**次へ**: [Ch 03 · Transcript エントリ、10 のコンテキスト導出規則 & Handoff →](/ja/pi-durable/ch03/conversations-context)

> **出典**: `packages/durable/src/errors.ts`, `packages/durable/src/types.ts`, `packages/durable/docs/group-commit.md`, `packages/durable/docs/spec.md`.
