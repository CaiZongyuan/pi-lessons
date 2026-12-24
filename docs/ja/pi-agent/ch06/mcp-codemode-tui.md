---
title: "Ch 06 · MCP 2026-07-28・Codemode api()・pi-tui"
---

<div class="section-kicker">PI AGENT · CH 06 · MCP, CODEMODE & TUI</div>

# Ch 06: MCP `2026-07-28`・Codemode `api()`・`pi-tui`

## Watch It Break：大規模接続で現れる 3 つの統合ボトルネック

Mini-Pi を実務の開発インフラ――合計 140 ツールを提供する 6 つの MCP サーバ、複数ステップの API 集約、そして 50,000 行におよぶストリーミング端末セッション――に繋いだ瞬間、3 つの壁が立ちはだかります。

1. **コンテキストの圧迫とステートフル MCP の切断**：140 個の生 MCP JSON Schema を毎プロンプトへそのまま流し込むと、ユーザーが 1 文字も打つ前に 35,000+ 入力トークンを消費してしまいます。さらに従来のステートフルな MCP セッションは、ステートレス HTTP ロードバランサの背後で簡単に切れてしまいます。
2. **ピンポン型のツール遅延**：50 件の GitHub Issue を絞り込んで 3 件にコメントを投稿する処理を個別の LLM ツールターンで行うと、12 行のスクリプト 1 回で済むはずの作業が 53 回の逐次モデル往復に膨れ上がります。
3. **端末 CPU の張り付き**：10 ms ごとに届く SSE トークンのたびに 50,000 行のスクロールバックバッファを再描画し、1,000 行のエディタを毎回折り返し計算し直せば、CPU コアが 100% に張り付きキー入力まで引っかかります。

Pi `v1.11.0` は、責務を明確に分けた 3 つのパッケージでこれらを解決します。`@earendil-works/pi-mcp`（5,430 LOC）、`@earendil-works/pi-codemode`（3,965 LOC）、`@earendil-works/pi-tui`（18,805 LOC）です。

---

## 1. `@earendil-works/pi-mcp`：ステートレス `2026-07-28`・`PipeTransport`・二段階 `/oauth`

| 機能 | `v1.11.0` の仕組み | 解決する課題 |
| --- | --- | --- |
| **ステートレス MCP `2026-07-28`** | ステートフルな `initialize` から **`server/discover`**（`packages/mcp/src/`）へ自動フォールバック | サーバ側のセッション親和性ゼロのまま、サーバレスゲートウェイやロードバランサの背後で安定動作します。 |
| **`PipeTransport`** | 任意の双方向バイトストリーム上で JSON-RPC を送受信（`pi-env` の `openProcess()` にそのまま接続可能） | 追加ポートを開けずに、*リモートの Linux / SSH / Radius マシン上*で stdio MCP サーバを実行できます。 |
| **二段階 `/oauth`（`@earendil-works/pi-mcp/oauth`）** | OAuth ログインを開始（リダイレクト URL + PKCE 状態）とコールバック完了に分離し、カスタム `fetch`（`pi-env` の `connectionFetch()` を含む）に対応 | プライベートな社内 MCP サーバに対するブラウザ / Web / リモート OAuth を可能にします。 |
| **遅延名前空間（`mcp__<server>`）** | `pi.registerPendingNamespace("mcp__<server>", readyPromise)`（`v1.10.0`）と統合 | 起動の遅い MCP サーバをバックグラウンドで接続して起動ブロックを防ぎ、Codemode からの `mcp__<server>` 呼び出しは準備完了まで安全に待機します。 |
| **設定スキーマ（`/config-schema`）** | 専用の `@earendil-works/pi-mcp/config-schema` エントリポイント | `coding-agent` と `Pi Roam` の間で設定バリデーションを共有します。 |

---

## 2. `@earendil-works/pi-codemode`：QuickJS 二重境界・`inlineBudget = 0`・`api()`

140 個のツールスキーマをモデルと往復させる代わりに、**Codemode** は隔離された **QuickJS** ワーカープール上で動く単一のスクリプト実行ツールをモデルに与えます。

- **二重実行境界（Dual Execution Boundary）**：JavaScript のロジック・ループ・フィルタ・一時変数は**完全に QuickJS のプライベートメモリ内**に閉じ込められます（ファイルシステムなし、`process.env` なし、生のネットワークなし）。ホスト側の副作用は、明示的にブリッジされたホストツール（`await tools.github.listIssues(...)`）を `await` する場合に**のみ**発生し、各呼び出しは引き続きホストのスキーマ検証と `beforeToolCall` フックで保護されます。
- **`inlineBudget = 0` + `api()` 発見（`@earendil-works/pi-codemode/discovery`）**：全 MCP ツールの完全な TypeScript 宣言をシステムプロンプトへインライン展開する代わりに（`inlineBudget = 0` によりプロンプトのオーバーヘッドをほぼゼロに抑える）、Codemode は軽量な **`api()`** 発見ヘルパーを公開します。これによりツール説明の体積を約 **1/3** に抑え、モデルは実際に必要な名前空間とシグネチャだけをオンデマンドで確認できます。
- **決定的な `sandbox.start()`**：スクリプトの初期化と非同期ホスト呼び出しの再開を分離することで、永続ランタイム（[Pi Durable](/ja/pi-durable/) と [Pi Roam](/ja/pi-roam/)）は承認ツールの待機中に実行中の QuickJS スクリプトを退避し、ワーカースレッドを終了し、復帰時にジャーナルから決定的にリプレイできます。
- **上限付きワーカープール**：デフォルトで `PI_CODEMODE_MAX_WORKERS = 2` が同時実行する QuickJS ワーカーアイソレート数を制限するため、重いツールスクリプトがホストのイベントループを飢餓状態にすることはありません。
- **Zero-Node サブパス**：`/portable`（ブラウザ / エッジ安全）と `/cloudflare`（Cloudflare Durable Objects サンドボックス）を提供します。

