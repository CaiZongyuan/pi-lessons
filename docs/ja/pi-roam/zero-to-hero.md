---
title: "Lesson 0: 単一プロセスから「一人一台の Pi」へ"
---

<div class="section-kicker">PI ROAM · LESSON 0 · ZERO TO HERO · v1.11.0</div>

# Lesson 0: 単一プロセスから「一人一台の Pi」へ

`Pi Agent` が単一プロセスのループを完成させ、`Pi Durable` + `pi-env` が `SIGKILL` とネットワーク断を克服しました。では、その Durable エンジンをそのまま 1 本の Node.js サーバに載せて「自分の全プロジェクト・全会話・自作プラグイン・スマホアクセス」を全部任せてみたらどうなるでしょうか？

このレッスンでは、**単一 Durable サーバが現場で崩壊する 4 つの瞬間**を再現し、Pi Roam `v1.11.0`（コミット `a6f957f279`）が Chord v2・55 MiB 分離 Worker・Things/World 権限エンジン・3 本のブラウザ隔離チャネルを組み合わせて「一人一台の Pi」を成立させる仕組みを、4 つの対話ラボ（`R.1`–`R.4`）とともに解き明かします。

> **最初に押さえる構造的事実**
> `@earendil-works/pi-roam@1.11.0` は **`pi-coding-agent` に依存しません**。`chord`・`pi-durable`・`pi-ai`・`pi-env`・`pi-codemode`・`pi-mcp`・`pi-schema` の上に、`server` / `worker` / `web` の 3 面（Facet）を持つ **44 個の組み込みプラグイン**として再構成されています。

---

## Step 1 · 単一 Durable サーバが壊れる 4 つの壁

1 プロセスの Node サーバに 30 セッションとブラウザ UI を同居させると、次の 4 障害が連鎖的に起きます。

1. **30 セッション同居のメモリ爆発と巻き添え OOM**：1 つの会話に入れた実験プラグインがメモリリークしただけで、他の 29 セッションのストリームと作業状態がまとめて吹き飛びます。
2. **`localhost` Cookie 漏洩と権限昇格**：ブラウザの Cookie はホスト単位で共有され**ポートを区別しない**ため、同じ PC で別ポートの開発サーバを開くとセッション Cookie が漏洩します。さらに全セッションが同じ権限空間にいると、1 つのエージェントがグローバルの API キーやプロジェクト文書を書き換えられます。
3. **プラグイン 1 行修正で全セッション再起動**：ツールや UI プラグインを 1 行直すたびにサーバ再起動が必要になり、進行中のモデル生成・書き込み RPC・ブラウザ入力欄の下書きがすべて消えます。
4. **1 本の WebSocket に全部詰め込む破綻**：端末の大量ログ出力・遅いスマホタブ・エージェントが生成した信頼できない HTML UI を同じオリジン／同じソケットに混ぜると、遅延・画面ティアリング・トークン窃取が一気に顕在化します。

ここから先、4 つの層で 1 つずつ壁を突き破っていきます。

---

## Step 2 · 壁 #1 を破る：Chord v2 四段階ホットリロード（`old: true` 排干と閉包ロールバック）

プラグインを書き換えて `Apply` を押したとき、「壊れたプラグインだけを弾き、動いている RPC を殺さず、健康なプラグインだけを切り替える」ための最小メンタルモデルが Chord v2 の **`host.reload()`**（`packages/chord/src/host/reload-cycle.ts`、`staging.ts`、`old-work.ts`）です。

