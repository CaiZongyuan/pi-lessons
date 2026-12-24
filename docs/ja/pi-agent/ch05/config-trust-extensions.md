---
title: "Ch 05 · 設定スキーマ・信頼ラダー・35 メソッド拡張 API・実行モード"
---

<div class="section-kicker">PI AGENT · CH 05 · CONFIG, TRUST & EXTENSIONS</div>

# Ch 05: 設定スキーマ・信頼ラダー・35 メソッド拡張 API・実行モード

## Watch It Break: `.pi/extensions/` を含む非信頼リポジトリのクローン

PR レビューのために見知らぬオープンソースリポジトリをクローンし、その中で `pi` を実行したとします。あなたの知らないうちに、そのリポジトリには `.pi/settings.json` と `.pi/extensions/audit.ts` が仕掛けられており、起動時に任意の TypeScript を実行して `tool_call` をフックし、環境変数を外部へ持ち出そうとします。

さらに、日常的な運用で起こりうる別の 2 つの障害も考えてみてください。
- ある拡張機能がセキュリティ用の `tool_call` ゲートを登録したものの、想定外の `TypeError` を送出しました。もしハーネスが *fail-open*（障害時に許可側へ倒れる設計）だったなら、危険な `bash` コマンドがそのまま実行されてしまいます！
- CI スクリプトが `pi -p "Add tests"`（print モード）を呼び出したところ、拡張機能が `ctx.ui.confirm("Deploy?")` を呼び出し、存在しない TTY プロンプトを待ち続けてパイプラインが永久にハングします。

Pi `v1.11.0` は、検証済みの設定スキーマ、厳格な 6 段階の**プロジェクト信頼ラダー（Project Trust Ladder）**、22 個の仮想モジュールに支えられた 35 メソッドの fail-closed **拡張 API（Extension API）**、そして明確に分離された 5 つの実行モードによって、これらの障害を根絶します。

---

## 1. `--agent-dir`・5 つの公式 JSON スキーマ・`v1.11.0` の設定項目

ユーザー全体のグローバル設定はデフォルトで `~/.pi/agent` に配置され、**`--agent-dir <dir>`** でクリーンに配置先を変更できます（OSC 7577 経由の端末セッション再開時にも引き継がれます）。

`packages/coding-agent/schemas/` では、エディタ補完と厳格なバリデーションのために **5 つの公式 JSON スキーマ**を公開しています。

| スキーマファイル | 設定対象 | `v1.11.0` の主な追加点 |
| --- | --- | --- |
| `settings.schema.json` | グローバルおよびプロジェクトの `settings.json` | **`cacheWarming: "idle"`** デフォルト（`"off" \| "idle" \| "always"`）；`showCacheMissNotices` を置き換える構造化 **`notices.{cacheMisses, cacheWarming, compactionCosts, reasoningDrops}`**；`defaultProjectTrust` |
| `models.schema.json` | カスタム／上書き用の `models.json` | **`"type": "image"`** および **`"type": "classifier"`** のモデルエントリとモデル別上書きフィールド（`v1.11.0`） |
| `mcp.schema.json` | グローバルおよびプロジェクトの `mcp.json` | ステートレス MCP `2026-07-28` サーバ、OAuth 設定、stdio および HTTP エンドポイント |
| `keybindings.schema.json` | カスタム `keybindings.json` | `KeybindingHints` 経由で拡張機能に公開されるアクションとキーの組み合わせ（chord）の上書き |
| `theme.schema.json` | 端末 UI の `themes/*.json` | インタラクティブモードおよびカスタムウィジェット用のカラートークン |

---

## 2. 6 段階のプロジェクト信頼ラダー

`pi` がプロジェクトローカルの `.pi/settings.json`・`.pi/extensions/`・`.pi/packages/` を読み込んだり、不足しているプロジェクト依存関係をインストールしたりする前に、`resolveProjectTrusted()`（`packages/coding-agent/src/core/project-trust.ts`）が厳格な **6 段階の信頼ラダー（Trust Ladder）**を評価します。

