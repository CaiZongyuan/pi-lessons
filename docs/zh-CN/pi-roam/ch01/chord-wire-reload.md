---
title: "Wire v5 流控中继与四阶段热重载"
---

<div class="section-kicker">PI ROAM / 1.3 · WIRE v5 & HOT RELOAD</div>

# Wire v5 流控中继与四阶段热重载

---

在 Pi Roam 里，浏览器标签页连着 Server，Server 再把会话对象中继给后台的 Worker 进程；而当你或智能体编辑完一个插件并点击 `Apply`，新代码必须按 **Server → Workers → Clients** 的顺序在线滚动生效，同时不能打断正在进行的对话或损坏正在排干的 RPC 调用。这一切由 Chord 的 **Wire v5 协议** 与 **四阶段 `host.reload`** 共同兜底。

## Wire v5 二进制编码与零解析中继

Chord 支持三类底层传输：`memoryLinkPair`（测试与同进程）、`ipcLink`（Node `fork` 的 `serialization: "advanced"` 通道）与 `webSocketLink`（浏览器二进制帧），并由 `TellingLink` 区分本地主动关闭与对端断开。

协议版本为 `PROTOCOL_VERSION = 5`（见 `packages/chord/src/link/binary.ts`、`message.ts`）：

- **索引化成员名与紧凑 Token 帧**：按排序后的契约版本索引对状态、方法、事件名编码，配合 Delta `"a"`（字符串追加）原语，流式输出**单个 LLM Token** 时二进制帧（`binaryCodec`）仅 **23 B**（对比 `textCodec` 34 B、常规带 JSON 信封头的文本帧约 ~98 B）；放大到一条完整的 **2,000-token 回复**，总传输量从 **~196 KiB** 降至 **~45–46 KiB**。
- **原生二进制段（`{"$bytes": i}`）**：原始 `Uint8Array`（例如截图与附件）直接作为帧尾独立分段传输，绝不走 Base64 膨胀。
- **按需压缩与防炸弹约束（`part.ts:61`、`provider.ts:657,740-741`）**：源端对超过 **16 KiB** 的 JSON 分段执行同步 raw deflate 压缩（封装为 `DeflatedPart`）；安全防线设在**非受信任的 `child` 链接（`role === "child"`，即浏览器标签页与 TUI 客户端）**——服务端会直接以协议错误拒绝来自 `child` 链接的入站压缩 `call` 参数（同时在**所有**链接上拒绝压缩的 `hold.params`），而受信任的本地 IPC 链接不受此限。此外，非受信任链接强制实施 **`16 MiB` 线上传输上限 / `64 MiB` 解码上限**（`UNTRUSTED = { part: 16 * MiB, decoded: 64 * MiB }`），防止恶意客户端用压缩炸弹拖垮 Server。
- **零解析中继（`src/remote/relay.ts`）**：当浏览器标签页经 Server 持有某个 Session Worker 上的对象时，Server 为下游标签页分配单调递增的整型 `origin`，**只改写最外层信封而完全不解析内部 `Part` 载荷**直接转发给 Worker。在路由拒绝后重新转发 hold 前，中继会插入 ping/pong 栅栏，并将后续上游 hold 标记为 `rebind: true`。
- **防休眠误杀心跳（`src/link/channel.ts`）**：默认 15 秒 ping / 30 秒断链，但会自动扣除本地进程休眠或 GC 停顿造成的墙钟跳变（*"a pause of the process is no silence"*）。

## 按源 ACK 驱动的流控窗口（`K = 2`）与穿窗不变量

高吞吐流式输出最怕在内核 Socket 缓冲或反向代理里堆满过时帧。Chord 对每对 `(link, origin)` 实施三套独立窗口（`src/remote/provider.ts`、`consumer.ts`）：

| 流量类型 | 窗口大小 | 满窗行为 | 关键保证 |
| --- | --- | --- | --- |
| 状态 / Rebind（`state`） | **`K = 2`** | 超出更新在源端 `PendingOps` 中折叠，等对端 ACK 后发下一批 | 杜绝滞后状态堆积，始终发送最新合并增量 |
| 方法调用（`call`） | 非受信任链接 **`N = 10,000`**；受信任 IPC 无上限 | 满窗背压排队 | 防止恶意客户端洪泛 Server |
| 即发事件（`event`） | **`32`** | 编码前直接丢弃并计入 `chord.events.dropped` | 事件永不阻塞关键状态通道 |

