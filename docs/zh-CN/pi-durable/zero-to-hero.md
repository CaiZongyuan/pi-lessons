---
title: "Lesson 0 · Zero to Hero：从 0 手搓崩溃不丢进度的 Mini-Durable"
---

<div class="section-kicker">PI DURABLE / LESSON 0 · ZERO TO HERO (v1.11.0)</div>

# 从 0 手搓崩溃不丢进度的 Mini-Durable

<div class="book-lede">不要一开始就背诵 8 条不变量和 9 张 SQLite 表。先写一个 20 行会崩的智能体循环，在 <code>deploy()</code> 第 6/10 步一刀 <code>SIGKILL</code> 捅下去，再用 40 行代码亲手修好它——整本 Pi Durable 的架构自然会从裂缝里长出来。</div>

---

## 第一幕：20 行的 `Mini-Pi` 与第 6/10 步的 `SIGKILL`

假设你已经用 `pi-ai` 或任何 LLM SDK 写过一个能跑工具的循环，并且聪明地用 `fs.appendFileSync` 把每条消息追加到了 `session.jsonl`：

```ts
// mini-pi.ts —— 看起来“已经持久化”的 20 行智能体循环
const todos: string[] = ["run migrations", "deploy prod"]; // 应用状态在内存里

async function runTurn(userText: string) {
  appendJsonl({ role: "user", content: userText });

  const reply = await streamModel(readHistory()); // ① 流式输出到终端
  appendJsonl(reply);                             // ② 流完才落盘：含 toolCall deploy-1

  for (const call of reply.toolCalls) {
    const out = await tools[call.name].execute(call.args); // ③ 执行副作用
    if (call.name === "deploy") todos.pop();               // ④ 更新应用状态
    appendJsonl({ role: "toolResult", callId: call.id, content: out });
  }
}
```

现在让它执行真实任务：**“发布生产环境（`deploy` 共 10 步），同时拉取周报（`fetch_report`）。”**

在 `deploy` 刚刚打印完 `step 6/10`、数据库迁移已经跑了一半、Pod 正在滚动替换的瞬间——笔记本合盖、K8s 驱逐或者 OOM Killer 发来一记 **`SIGKILL`（`kill -9`）**。

### 现场勘验：四种状态瞬间脑裂（Split-Brain）

新进程启动后翻开磁盘上的 `session.jsonl`，看到的是这样一个诡异的切面：

```text
─── SIGKILL 发生前磁盘上实际落盘的内容 ──────────────────────────
line 1: {"role":"user","content":"Publish prod and fetch weekly report"}
line 2: {"role":"assistant","toolCalls":[
          {"id":"deploy-1","name":"deploy","args":{"target":"prod"}},
          {"id":"report-1","name":"fetch_report","args":{"target":"weekly"}}
        ]}
─── EOF（后面空空如也！）────────────────────────────────────────
```

这正是原版仅靠“按消息追加日志”无法逾越的四重断层：

| 状态面 | 崩溃前 1 毫秒的真相 | 重启后磁盘上留下的残骸 | 脑裂后果 |
| --- | --- | --- | --- |
| **对话记录** | `deploy-1` 已执行 6/10 | 停在 `assistant` 工具调用行 | 没有任何记录表明工具是否启动过 |
| **工具副作用** | 生产集群已被改了一半 | 零记录；已打印的 6 行日志蒸发 | **猜重跑**会二次部署生产；**猜跳过**会掩盖半成品状态 |
| **流式响应** | 模型可能已流式输出半段话 | 流完前未写盘，全部丢失 | 用户屏幕刚看过的文字重启后凭空消失 |
| **应用状态** | `todos` 列表已在内存更新 | 进程一死彻底归零 | 待办清单与对话历史永久脱节 |

> **关键洞察**：按消息追加日志只保留了**“已经结束的对话”**，却丢掉了**“正在进行的轮次”**。你不能在崩溃后靠猜来决定工具跑没跑过——必须把**意图本身**、**应用状态**和**对话记录**锁进同一次原子提交。

---

