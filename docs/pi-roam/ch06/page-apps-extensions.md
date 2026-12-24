---
title: "页面宿主、Hold 驻留、Apps 路由与三大 UI 扩展点"
---

<div class="section-kicker">PI ROAM / 6.1 · PAGE HOST, APPS & EXTENSIONS</div>

# 页面宿主、Hold 驻留、Apps 路由与三大 UI 扩展点

---

Pi Roam 的浏览器前端是一个跑在 React 19 + `@base-ui/react` + Elanor 设计体系上的轻量页面宿主（要求浏览器支持 **Navigation API**，即 `"navigation" in window`：Chrome 102+、Safari 26.2+、Firefox 147+；过旧浏览器渲染 `<TooOld />`）。整个界面并非写死在底座里，而是由 **`HeldStore` 引用驻留**、**Apps 路由解析**与**三大 UI 扩展机制**动态拼装出来的。

## `HeldStore` 30 秒驻留与首波路由解析

在多会话、多文档之间来回切换标签页时，如果每次切走都立刻释放 Chord 远程引用、切回来再重新走一轮 `admit → activate → bound`，交互就会出现肉眼可见的白屏闪烁。

页面宿主通过 **`HeldStore`** 维护了一层引用驻留缓存：

- 当 React 组件卸载释放某个 Chord `remote` 引用时，`HeldStore` 会把底层 Hold **继续保活 30 秒**；30 秒内切回同一会话或文档时直接零延迟命中内存快照。
- 分享或收藏的到达链接形如 `/at/w/<workspace>?from=<app>`：页面通过 World 的 `Locate` 契约在 **1–2 轮网络往返**内解析出目标工作区的祖先链与默认应用，无需逐级串行瀑布请求。
- 具体使用哪个应用壳（如 `pi.home.app` 首页 或 `pi.coding.app` 编码工作区）由 **`pickApp`** 按严格优先级裁决：
  ```text
  URL ?view=  ▶  URL ?app=  ▶  最深祖先工作区的 "Opens with" 配置  ▶  应用注册顺序
  ```

## `PaneLayout` 分屏与 `keepMounted` 视图

编码与多任务界面由 `plugins/layout/` 的 **`PaneLayout`** 驱动：

- 支持任意方向分屏与多标签页组，并可将顶部标签栏延伸至原生桌面窗口的标题栏空白区（`extendIntoTitleBar: true`，由 `useTitleRow` 动态计算避让交通灯按钮后的自由宽度）。
- 对重状态视图——**HTML Widgets、Markdown 文档、Canvas 画布、终端与 Git Changes**——启用 **`keepMounted: true`**，在标签页间切换时保留 DOM/WASM/iframe 实例，不重连终端也不丢失 Widget 内存态。

## 三大 UI 扩展机制（`docs/ui-extension-points.md`）

Pi Roam 拒绝让插件去解析 DOM 或打猴子补丁，而是提供三种清晰分层、支持热重载的 UI 扩展方式：

| 扩展机制 | 核心 API / 注册方式 | 典型扩展点与案例 |
| --- | --- | --- |
| **1. 替换组件令牌** | `componentOf(Token, Impl, { replaces: true })` | 整块替换 `TitleBarView`、`RailView`、`RailFootView`、`PaneTab`、`ComposerFooterView`、`AnswerFoot` |
| **2. 向位置注册表追加** | 向 Chord 命名注册表 `contribute` 卡片或渲染器 | `CodingRailSections`、`SessionParts`、`ComposerParts`、`HomeParts`、`ToolCards`、`EntryRenderers`、`FileViewers`、`MentionTypes` |
| **3. 就地声明式注入** | 在已挂载视图内通过组件/Hook 声明 | `<TitleBarItem>`、`<TitleBarTitle>`、`useChrome` |

## 实证案例：`onboarding` 新手导览与 `host-bridge`

Pi Roam 内置的 12 步交互式新手导览 **"Build your Pi"**（`plugins/onboarding/`）本身就是这套扩展机制的最佳示范：

- 它直接操作真实的 Pi（带用户在 Global 里体验 Things → 创建真实会话 → 让智能体生成产物并分享 → 绑定手机），进度按 Owner 持久化在 Server 上；
- 整个导览插件**没有在底座或 Home 插件里写一行 `if (onboarding)` 条件判断**，而是纯粹通过向 `HomeParts` 注册并借助 Home 暴露的组件令牌（`GlobalThingsOf`、`MarkFlight`）无缝织入首页界面。

同样，桌面原生应用（macOS / Windows）与 Radius 壳层也通过 **`plugins/host-bridge/`** 统一对接：待首屏状态就绪后再发出“揭幕”信号显示原生窗口，彻底消除启动白屏。

> **这对你意味着什么：**
> - 想给 Pi Roam 增加一个新的工具结果卡片、自定义文件预览器或输入框快捷栏，只需注册到 `ToolCards`、`FileViewers` 或 `ComposerParts`，无需修改 `plugins/coding` 或 `plugins/transcript` 的任何源码。
> - 切换已打开的终端或 HTML Widget 标签不会断开连接或刷新状态，因为 `PaneLayout` 对它们启用了 `keepMounted: true`。

> 来源：`apps/roam/docs/ui-extension-points.md`、`apps/roam/src/web/page.tsx`、`apps/roam/plugins/layout/`、`apps/roam/plugins/coding/`、`apps/roam/plugins/home/`、`apps/roam/plugins/onboarding/`、`apps/roam/plugins/host-bridge/`
