---
title: "CLI、Supervisor、Server 与 55 MiB 会话 Worker"
---

<div class="section-kicker">PI ROAM / 2.1 · PROCESS TOPOLOGY</div>

# CLI、Supervisor、Server 与 55 MiB 会话 Worker

---

Pi Roam 把一台个人智能体服务器拆成三层协作进程：**Supervisor 守护进程**、**常驻 Server 进程**，以及**按活跃会话一对一分叉的 Worker 进程**（再加上每台机器上的 Rust **`pi-env` 守护进程**）。这样做的目的很直接：单个会话里的插件报错、工具泄漏或 OOM 只能拖垮它自己的 Worker，绝不会连累主 Server 或其他正在运行的会话。

## 四层进程拓扑总览

```text
[Browser / Desktop App / Radius Shell]
   ├── WebSocket /chord (子协议: ["pi-roam", "pi.token.<token>"])  ──▶ Chord Link
   ├── WebSocket /x/pi.terminals/attach/:session/:terminal         ──▶ 独立 PTY 通道
   ├── Sandboxed <iframe> /x/pi.html-widgets/frame (不透明源)       ──▶ postMessage 桥
   └── HTTP /_pi-roam/* (兼容 /_p4/*), /x/<plugin>/*
          │
          ▼
[Supervisor (supervisor.ts)] ──监控──▶ [pi-roam Server (server.ts)]
   │  锁: <data>/supervisor.sock          │  锁: <data>/server.sock (Win: Named Pipe + HMAC)
   │  日志: <state>/logs/server.log       │  存储: <data>/server/store.sqlite + search.sqlite
   │  失败状态: <state>/start.json        │  能力: Chord HTTP / webSurface / ObservedPlugins / World
          │                                      │
          │                                      ▼  IPC Link + Session({ session }) 路由门控
          │                             [Session Worker (worker.ts)]  (每活跃会话 1 进程)
          │                                ├── 私有目录: <data>/workers/<session>/store.sqlite
          │                                ├── 内存预算: <= 55 MiB USS (WORKER_V8_FLAGS)
          │                                ├── 内嵌: Durable Harness + SessionObjects
          │                                └── 子线程: codemode-worker.ts (QuickJS WASI 64 MiB)
          │                                      │
          ▼                                      ▼
[pi-env Daemon (Rust)]  (本机 / SSH / Radius：托管持久化 PTY 与远程文件/命令)
```

## Supervisor 退避状态机与重启前安全门禁

`apps/roam/src/supervisor.ts` 通过记录子进程是否曾发出 IPC `{ kind: "listening", port }` 来区分“从未启动成功”与“运行期崩溃”：

| 子进程退出场景 | Supervisor 决策 | 关键常量 / 产物 |
| --- | --- | --- |
| 退出码 `0` | 视为正常停服，Supervisor 随同退出 | — |
| 已提供服务后以 `RESTART_EXIT`（`75`）退出 | **立即重启**，不计退避 | CLI `pi-roam restart` / 插件页重启 |
| 已提供服务后异常崩溃 | 指数退避重启：`1s → 2s → 4s → … → 30s`；稳定运行满 `60s`（`SETTLED_MS`）后重置退避 | `FIRST_DELAY_MS = 1000`、`LONGEST_DELAY_MS = 30_000` |
| 从未成功提供服务即退出 | 立即退出并写入结构化故障原因 `start.json`（`config \| policy \| sources \| plugins \| port \| other`） | 防止坏配置死循环刷屏 |
| 曾经服务过，但在重启后启动失败 | 最多重试 `TRIES = 5` 次（1/2/4/8/16s），并把 `FAILED_STARTS` 传给下一个成功实例 | 故障可观测 |

在任何受控重启之前，`apps/roam/src/start-check.ts` 还会运行一道**重启前安全门禁**：

1. 校验 Device Policy 配置合法；
2. 核对 `package-lock.json` 与 `node_modules/.package-lock.json` 是否一致；
3. 检查不存在比 `src/` 更旧的工作区 `dist/` 构建产物；
4. 试运行 `bin.ts --version`、`worker.ts`、`supervisor.ts` 确认均以退出码 `0` 结束；
5. 确认检查期间没有文件被中途改动。

