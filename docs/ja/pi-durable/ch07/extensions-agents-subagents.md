---
title: "Ch 07 · 10 フック・pi-schema ツール・ホットリロード・休眠サブエージェント"
---

<div class="section-kicker">PI DURABLE · CH 07 · EXTENSIONS, AGENTS & SUBAGENTS</div>

# Ch 07: 10 フック・`pi-schema` ツール・ホットリロード・休眠サブエージェント

## Watch It Break: 実行中のプラグインのホットリロードとサブエージェントのポーリング

拡張可能なエージェントプラットフォームでよく起きる 2 つの典型的な本番障害を想像してみてください。
1. **プラグインのライブ更新が進行中の実行を壊す**：12 件の会話がターンの途中にある状態で、ツール拡張機能やシステムプロンプトセクションを更新したとします。素朴なサーバはプロセス全体を再起動してストリームを切断するか、進行中の古いタスクのスキーマを黙って書き換えて次のフェーズでクラッシュさせてしまいます。
2. **サブエージェントのポーリング嵐**：親コーディングエージェントが 4 つのサブエージェント（テストランナー、リンター、セキュリティ監査、ドキュメントチェッカーなど）を並列に委譲します。もし親が `while (!done) await sleep(2000)` とループを回していれば、待機中の親すべてがワーカーを占有し続け、無駄な読み取りで SQLite を叩き続けることになります！

Pi Durable `v1.11.0` は、**10 個の合成可能なタスクフック**、**`pi-schema` で検証される型付きツール**、**単一エントリによる `pi.system` 差分記録**、**`registryReader()` によるライブホットリロード**、そして**シグナルで休眠（park）するサブエージェント（`SubmissionSettled`）**によって、これら両方の問題を解決します。

---

## 1. 10 個の Durable フック（`packages/durable/docs/spec.md` §8.3）

拡張機能は `hook(TaskToken, handlers)` でフックを登録します。ディスパッチはタスク名で照合されるため（タスクがリロードされてもフックは維持されます）、コミットラインの外側で拡張機能の登録順に実行され、`api.memo(...)` を通じて永続的な先勝ち（first-writer-wins）決定を記録します。

| # | フック | 合成セマンティクス | 通常例外送出時の挙動 | 追加・更新 |
| --- | --- | --- | --- | --- |
| 1 | **`beforeRequest`** | モデルリクエストコンテキストに対する置換チェーン | 報告して継続 | コア |
| 2 | **`beforeProviderRequest`** | 生のプロバイダリクエストボディに対する置換チェーン | 報告して継続 | **新規（`v1.11.0`）** |
| 3 | **`afterResponse`** | すべてのオブザーバーを実行 | 報告して継続 | コア |
| 4 | **`onYield`** | 最初の `undefined` 以外の結果が優先：継続実行またはタスク生成（`live.run.yield`） | 報告して継続 | 拡張（`v1.6+`） |
| 5 | **`beforeTool`** | 引数の置換チェーン；最初の `{ block }` または `{ sleep }` / `{ wait }` パークが優先 | **Fail-closed：エラーテキスト付きでツールをブロック！** | パークゲート（`v1.6+`） |
| 6 | **`afterTool`** | 結果の置換チェーン（合成エラーを含む**すべて**のツール結果で実行） | 報告して継続 | 拡張（`v1.11`） |
| 7 | **`afterTools`** | すべて実行；要求された `hookTask()` を拡張機能の登録順で連結 | 報告して継続 | サブタスク（`v1.6+`） |
| 8 | **`afterRun`** | すべてのオブザーバーを実行；要求された `hookTask()` は終端状態（terminal）になるまで `pi.live.run.afterRun` をビジー状態に維持 | 報告して継続 | **新規（`v1.6+`）** |
| 9 | **`onRunEnd`** | 読み取り専用のコミット後オブザーバー（`RunEndApi`）；*どのタスクからも呼ばれず*、待機も再実行も行われない | 報告して継続 | **新規（`v1.11.0`）** |
| 10 | **`beforeCompact`** | 最初の決定が優先（圧縮の上書きまたはスキップ） | 報告して継続 | コア |

::: takeaway 核心不変条件
**`beforeTool`** が**唯一の fail-closed フック**である点に注目してください。`beforeTool` のセキュリティゲートが未処理のエラーを送出した場合、Pi Durable は未検証の呼び出しをそのまま実行させるのではなく、エラーテキストを返してツールをブロックします！
:::

---

## 2. `pi-schema` ツール：`output`・`structuredOutput`・`subject`

