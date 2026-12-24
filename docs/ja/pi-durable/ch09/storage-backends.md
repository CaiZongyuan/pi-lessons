---
title: "Ch 09 · 5 つのストレージバックエンド・SQLite スキーマ v3・JSONL flushDir"
---

<div class="section-kicker">PI DURABLE · CH 09 · STORAGE BACKENDS</div>

# Ch 09: 5 つのストレージバックエンド・SQLite スキーマ v3・JSONL `flushDir`

## Watch It Break：停電による末尾切り詰めと孤立サロゲート破損

クラッシュ安全な永続化をゼロから組む開発者の前に、現実世界の厄介なストレージバグが 2 つ待ち受けています。

1. **停電によるディレクトリエントリ消失**：JSONL バックエンドが新しいサイドカーファイルを書き出し、そのファイルに対して `fsync(fd)` を呼んでコミットします。その直後に電源が落ちます。ext4/APFS では、`fsync(file)` がフラッシュするのはファイルのデータだけであり、**親ディレクトリの inode ではありません**。再起動すると、新規作成したファイルが跡形もなく消滅しているか、末尾の行が途中でちぎれて半端な JSON オブジェクトだけが残ります。
2. **JSON エンコード済みインデックス文字列と孤立サロゲート**：SQLite のインデックス対象カラム（`tasks.kind`・`submissions.request_id`・`documents.kind`・`documents.key_value`）を JSON 文字列リテラル（`'"pi.live"'`）のまま保存するとクエリが煩雑になります。ところが、`json_extract(col, '$')` でプレーンな UTF-8 テキストへ移行しようとすると、文字列内にエスケープされた孤立 UTF-16 サロゲート（`\ud800`–`\udfff`）や `\u0000` NUL が含まれていた場合、データが静かに破損してしまいます。

Pi Durable `v1.11.0` は、**5 つのプラガブルなバックエンド**すべてにわたってストレージを堅牢化しており、そのすべてが同一の適合性テストスイート（`packages/durable/src/testing/storage-conformance.ts`）で検証されています。

---

## 1. 5 つのストレージバックエンド（`v1.11.0`）

| バックエンド | サブパス / ソース | 最適な用途 | `v1.11.0` の主な強化点 |
| --- | --- | --- | --- |
| **`MemoryStorage`** | `@earendil-works/pi-durable/storage/memory` | ユニットテスト、一時サンドボックス、高速リプレイ検証 | レコードをディープフリーズ（`freezeJson`）し、呼び出し側による意図しない破壊的変更を検出 |
| **`SqliteStorage`** | `@earendil-works/pi-durable/storage/sqlite` | 本番 Node サーバおよび **Cloudflare Durable Objects**（`openDurableObjectSqliteStorage`） | **スキーマ v3**（後述）、`STRICT` テーブル、グループコミット対応、`node:sqlite` が 53 ビット超の整数で失敗しないよう `next_id` を `TEXT` として格納 |
| **`JsonlStorage`** | `@earendil-works/pi-durable/storage/jsonl` | 人間が目視可能なファイルログ、ローカル CLI およびオフライン監査 | サイドカー＋コミットマーカー、**`fsync` + `flushDir`**（`v1.8.0`）、**`{ readOnly: true }`** オフライン検査モード（`v1.5.1`） |
| **`IndexedDbStorage`** | `@earendil-works/pi-durable/storage/indexeddb` | ブラウザネイティブなオフラインエージェント（`v1.4.0+`） | サーバ不要で IndexedDB 上に完全な Durable Storage 契約を実装 |
| **`StoreStorage`** | `@earendil-works/pi-durable/storage/store` | **Pi Roam** および Chord v2 マルチオブジェクトアプリ（`v1.5.0+`） | `ChordStore.commitSeries()` + `Storage.publishing()` を通じて単一の `ChordStore` SQLite DB と Outbox を共有（[Ch 11](/ja/pi-durable/ch11/chord-and-pi-env) 参照） |

---

## 2. SQLite スキーマの進化（`v1 → v2 → v3`）と Cloudflare DO

`packages/durable/src/storage/sqlite/migrations.ts` は、厳密に原子的でバージョン管理されたマイグレーションを適用します。
- **スキーマ v1**：`durableMetadata`、`recordIds`、`conversations`、`entries`、`tasks`（5 状態）、`submissions`、`documents`、`documentRevisions` を作成します。すべてのテーブルは **`STRICT`** 宣言され、`CHECK (json_valid(record))` を備えています。
- **スキーマ v2**：6 番目のタスク状態 **`'sleeping'`**（`CHECK (status IN ('pending', 'running', 'waiting', 'sleeping', 'completing', 'terminal'))`）を追加するため、`tasks` テーブルを再構築します（SQLite では既存の `CHECK` 制約をインプレース変更できないため）。
- **スキーマ v3（プレーンテキスト化されたインデックス文字列）**：
  - `tasks.kind`、`submissions.request_id`、`documents.kind`、`documents.key_value` を `json_extract(col, '$')` によって JSON 文字列リテラルからプレーンテキストへ変換します。
  - **事前安全ガード**：いかなる `UPDATE` を実行するよりも前に、v3 は一時 `CHECK` テーブルへ挿入を行い、いずれかのカラムが `*\\ud[89a-f]*` または `*\\u0000*` に一致した場合には `"an indexed string holds a lone surrogate or NUL, which plain text cannot keep"` エラーでマイグレーションを明示的に拒否します。これにより、静かなデータ破損を構造的に不可能にしています。
