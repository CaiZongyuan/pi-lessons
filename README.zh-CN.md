<div align="center">

# Pi 技术文库

**从 15 行流式请求到“一人一台 Pi”个人智能体操作系统——沿着真实源码从零读懂现代智能体。**

[![Deploy to GitHub Pages](https://github.com/CaiZongyuan/pi-lessons/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/CaiZongyuan/pi-lessons/actions/workflows/deploy-pages.yml)
[![Pi Monorepo](https://img.shields.io/badge/Pi%20Monorepo-v1.11.0%20(a6f957f)-24405e?style=flat-square)](https://github.com/earendil-works/pi)
[![Interactive Labs](https://img.shields.io/badge/Interactive%20Labs-28%20%40ui--sdk%2Fvue-2b6e6c?style=flat-square)](https://caizongyuan.github.io/pi-lessons/zh-CN/)
[![License: MIT](https://img.shields.io/badge/License-MIT-8c6428?style=flat-square)](LICENSE)

[English](README.md) · **简体中文** · [日本語](README.ja.md) · [한국어](README.ko.md)

[**在线阅读（简体中文完整版）↗**](https://caizongyuan.github.io/pi-lessons/zh-CN/) · [**更新日志**](CHANGELOG.md) · [**参与翻译与共建**](CONTRIBUTING.md)

</div>

---

## 从零到精通的学习主线（Zero to Hero）

**Pi 技术文库**严格对照 [Pi Monorepo](https://github.com/earendil-works/pi) 最新源码（`v1.11.0` / `a6f957f`），以渐进式“从零手搓 → 故障复现 → 源码解法 → 交互验证”的主线展开：

> **先搭出最简可运行原型 → 亲手注入真实生产故障 → 亲眼看到它为什么崩 → 对照 Pi 源码里的最小解决原语 → 在交互实验室里动手验证不变量。**

## 三本完整技术书

| # | 书名 | 核心内容与源码覆盖 | 交互实验室 | 在线入口 |
| :-: | --- | --- | :-: | --- |
| **01** | **Pi Agent** | `pi-ai` 多提供商流式协议、`runLoop` 双队列、10 类系统提示词、JSONL 分支树与压缩、35 方法扩展总线、`pi-schema` 无 `eval` 编译器、MCP `2026-07-28`、Codemode `api()`、TUI 差量渲染与 Gondolin 微型虚拟机隔离。 | **11 个** + `LAB Z.0` | [`/zh-CN/pi-agent/`](https://caizongyuan.github.io/pi-lessons/zh-CN/pi-agent/) |
| **02** | **Pi Durable** | 原子提交唯一闸门、`SessionFailed` 故障模型、10 规则上下文派生、6 态任务（含 `sleeping` 与 `defineSignal`）、副作用三明治与双重 `replay: "safe"`、组提交/延迟提交、Chord `StoreStorage` 与 Rust `pi-env` 守护进程。 | **12 个** | [`/zh-CN/pi-durable/`](https://caizongyuan.github.io/pi-lessons/zh-CN/pi-durable/) |
| **03** | **Pi Roam** | 一人一台 Pi：Chord v2 活对象运行时与四阶段热重载、Wire v5 `K=2` 穿窗、55 MiB 独立会话 Worker、零 Cookie 认证与 Radius `host.v6`、Things/World `Rule (c)` 权限引擎、不透明源 HTML Widgets 与持久化终端。 | **4 个** | [`/zh-CN/pi-roam/`](https://caizongyuan.github.io/pi-lessons/zh-CN/pi-roam/) |

## 技术与阅读体验亮点

- **28 个机制级交互实验室（`pnpm` + VitePress + `@ui-sdk/vue` + `motion-v` / `gsap`）**：直接操纵状态机与故障点，而不是装饰性动画。
- **完整四语阅读与交互体验（EN / 简体中文 / 日本語 / 한국어）**：三本书核心章节与全部 **28 个交互实验室**、`ManualFigure` 图解及全局 UI 均已实现四语本地化；支持无 404 跨语言章节直跳、语言无关语义容器（`::: takeaway` / `::: footgun` / `::: rule`）以及共享 `docs/snippets/` 代码片段导入。
- **宽屏纸感排版与双侧独立折叠**：支持独立收起左侧「书籍目录」与右侧「本页大纲」，自适应列宽表格零多余滚动条，来源与出处信息默认折叠保持阅读清爽。
- **WebMCP Agent 就绪**：通过 `document.modelContext` 向浏览器 Agent 暴露 `snapshot` / `query` / `act`，并内置「Agent 视图」实时透视抽屉与 `Ctrl/⌘ + K` 跨书检索。

## 本地运行与测试

需要 **Node.js >= 20.19**（推荐 22/24）与 **pnpm 11+**。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

```sh
pnpm prepare:figures
pnpm check:assets
pnpm typecheck
pnpm test
PI_PAGES_BASE=/pi-lessons/ pnpm build
PI_PAGES_BASE=/pi-lessons/ pnpm test:e2e
```

## 更新日志与社区共建

- 每次版本演进与上游源码对齐记录见 **[CHANGELOG.md](CHANGELOG.md)**。
- 欢迎贡献更多语言翻译、补充源码对照或新增教学实验室，协作规范见 **[CONTRIBUTING.md](CONTRIBUTING.md)**。

## 项目起源、致谢（Credits）与许可

本项目最初起步于将两本公开发布的 Pi 生态英文 PDF 技术手册整理为中文 Web 阅读版，随后持续演进为对齐最新 `v1.11.0` 源码、覆盖 **Pi Agent / Pi Durable / Pi Roam** 三本书与 28 个交互实验室的多语言技术文库。

诚挚致谢以下原作者与开源项目：

- **[Pi Monorepo](https://github.com/earendil-works/pi)** — 由 **Earendil**（Mario Zechner 及团队）开源构建，包含 `pi-ai`、`pi-agent-core`、`pi-coding-agent`、`pi-durable`、`pi-env`、`chord`、`pi-schema` 与 `pi-roam` 全部上游源码。
- **Pi Technical Manual** — 由 **Caleb Fahlgren** 撰写并公开发布（[原发布链接 ↗](https://x.com/calebfahlgren/status/2107199330926899652)），是本书第一册（**Pi Agent**）最初的内容基础。
- **Pi Durable Technical Manual** — 由 **Lucataco** 撰写并公开发布（[原发布链接 ↗](https://x.com/lucataco/status/2107230736403013653)），是本书第二册（**Pi Durable**）最初的内容基础。

本仓库的站点代码、交互实验室、构建脚本及原创 Zero-to-Hero / Pi Roam / `v1.11.0` 演进内容采用 **[MIT](LICENSE)** 许可；原版手册内容版权归原作者所有。
