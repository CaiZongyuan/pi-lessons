---
title: "v1 API 入口、44 个内置插件与性能约束"
---

<div class="section-kicker">PI ROAM / R.2 · SDK, PLUGINS & BUDGETS</div>

# v1 API 入口、44 个内置插件与性能约束

---

本节列出 Pi Roam `v1.11.0` 的插件 SDK 入口边界、全部 44 个内置插件的功能分组，以及运行时在内存、网络与存储层面的硬性工程阈值。

## 插件 SDK 入口（`@earendil-works/pi-roam/v1*`）

| 入口路径 | 适用 Facet | 打包边界 | 核心能力 |
| --- | --- | --- | --- |
| `@earendil-works/pi-roam/v1` | 共享 | External 单例 | 通用 Schema、Things 标识、`pi-schema` 构造器与公共常量 |
| `@earendil-works/pi-roam/v1/server` | `server` | External 单例 | Things 注册（`workspace`/`thing`/`interface`/`seed`/`keyed`/`kept`/`thingValue`）、World 准入与服务端控制面 |
| `@earendil-works/pi-roam/v1/worker` | `worker` | External 单例 | `admitBySessionAccess`、Worker 宿主上下文与 Harness 接入点 |
| `@earendil-works/pi-roam/v1/web` | `web` | External 单例 | `namedContext`、`componentOf`、路由/Chrome Hook、`PageSlot` 与 `HeldStore` |
| `@earendil-works/pi-roam/v1/web/kit` | `web` | External 单例 | 面向插件作者的 Elanor 纸感标准 UI 套件封装 |
| `@earendil-works/pi-roam/v1/testing`<br>`/v1/testing/component` · `/v1/testing/register` | 仅测试宿主（禁止运行时 Facet） | 永不拷贝（构建器拒绝运行时导入） | 测试脚手架 `testServer`、组件渲染测试工具与全局测试钩子注册器（列于 `PLUGIN_API_FILES`） |
| `@earendil-works/pi-roam/v1/<plugin>`<br>`/v1/<facet>/<plugin>` | 对应 Facet | **受追踪拷贝（热重载）** | 内置插件对外暴露的 Chord 契约与令牌（修改时触发引用方热重载，无需重启 Server） |

## 44 个内置插件全景图（`apps/roam/plugins/`）

| 分组 | 内置插件清单 | 核心职责 |
| --- | --- | --- |
| **核心必需（6）** | `sign-in` · `chrome` · `things` · `host-bridge` · `control` · `runner` | 认证、根壳与插件页、Things UI、原生桥、应用/重启控制、Worker 分叉与生命周期 |
| **会话与智能体（9）** | `sessions` · `harness` · `tools` · `model-tools` · `subagents` · `agent-to-agent` · `prompt` · `context` · `commands` | 会话工作区、Durable Harness + Code Mode、可开关工具集、子智能体、跨会话协作、提示词与斜杠命令 |
| **模型、凭据与连接（8）** | `providers` · `auth` · `secrets` · `mcp` · `environments` · `ssh` · `shell-env` · `ports` | 多模型接入、OAuth、AES-256-GCM 密钥库、MCP 工具、本地/SSH 执行环境与端口转发 |
| **编码与富交互界面（11）** | `coding` · `home` · `layout` · `transcript` · `files` · `git` · `vcs` · `terminals` · `markdown-documents` · `html-widgets` · `canvas` | 编码工作区与首页 App、多栏分屏、虚拟化对话流、文件与版本控制、WASM 持久化终端、协同文档、沙箱 Widget 与画布 |
| **搜索、分享与体验（10）** | `search` · `mentions` · `docs` · `radius` · `public-address` · `backup` · `preferences` · `translations` · `onboarding` · `debug` | FTS 派生搜索、`@` 提及、内置文档、Radius 分享、反代公网地址、增量备份、偏好设置、多语言、12 步新手导览与调试面板 |

## 关键工程阈值与不变量速查

| 子系统 | 常量 / 指标 | 数值 | 工程目的 |
| --- | --- | --- | --- |
| Session Worker | `WORKER_V8_FLAGS` 目标内存 | **`<= 55 MiB USS`** | 支撑“每会话一进程”而不耗尽个人设备内存 |
| Session Worker | `IDLE_MS` / `SERVER_SILENCE_MS` / `FORCED_EXIT_MS` | `5 min` / `5 min` / `3 s` | 空闲自动休眠、失联自停、超时强杀 |
| Code Mode | `CODEMODE_HEAP_BYTES` | **`64 MiB`**（QuickJS WASI 线程） | 隔离失控脚本，审批挂起时退出线程释放内存 |
| Chord Wire v5 | 状态窗口 `K` / 非受信任调用窗口 `N` / 事件窗口 | **`K = 2`** / `N = 10,000` / `32` | 杜绝滞后帧堆积；首包与 `result` 前先刷出等待态 |
| Chord Wire v5 | 单 Token 帧 / 2,000-token 回复 / 压缩防炸弹 | **23 B**（`binaryCodec`）vs 34 B（`textCodec`）vs ~98 B（JSON 封装）<br>2,000-token 回复：**~196 KiB → ~45–46 KiB**<br>`> 16 KiB` raw deflate；非受信任 `child` 链接禁入站压缩 `call` 参数并限 **`16 MiB` 线上 / `64 MiB` 解码**（`hold.params` 全链接禁压缩） | 极致压缩流式开销并从协议层拦截客户端解压炸弹 |
| Chord Delta | `PendingOps` 坍缩阈值 | **`10,000` ops** → `[["r", newest]]` | 防止慢消费者积累无界增量 |
| Chord Hot Reload | `reloadDrainTimeout` / `unbound_long` | **`5 s`** / `5 s` | 限期排干旧工作 `old: true`，超时后封口切换 |
| Chord Store | `evolveTable` `rows` 分块 / 实时查询探针上限 | **`100` 行/批** / **`8` 次探针** | 防止长迁移锁表与过多逐键 SQL 探针 |
| HTML Widgets | `pi.state` / `pi.send` / `pi.presence` | `1 MiB` / `64 KiB` / `10 Hz` | 不透明源安全通信配额 |
| Terminals | Agent 终端上限 / `pi-env hold` 缓冲 / 权限关闭码 | **`MAX_AGENT_TERMINALS = 8`**（仅限 Agent 打开）/ **`4 MiB`** 环形缓冲<br>`CLOSE_ACCESS = 4409` / `CLOSE_FORBIDDEN = 4403` | 限制 Agent 失控派生、重启保留输出历史并精确区分降级重连与彻底拒绝 |
| Transcript | `KEEP_ROWS` / `STEP_ROWS` / `TRIM_PAST` | `30` / `10` / `100` 行 | `content-visibility: auto` 轻量长列表性能保证 |
| Page Host | `HeldStore` 引用驻留时间 | **`30 s`** | 标签切换零白屏闪烁 |

> 来源：`apps/roam/package.json`、`apps/roam/plugins/package.json`、`apps/roam/src/worker.ts`、`packages/chord/docs/design.md`
