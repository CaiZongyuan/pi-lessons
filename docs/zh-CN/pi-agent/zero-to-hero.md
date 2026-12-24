---
title: "Lesson 0：从 0 手搓 60 行 Mini-Pi"
description: "Pi Agent Zero to Hero 起步课：从 15 行流式调用演化到 60 行 Mini-Pi，再带着 5 个核心问题读懂全书"
---

<div class="section-kicker">0.0 / ZERO TO HERO · LESSON 0</div>

# 从 0 手搓 60 行 Mini-Pi

---

> **读法建议（Zero to Hero）**：在翻开 12 个包、26.5 万行 `v1.11.0` 源码之前，别先背概念。我们用**同一个真实任务**——**「给 `src/utils.ts` 补单测并跑通」**——从 15 行裸代码开始，写一版、亲眼看它崩一次、再补一层承重墙。10 分钟后，你会发现 Pi Agent 整本书的每一章都不是凭空设计出来的，而是被真实故障逼出来的最小解。

<LiveLab id="Z.0" />

---

## 第一版：15 行裸 `stream()`（有大脑，没手脚）

先把一切框架忘掉。要让模型帮你“给 `src/utils.ts` 补单测并跑通”，最朴素的写法就是调用 `@earendil-works/pi-ai` 发一次流式请求：

```ts
import { builtinModels } from "@earendil-works/pi-ai/providers/all";

const models = builtinModels();
const model = models.getModel("anthropic", "claude-sonnet-4-5")!;

const s = models.streamSimple(model, {
  systemPrompt: "你是一名编码助手。",
  messages: [{ role: "user", content: "给 src/utils.ts 补单测并跑通", timestamp: Date.now() }],
  tools: [readTool], // 告诉模型它可以调用 read({ path })
});

for await (const ev of s) {
  if (ev.type === "text_delta") process.stdout.write(ev.delta);
}
const reply = await s.result();
console.log("\nstopReason =", reply.stopReason);
```

### 跑起来看它怎么崩

我们跟踪这一次调用：

```text
[USER]   "给 src/utils.ts 补单测并跑通"
[PI-AI]  start → text_delta("我先读取 src/utils.ts") → toolcall_start("read")
         → toolcall_delta('{"path":"src/utils.ts"}') → toolcall_end
[PI-AI]  done · stopReason = "toolUse"
```

**为什么立刻卡死了？**
因为 `models.streamSimple()` 只负责**一次** HTTP/SSE 往返。模型礼貌地吐出一个结构化的 `toolCall`（`read("src/utils.ts")`），把 `stopReason` 设为 `"toolUse"`，然后**等待调用方把文件读出来再喂回去**。没有工具执行器、没有外层循环，程序在打印出 `stopReason = toolUse` 后就退出了——它是一颗装在玻璃罐里的大脑，没有手脚。

---

## 第二版：40 行 `while (toolCalls)` 极简编码循环

要让大脑长出手脚，只需要在外面套一个 `while` 循环：只要模型发出 `toolCall`，我们就执行对应工具，把 `toolResult` 追加进 `messages`，再发下一轮请求：

```ts
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const tools: Record<string, (args: any) => string> = {
  read: ({ path }) => readFileSync(path, "utf8"),
  write: ({ path, content }) => { writeFileSync(path, content); return `Wrote ${path}`; },
  bash: ({ command }) => execSync(command, { encoding: "utf8" }),
};

const messages: Message[] = [
  { role: "user", content: "给 src/utils.ts 补单测并跑通", timestamp: Date.now() },
];

while (true) {
  const s = models.streamSimple(model, { systemPrompt, messages, tools: toolDefs });
  for await (const ev of s) {
    if (ev.type === "text_delta") process.stdout.write(ev.delta);
  }
  const reply = await s.result();
  messages.push(reply);

  const calls = reply.content.filter((b) => b.type === "toolCall");
  if (calls.length === 0) break; // 模型不再调用工具，任务结束

  for (const call of calls) {
    let text = "", isError = false;
    try { text = tools[call.name](call.arguments); }
    catch (err: any) { text = err.message; isError = true; }

    messages.push({
      role: "toolResult",
      toolCallId: call.id,
      toolName: call.name,
      content: [{ type: "text", text }],
      isError,
      timestamp: Date.now(),
    });
  }
}
```

### 顺风局看起来很美……

