---
title: "Zero to Hero：从 80 行服务器到一人一台 Pi"
---

<div class="section-kicker">PI ROAM / 0.1 · ZERO TO HERO</div>

# Zero to Hero：从 80 行服务器到一人一台 Pi

---

如果你已经读过 [Pi Agent](/zh-CN/pi-agent/)（单进程 Agent 循环）和 [Pi Durable](/zh-CN/pi-durable/)（事件溯源与 `SIGKILL` 崩溃恢复），很容易觉得：“既然单个会话已经能无损跑完，那做一个多会话个人智能体平台，不就是包一层 HTTP + WebSocket 服务器，把每个会话塞进一个 `Map` 里吗？”

这个想法在写完头 80 行代码、只有你一个人在本机开 2 个标签页时完全能跑。但只要你把它当成**每天常驻的个人智能体操作系统**——同时挂着 50 个历史会话、跑着开发服务器终端、在咖啡馆手机连回家里电脑、让 Agent 顺手写个交互式 HTML 仪表盘、再热改一个插件——这套 80 行原型会在四个具体维度上接连崩塌。

Pi Roam（`v1.11.0`，`a6f957f279`）里的每一条核心架构原语，都是为了修复这四次真实崩塌而生的。

## 起点：80 行 `mini-roam.ts`

先把直觉最自然的版本写出来——单进程 Node 服务器、Cookie 登录、内存 `Map` 托管会话、JSON 广播 Token、子进程跑 PTY、用动态 `import()` 做插件热加载：

```ts
// mini-roam.ts — 看起来很简洁，但在真实个人平台负载下会连续撞上 4 堵墙
import http from "node:http";
import { spawn } from "node:child_process";
import { WebSocketServer } from "ws";

type Session = {
  id: string;
  role: "admin" | "editor" | "viewer";
  messages: { role: string; text: string }[];
  pty?: ReturnType<typeof spawn>;
  pendingApproval?: (approved: boolean) => void; // 审批等待期间把整棵调用栈钉死在内存里
};

const sessions = new Map<string, Session>();
const plugins = new Map<string, { onTool?: (name: string, args: unknown) => Promise<unknown> }>();
const secrets = { openaiKey: process.env.OPENAI_API_KEY! }; // 和所有会话、工具住在同一个进程堆里

const server = http.createServer(async (req, res) => {
  // 1) Cookie 认证：localhost 上跨端口全部共享！
  if (req.url === "/login") {
    res.setHeader("Set-Cookie", "pi_session=secret-owner-token; HttpOnly; Path=/");
    return res.end("ok");
  }
  if (!req.headers.cookie?.includes("pi_session=secret-owner-token")) {
    res.statusCode = 401;
    return res.end("unauthorized");
  }
  // 2) 直接把 Agent 生成的 HTML 挂在主站同源下返回
  if (req.url?.startsWith("/widget/")) {
    res.setHeader("Content-Type", "text/html");
    return res.end(renderAgentHtml(req.url)); // 同源 XSS 直接拿走权限与 API
  }
  // 3) 朴素插件热更新：直接 import 新文件，没有演练、没有回退、旧请求全崩
  if (req.url === "/reload") {
    const mod = await import(`./plugins/custom.js?t=${Date.now()}`);
    plugins.set("custom", mod);
    return res.end("reloaded");
  }
  // 4) 侧边栏列表：必须把所有会话对象都留在内存里
  res.end(JSON.stringify([...sessions.values()].map((s) => ({ id: s.id, n: s.messages.length }))));
});

const wss = new WebSocketServer({ server });
wss.on("connection", (ws, req) => {
  if (!req.headers.cookie?.includes("pi_session=secret-owner-token")) return ws.close(1008);
  ws.on("message", async (raw) => {
    const msg = JSON.parse(raw.toString());
    const s = sessions.get(msg.sessionId) ?? { id: msg.sessionId, role: "editor", messages: [] };
    sessions.set(s.id, s);

    if (msg.type === "open_pty") {
      // 子进程绑死在 Node 主进程上：一旦主进程重启或崩溃，所有 dev server / vim 全死
      s.pty = spawn("bash", ["-i"]);
      s.pty.stdout?.on("data", (buf) => ws.send(JSON.stringify({ type: "pty", data: buf.toString() })));
      return;
    }
    if (msg.type === "prompt") {
      // 权限先查后写（TOCTOU），且 Agent 拿到和人类一样的全局访问权
      const reply = { role: "assistant", text: "" };
      s.messages.push({ role: "user", text: msg.text }, reply);
      for await (const tok of streamModel(secrets.openaiKey, s.messages)) {
        reply.text += tok;
        // 每个 Token 发整包 JSON 信封（~98 B/token），无流控窗口，慢网络直接爆队列
        ws.send(JSON.stringify({ type: "delta", sessionId: s.id, index: s.messages.length - 1, text: tok }));
      }
    }
    if (msg.type === "tool_call" && msg.needsApproval) {
      // 等人类 3 小时后点同意？整条脚本与进程内存必须干等 3 小时，重启即作废
      const ok = await new Promise<boolean>((r) => (s.pendingApproval = r));
      if (ok) await plugins.get("custom")?.onTool?.(msg.name, msg.args);
    }
  });
});

server.listen(8799, "127.0.0.1");
```

