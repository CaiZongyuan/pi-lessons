---
title: 一页看懂 monorepo
---

<div class="section-kicker">1.2 / MODEL</div>

# 一页看懂 monorepo

---

`v1.11.0` 仓库在 `packages/` 下收敛为**十二个清晰分层的包**，外加顶层 **`apps/`** 目录（托管 `apps/roam` 等完整应用）；<strong>而 `pi` CLI 命令依赖的主链依然只有三个：`pi-coding-agent`、`pi-agent-core`、`pi-ai`</strong>。



初版 `1.0.4` 时 `packages/` 下有十四个包，其中 `pi-server`、`pi-client`、`pi-protocol` 三个实验包混在 CLI 开发依赖里。从 `v1.2.0` 起这三个实验包被移除，`v1.5.0` 补入零 `eval` 的 `packages/schema`，并在顶层 `apps/` 中基于 `chord` v2 + `pi-durable` + `pi-env` 建起了 **[Pi Roam](/zh-CN/pi-roam/)**。本节列出 `v1.11.0`（`a6f957f279`）每个包的规模和职责、干净的四层依赖图，以及 `PI_EXPERIMENTAL` 的现行边界。

## 十二个包与顶层 `apps/`



`v1.11.0` 中十二个包统一发布为 `1.11.0` 版本（仅 `pi-evals` 为私有包）。各包 `src/` 下共 **1,131 个源文件、265,427 行非空代码**（排除 `*.test.*`、`*.d.ts` 与生成的 `*.models.ts`）。

|<strong>目录</strong>|<strong>npm 包（`v1.11.0`）</strong>|<strong>文件数</strong>|<strong>非空行数</strong>|<strong>职责</strong>|
|---|---|---|---|---|
|`packages/chord`<br>|`@earendil-works/chord`<br>|386|85,749|跨进程对象、插件热重载、复制状态与 Wire v5 RPC 运行时（Chord v2）|
|<strong>`packages/coding-agent`</strong><br>|<strong>`@earendil-works/pi-coding-agent`</strong>|<strong>269</strong>|<strong>74,394</strong><br>|<strong>`pi` CLI：会话、工具、扩展、运行模式、TUI 应用</strong>|
|<strong>`packages/durable`</strong><br>|`@earendil-works/pi-durable`|<strong>114</strong>|<strong>35,426</strong>|<strong>持久化对话、任务、信号/挂起、组提交与文档运行时</strong>|
|<strong>`packages/ai`</strong>|<strong>`@earendil-works/pi-ai`</strong><br>|<strong>189</strong>|<strong>28,609</strong>|<strong>提供商与模型、O(n) 流式协议、身份验证、OAuth</strong>|
|`packages/tui`|`@earendil-works/pi-tui`|47|18,805|差分渲染的终端 UI 库（自适应帧节流与 OSC 7501/7577）|
|`packages/mcp`|`@earendil-works/pi-mcp`|33|5,430|独立 MCP 客户端：stdio、`PipeTransport`、无状态 `2026-07-28` 与 `/oauth`|
|<strong>`packages/schema`</strong>|<strong>`@earendil-works/pi-schema`</strong>|<strong>43</strong>|<strong>4,307</strong>|<strong>零 `eval` 的 JSON Schema Draft 2020-12 / 7 闭包编译器（`v1.5.0` 新增）</strong>|
|`packages/codemode`|`@earendil-works/pi-codemode`|18|3,965|QuickJS / WASM 脚本沙箱、`api()` 发现入口与 CF DO 远端沙箱|
|`packages/env`|`@earendil-works/pi-env`|13|3,591|跨平台远程 `ExecutionEnv`、持久化 PTY 与 Radius 中继守护进程（另有 18,480 行 Rust）|
|<strong>`packages/agent`</strong><br>|<strong>`@earendil-works/pi-agent-core`</strong>|<strong>6</strong>|<strong>2,328</strong>|<strong>无状态的智能体循环，以及有状态的 `Agent` 封装</strong>|
|`packages/telemetry`|`@earendil-works/pi-telemetry`|8|1,473|厂商中立的 span/metric 契约、`TelemetryStore` 与追踪渲染|
|`packages/evals`|`@earendil-works/pi-evals`（私有）|5|1,348|`vitest-evals` 运行框架|
|合计（`packages/`）||<strong>1,131</strong>|<strong>265,427</strong>|顶层另含 `apps/roam`（`@earendil-works/pi-roam`）、`apps/roam-mac`、`apps/roam-windows` 等应用|



相比 `1.0.4`（14 包 / 670 文件 / 159,148 行），核心循环 `pi-agent-core` 依然保持 6 个文件约 2.3K 行的极简规模，而 `pi-coding-agent` 在剥离 ~9.9K 行 `src/experimental` 后缩减至 74,394 行；真正的扩容集中在承载个人平台 [Pi Roam](/zh-CN/pi-roam/) 的 `chord`、`durable` 与 `env`（`env/daemon/` 下的 Rust crate 达 18,480 行，不计入上表 `src/`）。此外，模型目录存放于 `ai/src/providers/data/` 下的 JSON 文件，`pi-tui` 的六平台原生插件位于 `tui/native/`，均不在 `src/` 行数统计内。



