---
title: "Chord 与文档状态"
---

<div class="section-kicker">PI DURABLE / 8.1 · P. 125</div>

# Chord 与文档状态

---

> **版本说明（已对齐 `v1.11.0`）**
> 本节正文已对照 `v1.11.0` 完成更新：`Session.documentState()` 已于 `v1.5.0` 移除，改为地址跟随式的 `watchDoc()`（`DocumentWatch<T>`）与零缓冲同步原语 `observeDoc()`；Chord 也已演进为 8.5 万行的跨进程运行时并通过 `StoreStorage` 与 `registryReader` 深度集成；详见 [第 11.1–11.2 节](/zh-CN/pi-durable/ch11/section-01) 与 [Pi Roam 第 1 章](/zh-CN/pi-roam/ch01/chord-kernel)。

> 观察者看到的文档是一系列只读值，每个值都附带产生它的确切编辑操作；存储中没有的内容，观察者永远看不到。
> 
> 

<strong>显示文档的面板必须与文档保持同步。工具更新任务列表时，面板应随之变化。崩溃后，它应准确显示已提交的内容。提交是一次原子保存：其中的全部内容一起存入，或者全部不存。Pi Durable 只向观察者提供已提交的变更：每次变更都包含一个新的只读值，以及产生它的一小组编辑操作。</strong>读完本节，你就能把文档接到 UI 上，并说明在文档被退役、被迁移或进程终止时，UI 会显示什么。

## 观察者收到什么



文档构建在 Chord（@earendil\-works/chord）之上。<strong>Chord 是一个用于复制 JSON 状态的小型库。</strong>要观察文档，你需要理解其中两个概念（基值与增量，原书第56页）：

- <strong>修订版（Revision）——一个不可变的 JSON 值。每次改变文档的提交都会产生一个新的修订版。</strong>

- <strong>操作（Operations）——从一个修订版到下一个修订版的确切编辑，以小型元组表示。其他位置的副本应用这些操作，就能保持同步。</strong>

- 观察者只读。Pi Durable 是唯一的写入者，被观察的状态没有任何用于修改自身的方法，见 spec §9\.1。每个操作都是一个元组：先是单个字母的名称，再是由键和数组索引组成的路径，用来定位值中的位置。



|<strong>元组</strong>|<strong>含义</strong>|
|---|---|
|`["r", value]`|替换整个值|
|`["s", path, value]`|设置一个属性或数组元素|
|`["d", path]`|删除一个属性或数组元素|
|`["a", path, text]`|向字符串追加内容|
|`["t", path, count]`|从字符串开头移除 count 个 UTF\-16 码元|
|`["p", path, index, remove, items]`|对数组执行 splice 操作|
|`["m", path, permutation]`|对数组重新排序：`new[i] = old[permutation[i]]`|

> 来源：research/pi/packages/chord/src/delta/README\.md。同一个变更可以用不同的元组表示；较大的编辑可能以一个 s 或 r 操作到达。只有最终结果值受到保证。
> 
> 

## 观察同一文档的两种方式（`v1.11.0`）



在 `v1.5.0` 移除 `documentState()` 之后，`v1.11.0` 提供两种互补且职责清晰的文档观察方式（`spec §9.1`、`src/types.ts`）：

- **`watchDoc()`**：返回一个地址跟随式的 `DocumentWatch<T>`（即 `WatchHandle<Readonly<T>>`）。先读取 `watch.value` 取得初始快照，再调用 `start(listener)` 按序接收每帧 `{ kind: "value", value, ops, retired? }` 与上下文，适合驱动 UI 或跨进程增量复制（参见 watch 契约，原书第 129 页）。
- **`observeDoc()`**：面向适配器（如 Chord `self.follow` / `whileFollowed`）的**零缓冲同步观察器**，接收 `Observer<Readonly<T>>`（`{ advance(call, context), end(end) }`）并返回 `Observation<Readonly<T>>`（`{ value, detach() }`），在内存采纳每次提交的同一同步步骤内直接推送未折叠的 `WatchCall`，省去双重缓冲。



两者都接受与 `snapshot()` 相同的参数，并遵守两条核心规则：
1. **观察绝不创建文档**：文档不存在时返回 `undefined`；只有 `tx.doc()` 会创建文档（访问与创建，原书第 53 页）。
2. **跟随文档地址（Address-Following）**：`DocumentWatch` 与 `observeDoc()` 跟定文档的逻辑地址 `(kind, scope, key)`，而不再死绑于单个实例世代——文档退役不会断开观察流，同一地址重建时会自动无缝续接！



<BookFigure id="D.8.1" :show-caption="false" />

