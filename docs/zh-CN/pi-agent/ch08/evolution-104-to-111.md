---
title: "从 1.0.4 到 v1.11.0 架构全景演进"
---

<div class="section-kicker">PI / 8.1 · v1.11.0 演进对照</div>

# 从 1.0.4 到 v1.11.0 架构全景演进

---

本书第 1–7 章已全面对照 **`v1.11.0`**（提交 `a6f957f279`，2026-12-23）同步更新，同时保留了自初版 `v1.0.4`（`28dcce2`）以来的演进对照。从 `v1.0.4` 到 `v1.11.0`，Pi Monorepo 经历了一次方向极其明确的结构重组：**移除了 `coding-agent` 内的旧实验性客户端/服务端栈，将底层原语提炼为更干净的 12 个包，并在全新的顶层 `apps/` 目录中基于 Chord v2 + `pi-durable` + `pi-env` 建起了 Pi Roam 平台。**

## Monorepo 重组：14 → 12 包 + 顶层 `apps/`

- **已移除的包（`v1.2.0`）**：`@earendil-works/pi-server`、`@earendil-works/pi-client`、`@earendil-works/pi-protocol`，以及 `packages/coding-agent/src/experimental/`（仅保留 `source-resolver.ts` 供 Schema 生成脚本使用）、`src/cli/experimental/` 与 `coding-agent` 对 `chord` 的依赖。注意 **`PI_EXPERIMENTAL` 开关本身并未删除**，而是收窄为全仓库仅剩一处检查：`CA/src/cli/startup-ui.ts:161` 的首次运行设置向导。
- **新增核心包（`v1.5.0`）**：`packages/schema`（`@earendil-works/pi-schema`）——零 `eval` 的 JSON Schema 编译器，取代了全仓库核心包对 TypeBox 的运行时依赖。
- **新增 `apps/` 顶层应用目录**：包含 **`apps/roam`**（`@earendil-works/pi-roam@1.11.0`，2,987 个源文件）、原生壳 **`apps/roam-mac`** 与 **`apps/roam-windows`**，以及即将退役的过渡原型 `apps/p2`。

| 包目录 | npm 包名（v1.11.0） | 1.0.4 源码行数 | v1.11.0 源码行数 | 核心变化 |
| --- | --- | --- | --- | --- |
| `chord` | `@earendil-works/chord` | 8,136 | **85,749** | 扩张 >10 倍，演进为完整跨进程对象/插件/热重载运行时（Chord v2） |
| `coding-agent` | `@earendil-works/pi-coding-agent` | 77,340 | **74,394** | 移除 ~9.9K 行 `src/experimental` 并抽离共享 MCP/Codemode 辅助模块 |
| `durable` | `@earendil-works/pi-durable` | 18,338 | **35,426** | 近 2 倍扩容：信号、挂起、组提交、延迟提交与 `StoreStorage` |
| `ai` | `@earendil-works/pi-ai` | 23,581 | **28,609** | 流式增量 JSON 解析、Anthropic Message Threads、决策/生图/Interactions 新协议 |
| `tui` | `@earendil-works/pi-tui` | 17,134 | **18,805** | `readonly string[]` 渲染缓存、自适应帧节流、Editor 增量布局与 OSC 7501/7577 |
| `mcp` | `@earendil-works/pi-mcp` | 2,907 | **5,430** | 无状态 MCP `2026-07-28`、`PipeTransport`、两段式 `/oauth` 与 `/config-schema` |
| `schema` | `@earendil-works/pi-schema` | *(无)* | **4,307** | **新增**：无 `eval` 的 JSON Schema Draft 2020-12 / 7 闭包编译器 |
| `codemode` | `@earendil-works/pi-codemode` | 1,696 | **3,965** | `/discovery`（`api()`）、pending namespaces、CF DO 远端沙箱与确定性 `start()` |
| `env` | `@earendil-works/pi-env` | 1,928 | **3,591 TS + 18,480 Rust** | 完整跨平台远程执行/PTY/HTTP/Radius 中继守护进程 |
| `agent` | `@earendil-works/pi-agent-core` | 2,281 | **2,328** | 保持极简；接入 `pi-schema`、`durationMs`、`identity` 与 `missingToolError` |
| `telemetry` | `@earendil-works/pi-telemetry` | 826 | **1,473** | 上下文传播、Span Links、Metrics、`TelemetryStore` 与 `/render` 追踪渲染 |
| `evals` | `@earendil-works/pi-evals` | 1,345 | **1,348** | 保持稳定 |

