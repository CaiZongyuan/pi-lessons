---
title: "トポロジ・55 MiB Worker・ゼロ Cookie 認証・Secrets・Radius"
---

<div class="section-kicker">PI ROAM / CH 02 · TOPOLOGY, SECURITY & RADIUS</div>

# トポロジ・55 MiB Worker・ゼロ Cookie 認証・Secrets・Radius

---

Pi Roam は個人用エージェントホストを **Supervisor**、**Server**、**セッションごとの 55 MiB Worker**、そして **Rust 製 `pi-env` デーモン**という 4 つの協調レイヤーに分割し、ゼロ Cookie のブラウザ認証、帯域外 AES-256-GCM Secrets、Fail-Closed な Device Policy、そして結合ゼロの Radius 共有によって一体化しています。

## 1. 4 層プロセストポロジと `startCheck`

```text
[ブラウザ / macOS & Windows ネイティブ Apps / Radius Shell]
   ├── WebSocket /chord (subprotocol: ["pi-roam", "pi.token.<token>"])  ──▶ Chord Link
   ├── WebSocket /x/pi.terminals/attach/:session/:terminal              ──▶ 専用 PTY WS
   ├── Sandboxed <iframe> /x/pi.html-widgets/frame (opaque origin)      ──▶ postMessage ブリッジ
   └── HTTP /_pi-roam/* (compat /_p4/*), /x/<plugin>/*
          │
          ▼
[Supervisor (supervisor.ts)] ──monitors──▶ [pi-roam Server (server.ts)]
   │  lock: <data>/supervisor.sock            │  lock: <data>/server.sock (Win: Named Pipe + HMAC)
   │  log:  <state>/logs/server.log           │  store: <data>/server/store.sqlite + search.sqlite
   │  fail: <state>/start.json                │  runs: Chord HTTP / ObservedPlugins / World
          │                                          │
          │                                          ▼  IPC Link + Session({ session }) admitRoute
          │                                 [Session Worker (worker.ts)] (アクティブセッションごとに 1 つ)
          │                                    ├── store: <data>/workers/<session>/store.sqlite
          │                                    ├── budget: <= 55 MiB USS (WORKER_V8_FLAGS)
          │                                    ├── runs: Durable Harness + SessionObjects
          │                                    └── thread: codemode-worker.ts (QuickJS WASI 64 MiB)
          │                                          │
          ▼                                          ▼
[pi-env Daemon (Rust)]  (ローカル / SSH / Radius: 永続 PTY とリモートファイル・コマンド)
```

### Supervisor バックオフと再起動前ゲート（`supervisor.ts`, `start-check.ts`）

`supervisor.ts` は Server が IPC `{ kind: "listening", port }` を送出したかどうかを追跡し、不正な起動設定と実行時クラッシュを明確に区別します。
- 終了コード `0`: 正常終了。Supervisor 自身も終了します。
- サービス開始後の終了コード `75`（`RESTART_EXIT`）: バックオフなしで**即時再起動**します。
- サービス開始後のクラッシュ: `1s → 2s → 4s → … → 30s` の指数バックオフ（`FIRST_DELAY_MS = 1000`、`LONGEST_DELAY_MS = 30_000`）を適用し、`60s`（`SETTLED_MS`）安定稼働するとリセットします。
- 一度もサービスを開始しないまま終了: 即座に終了して構造化された `<state>/start.json`（`config | policy | sources | plugins | port | other`）を書き出し、不正な設定による起動ループを防ぎます。
- 過去に正常稼働した後の起動失敗: 最大 `TRIES = 5` 回（1/2/4/8/16s）リトライし、次に起動成功したインスタンスへ `FAILED_STARTS` を報告します。

制御された再起動を行う前には、**`apps/roam/src/start-check.ts`** が次を検証します。(1) Device Policy がエラーなくパースできること、(2) `package-lock.json` が `node_modules/.package-lock.json` と一致すること、(3) いずれのワークスペースの `dist/` も `src/` より古くないこと、(4) `bin.ts --version`・`worker.ts`・`supervisor.ts` のドライランがすべて終了コード `0` で終わること、(5) チェック実行中にファイル変更が発生していないこと。いずれかのステップが失敗すると、**稼働中の Server は再起動を拒否**し、正確な修復コマンドを返します。

### すべての Session Worker を `<= 55 MiB USS` 以内に収める

