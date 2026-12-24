---
title: "Things 層、Rule (c) vs here: true と World エンジン"
---

<div class="section-kicker">PI ROAM / CH 03 · THINGS & WORLD ENGINE</div>

# Things 層、Rule (c) vs `here: true` と World エンジン

---

44 個のプラグインが互換性のない 44 通りの継承階層と ACL テーブルを独自実装する代わりに、Pi Roam は統一された **Things 層**（`apps/roam/src/things/`、コア Facet `pi.things` が提供）を構築し、Chord コミットへ直接組み込まれたインメモリ・ゼロ SQL の認可エンジン **`World`** と対にしています。

## 1. ワークスペース木・継承／上書き・共同編集テキスト

- **Workspace（ワークスペース）**: `PI_WORKSPACE`（保存名 `"Root"`、`src/things/names.ts` により **`Global`** として表示）を根とする木構造であり、典型的には `Global → Project (pi.coding.project) → Session (pi.sessions.session)` となります。ワークスペース種別は `leaf: true`（子を持たない）、`agent: true`（自律エージェントをホストする）、および `making`（ワークスペースと同一コミット内で `fixed` または `starter` の Thing を原子的に作成する）を宣言できます。
- **Thing・Kind・Interface**: すべてのエンティティは 1 つのワークスペースと 1 つの `Kind`（`<plugin>Plugin.thing`）に属します。複数の Kind が共通の `Interface`（`Machine`、`ModelProvider`、`AgentTools`、`Vault`）を実装でき、これにより自動プラグインディスカバリが可能になります。

祖先ワークスペースからの下向き継承フローは、**`apps/roam/src/things/rules.ts:88-105`** の **`accessHere`** によって評価されます。

| モード／プロパティ | 解決セマンティクス | 例 |
| --- | --- | --- |
| **Additive**（デフォルト） | ワークスペースごとに複数インスタンスを持てる。`hideThing` で明示的に非表示にしない限り、祖先の全 Thing が下位へ流れる | Markdown ドキュメント、プロンプト指示、ログイン情報 |
| **Override（`override: true`）** | ワークスペースごとに最大 1 インスタンス。最も近い非表示でないインスタンスが優先される。**重要ルール**：祖先の Override Thing を明示的に非表示にすると、このワークスペースおよび配下では**その Kind 自体が無効化**され、さらに上位の祖先へフォールバック**しない** | `pi.tools.coding`、`AGENTS.md`、スキル、セッション既定値 |
| **Quiet Place（`showsThings: false`）** | 祖先から通常継承される Thing を遮断する | 隔離プロジェクト、ゲストサンドボックス |
| **Locked Seed（`policy.value` + `lock: true`）** | 管理者の Device Policy シード。**あらゆる `hideThing` スイッチと Quiet Place を貫通する** | エンタープライズ監査ツール、ロックされたモデルポリシー |

再利用可能なライフサイクルパターンが定型テーブルを不要にします。**`seed`**（`Global` 上のシングルトン）、**`keyed`**（`thingIdFor` による決定論的 UUIDv5 で再作成エンティティへ参照を再結合）、**`kept`**（`kept.ts` / `keep-from-file.ts` で設定世代フェンスを用いて `pi.json`/`mcp.json` などのディスクファイルと同期）、および **`thingValue`**（専用 SQLite テーブル不要のバージョン付き JSON ドキュメント）です。

人間とエージェントのドキュメント同時編集（`plugins/markdown-documents`）向けに、Things 層は CRDT 系譜の共有テキストエンジン **`TextServer`** を搭載しています。トゥームストーンのオーバーヘッドが **`25% + 16 KiB`** を超えると自動で**折りたたみ**（fold）を実行し（`KEEP_MEMBERS = 1024` を保持）、編集に追従して移動する **`TextAnchor`** を維持することで、インラインコメントが編集を跨いでもピン留めされたままになります。

## 2. Party・ロール階梯・Rule (c) vs `here: true`・一時昇格

Party には `{ kind: "person" }`、`{ kind: "group" }`、および **`{ kind: "agent", session }`** の 3 形態があり、各セッションのエージェントを 5 段階のロール階梯（`src/things/role-at.ts`、`rung-table.ts`、`thing-rung.ts`）上の第一級プリンシパルとして位置づけています。

```text
none  <  viewer  <  participant  <  editor  <  admin
```

ロールは下位へ継承されますが、ワークスペースが **`Private`** に設定されている場合は **`admin` を除くすべての継承ロールが遮断**されます。

### Rule (c) (`thing-rung.ts:41-50`) vs `here: true` (`rules.ts:147-156`)

任意の Party が**子孫**ワークスペースを経由して**祖先**ワークスペースの Thing にアクセスするとき（例：`Session` 内から `Project` や `Global` の Thing に到達するとき）、正確な有効権限は次の 2 つの関数によって決定されます。

