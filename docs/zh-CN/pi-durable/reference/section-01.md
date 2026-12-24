---
title: "Harness 与 Conversation API"
---

<div class="section-kicker">PI DURABLE / R.1 · P. 172</div>

# Harness 与 Conversation API



`v1.11.0`（提交 `a6f957f279`）包根路径及其 22 个子路径的每一个公开入口，以及它的返回内容和本书中的说明位置。



用这些表格查找方法，以及解释它的章节。签名有所简化：`ctx` 是每个异步方法都接收的取消 `Context`，类型参数则被省略。权威依据是 `src/index.ts`、`package.json` 及其重新导出的文件。



## 包根路径：函数与类



|导出|签名|作用|参见|
|---|---|---|---|
|`Harness.open`|`(storage, options, ctx)`|在一份存储上打开 Harness；如果注册表缺少内置任务，就抛出异常|1\.2（原书第13页）|
|`createRegistry`|`()`|新建注册表；其中已包含内置任务|7\.1（原书第103页）|
|`registryReader`|`(chordRegistryValue, ctx)`|将 Chord 响应式注册表桥接为 Durable `RegistryReader`|11\.2|
|`createSession`|`(storage, options?)`|裸 Session：只有存储和组提交，没有智能体运行机制|2\.2（原书第29页）|
|`MemoryStorage`|`new MemoryStorage()`|内存存储，退出即丢失；适合测试|9\.4（原书第152页）|
|`ConversationTranscript`|`new ConversationTranscript(load, options?)`|客户端窗口组装器：`merge()`、`loadEarlier()`、`fillGap()`、`resume`|8\.2（原书第129页）|
|`defineDoc`|`(definition)`|声明一种文档种类（`checkpointWhen` 必选）|4\.1（原书第50页）|
|`defineDocFamily`|`(definition)`|声明一种拥有多个带键成员的文档种类（`checkpointWhen` 必选）|4\.1–4\.2|
|`defineEntry`|`(kind)`|声明一种条目种类，并带有 `is()` 类型检查|3\.1（原书第37页）|
|`defineTask`|`(definition)`|声明一个持久化任务；通过扩展注册它|5\.1（原书第63页）|
|`defineSignal`|`(definition)`|声明强类型 JSON 信号令牌（使用 `pi-schema`）|5\.2（原书第67页）|
|`defineExtension`|`(extension)`|声明一个扩展（只添加类型）|7\.1（原书第103页）|
|`defineTool`|`(tool)`|声明一个工具（`parameters` 使用 `pi-schema`）|7\.4（原书第112页）|
|`section`|`(key, render, { tag })`|声明一个系统提示词区段；除非 `tag: false`，否则包裹在标签中|7\.5（原书第115页）|
|`hook`|`(task, handlers)`|按名称匹配，为内置或自定义任务附加处理器|7\.3（原书第109页）|
|`hookTask`|`(task, input)`|构造供 `afterTools` / `onYield` / `afterRun` 返回的 `HookTask`|7\.3（原书第109页）|
|`wrapTool`|`(tool, wrapper)`|在扩展被选中的所有位置，包装该名称对应的工具|7\.4（原书第112页）|
|`wrapSection`|`(key, wrapper)`|包装该键对应的提示词区段|7\.5（原书第115页）|
|`configure`|`(tx, conversationId, change)`|在你已有的提交内部更改对话的智能体|7\.2（原书第106页）|
|`recordUsage`|`(tx, conversationId, bucket, key, usage)`|将宿主自身无条目的模型或工具花费记入 `pi.usage`|6\.6（原书第100页）|
|`ReadAfterWrite, StorageRequestError, SessionFailed, ReadOnlySession, ConversationBusy, ConversationIdle`|错误类|全部 6 个根错误类（旧版 `StorageRejected` 与 `watchEvents` 已移除）|R\.4（原书第183页）|



## 包根路径：标记与常量



