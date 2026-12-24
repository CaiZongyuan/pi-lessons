---
title: "Ch 08 · pi-schema eval 不要コンパイラと Gondolin 隔離"
---

<div class="section-kicker">PI AGENT · CH 08 · v1.11.0 SCHEMA & ISOLATION</div>

# Ch 08: `pi-schema` eval 不要コンパイラと Gondolin 隔離

## Watch It Break: `v1.5.0`–`v1.11.0` の全面刷新を迫った 2 つの実運用の壁

実際の本番デプロイにおいて、まったく性質の異なる 2 つの壁が Pi `v1.0.4` を打ち砕きました。

1. **`eval()` / CSP の壁**：従来の JSON Schema バリデータ（Ajv や TypeBox `TypeCompiler`）は、`new Function(...)` を使ってスキーマをコンパイルします。Pi を Cloudflare Workers や厳格な CSP を敷いたブラウザ拡張、あるいは `--disallow-code-generation-from-strings` 付きで起動した Node に配備した瞬間、`EvalError: Code generation from strings disallowed for this context` で即座にクラッシュします。さらに厄介なことに、信頼できない外部 MCP サーバが未解決のダングリング `$ref` を 1 つ送ってくるだけで、ツール登録そのものが丸ごとクラッシュしていました。
2. **ホスト OS サンドボックスの幻想**：Pi `v1.0.4` はホスト OS のサンドボックス機構（Seatbelt / Bubblewrap）上に組んだ `examples/extensions/sandbox/` を同梱していました。しかし実運用では Linux ディストリビューションの差異や macOS アップデートのたびに OS 固有ポリシープロファイルが頻繁に壊れ、さらに悪いことに、実際には保護されていないシェルの API キーが守られているかのような誤った安心感をユーザーに与えてしまっていました。

`v1.5.0`–`v1.11.0` で、Pi はこの両方を **`@earendil-works/pi-schema`** と **きれいに階層化された 4 つのコンテナ／マイクロ VM 隔離パターン**（**Gondolin `0.14.0`** を含む）へと置き換えました。

---

## 1. `@earendil-works/pi-schema`: 依存ゼロ・eval 不要のクロージャコンパイラ

`packages/schema/`（`4,307` LOC）は、JSON Schema Draft 2020-12 および Draft 7 を**ネストされた純粋な JavaScript クロージャ**へとコンパイルします——`eval` ゼロ、`new Function` ゼロ、**ランタイム依存ゼロ**、それでいてサイズはわずか **8.5 KB（gzip 圧縮時）** です。

### 主要メトリクスと仕様準拠（`v1.11.0`）

| 指標 | 実測値 | 技術詳細 |
| --- | --- | --- |
| バンドルサイズと依存関係 | **8.5 KB gzip · ランタイム依存 0** | Node・ブラウザ・QuickJS・Cloudflare Workers でそのまま動作 |
| JSON-Schema-Test-Suite | コアテスト **2,222 / 2,223** 通過 | Draft 2020-12: `1,297/1,298`；Draft 7: `925/925`；Formats（`/formats` サブパス）: `895/895` |
| 検証レイテンシ | **`31 ns`**（`read` ツール）· **`411 ns`**（ネストしたタグ付きユニオン） | `lit()` で判別されるオブジェクトユニオンは `O(1)` タグディスパッチへコンパイル；正常系ファストパスはアロケーションゼロ |
| 診断情報 | JSON Pointer の遅延コンパイル | `check(v)` は高速な真偽値クロージャを実行；`errors(v)` は最初の失敗後に*初めて*診断用ウォーカーをコンパイル；`validate(v)` は型強制なしで `{ ok, value \| errors }` を返却 |

### 3 パス型強制（`compile(schema, { coerce: true })`）

LLM のツール呼び出しでは、`42` の代わりに `"42"` を出力したり、省略されたオプショナルプロパティに `null` を入れてきたりすることが頻繁にあります。`parse(v)` / `coerce(v)`（`packages/schema/src/coerce.ts`）は、構造共有（structural sharing）を保ちつつ決定論的な **3 パス型強制**を実行します。

1. **パス 1**：オプショナルプロパティ上の `null` 値を取り除きます。
2. **パス 2**：TypeBox `1.3.27` の `Value.Convert` 互換ルールを適用します。
3. **パス 3**：JSON Schema の `type` に従い、Ajv 方式のプリミティブ型強制を適用します。

### 不正な外部 MCP スキーマへの耐性強化

外部の MCP サーバは、壊れた `$ref` やレガシーな Draft 7 定義を日常的に送りつけてきます。

- **`draft: "2020-12" | "7"`**：最新の Draft 2020-12 と旧来の Draft 7 の両方のツールスキーマに対応します。
- **`unresolvedRefs: "reject"`**（`"throw"` との対比）：未解決のダングリング `$ref` を、セッション全体の拡張機能／MCP 登録をクラッシュさせるのではなく、単純に `false` を返すクロージャへとコンパイルします！
- **TypeBox `Static<T>` 互換性と `equal(a, b)`**：`packages/schema/src/typebox-static.ts` が実行時に `typebox` をインストールすることなく既存の TypeBox 1.x スキーマから TypeScript 型を導出し、`equal(a, b)` がモノレポ全体で `typebox/value` を置き換えます。あわせて `coding-agent` の仮想モジュール `pi-ai-extension-view.ts` により、`Type` をインポートする従来のサードパーティ拡張機能もそのまま動作し続けます（ただし、`Type.Refine`・`Type.Codec`・`Format.Set` のような非標準 TypeBox ランタイムフックは `pi-schema` の検証時には実行されなくなっている点に注意してください）。

