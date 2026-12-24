---
title: "三端 Facet、拷贝式契约边界与六大必需插件"
---

<div class="section-kicker">PI ROAM / 5.1 · PLUGIN ARCHITECTURE</div>

# 三端 Facet、拷贝式契约边界与六大必需插件

---

Pi Roam 把“底座尽可能小，产品能力全做插件”推进到了极致：在 `apps/roam/src/` 中只保留必须在插件加载前就位的引导程序与 Things 引擎，而会话、编码工作区、文档、终端、Git、MCP、HTML Widgets、备份、Radius 乃至登录页，全都以 **44 个内置插件**（位于 `apps/roam/plugins/`）的形式运行在 Chord 之上。

## 三端 Facet 与拷贝式契约边界

与早期 `p2` 不同，Pi Roam 的 `KINDS`（`apps/roam/src/app.ts:36-62`）只定义了三种插件切面（Facet）：**`server`**、**`worker`** 与 **`web`**。一个插件可在 `plugin.json` 中同时声明这三端的入口文件，并共享统一的三端 SDK：

| 导入入口 | 打包策略 | 为什么这么切分？ |
| --- | --- | --- |
| `@earendil-works/pi-roam/v1`<br>`/v1/server` · `/v1/worker` · `/v1/web` · `/v1/web/kit`<br>`react` / `react-dom` / `@earendil-works/elanor-*` / `@base-ui/react` / `marked`（仅 `web`） | **进程单例（External）** | 保证整个进程共享唯一的 React 上下文、Chord 宿主 API 与底座类型身份；修改底座需重启 Server |
| `@earendil-works/pi-roam/v1/<plugin>`<br>`/v1/<facet>/<plugin>` | **作为受追踪副本打入引用方（`PLUGIN_API_FILES`）** | **热重载的关键设计**（`src/install.ts:138-142`）：当内置插件的公开契约变动时，esbuild 自动重新编译引用它的插件并触发热重载，**不需要重启 Server** |
| 插件自身的第三方 npm 依赖 | 从最近 `package.json` 打包进 Facet 产物 | 隔离版本冲突；唯有声明为 `chord.external` 的原生模块除外 |

既然跨插件的契约对象不再共享同一个 JS 模块引用，浏览器端如何跨插件传递上下文与组件覆盖？Pi Roam 规定了三种跨插件稳定身份：**`namedContext`**（按字符串键索引的 React Context）、**`Components` 令牌**，以及 **Chord 契约名 + 版本号**。

## 六大底座必需插件（`BASE_REQUIRED`）

用户几乎可以自由禁用 Pi Roam 的任意内置插件（例如关掉 `pi.radius`、`pi.html-widgets` 或 `pi.coding`），唯独有 **6 个底座必需插件**（`apps/roam/src/required-plugins.ts:27-34`）以及它们的 `requires` 传递闭包和管理员策略锁定项无法被关闭：

| 插件名 | 必需 Facet | 核心职责 |
| --- | --- | --- |
| `pi.sign-in` | `server` | 鉴权所有入站连接并生成 Owner 登录链接 |
| `pi.chrome` | `web` | 填充根布局 `PageRoot` 与插件管理页面 |
| `pi.things` | `web` | 提供工作区与 Thing 的基础弹窗（`Settings`、`Share` 等） |
| `pi.host-bridge` | `server`、`web` | 负责原生桌面壳与 Radius 壳层的启动揭幕与桥接 |
| `pi.control` | `server` | 暴露 Owner 插件开关、`apply`、`restart` 与 `stop` 控制面 |
| `pi.runner` | `server`、`worker` | 负责分叉、监控与回收按会话隔离的 Worker 进程 |

## 启动前原生 SQL 读取：`PluginStateStore` 的鸡生蛋解法

这里藏着一个精巧的系统启动顺序问题：**记录“哪些插件被启用、哪些外部插件源已安装”的持久化表（`pi.plugin-state.store`：`switches`、`sources`、`source-records`）存在 `server/store.sqlite` 里，而真正拥有这张表的插件要等 Chord 启动后才加载——但 Chord 启动前就必须知道该加载哪些插件！**

Pi Roam 在 `apps/roam/src/selection-store.ts` 中用 **`readSelectionStore`** 干净地打破了循环依赖：

- 在 Chord 宿主启动**之前**，底座直接用原生 SQL 读取 `server/store.sqlite` 中的插件选择与来源表；
- 读取前严格核对 `chord_tables` 目录表里的结构指纹（Fingerprint），确认表结构与当前底座兼容；
- 据此组装好初始的插件根目录集合与开关清单后，再启动 Chord 宿主并把表所有权正常移交给运行时。

> **这对你意味着什么：**
> - 编写自定义插件时，引入内置插件的契约（例如 `@earendil-works/pi-roam/v1/sessions`）不会把你绑死在“改完必须重启 Server”上——它们是受追踪的拷贝边界，支持秒级热重载。
> - 绝不要直接从 `@earendil-works/chord` 导入底层内部 API（构建器会拦截，仅白名单允许 `pluginFile` 资源引用）。

> 来源：`apps/roam/src/app.ts`、`apps/roam/src/install.ts`、`apps/roam/src/required-plugins.ts`、`apps/roam/src/selection-store.ts`
