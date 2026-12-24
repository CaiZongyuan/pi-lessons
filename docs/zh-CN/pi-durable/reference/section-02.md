---
title: "内置种类"
---

<div class="section-kicker">PI DURABLE / R.2 · P. 179</div>

# 内置种类



在 `v1.11.0` 中，六种条目、六种文档、三种内置任务与一种内置信号承载着每一次运行；它们全部使用保留的 `pi.` 前缀命名。



种类是随每条记录一起存储的名称，因此绝不能改变。`pi.` 前缀只是约定上保留；重复使用它会与 Harness 冲突，参见“容易踩坑的契约”（原书第 163 页）。代码中用来命名各个种类的标记列于 R\.1（原书第 172 页）。



## 条目种类（6 种）



|种类|模型消息|写入者|参见|
|---|---|---|---|
|`pi.user`|`[UserMessage]`|提交请求、`onYield` 的继续运行|3\.1（原书第37页）|
|`pi.assistant`|`[AssistantMessage]`，任何停止原因|生成任务|6\.3（原书第91页）|
|`pi.system`|`[SystemMessage]`，`content: ""`|生成准备阶段（单条目最小增量或头指针后完整基线）|7\.5（原书第115页）|
|`pi.tool-result`|`[ToolResultMessage]`；`data: { diagnostics }`|工具任务；未提供调用由工具任务结算 `tool_unavailable`|6\.4（原书第94页）|
|`pi.reset`|无，或作为交接的 `[UserMessage]`；`head: "self"`|`reset()`、工具的 `control.handoff`（继续同一次运行）|3\.4（原书第46页）|
|`pi.compaction`|`[UserMessage]` 摘要；`head` = 第一个保留条目；`data: { reason }`|压缩任务|6\.5（原书第97页）|



## 文档种类（6 种）



|种类|作用域 · 版本|历史 · 分叉|何时存储完整副本|保存内容|参见|
|---|---|---|---|---|---|
|`pi.agent`|`conversation` · v1|`rewindable · asOf`|每次变更|模型、思考级别、扩展和工具名称、指令、`maxTurns`、`cwd`|7\.2（原书第106页）|
|`pi.provider`|`conversation` · v1|`latest · initial`|每次变更|`sessionId`，一个 UUIDv7|6\.3（原书第91页）|
|`pi.live`|`conversation` · **v4**|`latest · initial`|没有任何运行中的工作时|`run`（含 `turns`/`first`/`afterRun`/`yield`）、`generation`、`tools`、`nestedTools`、`compactions`、空闲期保留的 `runFailure` 与 `compactionFailure`|4\.4 / 6\.2|
|`pi.inbox`|`conversation` · v1|`latest · initial`|为空时|`items`：排队中的引导输入（可含 `onAbort: "keep"`）、后续输入、写入|6\.1（原书第84页）|
|`pi.usage`|`conversation` · v1|`latest · initial`|每次变更|按 `provider/model` 划分的模型用量，按名称划分的工具用量|6\.6（原书第100页）|
|`pi.tool.nested-call`|`task` 文档族 · v1|随父任务退役|`() => false`|`NestedCallDoc`：嵌套工具调用或带键子任务的 `kind`、`taskId` 与 `NestedToolExecutionResult`|4\.4 / 6\.4 / 11\.1|



前五个对话文档随对话（或其分叉）创建，并以 `docs["pi.…"]` 出现在对话视图中；第六个 `NestedCallDoc` 属于发起嵌套调用的工具任务，随该任务自动退役。



## 内置任务种类（3 种）



|种类|版本|阶段|职责|参见|
|---|---|---|---|---|
|`pi.generation`|**v3**|`prepare, request, retry, poll, tools, afterTools, yield, finish, drain`（9 阶段）|构造提示词、调用模型、重试/轮询、协调工具轮次、运行 `afterTools`/`onYield`/`afterRun` 子任务与释放运行|6\.3（原书第91页）|
|`pi.tool`|**v5**|`call, execute, parked`（3 阶段）|解析工具、校验参数、运行 `beforeTool`（支持 `GateSleep`）、提交意图、运行 `execute()`（支持 `ToolPark` 与嵌套调用）、运行 `afterTool`、提交结果|6\.4（原书第94页）|
|`pi.compaction`|v1|`select, summarize, retry`（3 阶段）|选择旧条目、生成摘要、重试退避并放入摘要|6\.5（原书第97页）|



每个注册表都包含这三个内置任务，不能移除或替换。（此外 `@earendil-works/pi-durable/codemode` 扩展附带 `pi.codemode.deadline` 任务以及 `pi.codemode.run` / `pi.codemode.journal` 任务文档。）



## 内置信号（1 种）



|令牌|名称|载荷类型|说明|参见|
|---|---|---|---|---|
|`SubmissionSettled`|`pi.submission-settled`|`SettledSubmissionRecord`|提交请求携带 `notify: { taskId, key }` 时，在结算该请求的同一原子提交中自动投递|5\.2 / 7\.7|



来源：`v1.11.0` `src/entries.ts`；`src/harness/{agent,provider,live,inbox,usage,generation,tool,compaction,registry}.ts`；`src/signals.ts`；`spec §2.2, §5.7, §8`。