## 各核心层里程碑变更速览

### 1. 提供商层 `@earendil-works/pi-ai`

- **O(n) 流式解析取代 O(n²) 重解析（`v1.5.0`–`v1.6.1`）**：引入 `StreamingJsonParser` 与 `ToolCallArgumentsStream`，彻底消除大文件 `write` 工具调用流式参数反复全量 `JSON.parse` 的性能退化；Anthropic / OpenAI Codex / Mistral / `pi-messages` 统一共享单份 SSE 解析器。
- **跨模型思考块行为改变（`v1.3.0`，重要！）**：在 `packages/ai/src/api/transform-messages.ts:128-132` 中，切换至不同模型时不再把其他模型的 `thinking` 块转为纯文本，而是**直接丢弃**（同时也同步更新了 `packages/ai/README.md`）。
- **新增传输协议与能力**：
  - **决策/分类器 API**：`openai-decisions`（`v1.1.0`）、`pi-decision`（`v1.6.1`，Radius 网关）、`ClassifierContext.images`（`v1.4.0`）以及 `v1.11.0` 的分类器提供方注册表。
  - **图像生成 API**：`pi-image`（`v1.7.0`）、拆分 `openrouter-images` 与 `openrouter-chat-images`（`v1.8.0` 破坏性更名），并增加 `Usage.imageOutput` 计费项。
  - **`google-interactions` 与 `google-ai-ultra`（`v1.9.0`–`v1.11.0`）**：通过 `@earendil-works/pi-ai/providers/google-ai-ultra` 显式引入（不默认包含在 `builtinProviders()` 中）。
  - **Anthropic Message Threads（`v1.5.1`–`v1.6.0`）**：设置 `sessionId` 时默认启用 `message-threads-2026-08-12` Beta，仅发送增量消息；配套新增 `@earendil-works/pi-ai/session-resources` 统一回收 Codex WebSocket 与 Anthropic Thread 资源。
  - **缓存友好更新**：GPT-6 `configuration_update` 推理强度变更项、`resolveTranscriptTools(support)`、`additional_tools` 锚定，以及从 `coding-agent` 抽离的提示词缓存预热策略（`evaluateCacheWarming`）。
  - **可观测与身份标识**：`AssistantMessage.durationMs` / `ToolResultMessage.durationMs`、`AI_TELEMETRY_SCHEMA`、`ClientIdentity`（取代 `getPiUserAgent`）、`schema_enforcement_failed` 停止原因。

### 2. 编码智能体、CLI 与扩展 API（`pi-coding-agent`）

- **正式 JSON Schemas 与多类型模型目录**：在 `packages/coding-agent/schemas/` 发布 5 份官方配置 Schema（`settings` / `models` / `keybindings` / `theme` / `mcp`）；`models.json` 在 `v1.11.0` 新增 `"type": "classifier"` 与 `"type": "image"` 模型条目及覆盖字段。
- **终端协作协议与 CLI 增强**：
  - **OSC 7501**（`v1.1.0`）向宿主机终端上报智能体状态（`idle` / `working` / `blocked` / `done` / `error` / `clear`，`PI_PROGRAM_STATUS`）；
  - **OSC 7577**（`v1.7.0`）支持终端程序恢复令牌并完整保留 `--agent-dir`、`--tools`、`--no-extensions` 等受限标志；
  - 新增 `--tools +name,-name` 增量增删、`pi auth login/logout <provider>`、`--agent-dir <dir>`、`PI_CLIPBOARD_OSC52=1`、`PI_SELF_UPDATE_COMMAND`；
  - Windows Git Bash 切换到环境变量传递命令（`commandTransport: "env"`，`v1.8.0`），彻底修复 >8 KB 命令与换行截断问题；
  - **`v1.7.0` 移除了安装/更新遥测**（`enableInstallTelemetry` 与 `PI_TELEMETRY` 彻底下线）；`v1.6.1` 用结构化 `notices.{cacheMisses,cacheWarming,compactionCosts,reasoningDrops}` 取代 `showCacheMissNotices`；`cacheWarming` 默认值改为 `"idle"`。
