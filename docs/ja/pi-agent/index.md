---
title: "Pi Agent · 日本語完全版"
outline: false
---

<div class="section-kicker">PI TECHNICAL SERIES · BOOK 01 · v1.11.0</div>

# Pi Agent: Zero to Hero

<div class="book-lede">15 行のストリーム呼び出しから 60 行のツールループ、そして分岐・圧縮・eval 不要スキーマ検証・マイクロ VM 隔離まで——単一プロセス型コーディングエージェントを第一原理から組み立てる。</div>

**Pi Monorepo `v1.11.0`**（コミット `a6f957f279`）の実ソースコードに 100% 準拠しています。全章が **Zero-to-Hero 進行**で構成されています：

1. **Watch It Break** — 実務プロンプト（`"Add tests to src/utils.ts and deploy"`）で素朴な実装が崩れる瞬間を再現します。
2. **The Minimal Fix from Source** — それを根治する `packages/*` の正確なデータ構造・定数・ソースパスを確認します。
3. **Interactive Lab** — ブラウザ上の `<LiveLab>` と `<ManualFigure>` で不変条件を直接操作します。
4. **Try Breaking This** — 次の層へ進む前にエッジケースを検証します。

::: takeaway 核心不変条件
Pi Agent の各層は、1 つ前の単純な実装が実運用で破綻したために生まれた最小解です：`toolUse` にはループが、実行中の割り込みには Steering/Follow-up キューが、80 ターン会話には安全な圧縮カット点が、プロバイダ切替には 2 パス `transformMessages()` が、厳格な CSP には eval 不要の `pi-schema` が必要です。
:::

## Zero-to-Hero 学習ロードマップ（全 8 章 + 11 個の対話ラボ）

| レッスン | トピック | 解決する実運用障害 | 対話ラボ |
| --- | --- | --- | --- |
| [Lesson 0: Zero to Hero](/ja/pi-agent/zero-to-hero) | 60 行の Mini-Pi をゼロから組む | 単発 `stream()` が `toolUse` で停止；素朴な `while` ループが割り込み・溢れ・モデル切替で破綻 | `LAB 3.1`, `2.5`, `6.4` |
| [Ch 01 · アーキテクチャとモノレポ](/ja/pi-agent/ch01/monorepo) | 12 パッケージ構成とプロンプトのライフサイクル | 265,427 行のコードを 4 依存層へ整理し、入力から `agent_settled` までを通し追跡 | — |
| [Ch 02.1 · ストリーミングと Wire API](/ja/pi-agent/ch02/streaming-and-wire-apis) | 11 チャット API・O(n) JSON 解析・モデル切替 | O(n²) 部分 JSON 停滞、他モデル `thinking` ブロック、孤児 `toolCall` ID | `LAB 2.3`, `LAB 2.5` |
| [Ch 02.2 · 認証・コスト・リトライ・カタログ](/ja/pi-agent/ch02/auth-cost-retries) | 段階課金・10 OAuth フロー・28 種の溢れ判定 | Bedrock スロットリングを溢れと誤認する圧縮事故、200K 段階課金クリフ、無音トランケーション | `PiOverflowCostLab` |
| [Ch 03 · `runLoop`・キュー・並行ツール](/ja/pi-agent/ch03/agent-loop) | ネストループ・並行バッチ・`agent_settled` | 途中中止による孤児 `toolCall`、リトライ完了前の UI 早すぎる完了通知 | `LAB 3.1`, `3.2`, `3.7`, `3.8` |
| [Ch 04 · コーディングエージェント中核](/ja/pi-agent/ch04/coding-agent-core) | 10 節プロンプト・8 ツール・JSONL ツリー・圧縮 | キャッシュを壊すプロンプト変更、曖昧一致重複での誤書込、`toolResult` 上での圧縮分割 | `FIG 4.1`, `4.3`, `4.6`, `4.8` |
| [Ch 05 · 設定・信頼・拡張・実行モード](/ja/pi-agent/ch05/config-trust-extensions) | 5 スキーマ・6 段階信頼・35 拡張 API・33 RPC | 非信頼リポの `.pi/` 乗っ取り、fail-open セキュリティフック、非対話 UI ハング | `LAB 5.6`, `LAB 5.9` |
| [Ch 06 · MCP `2026-07-28`・Codemode・TUI](/ja/pi-agent/ch06/mcp-codemode-tui) | ステートレス MCP・QuickJS `api()`・`pi-tui` | 50 個の MCP スキーマによる文脈圧迫、遅い端末再描画、SSH 越しの MCP 配線 | `LAB 6.4`, `LAB 6.6` |
| [Ch 07 · セキュリティ・テレメトリ・評価](/ja/pi-agent/ch07/security-telemetry) | ローカル信頼境界・`pi-telemetry`・9 評価スイート | 不透明な遅延要因、ドキュメントとコードの乖離、インストール追跡撤去 | — |
| [Ch 08 · `pi-schema` と Gondolin 隔離](/ja/pi-agent/ch08/v111-pi-schema-gondolin) | eval 不要コンパイラと 4 層隔離パターン | CSP / `--disallow-code-generation` クラッシュ、プロンプト注入によるホスト鍵奪取 | — |

## ここから始める

- **初めて読む方**：[Lesson 0: 60 行の Mini-Pi から学ぶ Pi Agent v1.11.0](/ja/pi-agent/zero-to-hero) から始めてください。
- **クラッシュ耐性（`SIGKILL`）へ進む**：第 2 巻 [Pi Durable](/ja/pi-durable/) へ。
- **マルチプロセス個人用 OS へ進む**：第 3 巻 [Pi Roam](/ja/pi-roam/) へ。

> **出典**: `packages/ai/`, `packages/agent/`, `packages/coding-agent/`, `packages/schema/`, `packages/mcp/`, `packages/codemode/`, `packages/tui/`, `packages/telemetry/`, `packages/evals/` (`v1.11.0` / `a6f957f279`). [変更履歴](/ja/changelog) · [コントリビュート](/ja/contributing)
