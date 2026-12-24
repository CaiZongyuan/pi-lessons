---
title: "@earendil-works/pi-env：远程执行守护进程与中继架构"
---

<div class="section-kicker">PI DURABLE / 11.3 · @EARENDIL-WORKS/PI-ENV</div>

# `@earendil-works/pi-env`：远程执行守护进程与中继架构

---

在 `Pi Durable 1.0.3` 第 9.5 节中，`ExecutionEnv` 还是一个只在本机 Node 进程上跑的薄接口。从 `v1.0.4` 诞生到 **`v1.11.0`**，**`@earendil-works/pi-env`** 已成长为一个包含 **18,480 行 Rust 守护进程代码**（`packages/env/daemon/src/`，53 个文件）与 **3,591 行 TypeScript 客户端代码**（`packages/env/src/`）的完整跨平台远程执行层——它同时支撑着 SSH 远端开发机、Windows 隔离进程组清理、可存活于重启之外的持久化 PTY 终端，以及无需公网 IP 的 Radius 后量子 TLS 反向中继。

## `ExecutionEnv` 契约演进与三种环境实现

首先，Durable 的基础 `FileSystem` 契约（`packages/durable/src/env/index.ts`）在 `v1.11.0` 中完成了四项关键增强：

- **必选 `flushDir(path, context)`（`v1.8.0`）**：强制对父目录执行 `fsync`，保障 `JsonlStorage` 与文件原子重命名在突然断电后不丢目录项；
- **可选 `listFiles()`（`v1.2.0`）与 `openFileSearch()`（`v1.9.1`）**：把尊重 `.gitignore` 的文件遍历（Rust `ignore` crate）与内存模糊检索（`nucleo-matcher`）下推至守护进程；
- **监听器规范化（`v1.5.0`）**：`WatchChange` 重命名为带标签的 `FileChange`，`FileWatcher.close()` 更名为 `stop()`。

在此之上，`@earendil-works/pi-env` 提供三种开箱即用的环境实现：

| 实现类 | 底层架构 | 典型用途 |
| --- | --- | --- |
| **`RemoteExecutionEnv`** | 通过 SSH（`connectSsh` / `sshConnection`，支持 SHA-256 校验自动部署二进制、严格 `knownHostsFile`、`identityAgent`、`controlPath`）或任意 `Transport`（如 Radius 中继）连接远端 Rust `pi-env serve` | 远端 Linux/macOS/Windows 开发机、云服务器与容器 |
| **`LocalExecutionEnv`** | 复用 `NodeExecutionEnv` + 本地 `pi-env` 守护进程提供 `listFiles` 与 `openFileSearch` | 兼顾本机低延迟与 Rust 级高速文件检索 |
| **`DaemonCommandsExecutionEnv`**（`v1.11.0`） | 本机文件走 Node，但所有子进程命令路由至本机 `pi-env` 守护进程执行 | **Windows 强推荐**：借助守护进程的 Windows Job Objects 彻底根除孤儿孙进程泄漏 |

## 二进制分帧协议 v1（`packages/env/docs/protocol.md`）

客户端与 `pi-env serve --token <hex>` 之间走一条高度精简的多路复用全双工二进制通道：

1. **防登录横幅同步行**：守护进程先输出 `PI-ENV <token>\n`，客户端丢弃此前远端 Shell 配置文件（`.bashrc`/MOTD）打印的任意噪声。
2. **13 字节大端二进制帧头（单帧上限 16 MiB）**：
   ```text
   | u32 length | u8 type (1=req, 2=res, 3=err, 4=evt, 5=cancel, 6=ping) | u32 id | u32 jsonLen | UTF-8 JSON | raw payload |
   ```
3. **优先级调度与活性看门狗**：控制响应、错误、Ping 与 `watch` 事件**抢占**大块命令输出；超过 64 KiB 的载荷排在输出后；单通道 4 MiB 输出背压；**5 秒 Ping / 30 秒静默自杀开关**确保断网后远端不残留僵尸进程。
4. **能力协商（`hello.features`）**：握手动态通告支持的特性集合（及 `hello.exe`、`hello.dataHome`），按模式严格区分：
   - **`pi-env serve`** 通告：`listFiles`、`process`、`fsyncdir`、`search`、`pty`、`keptPty`（绝不通告 `forwards` 或 `http`）；
   - **`pi-env agent`** 会话在 `serve` 集合之上额外追加 `forwards`；
   - **`http`** 仅由独立模式 **`pi-env http --token <hex>`** 单独通告（`features: ["http"]`），客户端通过 `process` 操作按需拉起该模式。

