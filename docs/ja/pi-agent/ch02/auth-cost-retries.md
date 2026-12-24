---
title: "Ch 02.2 · 認証・段階課金コスト・リトライ・カタログ"
---

<div class="section-kicker">PI AGENT · CH 02.2 · AUTH, COST & RETRIES</div>

# Ch 02.2: 認証・段階課金コスト・リトライ・カタログ

## Watch It Break: レート制限が圧縮を引き起こす瞬間

エージェントを Amazon Bedrock 上で実行していて、一時的なバースト制限に引っかかったとします。Bedrock は次のように応答します。

```text
ThrottlingException: Too many tokens, please wait before trying again.
```

素朴なエージェントでは、ここで何が起きるか見てみましょう。
1. 溢れ検出用の正規表現が `/too many tokens/i` をチェックし、**一致してしまいます！**
2. 2 秒待ってリトライする代わりに、エージェントはコンテキストウィンドウが満杯になったと誤認して高コストかつ不可逆な**自動圧縮**（auto-compaction）を発動し、単なる 429 スロットリングのせいで会話履歴の半分を捨ててしまいます！
3. さらに悪いことに、モデルの 200K トークン超のロングコンテキスト価格クリフ（リクエスト*全体*の入力・出力単価が 2 倍に跳ね上がる境界）を越えた場合、一律の `tokens * rate` 計算器は実際の支出額を黙って半分に過小報告してしまいます。

Pi `v1.11.0` は、厳格な障害トリアージ（`OVERFLOW_PATTERNS` より前に `NON_OVERFLOW_PATTERNS` を評価）、統一された `retryProviderRequest()`、段階課金対応の `calculateCost()`、そして明示的な「41 種の環境変数キー + 10 種の OAuth フロー」認証解決チェーンによってこれらの障害を解決します。

---

## 認証情報の解決: 41 種の環境変数 API キー + 10 種の OAuth フロー

`@earendil-works/pi-ai` はモジュール読み込み時に Node グローバルへ結合することなく認証情報を解決します（`packages/ai/src/env-api-keys.ts` のガード付き動的インポートにより、ブラウザ / Vite ビルドをクリーンに保ちます）。

### 1. 環境変数 API キーの探索（`findEnvKeys` / `getEnvApiKey`）
`packages/ai/src/env-api-keys.ts` は組み込みプロバイダを **41 種の環境変数 API キー** に対応付けています（`QWEN_TOKEN_PLAN_TEAM_API_KEY` → `QWEN_TOKEN_PLAN_API_KEY` のようなプラン別フォールバック、`XIAOMI_TOKEN_PLAN_{CN,AMS,SGP}_API_KEY`、`ANTHROPIC_AUTH_TOKEN` / `ANTHROPIC_OAUTH_TOKEN` / `ANTHROPIC_API_KEY` に加え、Vertex ADC や Bedrock の AWS プロファイル / IAM / ベアラートークンといった環境依存認証情報の検出も含みます）。

::: footgun
`ANTHROPIC_AUTH_TOKEN` は環境変数探索（`findEnvKeys("anthropic")`）には含まれますが、**`getEnvApiKey("anthropic")` は意図的にこれをスキップします**。Anthropic は `ANTHROPIC_AUTH_TOKEN` を `x-api-key` ではなく `Authorization: Bearer` ヘッダーで送信することを要求するためです。
:::

### 2. 10 種の組み込み OAuth フロー（`google-ai-ultra` DPoP を含む）
すべての OAuth プロバイダは、`packages/ai/src/providers/*.ts` 内の `lazyOAuth()` を通じて遅延ロードされます。

