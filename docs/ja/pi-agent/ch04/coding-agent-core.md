---
title: "Ch 04 · 10 セクション構成のシステムプロンプト、8 つの内蔵ツール、JSONL ツリーと圧縮"
---

<div class="section-kicker">PI AGENT · CH 04 · CODING AGENT CORE</div>

# Ch 04: 10 セクション構成のシステムプロンプト、8 つの内蔵ツール、JSONL ツリーと圧縮

## 壊れる瞬間を見る：コーディングエージェントの 4 大障害モード

どれほど堅牢な `runLoop`（[Ch 03](/ja/pi-agent/ch03/agent-loop)）があっても、素朴な実装のエージェントは次の 4 つの実運用シナリオであっという間に破綻します。

1. **プロンプトキャッシュのスラッシング**: スキルやツールが変わるたびに 1 本の平坦な `systemPrompt` 文字列を書き換えると、毎ターン Anthropic/OpenAI のプロンプトキャッシュが 100% 無効化されます。
2. **サイレントなファイル破損と Windows での切り詰め**: `str.replace()` は最初の 1 箇所しか一致させず（30 行下に曲がり引用符の双子が存在しても気づかない）、`rg` はユーザーの `RIPGREP_CONFIG_PATH` フラグを拾って JSON パースを壊し、Windows Git Bash は `argv` 経由で渡された 8 KB 超のシェルコマンドを切り詰めます。
3. **破壊的なアンドゥ**: 平坦な `messages.json` 配列を上書きする方式では分岐が不可能です。失敗したデプロイから巻き戻した瞬間、以前のブランチは永久に失われます。
4. **ツール実行途中の圧縮分割**: `toolResult` の直前で会話履歴を切断すると、要約側にアシスタントの `toolCall` が宙ぶらりんになり、保持されたメッセージ側に孤立した `toolResult` が残るため、次のターンで即座に HTTP 400 を引き起こします。

`packages/coding-agent/src/core/` は、決定論的な追記専用（append-only）データ構造によってこれら 4 つすべてを解決します。

---

## 1. 10 セクション構成のシステムプロンプト（`<model>` を含む）

Pi `v1.11.0` のシステムプロンプトは 1 本の巨大な文字列**ではなく**、`buildSystemPromptSections()`（`packages/coding-agent/src/core/system-prompt.ts:138`）が構築する**名前付きセクションの順序付きマップ**（`SystemPromptSections = Record<string, string>`）です。`preamble` はタグなしのテキストとして出力され、その他のすべてのセクションは `<name>\n...\n</name>` で囲まれるため、後続ターンでは過去のメッセージを書き換えることなく、個々のセクションだけを差分抽出してパッチ適用できます。

| 順序 | セクションキー | 既定プロンプトに含まれるか | 省略条件 / `v1.11.0` 固有の挙動 |
| --- | --- | --- | --- |
| 1 | `preamble` | はい（6 個中 1 個目） | タグなし。`SYSTEM.md` または `--system-prompt` によってそのまま置換され、その場合セクション 2–4 も省略される。 |
| 2 | `tools` | はい（6 個中 2 個目） | 既定プロンプトのみ。非表示ではない宣言済みツールを `- name: promptSnippet` 形式で列挙（なければ `(none)`）。 |
| 3 | `rules` | はい（6 個中 3 個目） | 既定プロンプトのみ。`buildRules()` から得られる重複排除済みルール（`bash` / `powershell` / `grep` / `find` / `ls` に応じて適応）。 |
| 4 | `docs` | はい（6 個中 4 個目） | 既定プロンプトのみ。`README`、`docs/`、`examples/` へのポインタ。Pi 自身について尋ねられたときだけ読む。 |
| 5 | `addendum` | 任意 | `APPEND_SYSTEM.md` / `--append-system-prompt` 由来。空の場合は省略。 |
| 6 | `project_context` | 任意 | `AGENTS.md` / `CLAUDE.md` ファイルを `<project_instructions path="...">` でラップ。空の場合は省略。 |
| 7 | `skills` | 任意 | `read` または `bash` が選択されており（Codemode の背後に隠れて `"indirect"` になっている場合も含む）、かつスキルが存在するときのみ含まれる。 |
| 8 | `model` | **はい（6 個中 5 個目・新規！）** | `You are powered by the model ${name} (id: ${id}, provider: ${provider}).` を出力。モデル切替にも追従！Qwen4 のようなモデルが自身の名前を与えられないと推論量が大幅に低下するため追加された。 |
| 9 | `cwd` | はい（6 個中 6 個目） | 常に `/` 区切りで出力。プレフィックスキャッシュを安定させるため、現在時刻・日付は意図的に省略！ |
| 10 | `<custom>` | 任意 | `systemPromptOptions.sections` 経由の拡張セクション。`/^[a-z][a-z0-9_-]*$/` に一致する必要がある（`preamble` は不可）。 |