|导出|类型|值|参见|
|---|---|---|---|
|`UserEntry, AssistantEntry, SystemEntry`|条目标记|`pi.user, pi.assistant, pi.system`|3\.1（原书第37页）|
|`ToolResultEntry, ResetEntry, CompactionEntry`|条目标记|`pi.tool-result, pi.reset, pi.compaction`|3\.1（原书第37页）|
|`AgentDoc, ProviderDoc, LiveDoc`|文档标记|`pi.agent, pi.provider, pi.live`（`LiveDoc` v4）|4\.4（原书第60页）|
|`InboxDoc, UsageDoc, NestedCallDoc`|文档标记|`pi.inbox, pi.usage, pi.tool.nested-call`|4\.4（原书第60页）|
|`GenerationTask, ToolTask, CompactionTask`|任务标记|`pi.generation`（v3）、`pi.tool`（v5）、`pi.compaction`|R\.2（原书第179页）|
|`SubmissionSettled`|信号标记|`pi.submission-settled`（提交请求结算自动投递）|5\.2 / 7\.7|
|`ROOT_CONVERSATION_ID`|常量|`1`|2\.1（原书第25页）|
|`DEFAULT_RETRY_POLICY, DEFAULT_COMPACTION_POLICY, DEFAULT_PROGRESS_POLICY, DEFAULT_RESTART_LIMIT`|常量|内置默认策略与重启上限（`5`）|R\.3（原书第180页）|
|`DEFAULT_HARNESS_IDENTITY, DURABLE_TELEMETRY_SCHEMA`|常量|默认身份与可观测性事件/指标模式|11\.2|



## 22 个子路径导出（`package.json`）



|导入路径|主要导出|参见|
|---|---|---|
|`.`（包根）|核心 API、内置令牌、`ConversationTranscript`、`MemoryStorage`、`createSession`|上表|
|`.../env`|`ExecutionEnv, FileSystem, Shell, FileChange, FileWatcher, FileError, ExecutionError`|9\.5（原书第155页）|
|`.../env/node`|`NodeExecutionEnv`|9\.5（原书第155页）|
|`.../codemode`|支持 `wait` (`policy: "any"`) 挂起与确定性重放的 QuickJS Codemode 扩展与 `CodemodeDeadlineTask`|11\.1|
|`.../tool-search`|按需工具发现与检索扩展|1\.2|
|`.../tools`|`CodingTools, createCodingTools, createReadTool, createWriteTool, createEditTool, createBashTool, createPowerShellTool`|7\.4（原书第112页）|
|`.../images`、`.../images/fit`、`.../images/node`、`.../images/cloudflare`|图像缩放与适配接口（Photon WASM 默认适配及 Node/Cloudflare 入口）|11\.1|
|`.../images/pi-images`、`.../images/pi-images/node`、`.../images/pi-images/cloudflare`|低内存流式 WASM 图像适配（`@earendil-works/pi-images`）|11\.1|
|`.../storage/memory`|`MemoryStorage`|9\.4（原书第152页）|
|`.../storage/indexeddb`|`IndexedDbStorage`（浏览器端原生持久化）|9\.4 / 11\.1|
|`.../storage/jsonl`|`JsonlStorage, JsonlCorruptionError, JsonlStoragePoisonedError`|9\.3（原书第148页）|
|`.../storage/jsonl/node`|`openNodeJsonlStorage(directory, ctx, { fsync?, readOnly? }?)`|9\.3（原书第148页）|
|`.../storage/store`|`StoreStorage`（直连 Chord v2 `ChordStore`）|11\.2|
|`.../storage/sqlite`|`SqliteStorage, SqliteDatabase, applySqliteMigrations, SQLITE_MIGRATIONS`（schema v3）|9\.2（原书第144页）|
|`.../storage/sqlite/cloudflare`|`openDurableObjectSqliteStorage`（Cloudflare DO 适配器）|9\.2|
|`.../storage/sqlite/node`|`openNodeSqliteStorage, openNodeSqliteDatabase`|9\.2（原书第144页）|
|`.../testing`|`registerStorageConformance`（32 用例）、`registerEnvConformance`（29 用例）、`commitWrites`、基准套件|9\.4–9\.5|



`…` 代表 `@earendil-works/pi-durable`（外加 `./package.json`）。



## Harness