## 第二幕：用 40 行代码手搓 `Mini-Durable`

要消灭上面的脑裂，只需要三个最小的机制：

1. **单一原子 `commit(tx)`**：所有记录（对话条目、任务状态机、应用 JSON 文档）在同一次原子写里落盘，绝不在提交回调里做网络/工具 I/O；
2. **意图检查点 + 副作用三明治（Side-Effect Sandwich）**：执行任何外部副作用前，先把 `phase: "execute"`、最终参数和 `replay` 策略原子落盘；副作用在提交之外执行；结果再通过一次提交落盘；
3. **双重 `replay: "safe"` 校验**：进程重启后，只有**磁盘意图里存的策略**和**当前工具代码声明的策略**同时为 `"safe"` 才重跑；否则绝不冒险重跑，而是保留已提交进度，诚实地向模型报告 `interrupted`！

把这三条写下来，核心骨架不到 **40 行 TypeScript**：

```ts
// mini-durable.ts —— 40 行理解 Pi Durable 内核的最小原型
type Replay = "safe" | "unsafe";
type TaskState =
  | { status: "pending" | "running"; phase: "call" }
  | { status: "pending" | "running"; phase: "execute"; args: any; replay: Replay; partial: string }
  | { status: "terminal"; outcome: "completed" | "failed" };

interface Store {
  entries: any[];
  tasks: Map<string, TaskState>;
  docs: Record<string, any>; // 应用状态（如 todos / pi.live）与条目同事务保存
}

let line = Promise.resolve();
function commit<T>(store: Store, fn: (draft: Store) => T): Promise<T> {
  const run = line.then(() => {
    const next: Store = structuredClone(store); // ① 在副本上编辑，失败即整批回滚
    const out = fn(next);
    atomicWriteToDisk(next);                    // ② 单个 SQLite 事务 / JSONL 标记提交
    Object.assign(store, next);                 // ③ 落盘成功才发布到内存！
    return out;
  });
  line = run.then(() => {}, () => {});
  return run;
}

async function runToolTask(store: Store, taskId: string, tool: { name: string; replay?: Replay; exec: Function }) {
  const task = store.tasks.get(taskId)!;

  // ── 恢复分支：重启发现任务已进入 execute，说明外部副作用可能已发生 ──
  if (task.phase === "execute") {
    const canReplay = task.replay === "safe" && (tool.replay ?? "unsafe") === "safe"; // 双重校验！
    if (!canReplay) {
      return commit(store, (tx) => {
        tx.entries.push({
          role: "toolResult", isError: true, code: "interrupted",
          text: `${task.partial}\n[error] Tool ${tool.name} was interrupted and may have partially run`,
        });
        tx.tasks.set(taskId, { status: "terminal", outcome: "failed" });
      });
    }
    // 双方皆 safe：清掉旧局部输出，安全重跑
  } else {
    // ── 三明治第 1 层（Intent）：执行副作用前先原子提交意图与策略 ──
    await commit(store, (tx) => {
      tx.tasks.set(taskId, {
        status: "running", phase: "execute", args: task.args,
        replay: tool.replay ?? "unsafe", partial: "",
      });
    });
  }

  // ── 三明治第 2 层（Effect）：副作用永远在 commit() 队列之外运行！ ──
  const result = await tool.exec(task.args, (chunk: string) =>
    commit(store, (tx) => { (tx.tasks.get(taskId) as any).partial += chunk; })
  );

  // ── 三明治第 3 层（Outcome）：结果条目 + 应用文档 + 终态一次原子落盘 ──
  await commit(store, (tx) => {
    tx.entries.push({ role: "toolResult", isError: false, text: result });
    tx.tasks.set(taskId, { status: "terminal", outcome: "completed" });
  });
}
```

现在再把 **`SIGKILL`** 捅进 `deploy` 第 6/10 步和 `fetch_report` 第 3/10 步，看看重启后会发生什么：

