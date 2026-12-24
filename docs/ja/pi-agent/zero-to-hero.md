---
title: "Lesson 0: 60 行の Mini-Pi から学ぶ Pi Agent v1.11.0"
---

<div class="section-kicker">PI AGENT · LESSON 0 · ZERO TO HERO · v1.11.0</div>

# Lesson 0: 60 行の Mini-Pi から学ぶ Pi Agent `v1.11.0`

コーディングエージェントを本当に理解する一番の近道は、**最初に一番単純な動くコードを書いて、わざと壊してみること**です。Pi Monorepo `v1.11.0`（コミット `a6f957f279`）には 12 パッケージと `apps/` が並びますが、そのすべては「素のストリーム呼び出し」が現場で突き当たった具体的な故障を 1 つずつ塞いだ結果にほかなりません。

このレッスンでは 15 行の `stream()` から始めて 60 行の `Mini-Pi` を組み立て、実運用の障害を 4 連続で注入しながら、Pi Agent `v1.11.0` のどのファイル・どの原語がそれを解決しているのかを対話ラボと一緒に検証します。

---

## Step 1 · 15 行の素の `stream()`（手足のない頭脳）

まずは `@earendil-works/pi-ai` でモデルにプロンプトを 1 回だけ投げる最小コードから始めます。

```ts
import { getModel, stream } from "@earendil-works/pi-ai";

const model = getModel("anthropic", "claude-sonnet-4-6");
const s = stream(model, {
  systemPrompt: "You are a concise TypeScript coding assistant.",
  messages: [
    {
      role: "user",
      content: "src/utils.ts に単体テストを追加して pnpm test を通してください。",
      timestamp: Date.now(),
    },
  ],
});

for await (const ev of s) {
  if (ev.type === "text_delta") process.stdout.write(ev.delta);
}
```

実はこの 15 行の裏側だけで、`packages/ai`（`v1.11.0`）はすでに巨大な互換レイヤーを隠蔽しています。

- **11 チャット / 3 画像 / 5 分類器 API・44 プロバイダ・10 OAuth フロー**（`v1.9–v1.11` で追加された `google-ai-ultra` の DPoP 認証や Bedrock スロットリングの再試行可能化を含む）を単一の `EventStream` に正規化しています。
- `v1.5.0–v1.6.1` で導入された **`StreamingJsonParser`** と **`ToolCallArgumentsStream`** により、大きなファイルを書き込む `write` ツール引数の逐次解析が O(n²) の再パースから **O(n) インクリメンタル解析**へ刷新されています。

### 障害注入 #1：モデルが「ファイルを読みたい」と言い出す

上の 15 行に `tools: [readTool]` を渡して同じタスクを頼むと、モデルはテキストではなく次を返してストリームを終了します。

```text
stopReason: "toolUse"
toolCall:   { id: "call_01", name: "read", arguments: { path: "src/utils.ts" } }
```

ここで 15 行のコードは**何もしないまま終了**します。ツールを実行する関数も、結果を次のターンへ戻す外側ループも存在しないからです。人間が `src/utils.ts` を手でコピーして貼り直すのでは、エージェントとは呼べません。

---

## Step 2 · 60 行の `Mini-Pi` ツールループを書く

そこで `read` / `edit` / `bash` の 3 ツールと、ツール呼び出しが無くなるまで回り続ける `while (true)` ループを足します。これがエージェントの本質をむき出しにした **60 行の `Mini-Pi`** です。

