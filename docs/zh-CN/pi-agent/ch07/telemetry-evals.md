---
title: "遥测与评测"
originalPage: 179
---

<div class="section-kicker">7.3 / EXPERIMENTAL & OPERATIONS</div>

# 遥测与评测

---

`v1.11.0` 中，`pi-telemetry` 已从“仅有约定、没有生产方”升级为真实落地的追踪与指标体系（`AI_TELEMETRY_SCHEMA`、`DURABLE_TELEMETRY_SCHEMA`、`TelemetryStore` 与 `/render`）；与此同时，`v1.7.0` 彻底移除了 `enableInstallTelemetry` 与 `PI_TELEMETRY` 安装 ping，提供商归属请求头统一由 `ClientIdentity` 驱动。评测包 `pi-evals` 则继续衡量自身文档在多大程度上帮助模型完成任务。



这里的遥测涉及三块职责，切勿混淆：`pi-telemetry` 是厂商中立的追踪与指标库（已接入 `pi-ai`、`pi-durable`、`chord`）；编码智能体的外发网络识别现已收敛为基于 `ClientIdentity` 的提供商归属头与版本检查；评测则是一个私有软件包，针对模型运行真实的智能体会话并为结果评分。本节按这个顺序介绍，并说明评测运行如何隔离与报告结果。

## pi\-telemetry：真实落地的追踪与指标契约



该软件包提供“供应商中立的遥测约定、带类型的 schema 与指标实用工具”，且“不包含导出器、全局当前 span 状态，也不依赖遥测后端”，见 `telemetry/README.md`。在 `v1.11.0` 中它已扩展至 1,473 行非空代码（8 个源文件），补齐了上下文传播、Span Links、Metrics、`TelemetryStore` 与 `@earendil-works/pi-telemetry/render` 追踪渲染器，且依然不读取任何环境变量。



<strong>核心运行时约定</strong> · 来源：`telemetry/src/index.ts`

```ts
export interface TelemetryContext {
    startSpan<T>(options: SpanOptions, callback: (span: TelemetrySpan) => T | Promise<T>): Promise<T>;
}
export interface TelemetrySpan extends TelemetryContext {
    addEvent(name: string, attributes?: SpanAttributes): void;
    setAttributes(attributes: SpanAttributes): void;
    setStatus(status: SpanStatus): void;
}
```



`SpanStatus` 为 `{ status: "ok" }` 或 `{ status: "error"; error?: { name, message } }`；属性值是标量或由同一种标量类型组成的数组。Span 的作用域由回调限定：一个 span 只存在于 `startSpan` 回调内部，而 span 本身也是子 span 的上下文。围绕这一约定，该软件包导出了 `NOOP_TELEMETRY_CONTEXT`、参考实现 `InMemoryTelemetryContext`、`TelemetryStore`、schema 与指标辅助函数（`defineTelemetrySchema`、`createTypedSpanStarter`、`createTypedMetrics`），以及位于 `@earendil-works/pi-telemetry/testing` 的适配器一致性测试套件。



**真实的 Schema 生产方（`v1.11.0`）**：与初版 `1.0.4` 不同，`v1.11.0` 中多个核心包已实际向注入的 `TelemetryContext` 发出类型化 span 与指标：
- **`AI_TELEMETRY_SCHEMA`**（`packages/ai/src/telemetry.ts`，从 `@earendil-works/pi-ai` 根入口及 `/models` 导出）：为 `Models` 请求发出 `pi.ai.request` 与 `pi.ai.poll` span（记录不含正文的首事件、块规模与最终 usage 属性），并通过 `telemetry.metrics` 记录耗时、token 与美元成本指标。
- **`DURABLE_TELEMETRY_SCHEMA`**（`packages/durable`）：追踪持久化提交、任务阶段与恢复周期；`chord` 亦实现了自有类型化遥测 schema。



<BookFigure id="7.7" />

> 保留原书 `1.0.4` 示意图对照：初版缺少生产方的空白已在 `v1.11.0` 中由 `AI_TELEMETRY_SCHEMA`（`pi-ai`）与 `DURABLE_TELEMETRY_SCHEMA`（`pi-durable`）填补；只需在构建 `Models` / `Harness` 时注入自己的 `TelemetryContext` 适配器即可采集真实 span 与指标。
> 
> 



