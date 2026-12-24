---
title: "Lesson 0: SIGKILL で壊れない Mini-Durable をゼロから組む"
---

<div class="section-kicker">PI DURABLE · LESSON 0 · ZERO TO HERO · v1.11.0</div>

# Lesson 0: `SIGKILL` で壊れない Mini-Durable をゼロから組む

`Pi Agent` の JSONL ログは「**完了した会話**」を美しく保存してくれます。しかし実運用で本当に怖いのは、プロセスが**処理のど真ん中で突然死（`SIGKILL` / 停電 / コンテナ退去）する瞬間**です。

このレッスンでは、`Mini-Pi` + JSONL が `deploy()` の 6/10 ステップ目でクラッシュする瞬間の破滅を直視し、40 行の原子コミット `commit(tx)` と「副作用サンドイッチ」をゼロから組み立てたうえで、Pi Durable `v1.11.0`（コミット `a6f957f279`）の `sleeping` / シグナル・グループ＆遅延コミット・ウィンドウ化 `ConversationTranscript`・Chord `StoreStorage`・Rust 製 `pi-env` デーモンまで一気に辿ります。

---

## Step 1 · `Mini-Pi` + JSONL に `SIGKILL` を撃ち込む

前のレッスンで作った `Mini-Pi` に「1 行ずつ JSONL へ追記する保存機能」だけ載せ、10 ステップの本番デプロイ `deploy()` を走らせたと想像してください。

```ts
// 素朴な JSONL 永続化：完了後にしか書けない
await appendJsonl(assistantToolCallDeploy); // 行 24: toolCall("deploy", { env: "prod" })
const output = await runDeploySteps1To10(); // ← ここで 6/10 ステップ目に SIGKILL！
await appendJsonl(toolResult(output));      // 永久に実行されない
```

### 6/10 ステップ目で `kill -9` した後に起きる 3 つの惨事

1. **途中経過の蒸発**：すでに出力されていた `deploy site: step 1/10 .. 6/10` の 6 行も、拡張がメモリに持っていた進行状態もすべて消滅します。
2. **「やったか、やってないか」が判定不能**：再起動して JSONL を開くと、末尾は `assistant(toolCall: deploy)` のまま。デプロイ開始前に死んだのか、本番サーバを書き換えた直後に死んだのか、ディスク上には一片の証拠もありません。
3. **最悪の二択**：自動で再実行すれば**二重デプロイ・二重課金**を引き起こし、黙ってスキップすれば半端に壊れた本番環境を放置することになります。

---

## Step 2 · 40 行の原子 `commit(tx)` + 副作用サンドイッチ（Mini-Durable）

Pi Durable の核心は、**「会話条目・業務ドキュメント・タスク状態」を 1 本の直列化キュー上の原子トランザクション `commit(tx)` に束ね、外部副作用は必ずトランザクションの外側で挟み撃ちにする**ことです（`packages/durable/docs/spec.md` 不変条件 #4）。

```ts
type TaskState =
  | { status: "pending"; checkpoint: { phase: "call" } }
  | { status: "running"; checkpoint: { phase: "execute"; args: unknown; replay: "safe" | "unsafe" } }
  | { status: "terminal"; outcome: "completed" | "failed" };

class MiniDurableStore {
  private seq = 0;
  private queue = Promise.resolve();
  state = { entries: [] as any[], docs: new Map<string, any>(), tasks: new Map<string, TaskState>() };

  // 単一変更キュー：すべての書き込みは直列・原子的・単調 seq 付き
  commit<T>(fn: (s: typeof this.state) => T): Promise<T> {
    const next = this.queue.then(() => {
      const snap = structuredClone(this.state);
      const res = fn(snap);          // ← ここでは絶対にネットワーク I/O しない（不変条件 #4）
      this.state = snap;             // 実際は SQLite 単一 TX / JSONL サイドカー + fsync
      this.seq += 1;
      return res;
    });
    this.queue = next.then(() => {}, () => {});
    return next;
  }
}

// 副作用サンドイッチ（意図コミット → 外部実行 → 結果コミット）
async function runToolSandwiched(store: MiniDurableStore, taskId: string, tool: any, args: unknown) {
  // 1. 意図チェックポイント（Intent）を原子コミット
  await store.commit((s) => {
    s.tasks.set(taskId, {
      status: "running",
      checkpoint: { phase: "execute", args, replay: tool.replay ?? "unsafe" },
    });
  });

  // 2. 外部副作用は必ずトランザクションの外で実行（他セッションの書き込みを塞がない）
  const out = await tool.execute(args);

  // 3. 結果エントリーとタスク終了を同一コミットで原子確定
  await store.commit((s) => {
    s.entries.push({ role: "toolResult", toolName: tool.name, content: out });
    s.tasks.set(taskId, { status: "terminal", outcome: "completed" });
  });
}
```

