<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/vue/select'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/vue/tabs'
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTitle,
} from '@ui-sdk/vue/timeline'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallRow,
  WaterfallRowHeader,
  type WaterfallBarLabelDetails,
  type WaterfallDataItem,
} from '@ui-sdk/vue/waterfall'

type ScenarioId =
  | 'single'
  | 'retry-529'
  | 'overflow-compact'
  | 'agent-end-followup'
  | 'before-settle'
  | 'retry-abort'

interface SpanSpec {
  readonly value: string
  readonly label: string
  readonly start: number
  readonly duration: number
  readonly statusText: string
  readonly color: string
  readonly summary: string
}

interface SessionEventSpec {
  readonly id: string
  readonly spanId: string
  readonly name: string
  readonly payload: string
  readonly detail: string
  readonly badge?: { readonly text: string; readonly tone: 'amber' | 'teal' | 'rose' | 'indigo' | 'plum' }
}

interface TranscriptRow {
  readonly id: string
  readonly kind: string
  readonly text: string
  readonly tone: 'blue' | 'plum' | 'rose' | 'teal' | 'amber' | 'gray'
  readonly note?: string
}

interface ScenarioDef {
  readonly id: ScenarioId
  readonly label: string
  readonly totalMs: number
  readonly agentEndCount: number
  readonly invariant: string
  readonly tone: 'teal' | 'amber' | 'rose'
  readonly spans: readonly SpanSpec[]
  readonly events: readonly SessionEventSpec[]
  readonly diskEntries: readonly TranscriptRow[]
  readonly modelProjection: readonly TranscriptRow[]
}

