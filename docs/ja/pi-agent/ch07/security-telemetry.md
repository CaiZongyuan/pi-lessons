---
title: "Ch 07 · セキュリティ境界・pi-telemetry プロデューサ・評価スイート"
---

<div class="section-kicker">PI AGENT · CH 07 · SECURITY, TELEMETRY & EVALS</div>

# Ch 07: セキュリティ境界、`pi-telemetry` プロデューサと評価スイート

## Watch It Break: 運用上の 3 つの盲点

Pi を実際の開発ワークフローや CI パイプラインに組み込むと、見落としがちな 3 つの障害モードが姿を現します。

1. **誤った信頼前提**：ローカルで動く Pi の `coding-agent` プロセスが、プロンプトインジェクションを受けた `bash` コマンドによる `~/.ssh` や `process.env.OPENAI_API_KEY` の読み取りを防いでくれるとチームが思い込んでしまう。実際には防ぎません——`pi` はあなた自身の OS ユーザー権限で動作するからです！
2. **不透明なレイテンシと無断テレメトリへの警戒**：1 ターンに 19 秒かかったとき、OAuth トークンの更新なのか、プロバイダへの 3 回のリトライなのか、圧縮（compaction）なのか、遅い `rg` スキャンなのか判別できない——それでいてエンタープライズ利用者は、インストール分析を外部へ自動送信（phone home）するツールを拒否します。
3. **ドキュメントのドリフト**：ドキュメントには CLI フラグや拡張フックがこう動くと書かれているのに、コードは 7 回のマイナーリリースを経て進化し、`docs/` を読んだエージェントが古い例に従って破綻します。

Pi `v1.11.0` はこれら 3 つの課題に対し、明示的なローカルセキュリティモデル、ローカルファーストの **`@earendil-works/pi-telemetry`** パイプライン（`v1.7.0` でインストールテレメトリを完全撤去したうえで整備）、そして Docker 化された **9 種の評価検証スイート** で正面から応えます。

---

## 1. ローカルユーザー単位のセキュリティ境界

Pi の脅威モデルは、見かけだけの防御ではなく意図的に正直な設計をとっています。

- **デフォルトの境界 ＝ ローカル OS ユーザー**：プロジェクトを信頼してワークステーション上で `pi` をネイティブ実行すると、`bash`、`powershell`、`read`、`write`、`edit`、および信頼済みプロジェクト拡張機能は、あなたとまったく同じ OS ユーザー権限と環境変数で実行されます。
- **プロジェクト信頼ラダー（Project Trust Ladder）が *実際に* 守る範囲**：*未信頼*のリポジトリを開いた場合、明示的に承認するまで `.pi/extensions/`、`.pi/packages/`、およびプロジェクトの `.pi/settings.json` による上書きの自動実行をブロックします（[Ch 05](/ja/pi-agent/ch05/config-trust-extensions)）。
- **ハードな隔離が必要な場合**：場当たり的なホスト側コマンド拒否リスト（denylist）に頼ってはいけません。プロセス全体またはツールを本物のコンテナ／VM 内に隔離してください。[Ch 08](/ja/pi-agent/ch08/v111-pi-schema-gondolin) の **4 つの公式コンテナ化・Gondolin パターン**を参照するか、**Pi Roam** の Server Secrets Vault ＋ 隔離された 55 MiB セッションワーカーを利用してください（[第 3 巻 · Pi Roam](/ja/pi-roam/)）。

---

## 2. `ClientIdentity` + `PI_ATTRIBUTION`（`v1.7.0` でインストールテレメトリを完全撤去）

**`v1.7.0`** で、Pi は**インストール／更新時の外部送信テレメトリを完全に削除**しました。`enableInstallTelemetry` 設定と `PI_TELEMETRY` 環境変数は、どちらもコードベースから一掃されています。

その代わりに、外向き HTTP のクライアント識別とローカル可観測性（observability）がきれいに分離されました。

1. **明示的なリクエスト帰属（`ClientIdentity` + `PI_ATTRIBUTION`）**：
   `packages/ai/src/utils/identity.ts` で定義され、`packages/agent/src/agent-loop.ts:40` でデフォルト値が設定されています。

<<< @/snippets/pi-agent/default-identity.ts

   旧来の `getPiUserAgent()` を置き換える仕組みです。呼び出し元や下流アプリは `ClientIdentity` をフィールド単位（`client`、`attribution`）で上書きできるため、モデルプロバイダにはクリーンで明示的な `User-Agent` / attribution ヘッダだけが渡されます——裏で勝手に飛ぶ ping は一切ありません。

