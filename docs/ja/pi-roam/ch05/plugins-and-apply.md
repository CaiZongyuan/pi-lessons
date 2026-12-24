---
title: "プラグインアーキテクチャ・RootSet 乗っ取り防止・Apply ループ"
---

<div class="section-kicker">PI ROAM / CH 05 · PLUGINS & APPLY LOOP</div>

# プラグインアーキテクチャ・`RootSet` 乗っ取り防止・Apply ループ

---

Pi Roam はベースカーネル（`apps/roam/src/`）をブートストラップ、Chord ホスト連携、Things/World、プラグイン管理だけに厳密に最小化しつつ、すべてのプロダクト機能を **44 個のホットリロード可能な組み込みプラグイン**（`apps/roam/plugins/`）として、ユーザー自作プラグインやサードパーティプラグインと並べて提供しています。

## 1. 3 つの Facet・コピー境界契約・6 個の `BASE_REQUIRED` プラグイン

`p2` とは異なり、Pi Roam の `KINDS`（**`apps/roam/src/app.ts:36-61`**）は厳密に **3 つの Facet**（**`server`**・**`worker`**・**`web`**）だけを定義しています。SDK のパッケージング分割により、Server を再起動せずにプラグイン契約をまたいだホットリロードが可能になっています。

| インポートエントリポイント | バンドル戦略 | 設計上の理由 |
| --- | --- | --- |
| `@earendil-works/pi-roam/v1`<br>`/v1/server` · `/v1/worker` · `/v1/web` · `/v1/web/kit`<br>`react` / `react-dom` / `@earendil-works/elanor-*` / `@base-ui/react` / `marked`（`web` のみ） | **プロセスシングルトン（External）** | 単一の React コンテキストツリー、Chord ホスト API、およびベース型の同一性を共有する。ベースコードの変更には Server の再起動が必要 |
| `@earendil-works/pi-roam/v1/<plugin>`<br>`/v1/<facet>/<plugin>` | **インポート側へ追跡コピーをバンドル（`PLUGIN_API_FILES`、`src/install.ts:144-148`）** | **ホットリロードの要**：組み込みプラグインの公開契約を編集すると、esbuild がすべてのインポート元を再ビルドしてホットリロードする（**Server の再起動は不要**） |
| `@earendil-works/pi-roam/v1/testing*` | **コピーせず、ランタイム Facet からは拒否** | テストユーティリティ（`testing`、`testing/component`、`testing/register`）はプロセス全体のフックを登録するため、テストランナー専用に制限 |
| サードパーティ npm 依存関係 | 最も近い `package.json` からバンドル | 依存バージョンを分離する（`chord.external` のネイティブモジュールを除く） |

コピーされた契約はバンドル間で JS モジュールの同一性を共有しないため、ブラウザプラグインは **`namedContext`**（文字列キーによる React Context）、**`Components`** トークン、および **Chord 契約名 + バージョン** を通じて同一性を共有します。

### 6 個の `BASE_REQUIRED` プラグインと起動前の `readSelectionStore`

ユーザーはほぼすべての組み込みプラグインを無効化できますが、**6 個のベース必須プラグイン**（`apps/roam/src/required-plugins.ts:27-34`）、それらの推移的な `requires` 閉包、および Device Policy によるロック対象だけは例外です。
- `pi.sign-in`（`server`）、`pi.chrome`（`web`）、`pi.things`（`web`）、`pi.host-bridge`（`server`・`web`）、`pi.control`（`server`）、`pi.runner`（`server`・`worker`）。

起動時の鶏と卵の循環（有効プラグイン表とソース表 `pi.plugin-state.store` は `server/store.sqlite` 内に存在する一方、Chord はホストを起動する*前*にプラグイン一覧を必要とする）を断ち切るため、**`readSelectionStore`**（`apps/roam/src/selection-store.ts`）はホスト起動前に `server/store.sqlite` へ直接生 SQL を発行して `chord_tables` 内のスキーマ `fingerprint` を検証し、初期の `RootSet` を構築したうえで所有権を Chord へ引き渡します。

## 2. `RootSet`：探索順序と乗っ取り防止ルール（上書きラダーではない！）

**`apps/roam/src/root-set.ts`** における極めて重要なセキュリティ特性として、Pi Roam の 5 つのプラグインルートは**探索順序を定義するだけであり、グローバルな「後のルートが勝つ」上書きラダーではありません**。

