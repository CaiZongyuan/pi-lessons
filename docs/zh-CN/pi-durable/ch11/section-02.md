---
title: "Chord v2 深度集成：StoreStorage 与 registryReader"
---

<div class="section-kicker">PI DURABLE / 11.2 · CHORD v2 INTEGRATION</div>

# Chord v2 深度集成：`StoreStorage` 与 `registryReader`

---

在 `Pi Durable 1.0.3` 第 8.1 节中，Chord 还只是一个 8 千行代码的 JSON 增量复制库，通过 `replicatedState()` 对接。到 **`v1.11.0`**，`@earendil-works/chord` 已扩展为超过 8.5 万行的完整跨进程活对象与插件热重载运行时（支撑整个 [Pi Roam](/zh-CN/pi-roam/) 平台），并与 `pi-durable` 在**四条明确的架构接缝**上深度融为一体。

## 接缝一：统一持久化存储 `StoreStorage`

`packages/durable/src/storage/store/storage.ts` 实现了基于 Chord v2 `ChordStore` 的持久化后端 **`StoreStorage`**，使 Durable 会话与业务插件数据共享同一份 SQLite 数据库与 Outbox 同步日志：

- **独占命名空间注册**：`StoreStorage.open(store, owner, context)` 在 `ChordStore` 内以独占 `owner` 申领注册 Durable 的全部核心表（`Conversations`、`Entries`、`EntryHeads`、`RecordIds`、`Submissions`、`Tasks`）与文档命名空间。
- **共享 ID 分配与单事务组提交**：复用 Chord 的全局单调 ID 分配器，并通过 **`ChordStore.commitSeries(...)`** 把 Durable 的一次组提交压进同一个底层事务，每个批次仅产生一条统一的 `seq` 与 Outbox 记录——这让 `pi.backup` 与 Chord 同步引擎可以直接跨设备增量同步整个 Durable 会话！
- **跨宿主原子发布批次**：实现 `Storage.publishing(publish, context)` 并委托给 Chord 宿主批次 `batch.within(...)`，保证所有观察 Durable 状态的 Chord 对象在同一次宿主发布批次内一致更新，不出现半更新视图。

## 接缝二：插件热重载桥 `registryReader`

当 Pi Roam 在线热重载某个工具或钩子插件时，正在运行的 Durable Harness 如何在不重启进程的前提下感知新注册表？

答案是 `packages/durable/src/harness/registry-reader.ts` 提供的 **`registryReader(chordRegistryValue, context)`**：

- 把 Chord 的响应式注册表值 `RegistryValue<RegistrySnapshot>` 适配为 Durable 原生的 `RegistryReader`（提供 `snapshot()` 与运行在 Chord 组合批次内的同步 `subscribe()`）；
- 每当 Chord 完成一次四阶段热重载并原子提交新注册表贡献时，Durable Harness 在同一批次内立即采纳新的工具定义、钩子与系统提示词片段。

## 接缝三：零缓冲响应式观察桥

- **统一 Watch 契约**：Durable 的 `WatchHandle`、`WatchCall`、`WatchEnd` 直接重导出自 `@earendil-works/chord/watch`，两者共享完全相同的 `PendingOps` 折叠逻辑（超 10,000 op 坍缩为根替换）。
- **同步适配器**：Durable 的同步观察原语（`observeDoc`、`observeConversation`、`observeTaskGraph`、`observeCommits`）直接驱动 Chord 对象的 `self.follow` / `whileFollowed` 成员，省去中间异步队列的双重缓冲；一旦底层 Session 关闭，观察器立即发出 `failed` 终结信号，促使 Chord 远程持有者干净重连至替代会话。

## 接缝四：共享底层原语子入口

为了避免在 `chord`、`pi-durable`、`pi-env` 与 `pi-roam` 之间重复造轮子，多项基础设施在 `v1.4.0`–`v1.11.0` 下沉为 `@earendil-works/chord/*` 公共子路径：

| 共享子路径 | 提供的公共原语 | 复用方 |
| --- | --- | --- |
| `@earendil-works/chord/context` | `Context`、`BACKGROUND_CONTEXT`、`withTelemetry`、`traceIn` | `pi-durable`、`pi-env`、`pi-roam` |
| `@earendil-works/chord/delta` | 事务化 JSON 增量追踪器与 `appendText` | `pi-durable`、HTML Widget 桥 |
| `@earendil-works/chord/output` | `OutputBuffer`、`Progress` 流式输出裁剪 | `pi-durable` 工具进度、终端输出 |
| `@earendil-works/chord/sqlite` | `SqliteDatabase`、`applySqliteMigrations`、`BOUND_LIMIT`（含 `/node`、`/cloudflare`） | `SqliteStorage`、`ChordStore` |
| `@earendil-works/chord/telemetry-sqlite` | `createSqliteTelemetry()` 可移植本地追踪库 | `pi-durable`、`pi-roam` |

> **延伸阅读**
> 想完整了解 Chord 的对象生命周期、`tx.check` 缓存表、Wire v5 `K=2` 流控窗口与四阶段热重载机制，请继续阅读第三本书 **[Pi Roam 第 1 章：Chord 运行时底座](/zh-CN/pi-roam/ch01/chord-kernel)**。

> 来源：`packages/durable/src/storage/store/storage.ts`、`packages/durable/src/harness/registry-reader.ts`、`packages/chord/package.json`