```ts
import { readFile, writeFile } from "node:fs/promises";
import { execSync } from "node:child_process";
import { getModel, stream, type Message } from "@earendil-works/pi-ai";

const tools = [
  {
    name: "read",
    description: "Read a UTF-8 file",
    parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] },
    run: async ({ path }: { path: string }) => readFile(path, "utf8"),
  },
  {
    name: "edit",
    description: "Write UTF-8 content to a file",
    parameters: {
      type: "object",
      properties: { path: { type: "string" }, content: { type: "string" } },
      required: ["path", "content"],
    },
    run: async ({ path, content }: { path: string; content: string }) => {
      await writeFile(path, content, "utf8");
      return `wrote ${path}`;
    },
  },
  {
    name: "bash",
    description: "Run a shell command",
    parameters: { type: "object", properties: { cmd: { type: "string" } }, required: ["cmd"] },
    run: async ({ cmd }: { cmd: string }) => execSync(cmd, { encoding: "utf8" }),
  },
] as const;

export async function miniPi(userPrompt: string) {
  const model = getModel("anthropic", "claude-sonnet-4-6");
  const messages: Message[] = [{ role: "user", content: userPrompt, timestamp: Date.now() }];

  while (true) {
    const s = stream(model, {
      systemPrompt: "Read files before editing. Verify with tests.",
      messages,
      tools: tools.map(({ name, description, parameters }) => ({ name, description, parameters })),
    });
    const assistant = await s.result();
    messages.push(assistant);

    const calls = assistant.content.filter((b) => b.type === "toolCall");
    if (calls.length === 0) return assistant;

    for (const call of calls) {
      const tool = tools.find((t) => t.name === call.name);
      try {
        const text = tool ? await tool.run(call.arguments as any) : `Unknown tool: ${call.name}`;
        messages.push({
          role: "toolResult",
          toolCallId: call.id,
          toolName: call.name,
          content: [{ type: "text", text }],
          isError: !tool,
          timestamp: Date.now(),
        });
      } catch (err) {
        messages.push({
          role: "toolResult",
          toolCallId: call.id,
          toolName: call.name,
          content: [{ type: "text", text: String(err) }],
          isError: true,
          timestamp: Date.now(),
        });
      }
    }
  }
}
```

### 具体トレース：1 プロンプトが 3 ターンで完結するまで

`miniPi("src/utils.ts に単体テストを追加して pnpm test を通して")` を走らせると、メモリ上の `messages` は次の順に育ちます（本番 Pi では先頭に `+model` セクションを含む **10 セクション構成のシステムプロンプト**が自動組み立てられます）。

| ターン | モデル出力 / 実行内容 | `messages` に積まれる項目 | ループ判定 |
| --- | --- | --- | --- |
| **Turn 1** | `read({ path: "src/utils.ts" })` を要求 | `assistant(toolCall)` + `toolResult(コード本文)` | `calls.length === 1` → 継続 |
| **Turn 2** | `edit("src/utils.test.ts")` と `bash("pnpm test")` を順に要求 | `assistant(2 toolCalls)` + `toolResult("wrote ...")` + `toolResult("3 passed")` | `calls.length === 2` → 継続 |
| **Turn 3** | テスト通過を見て完了報告を返答（`stopReason: "stop"`） | `assistant(text: "テストを追加し全件通過しました")` | `calls.length === 0` → 終了 |

驚くほどシンプルですが、**この 60 行を実業務に投入すると 1 時間も持たずに 4 箇所から破綻します**。1 つずつ壊して Pi `v1.11.0` の処方箋を見ていきましょう。

---

## Step 3 · 障害 A：実行中の割り込み指示と並行ツール実行

### 割り込み不能と直列実行のボトルネック

Turn 2 の `bash("pnpm test")` が走っている最中に、ユーザーが「待って、本番デプロイは飛ばして lint だけ回して」と指示を変えたくなったとします。60 行の `Mini-Pi` には割り込み窓口がないため、ユーザーは **`Ctrl-C` でプロセスを殺してコンテキストごとやり直す**しかありません。さらに、3 個の `read` ツール呼び出しを `for` ループで直列実行すると待ち時間が 3 倍に膨らみます。

### Pi `v1.11.0` の解決策：`runLoop` の二層キューと並行バッチ

`packages/agent/src/agent-loop.ts` の **`runLoop`** は、無状態ループを**内側ループ＋外側ループの二層構造**に分離しています。

- **Steering キュー（`getSteeringMessages`）**：各ツール実行の合間・内側ループの末尾で即時ドレインされます。ユーザーが割り込み指示を入れると、残りの不要ツールをスキップし、直ちに軌道修正メッセージを差し込んで次のモデル呼び出しへ移ります。
- **Follow-up キュー（`getFollowUpMessages`）**：モデルがツールを出し切って内側ループを抜ける直前にだけドレインされます。「今の作業が一段落したら次はこれをやって」を綺麗に予約できます。
- **`agent_end (willRetry)` と単発 `agent_settled`**：一時エラーや圧縮リトライ時には `agent_end` が `{ willRetry: true }` 付きで流れ、すべてのリトライと Follow-up が本当に落ち着いた瞬間にだけ **`agent_settled`** が 1 回発火します。
- **並行ツールバッチ**：`toolExecution: "parallel"`（デフォルト）では **直列プレフライト検証 → 並行 `execute()` → 元のソース順への並び替え** を行い、モデルへ返す `toolResult` の順序決定性を保ちます。