```ts
// Chord v2 四段階ホットリロードの骨格（擬似コード）
async function reloadCycle(host: ChordHost, nextBundles: PluginBundle[]) {
  // Phase 1: Load — Server 側 ObservedPlugins (esbuild) がビルド済み束を評価
  const loaded = loadFacetsIsolatingErrors(nextBundles);

  // Phase 2: Synchronous Staging — 副作用ゼロの録画 self で工場を同期ドライラン
  // Closure Rule: A が失敗したら、同時更新で A に依存衝突する B も連動ロールバック（無関係な C は昇格）
  const staged = stageWithClosureRollback(host, loaded);

  // Phase 3: Atomic Commit — 契約テーブル・レジストリ・Facet 寄与を単一バッチで切替
  host.commitRegistryAndContractsAtomically(staged);

  // Phase 4: Per-Object Fates — live オブジェクトは restarted へ
  // 旧 Attempt は old: true 作業（進行中 RPC + CallNode 下流）を最大 5 秒排干してから封口
  await drainOldWorkThenActivateSuccessor(host, staged, { reloadDrainTimeoutMs: 5_000 });
}
```

さらに、ベースコード（`src/`）自体の再起動が必要な場合は **`apps/roam/src/start-check.ts`** が事前ゲートとして働き、Device Policy 妥当性・lockfile 一致・`dist/` 鮮度・`bin.ts --version`/`worker.ts`/`supervisor.ts` の試起動を全通過しない限り**旧サーバを止めずにオンライン維持**します。Supervisor（`supervisor.ts`）も `RESTART_EXIT = 75` なら即時再起動、異常終了なら `1s → 30s` 指数バックオフ（60 秒安定稼働 `SETTLED_MS` でリセット）と明確に分けています。

ブラウザ側も更新適用後に React フックが意図的に 2 回余分にコミットし、alternate fiber に残る旧プラグイン閉包の参照を解放してメモリリークを絶ちます。

下の対話ラボで、Phase 2 のステージング例外や 5 秒超の遅延呼び出しを注入し、閉包ロールバックと `old: true` 排干を観察してください。

<LiveLab id="R.1" />

---

## Step 3 · 壁 #2 を破る：Things / World エンジンと `Rule (c)` ＆ `here: true`

複数ユーザー・複数プロジェクト・複数エージェントが共存するとき、「会話内のエージェントは自分の作業文書を自由に編集できるが、上位プロジェクトの共有文書やグローバル設定は改ざんできない。ただしグローバルに登録された実行マシンは使える」というルールを、プラグインごとの `if` 文なしにどう表現するでしょうか？

Pi Roam はすべての資産を `Global → Project → Session` のワークスペースツリーに置かれる **Thing** としてモデル化し、5 段階のロール階梯を定義します（`apps/roam/src/things/role-at.ts`、`rules.ts`）。

```text
none  <  viewer  <  participant  <  editor  <  admin
```

ここで中核を成すのが **`Rule (c)`**（`apps/roam/src/things/rules.ts:138-149`）と **`here: true`** です。

| ルール | 発火条件と動作 | セキュリティ上の効果 |
| --- | --- | --- |
| **`Rule (c)` キャップ** | 下位ワークスペース（例：`Session`）から祖先ワークスペース（例：`Project` / `Global`）の Thing へ継承アクセスすると、有効ロールを自動で **`Participant` に封じ込める**（本人が祖先で `Admin` か明示的 Elevation がある場合を除く） | 自分のセッションでは `Editor` であるセッション Agent が、上位の共有ドキュメントやモデル設定を絶対に改ざんできない |
| **`here: true` Tick** | 呼び出し元が**現在いるワークスペース**での未キャップロールで評価される例外 Tick（例：`Global` の `Machine` に対する `Use` Tick） | 上位定義の実行マシンをセッション Agent がそのまま安全に利用できる |
| **一時昇格 Elevation** | Agent が `__ask_elevation` で人間へ承認依頼し、期間限定 `Admin` を取得。スコープが自セッションより上なら**自動で自セッションを `Private` 化** | 他ユーザーが昇格済みエージェントに便乗する抜け道を封鎖 |
| **World メモリエンジン** | `ThingsStore` の `tx.check` で権限判定と SQLite 書込を原子化し、`World` がゼロ SQL の `Gives` 索引を保持。不在・非表示・権限不足はすべて同一の `denied` を返す（**Zero Existence Oracle**）。削除途中の並列呼び出しは `RunningCalls` 排干後にクリーンアップを再実行 | 存在推測攻撃を完全遮断し、削除レースによるゾンビレコードを根絶 |

