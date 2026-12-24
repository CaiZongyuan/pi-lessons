---
title: "错误与原因"
---

<div class="section-kicker">PI DURABLE / R.4 · P. 183</div>

# 错误与原因



`v1.11.0` 中抛出的全部错误类，以及工作异常结束时 Harness 存储的字符串：提交请求原因、任务结局、阻塞原因、工具诊断和监听结束 `WatchEnd.kind`。



出问题时，你会通过两种方式之一看到它。错误类会被抛出，由你的代码捕获。原因则是存储在记录（及 `pi.live.runFailure` / `compactionFailure`）上的字符串，因此能够保留到重启之后，供你稍后查询。



## 错误类



|类|导出位置|何时抛出|恢复方法|参见|
|---|---|---|---|---|
|`ReadAfterWrite`|包根|`Tx` 在第一次写表后又读表，或调用 `admit()` / `tx.signal()`|先读/接纳/发信号，再写表；Session 健康|2\.2（原书第29页）|
|`StorageRequestError`|包根|存储**读**方法遭遇非法请求（未知对话、跨扫描游标、非可回溯文档历史）；无持久化效果|仅该次读取失败，Session 健康（若自 `commit()` 抛出仍致命）|2\.3 / 9\.1|
|`SessionFailed`|包根|任意 `Storage.commit()` / `mintId()` 失败、批拒绝、采纳失败或 Session 内部簿记异常（取代旧 `StorageRejected` 与中毒 `Error`）|关闭并重新打开存储|2\.3（原书第33页）|
|`ReadOnlySession`|包根|在 `HarnessOptions.readOnly: true` 实例上尝试写入或启动调度|无写入，Session 保持只读可用|2\.3 / 10\.3|
|`ConversationBusy`|包根|对繁忙对话提交 `whenBusy: "reject"` 输入或 `continue`；携带 `conversationId`|无写入，Session 健康|6\.1（原书第84页）|
|`ConversationIdle`|包根|对空闲对话提交 `whenIdle: "reject"` 输入；携带 `conversationId`|无写入，Session 健康|6\.1（原书第84页）|
|`JsonlCorruptionError`|`.../storage/jsonl`|打开时发现已确认的提交数据缺失或损坏|从备份恢复|9\.3（原书第148页）|
|`JsonlStoragePoisonedError`|`.../storage/jsonl`|写入失败，且是否落地不确定；后端不可再用|关闭并重新打开|9\.3（原书第148页）|
|`FileError` / `ExecutionError`|`.../env`|环境的文件操作或 `exec` 失败；带错误码（`not_found`、`not_supported`、`timeout`、`aborted` 等）|按错误码处理|9\.5（原书第155页）|
|普通 `Error`|—|`"Session is closed"`（`close()` 开始后的任何调用）|打开新的 Harness|2\.3（原书第33页）|



## 提交请求未获回答的原因（含 `pi.live.runFailure.reason`）



|原因|何时设置|参见|
|---|---|---|
|`aborted`|撤回排队条目，或运行所属的任务中止|6\.1（原书第84页）|
|`run_failed`|前序运行失败时，`settings.afterFailedRun: "withdraw"` 自动撤回的排队输入|6\.1（原书第84页）|
|`stale`|头指针写入所指向的条目早于活动范围|3\.4 / 6\.1|
|`reset`|在 `postTools` 放入的外部排队重置使运行在回答之前结束（注：工具 `control.handoff` 继续运行）|3\.4（原书第46页）|
|`no_model`|智能体没有模型，或模型无法解析|6\.3（原书第91页）|
|`model_error`|提供商在重试后仍失败，或所需阻塞/溢出压缩失败；`detail` 是错误文本|6\.3 / 6\.5|
|`interrupted`|宿主在模型回答期间反复崩溃停止，耗尽 `settings.retry` 额度|6\.3（原书第91页）|
|`restart_limit`|生成任务连续无进展崩溃重启达到 `settings.restartLimit` 上限|5\.4 / 6\.3|
|`nothing_to_answer`|上下文末尾无待答的用户消息或工具结果（例如回答后再发 `continue`）|6\.1 / 6\.3|
|`turn_limit`|工具轮次达到对话的 `AgentState.maxTurns` 上限（可发 `continue` 续跑）|6\.1 / 6\.2|
|`faulted`|运行任务发生故障；`detail` 是错误消息|5\.6（原书第80页）|
|`missing_task, task_too_old, migration_failed`|阻塞的运行任务被中止，并成为孤儿任务|5\.4（原书第73页）|