<BookFigure id="1.2" />

> 各包代码量对比基线图（保留原书 `1.0.4` 插图对照；`v1.11.0` 最新行数见上表及 [第 8.1 节](/zh-CN/pi-agent/ch08/evolution-104-to-111)）
> 
> 



原图记录了 `1.0.4` 时 CLI 体量超过其全部依赖包之和的分布；到 `v1.11.0`，`pi-coding-agent` 仍远大于稳定版 CLI 所依赖的其他包之和，但平台层 `chord` 已跃升为仓库最大单包。

## 将依赖图画成分层结构



剥离 `pi-server`、`pi-client`、`pi-protocol` 并将 `pi-schema` 引入底层后，`v1.11.0` 的 `packages/` 依赖图收敛为**干净的四层架构**，不再有 `coding-agent` 到实验栈的跨层“幽灵边”：

- **第 0 层（无内部包依赖）**：`pi-schema`、`pi-telemetry`、`pi-tui`、`pi-codemode`、`pi-env`、`pi-evals`
- **第 1 层**：`pi-ai`（→ `pi-schema`、`pi-telemetry`）、`pi-mcp`（→ `pi-schema`）、`chord`（→ `pi-schema`、`pi-telemetry`）
- **第 2 层**：`pi-agent-core`（→ `pi-ai`、`pi-schema`）、`pi-durable`（→ `pi-ai`、`pi-schema`、`pi-telemetry`、`chord`）
- **第 3 层（稳定版 CLI）**：`pi-coding-agent`（→ `pi-agent-core`、`pi-ai`、`pi-schema`、`pi-tui`、`pi-mcp`、`pi-codemode`、`pi-telemetry`）——**彻底不再依赖 `chord`、`pi-durable` 或 `pi-env`**，也不再在 `devDependencies` 中引用旧服务/客户端包。



<BookFigure id="1.3" />

> 原书 `1.0.4` 五层依赖图对照；在 `v1.11.0` 中已移除 `pi-server`/`pi-client`/`pi-protocol` 与 `CA/src/experimental/` 幽灵边，新增基础层 `pi-schema` 并收敛为上述四层。
> 
> 



在 `v1.11.0` 中，`CA/src/experimental/` 目录已清空绝大部分代码，**仅保留 `source-resolver.ts`**（供 Schema / 构建脚本解析源码使用）；过去连接 `chord` 与 `pi-durable` 的多会话路由代码已整体演进至顶层 `apps/roam`。

## 运行时与可执行程序



除私有的 `pi-evals` 外，所有公开包在 `engines` 中均要求 Node \>=22\.19\.0（`ai/package.json`）。npm 包将 `pi` 安装为 `dist/bundle/cli.js`（`CA/package.json`）。`build:binary` 脚本使用 Bun 编译独立可执行程序：`bun build --compile … --outfile dist/pi`。`pi-tui` 的原生终端插件见 pi\-tui（原书第 158 页）。

## `PI_EXPERIMENTAL` 现在只控制什么



一个函数仍保留在源码中：<strong>实验性功能开关 · `CA/src/core/experimental.ts` · TypeScript</strong>

```ts
export function areExperimentalFeaturesEnabled(): boolean {
  return process.env.PI_EXPERIMENTAL === "1";
}
```



值必须恰好为 `"1"`；`true` 或 `yes` 都不会开启它。初版 `1.0.4` 时有三处读取该开关（实验子命令 `server`/`client`、交互式页脚、首次启动向导）；在 **`v1.11.0`** 移除 `src/cli/experimental/` 与旧实验子命令后，全仓库生产代码中**只剩一处检查 `areExperimentalFeaturesEnabled()`**：`CA/src/cli/startup-ui.ts:161` 的 `shouldRunFirstTimeSetup()`（决定在官方发行版、默认 agent 目录且尚无 `settings.json` 时是否启动首次主题与设置向导）。



> <strong>经验法则</strong>
> 
> `v1.11.0` 的边界比过去更干净：`pi-durable`、`pi-env` 和 `chord` 位于独立平台层，支撑 **[Pi Durable](/zh-CN/pi-durable/)** 与 **[Pi Roam](/zh-CN/pi-roam/)**，完全不在 `pi` CLI 执行路径上。<strong>研究稳定版 CLI 时，先读 `pi-coding-agent`、`pi-agent-core`、`pi-ai` 与 `pi-schema`；</strong>问题涉及屏幕、MCP 或 codemode 时，再读 `pi-tui`、`pi-mcp` 和 `pi-codemode`。
> 
> 



> 来源：`packages/*/package.json`（`name`、`version`、`private`、`dependencies`、`engines`、`description`）；`CA/package.json`（`bin`、`files`、`build:binary`）；`package.json`（`workspaces`）；`CA/src/core/experimental.ts`；`CA/src/cli/startup-ui.ts:145–168`（`shouldRunFirstTimeSetup`）；`CA/src/experimental/source-resolver.ts`；`apps/roam/package.json`；`packages/schema/package.json`；`packages/env/daemon/`；`packages/telemetry/README.md`。
