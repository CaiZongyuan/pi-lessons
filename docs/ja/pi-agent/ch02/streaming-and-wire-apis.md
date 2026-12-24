---
title: "Ch 02.1 · プロバイダ、O(n) ストリーミング、プロバイダ横断ハンドオフ"
---

<div class="section-kicker">PI AGENT · CH 02.1 · PI-AI WIRE LAYER</div>

# Ch 02.1: プロバイダ、`O(n)` ストリーミング、プロバイダ横断ハンドオフ

## 壊れる瞬間を見る：コーディングエージェントを止める 3 つのワイヤ層バグ

[Lesson 0](/ja/pi-agent/zero-to-hero) の Mini-Pi を複数プロバイダにまたがる実リポジトリで動かしてみてください。1 時間も経たないうちに、次の 3 つの厄介なバグに突き当たります。

1. **`O(n²)` 部分 JSON パースの崖**：モデルが 150 KB のファイルに対して `write` を呼び出します。100 バイトの SSE `toolcall_delta` が届くたびに、引数をリアルタイム描画するためバイト 0 から文字列全体の `JSON.parse()` をやり直すと、平均 75 KB の文字列を 1,500 チャンク分パースすることになり、110 MB 超のパーサ処理が走って CPU コアを数秒間張り付かせます。
2. **モデル間での `thinking` 汚染**：Turn 1 を Claude Opus（署名付き `thinking` ブロックを出力）で実行し、Turn 2 で GPT-5 や Gemini に切り替えたとします。Claude の `thinkingSignature` をそのまま転送すると新しいプロバイダに拒否されます。一方、思考テキストを通常のアシスタント応答テキストへ降格すると（以前の Pi `v1.0.4` がそうしていたように）、切り替え先のモデルは内部の思考メモをユーザー向けの可視回答の一部だと誤認してしまいます。
3. **孤児 `toolCall` と長すぎる ID**：OpenAI Responses は `|` を含む 450 文字のツール呼び出し ID を返します。これに対し Anthropic は `^[a-zA-Z0-9_-]+$`（最大 64 文字）を要求します。さらに厄介なことに、ツールバッチが中断されたり、`toolCall` と `toolResult` の間に会話途中の `SystemMessage` が割り込んだりすると、厳格なプロバイダはリクエスト全体を拒否します。

`@earendil-works/pi-ai`（`28,609` LOC）は、これら 3 つすべてを 1 つの正規化されたストリーミングプロトコルの裏側で解決します。

---

## 11 のチャット Wire API（＋ 3 つの画像 API・5 つの分類器 API）

Pi は **Wire API**（HTTP/WebSocket 上でバイト列をどう運ぶか）と **Provider**（ベース URL、認証、モデルカタログ、互換性の癖）を分離しています。44 の組み込みプロバイダ（`KnownProvider`）は、わずか **11 のチャット Wire API**（`packages/ai/src/types.ts` の `KnownApi`）へ多重化されます。

| Wire API (`KnownApi`) | トランスポートと `v1.11.0` の主な機能 |
| --- | --- |
| `anthropic-messages` | 共通 SSE パーサ。`sessionId` が設定されていると **Anthropic Message Threads**（`message-threads-2026-08-12` Beta）が自動有効化され、増分メッセージのみを送信。スレッドリソースは `@earendil-works/pi-ai/session-resources` 経由で解放 |
| `openai-responses` | ステートフル／ステートレス Responses API。暗号化推論のリプレイに対応。プロンプトキャッシュを壊さずに GPT-6 の `configuration_update` で推論エフォートを更新可能 |
| `openai-codex-responses` | SSE ＋ 永続 WebSocket（`Transport: "sse" \| "websocket" \| "websocket-cached" \| "auto"`）。セッションソケットの最大寿命は **`SESSION_WEBSOCKET_MAX_AGE_MS = 45 * 60 * 1000`（45 分）** |
| `azure-openai-responses` | Responses ワイヤ形式による Azure デプロイメントルーティング |
| `openai-completions` | 最も広い互換レイヤー（DeepSeek、Groq、xAI、OpenRouter、vLLM、Ollama、Qwen、Xiaomi など向けの `OpenAICompletionsCompat` フラグ群） |
| `google-generative-ai` | Gemini Developer API（同一モデル上での `thoughtSignature` リプレイ対応） |
| `google-vertex` | Vertex AI（API キー、または `GOOGLE_APPLICATION_CREDENTIALS`／`gcloud` デフォルト経路による ADC） |
| `google-interactions` | **新規（`v1.9.0`–`v1.11.0`）** — Google Interactions API。`google-ai-ultra`（OAuth DPoP 証明を伴う明示的オプトインインポート `@earendil-works/pi-ai/providers/google-ai-ultra`）と組み合わせて動作 |
| `bedrock-converse-stream` | AWS Bedrock バイナリイベントストリーム。`ThrottlingException` を `"Throttling error: ..."` として整形し、`^throttling error:`（`packages/ai/src/utils/retry.ts`）により**再試行可能**になり、オーバーフロー判定からも除外 |
| `mistral-conversations` | Mistral Conversations 用の共通 SSE パーサ |
| `pi-messages` | ネイティブなサーバーサイドコスト帰属を備えた Radius / Pi ゲートウェイ用ワイヤプロトコル |