接下来，把这份 80 行原型放进真实使用场景，看它是如何在四个节点逐一炸穿的。

---

## 崩塌 #1：50 个会话 + 4000×3000 PNG 突发 OOM + 终端全灭

### 发生了什么？

用了两周后，你积攒了 50 个会话。周一早上你打开浏览器，在会话 #42 里贴了五张 4000×3000 的设计稿 PNG 让 Agent 审查；与此同时，会话 #7 的终端里正在跑 20 分钟的 Rust 编译。

结果三件事同时爆发：
1. **单进程堆爆炸**：50 个会话的历史上下文与图像解码缓冲挤在同一个 V8 堆里，处理完 PNG 后 V8 迟迟不回收原生解码实例，最终主进程 OOM 崩溃——顺带把你所有其他 49 个会话一锅端；
2. **侧边栏唤醒雪崩**：如果把每个会话拆进独立进程，但侧边栏每刷新一次都要问每个会话“你现在忙吗、标题是什么”，50 个进程瞬间全被叫醒，笔记本风扇起飞；
3. **重启即杀 PTY**：哪怕只是升级一次主程序重启 `mini-roam.ts`，`spawn("bash")` 产出的子进程立刻收到 `SIGHUP` 全灭，跑了 18 分钟的构建功亏一篑。

### Pi Roam 如何用三条原语彻底解决？

- **55 MiB USS 会话 Worker 隔离（`apps/roam/src/install.ts:85-92`、`src/worker.ts`）**：
  Pi Roam 把**每个活跃会话分叉进独立的 Session Worker 进程**，并在 `WORKER_V8_FLAGS`（`install.ts:85-92`）里做极致内存调校：
  - `--liftoff-only`：专门禁止 V8 对 **WebAssembly（即 `undici` 的 HTTP 解析器）** 做第二层优化编译（而不是禁用 JS 优化）；
  - `--optimize-for-size`、`--max-semi-space-size=4`、`--gc-memory-reducer-start-delay-ms=8000`、`--managed-zone-memory`；
  - `--expose-gc`：让 `pi-images` 在处理完 4000×3000 PNG 突发后立刻主动触发回收（实测将稳定常驻从 43–44 MiB 压回 ~35 MiB），单 Worker 稳守 **`<= 55 MiB USS`**。Worker 之间物理隔离（`admitRoute` 永远拒绝 Worker 连向另一个 Worker），且与 `IDLE_MS = 300_000`（`server.ts:316`）配合，空闲 5 分钟自动休眠释放全部内存。
- **期望/观测分离（`AgentKind` 住在 Server 上）**：
  会话元数据 `AgentKind`（`pi.sessions.agent`）保存在 Server 的 SQLite 缓存里，明确拆成 **Desired（期望：模型、工作目录、设置）** 与 **Observed（观测：忙碌态、对话摘要、`wakeAt`，受 `(incarnation, seq)` 栅栏保护）**。侧边栏渲染 80 个会话与搜索 `server/search.sqlite` 全程 **0 个 Worker 被唤醒**。