下の対話ラボで、Steering 割り込みと Follow-up 予約が内側・外側ループのどこで消費されるか操作して確かめてください。

<LiveLab id="3.1" />

---

## Step 4 · 障害 B：長会話のコンテキスト溢れとモデル切替時のプロトコル崩壊

### コンテキスト溢れとモデル切替の破綻

1. **80 ターン目の HTTP 400**：`messages` 配列に全 `toolResult` を無制限に押し込むと、40〜80 ターン目で `contextWindow` 上限を突き破ってセッションが突然死します。
2. **配列は分岐できない**：別案を試して巻き戻したくても、単一配列では履歴を壊してしまいます。
3. **モデル切替クラッシュ**：前半を Claude（拡張思考 `thinking` ブロック付き）で進め、後半を OpenAI や Gemini に切り替えた瞬間、他プロバイダ由来の `thinking` ブロックや、中断で宙に浮いた孤児 `toolCall` が相手 API のスキーマ検証を直撃します。

### Pi `v1.11.0` の解決策：JSONL ツリー・安全な Compaction・`transformMessages()`（`v1.3+`）

- **追記専用 JSONL ツリー（`packages/coding-agent/src/core/session-manager.ts`）**：各行に `id` と `parentId` を持たせることで、ファイルを破壊せずに何度でも過去のノードから分岐・再開できます。
- **境界を守る Compaction**：古い履歴を要約へ畳むとき、**`assistant(toolCall)` と対応する `toolResult` の間では絶対に切断しない**制約を守り、ペア破損による 400 エラーを防ぎます。
- **2 パス `transformMessages()`（`packages/ai/src/api/transform-messages.ts:128-132`）**：
  - **パス 1**：メッセージ変換とモデル互換正規化を行います。**`v1.3.0` 以降の重要な挙動変更**として、別モデルの `thinking` ブロックはプレーンテキストへ降格するのではなく**きれいに破棄（drop）**されます（他社の思考署名を混ぜることによる誤誘導や拒否を根本防止）。
  - **パス 2**：対応する `toolResult` が欠落した孤児 `toolCall` に対して合成エラー `toolResult` を補完し、どのプロバイダへ引き継いでもプロトコル不変条件を満たします。

下のラボで、プロバイダ切替時の 2 パス書き換えと孤児修復を実際に試してみてください。

<LiveLab id="2.5" />

---

## Step 5 · 障害 C：CSP でのスキーマ破綻・MCP 肥大化・`eval` 禁止環境

### スキーマ検証不能とプロンプト肥大化

1. **検証器が動かない**：従来の Ajv / TypeBox ベース検証は `eval` や `new Function` に依存するため、厳格な CSP や Cloudflare Workers（`--disallow-code-generation-from-strings`）で起動不能になります。
2. **ツール定義だけでコンテキストが埋まる**：MCP サーバを 5 つ繋いで 60 個のツールを並べると、1 ターン目から数万トークンがツール説明に食われます。
3. **中間データが LLM を往復する**：「10 ファイル読んで共通パターンだけ抽出」を通常ツールでやると、全ファイルの中身がモデルのコンテキストを汚染します。

### Pi `v1.11.0` の解決策：`pi-schema`・ステートレス MCP `2026-07-28`・Codemode `api()`

| 課題 | Pi `v1.11.0` の実機構 | ソース位置・数値 |
| --- | --- | --- |
| **`eval` 禁止環境での高速検証** | **`@earendil-works/pi-schema`（`v1.5+`）**：依存ゼロ・**完全 `eval` フリー**の純粋クロージャコンパイラ。不正 `$ref` を持つ外部 MCP 定義も `unresolvedRefs: "reject"` で安全に隔離。旧拡張向けには `virtual-modules.ts` が TypeBox 互換ブリッジを提供 | `packages/schema/src/compiler.ts`（8.5 KB gzip・`read` 検証 **`31 ns`**・テストスイート 2,222/2,223 通過） |
| **MCP の接続遅延とステートレス化** | **ステートレス MCP `2026-07-28`**：`initialize` から `server/discover` への自動フォールバック、`pi-env` 経由の遠隔 stdio `PipeTransport`、起動を塞がない `pi.registerPendingNamespace()`（`v1.10+`） | `packages/mcp/src/`・`packages/coding-agent/src/` |
| **大量ツールの圧縮と一括処理** | **Codemode `api()` & `inlineBudget = 0`**：モデルに短い JS を書かせて QuickJS WASI サンドボックス内で `await tools.X(...)` を直接実行。`api()` 発見エントリでプロンプト消費を約 **1/3** に圧縮し、遅延ツールを誤って直接呼んだ場合は `ToolDefinition.directCallError()` が `await tools.X(...)` へ誘導 | `packages/codemode/src/discovery.ts`（`/portable`・`/cloudflare`・決定的 `sandbox.start()`） |

