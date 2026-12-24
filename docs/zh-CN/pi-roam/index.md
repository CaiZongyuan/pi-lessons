---
title: Pi Roam
outline: false
---

<div class="section-kicker">PI / TECHNICAL SERIES · 03 · v1.11.0</div>

# Pi Roam

<div class="book-lede">一人一台 Pi：从 Chord 跨进程活对象运行时到插件化个人智能体平台。</div>

基于 Pi Monorepo `v1.11.0`（提交 `a6f957f279`）源码整理。收录 1 节 Zero to Hero 第一性原理推演、6 章核心架构剖析、2 节参考资料与 4 个机制级交互实验室。

[第 0 课：Zero to Hero — 从 80 行 `mini-roam.ts` 到一人一台 Pi →](/zh-CN/pi-roam/zero-to-hero) · [如何阅读本书与从 p2 到 Pi Roam 的演进 →](/zh-CN/pi-roam/preface) · [English Edition →](/pi-roam/)

> **版本与源码说明**
> 本册完全对应 `@earendil-works/pi-roam@1.11.0` 与 `@earendil-works/chord@1.11.0`（运行要求 Node `>= 26.15.1` 及支持 Navigation API 的现代浏览器）。Pi Roam 取代了早期的 `apps/p2` 原型，且**不依赖** `pi-coding-agent`——它直接建立在 `chord`、`pi-durable`、`pi-ai`、`pi-env`、`pi-codemode`、`pi-mcp` 与 `pi-schema` 之上。

<div class="chapter-title"><span>00</span><h2>Zero to Hero</h2></div>

<div class="chapter-contents">
<a href="/zh-CN/pi-roam/zero-to-hero"><span>0.1</span><strong>从 80 行 mini-roam.ts 到一人一台 Pi（4 次真实工程崩塌）</strong><small>LAB R.1 · R.2</small><b>→</b></a>
</div>

<div class="chapter-title"><span>01</span><h2>Chord 运行时底座</h2></div>

<div class="chapter-contents">
<a href="/zh-CN/pi-roam/ch01/chord-kernel"><span>1.1</span><strong>契约、宿主、工厂原则与对象生命周期</strong><small>packages/chord</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch01/chord-store-delta"><span>1.2</span><strong>Delta 增量、SQLite 缓存表与 tx.check 原子决策</strong><small>store · delta</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch01/chord-wire-reload"><span>1.3</span><strong>Wire v5 流控中继与四阶段热重载</strong><small>LAB R.1</small><b>→</b></a>
</div>

<div class="chapter-title"><span>02</span><h2>进程拓扑与零 Cookie 安全</h2></div>

<div class="chapter-contents">
<a href="/zh-CN/pi-roam/ch02/process-topology"><span>2.1</span><strong>CLI、Supervisor、Server 与 55 MiB 会话 Worker</strong><small>apps/roam/src</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch02/auth-secrets-config"><span>2.2</span><strong>零 Cookie 令牌认证、Secrets 密钥库与双层策略</strong><small>auth · config</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch02/radius-sharing"><span>2.3</span><strong>通过 Radius 的跨网共享与通道绑定认证</strong><small>host.v6</small><b>→</b></a>
</div>

<div class="chapter-title"><span>03</span><h2>Things 层与 World 引擎</h2></div>

<div class="chapter-contents">
<a href="/zh-CN/pi-roam/ch03/things-model"><span>3.1</span><strong>工作区树、Thing 继承覆盖与协同共享文本</strong><small>src/things</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch03/roles-world-engine"><span>3.2</span><strong>角色阶梯、Rule (c) 封顶与 World 内存权限引擎</strong><small>LAB R.2</small><b>→</b></a>
</div>

<div class="chapter-title"><span>04</span><h2>会话、Harness 与 Code Mode</h2></div>

<div class="chapter-contents">
<a href="/zh-CN/pi-roam/ch04/sessions-workers"><span>4.1</span><strong>会话工作区、期望/观测分离与路由门控</strong><small>plugins/sessions</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch04/harness-codemode"><span>4.2</span><strong>Acting/Shaping 扩展与 QuickJS 持久化重放</strong><small>LAB R.4</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch04/transcript-search"><span>4.3</span><strong>对话流虚拟化渲染与派生全文搜索</strong><small>transcript · search</small><b>→</b></a>
</div>

<div class="chapter-title"><span>05</span><h2>插件生态与热重载闭环</h2></div>

<div class="chapter-contents">
<a href="/zh-CN/pi-roam/ch05/plugin-architecture"><span>5.1</span><strong>三端 Facet、拷贝式契约边界与六大必需插件</strong><small>v1 SDK</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch05/sources-apply-loop"><span>5.2</span><strong>插件来源管理、排他变更队列与 Apply/Restart 边界</strong><small>sources · apply</small><b>→</b></a>
</div>

<div class="chapter-title"><span>06</span><h2>页面宿主、Apps、Widgets 与终端</h2></div>

<div class="chapter-contents">
<a href="/zh-CN/pi-roam/ch06/page-apps-extensions"><span>6.1</span><strong>页面宿主、Hold 驻留、Apps 路由与三大 UI 扩展点</strong><small>web · layout</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch06/widgets-terminals"><span>6.2</span><strong>沙箱 HTML Widgets 与 pi-env 持久化终端</strong><small>LAB R.3</small><b>→</b></a>
</div>

<div class="chapter-title"><span>R</span><h2>参考资料</h2></div>

<div class="chapter-contents">
<a href="/zh-CN/pi-roam/reference/cli-and-paths"><span>R.1</span><strong>CLI 命令、标志与跨平台路径规范</strong><small>bin.ts · files.ts</small><b>→</b></a>
<a href="/zh-CN/pi-roam/reference/api-and-plugins"><span>R.2</span><strong>v1 API 入口、44 个内置插件与性能约束</strong><small>44 plugins</small><b>→</b></a>
</div>

---

[返回技术文库 →](/zh-CN/)