- **`pi-env hold` 持久化 PTY 守护进程**：
  终端根本不挂在 Node Server 或 Worker 进程树下，而是托管在目标机器的 Rust **`pi-env` 守护进程**里（自带 **4 MiB 输出环形缓冲**），通过独立字节流 WebSocket `/x/pi.terminals/attach/:session/:terminal` 挂载。Worker 崩溃、插件热重载、甚至 Pi Server 整体重启，终端里的 `vim` 和构建进程都纹丝不动。

---

## 崩塌 #2：本地 Cookie 跨端口泄漏 + 3G 下 196 KiB 流式卡死 + HTML Widget XSS

### 发生了什么？

你在同一台电脑的 `localhost:3000` 跑着一个第三方开源前端 demo，顺手打开了 `localhost:8799` 上的 `mini-roam`；随后你切到手机弱网查看一条 2,000-token 的长回复；最后你让 Agent 现场写一个带图表的 HTML 仪表盘 Widget。

三个灾难接踵而至：
1. **Cookie 跨端口裸奔**：浏览器 Cookie 只隔离主机名、**不隔离端口**！`localhost:3000` 上的页面只要发一个跨端口请求或利用同主机凭证，就能撞击 `localhost:8799` 的 Cookie 认证边界；
2. **2,000-token 弱网雪崩**：每吐一个 Token 就发一条带 JSON 头的文本消息（约 **~98 B/token**），整条 2,000-token 回复在网络上膨胀到 **~196 KiB**；加上没有按源 ACK 流控，一旦手机网络卡顿 10 秒，服务端把几千条过时增量全塞进内核缓冲，切回屏幕时页面卡死重放；
3. **Agent HTML 直接偷令牌**：把 Agent 生成的 HTML 渲染在主站同源（或带 `allow-same-origin` 的 iframe）里，哪怕一行恶意外部脚本就能读走主站的登录态，或者直接调后端接口拿走你的 Secrets。

### Pi Roam 如何用三条原语彻底解决？

- **零 Cookie WebSocket 子协议认证（`src/app.ts`、`plugins/sign-in/`）**：
  浏览器端**完全禁用 Cookie**。不透明登录令牌存入 `localStorage` 并按标签页钉死在 `sessionStorage`，连接 `/chord` 时通过 WebSocket 子协议 `["pi-roam", "pi.token.<token>"]` 传递（Server 仅回显 `"pi-roam"`）。登录与设备绑定采用 **2 类 10 分钟一次性、仅存哈希的短效链接**（Owner 链接与 Device 链接），彻底根除 `localhost` 跨端口 Cookie 泄漏面；Secrets 主密钥则外置在 `<dirname(dataDir)>/.<basename(dataDir)>.secrets-key-<sha256(vault)>/key`（或 macOS Keychain），Worker 与 Agent 永远碰不到明文密钥。
- **Wire v5 二进制流控（`K = 2`）与 23 B Token 帧（`packages/chord/src/link/binary.ts`、`remote/provider.ts`）**：
  配合 Chord Delta 的 **`"a"`（字符串追加）** 原语与排序成员索引，流式输出单个 Token 在 `binaryCodec` 下仅占 **23 B**（对比 `textCodec` 34 B、带 JSON 信封头的常规帧 ~98 B），整条 **2,000-token 回复从 ~196 KiB 骤降至 ~45–46 KiB**！同时每个 `(link, origin)` 强制实施 **`K = 2` 状态流控窗口**——慢消费者未 ACK 时，上游更新全部在 `PendingOps` 里折叠（超 10,000 条自动坍缩为单条 `[["r", newest]]`），且方法 `result` 返回前强制刷出等待中的 `state`，杜绝 UI 撕裂。为防压缩炸弹，**非受信任的 `child` 链接（`role === "child"`，浏览器/TUI）禁止入站压缩 `call` 参数**（`hold.params` 在全链接禁压缩），并强制施加 **`16 MiB` 线上 / `64 MiB` 解码**上限。
