---
title: "定义工具"
---

<div class="section-kicker">PI DURABLE / 7.4 · P. 112</div>

# 定义工具

---

工具由 schema、重放策略和 `execute()` 函数组成；Harness 将它报告的内容转化为恰好一个结果条目。



工具是模型作用于世界的方式：读取文件、执行命令、调用 API。困难在于执行中途崩溃。读完本节，你就能定义带类型的工具，将输出流式传给界面，选择重放策略，并读懂它留下的结果条目。

## 十一行定义一个工具



在 `v1.11.0` 中，`defineTool()` 使用 **`@earendil-works/pi-schema`**（取代旧版 TypeBox）定义参数 schema 并推导类型。Harness 在 `execute()` 运行之前根据该 schema 校验模型参数，因此下面的 `args.n` 确实是一个数字。



count 工具，来源：README §Tools · `src/harness/define.ts`

```ts
import { num, obj } from "@earendil-works/pi-schema";

const count = defineTool({
    name: "count",
    description: "Count from 1 to n",
    parameters: obj({ n: num() }),
    execute: async (args, api) => {
        for (let i = 1; i <= args.n; i++) api.output(`${i}\n`);
        return {};
    },
});

registry.install(defineExtension({ name: "count", tools: [count] }));
```

> `execute()` 没有返回 `output`，因此它用 `api.output()` 写出的文本会成为发给模型的结果内容。
> 
> 



只有标准的 pi\-ai 工具字段（`name`、`description`、`parameters`）会发送给模型。你自己的字段，例如提示词区段，仍留在代码中（系统提示词，原书第115页）。常用可选字段如下：

|<strong>字段</strong>|<strong>默认值</strong>|<strong>含义</strong>|
|---|---|---|
|`replay`|`"unsafe"`|调用因崩溃而中断后，是否可以在重启时再次运行？|
|`executionMode`|`"parallel"`|`"sequential"` 让整轮调用逐个执行|
|`prepareArguments`|无|在检查之前修复参数，例如应该是数组的地方却收到 JSON 字符串|
|`outputLimits`|50 KiB、2,000 行、保留开头|限制为结果保留的输出|
|`structuredOutputSchema`|无|供程序调用方（`executeTool()` / Codemode）读取的结构化输出 schema（`pi-schema`）|
|`cancel`|无|任务被中止时调用 `cancel(args, api, context)` 清理外部资源|
|`subject`|无|从最终参数推导小型 JSON 摘要，供调用方展示本次调用的作用对象|

> `ToolRegistration`，见 `v1.11.0` `src/harness/types.ts`；限制值来自 `src/truncate.ts`。执行模式的默认值来自 settings 的 `toolExecution`。
> 
> 

## 选择重放策略



每位工具作者都必须回答一个问题：如果进程在我的工具执行时崩溃，它可以再次运行吗？调用执行之前，工具任务将最终参数和策略写入磁盘。重启后，只有存储的策略和当前工具都声明 `"safe"`，才会重跑调用。否则，它会用已保存的输出写入一个 interrupted 错误结果。只有使用相同参数运行两次也无害时，才声明 safe。完整说明及实际崩溃采集记录，参见“工具调用与重放”（原书第94页）。

## 从结果到条目（三通道结果与 `ToolPark`）



在 `v1.11.0` 中，`ToolExecutionResult` 明确区分**三条输出通道**（所有字段可选）：

- **`output`**（原 `content`）：发给模型的内容块（省略时使用 `api.output()` 保留的文本）；
- **`structuredOutput`**：发给程序调用方（`api.executeTool()` 或 Codemode 脚本）的强类型 JSON（若工具声明了 `structuredOutputSchema`，成功时必填并按 schema 校验；未声明时程序调用方获得截断后的 `output`）；
- **`details`**：发给界面的结构化详情（省略时使用最后一次 `api.details()` 的值）；
- 此外还有 `isError`、`diagnostics`、`usage` 与 `control`。或者，`execute()` 也可以不返回结果，而是返回带标签的 **`ToolPark`**（`{ kind: "sleep", checkpoint?, until?, signals? }` 或 `{ kind: "wait", checkpoint?, on, policy }`）挂起任务。



工具任务会补齐缺项，运行 `afterTool` 钩子，限制长文本（添加 `truncated` 警告），然后写入结果条目（模型调用写 `pi.tool-result`，嵌套调用写调用者的 `NestedCallDoc`）。存在诊断信息时，模型看到的文本末尾会附加一个 `<harness>` 块，每条诊断占一行；条目的 `data` 以列表保存这些诊断。



