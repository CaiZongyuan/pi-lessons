---
title: "リファレンス: CLI・パス・44 組み込みプラグイン・SDK・性能予算"
---

<div class="section-kicker">PI ROAM / REFERENCE · v1.11.0</div>

# リファレンス: CLI・パス・44 組み込みプラグイン・SDK・性能予算

---

`@earendil-works/pi-roam@1.11.0`（コミット `a6f957f279`）の完全運用リファレンスです。ランタイムには **Node.js `>= 26.15.1`** が必要です。

## 1. `pi-roam` CLI コマンド一覧＆グローバルフラグ（`apps/roam/src/bin.ts`）

| コマンド | カテゴリ | 動作 |
| --- | --- | --- |
| `pi-roam [start]` | ライフサイクル | Supervisor 配下で Pi Roam を起動（`--pi default` はデフォルトで `8799` を待ち受け、名前付き Pi は空きポート `0` を割り当てて `<data>/port.json` に永続化） |
| `pi-roam server` | ライフサイクル | Supervisor なしで Server をフォアグラウンド実行（デバッグや外部サービスマネージャ向け） |
| `pi-roam status` | ライフサイクル | ローカルコマンドチャネル（Unix ソケット / Win 名前付きパイプ HMAC）経由で状態とポートを照会 |
| `pi-roam stop [--wait <s>]` | ライフサイクル | Server と稼働中の Worker をグレースフルに停止 |
| `pi-roam restart` | ライフサイクル | `startCheck` ゲートを実行し、通過時に `75`（`RESTART_EXIT`）で終了して Supervisor に即時再起動させる |
| `pi-roam apply` | ライフサイクル | 保留中のプラグイン／設定変更を `PluginChanges` 経由で Server → Workers → Clients へホットリロード |
| `pi-roam list [--json]` | ライフサイクル | このマシン上の設定済み／稼働中 Pi インスタンスを一覧表示 |
| `pi-roam paths [--json]` | ライフサイクル | 解決済みの Config / Data / State / Cache ディレクトリを表示 |
| `pi-roam login [--radius \| --link]` | 認証・運用 | Pi にサインイン（停止中なら起動）。`--radius`：Pi を Radius にサインイン、`--link`：このマシン上で開く**有効期限 10 分・1 回限りの新規 Owner リンク**を発行（デバイスリンクではない） |
| `pi-roam logout` | 認証・運用 | 稼働中の Pi を **Radius からサインアウト**（Radius モデル・ツール・マシン・リモートアクセスを停止）。**Pi にサインイン済みのローカルブラウザはサインイン状態を維持** |
| `pi-roam config [check] [--json]` | 認証・運用 | 統合済みの Device Policy + Pi Config を表示、または設定を検証 |
| `pi-roam restore [--from <dir> \| --radius] [--device <id>]` | 認証・運用 | Server およびセッションストアを復元（Secrets 復元には Crockford Base32 リカバリキーが必要） |
| `pi-roam migrate [--dry-run]` | 認証・運用 | 前方のみ（forward-only）のデータマイグレーションを実行（`--dry-run` でプレビュー） |
| `pi-roam plugin new <dir> --name ... --description ...` | プラグイン開発 | 3-facet プラグインの雛形を生成（`plugin.json`、`package.json`、各 facet のエントリポイント） |
| `pi-roam plugin check [<dir>] [--json]` | プラグイン開発 | マニフェスト、インポート境界、esbuild 出力を検証 |
| `pi-roam plugin off\|on <names...> [--only]` | プラグイン管理 | プラグインを無効化／有効化（`BASE_REQUIRED` およびポリシーロックの制約に従う） |
| `pi-roam plugin list [--json]` | プラグイン管理 | 検出されたプラグイン、ルート、有効状態、診断情報を一覧表示 |
| `pi-roam plugin install\|remove\|update\|retry\|check-updates\|sources` | ソース管理 | npm / Git / フォルダ形式の外部プラグインソースを管理 |