`defineTool()`（`packages/durable/src/harness/define.ts`）はエンドツーエンドで `@earendil-works/pi-schema` を使用しています（`eval` ゼロ、TypeBox 依存ゼロ）。
- **`parameters`**：`beforeTool` と `execute` の前に、コンパイル済み `pi-schema` クロージャで検証されます。
- **`output` + `structuredOutput`**：ツールは出力スキーマ（`output`）を宣言し、人間向けのテキスト／画像と併せて機械検証済みの **`structuredOutput`** を返せます。不正な `structuredOutput` は下流のコンシューマ（Codemode スクリプトやサブエージェント呼び出し元など）を黙って破損させるのではなく、`onReport({ kind: "extension_error" })` を発行します。
- **`subject(args)`**：ファイルパスやコマンド片など簡潔で読みやすいラベルを計算し、`pi.live.tools[]` や `pi.live.nestedTools[]` に公開することで、UI が意味のある進捗サマリーを即座に表示できるようにします。
- **`wrapTool()` / `wrapSection()`**：ツールやプロンプトセクションをインターセプトするための合成可能なデコレータです。*（落とし穴：ラッパーは独自の `ToolPark` を決して導入してはなりません — 独自にパークするラッパーは `invalid_park` で呼び出しを終了させます！）*

---

## 3. エージェント解決・単一エントリ `pi.system` 差分・`registryReader()` ホットリロード

すべての会話は、フェーズ境界において有効な `Agent`（モデル、ツール、セクション、フック、設定）を決定論的に解決します。

1. **単一エントリ `pi.system` 差分記録**：各 LLM リクエストの前に、`pi.generation` は望ましいセクションおよびツール宣言を、リプレイ済みのトランスクリプト状態と比較します。何も変わっていなければ、新しい `pi.system` エントリは**ゼロ**件しかコミットされません！セクションやツールが変更されていた場合（たとえばプラグインのホットリロード後）、Pi Durable は**コンパクトな位置ベース `pi.system` 差分エントリを 1 件だけ**追記します。これにより、過去のトランスクリプトエントリの不変性とプロンプトキャッシュのヒット率（warm 状態）が保たれます。
2. **`registryReader()` によるホットリロード（`packages/durable/src/harness/registry-reader.ts`）**：リアクティブなレジストリ（Chord v2 の `RegistryValue<RegistrySnapshot>` など）を Durable の `RegistryReader`（`snapshot()` + 同期 `subscribe()`）へ適合させます。
   - 定義が変更された、またはアンインストールされた実行中タスクは `task_outdated`（`missing_task | task_too_old | migration_failed`）を発行し、古い定義のままクリーンに完了するか、互換性のある定義が戻るまでクリーンにブロック状態（`TaskGraphNode.blocked`）で待機します — プロセスの再起動は一切不要です！

### 対話ラボ：4 段階エージェント解決・`pi.system` 差分・ホットリロード（`LAB D.7.3`）

会話の途中で拡張機能のツールやプロンプトセクションを編集し、4 段階のエージェント解決、最小限の位置ベース `pi.system` 差分、およびキャッシュへの影響を観察してみてください。

<LiveLab id="D.7.3" />

---

## 4. 休眠サブエージェントパターン（`SubmissionSettled`）

`v1.11.0` では、サブエージェントへの作業委譲に**ポーリングループも RAM の常時占有も一切不要**です。

1. 親ツールが、所有権付きの子 `ConversationId`（`owner: { taskId }`）を作成（または取得）します。
2. 親が、**`notify: { taskId: parentTaskId, signal: SubmissionSettled, key }`** を指定して子会話への submission を原子的に受理（admit）させます。
3. 親ツールが **`{ kind: "sleep", signals: [{ token: SubmissionSettled, key }] }`**（`ToolPark`）を返します。
4. 親タスクは **`sleeping`** 状態に入ります — Pi Roam や Cloudflare Durable Objects 上で動作している場合、親ワーカーは完全にハイバネート（休止）できます！
5. 子会話の実行が完了（または失敗／中断）すると、ハーネスが親タスクへ `SubmissionSettled` を原子的に配送し、子の最終回答エントリ ID を携えたまま親を即座に継続フェーズへ復帰させます！

---

## Try Breaking This

1. **ラッパーのパーク（休眠）の罠**：`beforeTool` フックを使う代わりに、`wrapTool(bashTool, ...)` を使ってラッパー自身の内部から `{ kind: "sleep" }` を返す承認プロンプトを追加したとしましょう。`define.ts:53` を確認してください。どのエラーによって呼び出しが終了させられますか？
2. **`onRunEnd` vs. `afterRun` の使い分け**：*会話を視覚的にビジー状態（`pi.live.run` が設定された状態）に保ったまま*、後続の永続的な圧縮タスクや要約タスクを起動したい場合、`afterRun` と `onRunEnd` のどちらを使うべきでしょうか？コミット後に fire-and-forget の Webhook 通知を送るだけでよい場合はどうでしょうか？
3. **サブエージェントの中断カスケード**：休眠サブエージェントパターンにおいて、子サブエージェントの実行中に人間が*親*会話の Stop をクリックした場合、所有されている子会話には何が起きますか？

**次章**: [Ch 08 · ウィンドウ化 `watch()`・`ConversationTranscript`・10,000 op 畳み込み →](/ja/pi-durable/ch08/observation-transcript)

> **出典**: `packages/durable/docs/spec.md` (§7–§8), `packages/durable/src/harness/{define,registry-reader,agent,prompt,tool}.ts`.
