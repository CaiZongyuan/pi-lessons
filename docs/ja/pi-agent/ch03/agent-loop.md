---
title: "Ch 03 · runLoop・キュー・並行ツール・agent_settled"
---

<div class="section-kicker">PI AGENT · CH 03 · AGENT LOOP & SESSION</div>

# Ch 03: `runLoop`・キュー・並行ツール・`agent_settled`

## Watch It Break：Mini-Pi に潜む 3 つの並行性・ライフサイクルバグ

Mini-Pi を拡張して複数のツール呼び出しを並行実行（`Promise.all`）できるようにし、ターミナル UI へ接続してみましょう。`"Add tests to src/utils.ts and deploy"` を実行した途端、3 つの厄介なバグが一気に表面化します。

1. **順序の乱れた `toolResult` と中断による欠損穴**：モデルが `[read("a.ts"), bash("pnpm test"), read("b.ts")]` を呼び出します。`read("b.ts")` が 2 ms、`read("a.ts")` が 5 ms で完了し、`bash` がまだ実行中のタイミングでユーザーが `Esc` を押します。完了した順に結果を返し、`bash` を置き去りにすると、`messages[]` には順序の入れ替わった結果と孤児 `toolCall` が残ってしまいます。
2. **キューの意味論の破綻**：`pnpm test` の実行*中*にユーザーが「デプロイはスキップして」と入力し、さらに現在のタスク完了*後*に向けて「終わったら PR を開いて」も予約します。単一の FIFO キューでは、「PR を開いて」がテストの途中に割り込んでしまうか、「デプロイはスキップして」がすでに `deploy` が走り終えた*後*まで待たされるかのどちらかになります。
3. **早すぎる「完了」通知**：Turn 3 で HTTP 429 が発生します。ループが `agent_end` を発火した瞬間に UI が入力欄のロックを解除してターミナルベルを鳴らし、その 1.5 秒後に `AgentSession` の自動リトライがユーザーの新しいプロンプトの上からストリーミングを再開してしまいます。

`packages/agent/src/agent-loop.ts`（`pi-agent-core` 全体で 2,328 LOC）と `packages/coding-agent/src/core/agent-session.ts` は、この 3 つすべてを外科的な精度で根治します。

---

## 1. ネストした `runLoop` と Steering / Follow-up キュー

`runLoop()`（`packages/agent/src/agent-loop.ts:154`）は、役割の異なる 2 本のユーザーキューによって駆動される**二層ネストループ**です。

<<< @/snippets/pi-agent/run-loop-nested.ts

| キュー | ポーリング位置 | 配信モード（`all` vs `one-at-a-time`） | 用途 |
| --- | --- | --- | --- |
| **Steering**（`getSteeringMessages`） | ループ開始時、`prepareNextTurn` の直後、および各ツールラウンドの直後（内側ループ） | 設定可能（`setSteeringMode`） | 実行中の処理を即座に軌道修正する（「デプロイはスキップ、lint のみ実行」） |
| **Follow-up**（`getFollowUpMessages`） | 内側ループに保留ツールも Steering も一切残っていないときのみ（外側ループ） | 設定可能（`setFollowUpMode`） | 現在の作業を妨げずに次のタスクを予約する（「次に変更履歴の下書きを作成して」） |

### 対話ラボ：ネストした `runLoop` と二層キューシミュレータ（`LAB 3.1`）

ターン途中で Steering と Follow-up のメッセージを注入し、`one-at-a-time` と `all` の配信モードを切り替えながら、厳密なターン遷移を確認してください。

<LiveLab id="3.1" />

---

## 2. 並行ツールバッチ：プレフライト → 並行実行 → ソース順への並び替え

アシスタントの 1 ターンが `N` 個のツール呼び出しを出力すると、`runLoop` は厳格な **3 フェーズのパイプライン**を実行します（デフォルトは `toolExecution: "parallel"`、`"sequential"` へ設定変更可能）。