- **不透明源沙箱 iframe（`plugins/html-widgets/frame.ts:142-156`）**：
  HTML Widget 通过 `FRAME_CSP` 强制开启 `sandbox allow-scripts allow-modals`——**刻意省略 `allow-same-origin`**！这使得 iframe 处于彻底隔离的不透明源（`origin === "null"`），在浏览器引擎层与主站 `localStorage` 物理绝缘；父子通信走两段式 `postMessage` 桥接，仅开放 `pi.state`（1 MiB）、`pi.presence`（10 Hz）与 `pi.send`（64 KiB）。

---

## 崩塌 #3：热改一个插件，把运行中的 Server 拖垮、草稿全清

### 发生了什么？

你在对话里让 Agent 帮你顺手改一下 `~/.config/pi/plugins/my-view` 插件的界面。在 `mini-roam.ts` 里，动态 `import()` 完新代码后，惨剧立刻发生：
- 新插件里少传了一个契约字段，加载到一半抛错——旧状态已经被覆盖一半，新状态又没起来，整台 Server 卡在半死不活的中间态；
- 正在执行的工具调用直接被拦腰斩断；
- 浏览器被迫整页 `location.reload()`，你在输入框里辛辛苦苦写了半屏的草稿、打开的分屏布局和正在翻看的历史滚屏位置瞬间清空。

### Pi Roam 如何用四步热重载闭环彻底解决？

- **工厂原则（Factory Principle）**：Chord 规定所有插件 `setup` 与对象工厂必须**严格同步且声明式**（异步 I/O 全部交给 `self.open` / `self.job`）。这使得热重载可以在零副作用下提前“干跑”整棵依赖图。
- **四阶段 `host.reload` 与闭包回退（`packages/chord/src/host/host.ts:843-1185`、`staging.ts`、`old-work.ts`、`reload-cycle.ts`）**：
  1. **Load**：单独加载新 Facet，构建/求值报错直接隔离该插件保留旧版；
  2. **Synchronous Staging（同步演练）**：无副作用录制每个受影响对象的工厂声明。一旦插件 A 暂存失败，**闭包回退规则**把同时更新且依赖新版 A 的插件 B 也精确联动回退，无关插件 C 正常升级；
  3. **Atomic Commit**：原子切换契约表与注册表；
  4. **Per-Object Fates（旧工作排干）**：原先 `live` 的对象进入 `restarted`——旧 Attempt 沿着 **`old: true` 通道继续把在途 RPC 跑完**（最长 `5 秒`，若出现旧工作反过来等待自身所阻塞的新对象，`reload-cycle.ts` 会立刻以 `unavailable/reload_cycle` 破环），排干后再封口交接给新版本。
- **拷贝式契约边界与 `BaseRecords` 防呆**：内置插件契约（`@earendil-works/pi-roam/v1/<plugin>`）通过 `PLUGIN_API_FILES`（`install.ts:144-148`）作为受追踪副本打入引用方，修改它们无需重启 Server；但一旦 `BaseRecords` 检测到改动触及 `apps/roam/src/` 底座源码，`apply` 会置位 `restartNeeded` 并阻断 Web 脚本半路发布，要求先过 `startCheck` 预检再 `restart`。
- **浏览器无感重挂载（`RemountAtApplies` + `HeldStore` 30 秒驻留）**：前端脚本热应用时**绝不整页刷新**，而是干净重挂载 React 根组件树，同时完整保留 URL、`HeldStore` 里活着的 Chord 引用、各分屏滚屏位置，以及 `PageSlot` 里的未发草稿。

在下面的交互实验室里，你可以亲手注入暂存抛错、超时慢调用（> 5s）或底座源码编辑，观察四阶段热重载、闭包回退与旧工作排干的每一步：

<LiveLab id="R.1" />

---

## 崩塌 #4：糊涂代理人越权 + TOCTOU 竞态 + 3 小时人工审批挂死进程

### 发生了什么？

