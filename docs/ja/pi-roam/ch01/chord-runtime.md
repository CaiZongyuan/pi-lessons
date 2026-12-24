---
title: "Chord v2 カーネル、Delta、SQLite tx.check、Wire v5、ホットリロード"
---

<div class="section-kicker">PI ROAM / CH 01 · CHORD RUNTIME</div>

# Chord v2 カーネル、Delta、SQLite `tx.check`、Wire v5、ホットリロード

---

Pi Roam は、1 つの `Server` プロセス、複数のセッション単位 `Worker` プロセス、そして複数の `Browser`／ネイティブデスクトップウィンドウという、少なくとも 3 つの常駐環境にまたがって同時に稼働します。**`@earendil-works/chord`**（`packages/chord/src/`）はこれらを単一の**クロスプロセス・ライブオブジェクトランタイム**へ統合し、44 個のプラグインが HTTP ルート、WebSocket 再接続、差分計算、アクセス制御、リロード時の後始末を自前実装せずに済むようにします。

## 1. コントラクト、ファクトリ原則、オブジェクトのライフサイクル

Chord におけるあらゆる境界は、`@earendil-works/pi-schema` による `eval` 不要のランタイム JSON Schema で宣言されます（`packages/chord/src/contracts/`）。

- **`hostKind(name, params?)`**: アドレス指定可能なホスト種別。Pi Roam が宣言するリモートホストアドレスは `Server()` と `Session({ session })` の厳密に 2 つだけです。
- **`local(name, def)`**: 同一ホスト内のオブジェクトコントラクト。パラメータなしのローカルオブジェクトは `host.load` 時に有効化されるホスト寿命のシングルトンとなり（永続ドキュメント／テーブルを所有し、レジストリへ寄与）、パラメータ付きローカルオブジェクトは参照カウントで管理されます。
- **`remote(name, def)`**: `hostAddress` に束縛されたクロスプロセス／ネットワーク越しのオブジェクトコントラクト。`(type, params, principalKey)` の組で一意にアドレス指定され、参照カウントで管理されます。

コントラクトは、`version`、フラットなスカラー `params`、状態メンバー（プレーン状態、需要駆動の `listOf`/`whileFollowed`、SQL `queries`、インメモリ `ordered`、読み取り専用 `cached`）、`methods`、ファイア・アンド・フォーゲットの `events`、構造スキーマの `fingerprint`、後方互換性を保つ `evolve`/`accepts` アダプタ、そして最大 60 個のビットマスクコンパイル済みケイパビリティ `ticks` を伴う任意の `admission` を宣言します。

::: rule ファクトリ原則（packages/chord/docs/design.md §6）
Facet の `setup` およびオブジェクトファクトリは、**厳密に同期的かつ宣言的でなければなりません**。ファクトリが登録できるのは `self.document`、`self.table`、`self.cache`、`self.get`、`self.registry`、`self.derive`、`self.open`、`self.onLive`、`self.job`、`self.events`、`self.contribute` のみです。すべての非同期 I/O は `self.open` または `self.job` に配置します。ファクトリに副作用が一切ないからこそ、ホットリロードは影響を受けるオブジェクトグラフを安全にドライランできます。
:::

### Attempt 状態機械、2 種類のパーキング、シールフェンス

```text
(get) ─▶ [admitting] ─▶ activating (parked on deps ─▶ open natives / follows / derives)
                               │
                               ▼
                             live ─▶ ending ─▶ ended
```

1. **Admission（`admitting`）**: `admission` を持つ `remote` コントラクトは、ファクトリの*前*に `admit(params, principal, self)` を実行し、リアクティブな `allow({ ...data, granted })` または `deny(reason, message?)` を返します。権限が引き締められると Admission は自動的に再実行されます。
2. **Attempt 依存パーキング vs. コールパーキング**:
   - **依存パーキング（`packages/chord/src/host/dependencies.ts` + `attempt.ts`）**: 宣言された依存先が `loading`、`failed { waiting }`、または `failed { denied }` の間、Attempt はパーク（待機）し、**自身の `readyTimeout` を一時停止します**（テーブルマイグレーション中も同様に一時停止）。これにより、上流の起動遅延が連鎖的なタイムアウトを引き起こすのを防ぎます。5 秒を超えて未束縛状態が続く依存には `unbound_long` が出力されます。
   - **コールパーキング（`packages/chord/src/host/parked.ts`）**: `ParkedCalls` は `loading` 状態の参照に対して届いたメソッド呼び出しを FIFO 順でキューに溜め、各呼び出しが投入された時点から延長不可の独自 `readyTimeout` 期限を保持します。