1. **直列プレフライト（ソース順）**：
   - ツールを検索します。見つからない場合は **`config.missingToolError?.(toolCall)`**（`v1.11.0`）を呼び出します。これにより、Codemode のような拡張機能は汎用的な `"Tool X not found"` ではなく、モデルへ `await tools.X(...)` の呼び出し方を案内する専用のヒント（`directCallError`）を返せます。
   - ツール固有の `prepareArguments` を実行し、`pi-schema`（`validateToolArguments`）でパラメータを検証します。
   - `beforeToolCall` フックを直列で実行します。いずれかが `{ block: true, reason }` を返した場合、実行開始前にそのスロットをエラー結果へ変換します。
2. **並行実行（`Promise.all`）**：
   - 準備完了かつブロックされなかったすべてのツールが共通の `AbortSignal` で並行実行され、進行中の `tool_execution_update` イベントをリアルタイムにストリームしながら **`ToolResultMessage.durationMs`**（`AssistantMessage.durationMs` に対応）を記録します。
   - **バッチ途中中断の安全性（`v1.6+`）**：バッチの途中で `signal` が中断されると、中断されたスロットや未実行のスロットすべてに対して **`createErrorToolResult("Operation aborted")`**（`agent-loop.ts:626, 721, 750`）を合成します。アシスタントメッセージ内のすべての `toolCall` に対応する `toolResult` が必ず保証され、孤児 ID は一切生まれません。
3. **ソース順での確定処理と並び替え**：
   - 仮に 3 番目のツールが 2 ms で終わり、1 番目のツールに 4 秒かかったとしても、`runLoop` は**厳密なソース順 `[call_0, call_1, call_2]`** で `afterToolCall` を実行し、最終的な `toolResult` メッセージを発火・追記します。これにより、決定論的なリプレイとプロバイダ側の検証が常にアシスタントの呼び出し順序と一致します。

### 対話ラボ：並行ツールバッチ・ウォーターフォール（`LAB 3.2`）

parallel と sequential の実行を比較し、`beforeToolCall` によるブロックを発動させたり、バッチ途中の中断を注入したりして、`"Operation aborted"` の合成とソース順並び替えの動きを観察してください。

<LiveLab id="3.2" />

---

## 3. `AgentSession`：6 つのループフックと `prompt()` の 10 段階プレフライトゲート

`AgentSession`（`packages/coding-agent/src/core/agent-session.ts`）は `packages/agent` に手を加えることなく `Agent` をラップし、**6 つのループフック**を通じて自身を配線しています。

| `AgentLoopConfig` のフック | `AgentSession` が配線する処理 |
| --- | --- |
| `prepareNextTurn` | ツールターン間で閾値に基づく自動圧縮を実行し、モデルや thinking 設定の変更を確認する |
| `prepareRequest` | `diffSystemPromptSections()` を計算し、システムプロンプトやツール宣言のパッチを追記する |
| `transformContext` | メッセージ投影に対して拡張機能の `context` および `context_with_system` フックを実行する |
| `convertToLlm` | `AgentMessage`（カスタムメッセージ、ブランチ要約、圧縮要約）をフィルタリング・変換して送信用 `Message[]` にする |
| `beforeToolCall` / `afterToolCall` | 拡張機能の `tool_call`（fail-closed）フックおよび `tool_result` フックを実行し、返却された画像をリサイズする |
| `missingToolError` | 有効なツールの `directCallError(name, loadout)` に委譲する（`v1.11.0`） |

`AgentSession.prompt(text, options)` は `runLoop` に入る前段階で、順序付けられた **10 のプレフライトゲート**を通過します。
1. すでにストリーミング中であれば拒否またはルーティングする（`streamingBehavior` が `"steer"` | `"followUp"` なら振り分け、未指定ならエラー）。
2. 対話／CLI のプロンプトテンプレートと `@file` 添付を展開する。
3. 拡張機能の `input` フックを実行する（`{ action: "handled" }` または `{ action: "transform", text, images }` を返し得る）。
4. 該当する場合、組み込みまたは拡張機能のスラッシュコマンドを解析・ディスパッチする。
5. 進行中の自動リトライ／圧縮状態の完了を待つか、安全に中断する。
6. セッションに対して有効なモデルが選択されていることを確認する。
7. プロバイダの認証情報／OAuth トークンが利用可能であることを解決する。
8. 拡張機能の `before_agent_start` フックを実行する（メッセージ注入やシステムプロンプト差し替えが可能）。
9. 初期エントリを `SessionManager`（JSONL ツリー）へ永続化する。
10. `agent.prompt()`（または `agent.continue()`）をディスパッチし、完了確定（settlement）の追跡を開始する。