终于，你决定把一个项目工作区分享给同事一起协作，并让项目里的会话 Agent 帮你做重构。在 `mini-roam.ts` 里，三类深层安全与长程并发问题一次性爆发：
1. **糊涂代理人（Confused Deputy）**：会话里的 Agent 对自己会话有编辑权（`Editor`），它顺着继承树摸到上层 `Project` 或 `Global` 的共享文档与模型设置，直接把全组配置改乱了；如果粗暴禁止 Agent 访问所有上层资产，那人类 Session `Editor` 又用不了挂在 `Global` 里的本机执行环境（`Machine`）；
2. **TOCTOU 竞态与存在性泄露**：先查内存角色表再写 SQLite，两个并发请求（撤权与写入）在缝隙里交错，已被踢出的成员依然写穿了数据；同时接口区分“404 不存在”与“403 无权限”，让访客可以枚举你的私密工作区 ID；
3. **3 小时人工审批把进程钉死**：Agent 写了一段复杂脚本，先读 15 个文件分析结构，再调用一个需要人类审批的高危操作。你出门吃饭 3 小时后才在手机上点“批准”——期间 `mini-roam` 要么白白耗着沙箱内存干等，要么中途重启把之前读完分析的进度全丢光。

### Pi Roam 如何用四条原语彻底解决？

- **Things 继承树 + World 零 SQL `tx.check`（`apps/roam/src/things/`）**：
  `ThingsStore` 把每次写入的权限校验与策略锁检查（`checkLocks`）放进 Chord 的 **`tx.check((read) => ...)`**——在 SQLite 提交第一阶段同步读“已采纳缓存 + 当前事务组 Overlay”，彻底消灭检查与写入之间的 TOCTOU 缝隙；外层 `World` 通过 `subscribeCommit` 维护内存派生视图，实现 **0 SQL 准入**与**零存在性预言机**（不存在、被隐藏与无权限一律返回相同的 `denied`）。
- **Rule (c) 封顶（`thing-rung.ts:41-50`）vs `here: true`（`rules.ts:147-156`）与自动 `Private` 提权（`elevations.ts:53-57`）**：
  - **Rule (c)**：站在后代工作区访问祖先 Thing 时，无论你是人类还是会话 Agent，通过后代途径获得的角色会被**自动封顶为 `Participant`**（`Editor` 降为 `Participant`），从根上杜绝会话 Agent 或子项目协作者篡改上层资产；
  - **`here: true`**：`Machine.use` 声明 `{ for: "people", atLeast: editor, here: true }`，让人类 Session/Project `Editor` 依然能按当前所在工作区的未封顶角色**使用** `Global` 机器（而 `Machine.work` 是 `{ for: "agents", atLeast: viewer }`，Agent 原本就能在继承机器上工作）；
  - **临时提权联动**：当 Agent 通过 **`pi__things__workspace__ask_elevation`** 获批在其会话之外/之上提权时，`elevations.ts:53-57` 自动把该会话标记为 **`Private`**，切断其他协作者搭便车利用提权 Agent 的路径。
- **Code Mode 64 MiB QuickJS 持久化审批休眠（`plugins/harness/codemode.ts`、`src/worker.ts:193-204`）**：
  脚本中遇到需要人工审批的 `beforeTool` 门禁时，待决子调用进入 Durable `sleeping` 态——**64 MiB QuickJS Worker 线程直接退出，整个 Session Worker 随后也能空闲休眠释放全部内存**。3 小时后你在手机上点批准，触发 `RequestSettled` 唤醒 Worker，Durable 确定性重放脚本：前面 15 次 `tools.read` 直接从持久化日志瞬时回放，无缝从被批准的那一行继续执行！
- **Radius `pi-server.host.v6` 跨网分享（`plugins/radius/`）**：
  手机远程点批准无需暴露公网端口或把密钥传上云端——**Pi 裁决，Radius 仅作镜像**（`PUT /v1/servers/:id/access`），并且所有经中继进入的连接强制执行**通道身份绑定**（`owner` / `user` / `admission` / `joining`），偷走 `pi.token` 也无法在其他通道复用。

在下面的 World 权限探索器里，亲自切换 Global / Project / Session 角色、开启 Private 围栏或 Device Policy 锁，验证 Rule (c) 封顶与 `here: true` 的精确差异：