> 正常提交只有在存储持有提交后才会发布给观察者（标记为 `deferred` 的实时进度提交则在内存采纳时立即可见，随后按窗口刷盘）。附着操作在变更串行队列上读取初始值并登记观察者，因此首次取值与后续变更之间绝不会遗漏任何提交。（注：原 1.0.3 书图绘制了已移除的 `documentState()`；在 `v1.11.0` 中由 `watchDoc()` 与 `observeDoc()` 承担相同职责。）来源：`src/session/session.ts`、`src/session/observation.ts`。
> 
> 



这是从读取一侧看到的本书核心规则。附着操作排在先前未发布写入之后，所以首次取到的 `value` 已经包含所有已发布提交；对于你尚未见过的修订版，你永远不会收到它的操作（`spec §9.1`）。

## `watchDoc()` 与 `observeDoc()` 的用法



下面的代码创建一个对话文档，使用 `watchDoc()` 读取初始值并订阅后续提交（`v1.11.0` 不再使用已删除的 `documentState()`）：

```ts
const watch = await session.watchDoc(Notes, chat.id, context);
console.log("initial:", watch?.value); // { text: "first" }

watch?.start(async (call) => {
    if (call.retired) {
        console.log("retired, last value:", call.value);
        return;
    }
    console.log("updated:", call.value, "ops:", call.ops);
});

await session.commit(async (tx) => {
    (await tx.doc(Notes, chat.id)).text = "published through Chord";
}, context);
```

> 同进程框架适配器（例如 Chord 对象源）可直接用 `const obs = await session.observeDoc(Notes, chat.id, observer, context)` 同步捕获每一批未折叠操作，并在退出时调用幂等的 `obs.detach()`。同一文档上的多个观察者彼此独立。

## 修订版不可变且共享结构



你收到的每个值都是一个 Session 永远不会再改变的修订版。提交未触及的部分与上一个修订版共享，而不会被复制。在下图所依据的捕获中，修改标题生成了一个新的根对象，但 V2\.cards 与 V1\.cards 是同一个数组对象。



<BookFigure id="D.8.2" :show-caption="false" />

> 每次提交都会产生一个新的不可变修订版，以及产生它的确切操作。这里同时通过 documentState\(\) 和 watchDoc\(\) 观察一个会话作用域的 app\.board；退役之前又发生了101次提交。值、操作、序号和共享检查均来自 research/capture/extra\-p8/doc\-observation\.txt。
> 
> 



共享使发布的成本很低，但没有任何对象被冻结。如果你的代码修改了收到的值，就会悄无声息地破坏 Session 的副本以及其他所有观察者的副本。需要编辑时，先复制，见 spec §12。



要在另一个进程中维护副本，应从首次取得的值开始，使用 Chord 的 applyImmutable\(value, ops\) 按顺序应用每一批操作。测试套件会检查这样能否重建每一个交付值，见 test/session\-watches\.test\.ts。

## 退役、版本、关闭与崩溃



- **退役与同址重建（Address-Following）**：文档退役时，观察流**不会关闭**，也不会下发 `[["r", null]]`；相反，它交付一次 `{ kind: "value", value: lastValue, ops: [], retired: true }`（保留最后已知值，无操作，退役当次提交内的新修改不展示）。观察流保持打开，一旦同一地址随后创建新世代，同一个流会立即下发 `[["r", newValue]]` 根替换并继续跟踪！
- **作用域拥有者终结**：只有当所属作用域的拥有者结束（例如任务文档的任务在交付完退役调用后进入终态，或 Session 正常关闭）时，`DocumentWatch` 才以 `WatchEnd` `{ kind: "ended" }` 结束；若是 Session 故障（`SessionFailed`）或适配器观察器遇 Session 关闭，则以 `{ kind: "failed", error }` 结束。
- **新版本**：当某次提交以不同的定义版本存储文档时，观察者收到以 `["r", value]` 表示的完整新值，而不是针对旧数据结构的操作（`src/session/session.ts`）。
- **崩溃与延迟提交**：观察流存在于内存中，随进程消失，重开后重新附着即可。非延迟提交的内容绝不丢失；标记为 `deferred` 的实时进度最多丢失 `persistWithinMs`（默认 1 秒）窗口内尚未刷盘的部分（实时文档，原书第 88 页）。



> <strong>这对你意味着什么：</strong>
> 
> - 用 `watchDoc()` 驱动 UI 与远程副本；同进程零拷贝适配器（如 Chord 源）使用 `observeDoc()`（原 `documentState()` 已移除）。
> 
> - 绝不要修改收到的值，先复制它。
> 
> - 在监听器中同时处理 `call.retired === true`（文档退役但流保持打开）与 `["r", value]`（重建、版本迁移或超 10,000 op 折叠替换）。
> 
> - 无需在文档每次退役后手动重新附着；只有在 Session 关闭、故障或进程重启后才重新附着。
> 
>
