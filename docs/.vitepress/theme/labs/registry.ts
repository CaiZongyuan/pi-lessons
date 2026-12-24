import { defineAsyncComponent, type Component } from 'vue'

export interface LabEntry {
  readonly figureId: string
  readonly book: 'Pi 1.04' | 'Pi Durable' | 'Pi Roam'
  readonly title: string
  readonly badge: string
  readonly route: string
  readonly source?: string
  readonly caption?: string
  readonly keywords: readonly string[]
  readonly loader: () => Promise<{ default: Component }>
  readonly props?: Record<string, unknown>
}

export const LAB_ENTRIES: readonly LabEntry[] = [
  // ---- Pi 1.04 Tier 1 ----
  {
    figureId: '3.1',
    book: 'Pi 1.04',
    title: '嵌套 runLoop 与 Steering / Follow-up 队列模拟器',
    badge: '交互模拟 · P1',
    route: '/pi-104/ch03/agent-loop',
    keywords: ['runLoop', 'steering', 'follow-up', 'queue', '循环', '3.1'],
    loader: () => import('./pi104/PiLoopSim.vue'),
  },
  {
    figureId: '3.8',
    book: 'Pi 1.04',
    title: 'agent_end (willRetry) vs agent_settled 多轮运行追踪',
    badge: '多轨追踪 · P6',
    route: '/pi-104/ch03/prompt-lifecycle',
    keywords: ['agent_end', 'agent_settled', 'willRetry', 'context_edit', '重试', '3.8'],
    loader: () => import('./pi104/PiAgentSettledLab.vue'),
  },
  {
    figureId: '2.5',
    book: 'Pi 1.04',
    title: '跨提供商两阶段 transformMessages() 改写实验室',
    badge: '两阶段改写 · P5',
    route: '/pi-104/ch02/wire-apis',
    keywords: ['transformMessages', 'thinking', 'orphan', 'provider', '2.5'],
    loader: () => import('./pi104/PiTransformMessagesLab.vue'),
  },
  {
    figureId: '3.2',
    book: 'Pi 1.04',
    title: '并发工具批量：串行预检 → 并发执行 → 源码序重排',
    badge: '瀑布时序 · P6',
    route: '/pi-104/ch03/agent-loop',
    keywords: ['parallel', 'sequential', 'toolResult', 'waterfall', '并发', '3.2'],
    loader: () => import('./pi104/PiParallelBatchLab.vue'),
  },
  {
    figureId: '2.3',
    book: 'Pi 1.04',
    title: '流式事件语法、异步鉴权与共享 partial 引用追踪',
    badge: '协议状态 · P2',
    route: '/pi-104/ch02/streaming-events',
    keywords: ['stream', 'partial', 'auth', 'SSE', 'event', '2.3', '2.4'],
    loader: () => import('./pi104/PiStreamingAuthLab.vue'),
  },
  {
    figureId: '5.6',
    book: 'Pi 1.04',
    title: '项目信任 6 阶梯与未信任实际加载审计器',
    badge: '信任边界 · P5',
    route: '/pi-104/ch05/resources',
    keywords: ['trust', 'AGENTS.md', 'sessionDir', 'security', '信任', '5.6', '7.5'],
    loader: () => import('./pi104/PiTrustLadderLab.vue'),
  },
  // ---- Pi 1.04 Tier 2 ----
  {
    figureId: '3.7',
    book: 'Pi 1.04',
    title: 'prompt() 10 闸门预检与调度结果探针',
    badge: '闸门探针 · P5',
    route: '/pi-104/ch03/prompt-lifecycle',
    keywords: ['prompt', 'preflight', 'streamingBehavior', 'gate', '3.7'],
    loader: () => import('./pi104/PiPromptGatesLab.vue'),
  },
  {
    figureId: '5.9',
    book: 'Pi 1.04',
    title: '扩展事件 Fail-Closed 与运行模式 UI 降级沙箱',
    badge: '钩子拦截 · P5',
    route: '/pi-104/ch05/extension-events-contexts',
    keywords: ['extension', 'tool_call', 'fail-closed', 'confirm', 'print', '5.9'],
    loader: () => import('./pi104/PiExtensionFailClosedLab.vue'),
  },
  {
    figureId: '6.4',
    book: 'Pi 1.04',
    title: 'Codemode 双边界：宿主机副作用 vs QuickJS 私有上下文',
    badge: '双边界追踪 · P7',
    route: '/pi-104/ch06/codemode',
    keywords: ['codemode', 'QuickJS', 'sandbox', 'nested', '6.4'],
    loader: () => import('./pi104/PiCodemodeBoundaryLab.vue'),
  },
  {
    figureId: '6.6',
    book: 'Pi 1.04',
    title: 'TuiMainScreen vs TuiAltScreen 差异渲染与宽行崩溃模拟',
    badge: '终端差量 · P1',
    route: '/pi-104/ch06/tui',
    keywords: ['TUI', 'TuiMainScreen', 'scrollback', 'ANSI', '6.6'],
    loader: () => import('./pi104/PiTuiDiffLab.vue'),
  },

  // ---- Pi Durable Tier 1 ----
  {
    figureId: 'D.1.4',
    book: 'Pi Durable',
    title: '17-Commit 单轮全周期回溯与任意位点 SIGKILL 预览',
    badge: '端到端黑板 · P7',
    route: '/pi-durable/ch01/section-04',
    keywords: ['17 commit', 'seq', 'SIGKILL', 'atomic', 'D.1.4', 'D.1.5'],
    loader: () => import('./durable/DurableTurnScrubberLab.vue'),
  },
  {
    figureId: 'D.5.3',
    book: 'Pi Durable',
    title: '副作用三明治与磁盘不可区分崩溃窗口实验室',
    badge: '崩溃注入 · P4',
    route: '/pi-durable/ch05/section-03',
    keywords: ['side-effect', 'SIGKILL', 'replay', 'idempotent', 'D.5.3'],
    loader: () => import('./durable/DurableCrashReplayLab.vue'),
    props: { mode: 'sandwich' },
  },
  {
    figureId: 'D.6.5',
    book: 'Pi Durable',
    title: 'pi.tool 双重 replay: "safe" 崩溃恢复校验台',
    badge: '重放策略 · P4',
    route: '/pi-durable/ch06/section-04',
    keywords: ['pi.tool', 'replay', 'safe', 'unsafe', 'interrupted', 'D.6.5'],
    loader: () => import('./durable/DurableCrashReplayLab.vue'),
    props: { mode: 'tool-replay' },
  },
  {
    figureId: 'D.2.4',
    book: 'Pi Durable',
    title: '单一变更队列：安全回滚（ID 空洞）vs Session 中毒注入器',
    badge: '故障注入 · P4',
    route: '/pi-durable/ch02/section-03',
    keywords: ['mutation queue', 'StorageRejected', 'poisoned', 'mintId', 'D.2.3', 'D.2.4'],
    loader: () => import('./durable/DurableMutationQueueLab.vue'),
  },
  {
    figureId: 'D.3.2',
    book: 'Pi Durable',
    title: '9 规则 Transcript → Model Context 逐步派生工作台',
    badge: '分步派生 · P5',
    route: '/pi-durable/ch03/section-02',
    keywords: ['context', 'entries', 'messages', 'hoist', 'missing_result', 'D.3.2'],
    loader: () => import('./durable/DurableContextRulesLab.vue'),
  },
  {
    figureId: 'D.5.7',
    book: 'Pi Durable',
    title: '结构化并发、completing 与两阶段取消树模拟器',
    badge: '并发取消树 · P3',
    route: '/pi-durable/ch05/section-06',
    keywords: ['failFast', 'allSettled', 'completing', 'abort', 'background', 'orphaned', 'D.5.5', 'D.5.7'],
    loader: () => import('./durable/DurableConcurrencyAbortLab.vue'),
  },
  {
    figureId: 'D.4.5',
    book: 'Pi Durable',
    title: '文档语义矩阵、Base+Delta 裁剪与分叉时间旅行器',
    badge: '文档回溯 · P3',
    route: '/pi-durable/ch04/section-03',
    keywords: ['document_revisions', 'checkpointWhen', 'rewindable', 'asOf', 'fork', 'D.4.1', 'D.4.5'],
    loader: () => import('./durable/DurableDocHistoryLab.vue'),
  },
  {
    figureId: 'D.6.2',
    book: 'Pi Durable',
    title: 'Inbox 排空边界（postTools vs final）、pi.live 锁与滞留演示',
    badge: '边界模拟 · P1',
    route: '/pi-durable/ch06/section-01',
    keywords: ['pi.inbox', 'pi.live', 'postTools', 'final', 'stranded', 'D.6.2', 'D.6.3'],
    loader: () => import('./durable/DurableInboxLiveLab.vue'),
  },
  {
    figureId: 'D.9.5',
    book: 'Pi Durable',
    title: 'JSONL 边车 + Commit 标记、fsync 与崩溃截断恢复模拟器',
    badge: '存储崩溃 · P4',
    route: '/pi-durable/ch09/section-03',
    keywords: ['JSONL', 'sidecar', 'fsync', 'JsonlCorruptionError', 'GC', 'D.9.4', 'D.9.5'],
    loader: () => import('./durable/DurableJsonlCrashLab.vue'),
  },

  // ---- Pi Durable Tier 2 ----
  {
    figureId: 'D.6.6',
    book: 'Pi Durable',
    title: 'Compaction 双阈值预算与并发压缩 stale 竞态演示',
    badge: '阈值竞态 · P3',
    route: '/pi-durable/ch06/section-05',
    keywords: ['compaction', 'reserveTokens', 'backgroundTokens', 'stale', 'D.6.6', 'D.6.7'],
    loader: () => import('./durable/DurableCompactionRaceLab.vue'),
  },
  {
    figureId: 'D.5.2',
    book: 'Pi Durable',
    title: '任务 5 状态机与 6 规则步检优先级排错器',
    badge: '步检排错 · P5',
    route: '/pi-durable/ch05/section-02',
    keywords: ['task', 'step check', 'faulted', 'checkpoint', 'D.5.1', 'D.5.2'],
    loader: () => import('./durable/DurableTaskStepCheckLab.vue'),
  },
  {
    figureId: 'D.7.3',
    book: 'Pi Durable',
    title: 'Agent 4 步解析、pi.system 位置 diff 与热重载实验室',
    badge: '解析管线 · P5',
    route: '/pi-durable/ch07/section-02',
    keywords: ['pi.agent', 'pi.system', 'hot-reload', 'cache', 'D.7.3', 'D.7.7'],
    loader: () => import('./durable/DurableAgentResolutionLab.vue'),
  },
  {
    figureId: 'D.8.4',
    book: 'Pi Durable',
    title: '观察器管线、事件批序与慢消费者 (>100 帧) 折叠模拟',
    badge: '折叠模拟 · P1',
    route: '/pi-durable/ch08/section-02',
    keywords: ['watch', 'Chord', 'coalescing', '100', 'watchEvents', 'D.8.3', 'D.8.4'],
    loader: () => import('./durable/DurableObserverCoalesceLab.vue'),
  },

  // ---- Pi Roam v1.11.0 ----
  {
    figureId: 'R.1',
    book: 'Pi Roam',
    title: 'Chord 四阶段热重载、闭包回退与旧工作排干模拟器',
    badge: '热重载状态机 · P3',
    route: '/pi-roam/ch01/chord-wire-reload',
    source: 'packages/chord/src/host/reload-cycle.ts · staging.ts · apps/roam/src/base-code.ts',
    caption: '切换 4 种故障/重载情景并单步推进，观察闭包回退、old: true 旧调用排干、5s 封口超时与底座修改阻断 Web 发布的不变量。',
    keywords: ['Chord', 'reload', 'staging', 'closure', 'old work', 'restartNeeded', 'R.1'],
    loader: () => import('./roam/RoamChordReloadLab.vue'),
  },
  {
    figureId: 'R.2',
    book: 'Pi Roam',
    title: 'World 继承覆盖、Rule (c) 封顶与 here Tick 权限探索器',
    badge: '权限求值 · P5',
    route: '/pi-roam/ch03/roles-world-engine',
    source: 'apps/roam/src/things/rules.ts · world.ts · elevations.ts',
    caption: '沿 Global → Project → Session 三级工作区切换主体身份、Private 围栏、Quiet Place、设备策略锁与临时提权，验证零存在性预言机与 tx.check 原子裁决。',
    keywords: ['Things', 'World', 'Rule (c)', 'here', 'override', 'Private', 'Elevation', 'R.2'],
    loader: () => import('./roam/RoamWorldAccessLab.vue'),
  },
  {
    figureId: 'R.3',
    book: 'Pi Roam',
    title: '多进程边界、Wire v5 K=2 穿窗与不透明 Widget / PTY 隔离台',
    badge: '三通道边界 · P7',
    route: '/pi-roam/ch06/widgets-terminals',
    source: 'packages/chord/src/remote/provider.ts · apps/roam/plugins/html-widgets/ · plugins/terminals/',
    caption: '在单个浏览器标签页内分别操纵 Chord K=2 状态流控与结果穿窗、不透明源 HTML Widget 沙箱以及 pi-env 持久化终端（崩溃/重启/权限降级存活）。',
    keywords: ['K=2', 'PendingOps', 'HTML Widget', 'opaque origin', 'pi-env', 'PTY', 'CLOSE_ACCESS', 'R.3'],
    loader: () => import('./roam/RoamMultiProcessLab.vue'),
  },
  {
    figureId: 'R.4',
    book: 'Pi Roam',
    title: '55 MiB 会话 Worker、Acting/Shaping 与 Code Mode 审批休眠重放台',
    badge: '内存与重放 · P4',
    route: '/pi-roam/ch04/harness-codemode',
    source: 'apps/roam/src/worker.ts · plugins/harness/codemode.ts · plugins/sessions/',
    caption: '追踪侧边栏零唤醒读取、Worker 55 MiB USS 预算、QuickJS 64 MiB 线程在 beforeTool 人工审批挂起时退出休眠并在批准后从日志确定性重放的全流程。',
    keywords: ['55 MiB', 'QuickJS', 'codemode', 'thingTools', 'thingHarness', 'RequestSettled', 'R.4'],
    loader: () => import('./roam/RoamHarnessCodemodeLab.vue'),
  },
]

const labMap = new Map<string, LabEntry>(LAB_ENTRIES.map((entry) => [entry.figureId, entry]))
const asyncCache = new Map<string, Component>()

export function getLabEntry(figureId: string): LabEntry | undefined {
  return labMap.get(figureId)
}

export function getLabComponent(figureId: string): Component | null {
  const entry = labMap.get(figureId)
  if (!entry) return null
  const cached = asyncCache.get(figureId)
  if (cached) return cached
  const comp = defineAsyncComponent(entry.loader)
  asyncCache.set(figureId, comp)
  return comp
}

export const PiOverflowCostLabAsync = defineAsyncComponent(
  () => import('./pi104/PiOverflowCostLab.vue'),
)