在理想情况下，这 40 行代码真的能把任务跑通：

```text
Turn 1: read("src/utils.ts")         → 拿到 parseDate / clamp 两个函数源码
Turn 2: write("src/utils.test.ts")   → 写入 6 条边界单测
Turn 3: bash("pnpm test")            → 退出码 0，6 passed
Turn 4: assistant("单测已补齐并通过") → calls.length === 0 → break！
```

### ……直到 3 个真实生产故障轮番击穿它

只要把这个 40 行玩具放进真实开发场景，跑不到 10 分钟它就会从三个完全不同的方向炸掉：

1. **痛点 A：中途插话纠偏（Mid-run Steering）**
   Turn 2 刚写完 `utils.test.ts`、Turn 3 正在跑 `pnpm test` 时，你一眼瞥见它用了 `jest` 语法，立刻打字喊停：**“项目用 Vitest，别用 Jest，改完顺手跑一下 lint”**。
   40 行循环此刻卡在 `execSync` 或 `for await` 里，**根本没有队列接你的新消息**。你只能按 `Ctrl+C` 粗暴杀进程——内存里的 `messages` 瞬间蒸发，或者残留下没有配对 `toolResult` 的悬空 `toolCall`。

2. **痛点 B：长会话上下文溢出（Context Overflow）**
   假设 `pnpm test` 连续报错、你又让它顺手修三个边缘 Bug，到了第 35 轮，满屏日志把 `messages` 撑过了模型的 `contextWindow`。提供商直接甩回 `HTTP 400: prompt is too long`。
   如果你拍脑袋写一句 `messages = messages.slice(-10)` 来截断？**更惨**：一刀刚好切在 `assistant(toolCall)` 和 `toolResult` 中间，几乎所有厂商协议都会因为“孤儿 `toolResult`”直接拒绝请求！而且 `messages` 全在内存里，想回退到“改坏前”的分支重来？做不到。

3. **痛点 C：参数校验失控与跨模型切换炸协议**
   - 模型在 `write` 一个 5,000 行测试文件时，若每个 `toolcall_delta` 都把累积字符串整段 `JSON.parse`，时间复杂度会退化为 **O(n²)**；而且在严格 CSP / Cloudflare Workers 环境下，依赖 `new Function` / `eval` 的传统校验器根本无法运行；模型偶尔还会吐出畸形 JSON 参数或未闭合的字符串。
   - 写单测写到一半，Claude 额度吃紧，你想切到 GPT 或 Gemini 续聊：Claude 写的 `thinking` 块与签名、OpenAI Responses 带竖线的 `call_abc|fc_0123` 工具 ID、以及上一轮被 `Ctrl+C` 中止的半截回复，直接塞给新提供商必报 400！

---

## 第三版：60 行 Mini-Pi——补齐 5 道核心承重墙

Pi Agent（`v1.11.0`）的所有精妙设计，本质上都是在上述 40 行循环之外，**不多不少地架起了 5 道承重墙**。把它们浓缩成 60 行可一眼看透的架构骨架，就是完整的 Mini-Pi：