<BookFigure id="D.7.5" :show-caption="false" />

> 工具结果条目准确保存模型看到的内容，并附上结构化诊断。这里是 `research/capture/sqlite-rows.txt` 中的条目 13，即 count 工具对 `count {"n": 3}` 的回答，键按采集记录中的顺序排列。
> 
> 



错误有两种，区别很重要。带有 `isError: true` 的结果是普通回答：任务会完成。`execute()` 抛出的异常也会转化为错误结果，代码为 `tool_error`，并保留部分输出，但它会让工具任务以 failed 结束，进而中止该调用启动的所有内容，见 `src/harness/tool.ts`。Harness 自行写入的错误携带说明原因的代码：`tool_unavailable`、`invalid_arguments`、`blocked`、`interrupted` 或 `aborted`。



两个结果字段会影响轮次。`usage` 记录工具自己的费用（用量与费用，原书第100页）。`control` 可以提供更多工具（`addTools`），在本轮每个结果都提出要求时结束运行（`terminate`），或者交接到全新的上下文并**继续同一次运行**（`handoff`，参见重置、交接与头指针，原书第46页）。

## execute\(\) 接收什么



`execute(args, api, context)` 接收一个专为本次调用创建的 `ToolExecutionApi` 对象。调用一旦结束，对这个对象的每项操作都会失败。你最常使用的部分有：

- `env`：对话当前 cwd 的文件和进程；如果宿主没有配置环境，则为 `undefined`（执行环境，原书第155页）

- `output(chunk)`：像 stdout 一样追加执行中的文本。如果结果没有 `output`，保留的文本就成为发给模型的内容

- `details(value, context)`：向界面发布结构化进度；如果结果没有 `details`，最后一个值就成为结果的 `details`

- `diagnostic(d)`：附加给模型的说明，例如警告，与工具数据分开

- `commit`、`memo`、`createTask`、`readSignal`、`wake`、`checkpoint`：提交、备忘、子任务、读取信号以及从 `ToolPark` 唤醒后的原因与检查点

- `executeTool()`：发起由当前工具拥有的嵌套 `pi.tool` 子任务，结果存入 `NestedCallDoc`

- `conversation(id)`：指向本次调用创建的对话的句柄（子智能体，原书第121页）

    

工具运行期间，`output`、`details` 和 `diagnostics` 会通过实时文档的延迟提交（大约每 100 ms 内存节流、`persistWithinMs = 1000` 刷盘）传到界面。结果条目写入之前，模型看不到其中任何内容（运行控制与实时文档，原书第88页）。

## 内置工具与包装器



`@earendil-works/pi-durable/tools` 提供 `read`、`write`、`edit`、`bash` 以及 Windows/跨平台可用的 **`powershell`**（`createPowerShellTool()`，按序探测 `pwsh` / `powershell`），并将前四者打包为 `CodingTools` / `createCodingTools(options)` 扩展。没有任何东西会自动帮你安装它们。它们只通过 `api.env` 工作，而且重放策略都是 `unsafe`。**`bash` 与 `powershell` 保留长输出的尾部、提供完整输出文件路径，并在命令以非零退出码结束时返回 `{ structuredOutput, isError: true, diagnostics: [{ severity: "error", code: "exit_code", ... }] }`（即正常完成工具任务并带回结构化退出码，而不是抛异常令任务 `failed`）**；仅在超时或环境启动异常等情况按需处理，见 `src/tools/bash.ts`。



要为部分对话改变工具，应覆盖或包装它，而不是复制。较后扩展中的同名工具会替换较早工具，而 `wrapTool(tool, wrapper)` 会装饰最终胜出的工具。包装器“从不捕获基础工具，因此重新加载基础工具仍会保留它的包装器”，见规范 §7\.3。示例 30 为一个对话提供会激活 virtualenv 的 bash，并对两个对话的每次 bash 调用计时，见运行记录 30。



> <strong>这对你意味着什么：</strong>
> 
> - 除非重跑无害，否则让 replay 保持 unsafe；先把任何随机值记录到 memo 中
> 
> - 对预期内的失败，返回 `isError: true`；只有在调用自身的工作应该被中止时才抛出异常
> 
> - 给模型的说明使用 `diagnostic()`，不要混入工具输出
> 
>
