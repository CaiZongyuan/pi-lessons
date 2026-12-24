---
title: "来源"
---

<div class="section-kicker">PI DURABLE / R.6 · P. 187</div>

# 来源



本书引用的全部内容，以及校对所依据的 **`v1.11.0`** 提交。



仓库为 `github.com/earendil-works/pi`，包位于 `packages/durable`（远程守护进程位于 `packages/env`，沙盒位于 `packages/codemode`），版本为 **`@earendil-works/pi-durable 1.11.0`**，对应提交 **`a6f957f279`**（原 1.0.3 书稿捕获记录来自提交 `5b6c792`，正文中凡与 `v1.11.0` 不一致处均已对照 `a6f957f279` 完成修订）。除以 `research/` 或 `packages/` 开头的路径外，其余路径均相对于 `packages/durable/`。



## 文档与源码



|路径|引用形式|内容|
|---|---|---|
|`docs/spec.md`|`spec §N`|7,744 行规范性说明（含延迟提交、休眠与信号、窗口化观察、组提交与 §12 踩坑清单）|
|`docs/group-commit.md`|`group-commit`|Session 组提交设计与 5 种存储后端前缀拒绝语义|
|`docs/suspendable/spec.md`, `book.md`|`spec suspendable §N`|可挂起工具（`ToolPark`）、门禁（`GateSleep`）与 `onYield` 审查任务规范|
|`README.md`, `CHANGELOG.md`|`README §X`, `CHANGELOG`|包使用指南与 `1.0.0` 至 `1.11.0` 全版本变更记录|
|`src/index.ts, src/types.ts, src/errors.ts, src/signals.ts`|`src/...`|公开接口、记录与存储类型、6 个根错误类与类型化信号|
|`src/session/`|`src/session/...`|Session、组提交写入器、延迟提交、事务、分叉、地址跟随式观察|
|`src/harness/`|`src/harness/...`|Harness、调度器、内置任务/文档、窗口化视图、`ConversationTranscript`、任务图、`registryReader`（原 `events.ts` 已于 `v1.5.0` 移除）|
|`src/storage/`|`src/storage/...`|Memory、SQLite（schema v3，含 Node 与 Cloudflare DO）、JSONL（含 `readOnly` 与 `flushDir`）、IndexedDB、StoreStorage（Chord v2）|
|`src/env/, src/tools/, src/codemode/, src/tool-search/, src/images/`|`src/...`|执行环境、内置工具（含 `powershell`）、Codemode 扩展、工具检索、Photon / `pi-images` 图像缩放|
|`src/testing/`|`src/testing/...`|存储一致性套件（32 用例）、环境一致性套件（29 用例）、`commitWrites()` 与基准测试|
|`packages/env/docs/{protocol,http,agent,paths}.md`|`packages/env/...`|`@earendil-works/pi-env` 二进制协议、HTTP 载波、Radius 中继与平台目录规范|
|`packages/chord/src/watch.ts`|`chord/watch`|统一 `WatchHandle`、`WatchCall`、`WatchEnd` 与 `MAX_PENDING_OPS`（10,000）|
|`test/*.test.ts`|`test/...`|行为、恢复、迁移与隔离测试|



## 示例与运行结果（`00`–`48`，共 49 个）



|示例|展示内容|
|---|---|
|`ex 00–05`|Session 层：对话、文档、分叉、有所有者的对话、观察与监听|
|`ex 06–11`|Harness、配置、对话、上下文、注册表重新加载、扩展状态|
|`ex 12–13`|一个持久化任务；关闭、重新打开并继续|
|`ex 14–19`|聊天、系统提示词、真实模型、编码工具、打印模式、JSON 模式|
|`ex 20–21`|繁忙期间的收件箱；晚加入|
|`ex 22–24`|前台与后台子智能体；子任务|
|`ex 25`|压缩：后台、手动、溢出|
|`ex 26–31`|编码智能体、计划模式、审查者、每段对话的沙箱、工具覆盖、重新加载和重启|
|`ex 32–37`|编辑后测试、`maxTurns` 与 `continue`、事务内 `admit()`、`StoreStorage`、窗口化视图与 `registryReader`|
|`ex 38–43`|类型化信号、人工提问休眠、Webhook 等待、工具轮询、并行子任务、挂起式子智能体|
|`ex 44–48`|审批门禁（`GateSleep`）、`onYield` 审查任务、`afterTools` 终止、图像缩放适配、`onRunEnd` 观察钩子|



示例位于 `packages/durable/test/examples/NN-*.ts`；原 1.0.3 采集输出位于 `research/runs/NN-*.txt`（引用为 `run NN`）。示例 16 需要真实模型，其余大多使用 pi\-ai 的 `faux` 提供商。



## 采集工具（1.0.3 基线记录）



|文件|内容|
|---|---|
|`README.md, NOTES.md`|每个产物如何生成；观察到的行为与文档的差异|
|`sqlite-schema.sql, sqlite-rows*.txt, sqlite-commits.txt`|SQLite 模式与一个轮次结束后的每一行、运行中的行、提交日志|
|`jsonl-dir/, jsonl-dir-midrun/, jsonl-*.txt`|一个轮次结束后及运行期间的 JSONL 目录、清单、提交日志|
|`crash-README.md, crash-*.txt`|在两次工具调用期间发送 `SIGKILL`，然后重新打开并恢复|
|`task-transitions.txt, task-graph.txt`|每次任务记录状态转变；任务图帧|
|`watch-ops.txt, view-final.json`|视图监听帧、最终视图|
|`inbox-steps.txt, context.txt`|繁忙期间的收件箱和提交请求；原始条目与模型上下文的对照|



## 网络来源



|来源|用途|
|---|---|
|Earendil Engineering，“Pi Durable”，2026 年 10 月 1 日，https://earendil\.com/posts/pi\-durable/|只用于说明动机；绝不用作 API 事实依据|



来源：`package.json`；`README.md`；`CHANGELOG.md`；`docs/spec.md`；`test/examples/00..48`。
