---
title: "Ch 01 · アーキテクチャと 12 パッケージ・モノレポ v1.11"
---

<div class="section-kicker">PI AGENT · CH 01 · ARCHITECTURE</div>

# Ch 01: アーキテクチャと 12 パッケージ・モノレポ（`v1.11.0`）

## 課題：なぜすべてを 1 つのパッケージに入れないのか？

60 行の Mini-Pi に、プロバイダアダプタ、OAuth ログイン、端末差分レンダリング、MCP サーバ、QuickJS サンドボックス、クラッシュ耐性ストレージ、マルチプロセスのライブワークスペースといった機能を単一の `coding-agent` パッケージへ次々と継ぎ足していくと、次の 3 点が即座に破綻します。

1. **ランタイムのロックイン**：Cloudflare Worker やブラウザタブが、ツールスキーマの検証や Claude トークンのストリーミングだけを行うために Node の `fs` や端末エスケープシーケンスドライバまでインポートすることはできません。
2. **循環依存**：拡張機能、永続ワークフロー、CLI が互いのグローバル状態を参照し合うと、ツールシグネチャを 1 つ変更しただけで全利用側が壊れます。
3. **抽象の漏れ**：Pi `v1.0.4` では、実験的なクライアント／サーバスタック（`pi-server`、`pi-client`、`pi-protocol`、および `packages/coding-agent/src/experimental/` 配下の約 9.9K LOC）がコーディングエージェント内部に絡み合っていました。

**`v1.11.0`（`a6f957f279`）** において、Pi は旧実験スタックを削除し（`v1.2.0`）、eval 不要の `@earendil-works/pi-schema` を追加し（`v1.5.0`）、リポジトリ全体を合計 **265,427 行のソースコード**（TypeScript 246,947 行 + `pi-env` 内の Rust 18,480 行）からなる **12 個のクリーンに階層化されたライブラリパッケージ** と、独立したトップレベル **`apps/`** ディレクトリ（`apps/roam`、`apps/roam-mac`、`apps/roam-windows`、および退役予定プロトタイプ `apps/p2`）へ整理することでこの問題を解決しました。

---

## 12 パッケージ・モノレポ（`v1.11.0`）

| パッケージディレクトリ | npm パッケージ（`v1.11.0`） | ソース LOC | レイヤー | 責務 |
| --- | --- | --- | --- | --- |
| `packages/schema` | `@earendil-works/pi-schema` | 4,307 | L0 · 基盤 | 依存ゼロ・eval 不要の JSON Schema Draft 2020-12 / 7 クロージャコンパイラ（8.5 KB gzip） |
| `packages/telemetry` | `@earendil-works/pi-telemetry` | 1,473 | L0 · 基盤 | コンテキスト伝播、スパンリンク、メトリクス、`TelemetryStore`、`renderTrace()` |
| `packages/ai` | `@earendil-works/pi-ai` | 28,609 | L1 · モデル通信層 | 11 チャット API、3 画像 API、5 分類器 API、44 プロバイダ、10 OAuth フロー、`O(n)` ストリーミング |
| `packages/tui` | `@earendil-works/pi-tui` | 18,805 | L1 · 端末 UI | 差分レンダラ（`readonly string[]`）、適応的 `[16ms, 100ms]` ペーシング、インクリメンタル `Editor`、OSC 7501/7577 |
| `packages/agent` | `@earendil-works/pi-agent-core` | 2,328 | L2 · ループ中核 | 最小構成の `runLoop`、Steering / Follow-up キュー、並行ツールバッチ、`Agent` クラス |
| `packages/mcp` | `@earendil-works/pi-mcp` | 5,430 | L2 · プロトコル | ステートレス MCP `2026-07-28`（`server/discover`）、`PipeTransport`、2 パート構成の `/oauth` |
| `packages/codemode` | `@earendil-works/pi-codemode` | 3,965 | L2 · サンドボックス | QuickJS スクリプトランナー、`api()` ディスカバリ、決定的な `sandbox.start()`、`/portable`、`/cloudflare` |
| `packages/env` | `@earendil-works/pi-env` | 3,591 TS + 18,480 Rust | L2 · 実行基盤 | クロス OS 実行デーモン、バイナリフレーミング v1、`pi-env hold` による PTY 保持、`X25519MLKEM768` Radius リレー |
| `packages/chord` | `@earendil-works/chord` | 85,749 | L3 · ライブランタイム | クロスプロセス・ライブオブジェクト、SQLite デルタストア、Wire v5 `K=2`、4 フェーズ・ホットリロード |
| `packages/durable` | `@earendil-works/pi-durable` | 35,426 | L3 · 永続エンジン | アトミックコミットゲート、6 状態タスク（`sleeping` + シグナル）、グループ／遅延コミット、5 ストレージバックエンド |
| `packages/coding-agent` | `@earendil-works/pi-coding-agent` | 74,394 | L4 · CLI ハーネス | `AgentSession`、10 セクション構成プロンプト、8 ツール、JSONL ツリー、Compaction、35 メソッド拡張 API、5 モード |
| `packages/evals` | `@earendil-works/pi-evals` | 1,348 | L4 · 検証 | Docker 化ベンチマークランナー：ホスト評価 3 種 + ドキュメント評価 6 種 |

