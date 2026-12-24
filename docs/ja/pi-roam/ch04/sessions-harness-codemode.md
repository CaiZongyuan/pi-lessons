---
title: "セッション、Harness、Code Mode、サブエージェントと検索"
---

<div class="section-kicker">PI ROAM / CH 04 · SESSIONS, HARNESS & CODE MODE</div>

# セッション、Harness、Code Mode、サブエージェントと検索

---

Pi Roam はアクティブなセッションごとに 1 つの独立した 55 MiB Worker を実行しつつ、休眠中の何百ものセッションをサイドバーから即座に閲覧・検索できる状態を維持します。本章では、Server 側の Desired/Observed メタデータとルートゲートから出発し、Worker 内の Acting/Shaping Durable Harness、64 MiB QuickJS Code Mode の Durable な待機（パーキング）、同一 Worker 内のサブエージェント、セッション横断の Agent-to-Agent ネットワーク、そして派生 FTS 検索までを順にたどります。

## 1. Desired/Observed 分離、`admitRoute`、下書き差し戻し（Return-to-Draft）

セッションワークスペース（`pi.sessions.session`、`leaf: true`、`agent: true`）を作成すると、その固定 Thing である **`AgentKind`**（`pi.sessions.agent`）が原子的に作成され、作成者が `Admin`、そのセッションのエージェントが `Editor` に設定されます。決定的に重要なのは、**`AgentKind` が Worker ではなく Server 側に置かれる**点です。

| プレーン | 書き込み元 | 主なフィールド | Worker を起こすか？ |
| --- | --- | --- | --- |
| **Desired** | 人間、設定 UI、認可済みエージェント | `model`、`location`、`main` 会話 ID、`settings`、`subagents` | **いいえ**（Server SQLite キャッシュ） |
| **Observed** | 内部 `OwnAgent { session }` 経由のセッション Worker | `conversations` 要約、`busy`、`active`、`wakeAt` | **いいえ**（サイドバーと検索は Server を参照） |

すべての `OwnAgent` レポートには単調増加する **`(ctx.incarnation, seq)`** フェンスが付与されるため、終了が遅れた旧 Worker が再起動後の新 Worker の観測結果を上書きすることは決してありません。

### Server ルートゲート（`apps/roam/src/server.ts:1273-1284` の `admitRoute`）

`Session({ session })` へ hold をリレーする前に、Server は `admitRoute` を強制します。
- **Server プリンシパル**：常に許可。
- **他のすべてのセッション Worker**：**常に拒否**（`"a worker reaches no other session's worker"`）——セッション間の横移動をゼロにします。
- **人間の呼び出し元**：`SessionAccess { session, callerKey }` と `WorkerRefusals[session]` をリアクティブに監視します。アクセス権を剥奪すると、リレーが即座に切断されます。

Worker 内部では、`AgentConversation`（`plugins/sessions/agent-conversation.ts`）が `admitBySessionAccess` 経由でセッションアクセス権を 4 つの Chord Tick に対応付けます。すなわち `read`（`view`、`entries`、`image`）、`send`（`submit`、`withdraw`）、`stop`（`abort`、`cancelCompaction`）、`configure`（`compact`）です。内部の `SessionControl` 契約により、Server 側プラグイン（HTML Widget の `pi.send`、`agent-to-agent`、タイマー）は安全にメッセージを注入できます。

ユーザーが **Stop** を押すと（`plugins/sessions/stop.ts`）、Worker は `StopsDoc` をインクリメントして Durable 実行を中断し、取り下げられた**人間**の入力を `ReturnsDoc` に書き戻します。これにより、そのユーザーが開いているすべてのタブに入力が編集可能な下書きとして再表示される一方、**`onAbort: "keep"`** を持つプラグイン・ウィジェット・サブエージェントからのキュー済みメッセージはそのまま保持されます。

## 2. Acting（`thingTools`）対 Shaping（`thingHarness`）と 12 の `AgentTools`

各 Worker の内部では、**`plugins/harness/`** が `@earendil-works/pi-durable@1.11.0` を実行しています。ワークスペースの Thing や Grant は実行時に動的に変化するため、エージェントの能力は次の 2 つのプリミティブに分離されています（`apps/roam/docs/harness.md`）。

| 軸 | Acting（`thingTools`） | Shaping（`thingHarness`） |
| --- | --- | --- |
| **適用対象** | 操作可能なエンティティ Kind（ドキュメント、HTML ウィジェット、ワークスペース、コメント） | 環境を形作る Kind / Interface（ツールスイート、マシン、プロバイダ、プロンプト、フック） |
| **マウント方式** | **常時インストール**。具体的な Thing を先読みで開かない | ワークスペースの Thing や Grant が変わるたびに**リアクティブに再計算** |
| **認可と準備完了** | ツール呼び出しごとに `getThingWith(Kind, id, tick, ctx)` を呼ぶ | リアクティブな `againWhen` と `ready()` 待機（上限 `READY_MS = 10s`） |
| **承認ゲート** | 基底の Thing が持つ `tx.check` に依存 | Durable な `beforeTool` フックを登録し、人間の承認待ちのためタスクを **`RequestSettled`** 上で休眠待機 |

**12 個すべての組み込みツールスイート**は、`override: true` の Global シードとして `AgentTools` インターフェースを実装しています（ツール単位でオン／オフ切替可能、または `manage` 経由でエージェント管理可能）：`pi.tools.coding`、`pi.model-tools.tools`、`pi.subagents.tools`、**`pi.agent-to-agent.messages`**、`pi.harness.codemode`、`pi.context.tools`、`pi.harness.places`、`pi.docs.tools`、`pi.terminals.tools`、`pi.vcs.tools`、`pi.control.tools`、`pi.ports.forwards`。

