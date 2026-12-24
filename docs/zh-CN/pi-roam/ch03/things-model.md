---
title: "工作区树、Thing 继承覆盖与协同共享文本"
---

<div class="section-kicker">PI ROAM / 3.1 · THINGS LAYER</div>

# 工作区树、Thing 继承覆盖与协同共享文本

---

在一个同时容纳着模型配置、项目文档、工具开关、执行机器、MCP 服务器、秘密凭据与数十个会话的平台里，如果每个插件各自发明一套“全局设置 + 项目覆盖 + 会话开关 + 权限表”，整个系统很快会失控。Pi Roam 在底座中内置了统一的 **Things 层**（`apps/roam/src/things/`，由核心 Facet `pi.things` 提供），让所有插件共享同一套**树形继承模型与实体生命周期**。

## 工作区树、Thing、Kind 与 Interface

- **Workspace（工作区）**：构成一棵以 `PI_WORKSPACE` 为根的树（数据库存储名 `"Root"`，界面通过 `src/things/names.ts` 渲染为 **`Global`**）。常见层级如 `Global → Project (pi.coding.project) → Session (pi.sessions.session)`。工作区类型可声明 `leaf: true`（不可再嵌套子工作区）、`agent: true`（承载自主 Agent），以及 `making` 回调——在创建工作区的**同一次原子提交**中生成 `fixed`（不可删除）或 `starter`（初始附带）Thing。
- **Thing（事物）与 Kind（种类）**：每个 Thing 归属于某个具体工作区和 Kind（通过 `<plugin>Plugin.thing` 注册，例如 Markdown 文档、编码工具包、SSH 机器、HTML Widget）。
- **Interface（接口）**：多个不同插件的 Kind 可以共同实现同一个接口（`<plugin>Plugin.interface`），例如 `Machine`、`ModelProvider`、`AgentTools`、`Vault`。消费方只需按接口订阅，就能自动发现所有新装插件提供的同类能力。

## 继承、叠加、覆盖与安静区（`accessHere`）

位于上层工作区的 Thing 默认会向下流动到所有后代工作区，具体的可见性由 `apps/roam/src/things/rules.ts`（第 88–105 行）中的 **`accessHere`** 严格裁定：

| 机制 / 种类属性 | 语义与生效边界 | 典型案例 |
| --- | --- | --- |
| **Additive（叠加型，默认）** | 同一工作区允许多个实例；所有祖先的 Thing 全部向下生效，除非被下层显式 `hideThing` 禁用 | Markdown 文档、提示词指令、外部登录 |
| **Override（覆盖型，`override: true`）** | 每个工作区最多 1 个实例；距离当前工作区**最近且未被隐藏**的实例胜出。**关键细节**：若你在某层显式禁用了祖先的覆盖型 Thing，该种类在当前层及以下彻底静默，**不会继续向上回退** | 编码工具包（`pi.tools.coding`）、`AGENTS.md`、技能集、会话默认值 |
| **Quiet Place（安静区，`showsThings: false`）** | 切断从祖先向下流动的所有普通 Thing，建立干净的隔离沙箱工作区 | 独立隔离项目、访客演练空间 |
| **Locked Seed（策略锁定种子，`policy.value` + `lock: true`）** | 管理员通过 Device Policy 施加的锁定配置，**强行穿透所有 `hideThing` 与 Quiet Place** | 企业合规审计工具、受控模型路由 |

## 特殊 Thing 生命周期：Seed、Keyed、Kept 与 ThingValue

为了让插件无需手写建表与同步胶水代码，Things 层提供了四种高复用模式：

1. **`seed`**：固定在 `Global` 中的唯一实例（例如各内置工具包与全局默认配置），随插件首次加载自动存在。
2. **`keyed`（确定性 UUIDv5）**：通过 `thingIdFor` 基于稳定业务键生成确定性 ID。即便该 Thing 被删除后再次以相同键重建，原先指向该 ID 的外部引用也能重新挂接。
3. **`kept`（`src/things/kept.ts`、`keep-from-file.ts`）**：由后台 Keeper 循环与磁盘配置文件（如 `pi.json`、`mcp.json`）保持单向同步，并通过配置代次栅栏（Config Generation Fence）防止旧读取覆盖新写入。
4. **`thingValue`**：当一个 Kind 只需要保存一份带版本迁移的 JSON 值时，直接声明 `thingValue` 即可获得键控文档，**无需插件自己建 SQLite 表**。

## 协同共享文本 `TextServer`：折叠与动态锚点

在文档编辑（`plugins/markdown-documents`）等场景中，人和智能体会并发修改同一篇文档。Things 层内置了类 CRDT 字符谱系的共享文本引擎 `textServer`：

- 每次字符插入/删除保留操作谱系，确保多端及 Agent 并发编辑不丢字、不乱序。
- 为防止墓碑（Tombstones）与操作 ID 无限膨胀，当墓碑与元数据超过 **`25% + 16 KiB`** 时，引擎自动触发**折叠（Fold）**并压缩历史（保留最近 `KEEP_MEMBERS = 1024` 成员元数据）。
- 内置可随文本编辑自动漂移的 **`TextAnchor`**，使文档行内评论或划词批注在正文被 Agent 增删段落后依然紧贴原文位置。

> **这对你意味着什么：**
> - 当你在某个项目里“关掉”一个 `override: true` 的工具包，你得到的是“彻底关闭”，而不是“意外回退到 Global 的旧配置”。
> - 写新插件时优先用 `thingValue` 和 `Interface`：你不需要管理 SQLite 表，也能立刻接入整个工作区继承树、权限系统与 UI 设置面板。

> 来源：`apps/roam/src/things/rules.ts`、`apps/roam/src/things/tree.ts`、`apps/roam/src/things/names.ts`、`apps/roam/src/things/kept.ts`、`apps/roam/src/things/keep-from-file.ts`