- **扩展 API 关键演进**：
  - `BeforeAgentStartEvent` 变为按 `messageType: "user" | "custom"` 区分的联合类型（`v1.2.0` 破坏性变更）；
  - `pi.appendUsage()`（`v1.8.0`）让子智能体/辅助调用消费计入会话统计；
  - `pi.registerPendingNamespace()`（`v1.10.0`）让延迟连接的 MCP 命名空间不再阻塞 Codemode 启动；
  - `ToolDefinition.directCallError()`（`v1.11.0`）配合 `AgentLoopConfig.missingToolError` 在模型误直接调用延迟工具时引导改走 `await tools.X(...)`。

### 3. Codemode、MCP 与 `pi-tui`

- **Codemode（`v1.2.0`–`v1.11.0`）**：新增无 Node 依赖的 `/portable`、确定性重放接口 `sandbox.start()`、Cloudflare DO 沙箱 `/cloudflare`，以及全新的轻量发现入口 **`api(...)`**（`@earendil-works/pi-codemode/discovery`），将工具描述篇幅压缩至原来的约 1/3。
- **MCP（`v1.5.1`–`v1.11.0`）**：原生支持**无状态 MCP `2026-07-28` 协议**（自动从 `initialize` 回退至 `server/discover`）、通过 `PipeTransport` 经 `pi-env` 在远程机器跑 stdio MCP 服务器、两段式 `/oauth` 登录与自定义 `fetch`（对接远端 `connectionFetch()`）。
- **TUI 性能跃升（`v1.5.0`–`v1.11.0`）**：`Component.render()` 改为返回缓存的 `readonly string[]`；引入自适应帧节流（`2×` 最近 5 帧中位数，`[16ms, 100ms]`，流式输出 CPU 占用压至半核以内）；`Editor` 增量布局让 1,000 行光标上移从 `365 ms` 降至 **`0.5 ms`**；常规模式离屏行缓存让 50,000 行渲染从 `57 ms` 降至 **`8 ms`** 并省下 `40 MB`。

> **关于原书 `R.6 文档与代码的差异` 在 v1.11.0 中的核验**
> 原书记录的 16 处 `DOC ≠ CODE` 差异中：**#1**（跨模型 thinking 块）已通过**双方统一改为丢弃**解决；**#8**（`telemetry/README.md`）已补上 `AI_TELEMETRY_SCHEMA` 与 `DURABLE_TELEMETRY_SCHEMA`，但文中仍残留不存在的 `AGENT_TELEMETRY_SCHEMAS`；**#11**（`requiresThinkingAsText`）在 `v1.11.0` 中**依然存在**——`packages/ai/src/providers/compat-schema.ts:251` 仍写着使用 `<thinking>` 分隔符，而 `openai-completions.ts` 实际输出无标签纯文本；**#14**（`CA/docs/mcp.md`）因 `v1.10.0` 引入 `registerPendingNamespace` 而进一步滞后；其余条目在 `v1.11.0` 中依然成立。

> 来源：`packages/*/CHANGELOG.md`、`packages/ai/src/api/transform-messages.ts`、`packages/coding-agent/schemas/`、`packages/codemode/src/discovery.ts`、`packages/mcp/src/`、`packages/tui/src/`
