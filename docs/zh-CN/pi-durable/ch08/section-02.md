---
title: "对话视图与 watch()"
---

<div class="section-kicker">PI DURABLE / 8.2 · P. 129</div>

# 对话视图与 watch()

---

> 一个窗口化的只读值同时包含对话的近期记录切片和当前正在运行的内容；搭配 `ConversationTranscript`，客户端就能优雅地加载历史、填补断链空洞并保持同步。
> 
> 

聊天 UI 需要两样东西：对话记录，以及当下正在发生的事情，例如模型正在流式输出文本，或工具正在打印输出。对话视图（`ConversationView`）把这两者放进同一个只读值中；在 `v1.11.0` 中，它采用**窗口化切片**，避免长对话在每次附着时拉取整份历史。读完本节，你就能用 `Conversation.watch()` 与 `ConversationTranscript` 渲染对话、用 `observeConversation()` 驱动零缓冲适配器，并预测缓慢客户端或断线重连时会看到什么。

## 视图包含什么（窗口化 `ConversationView`）



视图只是一组存储数据：没有任何计算或过滤。下面是捕获中那段对话在运行开始前的视图。



附着时的 `watch.value`，来源：`research/capture/watch-ops.txt`（已补充 `v1.11.0` `before` 说明）：

```json
{
    "conversation": { "id": 1 },
    "entries": [],
    "docs": {
        "pi.agent": { "model": { "provider": "faux", "modelId": "faux-1" } },
        "pi.live": {},
        "pi.inbox": { "items": [] },
        "pi.provider": { "sessionId": "01a10c8d-c25d-72c3-83b8-8dc6cf418d86" },
        "pi.usage": { "models": {}, "tools": {} }
    }
}
```

> 每个文档都折叠成了一行。注意：在 `v1.11.0` 中，判断空闲应检查 `docs["pi.live"].run === undefined`，空闲对话仍可能保留 `runFailure` 或 `compactionFailure`。
> 
> 



- `conversation`——对话记录；如果有父级和所有者，也会包含它们（记录与 ID，原书第25页）。

- `entries` 与 `before?`——按 ID 顺序呈现的**窗口化可见对话记录**（头指针标记原位追加，不再因为重置或压缩而把前端历史截断消失！）。调用 `conversation.watch(context, window?)` 时可通过 **`ConversationWindow`**（`{ from?: EntryId, min?: number /* 默认 50 */, max?: number /* 默认 2 * min */ }`）控制窗口；若窗口之前还有更早的条目，`before` 给出窗口之前的紧邻条目 ID 游标，供按需向前翻页。

- `docs`——五个对话级内置文档，以 kind 为键（内置文档，原书第60页）。你自定义的文档 kind 不包含在视图中；请用 `watchDoc()` 或 `observeDoc()` 观察它们（`spec §9.3`）。

## 视图如何变化



Harness 为每段对话保留一个共享视图。它在首次使用时从存储中构建，并在最后一个观察者离开时丢弃，见 src/harness/view\.ts。每次涉及该对话的提交都会产生一帧：一批把旧视图转变为新视图的操作。



<BookFigure id="D.8.3" :show-caption="false" />

> 一个视图帧先包含提交的文档变更，再包含新条目，所有操作都改写成指向同一个值的路径。来源：src/harness/view\.ts 中的 advance\(\)。第一行来自 research/capture/watch\-ops\.txt 的第3帧；第1帧展示了操作顺序：先设置 pi\.live，再拼接插入条目7。
> 
> 



下面这一帧完成一个工具。五个操作一同落定：槽位的状态和条目、删除其进度的两个操作，以及拼接插入结果条目的操作。



第14帧：一次提交完成一个工具，来源：research/capture/watch\-ops\.txt：

```json
[
    ["s", ["docs", "pi.live", "tools", 0, "status"], "done"],
    ["s", ["docs", "pi.live", "tools", 0, "entry"], 13],
    ["d", ["docs", "pi.live", "tools", 0, "output"]],
    ["d", ["docs", "pi.live", "tools", 0, "details"]],
    ["p", ["entries"], 3, 0, [{ "kind": "pi.tool-result", "id": 13, ... }]]
]
```

> 条目内容已省略。槽位在插入条目13的同一帧中指向它，因此渲染器永远不会看到悬空引用。
> 
> 



按顺序应用一帧的操作；这些操作并不保证是最简集合。一帧没有触及的视图部分仍是同一批对象。只追加条目的帧会保留同一个 docs 对象，因此渲染器可以通过比较引用来跳过工作，见 test/harnessview\.test\.ts。

## 使用视图的三种工具（`watch()`、`ConversationTranscript`、`observeConversation()`）



在 `v1.5.0` 移除 `viewState()` 与 `watchEvents()` 之后，`v1.11.0` 提供了一套更统一的组合：

- **`Conversation.watch(context, window?)`**：返回 `ConversationWatch`（`WatchHandle<ConversationView>`）。先读取 `watch.value`，再调用 `start(listener)` 按序接收每帧 `{ kind: "value", value, ops }`；跨进程复制时只需先发送 `watch.value`，再用 `applyImmutable()` 按序应用每帧 `ops`。
- **`ConversationTranscript`（`src/harness/transcript.ts`，根入口导出）**：运行在客户端或渲染层的组装器，负责把滑动窗口 `ConversationView` 合并成永不倒退的完整 `TranscriptView`（`items` 由 `entry`、`gap`、`earlier` 三类项构成）：
  - 每次收到新 `ConversationView` 调用 **`transcript.merge(view)`**（O(items) 且保留未变对象引用）；
  - 顶部出现 `{ kind: "earlier" }` 时调用 **`transcript.loadEarlier(context)`** 向前分页加载更早条目；
  - 断线重连或慢消费发生跳帧出现 `{ kind: "gap", after, upTo }` 时调用 **`transcript.fillGap(gap, context)`** 补齐空洞；
  - 掉线重连时直接把 **`transcript.resume`** 作为新的 `ConversationWindow`（`{ from }`）传给 `watch()`，只拉取自 `newest` 之后的新增量！
