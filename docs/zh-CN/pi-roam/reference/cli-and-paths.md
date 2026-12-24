---
title: "CLI 命令、标志与跨平台路径规范"
---

<div class="section-kicker">PI ROAM / R.1 · CLI & PATHS</div>

# CLI 命令、标志与跨平台路径规范

---

本节汇总 `@earendil-works/pi-roam@1.11.0`（`apps/roam/src/bin.ts`、`src/files.ts`）的完整命令行界面与跨平台目录布局。运行环境要求 **Node.js `>= 26.15.1`**。

## 完整 CLI 命令表

| 命令 | 分类 | 作用说明 |
| --- | --- | --- |
| `pi-roam [start]` | 生命周期 | 通过 Supervisor 启动 Pi Roam 服务（默认实例名 `default`；仅 `default` 实例默认监听端口 `8799`，命名实例默认分配空闲端口 `0` 并记忆在 `<data>/port.json`） |
| `pi-roam server` | 生命周期 | 前台直接运行 Server 进程（不经 Supervisor 守护，常用于调试或外部服务托管） |
| `pi-roam status` | 生命周期 | 经本机命令通道（Unix Socket / Win Named Pipe HMAC）查询运行状态与监听端口 |
| `pi-roam stop [--wait <s>]` | 生命周期 | 优雅停止 Server 与活跃 Worker，可指定等待超时秒数 |
| `pi-roam restart` | 生命周期 | 先执行 `startCheck` 预检，通过后以退出码 `75`（`RESTART_EXIT`）触发 Supervisor 立即重启 |
| `pi-roam apply` | 生命周期 | 经 `PluginChanges` 排他队列将未生效的插件/配置改动热重载到 Server、Workers 与页面 |
| `pi-roam list [--json]` | 生命周期 | 列出当前机器上已配置/运行中的 Pi 实例 |
| `pi-roam paths [--json]` | 生命周期 | 输出当前实例解析后的 Config / Data / State / Cache 四个目录绝对路径 |
| `pi-roam login [--radius \| --link]` | 认证与运维 | 登录当前 Pi（未运行时自动拉起）；`--radius` 完成 Radius 接入，`--link` 铸造一条新的 **10 分钟一次性本机 Owner 登录链接**（非设备绑定链接） |
| `pi-roam logout` | 认证与运维 | 将运行中的 Pi 从 **Radius 登出**（停止 Radius 模型、工具、机器与远程访问），而**已登录该本机 Pi 的浏览器会话保持登录态不受影响** |
| `pi-roam config [check] [--json]` | 认证与运维 | 查看合并后的双层配置，或校验 Device Policy + Pi Config 合法性 |
| `pi-roam restore [--from <dir> \| --radius] [--device <id>]` | 认证与运维 | 从本地目录或 Radius 备份恢复 Server 与会话数据（需配合恢复密钥解开 Secrets） |
| `pi-roam migrate [--dry-run]` | 认证与运维 | 执行版本升级数据迁移（支持 `--dry-run` 预演） |
| `pi-roam plugin new <folder> --name ... --description ... [--title ...] [--release ...]` | 插件开发 | 生成标准三端插件脚手架（`plugin.json`、`package.json` 与 Facet 入口） |
| `pi-roam plugin check [<folder>] [--json]` | 插件开发 | 静态校验插件清单、导入边界与 esbuild 构建产物 |
| `pi-roam plugin off\|on <names...> [--only]` | 插件管理 | 禁用或启用指定插件（受 `BASE_REQUIRED` 与策略锁约束） |
| `pi-roam plugin list [--json]` | 插件管理 | 列出全部已发现插件、来源层级、启用态与加载诊断 |
| `pi-roam plugin install <source> [--yes]` | 插件来源 | 从 npm / Git / 本地目录暂存校验并安装外部插件源 |
| `pi-roam plugin remove\|update\|retry [<source>]` | 插件来源 | 移除、更新或重试失败的插件来源 |
| `pi-roam plugin check-updates\|sources [--json]` | 插件来源 | 检查上游插件更新或输出已登记来源清单 |

## 常用全局标志

| 标志 | 默认值 | 说明 |
| --- | --- | --- |
| `--pi <name>` | `default` | 指定管理的 Pi 实例名称（支持一台机器隔离运行多个命名实例） |
| `--dir <path>` | *(按平台分目录)* | 将 Config / Data / State / Cache 四类目录合并收拢至单一目录 |
| `--port <n>` | `8799`（仅 `default`） / `0`（命名实例） | 指定本次启动的监听端口（`0` 表示分配空闲端口）。优先级：`--port`（仅本次生效） > `pi.json` > `<data>/port.json` 记忆端口 > `default` 默认 `8799` / 命名 Pi 默认 `0` |
| `--host <addr>` | `127.0.0.1` | 监听地址；设为 `0.0.0.0` 时配合反向代理与严格 Host 校验 |
| `--public-host <name>` | *(无)* | 声明反代场景下允许接入的公网主机名（按 HTTPS 基线处理） |
| `--json` | `false` | 输出机器可读的稳定 JSON 结果 |
| `--version` / `--help` | — | 输出版本号（`1.11.0`）或帮助文档 |

## 跨平台目录布局（`src/files.ts` & `packages/env/docs/paths.md`）

| 目录类别 | macOS | Linux（XDG） | Windows | 权限与 Agent 可见性 |
| --- | --- | --- | --- | --- |
| **Config**（配置与个人插件） | `~/.config/pi/server/<name>`<br>共享插件：`~/.config/pi/plugins/` | `$XDG_CONFIG_HOME/pi/server/<name>`<br>共享插件：`~/.config/pi/plugins/` | `%USERPROFILE%\.config\pi\server\<name>`<br>共享插件：`%USERPROFILE%\.config\pi\plugins\` | 用户所有；**不执行 `chmod`**（兼容 Nix / `home-manager` 只读挂载）；**对 Agent 可见**，支持自主编写插件 |
| **Data**（数据库、Socket、插件拷贝、Workers） | `~/Library/Application Support/Pi/pis/<name>` | `$XDG_DATA_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\pis\<name>` | `0700` 私有；列入 `MachineHost.hidden`，**对 Agent 工具不可见** |
| **State**（`logs/server.log`、`start.json`） | `~/Library/Logs/Pi/pis/<name>` | `$XDG_STATE_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\logs\pis\<name>` | `0700` 私有；列入 `MachineHost.hidden` |
| **Cache**（`workers/` 编译缓存、`v8/` 字节码缓存） | `~/Library/Caches/Pi/pis/<name>` | `$XDG_CACHE_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\cache\pis\<name>` | `0700` 私有；可安全清空重建 |

> **安全边界提示**：Secrets 主密钥刻意存放在 `<data>` 与备份集之外（单点隐藏目录 `<dirname(dataDir)>/.<basename(dataDir)>.secrets-key-<sha256(vault)>/key` 或 macOS Keychain），`server/search.sqlite` 则位于 `<data>/server/` 但被排除在备份之外。

> 来源：`apps/roam/src/bin.ts`、`apps/roam/src/files.ts`、`packages/env/docs/paths.md`