1. **Rule (c) — `thingRole`（`apps/roam/src/things/thing-rung.ts:41-50`）**:

<<< @/snippets/pi-roam/rule-c.ts

   Rule (c) は、祖先の Thing に対する**子孫側の `Editor`**（人間またはセッションエージェント）を **`Participant`** に上限キャップします（その Party が祖先自身ですでに保持しているより高い `home.role` や、明示的な Elevation による権限は維持されます）。セッションのエージェントは自セッションの `Editor` であるためセッション成果物を自由に編集できる一方、`Project`/`Global` のドキュメントや設定に対しては自動的に `Participant` へ下がります。サブプロジェクトのみ `Editor` を付与された共同作業者にもまったく同じ安全装置が適用されます。
2. **`here: true` Tick — `ticksThrough`（`apps/roam/src/things/rules.ts:147-156`）**:
   一部の機能では、キャップ後の祖先ロールではなく、呼び出し元が**子孫ワークスペースで持つ未キャップのロール**を反映すべきです。代表的なペアは `Machine`（`plugins/environments/contract.ts:41-48`）に定義されています。
   - **`Machine.use`**: `{ for: "people", atLeast: editor, here: true }` — `Project` や `Session` で `Editor` である人間は、Rule (c) によりマシン Thing 自体では `Participant` にキャップされていても、`Global` に登録されたマシンを引き続き**使用**（端末起動・コマンド実行）できます。
   - **`Machine.work`**: `{ for: "agents", atLeast: viewer }` — エージェントが継承マシン上で作業するには `Viewer` だけで足りるため、`here: true` は不要です。
   （Thing に対する Party の解決済みロールが `none` である場合、`here: true` Tick も権限を一切付与しません。）
3. **一時昇格（Temporary Elevations、`src/things/elevations.ts:53-57`）**:
   エージェントが正当に祖先設定を変更したりプラグインをインストールしたりする必要があるときは、**`pi__things__workspace__ask_elevation`** を呼び出します。人間が承認すると、一時的な `Admin` が付与されます（期限付き、または Take back で取り消し可能）。**自動封じ込め**：`elevations.ts:53-57` が**エージェント**（`party.kind === "agent"`）に対し自セッションの外／上位への昇格を付与すると、`closeOutside(...)` が同一トランザクション内でそのセッションを原子的に **`Private`** へ設定し、他の共同作業者が昇格済みエージェントに便乗できないようにします。

## 3. `World` エンジン：ゼロ SQL 許可判定とゼロ存在オラクル

`ThingsStore`（`src/things/store.ts`）は全 Things テーブルの**唯一のライター**であり、すべての変更を Chord の同期 **`tx.check`** 内の `guarded(...)` で包むことで、認可・Device Policy ロック（`checkLocks`）・SQLite 書き込みを 1 つの原子的な決定として実行します。

**`World`**（`src/things/world.ts`、`caches.ts`、`world-views.ts`）は `self.subscribeCommit` にフックし、読み取り遅延ゼロで派生インメモリ索引を維持します。
- **アクティブ行専用キャッシュ**: `where: { archivedAt: 0 }` の行のみを常駐させます。
- **選択的メモ化**: 非リーフコンテナと現在観測中のワークスペースについて `WorkspaceAccess` をキャッシュし、メモリ使用量を抑えるためアイドル状態のリーフセッションは意図的にスキップします。
- **ゼロ SQL 許可判定（`Gives`）**: `{ workspace, callerKey }` の付与情報を **SQL クエリ 0 回**で各 Kind の `admitThing` へ直接供給します。
- **ゼロ存在オラクル（Zero Existence Oracle）**: 不在の Thing、非表示の Thing、権限不足の Thing はすべて**まったく同じ `denied`** を返し、ID 列挙を排除します。
- **クラッシュ安全な削除と `RunningCalls` 再実行（`removal.ts`、`calls.ts`）**: 永久削除は行を原子的に切り離し、永続クリーンアップジョブ（`pi.things.retire`、`remove`、`gone`、`sign-out`）をスケジュールします。削除時点で並行 RPC がまだ進行中の可能性があるため、`RunningCalls` が実行中呼び出しを追跡し、**それらが排出された後に `deleted`/`workspaceGone` クリーンアップフックを再実行**して、遅延書き込みによる削除データの復活を防ぎます。

<LiveLab id="R.2" />

> **次章:** [第 4 章: セッション・Harness・Code Mode・サブエージェント・検索 →](/ja/pi-roam/ch04/sessions-harness-codemode)

> **出典**: `apps/roam/src/things/rules.ts`, `thing-rung.ts`, `role-at.ts`, `elevations.ts`, `world.ts`, `store.ts`, `calls.ts`, `kept.ts`, `plugins/environments/contract.ts`
