---
title: "对话流虚拟化渲染与派生全文搜索"
---

<div class="section-kicker">PI ROAM / 4.3 · TRANSCRIPT & SEARCH</div>

# 对话流虚拟化渲染与派生全文搜索

---

当一个持久会话连续跑上几百轮、夹杂着长代码块、公式、流程图与高频 Token 流时，前端渲染与全局搜索面临两个经典性能瓶颈：**超长 DOM 列表掉帧与滚动锚点抖动**，以及**跨数百个休眠会话检索历史消息却不能把所有 Worker 全部唤醒**。Pi Roam 分别用 `plugins/transcript/` 与 `plugins/search/` 解决了这两个问题。

## 对话流渲染：`content-visibility` 与流式呈现

`plugins/transcript/` 刻意没有引入复杂的 JS 绝对定位虚拟列表库（避免动态折叠代码块、LaTeX 公式或图片加载高度突变时计算错位），而是结合 Durable v1.11 的**窗口化观察（`ConversationWindow` + `ConversationTranscript`）**与现代 CSS 原语构建轻量长列表：

- **原生跳过绘制**：利用 `content-visibility: auto` 配合 `contain-intrinsic-block-size: auto 0px`，让视口外的历史轮次跳过布局与绘制。
- **滑窗与裁尾参数**：前端默认维护 `KEEP_ROWS = 30`、`STEP_ROWS = 10`（向上翻页增量加载）与 `TRIM_PAST = 100`（向下回到最新位置后裁减过度展开的旧 DOM 节点）。
- **Safari 兼容锚定**：针对 Safari `< 27` 版本在底部锚定滚动时的跳动缺陷，启用逆序 Flex（reverse-flex）锚定回退策略，确保流式输出新行时阅读位置稳定。
- **4 级细节切换与流畅字流**：读者可按需在 4 档 `DetailLevel`（从极简只看最终结论，到展开思考块、工具参数与底层诊断）间切换；流式正文通过 Elanor 的 `Ticker` 与 `TextReveal` 做逐字平滑显现，抹平网络分包抖动。
- **按需引擎与 64 行窗口高亮（`src/web/engines.ts`、`src/api/v1/web/code-colors.ts:50`）**：Shiki 代码高亮、KaTeX 数学公式与 Pele 图表引擎均延迟加载，超长代码块按 `BLOCK_LINES = 64`（`src/api/v1/web/code-colors.ts:50`）分窗高亮并缓存语法状态，首屏与流式帧耗时保持在个位数毫秒。

## 派生全文搜索：`server/search.sqlite` 与零唤醒检索

全站检索（`plugins/search/`）必须能在不唤醒任何休眠 Session Worker 的前提下，毫秒级搜遍你有权查看的全部历史对话：

1. **独立的派生索引库**：所有全文索引存放在 **`<data>/server/search.sqlite`** 中。因为它是完全可重建的派生数据，**备份系统（`pi.backup`）刻意将其排除在备份集之外**，保持备份小巧。
2. **开窗批量推送**：当任意 Session Worker 处于打开状态并有新消息落盘提交时，Worker 批量把已提交的消息文本异步推送给 Server 写入 FTS 索引。
3. **权限实时过滤**：前端发起 `SessionSearch` 时，Server 直接在 `search.sqlite` 上完成 FTS 查询，再经由内存里的 `SessionAccess` 逐条过滤掉当前用户无权访问的会话——全程 **0 个 Worker 被唤醒**，也不暴露任何无权会话的存在性。

> **这对你意味着什么：**
> - 即使某个会话已经跑了几百轮，打开页面只会加载尾部的窗口切片，翻看旧记录时平滑向上分页。
> - `search.sqlite` 损坏或删除后随时可从各会话的持久化存储重建，不会丢失任何真实对话历史。

> 来源：`apps/roam/plugins/transcript/`、`apps/roam/plugins/search/`、`apps/roam/src/web/engines.ts`、`apps/roam/src/api/v1/web/code-colors.ts`