2. **実プロデューサを備えた `pi-telemetry`（`@earendil-works/pi-telemetry`、1,473 LOC）**：
   - ほとんど空のコントラクトだけだった初期の `v1.0.4` とは異なり、`v1.11.0` では `pi-ai` と `pi-durable` の双方にスキーマ型付きの稼働プロデューサが同梱されています。
     - **`AI_TELEMETRY_SCHEMA`**（`packages/ai`）：プロバイダリクエスト、リトライ試行（`onResponse`）、ストリーミング TTFT／所要時間（`durationMs`）、トークン使用量、コスト帰属の Span とメトリクス。
     - **`DURABLE_TELEMETRY_SCHEMA`**（`packages/durable/src/harness/telemetry.ts`）：原子コミット、グループコミットバッチ、タスクフェーズ遷移、スリープ／シグナル起床、圧縮競合（compaction races）の Span。
   - **コンテキスト伝播・Span Links・`TelemetryStore`・`renderTrace()`**：
     - 非同期境界やプロセス境界をまたいで（さらに永続タスクの再起動をまたいでも！）`TelemetryCarrier` を伝播します。
     - **`TelemetryStore`** は Span とメトリクスをローカルにバッファリングし（Chord / Roam では `maxQueuedSpans = 10_000` の `@earendil-works/chord/telemetry-sqlite` がバックエンドを担当）、**`renderTrace()`**（`@earendil-works/pi-telemetry/render`）は外部 SaaS コレクタを必要とせず、端末や診断画面の中にウォーターフォール型フレームグラフを直接描画します。

::: doc-gap ドキュメント ≠ コード注記（v1.11.0 確認済み）
`packages/telemetry/README.md` は `AI_TELEMETRY_SCHEMA` と `DURABLE_TELEMETRY_SCHEMA` を記載するよう更新されましたが、README 本文には実在しない定数 `AGENT_TELEMETRY_SCHEMAS` への消し忘れの言及がまだ残っています。必ず `@earendil-works/pi-ai` から `AI_TELEMETRY_SCHEMA` を、`@earendil-works/pi-durable` から `DURABLE_TELEMETRY_SCHEMA` をインポートしてください。
:::

---

## 3. `@earendil-works/pi-evals`：3 つの Host Eval ＋ 6 つの Docs Eval

Pi は、決定論的なローカルモックサーバ（`acme-server.ts`）に対して**隔離された Docker コンテナ内で本物の Pi エージェントを実行**し（`packages/evals/docker/Dockerfile`）、その出力を自動採点することで自己検証を行います。

| カテゴリ | 対象評価スイート（`packages/evals/evals/`） | 検証内容 |
| --- | --- | --- |
| **3 つの Host Eval** | `smoke.eval.ts`, `codemode-tools.eval.ts`, `documentation-audit.eval.ts` | エンドツーエンドのツールループ実行、30 以上のカタログフィクスチャ（`lab/catalog/*.json` & `lab/scenarios/*.ts`）にわたる Codemode `api()` 発見と QuickJS スクリプト精度、および自動ドキュメント対コード監査 |
| **6 つの Docs Eval** | `custom-provider.docs.eval.ts`, `extensions.docs.eval.ts`, `models.docs.eval.ts`, `openai-provider.docs.eval.ts`, `prompt-templates.docs.eval.ts`, `tui.docs.eval.ts` | まっさらな Pi エージェントに公式の `docs/*.md` ガイド*だけ*を渡し、動作するカスタムプロバイダ・拡張機能・モデル設定・OpenAI 互換アダプタ・プロンプトテンプレート・TUI コンポーネントの構築を課す——必須の import や API の細部がドキュメントから抜けていれば評価が失敗する！ |

::: takeaway 核心不変条件
Docs Eval はドキュメントを実行可能な仕様として扱います。クリーンなコンテナ内で `docs/extensions.md` を読んだエージェントが、コンパイルが通りテストにも合格する拡張機能を最初の試行で構築できない場合、それはドキュメント側のバグです。
:::

---

## Try Breaking This

1. **遅いターンをローカルでトレースする**：429 リトライと圧縮（compaction）が発生するセッションに `TelemetryStore` + `renderTrace()` を接続してみてください。リトライされた `pi-ai` リクエストを親の `AgentSession` ターンに結び付けているのはどの Span Links ですか？
2. **脅威モデルを監査する**：シェルに `ANTHROPIC_API_KEY` を export した状態で、未信頼コードを含むリポジトリ上で `pi` を動かすとします。`bash` でテストを実行できるようにそのプロジェクトを信頼した場合、悪意あるテストコードは `process.env.ANTHROPIC_API_KEY` を読み取れるでしょうか？（答えが「はい、そしてそれを防ぎたい」なら、そのまま [Ch 08](/ja/pi-agent/ch08/v111-pi-schema-gondolin) へ進んでください！）
3. **なぜ `docs/` 評価を Docker 内に閉じ込めるのか？**：クリーンなコンテナイメージではなく、ホストの `~/.pi/agent/settings.json` やキャッシュ済み `node_modules` を `tui.docs.eval.ts` の実行が誤って読み込んでしまった場合、何が起きるか考えてみてください。

**次へ**：[Ch 08 · `pi-schema` eval 不要コンパイラと Gondolin 隔離 →](/ja/pi-agent/ch08/v111-pi-schema-gondolin)

> **出典**: `packages/ai/src/utils/identity.ts`, `packages/telemetry/src/`, `packages/durable/src/harness/telemetry.ts`, `packages/evals/evals/`, `packages/coding-agent/CHANGELOG.md` (v1.7.0).