個人用ノート PC 上でもセッション単位のプロセス隔離を実用的なコストに抑えているのが、**`apps/roam/src/install.ts:85-92`** に定義された **`WORKER_V8_FLAGS`** です。
- **`--liftoff-only`**: JavaScript ではなく、**WebAssembly（`undici` の HTTP パーサー）**に対する V8 の第 2 層最適化コンパイルをピンポイントで無効化し、Worker 1 つあたり数 MiB 分のコンパイル済み Wasm コードを削減します。
- `--optimize-for-size`、`--max-semi-space-size=4`、`--gc-memory-reducer-start-delay-ms=8000`、`--managed-zone-memory`
- `--expose-gc`: 4000×3000 の PNG 処理のようなスパイク直後に `pi-images` から即座に GC を起動できるようにします（実測で 43–44 MiB ではなく約 35 MiB まで低下）。

Worker は `<cache>/workers` コンパイルキャッシュをマウントした直後に自身の環境変数から `NODE_COMPILE_CACHE` を削除してエージェントのシェルコマンドによる汚染を防ぎ、`esbuild` のオーバーヘッドゼロで稼働し、`SERVER_SILENCE_MS = 300_000`、**`IDLE_MS = 300_000`**（**`apps/roam/src/server.ts:316`**）、`FORCED_EXIT_MS = 3000` の 3 つのタイマーで自己停止します。

### ローカルコマンドチャネル（`local-socket.ts`, `local-pipe.ts`）

CLI コマンドは HTTP を経由せず、専用のローカルチャネルで通信します。
- **POSIX（macOS / Linux）**: `0700` 権限のデータディレクトリ上に一時ソケットを作成して `server.sock` へ原子的に `rename` します（パス長が `MAX_SOCKET_PATH_BYTES`—macOS 103 B / Linux 108 B—を超える場合は `DARWIN_USER_TEMP_DIR` または `$XDG_RUNTIME_DIR` 内の短いシンボリックリンクへフォールバック）。
- **Windows**: 名前付きパイプ `\\.\pipe\pi-roam-<hash>` と `<data>` 内のランダムな `server.key` を組み合わせて使用します。CLI はランダムなナンスを送信し、**Server から有効な HMAC 証明を受け取るまで**一切コマンドを送信しない（検証できなければ `unproven`）ため、ローカルでのパイプ乗っ取り（pipe-squatting）攻撃を防ぎます。

## 2. ゼロ Cookie トークン認証・Secrets Vault・2 層ポリシー

ブラウザの Cookie はホスト単位でしか隔離されず**ポート単位では隔離されない**ため、同じマシン上の `localhost:3000` 開発サーバが `localhost:8799` に対する CSRF／漏洩ベクタになり得ます。そのため Pi Roam は Cookie を全面禁止しています。

1. **タブごとのトークン固定**: 不透明（opaque）トークンを `localStorage`（`pi.sign-in`）に保存し、各タブの `sessionStorage`（`pi-roam.page-sign-in`）へ固定（ピン留め）します。
2. **WebSocket サブプロトコル認証**: `/chord` は `["pi-roam", "pi.token.<token>"]` で認証し、Server は `"pi-roam"` のみを応答エコーします。再接続時は `Authorization: Bearer <token>` 付きで `GET /_pi-roam/signed-in` を検証し、`POST /_pi-roam/sign-out` は `SignInLinks` を通じてそのサインインに属する接続だけを閉じます。
3. **2 種類の 10 分限定・ハッシュのみ保存リンク vs. 共同編集者招待リンク**:
   - **単回使用・10 分有効・ハッシュのみ保存リンク 2 種**（ハッシュ化後にシークレットを破棄）:
     - **Owner リンク**: `/_pi-roam/sign-in/owner/`（このマシン上での 1 回限りのオーナーサインイン）。
     - **Device リンク**: `/_pi-roam/sign-in/link/`（`plugins/sign-in/device-link.ts:36`、`DEVICE_LINK_MS = 10 * 60_000`、同一人物の別デバイスを紐付け）。
   - **共同編集者招待リンク（Collaborator Invite link）**（`/_pi-roam/invite/#<id>.<secret>`、`src/things/invites.ts:48`）: デフォルト有効期限は **7 日間**（**1 分〜90 日**、**1 回〜無制限使用**で設定可能）。シークレットは URL フラグメント `#` に置かれるため HTTP ログやプロキシに一切届きません。また Owner/Device リンクと異なり、Share 権限保持者が後から招待リンクを再コピーできるよう、Server は**ハッシュとあわせてシークレット本体も保存**します。

### 帯域外 AES-256-GCM Secrets（`plugins/secrets/`）

