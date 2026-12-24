---
title: "Ch 05 · 6 状態タスク・sleeping / シグナル・副作用サンドイッチと並行性"
---

<div class="section-kicker">PI DURABLE · CH 05 · TASKS & CONCURRENCY</div>

# Ch 05: 6 状態タスク・`sleeping` / シグナル・副作用サンドイッチと並行性

## Watch It Break：長時間稼働エージェントに潜む 3 つの破綻

現実のマルチステップなコーディングワークフローを考えてみましょう。*「テストを実行し、人間に本番デプロイの承認を求め、サブエージェントのセキュリティスキャン完了を待つ」*。永続的なタスク状態と構造化並行性がなければ、次の 3 つが即座に破綻します。

1. **RAM 上でのスリープ**：4 時間かかる人間の承認待ちを素朴な `await new Promise(...)` で待つと、Node ワーカーを張り付かせたり Cloudflare Durable Object のハイバネーションを阻害したりするうえ、ホストが再起動した瞬間に消滅します。
2. **副作用の二重発火**：`deploy()` の実行中に `SIGKILL` を受けると、クラッシュ前にリモートのデプロイ API が実行されたのかどうかを判定する手段がありません。
3. **孤児化した子ツリーとシステムプロンプトの消失**：親実行をキャンセルしてもサブエージェントの子タスクが裏でトークンを燃やし続けたり、人間の「停止（Stop）」ボタンを超えて残るべきキュー内のシステム／プラグインメッセージまで一掃してしまったりします。

Pi Durable `v1.11.0` は、**6 状態タスクマシン**、型付きの永続**シグナル**、**副作用サンドイッチ（Side-Effect Sandwich）**、**3 ポリシーの構造化並行性**、そして明示的な**中断カスケード＋`onAbort: "keep"`** によって、これら 3 つすべてを解決します。

---

## 1. 6 状態タスクマシンとステップ検査の優先順位

`v1.4.0`–`v1.11.0` にかけて、`TaskState`（`packages/durable/src/types.ts` + SQLite スキーマ v2）は 5 状態から **6 状態**へと拡張されました。

```text
pending ──▶ running ──▶ waiting    (`JoinPolicy` 下で子 `TaskIds` を待機中)
               │    └──▶ sleeping  (NEW: `until?` または型付き `signals?` で永続起床)
               │    └──▶ completing (最終クリーンアップ／中断フェーズを実行中)
               └──────▶ terminal   (succeeded | failed | aborted | faulted | orphaned)
```

| 状態 | 意味とリカバリ挙動 |
| --- | --- |
| **`pending`** | スケジューラの次ティックで実行可能（正常な `harness.close()` が実行中タスクを `restarts` を加算*せずに*戻す先でもあります）。 |
| **`running`** | コミットラインの外側でフェーズを能動的に実行中。`SIGKILL` 後の再起動時に `running` のまま発見されると、リカバリ処理が **`restarts`** を加算します！ |
| **`waiting`** | **`JoinPolicy: "failFast" \| "allSettled" \| "any"`** の下で子タスクの完了を永続待機中（`"any"` はタスク競走用に `v1.6.0` で追加）。 |
| **`sleeping`** | **新設（`v1.4.0`/`v1.6.0`）**：`{ checkpoint, until?, signals? }` を保持して永続待機し、`wake?: WakeReason`（`"time" \| "expired" \| "signal" \| "tasks"`）を伴って再開します。旧 `TaskRuntime.sleep()` を置き換え、リトライバックオフ・ポーリング・承認待ちをすべて 0 RAM へクリーンにハイバネートできます！`Harness.wake()`・`onWake`・`setTimer` と対で動作します。 |
| **`completing`** | 最終化／中断ハンドラ（`onAbort`）を実行している間、終了判定を保持する状態。 |
| **`terminal`** | 不変の終了状態。親の合流（join）を発火させ、待機中のタスクをすべて起床させます。 |

### `restartLimit = 5`（`retryTask()` なし）

`v1.4.0` では、クラッシュループを起こすタスクを `Harness.retryTask()` の裏へ退避（park）させる実験が一時的に行われました。しかし **`v1.5.0` で退避と `retryTask()` は完全に撤去**されました。タスクが連続して **`settings.restartLimit`（デフォルト `5`）** 回のクラッシュ中断に達すると、そのまま可視の失敗（`task_interrupted` / `runFailure` / `compactionFailure` / ツールエラー結果）へ直接遷移します。張り付いたゾンビタスクも、隠れた無限リトライループもゼロになります。

### 対話ラボ：6 状態タスクマシン＆ステップ検査優先度デバッガ（`LAB D.5.2`）

スケジューラの 6 ルールによるステップ検査の優先順位（中断検査、マイグレーション検査、`restartLimit`、`sleeping` 起床、`waiting` 合流、フェーズ実行）をステップ実行し、どのルールが最初に勝つかを確かめてください。

<LiveLab id="D.5.2" />

---

## 2. 型付きシグナル（`defineSignal`）・`sleepUntil`・`SubmissionSettled`

データベースをループでポーリングする代わりに、タスクはタイマーまたは型付きシグナルが届くまで永続スリープします。

