---
title: "阶段、步骤与进展"
---

<div class="section-kicker">PI DURABLE / 5.2 · P. 67</div>

# 阶段、步骤与进展

---

> 如果一个阶段没有提交任何新进展，它就会永远重复运行，因此 Harness 会改为以故障停止该任务。
> 
> 

<strong>任务一个阶段接着一个阶段运行。在阶段之间，Harness 会快速检查：任务是否已经结束、被中止或正在关闭，以及上一个阶段是否提交了进展。</strong>本节结束后，你就能预测这一检查对任意阶段会作出何种判断，设计始终能够取得进展的阶段，并安全地使用memos和休眠。

## 一次运行，多个阶段



Harness 启动任务时，会创建一次调用实例：任务在内存中的一次运行，拥有自己的中止信号。一个调用实例会连续执行各阶段，直到任务完成、开始等待或被停止。提交检查点不会结束调用实例。下一个阶段会立即在同一进程中开始。



每个阶段之前，Harness 都会执行一次步骤检查：读取已提交记录，并判断是否继续。这一步本身也是 Session 唯一写入队列上的一次提交（提交，原书第29页），因此它能看到阶段返回之前完成的每次提交。在这一步之后才进入队列的提交会被拒绝，错误为 `invocation has ended`（`test/harness-tasks.test.ts`）。



<BookFigure id="D.5.2" :show-caption="false" />

> 每个阶段之前，步骤检查应用第一条匹配的规则；没有进展就属于故障。规则来自 spec §5\.1，由 `src/harness/scheduler.ts` 实现。
> 
> 

## 六条规则



第一个阶段之前只应用规则 1–3，因为还没有任何阶段返回。阶段返回后，以第一条匹配的规则为准：

1. <strong>已结束、`completing`、`waiting` 或 `sleeping`：停止。</strong>该阶段已提交终态、等待或持久化休眠，没有更多内容可在当前调用实例中运行

2. <strong>Harness 正在关闭：停止。</strong>检查点及任何中止标记保留给下一个进程。关闭绝不写入结果

3. <strong>有中止标记：停止本次运行。</strong>等任务自己的子工作完成后，再启动单独的中止运行（中止，原书第80页）

4. <strong>阶段抛出异常：写入 `faulted`，并附上错误消息。</strong>与所有结果一样，只要任务的子工作仍然存活，它就暂存为 `completing`（所有权，原书第76页）

5. <strong>检查点改变：继续下一个阶段，或将任务交给新加载的代码</strong>（调度器，原书第73页）

6. <strong>检查点未变：写入 `faulted`，“因为没有取得持久化进展”；</strong>同样，只要子工作仍然存活，就暂存为 `completing`



在两种情况下，顺序尤其重要。一个阶段先提交新检查点再抛出异常，仍会变成故障，因为规则 4 在规则 5 之前。一个阶段先提交最终结果再抛出异常，则会保留结果，因为规则 1 最先应用。此后它尝试的任何提交都会被拒绝，错误为 `Task N is terminal`（`test/harness-tasks.test.ts`）。

## 为什么没有进展就是故障



如果阶段结束时，检查点与开始时一样，它就会用同样的输入一遍遍运行，永无止境。因此，步骤检查会将两个检查点作为 JSON 比较，忽略键的顺序。如果二者相等，就将任务标为故障，错误为 `Task test.idle phase run returned without durable progress`（`test/harness-tasks.test.ts`）。三种模式会触发这条规则：

- 阶段没有提交任何内容就返回

- 阶段提交了条目或文档，但没有从 `runtime.commit()` 返回新状态。只有检查点才算进展

- 阶段提交了一个与旧检查点相等的副本



只要检查点发生改变，一个阶段可以再次运行自身。示例 13 的计数器只有一个阶段 `tick`，每次都提交 `{ phase: "tick", n: n + 1 }`。阶段名称没有变，但检查点变了，因此规则 5 允许继续。

## Memos：记住一个小决定



<strong>Memos是存储在任务记录上的一个小型命名值。首次写入者胜出。</strong>`runtime.memo(name, candidate)` 只在该名称尚无值时提交候选值，无论是否写入，都会返回已存储的胜出值。`runtime.memo(name)` 只读取（spec §5\.2）。同时写入 `"a"` 和 `"b"` 时，两次调用都会得到 `"a"`（`test/harness-tasks.test.ts`）。<strong>Memos可以跨重启保留，并在任务结束时被丢弃。提交memos不算进展。</strong>



<strong>用memos避免一个阶段内的某个副作用重复执行。</strong>示例 13 即便同一阶段运行两次，也只打印每个 tick 一次：



Memos保护同一阶段内的副作用；来源：`test/examples/13-recovery.ts`

```js
tick: async (task, runtime, taskContext) => {
    const n = task.state.checkpoint.n;
    if ((await runtime.memo(`printed-${n}`, taskContext)) === undefined) {
        await runtime.memo(`printed-${n}`, true, taskContext);
        console.log(`tick ${n}`);
    }
    // ...提交 { phase: "tick", n: n + 1 }，或在 n 达到 task.input.to 后提交 terminal；
    // 若需持久化等待，直接调用 runtime.sleepUntil(runtime.now() + 50, { phase: "tick", n: n + 1 }, taskContext)
},
```

