---
title: "提交请求与收件箱"
---

<div class="section-kicker">PI DURABLE / 6.1 · P. 84</div>

# 提交请求与收件箱

---

> 每条消息都会在发送的一刻提交；忙碌的对话会将其排队，而边界决定它何时进入对话记录。
> 
> 

用户在智能体仍在回答第一个问题时，又输入了第二条消息。它应该打断当前回答、等待，还是被拒绝？如果进程一秒钟后就崩溃了，这条消息会丢失吗？Pi Durable 用一条规则回答这些问题：<strong>在对消息做任何其他处理之前，先提交它。提交是一次原子保存：其中的一切要么一起存储，要么完全不存储。</strong>读完本节，你就能预测任意时刻发送的消息会发生什么，并选择忙碌的对话应该如何处理它。

## 三种提交请求



在 `v1.11.0` 中，提交请求共有三种类型：

- **`input`**：用户消息；空闲时立即放入并启动运行，忙碌时按 `whenBusy` 排队或拒绝。还支持自定义条目类型 `entry?: { kind, data }`、`whenIdle?: "reject"`（空闲时抛 `ConversationIdle`，用于“仅引导当前运行”）、`onAbort?: "keep"`（阻止 `Conversation.abort()` 撤回该排队输入）以及 `notify?: SubmissionNotify`（结算时向指定任务投递 `SubmissionSettled` 信号）。
- **`write`**：向对话记录追加被动条目（不启动运行）。**仅包含 `kind` 与 `data`（不含 `model`、`head`、`edits`）的纯展示写入（display-only write）** 不影响模型上下文，只要收件箱里没有排队的 `reset`，无论对话忙碌与否都会**立即落盘并结算为 `done`**（排在未放入的普通项之前）。
- **`continue`（`v1.6+` 新增）**：在不追加用户消息的前提下，基于当前上下文直接续跑一次运行（例如在 `pi.live.runFailure` 后重试）。它**只能在对话空闲时接纳**，绝不排队（忙碌时抛 `ConversationBusy`），没有 `entry` 字段，接纳时先对收件箱执行一次 `final` 边界再直接进入 `placed`；若上下文末尾没有待回答的用户消息或工具结果，生成 `prepare` 阶段会以 `nothing_to_answer` 结算为 `unanswered`。



`Conversation.submit()` 在独立提交中写入记录并返回 `Submission` 句柄；**`Conversation.admit(tx, draft)`（任务/工具中为 `ConversationHandle.admit(tx, draft)`）** 则在同一套规则下把接纳嵌入调用方自己的事务中原子执行（必须在当前提交的第一次表写入之前调用，否则抛 `ReadAfterWrite`），直接返回 `SubmissionId`。



`SubmissionDraft`，来源：`v1.11.0` `src/harness/types.ts`

```ts
type SubmissionDraft = { requestId?: string; notify?: SubmissionNotify } & (
    | {
        type: "input";
        content: UserInput;
        entry?: { kind: string; data?: JsonValue };
        whenBusy?: "steer" | "followUp" | "reject";
        whenIdle?: "reject";
        onAbort?: "keep";
      }
    | { type: "write"; entry: EntryDraft }
    | { type: "continue" }
);
```

> 此处为简化版本：源码将每个字段标记为 `readonly`，并通过互斥字段确保三个分支彼此区分。
> 
> 

## 提交请求的去向



提交请求处于四种状态之一。等待时为 `queued`。input 的消息进入对话记录，并有运行正在回答它时，就变为 `placed`。当它有了对应条目，而且对于 input 来说还有了回答时，就变为 `done`。如果结束时仍没有回答，则为 `unanswered`，并由一个原因说明为什么。`wait()` 仅在 `done` 或 `unanswered` 时完成。



<BookFigure id="D.6.1" :show-caption="false" />

> 提交请求处于排队、放入或最终结算状态；只有 input 才会处于 `placed` 状态。来源：`src/harness/submissions.ts`、`inbox.ts` 和 `live.ts`；原因取自规范 §6 和 §8\.3。玫红色箭头表示结束时没有回答。
> 
> 



它走哪条路径，取决于一个问题：对话忙碌吗？只要有一次运行正在进行，对话就是忙碌的（运行控制，原书第88页）。

|<strong>提交时机</strong>|<strong>会发生什么</strong>|
|---|---|
|空闲且收件箱为空：`input` / `write`|`input` 放入并启动运行；`write` 追加并变为 `done`|
|空闲且指定 `whenIdle: "reject"`|不写入任何内容；抛出 `ConversationIdle`|
|空闲：`continue`|先对队列执行 `final` 边界，再以 `placed`（无条目）启动运行；忙碌时抛出 `ConversationBusy`|
|纯展示 `write`（无 `model`/`head`/`edits`）且无排队 `reset`|无论忙碌或空闲，立即追加并结算为 `done`（若有排队 `reset`，则排在其后）|
|忙碌或收件箱非空（其他 `input`/`write`）|进入 `pi.inbox` 排队（忙碌且 `whenBusy: "reject"` 时抛 `ConversationBusy`）|
|`requestId` 已被使用|不写入任何内容；返回已有的提交请求（若 `type` 不同则拒绝）|

> 来源：`src/harness/submissions.ts` 和 `v1.11.0` `spec §6` 的接纳规则表。
> 
> 



`requestId` 检查让重试变得安全。如果一次提交超时，或者进程重启，使用同一个 ID 再发送一次，就会得到同一个提交请求，而不是第二份副本。这个 ID 的作用域限于一个对话。

## 收件箱