### トップレベル `apps/` ディレクトリ

| アプリディレクトリ | `v1.11.0` における役割 |
| --- | --- |
| `apps/roam` | `@earendil-works/pi-roam@1.11.0` — `chord`、`pi-durable`、`pi-ai`、`pi-env`、`pi-codemode`、`pi-mcp`、`pi-schema` の上に直接構築された個人向けエージェント OS（「One Pi per Person」、`pi-coding-agent` への依存ゼロ）。詳細は [第 3 巻 · Pi Roam](/ja/pi-roam/) を参照。 |
| `apps/roam-mac` / `apps/roam-windows` | Pi Roam をホストするネイティブデスクトップシェル。 |
| `apps/p2` | `apps/roam` に置き換えられた退役予定の過渡期プロトタイプ。 |

### `v1.11.0`（`a6f957f279`）で検証済みの主要メトリクス

| 項目 | 正確な数 | 定義箇所 |
| --- | --- | --- |
| チャット／生成 Wire API | **11** | `packages/ai/src/types.ts` の `KnownApi` |
| 画像生成 Wire API | **3** | `KnownImageApi`（`openrouter-chat-images`、`openrouter-images`、`pi-image`） |
| 分類器／意思決定 API | **5** | `KnownClassifierApi`（`typesafe-system-one`、`cloudflare-workers-ai-system-one`、`llama-cpp-classify`、`openai-decisions`、`pi-decision`） |
| 組み込みモデルプロバイダ | **44** | `packages/ai/src/types.ts` の `KnownProvider` |
| 組み込み OAuth フロー | **10** | `packages/ai/src/providers/*.ts`（`google-ai-ultra` の DPoP を含む） |
| 組み込みコーディングエージェントツール | **8** | `read`、`bash`、`powershell`、`edit`、`write`、`grep`、`find`、`ls` |
| `ExtensionAPI` メソッド | **35** | `packages/coding-agent/src/core/extensions/types.ts` |
| RPC コマンド | **33** | `packages/coding-agent/src/modes/rpc/rpc-types.ts` |

---

## 4 層依存グラフ

この DAG がいかにクリーンかに注目してください。矢印は厳密に下方向のみを指し、**Pi Agent**（`coding-agent`）と **Pi Durable / Pi Roam** は互いのランタイム前提を引きずることなく、まったく同じ L0〜L2 基盤を共有しています。

```text
Layer 4（アプリケーション＆ハーネス）
  ├── packages/coding-agent（CLI / TUI / RPC / SDK） ───▶ packages/evals
  └── apps/roam（Pi Roam OS） ─────────────────────────▶（coding-agent への依存なし！）

Layer 3（状態＆ライブオブジェクト・ランタイム）
  ├── packages/durable（アトミックコミット、sleeping/シグナル、5 ストレージバックエンド）
  └── packages/chord  （ライブオブジェクト、Wire v5、4 フェーズ・ホットリロード、SQLite ストア）

Layer 2（エージェントループ、プロトコル＆実行基盤）
  ├── packages/agent    （2.3K LOC 最小 runLoop + Steering/Follow-up）
  ├── packages/mcp      （ステートレス 2026-07-28、PipeTransport、/oauth）
  ├── packages/codemode （QuickJS サンドボックス、api() ディスカバリ）
  └── packages/env      （Rust バイナリデーモン、保持 PTY、Radius リレー）

Layer 1 & 0（通信層、端末＆依存ゼロ・プリミティブ）
  ├── packages/ai       （11 チャット / 3 画像 / 5 分類器 API、44 プロバイダ）
  ├── packages/tui      （キャッシュ付き差分レンダラ、インクリメンタル Editor、OSC 7501/7577）
  ├── packages/schema   （eval 不要クロージャコンパイラ、ランタイム依存 0）
  └── packages/telemetry（スパン、メトリクス、TelemetryStore、renderTrace）
```

::: takeaway 核心不変条件
`packages/agent` は意図的に約 2,328 行に凍結されています。ファイル、JSONL セッション、Compaction、端末、拡張機能について一切関知しません。コーディングエージェントの全機能は `AgentSession`（`packages/coding-agent`）側に置かれ、厳密に 6 個のコールバックフック経由でのみ `runLoop` へ接続されます。
:::

