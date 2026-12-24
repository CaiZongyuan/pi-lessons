---
title: "提交失败时会怎样"
---

<div class="section-kicker">PI DURABLE / 2.3 · P. 33</div>

# 提交失败时会怎样

---

> 失败发生的位置决定其结果：在存储之前（或只读拒绝、存储读参数错误）是普通回滚或单次失败；而在 `Storage.commit()` 内部发生的任何拒绝或异常，都会使已打开的 Session 进入致命故障（`SessionFailed`），必须关闭并重新打开。
> 
> 

<strong>大多数在回调或准备阶段失败的提交都无害：没有存储任何内容，你可以继续工作。但只要错误发生在 `Storage.commit()`（或 `mintId()`）路径上，Session 就会立即停止接收后续工作，直到你关闭它并重新打开存储。</strong>本节介绍如何区分这些情况，以及分别应当如何处理。

## 失败的边界：`v1.11.0` 移除 `StorageRejected`



提交可能在五个位置失败，最终落入两类结果：安全回滚（Session 保持健康），或致命失效（`SessionFailed`，必须重开）。在 `v1.11.0` 中，不变量 8 做了重要简化，**彻底移除了旧版 1.0.3 的 `StorageRejected`**：

> “任何存储错误对已打开的 Session 都是致命的（`spec §10.1`），必须重新打开。它不会发布任何内容，除非存储已经使其持久化（持久化回执）。准备和检查点失败发生在存储接纳之前，会正常回滚。”——`spec §1` 不变量 8



<BookFigure id="D.2.4" :show-caption="false" />

> Storage 接纳之前的失败会安全回滚；Storage 写路径上的任何失败或采纳失败都会使 Session 失效（`SessionFailed`）。（注：原 1.0.3 图中标注的 `StorageRejected` 可恢复分支在 `v1.11.0` 中已移除：批拒绝会提交前序批次、对被拒批次返回拒绝原因，并使其后的批次与 Session 本身以 `SessionFailed` 终止。）依据 `src/session/session.ts` 和 `src/session/transaction.ts`。
> 
> 



在 `v1.11.0` 中，一次正常回调失败、只读拒绝或存储故障的表现如下：

```text
read after write   -> ReadAfterWrite: Tx.conversation() cannot read tables after the first table write (Session 保持健康)
callback throws    -> Error: validation failed (Session 保持健康，回滚所有变更)
empty commit       -> ok "nothing written" (不调用 Storage)
readOnly write     -> ReadOnlySession: Read-only Harness: ... refused (Session 保持健康)
bad storage read   -> StorageRequestError: ... (仅该次读取失败，Session 保持健康)
storage commit err -> Error: disk vanished -> Session 标记失效
next commit / read -> SessionFailed: Session failed after a storage error; close and reopen it (cause: Error: disk vanished)
close              -> ok undefined
```

## 存储之前：普通回滚



五个失败位置中有三个发生在存储之前：回调本身、settle（仍有待完成的 `tx` 调用）和 prepare（批次检查）。其中任何一步失败，都会丢弃所有变更，并重新抛出原始错误。见 `src/session/transaction.ts`。这包括你自己抛出的异常、`ReadAfterWrite`、草稿中的非 JSON 值，以及指向不存在的对话或任务的引用（`Conversation N does not exist`）。



回滚是完整的。没有任何内容被存储，也没有任何内容被发布，每个文档都保留原先的值。有一个测试让修改了两个文档的提交失败；之后读取两个文档，结果都与之前相同，而下一次提交正常工作。见 `test/session-documents.test.ts`。唯一留下的痕迹是 ID 序列中的间隙。见记录与 ID（原书第25页）。



在任务内部，回滚的提交通常会结束该任务。如果阶段处理函数让错误向外传播，任务就以 `faulted` 结束。见阶段、步骤与进度（原书第67页）。在一个捕获场景中，某个任务试图在结束自身的同一次提交中创建归自己所有的工作；批次检查以 `Task owner 12 is completing` 拒绝它，随后任务以 `faulted` 结束，该提交没有存储任何内容。见 `research/capture/NOTES.md`（笔记 6）。

## 存储内部：组提交前缀拒绝、致命故障与 `StorageRequestError`



批次一旦进入 `Storage.commit(batches, receive, context)`，Session 就不再把任何存储写失败当作可忽略错误：

- **批拒绝（`{ kind: "refused", stored, refused }`）**：组提交一次发送 `[A, B, C, D]` 多个批次。若 Durable 自身的一致性校验（全局 ID 冲突、文档动作冲突或分叉复制源校验）在批次 `C` 处拒绝，则后端安全提交前序批次 `A`、`B` 并回调 `receive`；Session 发布 `A`、`B`，让 `C` 以 `refused` 拒绝，让 `D` 及后续所有调用以 **`SessionFailed`** 拒绝，并令 Session 失效。
- **任意存储异常**：连接断开、I/O 失败、`mintId()` 失败、或存储已发出回执后仍抛出异常，都会令 Session 失效（已收到持久化回执的批次会继续发布，其余未确认批次不发布）。内存采纳阶段或调度器内部簿记抛出异常也会触发 `SessionFailed`。
- **`StorageRequestError`（仅限读操作）**：只有存储**读取**方法因非法请求（如未知对话 ID、跨扫描游标、请求非 `rewindable` 文档的历史版本）抛出 `StorageRequestError` 时，才只让该次读取失败而不影响 Session；若从 `commit()` 抛出，依然是致命的 `SessionFailed`。见 `src/errors.ts`。



