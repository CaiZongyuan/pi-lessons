---
title: "角色阶梯、Rule (c) 封顶与 World 内存权限引擎"
---

<div class="section-kicker">PI ROAM / 3.2 · ROLES & THE WORLD</div>

# 角色阶梯、Rule (c) 封顶与 World 内存权限引擎

---

如果一个会话里的智能体对自己的会话拥有完全编辑权，它就能随意修改从上层 `Project` 或 `Global` 继承下来的模型密钥、项目文档甚至本机配置吗？绝对不行。Pi Roam 用一套简洁而严密的 **角色阶梯 + Rule (c) 封顶 + `here` Tick + 临时提权** 机制回答了这个问题，并由内存计算引擎 **`World`** 在零 SQL 查询延迟下完成全部准入判断。

## 主体、角色阶梯与私有工作区

Things 层的权限主体（Party）分为三类：`{ kind: "person" }`、`{ kind: "group" }` 与 **`{ kind: "agent", session }`**（把特定会话的智能体作为一等公民纳入统一授权模型）。

角色按权限从低到高排成五级阶梯（Rungs，见 `src/things/role-at.ts`、`rung-table.ts`、`thing-rung.ts`）：

```text
none  <  viewer  <  participant  <  editor  <  admin
```

- **默认向下继承**：在祖先工作区授予某人的角色会沿工作区树向下继承。
- **Private（私有工作区）**：一旦某工作区标记为 `Private`，它会**阻断来自上层的所有继承角色（唯有 `admin` 例外）**，保证私密项目或提权会话不会被上层访客顺带看到。

## Rule (c) 封顶、`here: true` Tick 与临时提权

当主体站在**后代工作区**（例如 `Session`）访问一个定义在**祖先工作区**（例如 `Project` 或 `Global`）的 Thing 时，触发 Things 层最核心的安全规则——**Rule (c)**（见 `apps/roam/src/things/rules.ts:138-149`）：

> **经验法则（Rule c）**
> 跨层继承访问祖先工作区的 Thing 时，调用方在该 Thing 上的有效角色会被**自动封顶在 `Participant`**（除非调用方本身就是该祖先工作区的 `Admin`，或获得了显式**临时提权 Elevation**）。

这带来两个立竿见影的工程安全收益：

1. **会话 Agent 天然受限**：创建会话时，该会话自己的 Agent 在本会话工作区是 `Editor`（能创建本会话产物、编辑本会话文档），但当它触碰继承自 `Project` 或 `Global` 的共享文档与配置时，Rule (c) 自动把它封顶为 `Participant`——只能读或使用，无法篡改上层资产。
2. **`here: true` 例外（就地能力）**：有些能力必须依据调用方在**当前所在工作区**的未封顶角色来授权，例如 `Global` 里注册的本机执行环境（`Machine`）上的 `Use` tick。声明 `here: true` 的 tick 按“调用方在请求工作区的未封顶角色”求值，且不直接暴露对象成员，只作为下游能力判定依据。
3. **临时提权（Elevations，`src/things/elevations.ts`、`session-elevations.ts`）**：当 Agent 确实需要修改上层配置或安装插件时，它通过 `__ask_elevation` 向人类收件箱发起请求；人类批准后授予临时 `Admin`（可设过期时间或随时 Take back 撤回）。**安全联动**：若批准的提权范围高于当前会话，系统自动把该会话标记为 **`Private`**，防止无关协作者搭便车利用提权后的 Agent。

## World 引擎：零 SQL 准入、无存在性预言机与并发删除重跑

`ThingsStore`（`src/things/store.ts`）是所有 Things 表的**唯一写入者**，每次写入都通过 Chord 的 `tx.check` 包装 `guarded(...)`，把权限检查与 SQLite 写入收拢为同一次原子裁决；而 **`World`**（`src/things/world.ts`、`caches.ts`、`world-views.ts`）通过 `self.subscribeCommit` 紧贴每次提交，在内存中维护派生索引：

- **活跃缓存表**：仅常驻 `where: { archivedAt: 0 }` 的活跃行，归档历史不占内存。
- **选择性记忆化（Selective Memoization）**：只缓存非叶子容器工作区与被主动观察工作区的 `WorkspaceAccess`，**刻意不为海量叶子会话建立常驻缓存**，控制内存上限。
- **零 SQL 准入（`Gives`）**：`World` 实时维护 `Gives { workspace, callerKey }`，直接喂给每个 Kind 的 `admitThing`——对象准入路径 **0 次 SQL 查询**。
- **零存在性预言机（Zero Existence Oracle）**：无论目标 Thing 是“根本不存在”、“被隐藏”还是“无权访问”，对外返回的都是**完全一致的 `denied`**，彻底堵死枚举探测漏洞。
- **崩溃安全删除与 `RunningCalls` 重跑（`lifecycle.ts`、`removal.ts`、`calls.ts`）**：永久删除在一次提交内切断主行并派发持久化清理任务（`pi.things.retire`、`remove`、`gone`、`sign-out`）。针对“删除瞬间仍有并发方法调用在途”的竞态，`RunningCalls` 追踪在途调用，待它们全部排干后**再次执行 `deleted` / `workspaceGone` 清理钩子**，防止慢写入把已删记录死灰复燃。

<LiveLab id="R.2" />

> **这对你意味着什么：**
> - 不必为每个插件手写“Agent 不能改全局配置但能用全局机器”的特殊判断：Rule (c) 封顶 + `here: true` tick 已经把这套边界统一建模。
> - 调试权限拒绝时，记住 `denied` 本身刻意不区分“不存在”与“没权限”，排查应检查工作区的 `Private`、Quiet Place、`override` 隐藏与调用方在祖先层的角色。

> 来源：`apps/roam/src/things/rules.ts`、`apps/roam/src/things/role-at.ts`、`apps/roam/src/things/elevations.ts`、`apps/roam/src/things/world.ts`、`apps/roam/src/things/store.ts`、`apps/roam/src/things/calls.ts`