---

## 1 プロンプトのライフサイクル：`prompt()` から `agent_settled` まで

`"Add tests to src/utils.ts and deploy"` が `pi-coding-agent` 内部の 4 層をどのように通過するか追跡してみましょう。

1. **プレフライト（`AgentSession.prompt()`）**：10 個のプレフライトゲートを通過します。ビジー状態と `streamingBehavior` を検査し、`input` 拡張フック（スラッシュコマンドの変換や直接処理が可能）を実行し、`@file` 参照とプロンプトテンプレートを展開し、モデルと認証情報を検証して、`before_agent_start` を発火します。
2. **システムプロンプトのパッチ適用**：`buildSystemPromptSections()` が順序付きの 10 セクションマップを構築し、`diffSystemPromptSections()` が実際に変化したセクション分だけパッチ `SystemMessage` を追記することで、先行プレフィックスのバイト列をキャッシュウォームな状態に保ちます。
3. **ループとコンテキストパイプライン（`packages/agent`）**：`runLoop` が `prepareRequest`、`transformContext`（拡張の `context` / `context_with_system` フック）、`convertToLlm` を順に呼び出し、結果配列を `streamFn` に渡します。
4. **通信層と `O(n)` ストリーミング（`packages/ai`）**：`transformMessages()` がプロバイダ間の状態を浄化し、`retryProviderRequest()` が一時的な 429/5xx や Bedrock スロットリングを処理し、`StreamingJsonParser` が共有 `partial` 参照付きの増分 `AssistantMessageEvent` を逐次発行します。
5. **並行ツールバッチ**：モデルが `toolCall` を返すと、`runLoop` は `pi-schema` クロージャで引数を検証し、直列の `beforeToolCall` フックを実行した上でツールを並行実行（デフォルトの parallel モード）し、`afterToolCall` を走らせた後、`toolResult` を正確な元のソース順へ並べ戻します。
6. **リカバリと収束（Settlement）**：モデルがコンテキスト溢れやリトライ可能エラーに当たると、`AgentSession` は `willRetry: true` 付きで `agent_end` を発火し、自動 Compaction または指数バックオフリトライを実行して `agentLoopContinue` に再突入します。リトライも Steering も Follow-up も*一切*残らなくなった瞬間にだけ、`AgentSession` は唯一の終端イベント **`agent_settled { aborted }`** を発行します。

::: footgun
`agent_end` を「エージェントが完了した」合図として扱ってはいけません。自動リトライや自動 Compaction によるリカバリ中、次の試行が始まる*前*に `agent_end` が `willRetry: true` 付きで発火します。UI のスピナー停止、RPC 自動化、OSC 7501 の `done` シグナルは、必ず **`agent_settled`** を待つ必要があります。
:::

---

## 壊して確かめる（Try Breaking This）

1. **依存境界の確認**：なぜ `apps/roam` は `packages/durable`、`packages/ai`、`packages/mcp`、`packages/codemode`、`packages/env` に依存しながら、`packages/coding-agent` への依存が **ゼロ** なのでしょうか？ ローカル端末ハーネスに属する機能と、マルチセッション個人 OS に属する機能の線引きを追ってみてください。
2. **`pi-schema` はどの層に位置するか？**：Layer 0 を見てください。`packages/ai` が `pi-schema` を使ってツール引数を検証しているとき、いまも `import { Type } from "@earendil-works/pi-ai"` と書いている古いサードパーティ製 `coding-agent` 拡張はどう動くでしょうか？（予習：[Ch 05](/ja/pi-agent/ch05/config-trust-extensions) および [Ch 08](/ja/pi-agent/ch08/v111-pi-schema-gondolin) の `pi-ai-extension-view.ts`）
3. **リトライ境界の追跡**：Turn 3 でプロバイダが HTTP 529 を返した場合、単一リクエストの*内側*でリトライする層（`pi-ai` の `retryProviderRequest`）と、ターンを*またいで*リトライする層（`AgentSession` の自動リトライ）はそれぞれどれでしょうか？ [Ch 02.2](/ja/pi-agent/ch02/auth-cost-retries) と [Ch 03](/ja/pi-agent/ch03/agent-loop) を参照してください。

**次章**: [Ch 02.1 · プロバイダ・`O(n)` ストリーミング・プロバイダ間ハンドオフ →](/ja/pi-agent/ch02/streaming-and-wire-apis)

> **出典**: `packages/*/package.json`, `packages/ai/src/types.ts`, `packages/agent/src/agent-loop.ts`, `packages/coding-agent/src/core/agent-session.ts`, `packages/coding-agent/src/core/extensions/types.ts`.