1. **打开存储（Open Reconciliation）**：把磁盘上残留的 `running` 任务改回 `pending`（同时把崩溃计数 `restarts + 1`），**但保持 `phase: "execute"` 和已提交的 6 行输出纹丝不动**。
2. **`deploy`（默认 `replay: "unsafe"`）**：恢复时直接命中 `phase === "execute"` 且双重校验失败 → **绝不二次部署**！立即合成一条带 6 行已提交日志和 `[error] ... interrupted` 的 `pi.tool-result` 交给模型，让模型先检查集群状态再决策。
3. **`fetch_report`（声明 `replay: "safe"`）**：检查点存的是 `"safe"`，当前工具代码也是 `"safe"` → 清除旧局部输出，在新进程中干净地从第 1 步重跑完毕！

### 动手实验 1：逐提交回溯 17-Commit 单轮全周期并任意点注入 `SIGKILL`

把上面 40 行放进真实引擎，一个普通的问题 + 工具调用 + 回答会展开成清晰可审计的提交序列。拖动下方滑块到任意 `seq`，看看恰好在那一刻断电重启会发生什么：

<LiveLab id="D.1.4" />

### 动手实验 2：亲自在副作用三明治的不可区分崩溃窗口注入 `SIGKILL`

把崩溃点移到“外部 API 刚刚扣款成功、结果提交尚未落盘”的微小窗口——你会亲眼看到为什么磁盘上无法区分“刚发出去就崩”和“刚执行完就崩”，以及为什么唯有 **Intent 检查点 + 幂等键 / 双重 `replay: "safe"` 校验** 才是正解：

<LiveLab id="D.5.3" />

---

## 第三幕：把 40 行原型推向生产时撞上的 4 堵墙（以及 `v1.11.0` 的破墙术）

这 40 行 `Mini-Durable` 已经抓住了 Pi Durable `1.0.3` 的灵魂，但只要把它放进真实的多会话、长审批、跨机器生产环境，它会立刻撞上 4 堵硬墙。而 **`v1.11.0`（提交 `a6f957f279`）** 的四项核心进化，正是为了逐一击穿这 4 堵墙：

### 墙 1：工具需要等人类审批或外部 Webhook 4 小时——进程不能傻站着占内存！

在 40 行原型里，如果工具 `await waitForHumanApproval()`，一个 `Promise` 就会把调用实例死死钉在内存里：容器重启会丢掉等待，Cloudflare Durable Objects 无法休眠，Pi Roam 的 55 MiB Worker 也会被撑爆。

- **`v1.11.0` 解法：第六任务态 `sleeping` + 类型化信号 `defineSignal()` + 可挂起工具 `ToolPark` / `GateSleep`**
  - 任务通过 `runtime.sleepUntil(until, checkpoint)` 或 `{ status: "sleeping", checkpoint, until?, signals? }` 彻底释放调用实例；
  - 审批门禁在 `beforeTool` 钩子返回无标签的 `{ sleep: { until?, signals? } }`（`GateSleep`），工具自身在 `execute()` 返回带标签的 `ToolPark`（`sleep` 或 `wait`）；
  - 外部审批通过 `harness.signal()` / `tx.signal()` 投递强类型信号唤醒任务，子智能体则借内置信号 **`SubmissionSettled`**（`notify: { taskId, key }`）实现零内存驻留等待；
  - 宿主读取 **`harness.wake()`**（`{ active, at? }`）即可在全员休眠时安全退出进程，靠外部闹钟在 `at` 时刻重新唤醒！
  - 👉 深入阅读：[5.1–5.2 休眠与信号](/zh-CN/pi-durable/ch05/section-02) · [6.4 工具挂起与 `ToolPark`](/zh-CN/pi-durable/ch06/section-04) · [11.1 内核演进](/zh-CN/pi-durable/ch11/section-01)

### 墙 2：每个流式 Token 和每行工具日志都写一次盘——SQLite 事务和 SSD IOPS 直接打穿！

在 40 行原型里，每打印一行 `chunk` 就调用一次同步 `commit()` 落盘。一个流式回答加长日志命令会产生几十上百次磁盘事务，远程磁盘下直接把交互拖成幻灯片。

