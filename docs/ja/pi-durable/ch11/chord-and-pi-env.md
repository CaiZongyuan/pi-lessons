---
title: "Ch 11 · Chord v2 統合と Rust 製 @earendil-works/pi-env デーモン"
---

<div class="section-kicker">PI DURABLE · CH 11 · CHORD v2 & PI-ENV DAEMON</div>

# Ch 11: Chord v2 統合と Rust 製 `@earendil-works/pi-env` デーモン

## Watch It Break: Durable エンジンを単一ローカルプロセスの外へ持ち出す

ここまでで、あなたの Durable エンジンは SQLite 上で任意の `SIGKILL` を耐え抜けるようになりました。では次に、これを本格的なマルチマシン個人用プラットフォーム（[Pi Roam](/ja/pi-roam/)）の屋台骨として使ってみましょう。

1. **状態の二重管理とトランザクション分断**：プラットフォーム側には Chord v2 上のライブ UI／ワークスペースオブジェクトがあり、*同時に* Pi Durable 側には会話データが存在します。これらが別々の SQLite データベースと別々の同期ログへ書き込むと、プラグインのリロードが実行中タスクと競合し、バックアップも整合性の取れない 2 つのスナップショットへと分断されてしまいます。
2. **脆いリモート実行**：その場しのぎの `ssh host "bash -c ..."` でツールを実行していると、Wi-Fi が一瞬途切れただけで即死し、再起動のたびにリモートの開発サーバや `vim` の PTY が吹き飛び、Windows では孤児孫プロセスがリークし、さらに企業 NAT の背後にあるプライベートな内部 HTTP／stdio MCP サーバへはインバウンドポートを開放しない限り到達できません！

Pi `v1.11.0` は、**3 つの明確な Chord v2 統合境界（シーム）**と **18,480 行の Rust 製 `@earendil-works/pi-env` デーモン**によって、これら 2 つの課題を鮮やかに解決します。

---

## 1. Chord v2 との 3 つの統合境界（シーム）

`v1.11.0` で `@earendil-works/chord` は 10 倍以上に成長し（**85,749 LOC**）、本格的なライブオブジェクト・差分ストア・4 段階ホットリロード対応ランタイムへと進化しました。内部実装を絡み合わせる代わりに、`pi-durable` は **3 つの明示的な統合境界**（および共有ユーティリティサブパス `@earendil-works/chord/{context,delta,output,sqlite,telemetry-sqlite}`）を通じて Chord v2 と接続します。

| 統合境界 | ソースファイル | 正確な仕組み |
| --- | --- | --- |
| **1. `StoreStorage`** | `packages/durable/src/storage/store/storage.ts` | `ChordStore` 内に排他的な `owner` 名前空間を確保し、Durable の全テーブル（`Conversations`・`Entries`・`EntryHeads`・`RecordIds`・`Submissions`・`Tasks`・ドキュメント）を格納します。Durable のグループコミットを **`ChordStore.commitSeries(...)`** に直接マッピングし（単一の統合 SQLite トランザクション + Outbox ログ！）、`Storage.publishing()` を Chord の `batch.within(...)` に接続することで、監視中の全 Chord オブジェクトを 1 つの原子的なパブリケーションバッチで更新します。 |
| **2. `registryReader()`** | `packages/durable/src/harness/registry-reader.ts` | Chord のリアクティブな `RegistryValue<RegistrySnapshot>` を、Durable の `RegistryReader`（`snapshot()` + 同期的な `subscribe()`）へ適合させます。Chord が 4 段階プラグインホットリロードを完了したまさにその瞬間、Durable Harness は同一ホストバッチ内で新しいツール・フック・プロンプトセクションを取り込みます。 |
| **3. `Observer<T>` ブリッジ** | `packages/durable/src/harness/` + `@earendil-works/chord/watch` | 同期的な `observeDoc` / `observeConversation` / `observeTaskGraph` / `observeCommits` が、**二重バッファリングゼロ**で Chord の `self.follow` / `whileFollowed` へ直接データを供給します。10,000 op の `PendingOps` コアレッサをそのまま共有し、配下の Session が閉じた場合は即座に `failed` 終了を送出します。 |

---