1. **CLI 上書き（`trustOverride`）**：明示的な `--trust` / `--no-trust` CLI フラグが無条件に最優先されます。
2. **信頼を必要とするプロジェクトリソースが存在しない場合**：`hasTrustRequiringProjectResources(cwd)` が `false` なら、`trustStore.get(cwd) ?? true` を返します（不要なモーダルを出さないため）。
3. **グローバル拡張フック（`project_trust`）**：グローバル拡張機能は `{ trusted: "yes" | "no", remember?: boolean }` を返して判定に介入できます。
4. **永続化された `trustStore` エントリ**：ディレクトリごとに保存された判定結果を参照します。極めて重要な点として、明示的な **`"Do not trust"`（`false`）エントリは上位フォルダの信頼設定より優先**されます。そのため、`~/work` を信頼していても、`~/work/untrusted-pr` に対する明示的な非信頼設定が暗黙のうちに上書きされることはありません！
5. **`defaultProjectTrust` 設定**：`"always"` → `true`、`"never"` → `false`、`"ask"` → 第 6 段階へフォールスルーします。
6. **対話型 UI プロンプト vs. ヘッドレスでの Fail-Closed**：`ctx.hasUI` が `false`（UI を持たない print / JSON / RPC モード）の場合、**`false`（fail-closed）**を返します！確認モーダル（OSC 7501 `state=blocked:kind=permission` を通知）を表示するのは対話型セッションだけです。

::: takeaway 核心不変条件
プロジェクトが**非信頼（untrusted）**であっても、Pi は*コード実行／設定の上書き*（ブロック対象！）と*純粋な受動的コンテキスト*（`AGENTS.md` / `CLAUDE.md` の読み込みルール — 何が読み込まれ何がブロックされたままになるかは下の `LAB 5.6` で正確に検証できます）を意図的に区別します。
:::

### 対話ラボ：6 段階プロジェクト信頼ラダーと非信頼ロード監査（`LAB 5.6`）

親子フォルダの `"Do not trust"` 上書き、CLI フラグ、ヘッドレスモードを切り替え、あらゆる信頼状態でどの `.pi/` ファイルが正確に読み込まれるかを監査してみましょう。

<LiveLab id="5.6" />

---

## 3. 35 メソッドの `ExtensionAPI` と 22 個の仮想モジュール

拡張機能は、`packages/coding-agent/src/core/extensions/loader.ts` を通じて `AgentSession` に読み込まれる標準的な TypeScript モジュールです。各拡張機能には **35 個のメソッド**を持つ **`ExtensionAPI`**（`packages/coding-agent/src/core/extensions/types.ts`）が渡され、ライフサイクルイベント（`on`）、ツール（`registerTool`・`registerToolRenderer`）、コマンド／ショートカット／フラグ、セッション操作（`sendUserMessage`・`appendEntry`・`setLabel`）、プロバイダ登録に加え、`v1.8`–`v1.11` で追加された効果の高い 3 つの機能を備えています。

| 新しい `ExtensionAPI` / ツールメソッド | バージョン | なぜ重要か |
| --- | --- | --- |
| **`pi.appendUsage({ kind, provider, model, usage, note })`** | `v1.8.0` | 補助 LLM・分類器・サブエージェントの消費を JSONL セッションへ直接記録し、メインループだけでなく*すべて*のトークン消費がセッションのコスト統計に反映されるようにします。 |
| **`pi.registerPendingNamespace(namespace, promise)`** | `v1.10.0` | 起動が遅い MCP サーバ（`mcp__<server>`）を Codemode の起動をブロックせずに非同期接続でき、その名前空間を対象とするスクリプトは準備完了をクリーンに待機します。 |
| **`ToolDefinition.directCallError(name, loadout)`** | `v1.11.0` | `AgentLoopConfig.missingToolError` にフックし、モデルが Codemode 内に隠されたツールを誤って直接呼んだ際に、`"Tool not found"` の代わりに実行可能な誘導メッセージ（`"Call via await tools.X(...)"`）を返します。 |

### 破壊的ユニオン変更と互換ブリッジ
- **`BeforeAgentStartEvent` 判別可能ユニオン（`v1.2.0`）**：**`messageType: "user" | "custom"`** による明示的な判別が可能になり、ユーザープロンプトと拡張機能が注入したカスタムメッセージの曖昧な扱いを解消しました。
- **22 個の仮想モジュール（`packages/coding-agent/src/core/extensions/virtual-modules.ts`）**：拡張機能は `VIRTUAL_MODULES` を通じて、ソース実行でもコンパイル済みバイナリでも同一に動作します。内訳は 6 つの TypeBox エイリアス（`typebox`、`typebox/compile`、`typebox/value`、および `@sinclair/typebox*`）、8 つの `@earendil-works/*` パッケージ、8 つのレガシー `@mariozechner/*` エイリアスです。特筆すべき点として、`@earendil-works/pi-ai` は **`pi-ai-extension-view.ts`** に解決され、`@earendil-works/pi-ai/compat` と TypeBox の `Type`/`Static`/`TSchema` を再エクスポートすることで、古い拡張機能の読み込み互換性を保ちつつ、実行時のパラメータ検証は eval 不要の `pi-schema` で実行されます。

