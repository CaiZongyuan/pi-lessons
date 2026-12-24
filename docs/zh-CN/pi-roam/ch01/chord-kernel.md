---
title: "契约、宿主、工厂原则与对象生命周期"
---

<div class="section-kicker">PI ROAM / 1.1 · CHORD KERNEL</div>

# 契约、宿主、工厂原则与对象生命周期

---

Pi Roam 由至少三类长驻运行环境拼合而成：一台本地 `Server` 进程、多个按会话分叉的 `Worker` 进程，以及打开在桌面与手机上的若干 `Browser` 页面。如果让业务插件手写 HTTP 端点、WebSocket 重连、增量推送、权限校验与热更新清理，44 个插件很快就会缠成一团。**`@earendil-works/chord`** 是为解决这个问题而生的跨进程活对象运行时。

## 契约：`local()`、`remote()` 与可寻址宿主

Chord 的交互边界全部由运行时 JSON Schema（基于 `@earendil-works/pi-schema`）显式声明为 **Contract**（见 `packages/chord/src/contracts/contract.ts`、`declare.ts`）：

- **`hostKind(name, params?)`**：声明可寻址的宿主类型。在 Pi Roam 中，仅有两种远程宿主地址：`Server()` 与 `Session({ session })`。
- **`local(name, def)`**：同一宿主进程内可见的对象契约。若 `params` 为空，它就是**宿主生命周期对象**（`host.load` 时即主动激活，可拥有持久化文档与表，并向注册表贡献条目）；若带参数，则按引用计数生存。
- **`remote(name, def)`**：跨进程 / 跨网络暴露的对象契约，必须绑定 `hostAddress`，并按 `(type, params, principalKey)` 唯一定位与引用计数。

每个契约声明其 `version`、扁平标量 `params`、状态成员（普通状态、按需跟随 `listOf`/`whileFollowed`、命名 SQL 查询 `queries`、内存有序列表 `ordered`、只读缓存句柄 `cached`）、可调用方法 `methods`、即发即弃事件 `events`，以及可选的准入函数 `admission` 与能力集合 `ticks`。

| 机制 | 源码位置 | 解决的核心问题 |
| --- | --- | --- |
| 结构指纹 `fingerprint` | `contracts/fingerprint.ts` | 对规范化 Schema 结构做哈希，识别不兼容变更并钉死表版本 |
| 契约演化 `evolve` / `accepts` | `contracts/evolve.ts`、`accepts.ts` | 新版提供方通过共享派生适配器同时服务旧版消费方（每次提交对每个旧版只算一次 diff） |
| 能力闭包 `ticks` | `host/admission.ts` | 将细粒度权限预编译为位掩码（最多 60 个 tick），在调用和方法暴露前完成裁决 |
| 需求驱动跟随 `whileFollowed` | `host/member-demand.ts` | 仅当至少有一个持有者订阅某成员时才开启上游观察，避免空转 |

## 工厂原则：纯同步声明，异步交给运行时

Chord 对插件作者施加了一条极具约束力但也极其干净的规则——**工厂原则（Factory Principle）**（见 `packages/chord/docs/design.md` §6）：

> **经验法则**
> Facet 的 `setup` 与对象的工厂函数**必须严格同步且声明式**。工厂内只能调用 `self.document`、`self.table`、`self.cache`、`self.get`、`self.registry`、`self.derive`、`self.open`、`self.onLive`、`self.job`、`self.events` 与 `self.contribute` 来登记依赖与资源；所有异步 I/O、等待依赖与资源打开全部交由 Chord 调度器推进。

这条原则带来的收益是决定性的：**热重载演练（Staging）可以在零副作用的前提下同步重放任意受影响对象的工厂**，提前发现缺失契约、类型不匹配或循环依赖，而不会在半途污染数据库或打开重复句柄。

## 对象生命周期、停泊机制与环检测

从首次 `host.get` / `self.get` 获取引用开始，一个对象尝试（Attempt，见 `src/host/object.ts`、`attempt.ts`）沿着明确状态机推进：

```text
(get) ─▶ [admitting] ─▶ activating (parked on deps ─▶ open natives / follows / derives)
                               │
                               ▼
                             live ─▶ ending ─▶ ended
```

1. **前置准入（`admitting`）**：带 `admission` 的 `remote` 对象会在执行工厂**之前**先运行 `admit(params, principal, self)`。它返回可观察的 `allow({ ...data, granted: [...] })` 或 `deny(reason, message?)`；一旦权限收紧，Chord 自动重演准入而不必业务手写鉴权拦截。
2. **依赖停泊（`src/host/dependencies.ts` + `attempt.ts`）与调用停泊（`src/host/parked.ts`）**：当 Attempt 的依赖处于 `loading`、`failed { waiting }` 或 `failed { denied }` 时，`dependencies.ts` 与 `attempt.ts` 将该 Attempt 置入依赖停泊态，期间 `readyTimeout` 与表迁移期间均**自动暂停计时**，避免慢启动上游把整条依赖链级联超时打挂；若某依赖超过 5 秒仍未绑定，时钟（`unbound-clock.ts`）会上报 `unbound_long` 诊断信号。与之相对，`src/host/parked.ts` 中的 `ParkedCalls` 则负责把打在 `loading` 引用上的入站方法调用按 FIFO 顺序排队停泊，每个调用各自保留从发起瞬间起算、永不续期的 `readyTimeout` 截止时间。
3. **跨链接环检测**：每次激活携带 UUIDv7 激活链，跨受信任链接最多追踪 32 跳；一旦成环立即以 `invalid/cycle` 失败。
4. **快照保底引用（`src/host/reference.ts`）**：调用方永远只持有引用句柄而非裸对象实例。即便底层对象变为 `denied`、`failed` 或 `ended`，引用仍保留最后一次状态快照供同步读取，保证 React 等 UI 渲染绝不会在一帧中途因状态骤空而崩溃。

## 封口栅栏与已提交调用保全

当对象因权限回收或热重载被重新准入时，最棘手的竞态是：**一个已经写入存储的写操作，在返回响应前恰好触发了自身权限降级（例如管理员主动移除自己的管理员身份）**。

Chord 在 `src/host/call-chain.ts` 中为每个 Attempt 设立了**封口令牌（Seal Fence）**：

- 权限撤销或重准入时，所有尚未越过封口栅栏的未提交调用立即以 `unavailable` 或 `forbidden/revoked` 拒绝。
- **凡是已通过 `CallNode.commit` 越过封口栅栏的调用一律保全（Spared）**，依然把合法结果送回调用方。这彻底避免了“写操作明明已在服务端落盘，客户端却收到错误而重试导致重复副作用”的经典分布式陷阱。

> **这对你意味着什么：**
> - 写 Chord 插件时不要在工厂里 `await` 任何东西，把异步初始化放进 `self.open` 或 `self.job`，才能享受无副作用热重载与停泊重试。
> - 权限裁剪和写操作可以安全地由同一次方法调用触发——只要提交已经落盘，封口栅栏会保全这次调用的返回结果。

> 来源：`packages/chord/docs/design.md` §6/§22/§27、`packages/chord/src/contracts/`、`packages/chord/src/host/object.ts`、`packages/chord/src/host/attempt.ts`、`packages/chord/src/host/dependencies.ts`、`packages/chord/src/host/parked.ts`、`packages/chord/src/host/admission.ts`、`packages/chord/src/host/call-chain.ts`