### 対話ラボ：`prompt()` 10 ゲート・プレフライトプローブ（`LAB 3.7`）

ビジー状態、`streamingBehavior`、API キー欠落、`input` フックの横取りを切り替えて、どのゲートがプロンプトを受理・キュー投入・変換・拒否するのかを確認してください。

<LiveLab id="3.7" />

---

## 4. `agent_end (willRetry)` と `agent_settled { aborted }` の違い

1 回のユーザープロンプトが、内部で**複数回**の `runLoop` 実行を引き起こすことがあります。たとえば次のケースです。
- 1 回目の試行でコンテキスト溢れが発生 → `runLoop` が `agent_end`（`willRetry: true`）を発火し、`AgentSession` が圧縮を行ってから `agentLoopContinue` を呼び出す。
- 2 回目の試行で HTTP 529 が発生 → `runLoop` が `agent_end`（`willRetry: true`）を発火し、`AgentSession` がバックオフ待機してから再試行する。
- 3 回目の試行で成功 → `runLoop` が `agent_end`（`willRetry: false`）を発火し、`AgentSession` が **`agent_settled { aborted: false }`** を発火する。

::: takeaway 核心不変条件
`agent_end` は **1 回の `runLoop` 呼び出しが終了したこと**を意味します（`willRetry: true` を伴う場合があります）。一方、**`agent_settled`** は、すべてのリトライ・圧縮・Steering・Follow-up が完了した*後*に、`{ aborted: boolean }` を伴って **完了確定したプロンプトのライフサイクルにつき厳密に 1 回だけ**発火します。
:::

### 対話ラボ：`agent_end (willRetry)` vs. `agent_settled` トレース（`LAB 3.8`）

コンテキスト溢れ＋圧縮や一時的な 529 リトライを注入し、`agent_end` が複数回発火する一方で `agent_settled` が末尾で厳密に 1 回だけ発火する様子を追跡してください。

<LiveLab id="3.8" />

---

## Try Breaking This（壊して確かめる）

1. **`prepareNextTurn` 中の Steering**：`prepareNextTurn` 内の自動圧縮に 3 秒かかり、その圧縮の最中にユーザーが Steering メッセージを送信したとします。先ほどの `agent-loop.ts` のスニペットを見返してください。`runLoop` が `prepareNextTurn` の直後に再び `getSteeringMessages()` をポーリングするのは、なぜ `pendingMessages.length === 0` のときに*限られる*のでしょうか？
2. **Parallel vs. Sequential の競合**：2 つの並行 `edit` 呼び出しが*同一の*ファイルパス `src/utils.ts` を対象としています。`runLoop` は `Promise.all` でツールを並行実行しているのに、両方の `edit` が互いのディスク書き込みを上書き破壊しないのはなぜでしょうか？（ヒント：[Ch 04](/ja/pi-agent/ch04/coding-agent-core) の `file-mutation-queue.ts`！）
3. **中断時の完了確定**：5 秒間のリトライバックオフ待機中にユーザーが `Esc` を押した場合、最終的な `agent_settled` イベントの `aborted` の値はどうなるでしょうか？

**次章**：[Ch 04 · 10 セクション構成システムプロンプト・8 組み込みツール・JSONL ツリー・圧縮 →](/ja/pi-agent/ch04/coding-agent-core)

> **出典**: `packages/agent/src/agent-loop.ts`, `packages/agent/src/types.ts`, `packages/coding-agent/src/core/agent-session.ts`.