下のラボで、継承・`Private`・Quiet Place・`Rule (c)`・`here: true`・Device Policy ロックを切り替えて権限評価を実験してください。

<LiveLab id="R.2" />

---

## Step 4 · 壁 #3 を破る：`<= 55 MiB` 分離 Worker・ゼロ Cookie 認証・Code Mode 承認スリープ

30 セッションを隔離しても 1 プロセス 250 MiB 食っていては個人マシンで回りません。Pi Roam は「そもそも開いていないセッションは起動しない」と「起動した Worker を 55 MiB 以下に押し込む」の二段構えを取ります。

### 1. ゼロ起動サイドバーと `<= 55 MiB USS` Worker（`apps/roam/src/worker.ts`）

- サイドバーのセッション一覧や検索は Server 側のミラーを読むだけで完結し、**Worker を 1 つも起こしません**。
- 実際に開いたセッションだけが独立 Worker プロセスとしてフォークされ、`WORKER_V8_FLAGS`（`--liftoff-only`、`--optimize-for-size`、`--max-semi-space-size=4`、`--gc-memory-reducer-start-delay-ms=8000`、`--managed-zone-memory`、`--expose-gc`）、独立 `NODE_COMPILE_CACHE`（起動後すぐ環境変数から削除）、`esbuild` ゼロ依存（`createPluginRuntime`）、および **`IDLE_MS = 300_000`**（5 分無活動で自動スリープ）・`SERVER_SILENCE_MS = 300_000`・`FORCED_EXIT_MS = 3000` によって常駐メモリを **`<= 55 MiB USS`** に収めます。

### 2. ゼロ Cookie 認証・Secrets Vault・Fail-Closed Device Policy

- **ゼロ Cookie**：トークンは `localStorage`（タブごとに `sessionStorage` へ固定）に置き、`/chord` 接続時は WebSocket サブプロトコル **`["pi-roam", "pi.token.<token>"]`** で送信します（ログアウト時は `SignInLinks` がそのログイン由来接続のみ精准切断）。
- **Secrets Vault**：API キー類は **AES-256-GCM** で暗号化し、マスター鍵はデータディレクトリ外の `0700`/`0600` パス（macOS は Keychain）へ分離。**Session Worker と Agent は平文 Secrets に一切触れられません**。
- **Device Policy**：`/etc/pi/`・macOS 構成プロファイル・Windows レジストリの管理者ポリシーは解析失敗時に **Fail-Closed** で起動を拒否し、`lock: true` 項目は `tx.check` で SQLite コミット前に原子拒否されます。

### 3. Acting / Shaping と 64 MiB QuickJS Code Mode の承認スリープ

Worker 内の Durable Harness（`plugins/harness/`）は、対象 Thing への操作を常駐提供する **Acting（`thingTools`）** と、権限や設定変化に応じてツール群・プロンプト・`beforeTool` ゲートを動的に再計算する **Shaping（`thingHarness`）** を分離します。

さらに Code Mode（`src/codemode-worker.ts`）は **`CODEMODE_HEAP_BYTES = 64 MiB`** 上限の QuickJS WASI スレッドを遅延起動します。スクリプト途中で `beforeTool` が承認待ち（`RequestSettled`）に入って全ネストツールが `sleeping` になると、**QuickJS スレッドも Session Worker もそのまま終了してメモリを解放**し、数時間後に人間が承認した瞬間、完了済みステップを Durable ログから決定論的にリプレイして続きから完走します。

下のラボで、55 MiB Worker の起動・休眠、Acting/Shaping、Code Mode の承認スリープと決定的リプレイを体験してください。

<LiveLab id="R.4" />

---

## Step 5 · 壁 #4 を破る：Wire v5 `K=2` 穿窓・不透明 HTML Widgets・`pi-env` 永続 PTY

最後に、ブラウザタブと Pi Roam の間に張られる **3 本の独立したセキュリティ／流量境界** を整理します。