### 対話ラボ：Codemode 二重境界（`LAB 6.4`）

変数と制御フローが QuickJS 内に閉じ込められたまま、ブリッジされた `await tools.*()` 呼び出しだけがホストの権限・フック境界を越える様子を確認してください。

<LiveLab id="6.4" />

---

## 3. `@earendil-works/pi-tui`：キャッシュ付き差分描画・適応ペーシング・OSC 7501/7577

`pi-tui` は、ネイティブのスクロールバックを損なわず、高速なトークンストリーム中でも CPU を焼き尽くすことなく、リッチな対話コーディングセッションをユーザーの端末へ直接描画します。

| 最適化 / プロトコル | `v1.11.0` の実装 | 実測インパクト |
| --- | --- | --- |
| **`readonly string[]` レンダーキャッシュ** | `Component.render()` がキャッシュ済みの不変 `readonly string[]` スライスを返し、`TuiMainScreen` が画面外の行をキャッシュ | 50,000 行の再描画が **57 ms → 8 ms** に短縮され、**~40 MB** のメモリ確保を削減 |
| **適応フレームペーシング `[16ms, 100ms]`** | 直近 5 フレームの描画時間の中央値を `2×` してフレーム間隔を算出し、**`[16ms, 100ms]`** にクランプ | 軽快なときは滑らかな 60 fps、巨大な差分では自動的に 10 fps へ減速し、ストリーミング時の CPU 使用率を半コア未満に抑制 |
| **`Editor` の増分レイアウト** | カーソル移動や編集時に、変更された段落・行だけを再折り返し | 1,000 行プロンプト内でカーソルを上に動かす処理が **365 ms → 0.5 ms** に短縮 |
| **OSC 7501 プログラムステータス** | `packages/tui/src/program-status.ts`：`\x1b]7501;state=...:app=...:kind=...:msg=...\x1b\\` で 6 状態 **`idle \| working \| blocked \| done \| error \| clear`** を通知（`blocked` の種別は `permission \| question \| auth`） | Pi が作業中・承認待ちでブロック中・完了・エラーのいずれかを端末のタブやステータスバーにネイティブ表示（`OSC 7501;?` クエリまたは `PI_PROGRAM_STATUS=1` で検出） |
| **OSC 7577 セッション再開** | 制限フラグ（`--agent-dir`、`--tools`、`--no-extensions`）を保持した不透明な再開トークンを発行 | 対応端末なら中断された Pi セッションを同一の隔離フラグのままシームレスに復元可能 |

::: footgun
`TuiMainScreen` はツール出力から **OSC 133** シェルプロンプトマーカー（`packages/tui/src/tui-main-screen.ts:233`）を明示的に除去します。最近の端末は `OSC 133;A` を新しいシェルプロンプトと解釈するため、アクティブな **OSC 7501** プログラムステータスが途中で消去されてしまうからです。
:::

### 対話ラボ：`TuiMainScreen` vs. `TuiAltScreen` 差分レンダラ（`LAB 6.6`）

メイン画面のスクロールバック描画と代替画面（alt-screen）の全フレーム差分を比較し、全角 CJK / 絵文字行を注入して最小の ANSI デルタパッチを観察しましょう。

<LiveLab id="6.6" />

---

## Try Breaking This：あえて壊して確かめる

1. **QuickJS からの脱出を試す**：`LAB 6.4` で、Codemode スクリプト内から直接 `process.env.ANTHROPIC_API_KEY` や `fs.readFileSync()` の読み取りを試みてください。すべての副作用が明示的な `await tools.*()` ブリッジを通ら*なければならない*のはなぜでしょうか？
2. **Codemode で隠したツールへの直接呼び出し**：`inlineBudget = 0` によって `github_list_issues` がトップレベルのツール宣言から隠され、Codemode `api()` 経由でのみ到達可能になっているとします。もしモデルが直接 `toolCall("github_list_issues")` を幻覚出力した場合、どの `v1.11.0` フックがそのターンを救済しますか？（[Ch 05](/ja/pi-agent/ch05/config-trust-extensions) の `directCallError` を参照してください。）
3. **なぜ適応ペーシングを `[16ms, 100ms]` にクランプするのか？**：上限クランプを外した場合（例：`2000ms`）、あるいは 300 トークン/秒の Groq ストリーム中に下限クランプを `0ms` まで落とした場合、それぞれ何が起きるでしょうか？

**次章**：[Ch 07 · セキュリティ境界・`pi-telemetry` プロデューサ・評価 →](/ja/pi-agent/ch07/security-telemetry)

> **出典**: `packages/mcp/src/`, `packages/codemode/src/discovery.ts`, `packages/tui/src/{tui-main-screen,program-status}.ts`, `packages/coding-agent/src/modes/interactive/program-status-reporter.ts`.
