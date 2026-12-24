---
title: "从 1.0.3 到 v1.11.0：Durable 内核演进"
---

<div class="section-kicker">PI DURABLE / 11.1 · v1.11.0 KERNEL EVOLUTION</div>

# 从 1.0.3 到 v1.11.0：Durable 内核演进

---

本书第 1–10 章对应提交 `5b6c792`（Pi Durable `v1.0.3`）。到 **`v1.11.0`**（提交 `a6f957f`），`packages/durable/docs/spec.md` 从 4,692 行扩充至 **7,744 行**，运行时源码从 18.3K 行翻倍至 **35.4K 行**。这些演进并非零散修补，而是围绕三个真实生产瓶颈做出的架构升级：**休眠与人工审批挂起**、**用窗口化状态观测彻底取代事件流**，以及**组提交 + 延迟提交带来的百倍吞吐跃升**。

## 一、任务模型扩展：第六状态 `sleeping`、信号与可挂起工具

在 `1.0.3` 中，任务只有 5 种状态（`pending`、`running`、`waiting`、`completing` 与终态）；`v1.4.0`–`v1.11.0` 在 `packages/durable/src/types.ts` 中补齐了面向长生命周期等待的完整原语：

| 新原语 / 改动 | 版本 | 运行时语义 |
| --- | --- | --- |
| **第六任务态 `sleeping`** | `v1.4.0` / `v1.6.0` | `TaskState` 增加 `{ status: "sleeping", checkpoint, until?, signals? }` 与 `wake?: WakeReason`（`time \| expired \| signal \| tasks`）。移除了旧 `TaskRuntime.sleep()`，重试退避与轮询均改为持久化休眠，使 Cloudflare Durable Objects 与 Pi Roam Worker 在等待期间可安全休眠（配合 `Harness.wake()`、`onWake`、`setTimer`） |
| **`JoinPolicy: "any"`** | `v1.6.0` | 在 `failFast` 与 `allSettled` 之外新增竞速策略 `"any"` |
| **类型化信号 `defineSignal`** | `v1.6.0` / `v1.6.1` | 通过 `harness.signal()` / `tx.signal()` 向睡眠任务投递带版本迁移的强类型信号（返回 `delivered \| duplicate \| invalid \| closed \| not_found`）；`readSignal()` 返回带标签的 `{ kind: "value", value } \| { kind: "expired" }`。内置 `SubmissionSettled` 信号 + `SubmissionDraft.notify` 让父子智能体无需轮询即可在子会话结算时精准唤醒 |
| **可挂起工具（`ToolPark`）与审批门禁（`GateSleep`）** | `v1.6.0` / `v1.6.1` | 只有 `ToolRegistration.execute()` 可返回带标签的 `ToolPark`（`{ kind: "sleep", checkpoint?, until?, signals? }` 或 `{ kind: "wait", checkpoint?, on, policy }`）挂起工具任务，并支持 `cancel(args, api, context)` 在中止时清理外部资源；而 `beforeTool` 钩子仅返回 `{ arguments?, block?, sleep?: GateSleep }`（无标签的 `sleep: { until?, signals? }`，**不支持 `wait` 也不携带 `checkpoint`**——每次唤醒或注册表变化都会重跑 `call` 阶段，门禁通过 `api.readSignal()` 决定放行、拦截或继续休眠） |
| **钩子子任务与 `onRunEnd`** | `v1.6.0` / `v1.11.0` | `afterTools`、`onYield` 与 `afterRun` 可派生持久化子任务（保持会话处于忙碌态）；`v1.11.0` 新增只读观察型钩子 `onRunEnd` |
| **嵌套工具调用与 Codemode 挂起** | `v1.2.0`–`v1.11.0` | `ToolExecutionApi.executeTool()` 创建真实子 `pi.tool` 任务（登记在 `NestedCallDoc` 与 `pi.live.nestedTools`）；`v1.11.0` 让 `@earendil-works/pi-durable/codemode` 在所有待决嵌套调用均处于挂起态时停止 QuickJS VM，通过返回 **`ToolPark` 的 `wait`（`policy: "any"`）** 等待这些嵌套子任务（若脚本设置了 `timeout_ms`，同时并列等待一个键为 `deadline` 的 `pi.codemode.deadline` 定时子任务），任一嵌套调用结算或超时到期唤醒后，再依据 `pi.codemode.run` 与 `pi.codemode.journal` 确定性重放脚本 |
| **崩溃循环防护 `restartLimit`** | `v1.4.0` → `v1.5.0` | `v1.4.0` 曾引入停泊与 `Harness.retryTask()`；**`v1.5.0` 移除了停泊与 `retryTask()`**——撞上 `restartLimit`（默认 5）的任务改为直接可见失败（`task_interrupted` / `runFailure` / `compactionFailure` / 工具错误结果），崩溃中断的模型请求也计入 `settings.retry` 上限，彻底消除无限重发 |

其他运行控制改进：`admit(tx, draft)`（`v1.6.1` 更名自 `submit(tx, draft)`）允许在调用方事务内直接接纳输入；`onAbort: "keep"` 保护系统/插件排队消息不被人类中止误删；`Conversation.abort()` 在 `v1.11.0` 改为返回 `{ withdrawn }`；`afterTool` 现对包括 Harness 合成错误在内的**全部**工具结果统一触发。