## 2. Rust 製 `@earendil-works/pi-env` デーモン（`18,480` Rust LOC + `3,591` TS LOC）

`@earendil-works/pi-env`（`packages/env/daemon/src/`、Rust ファイル 53 本）は、脆い SSH 越しのシェル配管を、3 種類の `ExecutionEnv` クライアントを支える単一の自己デプロイ型クロスプラットフォーム Rust バイナリへと置き換えます。
- **`RemoteExecutionEnv`**：SSH（SHA-256 自動デプロイ、厳格な `knownHostsFile`、`controlPath` を備えた `connectSsh`）または Radius リレートランスポート経由でリモートの `pi-env serve` と通信します。
- **`LocalExecutionEnv`**：ローカルの `NodeExecutionEnv` とローカルの `pi-env` を組み合わせ、Rust 並みの速度で `.gitignore` を認識する `listFiles()`（`ignore` クレート）とミリ秒級のファジー検索 `openFileSearch()`（`nucleo-matcher`）を提供します。
- **`DaemonCommandsExecutionEnv`**（`v1.11.0`）：ローカルファイルの操作は Node に通しつつ、すべての子コマンド実行をローカル `pi-env` 内で処理します——Windows Job Objects によって孤児孫プロセスのリークを防げるため、**Windows 環境では強く推奨**されます。

### バイナリフレーミング v1（`packages/env/docs/protocol.md`）
1. **同期ハンドシェイク**：デーモンが最初に `PI-ENV <token>\n` を出力することで、バイナリフレーミング開始前の任意の `.bashrc` や MOTD バナー出力ノイズをクライアント側で読み捨てられるようにします。
2. **13 バイト・ビッグエンディアンのフレームヘッダ**（最大フレーム長 16 MiB）：
   ```text
   | u32 length | u8 type (1=req, 2=res, 3=err, 4=evt, 5=cancel, 6=ping) | u32 id | u32 jsonLen | UTF-8 JSON | raw payload |
   ```
3. **優先度スケジューリングと生存監視ウォッチドッグ**：制御レスポンス・エラー・ping・`watch` イベントが大量の stdout より**優先（プリエンプト）**されます。64 KiB を超えるペイロードは出力の後ろへ譲り、ストリームごとに 4 MiB のバックプレッシャを適用します。さらに **5 秒ごとの ping / 30 秒間の無通信で自動終了（セルフキル）** する仕組みにより、ネットワーク断後のリモート側ゾンビデーモン残留を防止します。
4. **機能ネゴシエーション（`hello.features`）**：`listFiles`・`process`・`fsyncdir`・`search`・`pty`・`keptPty`・`forwards`・`http` に加え、`hello.exe` と `hello.dataHome` を動的に通知します。

### `serve` / `agent` / `http` の機能分割と中核機能

| サブコマンド / モード | 実行内容 | 重要な設計・実装詳細 |
| --- | --- | --- |
| **`pi-env serve --token <hex>`** | メインの多重化 RPC デーモン（FS・`fsyncdir`・`nucleo-matcher` 検索・`exec`・`openProcess`・PTY） | Linux では `pidfd` でプロセスグループ全体を確実に終了します。**Windows** では **`PI_BASH_COMMAND`** 環境変数トランスポート（8 KB の `argv` 上限を回避）、**Windows Job Objects**（孤児孫プロセスゼロ）、および組み込み **Microsoft ConPTY**（初回使用時に Tools 配下の `conpty-<hash>` へ `conpty.dll` + `OpenConsole.exe` を展開）を採用しています。`openProcess()` は `pi-mcp` の `PipeTransport` にそのまま接続でき、リモート stdio MCP を実現します！ |
| **`pi-env hold`** | 永続インタラクティブ PTY（`keep: true`）向けのデタッチされたキーパープロセス | 切断・サーバ再起動・ワーカー終了を生き延びる **4 MiB の循環出力リングバッファ**を保持します（`ptyAttach` / `ptyList` / `ptyClose`）。 |
| **`pi-env http --token <hex>`** | ローカル／リモート HTTP キャリア（`openHttp()` / `connectionFetch()`） | 1 MiB の `httpCredit` フロー制御、64 スロットの keep-alive プール、および OS ルート CA ストアを備え、手動 SSH トンネルなしでローカルのエージェントや MCP OAuth からリモートマシン上のプライベート内部 API を透過的に呼び出せます。 |
| **`pi-env agent`**（`install \| enroll \| status \| uninstall \| paths`） | アウトバウンド **Radius リバースリレー**（`pi-server.host.v5`） | **インバウンドポート開放ゼロ、SSH も不要！** `rustls` + `aws-lc-rs` 上でハイブリッド耐量子鍵交換 **`X25519MLKEM768`** を用いた永続アウトバウンド WebSocket を維持し、環境チャネルとパブリック／プライベート HTTP+WS ポートフォワードを多重化します。`systemd-user` / `launchd` / `schtasks` / `termux` によりネイティブ管理されます。 |