**グローバルフラグ**：`--pi <name>`（デフォルト `default`）、`--dir <path>`（4 つのディレクトリを 1 フォルダに集約）、`--port <n>`（`8799` は **`default` Pi 専用**。名前付き Pi のデフォルトは `0`、優先順位：`--port` > `pi.json` > `<data>/port.json` > デフォルト）、`--host <addr>`（`127.0.0.1`）、`--public-host <name>`、`--json`、`--version`、`--help`。

## 2. クロスプラットフォームのディレクトリ構成（`src/files.ts`、`packages/env/docs/paths.md`）

| カテゴリ | macOS | Linux (XDG) | Windows | パーミッション・Agent からの可視性 |
| --- | --- | --- | --- | --- |
| **Config** | `~/.config/pi/server/<name>`<br>共有プラグイン：`~/.config/pi/plugins/` | `$XDG_CONFIG_HOME/pi/server/<name>`<br>共有プラグイン：`~/.config/pi/plugins/` | `%USERPROFILE%\.config\pi\server\<name>`<br>共有プラグイン：`%USERPROFILE%\.config\pi\plugins\` | ユーザー所有。**`chmod` は一切行わない**（Nix / `home-manager` 安全）。ライブプラグイン編集のため **Agent から可視** |
| **Data** | `~/Library/Application Support/Pi/pis/<name>` | `$XDG_DATA_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\pis\<name>` | `0700` 非公開。`MachineHost.hidden` 対象（**Agent から不可視**） |
| **State** | `~/Library/Logs/Pi/pis/<name>` | `$XDG_STATE_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\logs\pis\<name>` | `0700` 非公開。`MachineHost.hidden` 対象 |
| **Cache** | `~/Library/Caches/Pi/pis/<name>` | `$XDG_CACHE_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\cache\pis\<name>` | `0700` 非公開。安全にパージ可能 |

::: rule 帯域外 Secrets キー（Out-of-Band Secrets Key）
ファイル Vault のマスターキーは `<data>` の外かつバックアップ対象外である **`<dirname(dataDir)>/.<basename(dataDir)>.secrets-key-<sha256(vault)>/key`**（先頭ドット 1 つ、`plugins/secrets/file-vault.ts:208`）、または macOS Keychain に保存されます。`<data>/server/search.sqlite` は派生データであり、バックアップから除外されます。
:::

## 3. SDK エクスポート（`@earendil-works/pi-roam/v1*`）＆ 44 組み込みプラグイン

| エクスポートパス | Facet | バンドル方式 | 用途 |
| --- | --- | --- | --- |
| `@earendil-works/pi-roam/v1` | 共有 | 外部シングルトン | 共通スキーマ、Things ID、`pi-schema` ビルダー |
| `@earendil-works/pi-roam/v1/server` | `server` | 外部シングルトン | Things 登録（`workspace`/`thing`/`interface`/`seed`/`keyed`/`kept`/`thingValue`）、World アドミッション |
| `@earendil-works/pi-roam/v1/worker` | `worker` | 外部シングルトン | `admitBySessionAccess`、Worker コンテキスト、Harness フック |
| `@earendil-works/pi-roam/v1/web` · `/v1/web/kit` | `web` | 外部シングルトン | `namedContext`、`componentOf`、Chrome フック、`PageSlot`、`HeldStore`、Elanor UI キット |
| `@earendil-works/pi-roam/v1/testing`<br>`/v1/testing/component` · `/v1/testing/register` | テストハーネス専用 | **コピー禁止。ランタイム facet への提供を拒否** | `testServer`、コンポーネントテスト用ユーティリティ、グローバルテストフック登録（`PLUGIN_API_FILES`、`install.ts:144-148`） |
| `@earendil-works/pi-roam/v1/<plugin>`<br>`/v1/<facet>/<plugin>` | 対応する facet | **追跡付きコピー（ホットリロード対応）** | 組み込みプラグインの公開コントラクトおよび UI トークン |

**全 44 組み込みプラグイン（`apps/roam/plugins/`）**:
- **基本必須（6）**: `sign-in`, `chrome`, `things`, `host-bridge`, `control`, `runner`
- **セッション＆エージェント（9）**: `sessions`, `harness`, `tools`, `model-tools`, `subagents`, `agent-to-agent`, `prompt`, `context`, `commands`
- **モデル・認証情報・接続（8）**: `providers`, `auth`, `secrets`, `mcp`, `environments`, `ssh`, `shell-env`, `ports`
- **コーディング＆リッチサーフェス（11）**: `coding`, `home`, `layout`, `transcript`, `files`, `git`, `vcs`, `terminals`, `markdown-documents`, `html-widgets`, `canvas`
- **検索・共有・仕上げ（10）**: `search`, `mentions`, `docs`, `radius`, `public-address`, `backup`, `preferences`, `translations`, `onboarding`, `debug`

## 4. エンジニアリングしきい値＆性能予算

| サブシステム | 定数 / 指標 | 値 | 目的 |
| --- | --- | --- | --- |
| Session Worker | `WORKER_V8_FLAGS`（`install.ts:85-92`） | **`<= 55 MiB USS`**（undici WASM 向け `--liftoff-only`、`--expose-gc`） | 個人向けハードウェア上で 1 セッション 1 プロセスを実用化 |
| Session Worker | `IDLE_MS`（`server.ts:316`） / `SERVER_SILENCE_MS` / `FORCED_EXIT_MS` | `5 min` / `5 min` / `3 s` | アイドル休眠、孤立時の自己停止、強制終了 |
| Code Mode | `CODEMODE_HEAP_BYTES`（`worker.ts:193-204`） | **`64 MiB`** QuickJS WASI スレッド | スクリプトのメモリ上限を制約。人間の承認待ち休眠中はスレッドを終了 |
| Wire v5 | ストリームトークン / 2,000 トークン応答 | **23 B**（`binaryCodec`）vs 34 B（`textCodec`）vs ~98 B（JSON フレーミング）、**~196 KiB → ~45–46 KiB** | モバイル回線上でのコンパクトな Delta `"a"` ストリーミング |
| Wire v5 | 圧縮＆非信頼リンク上限（`part.ts:61`、`provider.ts:657,740`） | `> 16 KiB` で raw deflate。非信頼 `child` リンクは圧縮 `call` 引数を拒否（`hold.params` は全面拒否）。**ワイヤ `16 MiB` / 展開後 `64 MiB`** | ブラウザ／TUI からの解凍爆弾を防止（信頼済み IPC は無制限） |
| Wire v5 | フロー制御ウィンドウ（`state` / 非信頼 `call` / `event`） | **`K = 2`** / **`N = 10,000`** / **`32`** | 古い状態の滞留ゼロ。`result`/`error` 送出前に `state` を必ずフラッシュ |
| Chord Delta / Store | `PendingOps` 畳み込み / `rows` チャンク / `PROBES_PER_READ`（`skip.ts:34`） | **`10,000` ops** / **`100` rows/chunk** / **`8` probes** | 低速オブザーバを保護し、長時間ロックとプローブ嵐を回避 |
| Chord Hot Reload | `reloadDrainTimeout` / `unbound_long`（`host.ts:843-1185`） | **`5 s`** / **`5 s`** | 上限付き `old: true` ドレイン＋`reload-cycle.ts` による即時の循環切断 |
| HTML Widgets | `pi.state` / `pi.send` / `pi.presence`（`frame.ts:142-156`） | `1 MiB` / `64 KiB` / `10 Hz` | 不透明オリジン（`origin === "null"`）メッセージングの容量・頻度制限 |
| Terminals | `MAX_AGENT_TERMINALS`（`tools-object.ts:47`） / リングバッファ / クローズコード | **Agent 起動上限 `8`** / **`4 MiB`** / `CLOSE_ACCESS = 4409`、`CLOSE_FORBIDDEN = 4403` | Agent による起動数を制限し、再起動を超えて生存し、権限降格と剥奪を区別 |
| Transcript / Page Host | `KEEP_ROWS` / `STEP_ROWS` / `TRIM_PAST` / `BLOCK_LINES` / `HeldStore` | `30` / `10` / `100` / **`64`**（`code-colors.ts:50`） / **`30 s`** | 長大スレッドの滑らかな描画とちらつきのないタブ切替 |

---

[Pi Roam トップへ戻る →](/ja/pi-roam/) · [中国語完全版 →](/zh-CN/pi-roam/)
