# Pi 技术文库 · 中文阅读版

基于 **pnpm + VitePress + `@ui-sdk/vue` + `motion-v` / `gsap`** 构建的本地优先中文技术阅读站点，完整收录三本技术书并对照最新 Pi Monorepo **`v1.11.0`**（提交 `a6f957f`）源码持续更新：

- **Pi 1.04（含 v1.11 演进）**：8 章 + 参考资料（39 个小节 + 导读）、62 幅图解（含 11 个交互实验室），新增第 8 章覆盖 `1.0.4 → 1.11.0` 全景演进、`@earendil-works/pi-schema` 无 `eval` 编译器与 Gondolin/容器隔离。
- **Pi Durable（含 v1.11 演进）**：11 章 + 参考资料（56 个小节 + 导读）、67 幅图解（含 12 个交互实验室），新增第 11 章覆盖 `sleeping`/信号/组提交/延迟提交、Chord v2 `StoreStorage` 集成与 Rust `@earendil-works/pi-env` 远程守护进程。
- **Pi Roam（`v1.11.0` 新书）**：6 章 + 参考资料（17 个小节 + 导读）与 4 个机制级交互实验室，深度拆解 Chord 四阶段热重载、55 MiB Worker 进程隔离、零 Cookie 令牌安全、Radius 共享、Things/World 权限引擎、Code Mode 审批休眠、不透明源 HTML Widgets 与持久化终端。

## 本地运行与构建

需要 Node.js LTS（`>= 20.19`，推荐 22/24）与 `pnpm`：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

完整构建、类型检查与测试：

```sh
pnpm prepare:figures
pnpm typecheck
pnpm test
pnpm build
pnpm preview
```

所有开发、构建、资产校验与测试均纯 Node.js / pnpm 驱动，不再依赖 Python 或历史导出脚本。

## 阅读与交互特性

- **宽幅桌面排版与双侧可折叠**：桌面端支持独立折叠左侧「书籍目录」与右侧「本页目录」（自动记住偏好），交互实验室内置一键「全宽阅读」，彻底消除宽屏大面积留白与多余表格滚动条。
- **自适应列宽表格与矢量原图**：表格列宽随容器动态适配（无冗余垂直/横向滚动条），保留拖拽与方向键微调；矢量图默认全宽自适应，支持 1:1 比例切换与全屏原图灯箱。
- **27 个教学交互实验室 + 全局检索 + WebMCP**：按 `Ctrl/⌘ + K` 跨三本书检索章节、图解与术语；内置「Agent 视图」抽屉实时检查页面向浏览器 Agent 暴露的 `@ui-sdk/vue` 控件快照。

## 部署与许可

站点通过 GitHub Actions 自动完成类型检查、单元测试、构建与 Playwright E2E 验证后部署至 GitHub Pages：<https://caizongyuan.github.io/pi-lessons/>。

站点代码、交互组件与构建脚本遵循 [MIT](LICENSE) 许可；Pi 1.04 与 Pi Durable 原版手册版权归原作者所有。
