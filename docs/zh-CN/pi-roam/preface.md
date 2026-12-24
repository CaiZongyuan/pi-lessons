---
title: "如何阅读 Pi Roam"
---

<div class="section-kicker">PI ROAM / 导读 · v1.11.0</div>

# 如何阅读 Pi Roam

---

如果说 [`Pi Agent`](/zh-CN/pi-agent/) 解释了单进程编码智能体如何把提示词跑成工具调用，[`Pi Durable`](/zh-CN/pi-durable/) 解释了单个会话如何在任意 `SIGKILL` 崩溃后无损恢复，那么 **`Pi Roam`** 回答的则是第三个问题：**如何把多个长期运行、彼此隔离、可跨设备共享、且由热重载插件组装起来的智能体会话，收拢为“一人一台 Pi”的个人操作系统？**

## 一人一台 Pi 的核心边界

在 `apps/roam/docs/pi-roam.md` 中，Pi Roam 确立了一条极简的拓扑约束：每个人只运行一套 Pi 实例——它常驻在自己的设备（*This device*）上，按会话分叉（fork）出独立的 Worker 进程，向浏览器、原生桌面壳与手机端提供统一界面，并将几乎所有产品能力都实现为可热重载的插件。

| 依赖包（v1.11.0） | 在 Pi Roam 中的角色 | 关键源码入口 |
| --- | --- | --- |
| `@earendil-works/chord` | 跨进程活对象运行时、SQLite 缓存表、Wire v5 流控中继与 4 阶段热重载 | `packages/chord/src/` |
| `@earendil-works/pi-durable` | 持久化事件溯源 Harness、任务状态机、压缩与子智能体编排 | `apps/roam/plugins/harness/` |
| `@earendil-works/pi-ai` | 多提供商流式生成、OAuth 认证与 Bedrock 延迟注册 | `apps/roam/src/api/v1/shared/providers.ts` |
| `@earendil-works/pi-env` | 本地 / SSH / Radius 远程执行环境与 Rust 持久化 PTY 守护进程 | `apps/roam/src/daemons.ts` |
| `@earendil-works/pi-codemode` | QuickJS WASI（64 MiB 堆上限）Worker 线程脚本沙箱 | `apps/roam/src/codemode-worker.ts` |
| `@earendil-works/pi-mcp` | Model Context Protocol 客户端与工具暴露 | `apps/roam/plugins/mcp/` |
| `@earendil-works/pi-schema` | 零 `eval` 的 JSON Schema 构建器与校验器，供 Chord 与 Roam 共用 | `packages/schema/src/` |

> **易踩的坑**
> `@earendil-works/pi-roam` **并不依赖** `@earendil-works/pi-coding-agent`。Pi Roam 的编码工作区、工具集、对话流与会话管理全部由内置插件（`plugins/harness`、`plugins/sessions`、`plugins/tools`、`plugins/coding`、`plugins/transcript`）在 `pi-durable` 与 `chord` 之上重新组装而成。

## 从 `apps/p2` 原型到 Pi Roam（内部代号 `p4`）

仓库中仍保留着标记为即将移除的早期原型 `apps/p2`，而 Pi Roam 在代码与路由前缀中则留有早期开发代号 `p4` 的痕迹（例如兼容前缀 `/_p4/` 与正式前缀 `/_pi-roam/` 共存，见 `apps/roam/src/app.ts:141`）。理解两者差异，有助于快速抓住 Pi Roam 的设计取舍：

| 维度 | 早期原型 `apps/p2` | 正式平台 `apps/roam`（Pi Roam v1.11.0） |
| --- | --- | --- |
| 数据与权限模型 | 会话级直连，无统一继承树 | **Things 层 + World 内存引擎**（工作区树、Additive/Override、Rule (c) 封顶与临时提权） |
| 浏览器认证 | Cookie 认证（受限于 localhost 跨端口共享风险） | **零 Cookie 令牌认证**：`localStorage` + WebSocket 子协议 `pi.token.<token>` |
| 远程共享协议 | Radius Host Protocol v5 | **Radius Host Protocol `pi-server.host.v6`** + 通道身份绑定 + 零耦合注册表 |
| 前端表面类型 | 含沙箱 TUI 启动器与 Web | 仅定义 `server`、`worker`、`web` 三种 Facet（Chord 本身仍保留 `/tui`） |
| 插件扩展能力 | 内部定制模块 | 正式三端 SDK `@earendil-works/pi-roam/v1*`、插件来源管理、双层策略与 44 个内置插件 |

## 阅读路线与交互实验室

- **第 0 课 · Zero to Hero**：先读 [从 80 行 `mini-roam.ts` 到一人一台 Pi](/zh-CN/pi-roam/zero-to-hero)，用四次真实的生产崩塌建立对进程隔离、Wire v5、四阶段热重载与 World 权限引擎的直觉。
- **先看架构全貌**：[第 1 章（Chord 底座）](/zh-CN/pi-roam/ch01/chord-kernel)与[第 2 章（进程拓扑与安全）](/zh-CN/pi-roam/ch02/process-topology)建立了整套系统的运行时与边界直觉；第 1.3 节内嵌 **LAB R.1**（Chord 四阶段热重载模拟器）。
- **再看数据与权限**：[第 3 章](/zh-CN/pi-roam/ch03/things-model)剖析 Things 继承树与 World 零 SQL 准入引擎，第 3.2 节内嵌 **LAB R.2**（World 继承、Rule (c) 与 `here` Tick 探索器）。
- **深入 Agent 运行**：[第 4 章](/zh-CN/pi-roam/ch04/sessions-workers)拆解会话 Worker 如何被压进 55 MiB 内存预算以及 Code Mode 审批休眠机制，第 4.2 节内嵌 **LAB R.4**。
- **扩展与前端生态**：[第 5 章](/zh-CN/pi-roam/ch05/plugin-architecture)、[第 6 章](/zh-CN/pi-roam/ch06/page-apps-extensions)覆盖插件边界、页面宿主、不透明源 HTML Widgets 与 `pi-env` 持久化终端，第 6.2 节内嵌 **LAB R.3**（多进程边界与 `K=2` 流控实验室）。

> 来源：`apps/roam/README.md`、`apps/roam/package.json`、`apps/roam/docs/pi-roam.md`、`apps/p2/README.md`