3. **クロスリンク循環検出とスナップショット保持参照**: 有効化チェーンは信頼された最大 32 ホップにわたって UUIDv7 の系譜を伝播し、循環を検知すると即座に `invalid/cycle` で失敗させます。参照（`src/host/reference.ts`）はオブジェクトが `denied`、`failed`、`ended` へ遷移した後も常に直前のスナップショットを保持し、描画フレーム途中での UI クラッシュを防ぎます。
4. **シールフェンス（`src/host/call-chain.ts`）**: 権限剥奪やリロードによって Attempt が封印（seal）されると、未コミットの呼び出しは即座に失敗（`unavailable`／`forbidden/revoked`）しますが、**すでに `CallNode.commit` を通過した呼び出しは保護されて**結果を返します。これにより、自己降格後の重複書き込みリトライを防ぎます。

## 2. 7 つの Delta 操作、SQLite ストア、`tx.check` によるアトミック判定

名前付きドキュメント（`self.document`、`design.md §9`）は `self.tx(...)` 内で変更され、**7 つの Delta 操作**（`packages/chord/src/delta/`）としてコンパクトな構造化オペレーションを発行します。

| 操作 | 意味 | Pi Roam における役割 |
| --- | --- | --- |
| `"s"` | キー／ネストパスの設定 | スカラーフィールド、ステータス更新 |
| `"d"` | キーの削除 | プロパティの削除 |
| `"a"` | **文字列の末尾追記** | 既存テキストを再送せずに **23 B での LLM トークンストリーミングを実現** |
| `"t"` | **文字列の切り詰め** | インプレースな文字列トリム／ストリーミングのロールバック |
| `"p"` | 配列の splice | `self.ordered` リストに対する増分の挿入・削除 |
| `"m"` | **配列のインプレース並び替え／置換** | 破壊的な splice ＆ 再構築を行わずに要素を並び替え |
| `"r"` | ルート置換 | 完全リセット、または統合（coalesce）済みスナップショット |

Chord は **Trusted Immutable Ownership**（`apply-immutable-trusted.ts`：構造共有を用い、ディープクローンも `Object.freeze` もしない）で Delta を適用します。非同期オブザーバ（`pi-durable` と共有される `Watch<T>`）は 1 バッチずつ処理を進めつつ、その間に届く変更を `PendingOps` に統合します。**未処理オペレーションが 10,000 件を超える**と単一の `[["r", newest]]` へ畳み込み、遅いコンシューマからメモリを保護します。

### SQLite テーブル（`design.md §10`）、キャッシュテーブル、`tx.check`

組み込みの `node:sqlite`（および Cloudflare Durable Objects アダプタ）をバックエンドとし、`defineTable` + `evolveTable` が**フォワードオンリーのスキーマ進化**（意図的にダウンマイグレーションを持たない設計）を強制します。`chord_tables` が `(version, state, fingerprint)` を固定し、先行（eager）`rows` マイグレーションは `readyTimeout` を一時停止したまま **1 チャンク 100 行**ずつ処理します。すべてのコミットは Outbox エントリを書き込み、ライブ増分バックアップ／同期（`uploadSession`/`pullSession`/`foldSession`）を支えます。

読み取り性能を犠牲にせず TOCTOU 競合を根絶するため、Chord は 4 つのストアプリミティブを組み合わせています（`src/store/cache.ts`、`cache-commit.ts`、`live-query.ts`、`skip.ts`）。