|方法|签名|返回内容|参见|
|---|---|---|---|
|`resume`|`()`|开启调度并唤醒已到期休眠；幂等；关闭后或只读模式下抛出异常|5\.4（原书第73页）|
|`wake`|`()`|同步返回 `{ active: boolean, at?: number }`，指示进程是否需要常驻及下次唤醒时间|5\.4 / 5\.6|
|`root`|`(ctx, { agent, init }?)`|根对话，首次使用时创建|3\.3（原书第43页）|
|`conversation`|`(id, ctx)`|`Conversation \| undefined`|3\.3（原书第43页）|
|`createConversation`|`({ ownership, agent?, init? }, ctx)`|`Conversation`，在一次提交中创建|3\.3（原书第43页）|
|`getTask`|`(id, ctx)`|`TaskRecord \| undefined`|5\.1（原书第63页）|
|`inspect`|`(ctx)`|`HarnessInspection`：存活任务（含 `pending`/`sleeping`）与提交请求；不写入|8\.4（原书第137页）|
|`submission`|`(id, ctx)`|`Submission \| undefined`；重新打开后仍可使用|6\.1（原书第84页）|
|`abortSubmission`|`(id, ctx, conversationId?)`|`"aborted" \| "already_placed" \| "settled" \| "not_found"`|6\.1（原书第84页）|
|`abortTask`|`(id, ctx)`|`"marked" \| "terminal"`|5\.6（原书第80页）|
|`signal`|`(taskId, token, key, value, ctx)`|`SignalResult`（`"delivered" \| "duplicate" \| "invalid" \| "closed" \| "not_found"`）|5\.2（原书第67页）|
|`waitForTask`|`(id, ctx)`|任务结束后的 `SettledTask`|5\.1（原书第63页）|
|`waitForIdle`|`(ctx)`|所有位置都没有剩余前台工作时完成|5\.5（原书第76页）|
|`usage`|`(ctx)`|`UsageState`：所有对话的 token 和费用总计|6\.6（原书第100页）|
|`watchTaskGraph`|`(ctx)`|`TaskGraphWatch`（原 `taskGraph()` 已移除）|8\.4（原书第137页）|
|`observeConversation`|`(id, observer, ctx, window?)`|零缓冲同步 `Observation<ConversationView>`|8\.2（原书第129页）|
|`observeTaskGraph`|`(observer, ctx)`|零缓冲同步 `Observation<TaskGraph>`|8\.4（原书第137页）|



## Session 方法（由 Harness 继承）



|方法|签名|返回内容|参见|
|---|---|---|---|
|`commit`|`(change: (tx) => T, ctx, options?)`|支持 `{ persistence: { kind: "deferred", withinMs? } }`；提交后返回 `T`|2\.2（原书第29页）|
|`close`|`(ctx)`|停止接纳、等待运行中代码、将运行中任务无计数写回 `pending`、刷盘延迟文档后关闭存储|2\.3（原书第33页）|
|`observeCommits`|`(observer)`|返回 `CommitObservation`（`detach()`）；同步观察每批落盘提交（取代 `subscribeCommits`）|2\.2（原书第29页）|
|`subscribeClose`|`(listener)`|取消订阅函数；开始关闭时同步调用监听器|2\.2（原书第29页）|
|`snapshot`|`(token, owner?, key?, ctx)`|当前已提交值，只读；也可能为 `undefined`|4\.2（原书第53页）|
|`snapshotAsOf`|`(token, conversationId, key?, at, ctx)`|某个条目时刻的值；仅适用于可回溯文档|4\.3（原书第56页）|
|`watchDoc`|`(token, owner?, key?, ctx)`|地址跟随式 `DocumentWatch \| undefined`（退役不断开，原 `documentState` 已移除）|8\.1（原书第125页）|
|`observeDoc`|`(token, owner?, key?, observer, ctx)`|零缓冲同步 `Observation<Readonly<T>> \| undefined`|8\.1（原书第125页）|
|`unloadDocuments`|`(ctx)`|刷盘延迟文档并释放未被观察的文档内存缓存|4\.3 / `spec §4`|



`owner` 参数根据标记的作用域，取对话 ID 或任务 ID；Session 作用域不提供该参数。`key` 用于文档族。



## Conversation