1. **同梱組み込みプラグイン**：`@earendil-works/pi-roam` とともに配布される 44 個のプラグイン（`origin: "earendil"`）。
2. **Device Policy 管理者リポジトリ**：管理者ポリシーによって強制される組織プラグインディレクトリ（`required: true`）。
3. **管理対象プラグインソース（`<data>/plugin-sources`）**：`pi-roam plugin install` でインストールされるサードパーティの npm / Git / フォルダソース。まず `<data>/plugin-copies/`（`.pi-roam-copy` マーカー付き）へステージングして検証した後に、`<data>/plugin-sources/` へシンボリックリンクされる。
4. **テスト用ルート**：`testServer({ plugins })` 専用。
5. **オーナープラグインスタック（`stack: "owner"`）**：Pi 個別の `<config>/plugins/` と共有の `~/.config/pi/plugins/`。

これらのルート横断の探索は、4 つの厳格な乗っ取り防止不変条件によって統制されています。
- **シャドーイングはオーナースタック内でのみ発生**：`stack: "owner"` 内部に限り、同一プラグイン名について Pi 個別の `<config>/plugins/` が共有の `~/.config/pi/plugins/` をシャドーイングします。
- **予約名前空間の拒否**：同梱以外のプラグインが `pi.*` または `earendil.*` の名前を名乗った場合は即座に拒否されます。サードパーティやオーナーフォルダがコアプラグインになりすますことは絶対にできません。
- **ルート間重複の拒否（双方とも拒否）**：異なる 2 つのルートが同じプラグイン名を定義した場合、管理者プラグインや同梱プラグインを暗黙に上書きするのではなく、**重複した双方を拒否します**。
- **Device Policy とシンボリックリンク保護**：`policy.ownFolder.on = false` を設定するとオーナープラグインフォルダが完全に無効化されます（`ownRootsOf` が `[]` を返す）。さらに `RootSet.resolve`/`judging` はスキャンごとに realpath を解決し、オーナールートが別ルートクラスへシンボリックリンクしている場合は `UntrustedFolder` を、探索途中でルートが移動した場合は `RootMoved` を送出します。

## 3. `PluginChanges`・`BaseRecords`・`RemountAtApplies`

実行中のコードを変更するすべての操作（有効／無効の切り替え、ソースのインストール／更新、`pi.json` の編集、`apply`）は、単一の排他キューである **`PluginChanges`**（`apps/roam/src/plugin-changes.ts`）を通じて直列化されます。このキューは **`OwedState`**（未適用の変更）を管理し、対象を絞った **`applyOnly`** ロールアウトにも対応します。また **`acceptInstalls`**（`src/accepted-installs.ts`）は lockfile の差分比較によって新たな `npm install` の実行を検知し、`chord.external` のネイティブ `.node` パッケージを自動的に再起動必須としてマークします。

一方、**`BaseRecords`**（`apps/roam/src/base-code.ts`）は Server・Worker・Web にわたって読み込まれたすべてのベースソースファイルを追跡します。

| 編集範囲 | アクション | ランタイム保護 |
| --- | --- | --- |
| 任意のプラグインの `server` / `worker` / `web` コード、または `/v1/<plugin>` 契約 | **`pi-roam apply`** | Chord の 4 フェーズ・ホットリロード（`Server → Workers → Browser`）、ページ再読み込みゼロ |
| `apps/roam/src/` 配下のベースファイル | **`pi-roam restart`** | `apply` が **`restartNeeded`** を立て、新しいクライアントが古いベースと通信しないよう **Web バンドルの公開を保留**。`startCheck` が再起動の事前ゲートを務める |
| ネイティブ `chord.external` パッケージのインストール／アップグレード | **`pi-roam restart`** | `acceptInstalls` が再起動必須フラグを立て、同一プロセス内への重複ネイティブバイナリの読み込みを拒否 |

新しい Web バンドルがブラウザに適用されると、**`RemountAtApplies`**（`apps/roam/src/api/v1/web/remount.ts`、`src/web/page.tsx`）が **`location.reload()` なしに** React ルートをクリーンに再マウントし、現在の URL／履歴、`HeldStore` 内のウォームな Chord 参照、スクロール位置、およびバージョン付き `PageSlot` ブラウザストレージ（`evict: "last"` LRU）に永続化された未送信下書きをそのまま維持します。

> **次へ:** [第 6 章: Page ホスト・Apps・ネイティブシェル・不透明 Widgets・永続端末 →](/ja/pi-roam/ch06/apps-widgets-terminals)

> **出典**: `apps/roam/src/app.ts`, `install.ts`, `required-plugins.ts`, `selection-store.ts`, `root-set.ts`, `plugin-changes.ts`, `accepted-installs.ts`, `base-code.ts`, `src/api/v1/web/remount.ts`