チャットに加え、`v1.11.0` では **3 つの画像 API**（`openrouter-chat-images`、`openrouter-images`、`pi-image`）と **5 つの分類器／判定 API**（`typesafe-system-one`、`cloudflare-workers-ai-system-one`、`llama-cpp-classify`、`openai-decisions`、`pi-decision`）を標準化しています。さらに、プロバイダから正確な使用量が届く前の高速トークン見積もりとして共通の **`CHARS_PER_TOKEN = 3.5`**（`packages/ai/src/utils/estimate.ts`）を備えています。

---

## `O(n)` インクリメンタルストリーミングと共有 `partial` 参照

`v1.5.0`–`v1.6.1` で、`pi-ai` は全バッファの繰り返し JSON パースを **`StreamingJsonParser`** と **`ToolCallArgumentsStream`** へ置き換え、さらに Anthropic、OpenAI Codex、Mistral、`pi-messages` を単一の SSE パーサへ統合しました。

- 到着する各チャンクはインクリメンタルな状態機械をストリーム全体で**厳密に `O(n)` の総計算時間**で進め、過去のバイトを再スキャンすることなく部分的な文字列／オブジェクトをその場で修復します。
- すべての `AssistantMessageEvent`（`start`、`text_start/delta/end`、`thinking_start/delta/end`、`toolcall_start/delta/end`、`done`、`error`）は `partial: AssistantMessage` を運びますが、これはストリーム全体を通じて**ミューテートされる単一オブジェクト参照**です。途中のフレームをスナップショットとして残したいコンシューマは、ポインタを保持するのではなく `partial` をクローンする必要があります。
- **非同期認証とリトライ時の `onResponse`**：認証はストリームセットアップ内部で非同期解決されるため、`stream()` 生成をブロックせずに OAuth リフレッシュや DPoP 署名を実行できます。また **`onResponse` フックはリトライ時の試行でも発火するようになった**ため、テレメトリやヘッダ検査処理は最後の 1 回だけでなく実際のすべての HTTP レスポンスを観測できます。

### インタラクティブラボ：ストリーミングイベント文法・非同期認証・共有 `partial`（`LAB 2.3`）

統一イベント文法をステップ実行し、非同期認証の解決過程を追いながら、共有 `partial` オブジェクトの変更が素朴な購読者とクローンする購読者にどう影響するかを検証しましょう。

<LiveLab id="2.3" />

---

## プロバイダ横断ハンドオフ：2 パスの `transformMessages()`

セッション途中でモデルやプロバイダを切り替えるとき、あるいは中断されたツールバッチの後でリプレイするとき、すべてのプロバイダアダプタは **`transformMessages(messages, model, normalizeToolCallId)`**（`packages/ai/src/api/transform-messages.ts`）を実行します。

### パス 1：コンテンツの正規化と異種 `thinking` の破棄（`v1.3+`）

まず、`model.input` に `"image"` が含まれない場合、`downgradeUnsupportedImages()` が画像ブロックを明示的なテキストプレースホルダ（`(image omitted: model does not support images)`／`(tool image omitted: model does not support images)`）へ置換します。（Anthropic および Bedrock 上の Claude では、`splitErrorToolResultImages()` が `isError: true` のツール結果に含まれる画像をキャプション付きの後続ブロックへ切り出し、API による拒否も防ぎます。）

続いてパス 1 は `isSameModel = (msg.provider === model.provider && msg.api === model.api && msg.model === model.id)` を評価します。