ホスト側の副作用境界と QuickJS プライベートコンテキストの分離は、次のラボで確認できます。

<LiveLab id="6.4" />

---

## Step 6 · 障害 D：危険な `bash` 隔離（Gondolin `0.14.0`）・高速 TUI・テレメトリ

最後に、エージェントへ `bash` を渡す運用上の 3 つの仕上げを押さえます。

- **Gondolin `0.14.0` マイクロ VM と 4 層隔離マトリクス（`packages/coding-agent/docs/containerization.md`）**：OS 依存で脆かった旧ホスト OS サンドボックス（`examples/extensions/sandbox/`）は `v1.5.0` で廃止され、公式隔離は **1) ネイティブ Docker**、**2) Docker Sandboxes（`sbx secret set` によるホストプロキシ鍵注入）**、**3) NVIDIA OpenShell**、**4) Gondolin `0.14.0` QEMU Linux Micro-VM 拡張**（`examples/extensions/gondolin/`）の 4 系統に整理されました。Gondolin は `read`/`write`/`edit`/`bash`/`grep`/`find`/`ls` の 7 組み込みツールと `!` シェルを VM 内 `/workspace` へ隔離する一方、**ホスト環境変数やサードパーティ拡張ツールはホストに残る**点を明記しています。API キー保護が脅威モデルに入る場合は Docker Sandboxes や Pi Roam の Secrets Vault を選びます。
- **高速 `pi-tui`（`packages/tui/src/`）**：`Component.render()` がキャッシュ可能な `readonly string[]` を返し、適応フレーム間引き（`[16ms, 100ms]`）と `Editor` 増分レイアウト（1,000 行カーソル移動 `365 ms → 0.5 ms`）、さらにホスト端末と連携する **OSC 7501**（作業ステータス通知）と **OSC 7577**（復旧トークン）を備えます。
- **実プロデューサ対応 `pi-telemetry`（`packages/telemetry/src/`）**：`AI_TELEMETRY_SCHEMA`、Span Links、`TelemetryStore`、`/render` 出力を持ち、`v1.7.0` でユーザー追跡色のあったインストールテレメトリ（`PI_TELEMETRY`）は完全撤去されました。

---

## ここで突き当たる次の壁：`SIGKILL` が `deploy()` の途中で来たら？

ここまでの Pi Agent は、**単一プロセスが生きている間は完璧**です。しかし、`bash("deploy")` が 10 ステップ中 **6 ステップ目**まで進んだ瞬間にノート PC のバッテリーが切れる、あるいは `kill -9`（`SIGKILL`）が飛んで来たらどうなるでしょうか？

JSONL に残っているのは `assistant(toolCall: deploy)` の 1 行だけ。出力済みの 6 行も拡張のメモリ状態も消え、再起動後に「デプロイはもう本番に届いたのか？」を誰にも判定できません。

この壁を打ち破るのが第 2 巻 **Pi Durable** です。

- 次のステップ → [Pi Durable · Lesson 0: SIGKILL で壊れない Mini-Durable をゼロから組む](/ja/pi-durable/zero-to-hero)
- 本巻のロードマップへ戻る → [Pi Agent トップ](/ja/pi-agent/)
- 全 8 章の詳細リファレンス（簡体字中国語完全版）→ [`/zh-CN/pi-agent/`](/zh-CN/pi-agent/)

> **Sources:** `packages/ai/src/api/stream.ts`, `packages/ai/src/api/transform-messages.ts`, `packages/agent/src/agent-loop.ts`, `packages/coding-agent/src/core/agent-session.ts`, `packages/coding-agent/docs/containerization.md`, `packages/schema/src/compiler.ts`, `packages/codemode/src/discovery.ts`, `packages/mcp/src/`, `packages/tui/src/`
