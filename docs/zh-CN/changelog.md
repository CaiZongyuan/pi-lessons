---
title: 更新日志
---

<div class="section-kicker">PI 技术文库 · 更新日志</div>

# 更新日志

每次版本更新都会明确记录对应的上游 **Pi Monorepo** 版本号与源码提交哈希，方便读者追踪内容演进。

## v0.4.0 — 2026-12-24 · Zero to Hero、四语支持与 Pi `v1.11.0` 全书源码对齐

- **四语多语言架构**：网站默认语言切换为 **English (`/`)**，完整支持 **简体中文 (`/zh-CN/`)**、**日本語 (`/ja/`)** 与 **한국어 (`/ko/`)**，包含四语顶栏切换、界面文案、全局检索、术语浮卡与四语 README。
- **Zero-to-Hero 渐进教学主线**：
- **更清爽的阅读界面**：移除过时的原始扫描图对照与灯箱，并将全文与图解的「来源与源码出处」默认折叠。
  - 首页新增六阶段演进故障注入实验室 **`LAB Z.0`**（从 15 行流式调用演进到 Pi Roam）。
  - 为 **Pi Agent**、**Pi Durable**、**Pi Roam** 三本书分别新增 **Lesson 0：Zero to Hero 起步课**，从最小可运行原型出发复现真实痛点并直达源码解法。
- **正式更名 `Pi 1.04` → `Pi Agent`**：路由统一迁移至 `/pi-agent/`（中文 `/zh-CN/pi-agent/`），同步更新封面、导航、检索与测试。
- **全书源码深度对齐 Pi `v1.11.0`（`a6f957f`）**：
  - **Pi Agent**：全书同步 12 包 + `apps/`、11 聊天 / 3 图像 / 5 分类器 API、44 提供商、10 OAuth（含 `google-ai-ultra` DPoP）、`transformMessages()` 跨模型丢弃思考块、Bedrock 节流可重试、10 类系统提示词（新增 `<model>`）、`pi-schema` 无 `eval` 编译器、Codemode `api()` 与 `inlineBudget = 0`、无状态 MCP `2026-07-28`、TUI `readonly string[]` 与 OSC 7501/7577、Gondolin `0.14.0` 与 `pi-telemetry` 真实生产方。
  - **Pi Durable**：同步第 6 任务态 `sleeping` 与类型化信号、`JoinPolicy: "any"`、`ToolPark` 与 `beforeTool` 门禁、组提交与延迟提交、移除 `watchEvents()`/`documentState()`/`retryTask()`、窗口化 `ConversationTranscript`、10,000 op 折叠、SQLite Schema v3 纯文本索引、`FileSystem.flushDir`、Chord `StoreStorage` 与 Rust `pi-env` 守护进程。
  - **Pi Roam**：逐文件源码核验 Chord v2 热重载不变量、55 MiB Worker 参数、零 Cookie 认证、Radius `host.v6`、Things/World `Rule (c)` 与 `here: true`、不透明源 HTML Widgets 与 `pi-env` 持久 PTY。
- **开源协作文档**：新增 `CHANGELOG.md` 与 `CONTRIBUTING.md`（含新增语言与翻译协作规范）。

## v0.3.0 — 2026-12-24 · Pi Roam 新书、宽屏折叠布局与仓库清理

- 新增第三本书 **Pi Roam**（6 章 + 参考 + 4 个交互实验室 `R.1`–`R.4`）。
- 上线左右双侧栏独立折叠与全宽阅读模式，根治表格与矢量图多余滚动条。
- 清理过时的 `sources/` 与 20 个旧 Python/导入脚本，资源校验全面纯 Node.js 化。

## v0.2.0 — 2026-12-24 · pnpm + `@ui-sdk/vue` 与 23 个交互实验室

- 迁移至 `pnpm@11.22.0`、`@ui-sdk/vue`、`motion-v`、`gsap`、`vue-tsc`、Vitest 与 Playwright E2E。
- 构建 23 个交互实验室、WebMCP `Agent 视图` 抽屉、`Ctrl/⌘ + K` 检索与图解按需懒加载。

## v0.1.0 — 2026-12-20 · 初始中文阅读版

- 发布 Pi 与 Pi Durable 中文阅读版站点（含 129 张 WebP 图解与 GitHub Pages 自动部署）。
