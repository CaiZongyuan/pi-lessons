---
title: "会话工作区、期望/观测分离与路由门控"
---

<div class="section-kicker">PI ROAM / 4.1 · SESSIONS & WORKERS</div>

# 会话工作区、期望/观测分离与路由门控

---

在 [`Pi Agent`](/zh-CN/pi-agent/) 中，打开历史会话意味着去磁盘扫一遍 JSONL 文件；而在 Pi Roam 中，每个活跃会话背后都有一个独立的 Worker 进程。如果在侧边栏列出 80 个会话就必须拉起 80 个 Worker，内存会在几秒内被耗尽。`plugins/sessions/` 与 `plugins/runner/` 用**期望/观测分离**与**服务端路由门控**巧妙地解开了这个矛盾。

## 会话工作区与 `AgentKind`：期望状态 vs 观测状态

当你创建一个新会话（工作区种类 `pi.sessions.session`，声明了 `leaf: true` 与 `agent: true`），Things 层会在**同一次原子提交**中创建它的固定 Thing——`AgentKind`（`pi.sessions.agent`），并自动把创建者设为 `Admin`、把该会话自己的 Agent 设为 `Editor`。

最关键的架构切分在于：**`AgentKind` 住在 Server 上，而不是 Worker 上**。它被清晰拆成两半：

| 状态面 | 写入方 | 核心字段 | 读它是否唤醒 Worker？ |
| --- | --- | --- | --- |
| **Desired（期望状态）** | 人类用户、设置面板或有权限的 Agent | `model`（选用模型）、`location`（工作目录/机器）、`main`（主对话 ID）、各对话 `settings`、`subagents` | **否**（直接读 Server SQLite 缓存） |
| **Observed（观测状态）** | 会话 Worker 通过内部契约 `OwnAgent { session }` 回报 | `conversations` 摘要、`busy`、`active`、下次唤醒时间 `wakeAt` | **否**（侧边栏、徽章与搜索均直接读 Server） |

为了防止旧 Worker 进程退出缓慢、在重启后的新 Worker 上线后又发来过期状态覆盖新观测值，`OwnAgent` 的每次上报都受到 **`(ctx.incarnation, seq)`** 双重单调栅栏保护——旧化身的任何迟到写入都会被 Server 直接丢弃。

## Server 路由门控：`admitRoute` 与零横移隔离

客户端经 Server 中继直连某个 `Session({ session })` Worker 时，必须先经过 Server 层的 **`admitRoute`**（`apps/roam/src/server.ts:1273-1284`）：

- **Server 本身**：始终放行（控制面需要管理 Worker）。
- **其他 Session Worker**：**永远拒绝**！任何 Worker 都不允许绕过 Server 直接连向另一个 Worker，彻底杜绝横向渗透；跨会话通信必须经由 Server 侧受控插件 `plugins/agent-to-agent` 走权限校验。
- **人类用户**：实时监听 `SessionAccess { session, callerKey }` 且检查 `WorkerRefusals[session]` 未置位，全部满足才放行中继连接；一旦用户在会话中被踢出权限，`admitRoute` 实时撤销路由，中继立即切断。

进入 Worker 后，`AgentConversation`（`plugins/sessions/agent-conversation.ts`）通过 `admitBySessionAccess`（来自 `@earendil-works/pi-roam/v1/worker`）把会话权限映射为四个细粒度 Chord Tick：

| Tick | 开放的对话能力 |
| --- | --- |
| `read` | 观察对话视图 `view`、加载历史条目 `entries`、读取图片 `image` |
| `send` | 提交用户输入 `submit`、撤回尚未处理的排队输入 `withdraw` |
| `stop` | 中止正在运行的回合 `abort`、取消压缩 `cancelCompaction` |
| `configure` | 触发手动压缩 `compact` 等运维动作 |

此外，Worker 还向 Server 暴露仅限内部调用的 `SessionControl` 契约，供 HTML Widget 的 `pi.send`、定时触发器或跨会话协作代表用户或系统安全投递消息。

## 子智能体（`plugins/subagents`）与跨会话通信（`plugins/agent-to-agent`）

多智能体协作在 Pi Roam 中被清晰拆成**会话内分叉**与**跨会话投递**两层，且都不破坏 55 MiB 预算与零横移边界：

- **会话内子智能体（`plugins/subagents`）**：所有子智能体与主对话**共享同一个 55 MiB Session Worker 进程**，行记录保存在 `pi.sessions.agent` 上。主智能体通过 Code Mode 命名空间 `pi__subagents__tools`（`scope: "main"`，子智能体本身无法递归派生）调用 `spawn`，支持 `context: "fresh"`（空白任务）或 `context: "fork"`（**在进入当前回合前的检查点分叉上下文**），并可独立指定 `model`、`location` 与工具白名单。
- **跨会话通信（`plugins/agent-to-agent`）**：由 `override: true` 的 `pi.agent-to-agent.messages` 划定“Agent 网络”（在子工作区覆盖即形成双向隔离的独立网络，隐藏即彻底断网）。会话收件箱支持 `open`（同网任意会话可发起）与 `replies`（仅允许被联系者回复；会话变为 `Private` 时自动收紧为 `replies`）。每次跨会话发起都会赋予目标会话**一次性 `reply` 回信权**（仅能 `send` 回一条，不含 `answer`/`stop`），所有投递均由 Server 侧经 `SessionControl` 代转，Worker 之间依然绝不直连。

## Stop 与跨设备退回草稿（Return-to-Draft）

当用户连续发了两条消息后突然按下 Stop（中止），哪些消息应该退回输入框重新编辑，哪些不该丢？`plugins/sessions/stop.ts` 给出了非常细致的区分：

1. 等待 Durable Harness 就绪，提交递增的停止计数文档 `StopsDoc`；
2. 调用 Durable 中止当前运行；
3. 收集被撤回的**人类输入**写入 `ReturnsDoc`，同步到该发送者打开的任意设备输入框，把文字原封不动退回草稿箱；
4. 而来自插件、HTML Widget 或子智能体的排队消息带有 **`onAbort: "keep"`**，在人类按下 Stop 时不会被误清，而是保留在队列中等待后续处理。

> **这对你意味着什么：**
> - 侧边栏能瞬间渲染数百个会话及其忙碌指示灯，靠的是 Server 上的 `AgentKind` 镜像，而非提前启动 Worker。
> - Worker 之间物理上无法直连：一个被恶意提示词诱导的会话不可能偷偷读写另一个私密会话的进程或存储。

> 来源：`apps/roam/src/server.ts`、`apps/roam/plugins/sessions/agent-conversation.ts`、`apps/roam/plugins/sessions/stop.ts`、`apps/roam/plugins/subagents/README.md`、`apps/roam/plugins/agent-to-agent/README.md`、`apps/roam/plugins/runner/local-runner.ts`
