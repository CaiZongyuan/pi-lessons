import { defineAsyncComponent, type Component } from 'vue'

export interface LabEntry {
  readonly figureId: string
  readonly book: 'Zero to Hero' | 'Pi Agent' | 'Pi Durable' | 'Pi Roam'
  readonly title: string
  readonly titleEn?: string
  readonly badge: string
  readonly route: string
  readonly routeEn?: string
  readonly source?: string
  readonly caption?: string
  readonly keywords: readonly string[]
  readonly loader: () => Promise<{ default: Component }>
  readonly props?: Record<string, unknown>
}

export const LAB_ENTRIES: readonly LabEntry[] = [
  {
    figureId: 'Z.0',
    book: 'Zero to Hero',
    title: 'Zero to Hero：从 15 行流式调用到一人一台 Pi 六阶段演进台',
    titleEn: 'Zero to Hero: 6-Stage Evolution from 15-Line Stream to Pi Roam',
    badge: 'Zero to Hero · Z.0',
    route: '/',
    source: 'packages/ai · packages/agent · packages/durable · packages/env · apps/roam',
    caption: 'Build-and-break progression across Pi Agent, Pi Durable, pi-env, and Pi Roam (v1.11.0).',
    keywords: ['zero to hero', 'evolution', 'mini-pi', 'SIGKILL', 'pi-env', 'Pi Roam', 'Z.0'],
    loader: () => import('./ZeroToHeroEvolutionLab.vue'),
  },

  {
    figureId: '3.1',
    book: 'Pi Agent',
    title: '嵌套 runLoop 与 Steering / Follow-up 队列模拟器',
    titleEn: 'Nested runLoop & Steering / Follow-up Queue Simulator',
    badge: 'Interactive · P1',
    route: '/pi-agent/ch03/agent-loop',
    keywords: ['runLoop', 'steering', 'follow-up', 'queue', '循环', '3.1'],
    loader: () => import('./pi104/PiLoopSim.vue'),
  },
  {
    figureId: '3.8',
    book: 'Pi Agent',
    title: 'agent_end (willRetry) vs agent_settled 多轮运行追踪',
    titleEn: 'agent_end (willRetry) vs agent_settled Multi-Turn Trace',
    badge: 'Multi-Track · P6',
    route: '/pi-agent/ch03/prompt-lifecycle',
    routeEn: '/pi-agent/ch03/agent-loop',
    keywords: ['agent_end', 'agent_settled', 'willRetry', 'context_edit', '重试', '3.8'],
    loader: () => import('./pi104/PiAgentSettledLab.vue'),
  },
  {
    figureId: '2.5',
    book: 'Pi Agent',
    title: '跨提供商两阶段 transformMessages() 改写实验室',
    titleEn: 'Two-Pass Cross-Provider transformMessages() Lab',
    badge: 'Two-Pass · P5',
    route: '/pi-agent/ch02/wire-apis',
    routeEn: '/pi-agent/ch02/streaming-and-wire-apis',
    keywords: ['transformMessages', 'thinking', 'orphan', 'provider', '2.5'],
    loader: () => import('./pi104/PiTransformMessagesLab.vue'),
  },
  {
    figureId: '3.2',
    book: 'Pi Agent',
    title: '并发工具批量：串行预检 → 并发执行 → 源码序重排',
    titleEn: 'Parallel Tool Batch: Serial Preflight → Concurrent Run → Source-Order Reorder',
    badge: 'Waterfall · P6',
    route: '/pi-agent/ch03/agent-loop',
    keywords: ['parallel', 'sequential', 'toolResult', 'waterfall', '并发', '3.2'],
    loader: () => import('./pi104/PiParallelBatchLab.vue'),
  },
  {
    figureId: '2.3',
    book: 'Pi Agent',
    title: '流式事件语法、异步鉴权与共享 partial 引用追踪',
    titleEn: 'Streaming Event Grammar, Async Auth & Shared Partial Reference Lab',
    badge: 'Protocol · P2',
    route: '/pi-agent/ch02/streaming-events',
    routeEn: '/pi-agent/ch02/streaming-and-wire-apis',
    keywords: ['stream', 'partial', 'auth', 'SSE', 'event', '2.3', '2.4'],
    loader: () => import('./pi104/PiStreamingAuthLab.vue'),
  },
  {
    figureId: '5.6',
    book: 'Pi Agent',
    title: '项目信任 6 阶梯与未信任实际加载审计器',
    titleEn: '6-Rung Project Trust Ladder & Untrusted Load Auditor',
    badge: 'Trust Boundary · P5',
    route: '/pi-agent/ch05/resources',
    routeEn: '/pi-agent/ch05/config-trust-extensions',
    keywords: ['trust', 'AGENTS.md', 'sessionDir', 'security', '信任', '5.6', '7.5'],
    loader: () => import('./pi104/PiTrustLadderLab.vue'),
  },

  {
    figureId: '3.7',
    book: 'Pi Agent',
    title: 'prompt() 10 闸门预检与调度结果探针',
    titleEn: 'prompt() 10-Gate Preflight & Dispatch Probe',
    badge: 'Gate Probe · P5',
    route: '/pi-agent/ch03/prompt-lifecycle',
    routeEn: '/pi-agent/ch03/agent-loop',
    keywords: ['prompt', 'preflight', 'streamingBehavior', 'gate', '3.7'],
    loader: () => import('./pi104/PiPromptGatesLab.vue'),
  },
  {
    figureId: '5.9',
    book: 'Pi Agent',
    title: '扩展事件 Fail-Closed 与运行模式 UI 降级沙箱',
    titleEn: 'Extension Fail-Closed Hook & Run-Mode UI Fallback Sandbox',
    badge: 'Hook Guard · P5',
    route: '/pi-agent/ch05/extension-events-contexts',
    routeEn: '/pi-agent/ch05/config-trust-extensions',
    keywords: ['extension', 'tool_call', 'fail-closed', 'confirm', 'print', '5.9'],
    loader: () => import('./pi104/PiExtensionFailClosedLab.vue'),
  },
  {
    figureId: '6.4',
    book: 'Pi Agent',
    title: 'Codemode 双边界：宿主机副作用 vs QuickJS 私有上下文',
    titleEn: 'Codemode Dual Boundary: Host Side Effects vs QuickJS Context',
    badge: 'Dual Boundary · P7',
    route: '/pi-agent/ch06/codemode',
    routeEn: '/pi-agent/ch06/mcp-codemode-tui',
    keywords: ['codemode', 'QuickJS', 'sandbox', 'nested', '6.4'],
    loader: () => import('./pi104/PiCodemodeBoundaryLab.vue'),
  },
  {
    figureId: '6.6',
    book: 'Pi Agent',
    title: 'TuiMainScreen vs TuiAltScreen 差异渲染与宽行模拟',
    titleEn: 'TuiMainScreen vs TuiAltScreen Diff Renderer & Wide-Line Lab',
    badge: 'Terminal Diff · P1',
    route: '/pi-agent/ch06/tui',
    routeEn: '/pi-agent/ch06/mcp-codemode-tui',
    keywords: ['TUI', 'TuiMainScreen', 'scrollback', 'ANSI', '6.6'],
    loader: () => import('./pi104/PiTuiDiffLab.vue'),
  },

  {
    figureId: 'D.1.4',
    book: 'Pi Durable',
    title: '17-Commit 单轮全周期回溯与任意位点 SIGKILL 预览',
    titleEn: '17-Commit Single-Turn Scrubber & Arbitrary SIGKILL Preview',
    badge: 'End-to-End · P7',
    route: '/pi-durable/ch01/section-04',
    routeEn: '/pi-durable/ch01/atomic-commit-gate',
    keywords: ['17 commit', 'seq', 'SIGKILL', 'atomic', 'D.1.4', 'D.1.5'],
    loader: () => import('./durable/DurableTurnScrubberLab.vue'),
  },
  {
    figureId: 'D.5.3',
    book: 'Pi Durable',
    title: '副作用三明治与磁盘不可区分崩溃窗口实验室',
    titleEn: 'Side-Effect Sandwich & Indistinguishable Crash Window Lab',
    badge: 'Crash Inject · P4',
    route: '/pi-durable/ch05/section-03',
    routeEn: '/pi-durable/ch05/tasks-sleeping-signals',
    keywords: ['side-effect', 'SIGKILL', 'replay', 'idempotent', 'D.5.3'],
    loader: () => import('./durable/DurableCrashReplayLab.vue'),
    props: { mode: 'sandwich' },
  },
  {
    figureId: 'D.6.5',
    book: 'Pi Durable',
    title: 'pi.tool 双重 replay: "safe" 崩溃恢复校验台',
    titleEn: 'pi.tool Dual replay: "safe" Crash-Recovery Verifier',
    badge: 'Replay Policy · P4',
    route: '/pi-durable/ch06/section-04',
    routeEn: '/pi-durable/ch06/runs-replay-compaction',
    keywords: ['pi.tool', 'replay', 'safe', 'unsafe', 'interrupted', 'D.6.5'],
    loader: () => import('./durable/DurableCrashReplayLab.vue'),
    props: { mode: 'tool-replay' },
  },
  {
    figureId: 'D.2.4',
    book: 'Pi Durable',
    title: '单一变更队列：安全回滚（ID 空洞）vs Session 故障注入器',
    titleEn: 'Mutation Queue: Safe Rollback (ID Holes) vs SessionFailed Injector',
    badge: 'Fault Inject · P4',
    route: '/pi-durable/ch02/section-03',
    routeEn: '/pi-durable/ch02/mutation-queue-failures',
    keywords: ['mutation queue', 'SessionFailed', 'poisoned', 'mintId', 'D.2.3', 'D.2.4'],
    loader: () => import('./durable/DurableMutationQueueLab.vue'),
  },
  {
    figureId: 'D.3.2',
    book: 'Pi Durable',
    title: 'Transcript → Model Context 逐步派生工作台',
    titleEn: 'Transcript → Model Context Rule-by-Rule Derivation Workbench',
    badge: 'Rule Stepper · P5',
    route: '/pi-durable/ch03/section-02',
    routeEn: '/pi-durable/ch03/conversations-context',
    keywords: ['context', 'entries', 'messages', 'hoist', 'missing_result', 'D.3.2'],
    loader: () => import('./durable/DurableContextRulesLab.vue'),
  },
  {
    figureId: 'D.5.7',
    book: 'Pi Durable',
    title: '结构化并发、completing 与两阶段取消树模拟器',
    titleEn: 'Structured Concurrency, completing & Two-Phase Abort Tree Simulator',
    badge: 'Abort Tree · P3',
    route: '/pi-durable/ch05/section-06',
    routeEn: '/pi-durable/ch05/tasks-sleeping-signals',
    keywords: ['failFast', 'allSettled', 'any', 'completing', 'abort', 'orphaned', 'D.5.5', 'D.5.7'],
    loader: () => import('./durable/DurableConcurrencyAbortLab.vue'),
  },
  {
    figureId: 'D.4.5',
    book: 'Pi Durable',
    title: '文档语义矩阵、Base+Delta 裁剪与分叉时间旅行器',
    titleEn: 'Document Semantics Matrix, Base+Delta Pruning & Fork Time-Traveler',
    badge: 'Time Travel · P3',
    route: '/pi-durable/ch04/section-03',
    routeEn: '/pi-durable/ch04/documents-revisions',
    keywords: ['document_revisions', 'checkpointWhen', 'rewindable', 'asOf', 'fork', 'D.4.1', 'D.4.5'],
    loader: () => import('./durable/DurableDocHistoryLab.vue'),
  },
  {
    figureId: 'D.6.2',
    book: 'Pi Durable',
    title: 'Inbox 排空边界（postTools vs final）、pi.live 锁与滞留演示',
    titleEn: 'Inbox Drain Boundaries (postTools vs final), pi.live & Stranded Inputs',
    badge: 'Boundary Sim · P1',
    route: '/pi-durable/ch06/section-01',
    routeEn: '/pi-durable/ch06/runs-replay-compaction',
    keywords: ['pi.inbox', 'pi.live', 'postTools', 'final', 'stranded', 'D.6.2', 'D.6.3'],
    loader: () => import('./durable/DurableInboxLiveLab.vue'),
  },
  {
    figureId: 'D.9.5',
    book: 'Pi Durable',
    title: 'JSONL 边车 + Commit 标记、fsync 与崩溃截断恢复模拟器',
    titleEn: 'JSONL Sidecar + Commit Marker, fsync & Crash Truncation Simulator',
    badge: 'Storage Crash · P4',
    route: '/pi-durable/ch09/section-03',
    routeEn: '/pi-durable/ch09/storage-backends',
    keywords: ['JSONL', 'sidecar', 'fsync', 'flushDir', 'JsonlCorruptionError', 'D.9.4', 'D.9.5'],
    loader: () => import('./durable/DurableJsonlCrashLab.vue'),
  },

  {
    figureId: 'D.6.6',
    book: 'Pi Durable',
    title: 'Compaction 双阈值预算与并发压缩 stale 竞态演示',
    titleEn: 'Compaction Dual-Threshold Budget & Concurrent Stale Race Lab',
    badge: 'Threshold Race · P3',
    route: '/pi-durable/ch06/section-05',
    routeEn: '/pi-durable/ch06/runs-replay-compaction',
    keywords: ['compaction', 'reserveTokens', 'backgroundTokens', 'stale', 'D.6.6', 'D.6.7'],
    loader: () => import('./durable/DurableCompactionRaceLab.vue'),
  },
  {
    figureId: 'D.5.2',
    book: 'Pi Durable',
    title: '任务状态机与 6 规则步检优先级排错器',
    titleEn: 'Task State Machine & 6-Rule Step-Check Priority Debugger',
    badge: 'Step Debugger · P5',
    route: '/pi-durable/ch05/section-02',
    routeEn: '/pi-durable/ch05/tasks-sleeping-signals',
    keywords: ['task', 'sleeping', 'step check', 'faulted', 'checkpoint', 'D.5.1', 'D.5.2'],
    loader: () => import('./durable/DurableTaskStepCheckLab.vue'),
  },
  {
    figureId: 'D.7.3',
    book: 'Pi Durable',
    title: 'Agent 4 步解析、pi.system 位置 diff 与热重载实验室',
    titleEn: '4-Step Agent Resolution, pi.system Diff & Hot-Reload Lab',
    badge: 'Resolution · P5',
    route: '/pi-durable/ch07/section-02',
    routeEn: '/pi-durable/ch07/extensions-agents-subagents',
    keywords: ['pi.agent', 'pi.system', 'hot-reload', 'cache', 'D.7.3', 'D.7.7'],
    loader: () => import('./durable/DurableAgentResolutionLab.vue'),
  },
  {
    figureId: 'D.8.4',
    book: 'Pi Durable',
    title: '观察器管线与慢消费者（10,000 op）折叠模拟',
    titleEn: 'Observer Pipeline & Slow-Consumer (10,000-Op) Coalescing Lab',
    badge: 'Coalescing · P1',
    route: '/pi-durable/ch08/section-02',
    routeEn: '/pi-durable/ch08/observation-transcript',
    keywords: ['watch', 'Chord', 'coalescing', '10000', 'PendingOps', 'D.8.3', 'D.8.4'],
    loader: () => import('./durable/DurableObserverCoalesceLab.vue'),
  },

  {
    figureId: 'R.1',
    book: 'Pi Roam',
    title: 'Chord 四阶段热重载、闭包回退与旧工作排干模拟器',
    titleEn: 'Chord 4-Phase Hot Reload, Closure Rollback & Old-Work Drain Lab',
    badge: 'Hot Reload · P3',
    route: '/pi-roam/ch01/chord-wire-reload',
    routeEn: '/pi-roam/ch01/chord-runtime',
    source: 'packages/chord/src/host/reload-cycle.ts · staging.ts · apps/roam/src/base-code.ts',
    caption: 'Step through all 4 Chord reload phases and inject staging throws, slow calls (>5s), or base src/ edits to verify closure rollback and old: true draining.',
    keywords: ['Chord', 'reload', 'staging', 'closure', 'old work', 'restartNeeded', 'R.1'],
    loader: () => import('./roam/RoamChordReloadLab.vue'),
  },
  {
    figureId: 'R.2',
    book: 'Pi Roam',
    title: 'World 继承覆盖、Rule (c) 封顶与 here Tick 权限探索器',
    titleEn: 'World Inheritance, Rule (c) Cap & here: true Tick Explorer',
    badge: 'Access Engine · P5',
    route: '/pi-roam/ch03/roles-world-engine',
    routeEn: '/pi-roam/ch03/things-and-world',
    source: 'apps/roam/src/things/rules.ts · world.ts · elevations.ts',
    caption: 'Explore Global → Project → Session inheritance, Private fences, Quiet Places, Device Policy locks, and Rule (c) vs here: true ticks with zero existence oracle.',
    keywords: ['Things', 'World', 'Rule (c)', 'here', 'override', 'Private', 'Elevation', 'R.2'],
    loader: () => import('./roam/RoamWorldAccessLab.vue'),
  },
  {
    figureId: 'R.3',
    book: 'Pi Roam',
    title: '多进程边界、Wire v5 K=2 穿窗与不透明 Widget / PTY 隔离台',
    titleEn: 'Multi-Process Boundaries: Wire v5 K=2 Bypass, Opaque Widget & Kept PTY Lab',
    badge: '3 Boundaries · P7',
    route: '/pi-roam/ch06/widgets-terminals',
    routeEn: '/pi-roam/ch06/apps-widgets-terminals',
    source: 'packages/chord/src/remote/provider.ts · apps/roam/plugins/html-widgets/ · plugins/terminals/',
    caption: 'Manipulate Wire v5 K=2 flow control & state-before-result bypass, opaque-origin HTML Widget postMessage flights, and pi-env PTY crash survival in one browser tab.',
    keywords: ['K=2', 'PendingOps', 'HTML Widget', 'opaque origin', 'pi-env', 'PTY', 'CLOSE_ACCESS', 'R.3'],
    loader: () => import('./roam/RoamMultiProcessLab.vue'),
  },
  {
    figureId: 'R.4',
    book: 'Pi Roam',
    title: '55 MiB 会话 Worker、Acting/Shaping 与 Code Mode 审批休眠重放台',
    titleEn: '55 MiB Worker, Acting/Shaping Harness & Code Mode Approval-Parking Lab',
    badge: 'Memory & Replay · P4',
    route: '/pi-roam/ch04/harness-codemode',
    routeEn: '/pi-roam/ch04/sessions-harness-codemode',
    source: 'apps/roam/src/worker.ts · plugins/harness/codemode.ts · plugins/sessions/',
    caption: 'Trace zero-wake sidebar reads, 55 MiB USS worker budgets, 64 MiB QuickJS thread exit during approval sleep, and deterministic journal replay on wake.',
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