const SCENARIOS: Record<ScenarioId, ScenarioDef> = {
  single: {
    id: 'single',
    label: '正常单轮',
    totalMs: 900,
    agentEndCount: 1,
    invariant: '无重试、无压缩、无扩展追加时，一次 prompt() 仅跑 1 次 runLoop：1 个 agent_end(willRetry=false)，紧跟 1 个 agent_settled。',
    tone: 'teal',
    spans: [
      {
        value: 'run-1',
        label: 'Run 1 · agent.prompt()',
        start: 0,
        duration: 780,
        statusText: 'stop',
        color: 'var(--pi-plum-border)',
        summary: '单次模型请求返回 stopReason="stop"，_handlePostAgentRun() 与 _runBeforeSettleBoundary() 均返回 false。',
      },
      {
        value: 'settle',
        label: 'finally · agent_settled',
        start: 790,
        duration: 80,
        statusText: 'settled',
        color: 'var(--pi-teal-border)',
        summary: 'finally 块刷新暂存 bash/custom 消息并向监听方发出唯一的 agent_settled。',
      },
    ],
    events: [
      { id: 's-1', spanId: 'run-1', name: 'agent_start', payload: 'Run 1', detail: '底层 agent.prompt(messages) 启动第一轮。' },
      { id: 's-2', spanId: 'run-1', name: 'message_end', payload: 'assistant · stopReason="stop"', detail: '助手正常完成回复并追加写入会话 JSONL。' },
      {
        id: 's-3',
        spanId: 'run-1',
        name: 'agent_end',
        payload: 'willRetry: false',
        detail: '本次运行无后续自动重试，驱动器检查队列与 before_settle 均无续跑请求。',
        badge: { text: 'willRetry: false', tone: 'indigo' },
      },
      {
        id: 's-4',
        spanId: 'settle',
        name: 'agent_settled',
        payload: '—',
        detail: 'prompt() 所有自动工作彻底结束，客户端可安全视为空闲。',
        badge: { text: '唯一 agent_settled', tone: 'teal' },
      },
    ],
    diskEntries: [
      { id: 'd-u1', kind: 'message(user)', text: '总结 session-manager.ts 的树结构', tone: 'blue' },
      { id: 'd-a1', kind: 'message(assistant)', text: 'stopReason="stop" · 正常回答', tone: 'plum' },
    ],
    modelProjection: [
      { id: 'm-u1', kind: 'user', text: '总结 session-manager.ts 的树结构', tone: 'blue' },
      { id: 'm-a1', kind: 'assistant', text: '正常回答（与磁盘逐条一致）', tone: 'plum' },
    ],
  },
  'retry-529': {
    id: 'retry-529',
    label: '529 自动重试成功',
    totalMs: 3600,
    agentEndCount: 2,
    invariant: '图 3.8 黄金路径：1 次 prompt() 触发 2 次运行、2 个 agent_end（首次 willRetry=true）和 1 个 agent_settled；auto_retry_end 早于 Run 2 的 agent_end (:1163)。',
    tone: 'amber',
    spans: [
      {
        value: 'run-1',
        label: 'Run 1 · agent.prompt()',
        start: 0,
        duration: 520,
        statusText: '529 err',
        color: 'var(--pi-rose-border)',
        summary: '提供商返回 529 Overloaded，stopReason="error"，isRetryableAssistantError 判定可重试，agent_end 携带 willRetry=true。',
      },
      {
        value: 'recovery',
        label: 'Recovery · _prepareRetry',
        start: 540,
        duration: 2000,
        statusText: '2000ms',
        color: 'var(--pi-amber-border)',
        summary: '_prepareRetry 发出 auto_retry_start，追加 context_edit(replacement: null) 隐藏失败尝试，再执行 2000ms 可中止退避等待。',
      },
      {
        value: 'run-2',
        label: 'Run 2 · agent.continue()',
        start: 2560,
        duration: 860,
        statusText: 'stop',
        color: 'var(--pi-plum-border)',
        summary: '从投影重建干净上下文后重试成功；assistant message_end 先触发 auto_retry_end(success=true)，随后发出 agent_end(willRetry=false)。',
      },
      {
        value: 'settle',
        label: 'finally · agent_settled',
        start: 3440,
        duration: 120,
        statusText: 'settled',
        color: 'var(--pi-teal-border)',
        summary: '驱动循环退出进入 finally，发出整次 prompt() 唯一的 agent_settled。',
      },
    ],
    events: [
      { id: 'r-1', spanId: 'run-1', name: 'message_end', payload: 'assistant · stopReason="error" (529)', detail: '失败消息落盘写入 JSONL（磁盘绝不抹除历史）。', badge: { text: '529 Overloaded', tone: 'rose' } },
      { id: 'r-2', spanId: 'run-1', name: 'agent_end', payload: 'willRetry: true', detail: '告知客户端：Run 1 结束了，但后方还有自动重试，切勿当作空闲！', badge: { text: 'willRetry: true', tone: 'amber' } },
      { id: 'r-3', spanId: 'recovery', name: 'auto_retry_start', payload: 'attempt: 1, maxAttempts: 3, delayMs: 2000', detail: '_prepareRetry (:3747) 安排第 1 次指数退避（2s → 4s → 8s）。' },
      { id: 'r-4', spanId: 'recovery', name: 'entry_appended', payload: 'context_edit { targetId: a1, replacement: null }', detail: '_omitRecoveryAttempt 通过 context_edit(null) 将 529 失败尝试从模型投影中隐藏。', badge: { text: 'context_edit(null)', tone: 'teal' } },
      { id: 'r-5', spanId: 'run-2', name: 'auto_retry_end', payload: 'success: true, attempt: 1', detail: '由 Run 2 助手消息的 message_end (:1163) 触发，因此早于 Run 2 的 agent_end！', badge: { text: '早于 agent_end', tone: 'plum' } },
      { id: 'r-6', spanId: 'run-2', name: 'agent_end', payload: 'willRetry: false', detail: 'Run 2 正常结束，无更多自动重试。', badge: { text: 'willRetry: false', tone: 'indigo' } },
      { id: 'r-7', spanId: 'settle', name: 'agent_settled', payload: '—', detail: '整次 session.prompt() 最终收敛，全过程只发一次。', badge: { text: '唯一 agent_settled', tone: 'teal' } },
    ],
    diskEntries: [
      { id: 'd-1', kind: 'message(user)', text: '解释 Pi 的重试退避策略', tone: 'blue' },
      { id: 'd-2', kind: 'message(assistant · id=a1)', text: 'stopReason="error" · HTTP 529 Overloaded', tone: 'rose', note: '失败尝试完整保留在磁盘 JSONL！' },
      { id: 'd-3', kind: 'context_edit', text: 'targetId: "a1", replacement: null', tone: 'teal', note: '_omitRecoveryAttempt 追加覆盖条目' },
      { id: 'd-4', kind: 'message(assistant · id=a2)', text: 'stopReason="stop" · 完整重试回答', tone: 'plum' },
    ],
    modelProjection: [
      { id: 'm-1', kind: 'user', text: '解释 Pi 的重试退避策略', tone: 'blue' },
      { id: 'm-2', kind: 'assistant (a2)', text: '完整重试回答（a1 已被 context_edit(null) 隐藏）', tone: 'plum', note: '模型从未看见 529 失败消息' },
    ],
  },
  'overflow-compact': {
    id: 'overflow-compact',
    label: '上下文溢出 → 压缩重试',
    totalMs: 2800,
    agentEndCount: 2,
    invariant: '上下文溢出不走普通自动重试，而是由 _handlePostAgentRun 步骤 2 触发 _checkCompaction 压缩后调用 agent.continue()，最终仍只发 1 个 agent_settled。',
    tone: 'amber',
    spans: [
      {
        value: 'run-1',
        label: 'Run 1 · 溢出报错',
        start: 0,
        duration: 420,
        statusText: 'overflow',
        color: 'var(--pi-rose-border)',
        summary: '模型返回 prompt_too_long 错误；isRetryableAssistantError 排除溢出，交由压缩机制处理。',
      },
      {
        value: 'recovery',
        label: 'Recovery · _checkCompaction',
        start: 440,
        duration: 1320,
        statusText: 'compact',
        color: 'var(--pi-teal-border)',
        summary: '发出 compaction_start(overflow)，摘要旧历史并写入 compaction 条目 + 隐藏溢出错误，发出 compaction_end(willRetry=true)。',
      },
      {
        value: 'run-2',
        label: 'Run 2 · agent.continue()',
        start: 1780,
        duration: 860,
        statusText: 'stop',
        color: 'var(--pi-plum-border)',
        summary: '基于压缩摘要 + 保留尾部重新发送请求，成功返回 stop。',
      },
      {
        value: 'settle',
        label: 'finally · agent_settled',
        start: 2660,
        duration: 110,
        statusText: 'settled',
        color: 'var(--pi-teal-border)',
        summary: '溢出恢复闭环完成，发出唯一 agent_settled。',
      },
    ],
    events: [
      { id: 'c-1', spanId: 'run-1', name: 'message_end', payload: 'assistant · context_length_exceeded', detail: '溢出失败消息照常追加到 JSONL。', badge: { text: 'overflow', tone: 'rose' } },
      { id: 'c-2', spanId: 'run-1', name: 'agent_end', payload: 'willRetry: true', detail: '虽未触发 auto_retry，但因压缩后将继续重试，Run 1 尚未真正收敛。', badge: { text: 'willRetry: true', tone: 'amber' } },
      { id: 'c-3', spanId: 'recovery', name: 'compaction_start', payload: 'reason: "overflow"', detail: '_checkCompaction 开始把较早历史压缩为摘要。' },
      { id: 'c-4', spanId: 'recovery', name: 'compaction_end', payload: 'reason: "overflow", willRetry: true', detail: '追加 compaction 条目并由 context_edit(null) 遮蔽溢出报错。', badge: { text: 'willRetry: true', tone: 'teal' } },
      { id: 'c-5', spanId: 'run-2', name: 'agent_end', payload: 'willRetry: false', detail: '压缩后的 Run 2 正常结束。', badge: { text: 'willRetry: false', tone: 'indigo' } },
      { id: 'c-6', spanId: 'settle', name: 'agent_settled', payload: '—', detail: '全流程结束，发出唯一 agent_settled。', badge: { text: '唯一 agent_settled', tone: 'teal' } },
    ],
    diskEntries: [
      { id: 'cd-1', kind: 'message(user · 旧轮次)', text: '此前 40 条长上下文历史……', tone: 'gray' },
      { id: 'cd-2', kind: 'message(assistant · id=ov1)', text: 'stopReason="error" · context_length_exceeded', tone: 'rose', note: '磁盘保留全部原始消息与溢出错误' },
      { id: 'cd-3', kind: 'compaction + context_edit', text: 'summary + firstKeptEntryId + omit(ov1)', tone: 'teal' },
      { id: 'cd-4', kind: 'message(assistant · id=a2)', text: 'stopReason="stop" · 压缩后成功回答', tone: 'plum' },
    ],
    modelProjection: [
      { id: 'cm-1', kind: 'compactionSummary', text: '早期 40 条历史的压缩摘要', tone: 'teal' },
      { id: 'cm-2', kind: 'user (kept verbatim)', text: '当前用户提问', tone: 'blue' },
      { id: 'cm-3', kind: 'assistant (a2)', text: '压缩后成功回答（溢出错误 ov1 不可见）', tone: 'plum' },
    ],
  },
  'agent-end-followup': {
    id: 'agent-end-followup',
    label: 'agent_end 监听塞入 follow-up',
    totalMs: 2100,
    agentEndCount: 2,
    invariant: '_handlePostAgentRun 步骤 3 专门捕获「循环已排空双队列，但 agent_end 监听器又塞入新消息」的情形：驱动器再调 agent.continue()，延后 agent_settled。',
    tone: 'amber',
    spans: [
      {
        value: 'run-1',
        label: 'Run 1 · 正常结束',
        start: 0,
        duration: 760,
        statusText: 'stop',
        color: 'var(--pi-plum-border)',
        summary: 'runLoop 排空队列发出 agent_end(willRetry=false)；某扩展监听器在 agent_end 回调中调用 session.followUp()！',
      },
      {
        value: 'recovery',
        label: 'PostRun · 检出新队列项',
        start: 780,
        duration: 240,
        statusText: 'queued',
        color: 'var(--pi-amber-border)',
        summary: '_handlePostAgentRun 第 3 步发现队列非空，返回 true，触发外层驱动再次调用 agent.continue()。',
      },
      {
        value: 'run-2',
        label: 'Run 2 · agent.continue()',
        start: 1040,
        duration: 900,
        statusText: 'stop',
        color: 'var(--pi-plum-border)',
        summary: '消费监听器注入的 follow-up 消息并生成补充回答，发出第二个 agent_end。',
      },
      {
        value: 'settle',
        label: 'finally · agent_settled',
        start: 1960,
        duration: 110,
        statusText: 'settled',
        color: 'var(--pi-teal-border)',
        summary: '队列彻底清空且无更多续跑请求，发出唯一 agent_settled。',
      },
    ],
    events: [
      { id: 'f-1', spanId: 'run-1', name: 'agent_end', payload: 'willRetry: false', detail: 'Run 1 自身并无重试，但在监听回调执行期间扩展塞入了一条 follow-up。', badge: { text: 'willRetry: false', tone: 'indigo' } },
      { id: 'f-2', spanId: 'recovery', name: 'queue_update', payload: 'followUp: ["请同时校验类型声明"]', detail: '监听器向会话队列追加新消息，被 _handlePostAgentRun 第 3 步捕获。', badge: { text: '队列续跑', tone: 'amber' } },
      { id: 'f-3', spanId: 'run-2', name: 'agent_start', payload: 'Run 2 (agent.continue)', detail: '驱动器自动启动第二次底层运行，客户端尚未收到 agent_settled。' },
      { id: 'f-4', spanId: 'run-2', name: 'agent_end', payload: 'willRetry: false', detail: 'Run 2 完成补充任务。', badge: { text: 'willRetry: false', tone: 'indigo' } },
      { id: 'f-5', spanId: 'settle', name: 'agent_settled', payload: '—', detail: '两次底层运行全部完成后，才发出唯一的 agent_settled。', badge: { text: '唯一 agent_settled', tone: 'teal' } },
    ],
    diskEntries: [
      { id: 'fd-1', kind: 'message(user)', text: '修改导出函数签名', tone: 'blue' },
      { id: 'fd-2', kind: 'message(assistant)', text: 'Run 1 修改完毕', tone: 'plum' },
      { id: 'fd-3', kind: 'message(user · followUp)', text: '请同时校验类型声明（agent_end 监听塞入）', tone: 'amber' },
      { id: 'fd-4', kind: 'message(assistant)', text: 'Run 2 类型校验通过', tone: 'plum' },
    ],
    modelProjection: [
      { id: 'fm-1', kind: 'user', text: '修改导出函数签名', tone: 'blue' },
      { id: 'fm-2', kind: 'assistant', text: 'Run 1 修改完毕', tone: 'plum' },
      { id: 'fm-3', kind: 'user', text: '请同时校验类型声明', tone: 'amber' },
      { id: 'fm-4', kind: 'assistant', text: 'Run 2 类型校验通过', tone: 'plum' },
    ],
  },
  'before-settle': {
    id: 'before-settle',
    label: 'agent_before_settle 请求继续',
    totalMs: 2250,
    agentEndCount: 2,
    invariant: '即使 _handlePostAgentRun 返回 false，_runBeforeSettleBoundary (:1879) 仍允许扩展追加条目并请求继续；前提是投影后的上下文具备可继续运行的消息。',
    tone: 'teal',
    spans: [
      {
        value: 'run-1',
        label: 'Run 1 · agent.prompt()',
        start: 0,
        duration: 740,
        statusText: 'stop',
        color: 'var(--pi-plum-border)',
        summary: 'Run 1 正常结束，无重试、无压缩、双队列为空。',
      },
      {
        value: 'recovery',
        label: 'Boundary · agent_before_settle',
        start: 760,
        duration: 420,
        statusText: 'continue',
        color: 'var(--pi-indigo-border)',
        summary: '扩展在 agent_before_settle 边界追加验证任务消息并请求继续；驱动器校验投影上下文可继续后放行。',
      },
      {
        value: 'run-2',
        label: 'Run 2 · agent.continue()',
        start: 1200,
        duration: 880,
        statusText: 'stop',
        color: 'var(--pi-plum-border)',
        summary: '执行扩展在结算边界注入的后续轮次，产出最终回答。',
      },
      {
        value: 'settle',
        label: 'finally · agent_settled',
        start: 2100,
        duration: 120,
        statusText: 'settled',
        color: 'var(--pi-teal-border)',
        summary: '第二轮后边界不再请求继续，发出唯一 agent_settled。',
      },
    ],
    events: [
      { id: 'b-1', spanId: 'run-1', name: 'agent_end', payload: 'willRetry: false', detail: 'Run 1 结束；_handlePostAgentRun 三项检查均返回 false。', badge: { text: 'willRetry: false', tone: 'indigo' } },
      { id: 'b-2', spanId: 'recovery', name: 'entry_appended', payload: 'custom_message (agent_before_settle)', detail: '扩展在结算前最后关口追加可运行上下文条目并请求续跑（若未追加有效消息会报错 without runnable model context）。', badge: { text: '结算边界续跑', tone: 'indigo' } },
      { id: 'b-3', spanId: 'run-2', name: 'agent_start', payload: 'Run 2 (agent.continue)', detail: '驱动器进入下一轮继续执行。' },
      { id: 'b-4', spanId: 'run-2', name: 'agent_end', payload: 'willRetry: false', detail: 'Run 2 结束，此次边界允许结算。', badge: { text: 'willRetry: false', tone: 'indigo' } },
      { id: 'b-5', spanId: 'settle', name: 'agent_settled', payload: '—', detail: '结算前边界通过，发出唯一 agent_settled。', badge: { text: '唯一 agent_settled', tone: 'teal' } },
    ],
    diskEntries: [
      { id: 'bd-1', kind: 'message(user)', text: '生成发布说明草稿', tone: 'blue' },
      { id: 'bd-2', kind: 'message(assistant)', text: 'Run 1 产出初稿', tone: 'plum' },
      { id: 'bd-3', kind: 'custom_message (before_settle)', text: '合规检查扩展：请补充破坏性变更小节', tone: 'amber' },
      { id: 'bd-4', kind: 'message(assistant)', text: 'Run 2 补充破坏性变更后定稿', tone: 'plum' },
    ],
    modelProjection: [
      { id: 'bm-1', kind: 'user', text: '生成发布说明草稿', tone: 'blue' },
      { id: 'bm-2', kind: 'assistant', text: 'Run 1 产出初稿', tone: 'plum' },
      { id: 'bm-3', kind: 'user (projected custom)', text: '合规检查扩展：请补充破坏性变更小节', tone: 'amber' },
      { id: 'bm-4', kind: 'assistant', text: 'Run 2 补充破坏性变更后定稿', tone: 'plum' },
    ],
  },
  'retry-abort': {
    id: 'retry-abort',
    label: '重试中途用户中止',
    totalMs: 1650,
    agentEndCount: 1,
    invariant: '在退避等待期间中止后，_runAgentPrompt 立即跳出 while 进入 finally：_finishCancelledRetry (:3739) 发出 finalError="Retry cancelled"，随后仍保证发出唯一的 agent_settled。',
    tone: 'rose',
    spans: [
      {
        value: 'run-1',
        label: 'Run 1 · 529 失败',
        start: 0,
        duration: 480,
        statusText: '529 err',
        color: 'var(--pi-rose-border)',
        summary: 'Run 1 遇到可重试 529 错误，发出 agent_end(willRetry=true)。',
      },
      {
        value: 'recovery',
        label: 'Recovery · 等待被中止',
        start: 500,
        duration: 920,
        statusText: 'aborted',
        color: 'var(--pi-amber-border)',
        summary: '退避 2000ms 等待进行到 ~920ms 时用户触发 abort，_agentRunAbortRequested 置 true，绝不启动 Run 2。',
      },
      {
        value: 'settle',
        label: 'finally · 取消重试 + settle',
        start: 1440,
        duration: 180,
        statusText: 'cancelled',
        color: 'var(--pi-rose-border)',
        summary: 'finally 调用 _finishCancelledRetry() 发出 auto_retry_end(success=false, finalError="Retry cancelled")，再发 agent_settled。',
      },
    ],
    events: [
      { id: 'a-1', spanId: 'run-1', name: 'message_end', payload: 'assistant · stopReason="error" (529)', detail: '失败消息仍记录在 JSONL 上。', badge: { text: '529 Overloaded', tone: 'rose' } },
      { id: 'a-2', spanId: 'run-1', name: 'agent_end', payload: 'willRetry: true', detail: '此时系统原本准备重试。', badge: { text: 'willRetry: true', tone: 'amber' } },
      { id: 'a-3', spanId: 'recovery', name: 'auto_retry_start', payload: 'attempt: 1, delayMs: 2000', detail: '写入 context_edit(null) 并进入可中止退避计时器；用户于中途按下取消。' },
      { id: 'a-4', spanId: 'settle', name: 'auto_retry_end', payload: 'success: false, finalError: "Retry cancelled"', detail: 'finally 中 _finishCancelledRetry (:3739) 明确终结重试序列。', badge: { text: 'Retry cancelled', tone: 'rose' } },
      { id: 'a-5', spanId: 'settle', name: 'agent_settled', payload: '—', detail: '即便在重试等待中被中止，finally 仍保证发出唯一的 agent_settled！', badge: { text: '唯一 agent_settled', tone: 'teal' } },
    ],
    diskEntries: [
      { id: 'ad-1', kind: 'message(user)', text: '分析慢查询日志', tone: 'blue' },
      { id: 'ad-2', kind: 'message(assistant · id=a1)', text: 'stopReason="error" · HTTP 529 Overloaded', tone: 'rose', note: '磁盘如实保存失败尝试' },
      { id: 'ad-3', kind: 'context_edit', text: 'targetId: "a1", replacement: null', tone: 'teal', note: '_prepareRetry 已写入遮蔽条目' },
    ],
    modelProjection: [
      { id: 'am-1', kind: 'user', text: '分析慢查询日志', tone: 'blue', note: '下次继续对话时，被取消的 529 尝试已对模型不可见' },
    ],
  },
}