1. **宣言的メモリキャッシュ（`self.cache(table, opts)`）**: アクティブな部分集合（例：`where: { archivedAt: 0 }`）を射影、文字列インターニング、`byEq`/`byPrefix` インデックス、`ordered` ビューとともにメモリ上に常駐させます。
2. **2 フェーズの `tx.check((read) => ...)`**: コミットの第 1 フェーズで同期実行されます。`read` は**コミット済みキャッシュテーブルに加え、同一コミットグループ内の先行ステップによる未コミットオーバーレイ**を参照できます。ドメイン上の拒否例外を送出すると、**ホストオブジェクトを `broken` にすることなく**コミットをきれいに中止します。
3. **コミット内パブリケーション（`self.subscribeCommit`）**: 書き込み Promise が解決する*前*に、複数テーブルをまたぐ派生ビュー（Pi Roam の `World` など）を同期的に更新し、次のマイクロタスクでの read-your-writes 一貫性を保証します。
4. **`PROBES_PER_READ = 8` を備えたライブ SQL クエリ（`packages/chord/src/store/skip.ts:34`）**: `tx.update` が変更されたカラムを追跡するため、影響を受けないライブクエリはコストゼロでスキップされます。影響を受けるクエリも、フル再クエリへフォールバックする前に 1 コミットあたり最大 **8 回のキー付き SQL プローブ**しか実行しません。

## 3. Wire v5（`K = 2`）フロー制御、圧縮、ゼロパースリレー

Chord は `memoryLinkPair`、Node `ipcLink`（`serialization: "advanced"`）、および `webSocketLink` 上で `PROTOCOL_VERSION = 5` を実行します（`packages/chord/src/link/binary.ts`、`part.ts`、`remote/provider.ts`、`remote/relay.ts`）。

- **23 B のストリームトークン**: ソート済みコントラクトメンバーインデックスと Delta `"a"` の組み合わせにより、ストリーム配信される 1 トークンを `binaryCodec` で **23 B** に符号化します（`textCodec` では **34 B**、完全な JSON エンベロープフレーミングでは **~98 B**）。これにより、**2,000 トークンの応答サイズが ~196 KiB から ~45–46 KiB へ削減**されます。生のバイナリブロブ（`{"$bytes": i}`）は Base64 膨張なしに後続フレームセグメントとして運ばれます。
- **圧縮と解凍爆弾防御（`part.ts:61`、`provider.ts:657,740-741`）**: 送信元（origin）は `> 16 KiB` の JSON パートを同期的に生 deflate 圧縮し `DeflatedPart` に変換します。解凍爆弾（decompression bomb）を防ぐため、**信頼されない `child` リンク（`role === "child"`、ブラウザタブおよび TUI）は受信した圧縮済み `call` 引数を拒否**し（さらに圧縮済み `hold.params` は**すべての**リンクで拒否）、信頼された IPC リンクにはこの制限を設けません。信頼されないリンクでは、ワイヤ上で **`16 MiB`（`part`）／展開後 `64 MiB`（`decoded`）** の上限も強制されます。
- **ゼロパースリレー（`relay.ts`）**: ブラウザが Server 経由で Session Worker 上のオブジェクトを保持する際、Server は単調増加する整数 `origin` を割り当て、内部の `Part` ペイロードを JSON パースも解凍も行わずにそのまま転送します。
- **スリープ認識ハートビート（`channel.ts`）**: 15 秒 ping／30 秒切断の監視では、OS スリープや GC 停止による実時間（ウォールクロック）のジャンプを差し引きます（*「プロセスの停止は沈黙ではない（a pause of the process is no silence）」*）。
- **`(link, origin)` ごとの ACK 駆動ウィンドウ**:

| トラフィック種別 | ウィンドウ | 溢れ時の挙動 | 保証 |
| --- | --- | --- | --- |
| 状態／再束縛（`state`） | **`K = 2`** | ピアの ACK が返るまで送信元の `PendingOps` で統合 | TCP／プロキシバッファに古い滞留が一切残らない |
| メソッド呼び出し（`call`） | 非信頼: **`N = 10,000`**／信頼済み IPC: 無制限 | FIFO バックプレッシャーキュー | クライアントからの呼び出し殺到を防止 |
| ファイア・アンド・フォーゲット（`event`） | **`32`** | エンコード前に破棄（`chord.events.dropped`） | イベントが状態配信を停滞させない |