| コンテンツブロック | 同一モデル (`isSameModel === true`) | 異なるモデル (`isSameModel === false`) |
| --- | --- | --- |
| `thinking` | `redacted \|\| thinkingSignature` がある場合（OpenAI の暗号化推論のようにテキストが空であっても）、またはテキストが空でない場合に保持 | **`v1.3.0` 以降は破棄（`return []`）** — 他モデルの署名は無効であり、思考メモを可視テキストへ降格すると切り替え先モデルを誤誘導するため |
| `text` | そのまま保持（プロバイダ固有の署名フィールドも維持） | 余分なフィールドを落とし、素の `{ type: "text", text }` に整理 |
| `toolCall` | そのまま保持（`thoughtSignature` も維持） | `thoughtSignature` を削除。`normalizeToolCallId` を実行し、`originalId → normalizedId` を `toolCallIdMap` に記録して後続の `toolResult` をきれいに再マップ |

### パス 2：孤児修復・エラー除外・保留されたシステムメッセージ

パス 2 は変換後の配列を先頭から順に走査します。
1. **エラー／中断されたアシスタントターンをスキップ**：`stopReason === "error" || stopReason === "aborted"` のアシスタントメッセージは除外され、途中の推論や壊れたツール呼び出しが次のプロバイダリクエストを汚染しないようにします。
2. **バッチ途中の `system` メッセージは孤児扱いせず保留**：アシスタントの `toolCall` と対応する `toolResult` 群の間に `SystemMessage`（セクションパッチなど）が挟まった場合、パス 2 はそれを `heldSystemMessages` にバッファリングし、ツール結果の*後*に送出することで誤った孤児補完を防ぎます。
3. **孤児 `toolCall` には合成エラー結果を補完**：`pendingToolCalls` に対応する `toolResult` が揃わないまま次の `assistant` または `user` メッセージが到着する（あるいは履歴が末尾に達する）と、パス 2 は `{ role: "toolResult", isError: true, content: [{ type: "text", text: "No result provided" }] }` を挿入します。

::: rule 重要な不変条件
`v1.3.0+` では、異なるモデル間の `thinking` ブロックは**必ず破棄**され、プレーンテキストへ変換されることはありません。一方で、同一モデルの `thinking` ブロックで `redacted: true` または `thinkingSignature` を持つものは、*`thinking` テキストが空であっても*保持されるため、OpenAI の暗号化推論や Anthropic の秘匿済み思考（redacted thinking）が安全に往復します。
:::

### インタラクティブラボ：2 パスのプロバイダ横断 `transformMessages()`（`LAB 2.5`）

会話途中でターゲットモデルを切り替え、中断されたアシスタントターンや孤児 `toolCall` を注入しながら、パス 1 とパス 2 の処理結果を並べて観察しましょう。

<LiveLab id="2.5" />

---

## わざと壊してみよう

1. **共有 `partial` のバグ**：ストリーム中に `ev.partial` をそのまま `historyLog.push(ev.partial)` で配列へ追加し、ストリーム終了後に `historyLog[0]` を確認してみてください。なぜ `historyLog[0]` には最初のトークンではなく*完了後の*レスポンスが入っているのでしょうか？
2. **同一プロバイダ・別モデル**：Turn 1 を `anthropic/claude-opus-4-6` で実行し、Turn 2 で `anthropic/claude-sonnet-4-5`（プロバイダと Wire API は同じだが `model.id` が異なる）へ切り替えたとします。`isSameModel` は `true` と `false` のどちらになり、Turn 1 の `thinking` ブロックはどう扱われるでしょうか？
3. **Anthropic Thread のリーク**：固有の `sessionId` を持つ短命なセッションを 50 個作り、セッションリソースを一度も解放しなかった場合、`@earendil-works/pi-ai/session-resources` には何が蓄積するでしょうか？（また、Codex の WebSocket を 45 分で区切っている制約は何でしょうか？）

**次へ**: [Ch 02.2 · 認証、段階的コスト、リトライ、モデルカタログ →](/ja/pi-agent/ch02/auth-cost-retries)

> **出典**: `packages/ai/src/types.ts`, `packages/ai/src/api/transform-messages.ts`, `packages/ai/src/api/anthropic-messages.ts`, `packages/ai/src/api/openai-codex-responses.ts`, `packages/ai/src/utils/estimate.ts`, `packages/ai/src/utils/retry.ts`.