---

## 3. Linux におけるハードコードされた非 XDG パス（`packages/env/docs/paths.md`）

::: rule 重要な不変条件（pi-env が Linux で $XDG_* を意図的に無視する理由）
**Pi Roam** は Linux 上で `$XDG_CONFIG_HOME`・`$XDG_DATA_HOME`・`$XDG_STATE_HOME`・`$XDG_CACHE_HOME` を尊重しますが、**`pi-env` は Linux 上でいかなる `XDG_*` 環境変数も明示的に読み取りません**！
Linux におけるパスは、**常に** `$HOME` からの相対パスとしてハードコードされています。
- データ（登録情報、認証情報、インストール済みバイナリ）：**`~/.local/share/pi/env`**
- 状態（`agent.log`、`status.json`）：**`~/.local/state/pi/env`**
- デプロイ済み SSH バイナリ（`pi-env-<hash>`）：**`~/.local/share/pi/tools`**
- アップロード（`uploads/<session>`）：**`~/.local/share/pi/uploads/<session>`**

**なぜでしょうか？** `pi-env` のコマンドは、対話的ログインシェル、非対話的な `ssh host command` セッション、`cron`、`systemd-user` サービスマネージャなど多様な経路から起動され、これらは日常的に異なる `XDG_*` 変数を設定している（あるいはまったく設定していない！）ためです。`$HOME` 相対でハードコードすることにより、どの経路から起動しても**まったく同じマシン登録情報**を参照できることが保証されます（あるシェルで誤って二重登録し、別のシェルでアンインストールできなくなる事故を防げます）。*（Windows では `%LOCALAPPDATA%\Pi\{env,logs\env,tools,uploads}` が同一ユーザーの全プロセスで一貫しているため `LOCALAPPDATA` が尊重され、macOS では常に `~/Library/Application Support/Pi/{env,tools,uploads}` と `~/Library/Logs/Pi/env` が使用されます。）*
:::

---

## Try Breaking This

1. **なぜ `pi-env serve` には 30 秒の自動終了（セルフキル）があり、`pi-env hold` にはないのか？**：SSH セッション中にノート PC の Wi-Fi が 2 分間切断されたとき、一時的な `pi-env serve` プロセスと、実行中の `pnpm dev` サーバを保持しているデタッチされた `pi-env hold` PTY にはそれぞれ何が起きるでしょうか？
2. **Linux の非 XDG ルールを検証する**：Linux マシン上で `XDG_DATA_HOME=/tmp/alt pi-env enroll` を実行したとします。`pi-env` は登録ファイルをどこへ書き込み、`pi-env paths` を実行すると何が返ってくるでしょうか？
3. **3 部作の完結へ**：これで単一エージェントループ（[Book 01 · Pi Agent](/ja/pi-agent/)）、クラッシュ安全な永続状態 + リモート Rust 実行（Book 02 · Pi Durable）、そして Chord v2 統合まですべて揃いました。次は **[Book 03 · Pi Roam](/ja/pi-roam/)** へ進み、これらすべてがいかにして 44 プラグイン・55 MiB ワーカーの個人用エージェント OS へと組み上げられるかを見ていきましょう！

> **出典**: `packages/durable/src/storage/store/storage.ts`, `packages/durable/src/harness/registry-reader.ts`, `packages/env/docs/{protocol,http,agent,paths}.md`, `packages/env/src/index.ts`, `packages/env/daemon/src/`.