> 省略了检查点提交和一个仅用于测试的钩子。
> 
> 



```bash
$ node --conditions=source --experimental-strip-types test/examples/13-recovery.ts
tick 1
tick 2
closed; saved checkpoint: { status: 'pending', checkpoint: { phase: 'tick', n: 2 } }
memos: { 'printed-1': true, 'printed-2': true }
tick 3
tick 4
tick 5
after reopen: { status: 'completed', result: 'counted to 5' }
```

> 运行 13；`memos` 为了排版被换到了第二行。第一个进程打印 `tick 2` 后、提交 `n: 3` 前关闭。第二个进程重新运行 tick 2，找到memos `printed-2`，因此跳过打印。
> 
> 

## 持久化休眠、阶段内定时器与类型化信号（`v1.11.0`）



在 `1.0.3` 中存在的易失性内存等待 `runtime.sleep()` 已在 **`v1.4.0` 移除**——在阶段内部长时间挂起内存调用既会阻止进程休眠，也会在崩溃重跑时反复推迟截止时间。取而代之的是三项分工清晰的 `v1.11.0` 原语（`spec §5.6, §5.7`）：

1. **持久化休眠 `runtime.sleepUntil(until, checkpoint, context)`**（或从 `runtime.commit()` 返回 `{ status: "sleeping", checkpoint, until?, signals? }`）：
   - 任务立即释放调用实例，并将休眠与检查点原子写入存储。`sleepUntil()` 在**落盘后立刻返回**（而不是等到时间到），阶段处理函数应紧接着返回。
   - 截止时间 `until`（`HarnessOptions.now` 纪元毫秒）与信号键列表跨任意次重启存活。休眠不能在 `abort` 处理函数中使用。
   - 唤醒时，调度器将任务预留为 `running` 并写入 **`task.state.wake`**（`time` / `expired` / `signal`）。

2. **阶段内节拍定时器 `runtime.setTimer(callback, delayMs)`**：
   - 通过 `HarnessOptions.setTimer` 安排一次性的非持久化定时器，仅用于在**单阶段内部做短时节拍控制**（例如节流进度提交），返回解除函数；调用实例一旦结束便自动解除，绝不用于跨阶段等待。

3. **类型化信号 `defineSignal()`、`tx.signal()` / `harness.signal()` 与 `readSignal()`**：
   - 使用 `defineSignal({ name, version, schema, migrate? })` 声明强类型 JSON 信号令牌（`schema` 使用 `@earendil-works/pi-schema`；名称非空且不含 `/`）。
   - 外部或其它任务通过 **`harness.signal(taskId, token, key, value, context)`** 或事务内 **`tx.signal(...)`**（必须在第一次表写入之前调用，否则抛 `ReadAfterWrite`）投递信号，返回 `"delivered" | "duplicate" | "invalid" | "closed" | "not_found"`。即使目标任务尚未开始休眠，提前投递的信号也会保存在其 `memos`（`pi.signal.<name>/<key>`）中，待其休眠该键时立刻唤醒。
   - 任务被唤醒后调用 **`runtime.readSignal(token, key, context)`**（`HookApi` 与 `ToolExecutionApi` 同样提供），返回带标签的 `{ kind: "value", value }`、`{ kind: "expired" }`（若 `until` 先到）或 `undefined`（尚未收到）。每个信号键只能被休眠消费一次，重复休眠已消费或已过期的键会被拒绝。
   - **内置信号 `SubmissionSettled`（`pi.submission-settled`）**：提交请求携带 `notify: { taskId, key }` 时，在结算该提交请求的同一原子提交中会自动向 `taskId` 投递 `SubmissionSettled` 信号，让父任务无需轮询或阻塞即可等待子智能体或外部对话完成。



### 细节



时钟由 Harness 的 `now` 选项提供，默认为 `Date.now`。底层前景定时器由 `HarnessOptions.setTimer` 驱动（默认 `setTimeout` 并自动分段处理超长延迟）；当宿主提供 `HarnessOptions.onWake` 时（如 Cloudflare Durable Objects 闹钟），Harness 不再自建休眠定时器，改由宿主依据 `Harness.wake()` 调度唤醒并在到期时调用 `resume()`。



钩子与任务共享 memos 名称，因此要为自己的 memos 加上前缀；`pi.` 前缀保留给核心运行时（包含信号键 `pi.signal.*`）。`toString` 这样的名称绝不会解析到继承属性（`spec §5.2, §12`）。



> <strong>这对你意味着什么：</strong>
> 
> - 每个阶段结束时，都要改变检查点、进入 `waiting`/`sleeping`，或完成任务
> 
> - 条目和文档不算进展。请从 `runtime.commit()` 返回新状态（或调用 `sleepUntil()`）
> 
> - 跨阶段等待时间或人工审批/Webhook 一律使用持久化 `sleeping` + `defineSignal()`，绝不在阶段内挂起长 `Promise`；仅把 `runtime.setTimer()` 用于阶段内短节流
> 
> - 用 memos 记录小型决定（信号值同样保持精简，大载荷放入文档并在信号里传递引用）
> 
> 



> 来源：spec §5\.1、§5\.2、§12；`src/harness/scheduler.ts`；`test/harness-tasks.test.ts`（任务阶段、任务运行时）；示例 13、运行 13；示例 24。
> 
>
