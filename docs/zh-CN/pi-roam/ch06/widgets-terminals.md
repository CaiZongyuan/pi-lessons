---
title: "沙箱 HTML Widgets 与 pi-env 持久化终端"
---

<div class="section-kicker">PI ROAM / 6.2 · WIDGETS & TERMINALS</div>

# 沙箱 HTML Widgets 与 pi-env 持久化终端

---

当智能体不再只能吐出纯文本，而是可以现场为你生成一个交互式仪表盘（HTML Widget），或是直接在远程服务器里开一个交互式终端陪你排查故障时，浏览器标签页里就同时存在了**三条安全边界与流量模型截然不同的通信通道**：Chord 主控链路、不透明源的沙箱 `<iframe>`、以及直连 `pi-env` 守护进程的专用终端 WebSocket。

## 沙箱 HTML Widgets：不透明源、Delta 桥与实时 RPC

`plugins/html-widgets/` 允许智能体创建并迭代自定义 HTML/JS/CSS 交互组件，同时把不受信任的前端代码牢牢关在浏览器最严密的沙箱里：

1. **严格 CSP 与不透明源（Opaque Origin，`frame.ts:142-156`）**：
   - 每个 Widget 通过一次性签名 URL `/x/pi.html-widgets/frame` 下发，响应头强制设置：
     ```http
     Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https:; ...
     sandbox allow-scripts allow-modals
     ```
   - **关键点**：`sandbox` 刻意**省略 `allow-same-origin`**！这使 `<iframe>` 拥有完全不透明的源（`origin === "null"`），在浏览器引擎层彻底阻断对 Pi 主页 `localStorage`（含登录令牌）、IndexedDB 或同源 API 的任何访问。
   - **人类不直接拿源码**：普通页面从不把原始 HTML 文本暴露在 Pi 主域上；`source` 权限 tick **仅对智能体开放**（`plugins/html-widgets/README.md:97-105`）。
2. **两段式 `postMessage` 桥接与防双写飞行队列**：
   - 因为不透明源无法反向 `fetch` Pi 的静态 JS 资源，Server 在 `<!doctype html>` 后内联极小引导脚本 `BRIDGE_SCRIPT`；iframe 就绪后，父页面（`widget-frame.tsx`）把包含 Chord Delta 引擎的 `state-bridge.ts`（~40 KB）经 `postMessage` 投喂进去。
   - 桥接对象向 Widget 暴露四个受限原语：
     - **`pi.state`**（上限 1 MiB 同步 JSON）：与后端共享持久化状态，父页面通过**飞行序列表（Flight Ordering）**消除乐观更新与服务端回包并发导致的双次应用错乱。
     - **`pi.presence`**（10 Hz 易失态）：多人协同光标与焦点指示。
     - **`pi.send`**（上限 64 KiB）：以当前观看用户的身份经服务端 `SessionControl.send` 向会话投递结构化交互意图。
     - **错误回传与 Agent 反向探针**：自动收集最新版本的 Top 20 运行时错误喂给智能体上下文，并支持智能体调用 `frames()` 枚举已打开实例、甚至用 `run(code)` 向正在显示的 iframe 注入检查表达式。

## 持久化终端：`pi-env` 守护 PTY、`libghostty-vt` WASM 与独立 WS

终端是高吞吐字节流（一次 `cat` 或构建日志即可吐出兆字节），绝不能与 Chord 的低延迟 JSON 状态通道混用一条 WebSocket。`plugins/terminals/` 构建了一条完全独立的持久化终端管线：

- **PTY 活在 `pi-env` 守护进程里**：终端伪终端由目标机器（本机、SSH 远端或 Radius 节点）上的 Rust `pi-env` 守护进程通过 `pi-env hold` 托管（带 4 MiB 输出环形缓冲）。**因此即使浏览器关闭、插件热重载、Session Worker 崩溃甚至 Pi Server 重启，里面跑着的 `vim`、`dev server` 或编译任务都毫发无损。**
- **浏览器端与服务端分轨加载 `libghostty-vt` WASM**：浏览器前端通过静态 Vite `?url` 资源导入按需拉取 `ghostty-vt.wasm`（见 `plugins/terminals/ghostty-module.ts:5`，首个终端展示时实例化一次并由页面所有终端视图共享，同时向页面 CSP 贡献 `'wasm-unsafe-eval'`）；而 Chord 的 **`pluginFile`（`plugins/terminals/ghostty-wasm.ts`）专门用于 Server 侧无头（Headless）终端仿真**（供 Agent 读取与抓屏使用），两条加载路径职责分离。
- **独立字节流 WebSocket 与实时权限降级**：浏览器直连 `/x/pi.terminals/attach/:session/:terminal`（`attach.ts`、`attach-socket.ts`），带字节级 ACK 批流控（`ACK_BATCH`）与 3-ping 静默重连。链路实时观察 `Machines` 权限：
  - 拥有 **`Use`** 权限（`here: true`）：可读写交互，且**最后一次按键输入者自动接管终端窗口尺寸（Resize Ownership）**；
  - 在 **`Use` 与 `Read` 之间发生权限变更**（例如从可写降为只读旁观）：服务端立刻以 **`CLOSE_ACCESS = 4409`** 关闭当前连接，客户端随即自动重连并按最新权限切换为只读模式；
  - **彻底失去任何访问权限**：服务端以 **`CLOSE_FORBIDDEN = 4403`** 永久关闭（属于 `FINAL_CLOSES`，客户端不再重连）。
- **Agent 操控终端**：智能体通过 `pi__terminals__tools`（`open`、`send`、`read`、`capture`、`list`、`close`，操作按调用键保证幂等）像人类一样与交互式进程协作；其中 **`MAX_AGENT_TERMINALS = 8`**（`tools-object.ts:47`）专门限制单个会话中**由 Agent 打开**的并发运行终端数量上限（不限制人类手动打开的终端）。

<LiveLab id="R.3" />

> **这对你意味着什么：**
> - 放心让智能体现场生成复杂交互式 HTML Widget：不透明源沙箱保证了即便 Widget 代码出错或引入外部脚本，也绝对偷不到你的 `pi.token` 或 Secrets。
> - 重启 Pi Roam 服务器升级底座时，不用担心把正在编译或跑服务的终端杀掉——重新打开页面即可无损重新附着到 `pi-env` 里继续运行的 PTY。

> 来源：`apps/roam/plugins/html-widgets/frame.ts`、`apps/roam/plugins/html-widgets/widget-frame.tsx`、`apps/roam/plugins/html-widgets/README.md`、`apps/roam/plugins/terminals/attach.ts`、`apps/roam/plugins/terminals/socket-protocol.ts`、`apps/roam/plugins/terminals/ghostty-module.ts`、`apps/roam/plugins/terminals/ghostty-wasm.ts`、`apps/roam/plugins/terminals/tools-object.ts`