失效后的 Session 会拒绝一切依赖其状态的操作，统一抛出 **`SessionFailed`**（消息 `"Session failed after a storage error; close and reopen it"`，原始错误挂在 `cause` 上），并且不会向任何观察者发布未确认的批次（观察者会收到 `WatchEnd` `{ kind: "failed", error }`）。



Session 不会替你重试，因为只有存储知道真实落盘状态，重新打开的新 Session 会准确读取磁盘事实。“不要捕获错误后继续使用它。”见 `spec §12`。JSONL 存储在不确定的追加之后同样会标记自身不可用。见 JSONL（原书第148页）。



|<strong>错误类型</strong>|<strong>抛出时机</strong>|<strong>此后 Session 的状态</strong>|
|---|---|---|
|`ReadAfterWrite`|表写入之后进行表读取、`tx.signal()` 或 `admit()`|可用|
|`...settled before its pending Tx operations`|回调在仍有未 await 的 `tx` 操作时返回|可用|
|`Transaction has settled`|事务结算之后继续使用 `tx` 或草稿|可用|
|`ReadOnlySession`|在 `HarnessOptions.readOnly: true` 的只读实例上尝试写入或开启调度|可用|
|`StorageRequestError`|仅限存储**读取**方法遭遇非法请求（无持久化影响）|可用|
|`ConversationBusy` / `ConversationIdle`|提交请求遇忙碌对话（`whenBusy: "reject"`）或空闲对话（`whenIdle: "reject"`）|可用|
|`SessionFailed`|任何 `Storage.commit()` / `mintId()` 失败、批拒绝、采纳失败或内部簿记异常|失效（必须关闭并重开）|
|`Session is closed`|`close()` 开始后的任何调用|关闭中|

> 错误类定义来自 `src/errors.ts`（`ReadAfterWrite`、`StorageRequestError`、`SessionFailed`、`ReadOnlySession`、`ConversationBusy`、`ConversationIdle`）；旧版 `StorageRejected` 已移除。
> 
> 

## 先关闭，再重新打开



恢复从 `close()` 开始；即便 Session 已失效（`SessionFailed`），它也能安全执行。它按固定顺序运行。见 `spec §2.2, §4, §5.4`：

1. <strong>封闭接纳</strong>：立即关闭接纳入口和任务预留。新的提交和读取以 `Session is closed` 拒绝；Harness 还会拒绝新的对话操作和提交请求操作

2. <strong>通知</strong>：同步运行 `subscribeClose()` 监听者。Harness 在这里停止观察订阅与等待者，随后再向所有运行中的任务调用发出中止信号

3. <strong>等待汇合</strong>：Harness 等待所有运行中的任务、工具和钩子调用返回，“包括忽略自身信号的代码”。见调度器（原书第73页）

4. <strong>归还任务与刷盘结算</strong>：**关闭不是崩溃！**在汇合所有被停止的任务调用后，如果 Session 未失效，Harness 会把这些任务写回 `pending` 状态且**不增加 `restarts` 计数**（只有真正崩溃或被强杀的进程才会把 `running` 记录留在磁盘上，并在下次打开时增加 `restarts`）。同时，队列上已接纳的提交与内存中暂存的延迟提交文档（`deferred`）会通过写入器完成最后一次刷盘并发布，随后释放缓存并关闭底层存储



`close()` 不会写入任何任务终态结果，兑现之后新的 Harness 即可打开同一个 Storage。重新打开就是对同一个存储执行普通的 `Harness.open()`：它会把崩溃遗留的 `running` 任务改回 `pending` 并使 `restarts + 1`，而优雅关闭写回的 `pending` 任务则直接以原计数无缝续跑。请获取新句柄；旧句柄已经失效。如果某个任务在意图提交后被中断重启，它可能已经执行过副作用；这正是副作用三明治（原书第70页）处理的情形。



<aside class="manual-callout callout-note durable-callout" role="note" data-source-page="35">

<strong>如果进程终止</strong>

在 `Storage.commit()` 内部发生崩溃，就是一种不确定情形，只不过已经没有进程可以被标记为中毒。SQLite 将每次提交存储在一个 SQL 事务中；JSONL 则只在其侧文件写好之后才发布提交标记。无论哪种方式，重新打开时，该批写入要么完整存在，要么完全不存在。见 SQLite（原书第144页）、JSONL（原书第148页）。

</aside>




> <strong>这对你意味着什么</strong>
> 
> - 回调/准备错误、`ReadOnlySession` 与读路径上的 `StorageRequestError` 都不会破坏 Session
> 
> - 绝不要捕获 `SessionFailed` 后继续工作。关闭 Harness，然后重新打开存储
> 
> - 优雅退出务必调用 `harness.close()`，这样运行中任务会干净写回 `pending` 而不消耗 `settings.restartLimit` 额度，延迟进度也会完整刷盘
> 
> 



> 来源：`spec §1`（不变量 8）、§2\.2（关闭与重新打开）、§4、§10、§10\.1、§12；`src/session/session.ts`（`commit`、`SessionFailed`、`close`）；`src/session/transaction.ts`（失败与成功结算、批次组装）；`src/errors.ts`；`src/storage/sqlite/storage.ts`（组提交批拒绝）；`test/session-documents.test.ts`（回滚与故障测试）；`docs/group-commit.md`；`research/capture/extra-p23/commit-failures.txt`；`research/capture/NOTES.md`（笔记 1 和 6）
> 
>