|方法|签名|返回内容|参见|
|---|---|---|---|
|`id`|属性|`ConversationId`；用它比较对话|3\.3（原书第43页）|
|`agent`|`(ctx)`|此刻运行时会使用的 `Agent`；不写入任何内容|7\.2（原书第106页）|
|`configure`|`(change, ctx)`|在独立提交中，更改模型、工具、扩展、`maxTurns` 或 `cwd`|7\.2（原书第106页）|
|`submit`|`(draft, ctx)`|支持 `input` / `write` / `continue`；提交后返回 `Submission`|6\.1（原书第84页）|
|`admit`|`(tx, draft)`|在调用方事务内执行接纳（须在首次写表之前），返回 `SubmissionId`|6\.1（原书第84页）|
|`reset`|`(handoff?, ctx)`|开始一个新的上下文，可选择携带交接消息|3\.4（原书第46页）|
|`compact`|`(instructions?, ctx)`|摘要任务的 `TaskId<CompactionResult>`|6\.5（原书第97页）|
|`commit`|`(change, ctx, options?)`|一次提交，其中新建任务默认归属于此对话|2\.2（原书第29页）|
|`context`|`(ctx)`|`ContextView`：活动条目，以及按 10 条规则推导的模型消息|3\.2（原书第40页）|
|`entries`|`(query, limit, cursor, ctx)`|一页条目，最新的在前，包括继承的条目|3\.1（原书第37页）|
|`fork`|`(at, { ownership, agent?, init? }, ctx)`|新的 `Conversation`|3\.3（原书第43页）|
|`abort`|`(ctx, { background }?)`|停止运行并撤回排队输入（保留 `onAbort: "keep"` 与 `write`），返回 `{ withdrawn }`|5\.6 / 6\.1|
|`waitForIdle`|`(ctx)`|没有剩余前台工作时完成|5\.5（原书第76页）|
|`watch`|`(ctx, window?)`|窗口化 `ConversationWatch`（原 `viewState()` 已移除）|8\.2（原书第129页）|



## Submission 与 ConversationHandle



|成员|签名|返回内容|参见|
|---|---|---|---|
|`Submission.id`|属性|`SubmissionId`；保留它，以便重启后找到提交请求|6\.1（原书第84页）|
|`Submission.status`|`(ctx)`|此刻的已存储记录|6\.1（原书第84页）|
|`Submission.wait`|`(ctx)`|达到 `done` 或 `unanswered` 后的记录|6\.1（原书第84页）|
|`Submission.abort`|`(ctx)`|`"aborted" \| "already_placed" \| "settled"`|6\.1（原书第84页）|
|`ConversationHandle.submit`|`(draft, ctx)`|接受任意 `SubmissionDraft`（`input`、`write` 或 `continue`）|7\.7（原书第121页）|
|`ConversationHandle.admit`|`(tx, draft)`|在当前调用的提交内原子接纳任意 `SubmissionDraft`|6\.1 / 7\.7|
|`ConversationHandle.abort`|`(ctx, { background }?)`|同 `Conversation.abort`，返回 `{ withdrawn }`|7\.7（原书第121页）|
|`ConversationHandle.waitForIdle`|`(ctx)`|同 `Conversation.waitForIdle`|7\.7（原书第121页）|



`ConversationHandle` 来自 `runtime.conversation()` 或 `api.conversation()`，并在本次调用结束后拒绝操作。



## Tx：提交回调的接口



|方法|签名|返回内容|参见|
|---|---|---|---|
|`conversation, entry, task`|`(id)`；`entry(token, id)`|冻结的只读记录或 `undefined`（读表）|2\.2（原书第29页）|
|`scanConversations, scanEntries, scanTasks`|`(query, limit, cursor?)`|分页记录（读表）|2\.2（原书第29页）|
|`latestHeadMarker, latestEntryId`|`(conversationId)`|最新头指针标记 / 最新可见条目 ID（读表）|2\.2 / 3\.4|
|`submission, submissionByRequest`|`(id)` / `(conversationId, requestId)`|提交请求记录或 `undefined`（读表）|2\.2 / 6\.1|
|`signal`|`(taskId, token, key, value)`|投递类型化信号，返回 `SignalResult`（**须在首次写表之前调用**）|2\.2 / 5\.2|
|`createConversation, forkConversation`|`({ ownership })` / `(parentId, at, { ownership })`|`ConversationRecord`（写表）|3\.3（原书第43页）|
|`appendEntry`|`(conversationId, draft)` 或 `(token, ...)`|`EntryRecord`（写表）|3\.1（原书第37页）|
|`createTask`|`(task, input, options)`|`TaskId`（写表；支持 `abandonOnRestart`）|5\.1 / 5\.4|
|`createSubmission, settleSubmission, placeSubmission`|原始提交请求写操作|创建、结算、放置提交请求|6\.1（原书第84页）|
|`doc, retireDoc`|`(token, owner?, key?, seed?)`|获取/创建草稿或退役文档（表写入前后均可）|4\.2（原书第53页）|