プロバイダの API キーや OAuth トークンは Server の SQLite 内で **AES-256-GCM** 暗号化され、`ThingRecords`/`ThingCleanups` を通じて Thing のライフサイクルに紐付けられます。マスター鍵は **`<data>` の外かつバックアップ対象外**に置かれます。
- POSIX / ファイルボールト（`plugins/secrets/file-vault.ts:208`）: **`<dirname(dataDir)>/.<basename(dataDir)>.secrets-key-<sha256(vault)>/key`**（先頭ドット 1 つ、ディレクトリ `0700`、ファイル `0600`）。
- macOS: オプションで `security` CLI 経由のシステム Keychain に対応（オンデマンド読み出しで平文の常駐コピーなし）し、Crockford Base32 リカバリキーのエクスポートも備えます。
- **厳格な隔離**: Session Worker やエージェントツールは平文 Secrets を**一切読み取れません**。特権を持つ Server ケイパビリティが代理で認証情報を注入します。

### Device Policy（Fail-Closed）> Pi Config（`src/config/`）

| レイヤー | プラットフォーム別パス | 信頼境界と失敗時の挙動 |
| --- | --- | --- |
| **Device Policy** | Linux `/etc/pi/<file>` + `<stem>.d/*.json`<br>macOS `/Library/Application Support/Pi/...` および管理対象環境設定 `com.earendil.pi`<br>Windows `HKLM\SOFTWARE\Policies\Pi\Policy` | Root/管理者所有。**Fail-Closed**（パースエラーが 1 つでもあれば起動を拒否） |
| **Pi Config** | `<config>/pi.json`, `mcp.json`, `models.json`, `keybindings.json` | ユーザー所有。Nix / `home-manager` の読み取り専用配置に対応（`chmod` は一切実行しない） |

Device Policy は Kind/Interface ごとの `policy.restrict`（`make`/`allow`/`deny`）と、`Global` シードに対する `policy.value` + `lock: true` を提供します。これらはあらゆる非表示スイッチや Quiet Place を貫通し、`checkLocks` 経由で SQLite の `tx.check` 内で原子的に強制されます。

## 3. Radius によるクロスネットワーク共有（`pi-server.host.v6`）

オプションのプラグイン `plugins/radius/` は、ホストプロトコル **`pi-server.host.v6`**（旧 `p2` の v5 を置換）を使ってローカルの Pi を Radius へ接続します。設計は次の 2 つの不変条件に基づいています（`apps/roam/docs/radius-sharing.md`）。

1. **Pi が決定し、Radius はミラーする（Pi Decides, Radius Mirrors）**: 認可の唯一の信頼できる情報源（Source of Truth）はあくまで Pi 側であり、変更があるたびに `PUT /v1/servers/:id/access`（`{ users, admissions }`）でアクセステーブル全体をプッシュします。
2. **チャネル結合サインイン（Channel-Bound Sign-In）**: リレーされるすべての接続には、クラウド側で検証されたチャネル ID（`owner`、`user`、`admission`、`joining` / `joiningUser`）が付与されます。Pi は `pi.token` のプリンシパルがチャネル ID と厳密に一致することを検証するため、盗まれたトークンを別の Radius チャネル上でリプレイすることはできません。匿名招待の引き換え時は、単一の引き換えレスポンスに `x-radius-admit: <id>` を付与することで、Radius エッジと Pi が認証情報を原子的に発行します。

### ゼロ結合境界：3 つの Chord レジストリ + 1 つの Things ローカルオブジェクト

ベースランタイムと `plugins/sign-in` は Radius の存在を一切知りません（CI 上で `apps/roam/test/radius-boundary.test.ts` によって強制）。疎結合は次のちょうど 4 つの契約だけで実現されています。
- **3 つの Chord レジストリ**: `PublicAddresses`、`PiRelays`、`RelayedIdentities`
- **1 つの Things 層 `local` オブジェクト**: **`RolePersons`**（`apps/roam/src/things/contract.server.ts:1224`）— ワークスペース配下でロールを保持している人物を報告する World 裏付けのライブオブジェクトであり、`plugins/radius` はこれを使ってミラー用アクセスリストを計算します。

> **次章:** [第 3 章: Things 層と World エンジン →](/ja/pi-roam/ch03/things-and-world)

> **出典**: `apps/roam/src/install.ts`, `supervisor.ts`, `start-check.ts`, `server.ts`, `worker.ts`, `local-socket.ts`, `local-pipe.ts`, `src/config/`, `src/things/invites.ts`, `src/things/contract.server.ts`, `plugins/sign-in/device-link.ts`, `plugins/secrets/file-vault.ts`, `plugins/radius/`, `apps/roam/test/radius-boundary.test.ts`