只要任一项失败，Server **拒绝重启并继续保持当前实例在线**，同时把精确修复命令（如 `npm ci --ignore-scripts` 或 `npm run build`）直接返回给调用者（CLI、Web 插件页或 Agent 工具 `pi__control__plugins__restart`）。

## 把会话 Worker 压进 55 MiB USS 的工程细节

“每会话一进程”最大的成本隐忧是内存膨胀。Pi Roam 在 `apps/roam/src/install.ts:85-92`、`apps/roam/src/server.ts:316`、`apps/roam/src/worker.ts` 与 `plugins/runner/worker-process.ts` 中动用了多组底层约束，把单 Worker 常驻内存控制在 **`<= 55 MiB USS`**：

- **定制 V8 参数（`WORKER_V8_FLAGS`，定义于 `apps/roam/src/install.ts:85-92`）**：启用 `--liftoff-only`（专门禁止 V8 对 **WebAssembly——即 `undici` 的 HTTP 解析器**——执行第二层优化编译，而非禁用 JavaScript 优化）、`--optimize-for-size`、`--max-semi-space-size=4`、`--gc-memory-reducer-start-delay-ms=8000`、`--managed-zone-memory` 与 `--expose-gc`（供 `pi-images` 在处理完 4000×3000 PNG 等图像突发后立即触发回收，将稳定常驻内存从 43–44 MiB 压回 ~35 MiB）。
- **独立字节码缓存（`NODE_COMPILE_CACHE` + `CodeCache`）**：Worker 启动时挂载专用的 `<cache>/workers` 编译缓存并复用 Chord `<cache>/v8` 字节码，随后**立刻从子进程环境变量中删除 `NODE_COMPILE_CACHE`**，避免 Agent 执行用户 Shell 命令时把无关工具脚本写进 Worker 缓存。
- **独立进程组与三重超时**：Worker 运行在独立进程组，并受三个时间边界守护：`SERVER_SILENCE_MS = 300_000`（与 Server 失联 5 分钟自停）、`IDLE_MS = 300_000`（定义于 `apps/roam/src/server.ts:316`，无活跃任务且无持有者空闲 5 分钟休眠）、`FORCED_EXIT_MS = 3000`（优雅退出超时强杀）。
- **零 `esbuild` 依赖**：插件构建全部由 Server 侧 `ObservedPlugins` 完成，Worker 仅调用 `createPluginRuntime` 直接执行已打包脚本。

## 本机命令通道：Unix Socket 与 Windows Named Pipe HMAC

CLI 命令（`pi-roam status / stop / restart / apply / login`）不走 HTTP，而是通过本机私有命令通道直连 Server / Supervisor（`src/local-socket.ts`、`src/local-pipe.ts`）：

- **POSIX（macOS / Linux）**：依赖 `0700` 权限的数据目录，在 `processLock` 下以临时 Socket + `rename` 原子接管 `server.sock`；若路径超过系统上限（macOS 103 字节 / Linux 108 字节，`MAX_SOCKET_PATH_BYTES`），自动通过 `DARWIN_USER_TEMP_DIR` 或 `$XDG_RUNTIME_DIR` 下的短符号链接绑定。信任边界即操作系统用户。
- **Windows**：使用命名管道 `\\.\pipe\pi-roam-<hash>`，并在数据目录写入随机 `server.key`。CLI 发送请求前先发随机 Nonce，**必须先验过 Server 的 HMAC 证明**才会发送真实命令（验证失败报 `unproven`），从协议层杜绝同机恶意进程抢注管道实施欺骗。

> **这对你意味着什么：**
> - 几十个历史会话躺在侧边栏里不会消耗任何 Worker 内存——只有真正打开对话或运行任务时才会按需拉起 Worker，空闲 5 分钟后自动休眠释放内存。
> - 在修改 Pi Roam 源码后执行 `pi-roam restart` 是安全的：`start-check.ts` 会在真正关停旧进程前先帮你确认新代码可加载。

> 来源：`apps/roam/src/bin.ts`、`apps/roam/src/install.ts`、`apps/roam/src/supervisor.ts`、`apps/roam/src/server.ts`、`apps/roam/src/worker.ts`、`apps/roam/src/start-check.ts`、`apps/roam/src/local-socket.ts`、`apps/roam/src/local-pipe.ts`