- **`sleepUntil(timestamp)` / `sleep({ until?, signals? })`**：`{ status: "sleeping", checkpoint, until, signals }` をコミットし、即座に制御をホストへ返します。
- **`defineSignal<T>(name, { version, migrate? })`**：バージョン管理された型付きシグナルチャネルを定義します。
  - 外部呼び出し元や他タスクは `harness.signal()` / `tx.signal()` でシグナルを配送し、明示的な結果 **`"delivered" | "duplicate" | "invalid" | "closed" | "not_found"`** を受け取ります。
  - 起床したタスク側では `readSignal(token, key, ctx)` が **`{ kind: "value", value } | { kind: "expired" }`** を返します（明示的なシグナル配送と期限切れを明確に区別できます！）。
- **組み込み `SubmissionSettled` シグナル**：`SubmissionDraft.notify` と組み合わせることで、親エージェントはサブエージェント会話を起動した直後に `SubmissionSettled` 待ちの `sleeping` へ入ります。子の実行が確定すると、Harness が原子的にシグナルを配送して親を起床させます——ポーリングは完全にゼロです！

---

## 3. 副作用サンドイッチと区別不能なクラッシュウィンドウ

あらゆる外部副作用（`deploy()`、HTTP POST、シェルコマンド）は厳格にストレージトランザクションの**外側**で実行され、2 回の永続コミットで挟み込まれます。

1. **トップブレッド（意図コミット / Intent Commit）**：外界に触れる*前*に、検証済み引数と `replay` ポリシー（デフォルトは `"unsafe"`）を原子的に記録します。
2. **フィリング（外部 I/O）**：コミットラインの外側で副作用を実行し、必要に応じて遅延進捗（deferred progress）をストリーミングします。
3. **ボトムブレッド（結果コミット / Result Commit）**：実行結果を原子的に記録し、フェーズを次へ進めます。

::: takeaway 核心不変条件（Key Invariant）
**区別不能なクラッシュウィンドウ（The Indistinguishable Crash Window）**：トップブレッドとボトムブレッドの*あいだ*に `SIGKILL` が到達した場合、外部 API がそもそも開始されなかったのか、途中で失敗したのか、あるいは強制終了の 1 ms 前に成功していたのかにかかわらず、ディスク上のバイト列は **100% 同一**に見えます。この窓を解消できるのは（外部側の）**冪等キー**か、（読み取り専用ツールに対する）明示的な **`replay: "safe"`** だけです。だからこそ Pi Durable は厳格に `"unsafe"` を既定とし、決して推測しません！
:::

### 対話ラボ：副作用サンドイッチ＆クラッシュウィンドウ（`LAB D.5.3`）

サンドイッチ内の各ミリ秒地点に `SIGKILL` を落とし、`replay: "unsafe"`（途中進捗を救出したうえでフェイルクローズ）と `replay: "safe"`（自動再実行）の挙動を比較してください。

<LiveLab id="D.5.3" />

---

## 4. 構造化並行性・中断カスケード・`onAbort: "keep"`

すべての子タスクと所有下のサブ会話は、親の**所有ツリー**（ownership tree）に属します。
- **`JoinPolicy`**：
  - `"failFast"` — 子が 1 つでも失敗／中断した瞬間、兄弟タスクすべてへ中断をカスケードし、全員が確定した時点で親を起床させます。
  - `"allSettled"` — 個別の成否にかかわらず、すべての子が `terminal` に達するまで待機します。
  - `"any"`（`v1.6.0`）— 最初の子が成功した瞬間に解決し、残りの競走中タスクをキャンセルします。
- **二段階中断カスケード**：`abort()` を呼ぶとサブツリー全体へ `abortRequested = true` が設定されます。実行中タスクは `AbortSignal` を受け取ってクリーンアップ（`tool.cancel()` / `completing`）を実行し、クリーンアップがコミットされた後に初めて `terminal` になります（タスク定義が消失していた場合は `orphaned` になります）。
- **`onAbort: "keep"`**：`onAbort: "keep"` が付いたキュー済み投入（例：システムや拡張機能の制御メッセージ）は、人間が Stop を押しても保護されて残る一方、通常のユーザー入力キュー項目はクリーンに取り下げられます！

### 対話ラボ：構造化並行性＆二段階中断ツリー（`LAB D.5.7`）

`failFast`・`allSettled`・`any` を切り替え、子ブランチを失敗させたりルート中断を発火させたりして、二段階の `completing` 遷移と `orphaned` の扱いを観察してください。

<LiveLab id="D.5.7" />

---

## Try Breaking This（壊して確かめる）

1. **`completing` 中の強制終了**：タスクの中断ハンドラを `SIGKILL` で 5 回連続強制終了すると何が起きるでしょうか？`ReportInfo`（`packages/durable/src/types.ts:154`）を確認してください。`reason: "restart_limit"` を伴う `faulted` へ遷移します。
2. **`JoinPolicy: "any"` を試す**：`LAB D.5.7` で 3 つのサブタスクを `"any"` で競走させ、サブタスク #2 が最初に成功するようにしてください。サブタスク #1 と #3 はどうなるでしょうか？
3. **シグナルを二重配送する**：承認 Webhook がリトライして同じシグナルキーで `harness.signal()` を 2 回呼び出した場合、2 回目の呼び出しはどのステータス文字列（`delivered` vs `duplicate` vs `closed`）を返すでしょうか？

**次章**：[Ch 06 · Inbox・`pi.live`・二重 `replay: "safe"` と圧縮競合 →](/ja/pi-durable/ch06/runs-replay-compaction)

> **出典**: `packages/durable/docs/spec.md` (§5), `packages/durable/src/types.ts`, `packages/durable/src/signals.ts`, `packages/durable/src/harness/scheduler.ts`, `packages/durable/src/harness/tool.ts`.