セッション途中でいずれかのセクションが変化すると（たとえばモデル切替で `<model>` が更新される、あるいは MCP サーバーのロードで `<tools>` が更新されるなど）、`diffSystemPromptSections(prev, cur)` は新しい `SystemMessage` の中で**セクションパッチ**（更新時は `{ sectionName: fullNewText }`、削除時は `{ sectionName: null }`）を送出し、過去のメッセージを決して書き換えません。

<ManualFigure id="4.1" />

---

## 2. 8 つの内蔵ツールと `edit` の 6 ゲートアルゴリズム

`packages/coding-agent/src/core/tools/index.ts` には **8 つの内蔵ツール**が同梱されています（`createCodingTools()` はデフォルトで `read`、`bash`、`edit`、`write` の 4 つを有効化、`createReadOnlyTools()` は `read`、`grep`、`find`、`ls` を選択、さらに Windows ネイティブの `powershell` を含む）。

| ツール | ソース | `v1.11.0` の主要な設計不変条件 |
| --- | --- | --- |
| `read` | `tools/read.ts` | **ストリーミングチャンクリーダー**（ストリーム可能な `offset`/`limit` 範囲に `ops.createReadStream` を使用）により巨大ファイルを RAM に丸ごとバッファリングしない。画像を自動検出しリサイズする。 |
| `bash` | `tools/bash.ts` | `commandTransport: "env"` をサポート。Windows Git Bash では **`PI_BASH_COMMAND`** 環境変数経由でスクリプトを渡し（`v1.8.0`）、8 KB 超の `argv` 切り詰めと改行破損を解消。 |
| `powershell` | `tools/powershell.ts` | Windows ホスト向けのネイティブ PowerShell 実行（`createPowerShellToolDefinition`）。 |
| `grep` | `tools/grep.ts` | **`rg --no-config --json --line-number --color=never --hidden`** を呼び出し、ユーザーの `RIPGREP_CONFIG_PATH` がツール契約フラグを破壊できないようにする。 |
| `find` / `ls` | `tools/find.ts`, `tools/ls.ts` | 上限付きかつ `.gitignore` 対応のファイル探索。決定論的な切り詰めメタデータを返す。 |
| `write` | `tools/write.ts` | 実パス（realpath）ごとに `file-mutation-queue.ts` で直列化し、並列ツール呼び出しが同一ファイルで競合しないようにする。 |
| `edit` | `tools/edit.ts`, `edit-diff.ts` | **6 ゲートアルゴリズム**（下記）＋ **`widenReplacementsToLines()`** ＋ 実ファイルパスの**先頭 `@` を保持**（先頭 `@` を剥がすのは CLI の `@file` 引数のみとし、`@types` / `@scope` の破損を防止）。 |

### なぜ `edit` に 6 ゲートと `widenReplacementsToLines()` が必要なのか

`edit` はすべての変更を実パス単位のキュー（`file-mutation-queue.ts`）の背後で実行し、**すべての編集を元ファイルに対して** 6 つの連続ゲートで検証します。
1. **読込と BOM/LF 正規化**: UTF-8 BOM を除去し、CRLF か LF かを判定し、空の `oldText` を拒否します。
2. **完全一致優先・曖昧一致フォールバック**: 各編集についてまず完全一致を試し、1 件でも外れたら `normalizeForFuzzyMatch()`（NFKC、行末空白除去、スマートクォート → ASCII、Unicode ダッシュ → `-`、特殊空白 → 半角スペース）でバッチ全体を正規化します。
3. **曖昧空間での一意性チェック**: 完全一致で 1 件ヒットしても、曖昧空間で一意性を再検証します。これにより、別行にあるスマートクォート違いの双子がサイレントに見逃されるのを防ぎます！
4. **ソートと重複拒否**: スパンをオフセット順に並べ、重なり合う範囲を拒否します（`edits[i] and edits[j] overlap`）。
5. **無変更（no-op）拒否と `widenReplacementsToLines()`**: 曖昧一致経路では、`widenReplacementsToLines()` が各置換対象を実際に触れる行だけに厳密に拡張し、非対象行の元のバイト列・書式をそのまま保ちながら対象行のみを書き換えます。結果がバイト単位で同一になる無変更（no-op）は拒否します。
6. **単一のアトミック書き込み経路**: BOM と行ごとの元の改行コードを復元（`applyReplacementsToOriginal`）し、ディスクへ 1 回だけ書き込み、前後 4 行のコンテキストを含む unified diff を返します。

<ManualFigure id="4.3" />

---