## 五大核心守护能力

| 能力域 | 核心协议操作 | 关键工程特性 |
| --- | --- | --- |
| **文件系统与搜索** | `lstat` / `realpath` / `writeChunk` / `fsyncdir` / `scanLines` / `listFiles` / `searchOpen` / `searchQuery` / `watch` | `notify` 监听 + 轮询回退；`nucleo-matcher` 内存树毫秒级模糊搜索 |
| **命令与进程隔离** | `exec`（Shell 或 argv，`window` 尾部截断） | Linux 用 `pidfd` 杀整组会话；Windows Git Bash 走 `PI_BASH_COMMAND` 环境变量传输避开 8 KB 上限并用 **Job Objects** 清理整棵进程树 |
| **交互与持久化 PTY** | `pty` / `ptyWrite` / `ptyResize` / `ptyForeground` + `keep` 模式的 `ptyAttach` / `ptyList` / `ptyClose` | Windows 内嵌微软 ConPTY（`OpenConsole.exe` + `conpty.dll`）；启用 `keep` 时分叉独立 **`pi-env hold`** 进程持有 **4 MiB 输出环形缓冲**，断网或重启后无缝重新附着 |
| **纯管道子进程与本机 HTTP 载波** | `process`（`openProcess()`）与 `pi-env http --token <hex>`（`openHttp()` / `connectionFetch()`） | `openProcess()` 对接 `pi-mcp` 的 `PipeTransport` 在远端跑 stdio MCP；`connectionFetch()` 提供 1 MiB `httpCredit` 流控、64 并发 keep-alive 池与系统证书库的标准 `fetch`，让本地 Agent 透明访问远端内网 HTTP 服务与 OAuth |
| **Radius 反向中继（`pi-env agent`）** | `pi-env install \| enroll \| agent \| status \| uninstall \| paths` | **无需 SSH、无需开放入站端口**：通过 `rustls` + `aws-lc-rs` 与混合后量子密钥交换 **`X25519MLKEM768`** 维持永久出站 WebSocket（`pi-server.host.v5`），承载环境通道及公/私 HTTP+WS 端口转发，并原生托管为 `systemd-user` / `launchd` / `schtasks` / `termux` 系统服务 |

## 平台原生数据目录（`packages/env/docs/paths.md`）

`v1.10.0`–`v1.11.0` 通过 `piFoldersOn` / `envPathsOn` / `remoteToolsDir` / `remoteUploadsDir` 统一了三端目录规范：

- **macOS**：数据 `~/Library/Application Support/Pi/{env,tools,uploads}`，状态 `~/Library/Logs/Pi/env`；
- **Linux / Android**：数据硬编码为 `~/.local/share/pi/{env,tools,uploads}`，状态硬编码为 `~/.local/state/pi/env`——**`pi-env` 在 Linux 上显式不读取任何 `XDG_*` 环境变量**（因为其命令会在登录 Shell、非交互 `ssh host command`、cron 与服务管理器中以各异的环境变量运行，必须始终指向同一份登记状态与二进制目录）；
- **Windows**：数据 `%LOCALAPPDATA%\Pi\{env,tools,uploads}`，状态 `%LOCALAPPDATA%\Pi\logs\env`（`%LOCALAPPDATA%` 在同一用户的所有进程中保持一致，因此生效）。

> **这对你意味着什么：**
> - 一套 Durable 智能体无需改动工具业务代码，就能无缝切换本机、SSH 远端机、Windows Job Object 隔离机或无公网 IP 的 Radius 中继机。
> - 借助 `pi-env hold` 与 `pi-env http`，远程终端不会因为笔记本合盖而死掉，远端内网 API 也不需要手工配置 SSH 端口转发即可被 MCP 或工具安全访问。

> 来源：`packages/env/docs/protocol.md`、`packages/env/docs/http.md`、`packages/env/docs/agent.md`、`packages/env/docs/paths.md`、`packages/env/src/index.ts`、`packages/env/daemon/src/`