```ts
// 承重墙 1：双队列（Steering 内循环插队 vs Follow-up 外循环收尾排队）
const steeringQueue: AgentMessage[] = [];
const followUpQueue: AgentMessage[] = [];

// 承重墙 2：零 eval 的 pi-schema 闭包编译器（单次校验 ~31 ns）
const validators = new Map(toolDefs.map((t) => [t.name, compile(t.parameters, { coerce: true })]));

// 承重墙 3：仅追加 JSONL 树（每行 id / parentId，绝不原地篡改历史）
function appendEntry(entry: SessionEntry) {
  entry.parentId = leafId;
  appendFileSync(sessionFile, JSON.stringify(entry) + "\n"); // 失败则事务回滚内存树
  leafId = entry.id;
}

async function runMiniPi(userPrompt: string) {
  appendEntry(makeMessageEntry({ role: "user", content: userPrompt }));
  let pending: AgentMessage[] = [];

  // 外层循环：处理 Follow-up（等智能体原本要停下来时再接棒）
  while (true) {
    // 内层循环：工具调用 + Steering 纠偏
    while (true) {
      // 承重墙 4：每次请求前从 JSONL 树投影上下文；超阈值沿非 toolResult 边界安全压缩
      let projected = projectActiveBranch(sessionFile, leafId);
      if (estimateTokens(projected) > model.contextWindow - RESERVE_TOKENS) {
        const cutId = findSafeCutPoint(projected, KEEP_RECENT_TOKENS); // 绝不切在 toolResult 上
        appendEntry(await summarizeIntoCompactionEntry(projected, cutId));
        projected = projectActiveBranch(sessionFile, leafId);
      }

      // 承重墙 5：跨提供商两遍改写（v1.3+ 丢弃异构 thinking、规范化 ID、补齐孤儿结果）
      const wireMessages = transformMessages(projected, model, normalizeToolCallId);
      const stream = models.streamSimple(model, { messages: wireMessages }); // O(n) ToolCallArgumentsStream
      const reply = await stream.result(); // 带 durationMs、usage、cost
      appendEntry(makeMessageEntry(reply));

      if (reply.stopReason === "error" || reply.stopReason === "aborted") break;

      const calls = reply.content.filter((b) => b.type === "toolCall");
      if (calls.length > 0) {
        // 串行预检（pi-schema 校验 + beforeToolCall 权限闸门）→ 并发执行 → 按源码序写入 toolResult
        // 若中途 abort，为每个未执行调用合成 "Operation aborted" toolResult，保持配对完整
        for (const res of await executeToolBatch(calls, validators, signal)) {
          appendEntry(makeMessageEntry(res));
        }
      }

      // 每轮结束检查 Steering 队列：有中途纠偏消息则立刻注入下一轮
      pending = drain(steeringQueue);
      if (pending.length > 0) { pending.forEach(appendUser); continue; }
      if (calls.length === 0) break; // 无工具调用、无 Steering → 退出内层循环
    }

    // 内层退出前检查 Follow-up 队列（如“补完单测后顺便跑 lint”）
    const followUps = drain(followUpQueue);
    if (followUps.length === 0) break;
    followUps.forEach(appendUser);
  }
  emit({ type: "agent_settled", aborted: signal.aborted }); // 真正的“全部跑完”信号！
}
```

### 用同一任务再走一遍 60 行 Mini-Pi

看看「给 `src/utils.ts` 补单测并跑通」现在如何丝滑穿过全部 3 个故障：

1. **Turn 1–2（中途插话）**：`write("src/utils.test.ts")` 刚执行完，你在终端敲入“改用 Vitest，跑完再 lint”并回车（Steering）+ `Alt+Enter` 排队一条“更新 README 测试命令”（Follow-up）。
   - 当前批次工具不会被打断，完整落盘；
   - 紧接着内层循环在 `turn_end` 后立刻拉取 Steering，Turn 3 模型立刻把测试改写为 Vitest 并跑通 `pnpm test && pnpm lint`；
   - Turn 4 模型准备收工时，外层循环再拉出 Follow-up，开启 Turn 5 更新 README，最后只发**一次** `agent_settled { aborted: false }`。
2. **第 35 轮（窗口告警）**：`prepareNextTurn` 发现上下文超过 `contextWindow - 16,384`，`findProjectedCutPoint` 向后回溯保留最近 `20,000` token，自动绕开所有 `toolResult` 找到安全切点，把早期历史浓缩为一条带系统提示词快照的 `compaction` 条目写入 JSONL——原始历史一行不删，下一次 `prepareRequest` 投影却立刻瘦身。
3. **中途换模型**：你按 `Ctrl+L` 从 Claude 切到 GPT-5。`transformMessages()` 在内存里把 Claude 的 `thinking` 块直接丢弃（`v1.3.0+` 避免污染新模型可见正文）、把被中止的半截轮次跳过、把工具 ID 映射成目标 API 合法格式，无缝继续调试 `src/utils.ts`。

下面的交互实验室就是 Pi 真实的双层循环与双队列状态机——试着在工具执行中途分别点击注入 **Steering** 和 **Follow-up**，亲自观察它们在哪个精准节点生效：

<LiveLab id="3.1" />

---

## 为什么还没到终点？当 `SIGKILL` 劈中正在跑的 `bash`

60 行 Mini-Pi 已经抓住了 **Pi Agent（本书）** 的全部灵魂。但请再多问一句：**如果 `bash("pnpm test && deploy")` 跑到第 6/10 行时，笔记本合盖断电或进程吃了一记 `SIGKILL`，磁盘上的 JSONL 会剩下什么？**