まずは 1 回のユーザー入力が回答に到達するまでの 17 コミット全体と、**任意のコミット番号に `SIGKILL` を落としたとき何が起きるか**を下のラボで操作してみてください。

<LiveLab id="D.1.4" />

### 4 つのクラッシュ点と「ディスク上では区別不能な窓」

プロセスが再起動してストレージを開くと、`status: "running"` のまま止まっていたタスクはすべてチェックポイントを抱えたまま `pending` に戻されます。ここで重要なのは、4 つのクラッシュ点のうち**真ん中の 2 つがディスク上で完全に同一に見える**という事実です。

| クラッシュ発生タイミング | 再起動時にディスクに残るチェックポイント | 新プロセスが見る事実と取るべき行動 |
| --- | --- | --- |
| 1. 意図コミット前 | `{ phase: "call" }` | 副作用は絶対に未発生 → `call` からやり直す |
| **2. 意図コミット後・外部実行前** | `{ phase: "execute", replay }` | **3 とディスク上は完全一致！** |
| **3. 外部実行後・結果コミット前** | `{ phase: "execute", replay }` | **「副作用はすでに起きたかもしれない」とみなすしかない** |
| 4. 結果コミット後 | `terminal` | 完了済み → 何もしない |

だからこそ Pi Durable（`spec.md` §5.2）は曖昧な推測を禁じ、回復手段を明確な 3 パターンだけに絞ります。

1. **冪等キーによる安全再試行**（意図段階で生成した `key` をチェックポイントに保存し、決済や転送 API へ同じキーで再送する）
2. **外部ハンドルへのポーリング**（外部ジョブ ID を保存しておき、再開後は再実行せず状態照会する）
3. **明示的な `interrupted` 記録**（上の 2 つが不可能な場合、結果として「中断され一部実行された可能性がある」をモデルへ返す）

下のラボで、クラッシュ位置を 2 と 3 の間で動かしながら、なぜディスクから両者を区別できないかを体感してください。

<LiveLab id="D.5.3" />

---

## Step 3 · 二重 `replay: "safe"` 契約と `deploy` vs `fetch_report`

ツール呼び出し（`pi.tool` タスク、`packages/durable/src/harness/tool.ts`）では、回復時の再実行ルールが驚くほど厳格に定義されています。

> **二重 `replay: "safe"` ルール**
> クラッシュ後に `phase: "execute"` で再開したツールは、**「チェックポイントに保存された `replay`」と「現在のツール定義の `replay`」の両方が `"safe"` である場合に限り**再実行されます。それ以外は一切再実行せず、すでにコミット済みの出力をすべて保持したまま `isError: true`（`diagnostics.code: "interrupted"`）のツール結果を合成してモデルへ渡します。

さらに `v1.5.0` では、クラッシュループを繰り返すタスクを無限リトライしないよう **`restartLimit`（デフォルト 5）** を超えたタスクを即座に可視失敗（`task_interrupted` / `runFailure`）へ落とす設計へ統一され、旧 `Harness.retryTask()` は撤去されました。

たとえば同じ瞬間に `SIGKILL` を受けた 2 つのツールは、再起動後にまったく違う運命を辿ります。