const SCENARIO_ITEMS: ReadonlyArray<{ value: ScenarioId; label: string }> = [
  { value: 'single', label: SCENARIOS.single.label },
  { value: 'retry-529', label: SCENARIOS['retry-529'].label },
  { value: 'overflow-compact', label: SCENARIOS['overflow-compact'].label },
  { value: 'agent-end-followup', label: SCENARIOS['agent-end-followup'].label },
  { value: 'before-settle', label: SCENARIOS['before-settle'].label },
  { value: 'retry-abort', label: SCENARIOS['retry-abort'].label },
]

const scenarioId = ref<ScenarioId>('retry-529')
const selectedSpan = ref<string>('recovery')
const storageTab = ref<'disk' | 'projection'>('disk')

const scenario = computed(() => SCENARIOS[scenarioId.value])

const waterfallItems = computed<WaterfallDataItem[]>(() =>
  scenario.value.spans.map((s) => ({
    value: s.value,
    label: s.label,
    start: s.start,
    duration: s.duration,
  })),
)

const activeSpanIndex = computed(() => {
  const idx = scenario.value.spans.findIndex((s) => s.value === selectedSpan.value)
  return idx >= 0 ? idx : 0
})

const activeSpan = computed(() => scenario.value.spans[activeSpanIndex.value] ?? scenario.value.spans[0])