| # | プロバイダ | OAuth モード / 特記事項（`v1.11.0`） |
| --- | --- | --- |
| 1 | `anthropic` | OAuth ログイン + リフレッシュトークンフロー |
| 2 | `openai` | OpenAI アカウント OAuth |
| 3 | `openai-codex` | ChatGPT / Codex サブスクリプション OAuth |
| 4 | `github-copilot` | デバイスコード方式のサブスクリプション OAuth（`isSubscription: true`） |
| 5 | `google-ai-ultra` | **新規（`v1.9.0`–`v1.11.0`）** — **DPoP (Demonstrating Proof-of-Possession)** 暗号鍵バインディング付き OAuth。`@earendil-works/pi-ai/providers/google-ai-ultra` からオプトイン |
| 6 | `openrouter` | PKCE OAuth キー交換 |
| 7 | `radius` | Radius ゲートウェイ OAuth（`loadRadiusOAuth`） |
| 8 | `xai` | xAI OAuth フロー |
| 9 | `kimi-coding` | Kimi For Coding OAuth フロー |
| 10 | `meta` | Meta OAuth フロー |

---

## 段階課金コスト計算: `calculateCost()`・`imageOutput`・`totalFromProvider`

`calculateCost(model, usage)`（`packages/ai/src/models.ts`）は、5 つのトークンバケットにわたってターンごとの USD コストを算出します。

<<< @/snippets/pi-agent/calculate-cost.ts

正確な課金集計のために、`v1.11.0` では次の 2 点が極めて重要です。
1. **ロングコンテキスト価格ティア（`ModelCostTier`）**: `totalInput = usage.input + usage.cacheRead + usage.cacheWrite` がモデルのティア閾値（例：`> 200,000` トークン）を超えると、`calculateCost` は基本レートではなく該当ティアの単価へ切り替えます。
2. **プロバイダ報告額の優先（`totalFromProvider: true`）**: OpenRouter や `pi-messages` のようなゲートウェイは、動的ルーティング割引や `Usage.imageOutput` による画像トークン加算を含めた正確な請求ドル額を返します。この値が存在する場合、Pi は `usage.cost.totalFromProvider = true` を設定し、カタログ推定値で上書きせずにゲートウェイの正確な `total` をそのまま保持します。

---

## リトライと 28 パターンのコンテキスト溢れトリアージ

### 1. リクエスト単位のリトライ（`retryProviderRequest`）
`packages/ai/src/utils/provider-retry.ts` と `packages/ai/src/utils/retry.ts` はすべてのプロバイダ呼び出しをラップします。
- HTTP の `Retry-After` / `retry-after-ms` ヘッダーと、ジッター付き指数バックオフを尊重します。
- 一時的な HTTP ステータス（`408`, `429`, `500`, `502`, `503`, `504`, `529`）やネットワーク切断をリトライし、さらに `v1.11.0` では **`^throttling error:`**（`packages/ai/src/utils/retry.ts:57`）を明示的にマッチさせることで、AWS Bedrock の人間向けフォーマット `ThrottlingException`（`"Throttling error: ..."`）でもターンを中断せずクリーンにリトライします。
- リトライを含めた*すべての*試行で `onResponse` を発火するため、可観測性フックは実際のリトライ・ウォーターフォールを漏れなく把握できます。

### 2. 3 ケースのコンテキスト溢れ検出（`isContextOverflow`）
`packages/ai/src/utils/overflow.ts` は、アシスタント側の失敗に対して通常のエラーやリトライではなく**自動圧縮**（auto-compaction）を起動すべきかどうかを判定します。