> <strong>文档 ≠ 代码（`v1.11.0` 缩小范围）</strong>
> 
> `packages/telemetry/README.md` 在 `v1.11.0` 中已补充记录了真实存在的 `AI_TELEMETRY_SCHEMA` 与 `DURABLE_TELEMETRY_SCHEMA`，但文档中仍残留了一处不存在的导出名 `AGENT_TELEMETRY_SCHEMAS`（且 `pi-agent-core` 本身不直接依赖 `pi-telemetry`）。实际集成时请从 `@earendil-works/pi-ai` 与 `@earendil-works/pi-durable` 导入对应 schema。
> 
> 

## 编码智能体发送什么（`v1.7.0` 移除安装遥测）



从 **`v1.7.0`** 起，Pi **彻底移除了安装/更新遥测**：`CA/src/core/telemetry.ts`、`enableInstallTelemetry` 设置、`PI_TELEMETRY` 环境变量，以及 `GET https://pi.dev/api/report-install` 请求均已下线，不再存在“默认开启的安装 ping”。



出站提供商归属请求头不再受遥测开关控制，而是统一迁移至 `pi-ai` 的 **`ClientIdentity`** 机制（`packages/ai/src/utils/identity.ts`，由 `CA/src/core/sdk.ts` 通过 `getClientIdentity()` 传入 `createModels({ identity })`）：

|<strong>发送内容</strong>|<strong>发送时机</strong>|<strong>控制与来源</strong>|
|---|---|---|
|OpenRouter 请求头：`HTTP-Referer`、`X-OpenRouter-Title`、`X-OpenRouter-Categories`|向 OpenRouter 模型发出的每次请求|由 `ClientIdentity`（`getIdentityHeaders()`）按需生成，可被单次请求 `options.headers`（设为 `null` 即可抑制）或 `before_provider_headers` 覆盖|
|NVIDIA NIM：`X-BILLING-INVOKE-ORIGIN: Pi`；Cloudflare：`User-Agent`|向这些主机发出的每次请求|同上，由 `ai/utils/identity.ts:152` 根据 `identity.name` 生成（首字母大写）|
|OpenCode：`x-opencode-session`、`x-opencode-client: pi`|向 `opencode`、`opencode-go` 或 `opencode.ai` 发出的每次请求|编码智能体归属头，可通过 `before_provider_headers` 或请求头覆盖|
|`GET https://pi.dev/api/latest-version`，10 s 超时|交互模式启动时的版本检查|`PI_OFFLINE` 或 `PI_SKIP_VERSION_CHECK`，见 `CA/src/utils/version-check.ts`|

> 模型目录刷新是另一个独立请求，见“提供商与模型”（原书第24页）。



`PI_OFFLINE` 仍有两种检查方式：`main()` 将 `1`、`true`、`yes` 或 `--offline` 视为离线并设置 `PI_OFFLINE=1`；而版本检查与部分网络守卫只判断变量是否存在（非空），因此 `PI_OFFLINE=0` 也会抑制它们。



`enableAnalytics` 默认为 `false`。只有首次设置向导会写入它（`CA/src/cli/startup-ui.ts`），而该界面只在以下条件同时成立时运行：`PI_EXPERIMENTAL=1`（`startup-ui.ts:161`）、使用官方发行版、采用默认智能体目录，且尚无 `settings.json`。选择加入时会保存随机 `trackingId`；错误报告包会从所附设置中删除 `trackingId` 和 `deviceId`。





> <strong>经验法则：</strong>对于不允许向外发起版本检查、目录刷新或自动安装的离线机器，设置 `PI_OFFLINE=1`（或启动时传入 `--offline`）。若还需抑制发往特定提供商（如 OpenRouter / NVIDIA NIM）的归属请求头，可在 `models.json` 或 `before_provider_headers` 中将对应头置为 `null`。
> 
> 

## 评测



`packages/evals` 对应 `@earendil-works/pi-evals`，标记为 `private`，从未发布，见 `evals/package.json`。它基于 `vitest-evals 0.15.0` 构建，运行真实的进程内 `AgentSession`。运行框架先将 `HOME`、`USERPROFILE` 和 `PI_CODING_AGENT_DIR` 指向一个全新的临时目录，见 `evals/src/harness.ts:82`，再使用 `createAgentSessionServices` 创建服务，并使用 `createAgentSessionFromServices` 创建会话，见 `evals/src/harness.ts:337`。每次运行都会在一个 `mkdtemp("pi-eval-")` 根目录下，获得独立的主目录、智能体目录、工作区和会话目录，见 `evals/src/harness.ts:283`。提供商凭据从宿主机的 `auth.json` 复制到内存存储中；如果加载了自身内联扩展之外的任何扩展，运行就会失败并报出“Isolated eval loaded unexpected extensions”（隔离评测加载了意外扩展），见 `evals/src/harness.ts:362`。