function isScenarioId(v: string | null): v is ScenarioId {
  return v !== null && Object.prototype.hasOwnProperty.call(SCENARIOS, v)
}

function selectScenario(id: ScenarioId) {
  scenarioId.value = id
  selectedSpan.value = SCENARIOS[id].spans[0].value
}

function onScenarioChange(v: string | null) {
  if (isScenarioId(v)) selectScenario(v)
}

function onSpanChange(v: string | null) {
  if (v) selectedSpan.value = v
}

function onTabChange(v: string | null) {
  if (v === 'disk' || v === 'projection') storageTab.value = v
}

function prevSpan() {
  if (activeSpanIndex.value > 0) {
    selectedSpan.value = scenario.value.spans[activeSpanIndex.value - 1].value
  }
}

function nextSpan() {
  if (activeSpanIndex.value < scenario.value.spans.length - 1) {
    selectedSpan.value = scenario.value.spans[activeSpanIndex.value + 1].value
  }
}

function resetLab() {
  scenarioId.value = 'retry-529'
  selectedSpan.value = 'recovery'
  storageTab.value = 'disk'
}

function getBarLabel(item: WaterfallDataItem, { start, duration }: WaterfallBarLabelDetails) {
  return `${item.label}，起始 ${start} 毫秒，持续 ${duration} 毫秒`
}