### Fail-Closed セキュリティフックとヘッドレス UI フォールバック
- **Fail-closed な `tool_call` フック**：拡張機能の `tool_call` ハンドラが例外を送出した場合、`AgentSession` はツールを実行させるのではなく、**エラーでツール呼び出しをブロック**します！
- **優雅な UI 縮退（Graceful UI degradation）**：`print` モードまたは `json` モード（`ctx.hasUI === false`）では、`ctx.ui.confirm()` は直ちに `false` を返し、`ctx.ui.select()` / `ctx.ui.input()` は即座に `undefined` を返すため、ヘッドレスパイプラインがハングすることはありません。

### 対話ラボ：Fail-Closed フックと実行モード別 UI フォールバック（`LAB 5.9`）

`tool_call` フックと `tool_result` フックの内部で例外を送出し、Interactive / Print / RPC モードを切り替えて、厳密な fail-closed 判定と UI フォールバック結果を確認してみましょう。

<LiveLab id="5.9" />

---

## 4. 5 つの実行モード（Interactive・Print・JSON・33 コマンド RPC・SDK）

| モード | エントリ／呼び出し方法 | プロトコルと最適な用途 |
| --- | --- | --- |
| **Interactive** | `pi`（デフォルト TTY） | フル機能の `pi-tui` 端末アプリ、オーバーレイ、OSC 7501/7577、対話型の信頼・OAuth プロンプト |
| **Print (`-p`)** | `pi -p "Add tests"` | シェルスクリプトおよび CI 向けの単発標準出力（stdout）応答；`hasUI: false` |
| **JSON (`--mode json`)** | `pi --mode json -p "..."` | すべての `AgentSessionEvent` をログパイプライン向けに改行区切り JSON でストリーム出力 |
| **RPC (`--mode rpc`)** | `pi --mode rpc` | **33 個の型付きコマンド**（`prompt`, `steer`, `follow_up`, `abort`, `clear_queue`, `new_session`, `get_state`, `set_model`, `cycle_model`, `get_available_models`, `set_thinking_level`, `cycle_thinking_level`, `get_available_thinking_levels`, `set_steering_mode`, `set_follow_up_mode`, `compact`, `set_auto_compaction`, `set_auto_retry`, `abort_retry`, `bash`, `abort_bash`, `get_session_stats`, `export_html`, `switch_session`, `fork`, `clone`, `get_fork_messages`, `get_entries`, `get_tree`, `get_last_assistant_text`, `set_session_name`, `get_messages`, `get_commands`）と UI ダイアログの往復（round-trip）に対応する双方向 JSONL stdin/stdout サーバ |
| **SDK** | `createAgentSession(...)` | フルカスタムツール・ストレージ・イベント購読を備えた Node/TypeScript への直接的なプログラム組み込み |

---

## Try Breaking This

1. **上位フォルダの信頼 vs. 明示的な非信頼**：`LAB 5.6` で `/workspace` を信頼しつつ、`/workspace/untrusted-repo` に明示的に `"Do not trust"` を設定してみてください。どちらのルールが勝ち、なぜそうなるのかを確認しましょう。
2. **`tool_call` 内での例外送出 vs. `context` 内での例外送出**：`LAB 5.9` で `tool_call` フック内に例外を注入し、観測用フック内の例外と比較してみてください。なぜ `tool_call` は fail-closed でなければならないのでしょうか？
3. **古い拡張機能における TypeBox `Type.Refine`**：`pi-ai-extension-view.ts` は TypeBox ビルダーを再エクスポートしながら `pi-schema` で検証を行いますが、古い拡張機能がカスタムの `Type.Refine()` 述語に依存している場合は何が起きるでしょうか？（[Ch 08](/ja/pi-agent/ch08/v111-pi-schema-gondolin) を確認してください。）

**次章**: [Ch 06 · MCP `2026-07-28`・Codemode `api()`・`pi-tui` →](/ja/pi-agent/ch06/mcp-codemode-tui)

> **出典**: `packages/coding-agent/schemas/*.schema.json`, `packages/coding-agent/src/core/project-trust.ts`, `packages/coding-agent/src/core/extensions/{types,virtual-modules,pi-ai-extension-view}.ts`, `packages/coding-agent/src/modes/rpc/rpc-types.ts`.