<LiveLab id="R.2" />

---

## 崩塌 → 原语 → 章节与实验室总地图

| 真实工程崩塌 | Pi Roam 核心原语 | 深入章节与交互实验室 |
| --- | --- | --- |
| **#1 · 50 会话 + 4000×3000 PNG OOM + 重启杀 PTY** | `<= 55 MiB USS` Session Worker（`WORKER_V8_FLAGS`、`--liftoff-only` 针对 undici WASM、`IDLE_MS = 300_000`）· Server 侧 `AgentKind` 期望/观测分离 · `pi-env hold` Rust 守护 PTY（4 MiB 环形缓冲） | [2.1 进程拓扑与 55 MiB Worker](/zh-CN/pi-roam/ch02/process-topology) · [4.1 期望/观测与路由门控](/zh-CN/pi-roam/ch04/sessions-workers) · [6.2 持久化终端（LAB R.3）](/zh-CN/pi-roam/ch06/widgets-terminals) |
| **#2 · `localhost` Cookie 泄漏 + 3G 196 KiB 卡死 + Widget XSS** | 零 Cookie WS 子协议 `pi.token.<token>` · Wire v5 `K = 2` 流控 + Delta `"a"` 23 B Token（2,000-token 196 KiB → 45–46 KiB）+ `child` 链接禁入站压缩 · 不透明源 `iframe`（省略 `allow-same-origin`） | [1.2 Delta 7 原语与存储](/zh-CN/pi-roam/ch01/chord-store-delta) · [1.3 Wire v5 流控](/zh-CN/pi-roam/ch01/chord-wire-reload) · [2.2 零 Cookie 与 Secrets](/zh-CN/pi-roam/ch02/auth-secrets-config) · [6.2 沙箱 Widgets（LAB R.3）](/zh-CN/pi-roam/ch06/widgets-terminals) |
| **#3 · 在线改插件崩 Server、丢未发草稿** | 同步声明式工厂原则 · 四阶段 `host.reload` + 闭包回退 + `old: true` 5 秒排干（`reload-cycle.ts` 破环）· 拷贝式 `/v1/<plugin>` 契约 · `BaseRecords` `restartNeeded` · `RemountAtApplies` + `HeldStore` 30s | [1.1 工厂原则与生命周期](/zh-CN/pi-roam/ch01/chord-kernel) · [1.3 四阶段热重载（LAB R.1）](/zh-CN/pi-roam/ch01/chord-wire-reload) · [5.1 三端 Facet 与拷贝边界](/zh-CN/pi-roam/ch05/plugin-architecture) · [5.2 Apply/Restart 闭环](/zh-CN/pi-roam/ch05/sources-apply-loop) |
| **#4 · 糊涂代理人越权 + TOCTOU + 3 小时审批挂死** | Things 继承树 + World 零 SQL `tx.check` + 零存在性预言机 · `Rule (c)` 封顶 vs `here: true` · Agent 提权自动 `Private` · Code Mode 64 MiB QuickJS 退线程重放 · Radius `host.v6` 通道绑定 | [2.3 Radius 跨网共享](/zh-CN/pi-roam/ch02/radius-sharing) · [3.1 Things 继承与覆盖](/zh-CN/pi-roam/ch03/things-model) · [3.2 World 引擎（LAB R.2）](/zh-CN/pi-roam/ch03/roles-world-engine) · [4.2 Harness 与 Code Mode（LAB R.4）](/zh-CN/pi-roam/ch04/harness-codemode) |

接下来，进入 [第 1.1 节：契约、宿主、工厂原则与对象生命周期](/zh-CN/pi-roam/ch01/chord-kernel)，从底层 Chord 运行时开始逐层拆解。

> 来源：`packages/chord/src/host/host.ts`、`packages/chord/src/link/binary.ts`、`packages/chord/src/remote/provider.ts`、`apps/roam/src/install.ts`、`apps/roam/src/server.ts`、`apps/roam/src/things/thing-rung.ts`、`apps/roam/src/things/rules.ts`、`apps/roam/src/things/elevations.ts`、`apps/roam/plugins/html-widgets/frame.ts`