- **`Harness.observeConversation(id, observer, context, window?)`**：返回零缓冲的同步 `Observation<ConversationView>`，供 Chord 对象 `self.follow` 等同进程适配器直接消费。

## 监听契约（`@earendil-works/chord/watch`）



`watch()`、`watchDoc()` 和 `watchTaskGraph()` 都重导出并复用 Chord 的 **`WatchHandle<T>`**，遵守相同的五条规则：

1. 先读取 `watch.value`。它保存起始值。`start()` 之前提交的变更会在待处理操作队列中折叠等待。

2. 只调用一次 `start(listener)`。它绝不会同步调用监听器。第二次调用 `start()`，或在监听结束后调用，都会抛出异常。

3. 每次只运行一个回调。每个回调都收到 `(call, context)`（`call` 为带标签的 `WatchCall<T>`：`{ kind: "value", value, ops, retired? }`）。你的 Promise 落定后，下一个回调才会开始。提交绝不会等待你。

4. `context` 来自该提交，但不带其 abort 信号。监听器启动的工作由你负责中止。

5. 可以安全地重复调用 `stop()`。它会丢弃待处理操作，并返回监听的 `WatchEnd`。已经运行的回调不会被中止。

    

|<strong>`WatchEnd.kind`</strong>|<strong>何时发生</strong>|
|---|---|
|`stopped`|调用了 `stop()`|
|`aborted`|附着时传入的 `Context` 被中止（或调用实例结束）|
|`ended`|被观察作用域的拥有者正常结束（例如任务文档所属任务终结，或 Session 正常关闭）|
|`listener_error`|你的监听器抛出异常（携带 `error: Error`），仅结束该监听|
|`failed`|Session 发生致命故障（携带 `error: unknown`）；对同步适配器 `Observer` 而言，Session 关闭也会发出 `failed`（`"session closed"`）以便重连至新 Session|

> 来源：`packages/chord/src/watch.ts`（`WatchEnd`）与 `src/types.ts`。在任务或工具内部打开的监听会在该调用实例结束时以 `aborted` 停止。

## 缓慢的使用方与晚加入的使用方（10,000 Pending Ops 折叠）



监听绝不会让提交等待。在 `v1.11.0` 中，待交付队列直接复用 Chord 的 `PendingOps` 折叠器，其上限是 **10,000 条待处理操作（`MAX_PENDING_OPS = 10_000`）**（不再是旧版 1.0.3 的 100 帧！）。一旦慢消费者落后导致积压超过 10,000 条操作，队列会整体坍缩为单条根替换操作 **`[["r", newest]]`**，把最新完整值一次性交付给监听器。



<BookFigure id="D.8.4" :show-caption="false" />

> 监听在交付期间会对积压的编辑操作做增量折叠；一旦待处理操作数超过 **`10,000`（`MAX_PENDING_OPS`）**，便坍缩为单条根替换 `[["r", newest]]`。（注：原 1.0.3 书图按旧版“100 帧”绘制；在 `v1.11.0` 中已升级为与 Chord 统一的 10,000 op 折叠阈值。）正在交付的回调绝不会被替换。规则来源：`spec §9.2` 与 `packages/chord/src/watch.ts`。
> 
> 



替换操作是 `[["r", newest]]`，因此应用操作的代码不需要特殊处理；若窗口滑动跳过了中间条目，`ConversationTranscript.merge()` 会自动在相应位置插入一个 `{ kind: "gap", after, upTo }` 占位项，供用户按需 `fillGap()`。监听显示的是最新状态，而不是审计日志——要获取每次转换或单个输入结果，请使用条目、文档或 `Submission.wait()`。



晚加入或重新连接的客户端从当前窗口视图开始，不会重放旧事件：

```bash
$ node --conditions=source --experimental-strip-types test/examples/21-late-join.ts
view entries: [ 'pi.user', 'pi.system', 'pi.assistant' ]
view tool slot: running "1\n2\n3\n4\n5\n"
view output now: "1\n2\n3\n4\n5\n"
snapshot tools: [ 'count running' ]
view output now: "1\n2\n3\n4\n5\n6\n"
```

> 晚加入的客户端立刻看到前五行已进入内存/延迟提交窗口的输出（默认 100 ms 节流、`persistWithinMs = 1000` 刷盘；见运行控制与实时文档，原书第 88 页）。



> <strong>这对你意味着什么：</strong>
> 
> - 渲染聊天列表与实时进度：使用 `Conversation.watch()` + `ConversationTranscript`；同进程零缓冲适配器使用 `observeConversation()`（原 `viewState()` 已移除）。
> 
> - 在流中的任何位置都要把 `["r", value]` 当作完整替换来处理。
> 
> - 不要把监听当成审计日志。请使用条目、文档或 `Submission.wait()`。
> 
> - 断线重连时，使用 `conversation.watch(context, transcript.resume)` 衔接既有记录，必要时再用 `fillGap()` 补齐缺口。
> 
>