> **易踩的坑：如果 `call` 的返回包跳过拥堵的 `state` 窗口，UI 会闪烁旧状态吗？**
> 不会。Chord 规定：一次 hold 的**首个 `bound`** 与一次方法的 **`result` / `error`** 虽然可以绕过 `K = 2` 窗口走快车道，但在发出 `result` / `error` 的**前一瞬间，必须先强制刷出该 `origin` 等待中的 `state` 消息**。因此客户端绝不会观测到“提交已撕裂”或乐观 UI 先回滚再闪回的伪影。

## 四阶段 `host.reload`、闭包回退与旧工作排干

当 `ObservedPlugins`（基于 `esbuild`，空闲时自动停机并配合 `CodeCache` 缓存 V8 字节码）构建出新插件版本后，宿主执行严格的四阶段热重载（核心编排位于 **`packages/chord/src/host/host.ts:843-1185`**，配合 `staging.ts` 与 `old-work.ts`；而 `reload-cycle.ts` 专门用于检测旧工作反过来等待自身所阻塞之新对象的死锁环，一旦闭合立即以 `unavailable/reload_cycle` 断开）：

1. **阶段 1 · Load（加载求值）**：加载新 Facet（Worker 侧通过 `createPluginRuntime` 直接执行已构建产物，无需拉起 `esbuild`）。任何构建或求值报错都只隔离该插件，继续保留其旧版本。
2. **阶段 2 · Synchronous Staging（同步暂存演练）**：对新版本运行 `setup`，并用一个无副作用的录制型 `self` 同步演练每个受影响对象的工厂。**闭包回退规则（Closure Rule）**：只要插件 A 暂存失败保留旧版，任何同时更新且其录制依赖会与旧版 A 冲突的消费方插件 B 也会被联动回退到旧版；而与 A 无关的插件 C 照常升级。
3. **阶段 3 · Atomic Commit（原子提交）**：在一个原子批次内切换宿主服务契约表、注册表与 Facet 贡献，并唤醒正在等待未绑定契约的请求。
4. **阶段 4 · Per-Object Fates（逐对象处置与排干）**：
   - 被移除的类型 → `ended`（持有者等待 `not_served`）。
   - 原本失败 / 停泊 / 激活中的对象 → `retried`。
   - 原先 `live` 的对象 → **`restarted`**：旧 Attempt 不会立刻被杀死，而是继续服务**旧工作（`old: true`：提交瞬间已在跑的调用以及经 `CallNode` 传播的下游受信任调用）**，直到旧工作排干且继任者的录制依赖就绪（最长等待 `reloadDrainTimeout = 5 秒`），随后旧 Attempt 封口关闭原生句柄，继任者在现有文档与表之上激活。

在浏览器端，客户端应用完新脚本后，React 钩子（`useWatch`、`useRegistry` 等，见 `src/react/hooks.ts`）会刻意多刷两次提交，确保 React 的双缓存（alternate fiber）释放指向已退役插件包的闭包引用，杜绝热重载内存泄漏。

<LiveLab id="R.1" />

> **这对你意味着什么：**
> - 改坏一个插件不会把整台 Pi 拖垮：构建失败停在阶段 1，工厂契约不兼容在阶段 2 按依赖闭包精确回退。
> - 正在流式生成或写文件的 RPC 在热重载期间会沿着 `old: true` 通道安全走完（上限 5 秒），新请求则自动停在新版本的入口处等待无缝接管。

> 来源：`packages/chord/src/link/binary.ts`、`packages/chord/src/link/part.ts`、`packages/chord/src/remote/provider.ts`、`packages/chord/src/remote/relay.ts`、`packages/chord/src/host/host.ts`、`packages/chord/src/host/staging.ts`、`packages/chord/src/host/old-work.ts`、`packages/chord/src/host/reload-cycle.ts`、`packages/chord/src/react/hooks.ts`