---

## 2. 公式の 4 つのコンテナ化・隔離パターン（`v1.11.0`）

`v1.5.0` で Pi は `examples/extensions/sandbox/` を削除し、`packages/coding-agent/docs/containerization.md` に **脅威境界をごまかさない 4 つの隔離アーキテクチャ** を明文化しました。

| # | パターン | 隔離の粒度 | 実際の認証情報（クレデンシャル）境界 | 入口 / 実装 |
| --- | --- | --- | --- | --- |
| **1** | **Plain Docker** | `pi` プロセス全体をコンテナ内へ収容 | 独立した名前付きボリューム `pi-agent-home`（ホストの `~/.pi/agent` をバインドマウントしては**絶対にいけない**！） | `node:24-bookworm-slim` ベースの `Dockerfile.pi` + `npm install -g --ignore-scripts @earendil-works/pi-coding-agent` |
| **2** | **Docker Sandboxes** | コンテナサンドボックス + ホスト側シークレットプロキシ | **強力な鍵隔離**：本物の API キーはホスト側プロキシに留まり、`sbx secret set` / `sbx secret set-custom` 経由で外部 HTTP 通信へ注入されるため、エージェントコンテナが生の鍵を見ることは一切ない | `sbx run --kit "docker.io/sbx/pi-kit:latest" pi` |
| **3** | **NVIDIA OpenShell** | ポリシー統制型サンドボックス（FS・プロセス・外部ネットワーク通信・認証情報） | ポリシー制御ゲートウェイ；ファイルの入出力は `upload` / `download` を通じて明示的に行う | `openshell sandbox create --name pi-sandbox --from pi -- pi` |
| **4** | **Gondolin `0.14.0` Micro-VM** | **ツール単位**：`pi` 本体はホストに留まり、7 つの組み込みツールだけをローカルの QEMU Linux Micro-VM 内で実行 | **環境変数ベースの認証情報境界ではない！** VM はホストの環境変数を継承し、隔離するのはカーネル・プロセス・ファイルシステム（`/workspace` ← `cwd`）のみ | `packages/coding-agent/examples/extensions/gondolin/`（`@earendil-works/gondolin@0.14.0`、Node `>= 23.6` + QEMU） |

### Gondolin `0.14.0`：VM 内とホスト側の正確な境界

| Gondolin QEMU Micro-VM 内で実行（`cwd` → `/workspace`） | ホストマシン上に留まるもの |
| --- | --- |
| 組み込みの `read`・`write`・`edit`・`bash`・`grep`・`find`・`ls` および対話的 `!` シェルコマンド | `pi` Node プロセス、`pi-tui` 端末 UI、外部 LLM への HTTP 呼び出し、および**すべてのサードパーティ拡張ツール**（VM へ自動ルーティングされない！） |

::: footgun
Gondolin 単体を `ANTHROPIC_API_KEY` や `OPENAI_API_KEY` を守るプロンプトインジェクション対策ファイアウォールとして扱わないでください。Gondolin が隔離するのはホストのファイルシステムとカーネルであり、継承された環境変数のシークレットや任意のサードパーティ拡張ツールは**隔離対象外**です。信頼できないツール実行から API キーを隠すことが脅威モデルに含まれる場合は、**Docker Sandboxes**（ホスト側プロキシによるシークレット注入）、**NVIDIA OpenShell**、または **Pi Roam** の Server Secrets Vault ＋隔離ワーカー（[Book 03 · Pi Roam](/ja/pi-roam/)）を使用してください。
:::

---

## Try Breaking This

1. **`unresolvedRefs: "reject"` と `"throw"` の違いを試す**：`{ "$ref": "#/$defs/Missing" }` を `compile(schema, { unresolvedRefs: "reject" })` に渡してみてください。コンパイル自体は成功し、一方で `validator.check(anything)` が例外を投げずにクリーンに `false` を返すことを確認しましょう。
2. **適切な隔離境界を選ぶ**：チームメイトが「ホスト側の対話的 TUI・テーマ・カスタムフォントをそのまま使いたい」「信頼できない `npm test` スクリプトを macOS のホストファイルシステムから遠ざけたい」「さらに `bash` が `OPENAI_API_KEY` を出力するのも防ぎたい」と望んでいるとします。なぜ Gondolin *単体* では不十分なのか、そしてどのパターンであれば全要件を満たせるかを考えてみてください。
3. **単一プロセス Pi Agent の最後の壁にぶつかる**：`pi-schema` と Gondolin を揃えても、`bash("pnpm deploy")` の実行途中で `SIGKILL` が飛んだりノート PC の蓋を閉じたりして Node プロセスが死んだらどうなるでしょうか？ まさにその失敗が、次巻 **[Book 02 · Pi Durable（Lesson 0: SIGKILL で壊れない Mini-Durable をゼロから組む） →](/ja/pi-durable/zero-to-hero)** の出発点になります。

> **出典**: `packages/schema/src/{compiler,checks,validator,coerce,builders,typebox-static}.ts`, `packages/coding-agent/docs/containerization.md`, `packages/coding-agent/examples/extensions/gondolin/`, `packages/coding-agent/src/core/extensions/virtual-modules.ts`.