- **`deploy`（デフォルト `replay: "unsafe"`）**：再実行しない。ステップ 1〜6 の出力ログをそっくり添えた `[error] Tool deploy was interrupted and may have partially run` をモデルへ返し、人間やモデルが状態確認してから次の手を打てるようにする。
- **`fetch_report`（`replay: "safe"`）**：古い途中出力を破棄し、新プロセスで 1〜10 ステップをクリーンに最初からやり直して成功結果を確定する。

下のラボで、`replay` の組み合わせを変えてクラッシュ後の復元挙動を検証してみてください。

<LiveLab id="D.6.5" />

---

## Step 4 · Pi Durable `v1.11.0` を支える 5 つの本番進化

40 行の `Mini-Durable` をそのまま本番規模へ載せると、「数時間の人手承認待ち」「高レイテンシ書き込みでのスループット劣化」「遅いブラウザのイベント詰まり」「プラグイン熱再読込」「遠隔マシン実行」という 5 つの壁が現れます。Pi `v1.11.0`（`packages/durable` 35.4K 行 + `packages/env` 18.5K 行 Rust）は次の 5 機構でこれらを一掃しました。

### 1. 第 6 タスク状態 `sleeping`・型付きシグナル・`ToolPark`

`packages/durable/src/types.ts` は `pending` / `running` / `waiting` / `completing` / `terminal` に続く **第 6 の状態 `sleeping`**（`{ status: "sleeping", checkpoint, until?, signals? }` と `wake: "time" | "expired" | "signal" | "tasks"`）を導入しました。

- **型付きシグナル `defineSignal`**：`harness.signal()` / `tx.signal()` でスキーマ移行付きの強い型シグナルを配送し（`delivered | duplicate | invalid | closed | not_found`）、`SubmissionSettled` シグナルにより親子エージェントがポーリング不要で即座に起床します。
- **`JoinPolicy: "any"` と `ToolPark` / `beforeTool` スリープゲート**：`ToolRegistration.execute()` も `beforeTool` フックも `{ kind: "sleep", signals }` を返してタスクを永続スリープできます。`v1.11.0` では Codemode スクリプト内の保留ネストツールがすべてスリープすると**スクリプト全体がプロセスごと休眠**し、承認後に決定的リプレイで再開します。

### 2. 遅延コミット（Deferred Commits）＆ グループコミット（Group Commit）

| 最適化（`v1.5.0`–`v1.11.0`） | 仕組み | 実測効果とトレードオフ |
| --- | --- | --- |
| **遅延コミット**（旧不変条件 #3 を改訂） | ストリーミングのトークン差分や実行中出力に `CommitPersistence: { kind: "deferred", withinMs? }`（デフォルト `settings.progress.persistWithinMs = 1000`）を宣言。メモリ上の観測者には即座に見え、永続化は次の正式コミットまたは 1 秒ごとにバッチ集約 | SQLite トランザクション回数を **5.7×–27× 削減**、ディスク書込を **2.9×–9× 削減**（クラッシュ時に失うのは最大約 1 秒分の未確定ストリーム表示のみで、会話条目・意図・最終結果は完全原子） |
| **グループコミット**（`docs/group-commit.md`） | `Storage.commit(batches, receive, context)` が競合しない複数バッチを重ねて 1 回の永続化に束ね、`{ kind: "stored" } \| { kind: "refused" }` で応答 | 書込遅延 4 ms 環境で 128 並行セッションが ~5 runs/s → **~440 runs/s**、2,048 セッションが 100 → **805 runs/s** |
| **ストレージ基盤強化** | SQLite スキーマ v3 プレーンテキスト索引列、`FileSystem.flushDir`（電源断でのディレクトリエントリ消失防止）、`JsonlStorage { readOnly: true }`、`IndexedDbStorage`、`@earendil-works/pi-images`（12 MP JPEG を **`0.2 s` / `18 MiB`** で縮小） | 55 MiB Worker 予算や Cloudflare Durable Objects でも軽快動作 |

### 3. `watchEvents()` 廃止とウィンドウ化 `ConversationTranscript`