- **Cloudflare Durable Objects**：`@earendil-works/chord/sqlite/cloudflare`（`openDurableObjectSqliteStorage`）上に構築されており、Cloudflare の同期型 DO SQLite エンジン内部でまったく同一の SQLite スキーマとマイグレーションを実行します。

---

## 3. JSONL サイドカー＋コミットマーカー、`fsync` / `flushDir` および `{ readOnly: true }`

SQLite を使わずに素のファイルシステム上で、`JsonlStorage` はどのように複数レコードの原子性を実現しているのでしょうか？
1. **コミットマーカー規律**：各原子コミットでは、含まれるすべてのレコードを追記したうえで、末尾に `seq` を保持する終端**コミットマーカー行**を書き込みます。
2. **サイドカーとディレクトリの永続化（`fsync` + `flushDir`）**：`v1.8.0` で `FileSystem.flushDir(path, context)` が**必須の**契約メソッドとなりました（`packages/durable/src/env/index.ts:316`）。JSONL ファイルやサイドカーファイルを作成または原子的にリネームする際、ファイル本体のバイト列（`fsync`）*と*親ディレクトリ（`flushDir`）の両方をフラッシュすることで、突然の停電でもディレクトリエントリが失われないようにします。
3. **クラッシュ切り詰め回復 vs. 破損検出**：
   - **不完全な末尾**（最後に有効なコミットマーカー以降に残ったレコード、または書き込み途中でちぎれた最終行）は、再オープン時に安全にロールバック／切り詰めされ、クラッシュ直前の厳密な原子性が復元されます。
   - すでにコミット済みのマーカー*よりも前*にあるビットロットや不正な JSON に対しては、コミット済み履歴を黙って切り捨てるのではなく **`JsonlCorruptionError`** をスローします。
4. **オフライン読み取り専用検査（`{ readOnly: true }`、`v1.5.1`）**：書き込みロックの取得もファイルの切り詰めも行わずに JSONL セッションを開きます。これにより、CLI ツールやダッシュボードから稼働中またはアーカイブ済みのログを安全に検査できます。

---

## 4. 対話ラボ：JSONL サイドカー、`fsync` / `flushDir`・クラッシュ切り詰めシミュレータ（`LAB D.9.5`）

コミットマーカー到達前のコミット途中で電源を落としたり、すでにコミット済みの前方行を破損させたり、`flushDir` を省略したりして、安全な末尾回復と `JsonlCorruptionError` の厳密な境界を観察してみてください。

<LiveLab id="D.9.5" />

---

## Try Breaking This（壊して確かめる）

1. **末尾切り詰め vs. ログ途中破損**：`LAB D.9.5` で、バッチ #4 の書き込み途中（コミットマーカー前）にクラッシュを注入し、続いてコミット済みバッチ #2 の内部 1 バイトを破損させてみてください。前者では Pi Durable が黙って回復するのに、後者では `JsonlCorruptionError` をスローするのはなぜでしょうか？
2. **スキーマ v3 の孤立サロゲートガードを検証する**：`migrations.ts:127` が `GLOB '*\\ud[89a-f]*'` をチェックする*前*に、エスケープ済みバックスラッシュを取り除いている（`replace(column, '\\\\', '')`）のはなぜでしょうか？（ヒント：リテラルな 2 文字表記を含む `\\ud800` と、JSON エスケープ `\ud800` の違いを考えてみてください！）
3. **バックエンドの選定**：ブラウザのオフライン動作、ローカル CLI での目視検査性、そしてマルチプロセスの Pi Roam 同期がそれぞれ必要だとします。上の 5 バックエンド表から、各要件に厳密に対応するバックエンドを 1 つずつ当てはめてみてください。

**次章**：[Ch 11 · Chord v2 統合と Rust 製 `@earendil-works/pi-env` デーモン →](/ja/pi-durable/ch11/chord-and-pi-env)

> **出典**: `packages/durable/src/storage/{memory,sqlite,jsonl,indexeddb,store}/`, `packages/durable/src/storage/sqlite/migrations.ts`, `packages/durable/src/env/index.ts`, `packages/durable/src/testing/storage-conformance.ts`.