| チャネル | エンドポイント / 実装 | 核心の不変条件 |
| --- | --- | --- |
| **1. Chord Wire v5 制御・状態リンク** | `WS /chord`<br>（`packages/chord/src/remote/provider.ts`, `relay.ts`） | メンバ名インデックス符号化（1 トークン ~23 B vs JSON ~196 B）・ネイティブ `{"$bytes": i}`・Server によるゼロパース `origin` リレー。`(link, origin)` 毎に `state` ウィンドウ **`K = 2`**（溢れた更新は `PendingOps` で畳み込み）、`call` `N = 10,000`、`event` `32`。**穿窓不変条件**：初回 `bound` と RPC の `result`/`error` は `K = 2` を追い越せるが、**送出直前に待機中の `state` を必ず強制フラッシュ**するため、UI が古い状態へ一瞬戻るティアリングが起きない |
| **2. サンドボックス HTML Widgets** | `<iframe> /x/pi.html-widgets/frame`<br>（`apps/roam/plugins/html-widgets/`） | 厳格 CSP + `sandbox allow-scripts allow-modals`（意図的に `allow-same-origin` を省き **`origin === "null"` の不透明オリジン**を実現）。`localStorage` の `pi.token` へ絶対到達不可。2 段階 `postMessage` で Chord Delta エンジンを注入し、`pi.state`（1 MiB・Flight Ordering で楽観更新の二重適用を防止）、`pi.presence`（10 Hz）、`pi.send`（64 KiB）のみを公開 |
| **3. 永続 PTY 端末チャネル** | `WS /x/pi.terminals/attach/:session/:terminal`<br>（`apps/roam/plugins/terminals/`） | 実 PTY は対象マシン上の Rust **`pi-env hold`**（4 MiB リングバッファ）に常駐し、ブラウザ閉鎖・プラグイン熱再読込・Worker 墜落・Server 再起動を超えて生存。ブラウザは **`libghostty-vt` WASM** とバイト単位 `ACK_BATCH` で描画し、`Machines` 権限が `Use` → `Read` へ降格すると即座に `CLOSE_ACCESS` で切断して読み取り専用モードへ再接続。遠隔共有は Radius **`pi-server.host.v6`** のチャネル結合認証で保護 |

下のラボでは、Wire v5 の `K=2` 穿窓フラッシュ、不透明オリジン HTML Widget の `postMessage` フライト、そしてクラッシュを超えて生き残る `pi-env` PTY の 3 境界をまとめて操作できます。

<LiveLab id="R.3" />

---

## 3 冊を一周して見えてくるもの

振り返ってみてください。15 行の `stream()` から始まり、60 行の `Mini-Pi`、40 行の原子 `commit(tx)` + 副作用サンドイッチ、Rust 製 `pi-env` デーモン、そして Chord v2 + 55 MiB Worker + Things/World の Pi Roam へ——**どの 1 層にも「飾り」はありません**。すべての複雑性は、前の段階が本番でぶつかった明確な故障に対する最小の回答です。

- 本巻のロードマップへ戻る → [Pi Roam トップ](/ja/pi-roam/)
- 全 6 章の詳細リファレンス（簡体字中国語完全版）→ [`/zh-CN/pi-roam/`](/zh-CN/pi-roam/)
- ライブラリトップ（全 6 段階の `LAB Z.0` へ）→ [Pi 技術ライブラリ](/ja/)
- 日本語版のさらなる章訳に参加する → [翻訳・コントリビュートガイド](/ja/contributing)

> **Sources:** `packages/chord/src/host/reload-cycle.ts`, `packages/chord/src/host/staging.ts`, `packages/chord/src/remote/provider.ts`, `packages/chord/src/remote/relay.ts`, `apps/roam/src/supervisor.ts`, `apps/roam/src/start-check.ts`, `apps/roam/src/worker.ts`, `apps/roam/src/things/rules.ts`, `apps/roam/src/things/world.ts`, `apps/roam/plugins/harness/codemode.ts`, `apps/roam/plugins/html-widgets/frame.ts`, `apps/roam/plugins/terminals/attach.ts`