::: rule State-Before-Result 不変条件（状態先行送出）
初回の `bound` フレームおよびメソッドの `result`/`error` 応答は満杯の `K = 2` 状態ウィンドウをバイパスしますが、**`result`/`error` を送出する直前に、プロバイダはその `origin` で待機中の `state` をすべてフラッシュします**。これにより、クライアントが中途半端なコミットや楽観的 UI のちらつきを観測することはありません。
:::

## 4. 4 フェーズの `host.reload`、閉包ロールバック、旧作業のドレイン

`ObservedPlugins`（esbuild + V8 `CodeCache`、アイドル時は自動停止）が更新済みプラグインをビルドすると、ホストは **`packages/chord/src/host/host.ts:843-1185`** を中心に **`staging.ts`** および **`old-work.ts`** と連携して 4 つのフェーズを実行します。

1. **フェーズ 1 — ロード（Load）**: 更新された Facet を互いに独立して評価します（Worker は esbuild を一切起動せず、`createPluginRuntime` 経由で事前ビルド済みバンドルを実行します）。ビルド／評価の失敗は旧コード側へ影響せず隔離されます。
2. **フェーズ 2 — 同期ステージング（Synchronous Staging）**: 記録用の `self` を渡して `setup` を実行し、影響を受けるすべてのオブジェクトのファクトリをドライランします。**閉包ルール（Closure Rule）**: プラグイン A がステージングに失敗して旧バージョンへ戻った場合、同時更新されたプラグイン B の記録済み依存関係が旧 A と衝突すれば B も自動的にロールバックされ、無関係なプラグイン C はそのまま適用されます。
3. **フェーズ 3 — アトミックコミット（Atomic Commit）**: 提供中のコントラクトテーブル、レジストリ、Facet の寄与をアトミックに切り替え、待機中の未束縛 hold を起床させます。
4. **フェーズ 4 — オブジェクトごとの処遇とドレイン（Per-Object Fates & Drain）**:
   - 削除された型 → `ended`（保持側は `not_served` で待機）。
   - 失敗中／パーク中／有効化中のオブジェクト → `retried`。
   - 稼働中（live）オブジェクト → **`restarted`**: 旧 Attempt は **`old: true` 作業**（コミット時点で進行中の呼び出し＋ `CallNode` 経由で伝播した信頼済み下流呼び出し）をドレインし終え、かつ後継オブジェクトの記録済み依存先が準備完了するまで応答を続けます（上限 `reloadDrainTimeout = 5s`）。**`packages/chord/src/host/reload-cycle.ts`** は、旧作業が新オブジェクトを待ち、その新オブジェクト自身が当の旧 Attempt を待つ循環待機を常時監視しており、デッドロックを検知した瞬間に `unavailable/reload_cycle` で遮断します。

ブラウザ側では、React フック（`packages/chord/src/react/hooks.ts`）がバンドル適用後に意図的に 2 回余分なフラッシュコミットを実行し、React の alternate fiber ツリーが退役したプラグインのクロージャへの参照を確実に手放すようにしています。

<LiveLab id="R.1" />

> **次章：** [第 2 章：プロセス・トポロジ、ゼロ Cookie セキュリティ、Radius 共有 →](/ja/pi-roam/ch02/topology-security-radius)

> **出典**: `packages/chord/docs/design.md` §6/§9/§10, `packages/chord/src/host/host.ts`, `dependencies.ts`, `attempt.ts`, `parked.ts`, `staging.ts`, `old-work.ts`, `reload-cycle.ts`, `packages/chord/src/delta/`, `packages/chord/src/store/skip.ts`, `packages/chord/src/link/binary.ts`, `part.ts`, `packages/chord/src/remote/provider.ts`, `relay.ts`