1. **除外ゲートを最優先評価（`NON_OVERFLOW_PATTERNS`）**: `/^(Throttling error|Service unavailable):/i`、`/rate limit/i`、`/too many requests/i` を照合します。いずれかに一致した場合は**即座に `false` を返し**、Bedrock の `"Throttling error: Too many tokens..."` が誤って圧縮を起動する事態を完全に防ぎます！
2. **28 種の `OVERFLOW_PATTERNS` + Cerebras のボディ無し 400/413**: Anthropic（`prompt is too long`, `request_too_large`）、OpenAI（`exceeds the context window`）、Bedrock（`input is too long for requested model`）、Google、xAI、Groq、OpenRouter、Together、GitHub Copilot、llama.cpp、LM Studio、MiniMax、Kimi、DS4、Mistral、z.ai、Ollama、DashScope/Qwen、OpenCode Go（`decoded body exceeds N bytes`）、および生の HTTP `413` にわたるトークンウィンドウ上限とバイトサイズ上限を網羅します。
3. **無音溢れ（Silent）と出力長停止（Length-Stop）の検出**:
   - **無音溢れ（z.ai 方式）**: `stopReason === "stop"` なのに `usage.input + usage.cacheRead > contextWindow` となっているケース。
   - **出力長停止溢れ（Xiaomi MiMo 方式）**: `stopReason === "length"`、`usage.output === 0`、かつ `usage.input + usage.cacheRead >= contextWindow * 0.99` のケース。
   - さらに、応答が呼び出し側の意図した出力予算を下回った状態で `length` に達した場合の有界「圧縮してリトライ」判定用に `isRecoverableLength(message, desiredMaxOutput)` も備えます。

---

## モデルカタログ（`packages/ai/catalog/`）

静的なプロバイダメタデータは **`packages/ai/catalog/`** 配下に置かれ、プロバイダごとの型付き `*.models.ts` モジュール（`model-data-generated-at.ts` でタイムスタンプ付与）へコンパイルされます。各エントリは `id`、`api`、`provider`、`contextWindow`、`maxTokens`、`input` モダリティ（`"text" | "image"`）、`reasoning` / `thinkingLevels`、段階課金 `cost`、`promptCache` 対応、プロバイダ `compat` 上書きを宣言しており、起動時にリモートのディスカバリエンドポイントへ問い合わせることなくランタイムの高速起動を維持します。

::: takeaway 核心不変条件
障害トリアージは常に厳格な順序で実行されます。**認証 / 4xx 致命的エラー** vs. **非溢れスロットリング（`NON_OVERFLOW_PATTERNS` → リトライ）** vs. **コンテキスト溢れ（`OVERFLOW_PATTERNS` / 無音 / 出力長 0 → 圧縮してリトライ）**。ステップ 2 と 3 を入れ替えると、一時的な 429 だけで会話履歴が破壊されます。
:::

---

## 対話ラボ: 障害トリアージと段階課金クリフ

すぐ下へスクロールして **`PiOverflowCostLab`**（本章に自動マウント済み）を操作してみてください。Bedrock の `"Throttling error: Too many tokens"` を `NON_OVERFLOW_PATTERNS` に通して検証し、Xiaomi MiMo の出力長 0 溢れを発生させ、さらに入力トークン数を 200K 段階課金クリフの前後でドラッグして挙動を確かめられます！

## Try Breaking This: 壊して確かめる

1. **Bedrock の罠をテストする**: 下のラボで `"Throttling error: Too many tokens, please wait"` を入力し、`NON_OVERFLOW_PATTERNS` が*ある場合*と*ない場合*の挙動を比較してください。
2. **無音溢れ（Silent overflow）の検証**: `stopReason: "stop"`、`input: 180_000`、`cacheRead: 30_000`、`contextWindow: 200_000` の応答を渡してみましょう。なぜ `isContextOverflow` は `input` 単独ではなく `input + cacheRead` をチェックするのでしょうか？
3. **OpenRouter の画像課金**: `usage.cost.totalFromProvider === true` のとき、下流のダッシュボードが `calculateCost()` を上書き再実行して*絶対にいけない*理由は何でしょうか？

**次章**: [Ch 03 · `runLoop`・キュー・並行ツール・`agent_settled` →](/ja/pi-agent/ch03/agent-loop)

> **出典**: `packages/ai/src/env-api-keys.ts`, `packages/ai/src/models.ts`, `packages/ai/src/utils/overflow.ts`, `packages/ai/src/utils/provider-retry.ts`, `packages/ai/src/utils/retry.ts`, `packages/ai/catalog/`.
