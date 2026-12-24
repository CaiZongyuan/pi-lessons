---
title: "Delta 增量、SQLite 缓存表与 tx.check 原子决策"
---

<div class="section-kicker">PI ROAM / 1.2 · STORE & DELTA</div>

# Delta 增量、SQLite 缓存表与 tx.check 原子决策

---

Chord 同时承担了跨进程状态同步与本地持久化存储两项职责。为了让浏览器流式接收 LLM Token 与百级工作区权限变更时既快又严密，Chord 在底层将 **Delta 增量追踪器**、**SQLite 表引擎**与**内存缓存表**耦合进同一个原子提交步骤。

## Delta 增量与受信任不可变所有权

在 `packages/chord/src/delta/` 中，对象拥有的命名文档（`self.document`，见 `design.md` §9）通过 `self.tx(async (tx) => ...)` 事务化修改，由草稿追踪器（`tracker.ts`、`draft.ts`）生成紧凑的结构化操作序列（共 **7 种 Ops**）：

- **`"s"`（set）**：设置对象键或嵌套路径。
- **`"d"`（delete）**：删除对象键。
- **`"a"`（append）**：字符串尾部追加——正是它让 LLM 流式输出每个 Token 时只需发送极短增量（Wire v5 下仅 **23 B**），而不必重传整段历史文本。
- **`"t"`（truncate）**：字符串原地截断（用于流式回退或长度裁剪）。
- **`"p"`（splice）**：数组切片插入/删除，配合 `self.ordered` 驱动大型有序列表增量更新。
- **`"m"`（move / reorder）**：数组元素原地重排/置换，避免把顺序调整拆成高成本的删改重建。
- **`"r"`（replace）**：整根替换。

为了避免高频增量更新在 V8 堆上制造垃圾，Chord 采用**受信任不可变所有权（Trusted Immutable Ownership，`apply-immutable-trusted.ts`）**——通过结构共享传递新快照，**不做防御性深拷贝，也不调用 `Object.freeze`**。

下游消费与跨链接排队共享 `PendingOps`（`src/delta/pending.ts`）与统一观察接口 `Watch<T>`（`src/watch.ts`，同时被 `pi-durable` 复用）：异步监听器永远按顺序一次只执行一个批次，期间新到的变更折叠进 `PendingOps`；一旦累计超过 **10,000 条折叠操作**，自动坍缩为单条根替换 `[["r", newest]]`，保证慢消费者永远不会撑爆内存或反压拖死写入端。

## SQLite 存储、无回滚表演化与 Outbox 同步

Chord 抽象了可移植 SQLite 适配器：在 Node 侧直接使用内置 `node:sqlite`（`src/sqlite/node.ts`），在边缘场景亦提供 Cloudflare Durable Objects 适配器（`src/sqlite/cloudflare.ts`）。

持久化表通过 `defineTable` 与 `evolveTable`（`src/store/table.ts`、`table-evolve.ts`、`table-migration.ts`）声明演化链：

| 演化原语 | 运行时行为 | 关键约束 |
| --- | --- | --- |
| `rename` / `add` / `drop` / `index` | 原子 DDL 变更并更新元数据目录 `chord_tables` | 仅单向前进，**刻意不提供 down-migration** |
| `json` / `update` | 按 Schema 对 JSON 列或表行做声明式升级 | 目录表 `chord_tables` 钉住 `(version, state, fingerprint)` |
| `rows`（急迫行迁移） | 按 **每批 100 行** 分块执行数据迁移，避免长事务锁死 | 迁移期间对象的 `readyTimeout` 自动暂停 |

每次存储提交还会同步写入 Outbox 记录（`src/store/outbox.ts`、`src/sync/`），支撑 `uploadSession` / `pullSession` / `foldSession` 增量同步——这正是 Pi Roam 的 `pi.backup` 插件在不停服状态下完成备份与恢复的基础。

## 内存缓存表、`tx.check` 两阶段提交与命名查询探针

Pi Roam 的权限引擎（World）需要在每次操作时检查工作区继承链、策略锁与角色阶梯。如果每次写入都在事务外先读内存再写 SQLite，就会出现典型的 TOCTOU（检查时与使用时不一致）漏洞；若全走多表 SQL 联查，高并发交互又会变得迟钝。

Chord 在 `src/store/cache.ts`、`cache-overlay.ts`、`cache-commit.ts` 中给出了极优雅的解法：

1. **声明式缓存表 `self.cache(table, opts)`**：把活跃元数据表（如 `where: { archivedAt: 0 }`）常驻内存，支持投影 `columns`/`map`、字符串驻留 `intern`、等值与前缀索引（`byEq` / `byPrefix`）以及有序视图 `ordered`。存储提交步骤会自动维护缓存一致性。
2. **步骤校验 `tx.check((read) => ...)`（核心不变量）**：
   - 在提交步骤的**第一阶段**同步执行。
   - `read` 看到的是 **`已采纳的缓存表 + 同一提交组内前面步骤尚未落盘的 Overlay`**。
   - 若校验函数抛出业务拒绝错误，整个提交干净中止，**绝不会把宿主对象标为 `broken`**。
3. **提交内发布钩子 `self.subscribeCommit(cb)`**：在写入 Promise 解析**之前**，于同一次提交的发布阶段同步通知依赖多张表的派生物化视图（如 Pi Roam 的 `World`），确保任何调用方在 `await write()` 返回后的下一微任务读取缓存时，看到的永远是已更新状态。
4. **命名 SQL 查询与智能探针（`src/store/live-query.ts`、`src/store/skip.ts:34`）**：对于不适合全量常驻内存的大表，`self.queries(...)` 暴露带索引的实时查询。`tx.update` 会精确追踪被修改的列——未受影响的实时查询零成本跳过；受影响的查询每次提交最多执行 **`PROBES_PER_READ = 8`**（定义于 `packages/chord/src/store/skip.ts:34`）次带键 SQL 探针（Keyed Probes）做局部判定，超过阈值则直接回退到全量重查。

> **这对你意味着什么：**
> - 把权限判断、策略锁（`checkLocks`）和唯一性约束全部写进 `tx.check`，即可获得“内存级读取延迟 + SQLite 级原子一致性”，彻底消灭检查与写入之间的并发缝隙。
> - `Ordered` 成员配合 `project` 回调支持懒投影，只有落入前端可视窗口的行才会构造完整投影对象。

> 来源：`packages/chord/docs/design.md` §9（Documents）/ §10（Store）、`packages/chord/src/delta/`、`packages/chord/src/watch.ts`、`packages/chord/src/store/cache.ts`、`packages/chord/src/store/cache-commit.ts`、`packages/chord/src/store/live-query.ts`、`packages/chord/src/store/skip.ts`、`packages/chord/src/store/table-migration.ts`