## 3. Code Mode：64 MiB QuickJS スレッドと Durable な承認パーキング

Code Mode（`plugins/harness/codemode.ts`、`src/codemode-worker.ts`、および **`apps/roam/src/worker.ts:193-204`** の **`codemodeWorker`**）は、`@earendil-works/pi-codemode@1.11.0` の内部で複数ステップのエージェントスクリプトを実行します。

1. **`tools` グローバルと一対一（全単射）な命名**：Code Mode スクリプト内では、直接的なコーディングツールが `tools` 上に配置される（`tools.read`、`tools.write`、`tools.edit`、`tools.bash`）ほか、フラット名（`tools.pi__markdown_documents__document__edit(...)`）と名前空間ドット呼び出し（`tools.pi.markdown_documents.document.edit(...)`）の両方が利用できます。遅延名前空間は毎回のプロンプトを肥大化させることなく `api(...)` 経由でオンデマンドに読み込まれます。
2. **遅延起動する 64 MiB QuickJS WASI スレッド**：最初のスクリプト実行時にのみ Node の `worker_threads` ワーカーを **`CODEMODE_HEAP_BYTES = 64 MiB`** 上限で起動し、コンパイルキャッシュによるブートストラップ（コールドスタート ~40 ms → ~20 ms）を行います。
3. **ゼロ RAM の人間承認スリープ＋決定論的リプレイ**：スクリプトは `sandbox.start()` の決定論的な仮想クロック／PRNG の下で実行され、入れ子のツール呼び出しはすべて Durable な `pi.tool` サブタスクとして走ります。スクリプトが `beforeTool` 承認ゲートに到達すると、保留中の呼び出しは Durable な `sleeping` 状態に入ります——**64 MiB の QuickJS スレッドは即座に終了し、セッション Worker 全体もアイドルスリープできます**。数時間後に人間が承認すると **`RequestSettled`** が発火して Worker が起床し、スクリプトを決定論的にリプレイします。すでに完了している `tools.read` 呼び出しは再実行されず Durable ジャーナルから再生され、承認された行からきれいに処理が再開されます。

<LiveLab id="R.4" />

## 4. 同一 Worker サブエージェントとセッション間 Agent-to-Agent

- **サブエージェント（`plugins/subagents`）**：補助会話は**まったく同じ 55 MiB セッション Worker の内部**で実行され（メタデータは `pi.sessions.agent` に保存）、Code Mode の `pi__subagents__tools` 配下に公開されます。`spawn`/`update`/`stop` を持つのはメインエージェントのみ（`scope: "main"` により再帰的な起動を防止）で、`context: "fork"` は**ターン開始時のチェックポイント**で会話履歴を分岐させ（`"fresh"` なら白紙から開始）、サブエージェントごとに `model`、`location`、`tools` 許可リストを指定できます。
- **Agent-to-Agent（`plugins/agent-to-agent`）**：`override: true` の **`pi.agent-to-agent.messages`** によって制御され、アクティブな各 Thing が独立したエージェントネットワークを定義します（プロジェクトで上書きすると囲い込まれたネットワークを作り、非表示にするとネットワーク通信を無効化できます）。各セッションの受信箱は `open` または `replies` です（セッションが `Private` になると自動で `replies` へ厳格化）。送信された各メッセージは宛先に **1 回限りの `reply`** 権限（1 度だけ `send` で返送可能——`answer` や `stop` は不可）を付与し、Server 側の `SessionControl` を経由してルーティングされるため、Worker 同士が直接接続することはありません。

## 5. 仮想化 Transcript とゼロ起動の派生検索

- **Transcript（`plugins/transcript/`）**：Durable ウィンドウビュー（`ConversationWindow` + `ConversationTranscript`）に加え、ネイティブ CSS の `content-visibility: auto` と `contain-intrinsic-block-size: auto 0px`（`KEEP_ROWS = 30`、`STEP_ROWS = 10`、`TRIM_PAST = 100`）を使用します。Safari `< 27` 向けの reverse-flex スクロールアンカリング、4 段階の `DetailLevel`、Elanor の `Ticker`/`TextReveal` スムージング、そして **64 行ウィンドウ単位のシンタックスハイライト（`apps/roam/src/api/v1/web/code-colors.ts:50` の `BLOCK_LINES = 64`）** を備えた遅延読み込み Shiki/KaTeX/Pele エンジンを組み合わせます。
- **派生検索（`plugins/search/`）**：起動中の Worker がコミット済みメッセージを **`<data>/server/search.sqlite`** へバッチ送信します（再構築可能なため、`pi.backup` からは意図的に除外）。`SessionSearch` は Server 上で直接 FTS を実行し、インメモリの `SessionAccess` でフィルタリングするため、**Worker を 0 台も起こさず**、存在漏洩も一切発生しません。

> **次へ：** [第 5 章：プラグインアーキテクチャ、RootSet 乗っ取り防止と Apply ループ →](/ja/pi-roam/ch05/plugins-and-apply)

> **出典**: `apps/roam/src/server.ts`, `worker.ts`, `codemode-worker.ts`, `src/api/v1/web/code-colors.ts`, `apps/roam/docs/harness.md`, `plugins/sessions/`, `plugins/harness/`, `plugins/subagents/README.md`, `plugins/agent-to-agent/README.md`, `plugins/transcript/`, `plugins/search/`
