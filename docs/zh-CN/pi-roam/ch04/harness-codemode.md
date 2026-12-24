---
title: "Acting/Shaping 扩展与 QuickJS 持久化重放"
---

<div class="section-kicker">PI ROAM / 4.2 · HARNESS & CODE MODE</div>

# Acting/Shaping 扩展与 QuickJS 持久化重放

---

走进 Session Worker 内部，真正驱动大模型思考、调用工具并实现崩溃恢复的核心是 **`plugins/harness/`**（基于 `@earendil-works/pi-durable@1.11.0`）。与 [`Pi Agent`](/zh-CN/pi-agent/) 静态加载扩展不同，Pi Roam 中工作区里的 Things 会随着用户开关设置、授予提权或切换项目而实时增减，因此 Harness 将所有面向智能体的能力分成两类截然不同的扩展原语：**Acting** 与 **Shaping**。

## Acting（`thingTools`）与 Shaping（`thingHarness`）

在 `apps/roam/docs/harness.md` 中，这两类原语的边界十分清晰：

| 维度 | Acting（`thingTools`） | Shaping（`thingHarness`） |
| --- | --- | --- |
| **适用对象** | 可被操作的实体种类（文档、HTML Widget、工作区、评论等） | 塑造智能体运行环境的种类或接口（编码工具包、执行机器、模型提供商、提示词片段、钩子） |
| **挂载时机** | **常驻安装**，不必提前打开所有具体 Thing | **按需动态重算**：每当会话持有的 Thing 集合或权限（Grants）变化时重新装配 |
| **访问与鉴权** | 工具执行时通过 `getThingWith(Kind, id, tick, ctx)` 按需打开并实时鉴权 | 订阅动态上下文、支持 `againWhen` 响应式重算与 `ready()` 就绪等待（上限 `READY_MS = 10s`） |
| **门禁能力** | 遵循底层 Thing 的 `tx.check` 原子权限 | 可注册 Durable `beforeTool` 钩子，**遇到高危动作时把任务挂起在 `RequestSettled` 信号上等待人工审批** |

全部 **12 个**内置工具集（`pi.tools.coding`、`pi.model-tools.tools`、`pi.subagents.tools`、`pi.agent-to-agent.messages`、`pi.harness.codemode`、`pi.context.tools`、`pi.harness.places`、`pi.docs.tools`、`pi.terminals.tools`、`pi.vcs.tools`、`pi.control.tools`、`pi.ports.forwards`）均实现了 **`AgentTools`** 接口，并以 `override: true` 种子形式预置在 `Global` 中——用户在任意工作区都可以逐个开关单个工具，或通过 `manage` 开关允许智能体自行按需启用/停用工具。其中 `pi.subagents.tools`（复用同一个 55 MiB Worker、支持回合前 `fork`）与 `pi.agent-to-agent.messages`（受控跨会话投递与一次性 `reply`）均默认挂在 Code Mode 命名空间下按需发现，不在提示词里白占上下文。

## Code Mode：64 MiB QuickJS Worker 线程与持久化审批休眠

当智能体一次需要组合读取多个文件、筛选输出并生成 Widget 时，传统逐轮 Tool Call 会把大量中间数据塞进上下文窗口。Pi Roam 的 Code Mode（`plugins/harness/codemode.ts`、`src/codemode-worker.ts`、`src/worker.ts:193-204` 中的 `codemodeWorker`）延续并大幅强化了 `@earendil-works/pi-codemode@1.11.0` 的沙箱机制：

1. **双射标识符命名与 `tools` 全局对象**：带连字符的插件与 Kind 名称按双射规则映射为合法 JS 标识符。在 Code Mode 脚本中，所有工具都挂载在 `tools` 上——包括编码基础工具（`tools.read`、`tools.write`、`tools.edit`、`tools.bash`）、扁平名称调用 `tools.pi__markdown_documents__document__edit(...)` 以及命名空间点语法 `tools.pi.markdown_documents.document.edit(...)`，并可通过新版 `api(...)` 工具动态检索延迟加载的目录。
2. **懒启动独立 Worker 线程**：首次执行脚本时才拉起 Node `worker_threads` 线程运行 QuickJS WASI 虚拟机，强制施加 **`CODEMODE_HEAP_BYTES = 64 MiB`** 堆上限，并附带独立的 `enableCompileCache` 引导（将冷启动从 ~40ms 压至 ~20ms）。
3. **确定性重放与审批挂起休眠（v1.11.0 里程碑能力）**：
   - QuickJS 脚本运行在 `sandbox.start()` 的确定性虚拟时钟与伪随机种子下，每次内部嵌套调用都会走 Durable 的子任务 `pi.tool` 并落盘结果。
   - **最反直觉也最省资源的设计**：当脚本中途调用了一个受 `beforeTool` 门禁拦截的工具、需要等待人类在收件箱里点“批准”时，所有待决调用都进入 Durable `sleeping` 挂起态。此时 **QuickJS 线程会直接退出，连带着整个 Session Worker 也可以空闲休眠释放内存**！
   - 几小时后人类点击批准，触发 `RequestSettled` 信号唤醒 Worker——Durable 确定性重放脚本：之前已完成的 `read` 等嵌套调用直接从持久化日志瞬时回放（绝不重复执行），脚本无缝从被批准的那一行继续往下跑完！

<LiveLab id="R.4" />

> **这对你意味着什么：**
> - 一段复杂脚本里混杂“只读探查”和“待人工审批的写操作”完全安全：等待人工审批期间既不会白占 64 MiB 沙箱线程与 Worker 内存，也不会在批准重放时重复执行已经完成的步骤。
> - 在设置里关闭某个工具（例如关闭 `bash`），`thingHarness` 会立刻把它从系统提示词与 Code Mode 命名空间中摘除，无需重启会话。

> 来源：`apps/roam/docs/harness.md`、`apps/roam/plugins/harness/codemode.ts`、`apps/roam/src/codemode-worker.ts`、`apps/roam/src/worker.ts`、`packages/durable/src/codemode/`