- 磁盘停在 `assistant(toolCall: deploy)` 这一行，没有任何“工具已开始运行”或“前 6 行日志”的持久化记录；
- 重启后没人知道 `deploy` 究竟有没有真的部署出去——盲目重跑可能触发双倍部署！

这就是 Pi 家族三本书的完整演进脉络：
- **本书 · Pi Agent**：吃透单机智能体内核（`pi-ai`、`pi-agent-core`、`pi-coding-agent`、`pi-schema`、`pi-mcp`、`pi-codemode`、`pi-tui`）。
- **[Pi Durable](/zh-CN/pi-durable/)**：引入原子提交、`replay: "safe" | "unsafe"` 副作用三明治、6 态可休眠任务与 `pi-env` 远程执行守护进程，把任意 `SIGKILL` 变成可确定恢复的暂停。
- **[Pi Roam](/zh-CN/pi-roam/)**：在 Chord v2 四阶段热重载、55 MiB 独立会话 Worker 与 World 分层权限引擎之上，把一切组装成“一人一台常驻个人平台”。

---

## 带着这 5 个问题读全书

现在你可以合上玩具代码，带着下面 5 个具体问题进入正文——每个问题都直接锚定到本书的一组核心章节：

| # | 带着这个问题去读 | 答案在哪几章 | 你会拿走什么硬核结论 |
|---|---|---|---|
| **1** | 44 个提供商、11 种聊天传输协议千差万别，Pi 如何用同一套 12 事件流抽象它们，并保证中途切模型不炸？ | **[第 1 章](/zh-CN/pi-agent/ch01/what-pi-is-for)** · **[第 2 章](/zh-CN/pi-agent/ch02/providers-models)** | 统一 `AssistantMessageEvent`、O(n) `ToolCallArgumentsStream`、15% 上下文余量、跨模型丢弃 `thinking` 的两遍 `transformMessages()`、Bedrock 节流重试与 10 种 OAuth（含 DPoP） |
| **2** | 为什么 `agent_end` **不是**一次 `prompt()` 的终点？内存里的 `messages` 为什么改了也不算数？ | **[第 3 章](/zh-CN/pi-agent/ch03/agent-loop)** | 双层 `runLoop` + Steering/Follow-up、串行预检/并发执行/源码序重排、顺序模式中止补齐 `"Operation aborted"`、以及 `prepareRequest` 永远以 JSONL 投影覆盖内存的铁律 |
| **3** | 为什么修改系统提示词或增删工具不会击穿提供商的前缀缓存？长会话压缩如何永不切碎工具配对？ | **[第 4 章](/zh-CN/pi-agent/system-prompt)** | 10 类具名分节（含 `v1.11` 新增 `<model>`，默认 6 节）增量补丁、8 个内置工具与 `edit` 6 道拒绝闸门、仅追加 JSONL 树与非 `toolResult` 压缩切点 |
| **4** | Pi 为什么坚持极简核心，把子智能体、权限弹窗、MCP 与 Codemode 全部做成扩展？ | **[第 5 章](/zh-CN/pi-agent/ch05/configuration-models-auth)** · **[第 6 章](/zh-CN/pi-agent/ch06/mcp)** | 35 项扩展 API + 41 个事件（`tool_call`/`user_bash` 出错即拒绝）、4 种运行模式、无状态 MCP `2026-07-28` + `PipeTransport`、Codemode `inlineBudget=0` + `api()`、以及 `pi-tui` 自适应帧节流与 OSC 7501/7577 |
| **5** | 既然 Pi 进程默认用你的账户权限跑命令，真实的安全边界、零 `eval` 校验与生产隔离究竟怎么做？ | **[第 7 章](/zh-CN/pi-agent/ch07/security)** · **[第 8 章](/zh-CN/pi-agent/ch08/evolution-104-to-111)** · **[参考资料](/zh-CN/pi-agent/reference/environment)** | 项目信任 ≠ 安全边界、4 套官方容器/Gondolin 微型虚拟机隔离矩阵、零 `eval` 的 `@earendil-works/pi-schema`、`AI_TELEMETRY_SCHEMA` 与 16 项 `DOC ≠ CODE` 源码复核 |

准备好跟踪一条真实提示如何落成 JSONL 中的 8 行了吗？下一站：**[1.1 Pi 的用途 →](/zh-CN/pi-agent/ch01/what-pi-is-for)**