## 任务结局与阻塞原因



|值|字段|含义|参见|
|---|---|---|---|
|`completed`|`outcome.status`|由任务连同结果一起提交|5\.1（原书第63页）|
|`failed`|`outcome.status`|由任务提交的预期失败，带有错误|5\.1（原书第63页）|
|`aborted`|`outcome.status`|任务的中止处理器运行，并选择了这一结局|5\.6（原书第80页）|
|`orphaned`|`outcome.status`|在没有代码可以运行该任务时中止；`reason` 说明原因|5\.6（原书第80页）|
|`faulted`|`outcome.status`|任务违反了规则（抛出异常、未取得进展、非法挂起）或扩展任务/中止处理器达到 `restartLimit`|5\.2 / 5\.4 / 5\.6|
|`missing_task, task_too_old, migration_failed`|`TaskGraphNode.blocked` / `TaskInspection` `blocked.reason`|当前注册表无法运行该任务（在任务图与 `inspect()` 中实时派生展示，中止时成为 `orphaned` 原因）|5\.4 / 8\.4|
|`model_error, no_model, restart_limit`|`failed` 的 `error.detail.reason`|内置任务无法取得回答或达到重启上限|5\.4 / 6\.3 / 6\.5|



## 工具诊断与监听结束（`WatchEnd.kind`）



|代码或 `kind`|位置|含义|参见|
|---|---|---|---|
|`tool_unavailable`|诊断|工具未被提供，或已无法解析|6\.4（原书第94页）|
|`invalid_arguments`|诊断|参数未通过 `pi-schema` 验证|7\.4（原书第112页）|
|`blocked`|诊断|`beforeTool` 钩子阻止了调用或抛出异常|7\.3（原书第109页）|
|`invalid_park`|诊断|`beforeTool` 的 `sleep` 或 `execute()` 的 `ToolPark` 违反规则|6\.4（原书第94页）|
|`tool_error`|诊断|`execute()` 抛出异常或环境构造失败|6\.4 / 7\.4|
|`exit_code`|诊断|`bash` / `powershell` 命令以非零退出码结束（返回 `isError: true`，任务仍为 `completed`）|7\.4（原书第112页）|
|`interrupted`|诊断|不安全的工具被崩溃打断|6\.4（原书第94页）|
|`restart_limit`|诊断|工具连续崩溃达到 `settings.restartLimit` 上限，不再重跑|5\.4 / 6\.4|
|`aborted, abandoned`|诊断|调用被中止，或带 `abandonOnRestart` 的任务在重启时被放弃|5\.4 / 6\.4|
|`truncated, full_output`|诊断|输出被截断；完整输出溢出到文件|7\.4（原书第112页）|
|`stopped`|`WatchEnd.kind`|调用了 `stop()`|8\.2（原书第129页）|
|`aborted`|`WatchEnd.kind`|附着时的取消 `Context` 被中止（或调用实例结束）|8\.2（原书第129页）|
|`ended`|`WatchEnd.kind`|被观察作用域拥有者正常结束（任务终结或 Session 关闭）|8\.1–8\.2|
|`listener_error`|`WatchEnd.kind`|监听器抛出异常；携带 `error: Error`|8\.2（原书第129页）|
|`failed`|`WatchEnd.kind`|Session 发生 `SessionFailed`（或适配器 `Observer` 遇 Session 关闭）；携带 `error: unknown`|8\.1–8\.2|



来源：`v1.11.0` `src/errors.ts`；`packages/chord/src/watch.ts`；`src/storage/jsonl/storage.ts`；`src/env/index.ts`；`src/session/session.ts`；`src/harness/{submissions,inbox,generation,live,scheduler,tool}.ts`；`src/tools/{read,bash}.ts`；`spec §5.4, §6, §8.3, §10.1`。
