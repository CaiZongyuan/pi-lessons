---
title: "核心规则及其不变量"
---

<div class="section-kicker">PI DURABLE / 1.3 · P. 16</div>

# 核心规则及其不变量

---

一句话定义了整个系统：将一切一起commit，绝不展示未commit的内容。八个不变量确保这句话成立。



<strong>整个设计可以归结为一个理念：commit之前，什么都不算数。commit是一次原子保存：其中所有内容要么一起存储，要么全都不存储。如果屏幕上已经显示出来，崩溃就不能让它消失。</strong>本节阐明这条规则，定义本书后续使用的术语，并解释使该规则成立的八项保证。

## 规则



规范在引入任何类型之前，就用两句话说明了完整设计：

<aside class="manual-callout callout-rule durable-callout" role="note" data-source-page="16">

<strong>核心规则</strong>

<strong>“Session 以原子方式commit不可变条目、完整任务记录，以及由 Chord 跟踪的文档。只有已commit的状态才是可观察的。标记为延迟（deferred）的commit可以在落盘前被观察到（`spec §4.1`）。”</strong>

</aside>




第一句说明commit包含什么：对话记录、任务记录和文档变更，作为一个整体写入。第二句说明其他内容都不可见。<strong>屏幕、等待者、观察订阅以及调度器本身，读取的都是已commit状态，不存在旁路。</strong>见规范前言。<strong>可以把它理解为一扇门：每次变更都经过commit，每个观察者都位于门后。</strong>



<BookFigure id="D.1.3" :show-caption="false" />

> 每个可见变更都经过变更串行队列上的一次commit；副作用只有通过commit才能到达观察者。阶段名称遵循 `spec §4`：从回调到发布，全程持有该队列。
> 
> 

## 术语



规范在 §1 中一次性定义了所有名词。本书后续始终严格按以下含义使用它们。

|术语及定义|
|---|
|<strong>Session（会话）</strong>：拥有一条变更串行队列、对话、条目、任务、commit请求和文档|
|<strong>Conversation（对话）</strong>：一个对话记录作用域。它可以从另一个对话分叉|
|<strong>Entry（条目）</strong>：一条不可变的对话记录|
|<strong>Task（任务）</strong>：附属于一个对话的持久化状态机|
|<strong>Document（文档）</strong>：应用的 JSON 状态，与对话或任务一起保存|
|<strong>Definition（定义）</strong>：为文档命名，并设定其初始值和存储规则的 TypeScript 声明|
|<strong>Source（源）</strong>：已保存文档更新的只读流|
|<strong>Turn（轮次）</strong>：一次助手响应及其发起的工具调用|
|<strong>Run（运行）</strong>：从一个已接纳输入到最终答案之间的一系列轮次。运行处于活动状态时，对话为忙碌状态|

## 八个不变量



接着，`spec §1` 列出了八个“必需的不变量”。每个不变量都封堵了一种特定的故障。下表简要引用这些不变量，后面的段落解释各自带来的保障。

|<strong>编号</strong>|<strong>不变量（`v1.11.0` `SPEC §1`）</strong>|<strong>缺少它会怎样</strong>|
|---|---|---|
|1|一次commit在所有记录与文档写入之间具有原子性|工具调用已经存储，却没有相应任务|
|2|已存储的commit仅在存储使其持久化、调用结算后按队列顺序发布；一旦 Session 故障，不再发布后续commit；延迟commit在内存采纳时即发布给观察与视图，落盘后再发布给 `observeCommits()`|屏幕或副本看到相互矛盾或未按序落盘的状态|
|3|所有可见进度都是持久化的，**除非由显式标记为 deferred 的commit持有**（默认 `withinMs = 1000` 毫秒窗口，且仅限现有 `history: "latest"`、`fork: "initial"` 的对话文档）；每个落盘文档都必然是内存曾持有过的状态|核心进度丢失，或任意未持久化状态被无界暴露|
|4|外部副作用不在变更事务内部运行|一个缓慢调用阻塞所有对话|
|5|条目和 ID 不可变，且绝不复用|引用指向错误的记录|
|6|回调结束时撤销草稿；值会被复制，且必须是严格 JSON|写入绕过commit|
|7|变更串行队列一次运行一个commit回调，但**底层存储调用可重叠（组提交，Group Commit）**；任何回调在首次读写未发布键时必须等待前序commit存储并发布；发布与结果均严格按队列顺序交付，用户观察回调稍后作为微任务运行|读到未落盘的脏数据，或慢 UI 拖垮整条队列|
|8|任何存储写错误对已打开的 Session 均是致命的（`SessionFailed`，必须重新打开）；仅存储**读**操作可抛出非致命的 `StorageRequestError`；准备与检查点失败发生在存储接纳之前，正常回滚|内存和磁盘悄然分歧|

### 1 · 记录与文档之间的原子性



一次commit对应一次 `Storage.commit(writes)` 调用，要么存储全部写入，要么一条也不存储。见 `src/session/session.ts`。在单轮捕获中，commit 6 写入包含工具调用的助手条目，将生成任务 9 移到 `waiting`，创建工具任务 12，并更新两个文档。如果拆成两次写入，两者之间的崩溃就会留下一个永远不会有任务去执行的工具调用。