## 二、观察范式大迁徙：`watchEvents()` 移除与窗口化 `ConversationTranscript`

> **破坏性变更（`v1.5.0`）**
> 第 8 章所述的 `Session.documentState()`、`Conversation.viewState()`、`Harness.taskGraph()`、`DocumentState` 以及整套 **`watchEvents()` / `AgentEvent` / `AgentEventStream`** 子系统（原规范 §9.4）已在 **`v1.5.0` 彻底移除**。

取代它们的是更简洁、零双重缓冲的**状态窗口观察体系**：

1. **窗口化对话视图**：`ConversationView.entries` 不再拉取全量历史，而是基于 `ConversationWindow`（`{ from?, min = 50, max = 2 * min }` 与 `before` 游标）滑动切片，分支头指针以原位追加方式呈现而不截断历史。
2. **客户端组装器 `ConversationTranscript`（`src/harness/transcript.ts`）**：封装 `merge(view)`、`loadEarlier()`、`fillGap()` 与断链恢复 `resume` 窗口，直接为前端长列表提供稳定数据源。
3. **显式失败与空闲判定**：`pi.live.runFailure` 持久化记录最近一次无答案结束的原因（判定空闲应检查 `run === undefined`，而不再是 `pi.live === {}`）。
4. **地址跟随式 `DocumentWatch<T>`**：观察句柄跟定文档**地址**而非单一化身——文档退役时投递 `{ kind: "value", value, ops: [], retired: true }` 而**不断开订阅**，同地址重建时无缝下发 `[["r", value]]`。
5. **零拷贝同步观察器 `Observer<T>`**：新增 `observeDoc`、`observeConversation`、`observeTaskGraph`、`observeCommits`（取代 `subscribeCommits`），供 Chord `self.follow` 等同进程适配器零缓冲直连。

## 三、组提交、延迟提交（修订不变量 #3）与存储生态扩容

为了在多会话并发与远程持久化存储（如高延迟网络磁盘 / Durable Objects）下保持高吞吐，`v1.5.0` 引入了两大存储引擎升级：

- **延迟提交（Deferred Commits，修订原书不变量 #3）**：流式 Token 增量、运行中工具输出与生成尝试可声明 `CommitPersistence: { kind: "deferred", withinMs? }`（默认 `settings.progress.persistWithinMs = 1000`）。这类进度会**立即在内存里对所有观察者与视图可见**，但底层存储会将其延后批合并至下一次读 `pi.live` 的正式提交或满 `1 秒` 时落盘——实测将 SQLite 事务次数减少 **5.7×–27×**、磁盘写入减少 **2.9×–9×**（工程权衡：崩溃时最多丢失约 1 秒尚未刷盘的流式进度）。
- **组提交（Group Commit，`packages/durable/docs/group-commit.md`）**：`Storage.commit(batches, receive, context)` 接收并发批次并返回 `{ kind: "stored", stored } | { kind: "refused", stored, refused }`；互不冲突的并发回调可安全重叠执行，直到触及尚未发布的键才排队。在 4 ms 写入延迟下，128 并发会话的吞吐从 ~5 runs/s 跃升至 **~440 runs/s**；配合 O(1) 每提交调度器，2,048 会话场景从 100 runs/s 提升至 **805 runs/s**。
- **存储后端从 3 种扩展至 5+ 种**：
  - `MemoryStorage`、`SqliteStorage`（新增 Cloudflare DO 入口 `openDurableObjectSqliteStorage`）、`JsonlStorage`（`v1.5.1` 新增 `{ readOnly: true }` 离线查看模式，`v1.8.0` 加入 `flushDir` 目录刷盘防崩溃丢目录项）；
  - **`IndexedDbStorage`**（`@earendil-works/pi-durable/storage/indexeddb`，`v1.4.0`）：浏览器端原生持久化；
  - **`StoreStorage`**（`@earendil-works/pi-durable/storage/store`，`v1.5.0`）：直连 Chord v2 存储引擎（见下节）。
- **流式 WASM 图像处理（`v1.8.0`）**：在原有 Photon WASM 之外新增 `@earendil-works/pi-images` 适配器（`/images/pi-images/{index,node,cloudflare}`），缩放一张 12 MP JPEG 仅需 **`0.2 s` / `18 MiB` 峰值内存**（Photon 为 `1.4 s` / `229 MiB`），直接助力 Pi Roam 守住 55 MiB Worker 内存红线。

> **这对你意味着什么：**
> - 升级到 `v1.11.0` 时，客户端应迁往 `Conversation.watch()` + `ConversationTranscript`，不要再寻找已删除的 `watchEvents()` 或 `retryTask()`。
> - `deferred` 提交打破了 1.0.3 中“每条流式进度都必须先落盘才可见”的旧严格假设，但核心状态（对话条目、工具意图检查点、最终结果与业务文档）依然保持强原子持久化。

> 来源：`packages/durable/CHANGELOG.md`、`packages/durable/docs/spec.md`、`packages/durable/docs/group-commit.md`、`packages/durable/src/types.ts`、`packages/durable/src/harness/transcript.ts`