`v1.5.0` は二重バッファと順序ズレの温床だった `watchEvents()` / `documentState()` / `viewState()` / `taskGraph()` を撤去し、次の状態ベース観測へ一本化しました。

- **スライディングウィンドウ `ConversationWindow`**（`min = 50`, `max = 2 * min`）とクライアント側アセンブラ **`ConversationTranscript`**（`packages/durable/src/harness/transcript.ts`）による `merge(view)` / `loadEarlier()` / `fillGap()`。
- **アドレス追従型 `DocumentWatch<T>`**（ドキュメント退役時も購読を切らず再生成をシームレス通知）と、ゼロバッファ同期アダプタ `Observer<T>`、さらに遅い消費者が 10,000 op 溜まった瞬間にルート置換へ畳み込む **`PendingOps` コアレッシング**。

### 4. Chord v2 統合：`StoreStorage` と `registryReader`

- **`StoreStorage`（`packages/durable/src/storage/store/storage.ts`）**：Durable の全テーブルを Chord v2 の `ChordStore` 上に配置し、`ChordStore.commitSeries(...)` でグループコミットを単一トランザクション＋単一 Outbox ログへ圧縮。さらに `batch.within(...)` でホスト配信バッチを統一します。
- **`registryReader`（`packages/durable/src/harness/registry-reader.ts`）**：Chord のリアクティブ登録表を Durable の `RegistryReader` に直結し、プロセスを止めずにツールやフックのホットリロードを反映します。

### 5. Rust 製 `pi-env` リモート実行デーモン（18,480 行 Rust + 3,591 行 TS）

`packages/env/` は Durable の `ExecutionEnv` を OS やネットワークの向こう側へ伸ばす実行手足です。

- **13 バイトビッグエンディアン二進フレーミング v1**（最大 16 MiB/フレーム）：制御応答と `watch` が大容量出力を追い越す優先度スケジューリング、5 秒 Ping / 30 秒沈黙自爆ウォッチドッグ。
- **3 つの実行アダプタ**：SSH / 任意トランスポート経由の `RemoteExecutionEnv`、Rust `nucleo-matcher` 高速検索を組み合わせる `LocalExecutionEnv`、Windows で **Job Objects + 組込 ConPTY** により孤児孫プロセスを根絶する **`DaemonCommandsExecutionEnv`**（`v1.11.0`）。
- **常駐ユーティリティ**：再起動や回線断を超えて 4 MiB リングバッファ付き PTY を維持する **`pi-env hold`**、遠隔内網 HTTP / OAuth を 1 MiB フロー制御で中継する **`pi-env http`（`connectionFetch()`）**、インバウンドポート開放ゼロ＋ハイブリッド耐量子鍵交換 **`X25519MLKEM768`** で常時外向き接続する **`pi-env agent`**（Radius リレー）。

---

## ここで突き当たる次の壁：1 台の Durable サーバで 30 セッション＋プラグイン編集を回したら？

1 セッションを `SIGKILL` から守り、遠隔マシンでも動くようになりました。しかし「自分専用の常駐エージェントプラットフォーム」として 30 個のセッションを同時に開き、ブラウザから触り、動いている最中にプラグインを書き換えた瞬間、単一プロセスサーバは再び限界を迎えます。

その答えが第 3 巻 **Pi Roam** です。

- 第 1 章へ進む → [Ch 01: 原子コミットゲートと 17 コミットターン](/ja/pi-durable/ch01/atomic-commit-gate)
- 第 3 巻へ進む → [Pi Roam · Lesson 0: 単一プロセスから「一人一台の Pi」へ](/ja/pi-roam/zero-to-hero)
- 本巻のロードマップへ戻る → [Pi Durable トップ](/ja/pi-durable/)

> **Sources:** `packages/durable/docs/spec.md`, `packages/durable/docs/group-commit.md`, `packages/durable/src/types.ts`, `packages/durable/src/harness/tool.ts`, `packages/durable/src/harness/transcript.ts`, `packages/durable/src/harness/registry-reader.ts`, `packages/durable/src/storage/store/storage.ts`, `packages/env/docs/protocol.md`, `packages/env/daemon/src/`