## TaskRuntime：一次任务调用



|成员|签名|返回内容|参见|
|---|---|---|---|
|`taskId, conversationId, signal, registry, settings, models`|属性|标识、中止信号、阶段注册表快照、设置与模型|5\.1 / 7\.2|
|`agent, env, hooks`|`(ctx)` / `.each(name, invoke)`|对话 `Agent`、环境与钩子调用器|7\.2 / 7\.3 / 9\.5|
|`commit`|`((tx, current) => next?, ctx, options?)`|原子提交；支持 `CommitOptions`；返回新状态推进任务|5\.1（原书第63页）|
|`sleepUntil`|`(until, checkpoint, ctx)`|持久化休眠至 `until` 并立即返回（原 `sleep()` 已移除）|5\.2（原书第67页）|
|`setTimer`|`(callback, delayMs)`|阶段内非持久化节拍定时器，返回解除函数|5\.2（原书第67页）|
|`memo`|`(name, ctx), (name, candidate, ctx)`|已存储小值；首次写入胜出|5\.2（原书第67页）|
|`readSignal`|`(token, key, ctx)`|`SignalState<T> \| undefined`（`{ kind: "value", value }` 或 `{ kind: "expired" }`）|5\.2（原书第67页）|
|`getTask, waitForTask, ownedTasks, abortOwned, outcomes`|任务管理|读取、等待、列举/中止所拥有的子任务及读取结果|5\.5（原书第76页）|
|`conversation, entry, entries, context`|对话读取|句柄、单条目、分页原始历史与派生上下文|3\.1–3\.2 / 7\.7|
|`now, report`|`()`；`(error, from?)`|时钟与非致命错误报告|5\.2 / 7\.3|
|`snapshot, snapshotAsOf, watchDoc, observeDoc`|同 Session|已提交文档读取与观察；调用结束时自动停止|8\.1（原书第125页）|



## ToolExecutionApi：一次工具调用



|成员|签名|返回内容|参见|
|---|---|---|---|
|`taskId, conversationId, callId, wake, checkpoint`|属性|调用标识，以及从 `ToolPark` 唤醒后的 `WakeReason` 与检查点|6\.4 / 7\.4|
|`registry, models, env, outputWindow`|属性|注册表快照、模型目录、环境与输出窗口|7\.4 / 9\.5|
|`agent`|`(ctx)`|发起调用的对话所使用的智能体|7\.2（原书第106页）|
|`output, details, diagnostic`|进度与诊断|流式输出、结构化详情与给模型的诊断备注|7\.4（原书第112页）|
|`commit, memo, readSignal`|事务与信号|代表本次工具调用提交、备忘与读取类型化信号|5\.2 / 7\.4|
|`executeTool`|`(call, ctx, options?)`|创建并执行由当前工具拥有的嵌套 `pi.tool` 子任务（登记于 `NestedCallDoc`）|6\.4 / 11\.1|
|`createTask, getTask, waitForTask, ownedTasks, abortOwned`|子任务|创建（支持带键）、读取、等待与中止所拥有的子任务|5\.5 / 7\.4|
|`conversation`|`(id, ctx)`|`ConversationHandle \| undefined`|7\.7（原书第121页）|
|`snapshot, snapshotAsOf, watchDoc, observeDoc`|同 Session|已提交文档读取与观察|8\.1（原书第125页）|



## Registry



|成员|签名|返回内容|参见|
|---|---|---|---|
|`install, uninstall`|`(extension)`|添加/替换或移除同名扩展；立即生效|7\.1（原书第103页）|
|`snapshot, subscribe`|`()`；`(listener)`|冻结快照与变更订阅（Chord 场景经 `registryReader` 适配）|7\.1 / 7\.6 / 11\.2|
|快照的 `installed, extension, tools, sections, tasks, task`|查询方法|按安装顺序返回扩展、工具、区段与内置/自定义任务|5\.4 / 7\.1|



来源：`v1.11.0` `src/index.ts`；`src/types.ts`；`src/harness/types.ts`；`src/harness/harness.ts`；`src/harness/define.ts`；`src/harness/registry.ts`；`package.json`；`spec §2.2`。