- **`v1.11.0` 解法：延迟提交 Deferred Commits（修订不变量 #3，`persistWithinMs = 1000`）**
  - 流式部分响应、生成尝试标记与运行中工具输出使用 `{ persistence: { kind: "deferred", withinMs? } }`（默认 `settings.progress.persistWithinMs = 1000` ms）；
  - 严格限定**仅适用于现有 `history: "latest"`、`fork: "initial"` 的对话文档**（如 `pi.live`）：内存采纳后**立刻对所有 `watch()` 与视图可见**，但底层操作经 Chord `PendingOps` 折叠暂存，等到下一次读取/修改 `pi.live` 的正式提交或满 1 秒时才统一刷盘；
  - 实测将 SQLite 事务次数减少 **5.7×–27×**、磁盘写入减少 **2.9×–9×**，代价只是崩溃时最多损失窗口内尚未刷盘的流式进度——核心条目、意图检查点、工具结果与业务文档依然严格先落盘后可见！
  - 👉 深入阅读：[1.3 核心规则与不变量 #3](/zh-CN/pi-durable/ch01/section-03) · [6.2 实时文档与延迟提交](/zh-CN/pi-durable/ch06/section-02)

### 墙 3：128 个并发对话共用一条串行队列——单次 4 ms 存储延迟把吞吐锁死在 5 runs/s！

在 40 行原型里，`line = line.then(...)` 在等待 `atomicWriteToDisk()` 返回期间死死占着队列。只要底层存储每次往返耗时 4 ms（如远程 SQLite 或 Durable Object），无论有多少不相关的并发对话，全进程每秒最多只能做 ~250 次提交（约 ~5 runs/s）。

- **`v1.11.0` 解法：组提交 Group Commit（`Storage.commit(batches, receive, context)`）**
  - 变更串行队列仍一次只运行一个回调，但准备完毕的批次立刻交给队列外的写入器做批量提交，把积攒的多个无冲突批次打包进**单次存储往返 / 单次 SQL 事务**（每个逻辑提交仍保留各自独立的 `Seq` 与历史边界）；
  - 任何后续回调只要首次触及存在未发布写入的键就会自动等待前序批次落盘发布，绝不读脏数据；一旦某批次被校验拒绝，前序合法前缀提交发布、被拒批次返回原因、Session 进入 `SessionFailed`；
  - 在 4 ms 存储延迟下，128 并发会话吞吐从 ~5 runs/s 飙升至 **~440 runs/s**，2,048 会话配合 O(1) 调度器可达 **805 runs/s**！
  - 👉 深入阅读：[2.2 组提交与变更串行队列](/zh-CN/pi-durable/ch02/section-02) · [2.3 `SessionFailed` 与失败语义](/zh-CN/pi-durable/ch02/section-03) · [9.1 存储契约](/zh-CN/pi-durable/ch09/section-01)

### 墙 4：命令跑在远端服务器或 Windows 上，断网/合盖后子进程泄漏、交互终端直接阵亡！

40 行原型假设 `tool.exec()` 就在本机跑个 `child_process`。但真实编码智能体需要操作远端开发机、容器或 Windows 机器：断网后远端残留孤儿孙进程、笔记本一合盖正在跑 `vim` / `tail -f` / 编译的 PTY 终端就彻底断开。

- **`v1.11.0` 解法：`@earendil-works/pi-env` Rust 守护进程与 `pi-env hold`**
  - 所有文件与进程访问统一经由抽象接口 `ExecutionEnv`；
  - 远端/Windows 经由 18.5K 行 Rust 编写的 `pi-env` 守护进程承载（二进制分帧协议 v1、Linux `pidfd` 与 Windows Job Objects 整棵进程树清理）；
  - 启用 `keep` 模式时，守护进程分叉独立的 **`pi-env hold`** 进程托管 PTY 并持有 **4 MiB 输出环形缓冲**——哪怕客户端断网、合盖或 Pi 重启，重新连接即可通过 `ptyAttach` 无缝接回活生生的终端会话！
  - 搭配 `pi-env http`（让本地 Agent 透明访问远端内网 HTTP/MCP）与 `pi-env agent`（Radius `X25519MLKEM768` 后量子反向中继），无需公网 IP 也能安全操控远端机器。
  - 👉 深入阅读：[9.5 执行环境 `ExecutionEnv`](/zh-CN/pi-durable/ch09/section-05) · [11.3 `pi-env` 守护进程与中继架构](/zh-CN/pi-durable/ch11/section-03)

---

## 全书导览地图：把 40 行原型放大成整套生产架构

现在你已经握住了 Pi Durable 的核心心智模型。下面这张地图把刚才的每一行代码直接映射到第 1–11 章的完整工程实现：

| 你刚才写/碰到的概念 | 对应章节 | 本章解决的真实工程问题 |
| --- | --- | --- |
| 四重脑裂、17 次提交与八大不变量 | [第 1 章 · 模型](/zh-CN/pi-durable/ch01/section-01) | 全局四层栈、核心规则、延迟提交不变量与端到端追踪 |
| `commit(tx)`、单队列、组提交与 `SessionFailed` | [第 2 章 · 会话与提交](/zh-CN/pi-durable/ch02/section-01) | 统一 ID 空间、组提交重叠落盘、先读后写与优雅 `close()` |
| 对话记录、10 条上下文推导规则、分叉与交接 | [第 3 章 · 对话与上下文](/zh-CN/pi-durable/ch03/section-01) | 如何在崩溃/乱序/分叉下总能合成合法提供商上下文、基线前移缓存保活 |
| 同事务应用状态 `docs`（`checkpointWhen`） | [第 4 章 · 文档](/zh-CN/pi-durable/ch04/section-01) | 作用域、分叉策略、Base+Delta 裁剪、`LiveDoc` v4 与 `NestedCallDoc` |
| 状态机、`sleeping`、信号、三明治与结构化并发 | [第 5 章 · 任务](/zh-CN/pi-durable/ch05/section-01) | 六态任务、`defineSignal`、副作用三明治、`restartLimit`、两阶段中止树 |
| 收件箱、`pi.live`、9 阶段生成、工具重放与压缩 | [第 6 章 · 运行](/zh-CN/pi-durable/ch06/section-01) | `input`/`write`/`continue`、`admit()`、`afterFailedRun`、工具挂起与压缩预算 |
| 扩展、10 种钩子、`pi-schema` 工具与子智能体 | [第 7 章 · 扩展与智能体](/zh-CN/pi-durable/ch07/section-01) | 扩展热重载、审批门禁 `GateSleep`、单条目最小系统补丁、挂起式子智能体 |
| 窗口化视图、`ConversationTranscript` 与任务图 | [第 8 章 · 观察](/zh-CN/pi-durable/ch08/section-01) | 地址跟随 `DocumentWatch`、10,000 op 折叠、`inspect()` 排障 |
| SQLite v3 / JSONL / IndexedDB / Store 与环境 | [第 9 章 · 存储与环境](/zh-CN/pi-durable/ch09/section-01) | 5 种存储后端、Cloudflare DO、JSONL `readOnly`/`flushDir` 与 `ExecutionEnv` |
| 实战架构、`spec §12` 避坑清单与能力边界 | [第 10 章 · 实践](/zh-CN/pi-durable/ch10/section-01) | 组装编码智能体、线上高频踩坑审查清单与系统非目标 |
| `v1.11.0` 全景、Chord v2 接缝与 `pi-env` 守护进程 | [第 11 章 · v1.11 演进](/zh-CN/pi-durable/ch11/section-01) | `StoreStorage`、`registryReader`、Codemode 挂起与远程/中继执行 |

> **下一步**：直接翻开 [如何阅读本书与第一个可运行的对话 →](/zh-CN/pi-durable/preface) 跑通你的第一个 SQLite 持久化对话，或直接进入 [第 1.1 节 · Pi Durable 的用途 →](/zh-CN/pi-durable/ch01/section-01)。