### 2 和 3 · 发布顺序与延迟提交窗口



对于普通（`immediate`）commit，Session 只有在存储使其持久化且该存储调用结算后，才会按队列顺序发布（即使该调用在发出持久化回执后又抛出异常，已确认落盘的批次仍会发布；一旦 Session 故障，后续不再发布任何内容，重新打开即可恢复已落盘批次）。

在 `v1.11.0` 中，不变量 3 引入了一个经过严格约束的豁免——**延迟提交（Deferred Commits，`spec §4.1`）**：当且仅当调用方显式传入 `{ persistence: { kind: "deferred", withinMs? } }`（默认 `settings.progress.persistWithinMs = 1000` 毫秒），且该次commit**仅修改现有且策略为 `history: "latest"`、`fork: "initial"`、版本未变的对话文档**（如 `pi.live` 中的流式文本与工具运行中输出）时，Session 会先在内存采纳该变更并立即发布给文档观察者与对话视图，同时把操作折叠暂存，延后至下一次读取/修改该文档的正式commit或 `withinMs` 到期时再合并刷盘并通知 `observeCommits()`。崩溃最多会丢失这个有限窗口内尚未刷盘的流式进度，而所有条目、任务状态、提交请求与业务文档仍严格遵循“先落盘后可见”。见 `src/harness/generation.ts`（`streamResponse`）与 `spec §4.1`。

### 4 · 副作用留在队列之外



“外部模型、进程、工具、网络和人工副作用都在其外部运行。”见 `spec §4`。一个 Harness 的所有对话共享一条变更串行队列，因此在commit内部等待模型调用，会阻塞其他所有commit，直到该调用返回。更糟的是，commit的内容会依赖一个无法撤销的副作用。工具任务展示了这一模式：commit意图，在队列之外运行 `execute()`，然后commit结果。见副作用三明治（原书第70页）。

### 5 · 条目不可变，ID 永不复用



所有记录类型共享同一个 ID 空间。在 SQLite 捕获中，对话 1、文档 2 到 6、条目 7、commit请求 8 和任务 9，都来自同一个计数器。见 `research/capture/sqlite-rows.txt`（`record_ids`）。记录通过 ID 互相指向：工具任务 12 的输入为 `{"assistant": 11, "callId": "call-1"}`，commit请求 8 的答案是条目 15。如果 ID 可以复用，或条目可以改写，这些指针的含义就会悄然改变。即便是一次故障commit已经领取的 ID，也仍然视为已使用。见 `research/capture/NOTES.md §6`。

### 6 · 草稿与其回调同时失效



在commit内部，`tx.doc()` 返回可变草稿。回调结束时，Session 会“同步准备或中止每个打开的变更”，随后撤销草稿。有一个测试在commit结束后仍保留草稿，并检查此时读取或写入它都会抛出异常。见 `test/session-documents.test.ts` 中的“revokes escaped drafts”测试。没有这项保障，一个游离引用就可能在任何commit之外修改文档，从而破坏规则。

### 7 · 串行回调与重叠组提交



变更串行队列一次只运行一个commit回调，但在 `v1.11.0` 中，它不再在每次存储往返期间空等——**已接纳的批次会移交给队列外的写入器做组提交（Group Commit，`spec §4`、`docs/group-commit.md`）**。为了维持严格可串行化，任何后续回调绝不会观察到未发布commit写入的内容：一旦它首次读取或写入某个存在未发布变更的键，就会在队列上等待该前序commit存储并发布后再继续。所有commit的发布与调用方结果的交付都严格按队列顺序进行；内部观察者仅同步捕获不可变状态，而用户注册的观察回调稍后在微任务中运行，缓慢的 UI 绝不会阻塞 harness。见commit与变更串行队列（原书第29页）。

### 8 · 存储写故障使 Session 失效（`SessionFailed`）



在 `v1.11.0` 中，旧版可恢复的 `StorageRejected` 已被移除：**任何来自 `Storage.commit()` 或 `mintId()` 的存储错误对已打开的 Session 都是致命的**（抛出 `SessionFailed`，见 `spec §10.1`），必须关闭并重新打开以从磁盘事实恢复。失败的commit不会发布任何内容，除非存储已经通过回执确认它完成了持久化。唯一不会导致 Session 失效的存储错误是**读取路径**上的 `StorageRequestError`（例如查询未知对话或非法游标，不产生任何持久化影响，仅让该次读取失败）。准备与检查点阶段的失败（例如草稿含有非 JSON 值或 `ReadAfterWrite`）发生在存储看到这批写入之前，仍会正常回滚而不影响 Session。见commit失败时会怎样（原书第33页）。



> <strong>这对你意味着什么：</strong>
> 
> - 对任何设计都问一个问题：你展示或据以行动的状态，是否已经commit？如果没有，它就还不存在
> 
> - 将相关内容放在一次commit中修改，这样崩溃永远无法将它们拆开
> 
> - 绝不要在commit回调内部调用模型、工具或网络
> 
> - 如果存储失败且可能已经写入，请关闭并重新打开，不要重试
> 
>