## 3. 追記専用 JSONL ツリーと `SessionManager.open()` のスコープ制御

すべてのセッションファイル（`~/.pi/agent/sessions/.../*.jsonl`）は**追記専用ツリー**であり、1 行目は `session` ヘッダ（version 3、ツリーノードでは**ない**）、2 行目以降の各行は `{ id, parentId, type, ... }` を持ちます。

- **分岐は履歴を書き換えない**: `branch(entryId)` を呼んでも、移動するのはメモリ上の `leaf` ポインタだけです。ディスク上の既存行は不変のまま保たれます。
- **再オープン時は最後に追記された行を決定論的に選択**: 再オープン時に `_buildIndex()` がファイル順に走査して最後のエントリをアクティブな葉に設定し、`parentId` リンクを `leaf → root` へ辿ってアクティブなコンテキストパスを再構築します（`buildSessionProjection()`）。
- **スコープ付きの `SessionManager.open(path, sessionDir?, cwdOverride?)`**: セッションを再オープンする際、永続化ディレクトリ（`sessionDir`）と作業ディレクトリの上書き（`cwdOverride`）を明示的にスコープ指定することで、インポートまたは再開されたツリーが誤ったワークスペースフォルダに漏れ出すのを防ぎます。

<ManualFigure id="4.6" />

---

## 4. 圧縮のカット点、`turnPrefixMessages`、そして `notices.compactionCosts`

投影されたコンテキストのトークン数が `contextWindow - reserveTokens` に近づくと（または `isContextOverflow()` がリカバリを発火すると）、`packages/coding-agent/src/core/compaction/compaction.ts` は **`compaction` エントリを 1 件追記する**ことで古い履歴を圧縮します。ここでも過去の JSONL 行は一切書き換えません。

1. **後方からのトークン走査**: 最新エントリから後ろ向きにトークンを数え、`keepRecentTokens` 分を逐語のまま保持します。
2. **有効なカット点へのアライメント（`findProjectedCutPoint`）**: **カット点が `toolResult` 上に落ちることは絶対にありません！** 候補が `toolResult` に当たった場合、カット点は次の有効な `user` または `assistant` の境界へ前方にスライドし、`toolCall` と `toolResult` が必ず同じ側に収まるようにします。
3. **分割ターンの接頭辞要約（`turnPrefixMessages`）**: 1 つの巨大なエージェントターンが `keepRecentTokens` より多くのトークンを占める場合、カット点はターン途中（`assistant` メッセージ上）に着地します。そのターンの `user` プロンプトからカット点までのメッセージは **`turnPrefixMessages`** となり、古い履歴（`≤ 0.8 × reserveTokens`、既定 13,107）とは別の専用呼び出し（`≤ 0.5 × reserveTokens`、既定 8,192）で要約されます。
4. **完全なシステムプロンプトのスナップショットとコスト可視化**: 追記される `compaction` エントリは `{ summary, firstKeptEntryId, systemMessage }` を保持します（投影時にカット前の古いシステムメッセージを置き換えます）。`v1.6.1+` では `notices.compactionCosts` を設定すると、圧縮用 LLM 呼び出しの正確なドル金額とトークンコストが UI に直接表示されます。

<ManualFigure id="4.8" />

---

## 実際に壊して試してみよう

1. **曖昧重複の落とし穴をテストする**: 上の `FIG. 4.3` で、*「完全一致は一意だが曖昧一致で重複」* プリセットを選択してみてください。完全一致の文字列検索ではちょうど 1 箇所しかヒットしていないのに、なぜ `edit` は書き込みを拒否するのでしょうか？
2. **追記せずに分岐する**: `FIG. 4.6` で `branch(u1)` と `reopen`（セッションを再オープン）を切り替えてみてください。`branch(u1)` を呼んだあと新しいメッセージを送信*せず*にすぐ Pi を終了した場合、ファイルを開き直すとどの葉ノードがアクティブになるでしょうか？
3. **圧縮スライダーを `T`（`toolResult`）の上にドラッグする**: `FIG. 4.8` で候補カット位置を緑色の `T` エントリにスライドしてみてください。ハサミがどのように前方へジャンプするか、そして `turnPrefixMessages` が現れる条件と空のままになる条件を確認しましょう。

**次章**: [Ch 05 · 設定スキーマ、信頼ラダー、35 メソッド拡張機能と実行モード →](/ja/pi-agent/ch05/config-trust-extensions)

> **出典**: `packages/coding-agent/src/core/system-prompt.ts`, `packages/coding-agent/src/core/tools/{index,read,bash,grep,edit,edit-diff,path-utils}.ts`, `packages/coding-agent/src/core/session-manager.ts`, `packages/coding-agent/src/core/compaction/compaction.ts`.