排队的提交请求在 `pi.inbox` 中等待。这是一个小型内置文档，每个对话各有一个（内置文档，原书第60页）；分叉时会得到一个空收件箱。每个条目都有一个 mode，说明它可以在何时进入对话记录：

- `steer`：“当前工具调用一完成，就告诉智能体。”消息加入正在进行的运行

- `followUp`：“当前回答结束后再处理。”消息启动下一次运行。这是 `whenBusy` 的默认值

- `write`：排队的写入。它会在下一次机会进入对话记录，先于任何用户消息

## 边界：排队条目何时进入对话记录



边界是排队条目进入对话记录的那次提交。有两种边界。如果运行还要继续，一轮工具调用之后会执行 `postTools` 边界。运行成功结束时会执行 `final` 边界。

|<strong>边界</strong>|<strong>WRITE</strong>|<strong>STEER</strong>|<strong>FOLLOW\-UP</strong>|<strong>它接收的用户消息</strong>|
|---|---|---|---|---|
|`postTools`|全部|第一条|不接收|加入当前运行|
|`final`|全部|第一条|第一条|启动同一次新运行|

> 规范 §6；`src/harness/inbox.ts`。将 `steeringMode` 或 `followUpMode` 设为 `"all"`，便会接收该模式下的所有条目，而不仅是第一条（两者均默认为 `"one-at-a-time"`）。排队的重置会将 `postTools` 边界变为 `final` 边界（参见下文“细节”）。向仍有条目等待的空闲对话提交内容时，新提交会排在它们后面，并立即执行一次 `final` 边界（`src/harness/submissions.ts`）。
> 
> 



边界先放入 write，再放入用户消息；每类内部均按提交顺序处理。因此，在重置或压缩摘要之前排队的消息，会在它们之后进入对话记录，模型在新的上下文中读取它。



<BookFigure id="D.6.2" :show-caption="false" />

> `postTools` 边界接收 write 和 steer；只有 `final` 边界接收 follow\-up。一个工具调用使第一次运行保持未完成状态，与此同时，后续消息、引导消息和一条备注进入队列；每条连线都将排队条目与它最终形成的条目连接起来。回答 21 与 `final` 边界在同一次提交中追加，并不是从收件箱取出的。ID、序列号和 `pi.live.run` 的值来自 `research/capture/inbox-steps.txt`。
> 
> 

## 撤回、失败策略（`afterFailedRun`）与崩溃



`Submission.abort()` 会撤回仍在排队的提交请求（包括带 `onAbort: "keep"` 的输入）。它以原因 `aborted` 结算为 `unanswered`，调用返回 `"aborted"`。一旦进入 `placed`，就来不及撤回了：调用返回 `"already_placed"`；如果已经结束，则返回 `"settled"`。



在 `v1.11.0` 中，**`Conversation.abort()` 返回 `{ withdrawn: readonly WithdrawnInput[] }`**，列出本次提交实际撤回的全部排队输入（每项含 `conversationId`），方便前端把未发送的消息退回输入框；它保留排队的 `write`，也**保留标记了 `onAbort: "keep"` 的输入**。



运行因 `model_error`、`no_model`、`interrupted`、`restart_limit`、`nothing_to_answer` 或 `turn_limit` 失败时，排队在其后的输入由 **`settings.afterFailedRun`** 决定（在结算当前运行输入的同一提交内生效，见 `spec §6`）：

- **`"keep"`（默认值）**：保留在收件箱中（之后提交的新输入或非纯展示写入会排在其后并触发一次 `final` 边界，纯展示写入则不会重启失败队列）；
- **`"continue"`**：立即执行 `final` 边界，用排队输入启动下一次运行；
- **`"withdraw"`**：将所有排队输入以原因 `"run_failed"` 结算为 `unanswered`（仍保留排队的 `write`）。



被中止、故障或孤立的运行始终保留其收件箱。



<aside class="manual-callout callout-warning durable-callout" role="note" data-source-page="87">

<strong>运行失败之后（默认 `afterFailedRun: "keep"`）</strong>

默认策略下，排队的 follow\-up 会留在收件箱里，其 `wait()` 不会完成，直到另有输入/非纯展示写入被提交、发起 `continue`，或者你撤回它们。若希望失败自动清队或自动续跑，可调整 `settings.afterFailedRun`（`spec §6`）。

</aside>




崩溃不会改变这些规则：每条记录和每个收件箱条目都已提交。重新打开后，排队的 follow\-up 仍会在被打断的运行结束之后运行。丢失的只是内存中的等待者。使用 `harness.submission(id)` 获取一个新句柄，再等待它即可。

## 细节：移动头指针的写入



write 可以设置 head，从而移动模型上下文的起点（重置、交接与头指针，原书第46页）。如果 head 指向当前起点之前，就会重新引入被重置或摘要截去的历史。这种 write 已过时：无论它是在空闲时提交，还是到达了边界，都会以原因 `stale` 结算为 `unanswered`。重置（`head: "self"`）永远不会过时。如果 `postTools` 边界接收到重置，就会按 `final` 边界处理；当前运行的 input 以原因 `reset` 结算，因为它们在得到回答之前上下文就被截断了。压缩依赖的也是同一条规则（压缩，原书第97页）。



> <strong>这对你意味着什么：</strong>
> 
> - 凡是可能重试的提交，都传入 `requestId`
> 
> - 按消息选择 `whenBusy`：运行中希望智能体看到的纠正用 `steer`，下一个问题用 `followUp`，界面应该拒绝时用 `reject`
> 
> - 运行失败后，重新提交或撤回排队的 follow\-up；不要永远等下去
> 
> - 重启后，使用 `harness.submission(id)` 重新获取句柄
> 
>