function eventStatus(ev: SessionEventSpec): 'complete' | 'current' | 'upcoming' {
  const evSpanIdx = scenario.value.spans.findIndex((s) => s.value === ev.spanId)
  if (evSpanIdx < activeSpanIndex.value) return 'complete'
  if (evSpanIdx === activeSpanIndex.value) return 'current'
  return 'upcoming'
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-presets" role="group" aria-label="生命周期快捷情景">
      <span class="pi-lab-label">如果……会怎样？</span>
      <Button @click="selectScenario('retry-529')">遇到 529 自动重试</Button>
      <Button @click="selectScenario('overflow-compact')">溢出触发压缩重试</Button>
      <Button @click="selectScenario('retry-abort')">退避等待中途用户中止</Button>
      <Button @click="resetLab">重置至图 3.8</Button>
    </div>

    <div class="pi-lab-controls settled-controls">
      <Select :value="scenarioId" :items="[...SCENARIO_ITEMS]" @value-change="onScenarioChange">
        <SelectLabel>选择运行场景</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in SCENARIO_ITEMS" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Toolbar aria-label="阶段步进控制">
        <ToolbarButton :disabled="activeSpanIndex === 0" @click="prevSpan">上一阶段</ToolbarButton>
        <ToolbarButton
          data-variant="solid"
          :disabled="activeSpanIndex >= scenario.spans.length - 1"
          @click="nextSpan"
        >
          下一阶段
        </ToolbarButton>
        <ToolbarSeparator />
        <span class="pi-chip indigo">agent_end ×{{ scenario.agentEndCount }}</span>
        <span class="pi-chip teal">agent_settled ×1</span>
      </Toolbar>
    </div>

    <div class="pi-lab-invariant" :class="`tone-${scenario.tone}`" aria-live="polite">
      {{ scenario.invariant }}
    </div>

    <section class="pi-lab-card" aria-label="多轮执行瀑布图">
      <h4>_RUNAGENTPROMPT 执行跨度（点击任意阶段联动下方事件轴）</h4>
      <Waterfall
        aria-label="_runAgentPrompt 运行与恢复阶段瀑布图"
        :items="waterfallItems"
        :range="[0, scenario.totalMs]"
        :value="selectedSpan"
        :format="{ style: 'unit', unit: 'millisecond', unitDisplay: 'narrow' }"
        :get-bar-label="getBarLabel"
        @value-change="onSpanChange"
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>阶段</WaterfallColumnHeader>
          <WaterfallColumnHeader>状态</WaterfallColumnHeader>
          <WaterfallColumnHeader aria-label="时间轴">
            <WaterfallAxis :max-ticks="5" />
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        <WaterfallRow v-for="span in scenario.spans" :key="span.value" :value="span.value">
          <WaterfallRowHeader>{{ span.label }}</WaterfallRowHeader>
          <WaterfallCell>{{ span.statusText }}</WaterfallCell>
          <WaterfallBar :style="{ '--wf-color': span.color }" />
        </WaterfallRow>
      </Waterfall>
      <p class="span-note" aria-live="polite">
        <strong>当前阶段：{{ activeSpan.label }}</strong> — {{ activeSpan.summary }}
      </p>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" aria-label="AgentSessionEvent 同步事件时间轴">
        <h4>AGENTSESSIONEVENT 发射顺序</h4>
        <Timeline aria-label="AgentSessionEvent 同步事件时间轴">
          <TimelineItem
            v-for="ev in scenario.events"
            :key="ev.id"
            :value="ev.id"
            :status="eventStatus(ev)"
            @click="selectedSpan = ev.spanId"
          >
            <TimelineMarker />
            <TimelineConnector />
            <TimelineTitle>
              <span class="ev-title-row">
                <code>{{ ev.name }}</code>
                <span v-if="ev.badge" class="pi-chip" :class="ev.badge.tone">{{ ev.badge.text }}</span>
              </span>
            </TimelineTitle>
            <TimelineDescription>
              <div class="ev-payload">{{ ev.payload }}</div>
              <div>{{ ev.detail }}</div>
            </TimelineDescription>
          </TimelineItem>
        </Timeline>
      </section>

      <section class="pi-lab-card" aria-label="磁盘持久化与模型投影对比">
        <h4>磁盘 JSONL vs 模型投影</h4>
        <Tabs :value="storageTab" @value-change="onTabChange">
          <TabsList aria-label="切换磁盘 JSONL 与模型投影视图">
            <TabsTab value="disk">磁盘 JSONL（保留失败轮）</TabsTab>
            <TabsTab value="projection">模型投影（context_edit 后）</TabsTab>
          </TabsList>

          <TabsPanel value="disk">
            <ul class="entry-list">
              <li v-for="row in scenario.diskEntries" :key="row.id" class="entry-item">
                <span class="pi-chip" :class="row.tone">{{ row.kind }}</span>
                <span class="entry-text">{{ row.text }}</span>
                <small v-if="row.note" class="entry-note">{{ row.note }}</small>
              </li>
            </ul>
          </TabsPanel>

          <TabsPanel value="projection">
            <ul class="entry-list">
              <li v-for="row in scenario.modelProjection" :key="row.id" class="entry-item">
                <span class="pi-chip" :class="row.tone">{{ row.kind }}</span>
                <span class="entry-text">{{ row.text }}</span>
                <small v-if="row.note" class="entry-note">{{ row.note }}</small>
              </li>
            </ul>
          </TabsPanel>
        </Tabs>
      </section>
    </div>
  </div>
</template>

<style scoped>
.settled-controls {
  justify-content: space-between;
}
.span-note {
  margin: 10px 0 0;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ui-muted-foreground);
}
.span-note strong {
  color: var(--ui-foreground);
}
.ev-title-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ev-payload {
  font: 500 11.5px/1.4 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  margin-bottom: 2px;
}
:deep([data-slot="timeline-item"][data-current]) {
  background: var(--pi-blue-bg);
}
:deep([data-slot="timeline-item"][data-complete] [data-slot="timeline-marker"]) {
  background: var(--pi-teal-border);
  border-color: var(--pi-teal-ink);
}
:deep([data-slot="timeline-item"][data-current] [data-slot="timeline-marker"]) {
  background: var(--ui-primary);
}
.entry-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.entry-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}
.entry-text {
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--ui-foreground);
}
.entry-note {
  font-size: 11.5px;
  color: var(--pi-rose-ink);
}
</style>
