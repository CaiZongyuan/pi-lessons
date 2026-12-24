---
title: "插件来源管理、排他变更队列与 Apply/Restart 边界"
---

<div class="section-kicker">PI ROAM / 5.2 · SOURCES & APPLY LOOP</div>

# 插件来源管理、排他变更队列与 Apply/Restart 边界

---

Pi Roam 不仅允许你用 `pi-roam plugin new` 写本地插件，还允许直接从 npm、Git 仓库或本地目录安装第三方插件，甚至让智能体在会话中直接帮你修改或编写插件并在线生效。为了让“改代码 → 校验 → 应用 → 必要时重启”这条闭环既快又绝不把系统弄坏，Pi Roam 设计了五类按发现序组织的根目录、防劫持重名拒绝规则、排他变更队列与底座变更检测。

## 五类插件根目录（`RootSet`）：发现顺序与防劫持边界

在 `apps/roam/src/root-set.ts` 中，Pi Roam 按**发现顺序（Discovery Order）**扫描五类插件根目录——注意：**这五类目录绝不是“后者覆盖前者”的全局覆盖阶梯！**

1. **内置插件（Shipped Built-ins）**：随 `@earendil-works/pi-roam` 发布的 44 个核心插件（`origin: "earendil"`）。
2. **管理员仓库目录（Device Policy Admin Folders）**：由设备策略强制注入的组织级插件目录（`required: true`）。
3. **托管插件来源（Plugin Sources）**：通过 `pi-roam plugin install <npm|git|folder>` 安装的外部源；底座（`src/plugin-sources/`）先在 `<data>/plugin-copies/` 中落盘并写入 `.pi-roam-copy` 标记完成暂存校验，校验通过后才在 `<data>/plugin-sources/` 建立生效符号链接。
4. **测试根目录（Test Roots）**：仅自动化测试（`testServer({ plugins })`）注入。
5. **Owner 个人插件栈（`stack: "owner"`）**：实例专属目录 `<config>/plugins/` 与跨实例共享目录 `~/.config/pi/plugins/`。

围绕跨根重名与安全防劫持，Pi Roam 强制执行四条硬约束：

- **仅在 Owner 栈内部允许遮蔽（Shadowing）**：只有同属 `stack: "owner"` 的两层目录之间，实例专属 `<config>/plugins/` 才会遮蔽跨实例共享的 `~/.config/pi/plugins/` 中的同名插件。
- **保留命名空间禁止抢注**：任何非内置（non-shipped）插件声明 `pi.*` 或 `earendil.*` 名称都会作为保留命名空间被直接拒绝，防止外部包或本地目录冒充核心插件。
- **跨根重名双方均拒（Duplicate Refusal）**：一旦两个不同根目录（例如管理员目录、托管来源与 Owner 目录之间）出现同名插件，**冲突双方都会被拒绝加载**，绝不会发生静默劫持或意外覆盖。
- **Device Policy 可整体禁用 Owner 目录**：当管理员策略关闭 `policy.ownFolder.on` 时，`ownRootsOf(...)` 直接返回空数组，彻底不加载任何 Owner 插件文件夹；同时 `RootSet.resolve` / `judging` 校验真实路径，一旦检测到符号链接指向另一类根目录（`UntrustedFolder`）或在扫描中途被移动（`RootMoved`），整次发现立即拒绝并保持当前运行态不变。

## 排他变更队列（`PluginChanges`）与依赖安装感知

同时触发“开关插件”、“更新 Git 来源”、“修改 `pi.json`”和“点击 Apply”很容易引发竞态。`apps/roam/src/plugin-changes.ts` 将所有会改变运行中代码集的动作串行化进唯一队列 **`PluginChanges`**：

- 一次只执行一个变更操作，精确维护欠账状态 **`OwedState`**（记录哪些源码变更尚未 Apply 到运行中的宿主）。
- 支持 **`applyOnly`** 精准定向发布，仅重编译和滚动更新真正受到影响的插件集合。
- **`acceptInstalls`（`src/accepted-installs.ts`）**：自动比对 `package-lock.json` 与 `node_modules/.package-lock.json`，识别用户在插件目录下新执行的 `npm install` 并自动触发重建；但如果新引入的依赖声明为 `chord.external` 原生二进制包，则准确标注为“需要重启 Server”而不会强行热载。

## 什么能热重载（Apply），什么必须重启（Restart）？

Pi Roam 通过 **`BaseRecords`**（`apps/roam/src/base-code.ts`）持续追踪 Server、Worker 与 Web 底座在运行期间加载过的每一个源文件（带 3 分钟检测窗口），划清了两条绝不含糊的边界：

| 变更类型 | 推荐动作 | 系统保护行为 |
| --- | --- | --- |
| 修改任意插件的 `server` / `worker` / `web` 代码或契约 | **`pi-roam apply`**（或插件页点击 Apply） | 走 Chord 四阶段热重载（Server → Worker → Browser），旧 RPC 排干，页面无刷新保留草稿与路由 |
| 修改 `apps/roam/src/` 下的底座文件 | **`pi-roam restart`** | `apply` 检测到 `BaseRecords` 命中后立刻置位 **`restartNeeded`**，**阻断 Web 脚本发布**（防止新版前端连到旧版底座），并在重启前运行 `startCheck` 门禁 |
| 安装/升级含 `chord.external` 原生依赖 | **`pi-roam restart`** | `acceptInstalls` 标注重启必需，拒绝在旧 Node 进程内重复加载原生 `.node` 模块 |

## 浏览器端无感重挂载：`RemountAtApplies`

当一次热重载推进到浏览器端时，如果直接整页 `location.reload()`，用户正在输入的草稿、打开的分屏标签和滚到一半的对话流全会丢失。Pi Roam 在 `src/api/v1/web/remount.ts` 与 `src/web/page.tsx` 中实现了 **`RemountAtApplies`**：

- 在客户端脚本 Apply 收尾时，干净地重新挂载 React 根组件树，以应用新插件的组件与路由；
- 在**同一次提交内**保留当前 URL 与历史记录、`HeldStore` 中正在订阅的 Chord 引用（不会断链重拉）、各分屏滚动位置，以及存放在版本化浏览器存储 **`PageSlot`** 里的输入框草稿与面板布局（支持按用户分槽与 `evict: "last"` LRU 淘汰）。

> **这对你意味着什么：**
> - 你可以一边和智能体对话，一边让它直接修改 `~/.config/pi/plugins/` 下的自定义插件并调用 `apply`——页面在一瞬间完成无感切换，聊天输入框里没发完的草稿和对话连接丝毫不受打断。
> - 如果改动触及底座，系统会明确告诉你 `restartNeeded` 并守住页面脚本不半路发布，避免前后端协议失配。

> 来源：`apps/roam/src/root-set.ts`、`apps/roam/src/plugin-sources/`、`apps/roam/src/plugin-changes.ts`、`apps/roam/src/accepted-installs.ts`、`apps/roam/src/base-code.ts`、`apps/roam/src/api/v1/web/remount.ts`