|<strong>类型</strong>|<strong>文件</strong>|<strong>运行方式</strong>|<strong>衡量内容</strong>|
|---|---|---|---|
|宿主机评测|`evals/*.eval.ts`：`smoke`、`documentation-audit`|`npm run eval:host`，在本机运行 Vitest|普通的通过或失败；`smoke` 在不提供工具的情况下询问法国首都，并期望回答 Paris，见 `evals/evals/smoke.eval.ts`|
|文档提升效果评测|`evals/*.docs.eval.ts`：`custom-provider`、`extensions`、`models`、`openai-provider`、`tui`|`npm run eval:docs`，每个实验组使用一个 Docker 容器|`without_docs` 和 `with_docs` 之间的通过率差异|



两个套件：一个检查智能体是否正常工作，另一个检查文档是否有帮助。两者都需要 `PI_PROVIDER` 和 `PI_MODEL`，它们必须同时设置或同时不设置，见 `evals/src/cli.ts:76`。`PI_EVAL_RUNS_PER_VARIANT` 或 `--runs-per-variant` 设置重复次数；默认是一次，见 `evals/src/cli.ts:79`。



`without_docs` 镜像不包含编码智能体的 `README.md`、`CHANGELOG.md`、`docs/` 和 `examples/`，运行框架还会从默认系统提示中删去“Pi documentation”（Pi 文档）一节；如果提示中没有这一节，就会抛出异常，见 `evals/src/harness.ts:498`。`with_docs` 则保留文档和提示中的这一节。文档评测只允许使用 `read`、`write`、`edit`、`grep`、`find` 和 `ls`，见 `evals/src/harness.ts:485`，因此模型没有 shell。容器内的运行框架会降权到一个非特权 UID，此后评测定义和评分器就不可读取，见 `evals/README.md` 的“文档变体”一节。



<BookFigure id="7.8" />

> 一次对照实验要么包含全部配对，要么不报告总体指标。只有两个实验组都恰好产生一个分数时，该配对才计入统计；实验组缺失、重复、跳过或出错都会阻止报告总体指标，而且进程会以非零状态退出。运行顺序按运行编号交替，以减少顺序偏差。来源：`evals/README.md` 的“运行文档对照实验”和“结果”两节。
> 
> 



结果写入被版本控制忽略的 `.eval/<timestamp>_<id>/` 目录：`protocol.json`，包含模型、镜像 id、案例和协议摘要；`expected-runs.json`；`observations.jsonl`；每个实验组的 `tasks/*/vitest.json`；`<variant>/sessions/*/session.jsonl` 下的原生 Pi 会话；以及 `report.json` 和 `report.txt`，见 `evals/README.md` 的“结果”一节。“产物可能包含提示、回答、生成的代码和工具输出。”



> 这对你意味着什么：
> 
> - 在 `v1.11.0` 中，向 `pi-ai` 或 `pi-durable` 注入你的 `TelemetryContext` 适配器即可收集真实的 `AI_TELEMETRY_SCHEMA` / `DURABLE_TELEMETRY_SCHEMA` span 与指标。
> 
> - 安装 ping（`enableInstallTelemetry` / `PI_TELEMETRY`）已于 `v1.7.0` 彻底移除；离线环境只需设置 `PI_OFFLINE=1`（或 `--offline`），需要覆盖提供商归属头时调整 `ClientIdentity` 或 `before_provider_headers`。
> 
> - 使用真实模型测试自己的扩展时，可以借鉴评测运行框架的模式：每次运行使用全新的主目录、智能体目录和工作区，并确保没有意外扩展。
> 
> 



> 来源：`telemetry/README.md`；`telemetry/src/index.ts`、`noop.ts`、`memory.ts`、`testing/index.ts`；`packages/ai/src/telemetry.ts`（`AI_TELEMETRY_SCHEMA`）；`packages/ai/src/utils/identity.ts`（`ClientIdentity`、`getIdentityHeaders`）；`packages/durable`（`DURABLE_TELEMETRY_SCHEMA`）；`CA/src/utils/version-check.ts`；`CA/src/main.ts`（离线模式）；`CA/src/cli/startup-ui.ts:161`（`shouldRunFirstTimeSetup`）；`CA/src/core/bug-report.ts`；`evals/package.json`；`evals/README.md`；`evals/src/harness.ts`、`cli.ts`、`docker.ts`；`evals/evals/smoke.eval.ts`、`documentation-audit.eval.ts`。
> 
>
