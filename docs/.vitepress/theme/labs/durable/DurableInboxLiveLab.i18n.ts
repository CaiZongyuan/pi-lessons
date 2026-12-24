import type { SiteLocale } from '../../lib/i18n'

export type QueueMode = 'one-at-a-time' | 'all'
export type InboxKind = 'steer' | 'followUp' | 'write' | 'reset' | 'staleWrite'
export type SubmissionStatus = 'queued' | 'placed' | 'done' | 'unanswered'

export type InboxDetailSpec =
  | { readonly kind: 'initialFollowUp' }
  | { readonly kind: 'initialSteer' }
  | { readonly kind: 'initialWriteNoHead' }
  | { readonly kind: 'enqueuedSteer'; readonly subId: number }
  | { readonly kind: 'enqueuedFollowUp'; readonly subId: number }
  | { readonly kind: 'enqueuedWrite'; readonly subId: number }
  | { readonly kind: 'enqueuedReset' }
  | { readonly kind: 'enqueuedStaleWrite'; readonly targetHead: number; readonly currentHead: number }

export type TranscriptSummarySpec =
  | { readonly kind: 'literal'; readonly text: string }
  | { readonly kind: 'inboxDetail'; readonly detail: InboxDetailSpec; readonly suffixKind?: InboxKind }
  | { readonly kind: 'resetSelf'; readonly entryId: number }
  | { readonly kind: 'toolResultCommitted' }
  | { readonly kind: 'finalAnswer'; readonly answerId: number; readonly inputs: readonly number[] }

export type HandoffStepSpec =
  | { readonly kind: 'initial'; readonly taskId: number; readonly inputs: readonly number[] }
  | { readonly kind: 'newRun'; readonly genId: number; readonly inputs: readonly number[] }
  | { readonly kind: 'resetFinalNewRun'; readonly genId: number; readonly inputs: readonly number[] }
  | { readonly kind: 'resetFinalIdle' }
  | {
      readonly kind: 'handoff'
      readonly fromTaskId: number
      readonly toGenId: number
      readonly inputs: readonly number[]
    }
  | {
      readonly kind: 'finalNewRun'
      readonly answerId: number
      readonly genId: number
      readonly inputs: readonly number[]
    }
  | { readonly kind: 'finalIdle'; readonly answerId: number }
  | { readonly kind: 'runFailed'; readonly taskId: number }

export type BoundaryNoteSpec =
  | { readonly kind: 'initial' }
  | {
      readonly kind: 'idleFinalNewRun'
      readonly seq: number
      readonly triggerKind: InboxKind
      readonly triggerSubId: number
      readonly placedIds: readonly number[]
      readonly newGenId: number
    }
  | { readonly kind: 'idleFinalWritesOnly'; readonly seq: number; readonly staleIds: readonly number[] }
  | {
      readonly kind: 'idleStaleWrite'
      readonly subId: number
      readonly targetHead: number
      readonly currentHead: number
    }
  | {
      readonly kind: 'idleDirectWrite'
      readonly subKind: InboxKind
      readonly subId: number
      readonly entryId: number
    }
  | {
      readonly kind: 'idleDirectInput'
      readonly subId: number
      readonly entryId: number
      readonly genId: number
    }
  | {
      readonly kind: 'busyQueued'
      readonly taskId: number | undefined
      readonly subKind: InboxKind
      readonly subId: number
    }
  | { readonly kind: 'noActiveRunPostTools' }
  | {
      readonly kind: 'postToolsResetNewRun'
      readonly seq: number
      readonly oldInputs: readonly number[]
      readonly nextGenId: number
      readonly placedIds: readonly number[]
    }
  | { readonly kind: 'postToolsResetIdle'; readonly seq: number; readonly oldInputs: readonly number[] }
  | {
      readonly kind: 'postToolsHandoff'
      readonly seq: number
      readonly queueMode: QueueMode
      readonly appendedWrites: readonly string[]
      readonly staleIds: readonly number[]
      readonly appendedSteers: readonly string[]
      readonly nextGenId: number
      readonly mergedInputs: readonly number[]
      readonly keptFollows: number
    }
  | { readonly kind: 'noActiveRunFinal' }
  | {
      readonly kind: 'finalNewRun'
      readonly seq: number
      readonly queueMode: QueueMode
      readonly answerId: number
      readonly oldInputs: readonly number[]
      readonly placedIds: readonly number[]
      readonly nextGenId: number
    }
  | {
      readonly kind: 'finalIdle'
      readonly seq: number
      readonly answerId: number
      readonly oldInputs: readonly number[]
    }
  | { readonly kind: 'noActiveRunFail' }
  | {
      readonly kind: 'runFailed'
      readonly seq: number
      readonly oldInputs: readonly number[]
      readonly hasRemainingFollowUp: boolean
    }

export interface DurableInboxLiveLabCopy {
  readonly enqueueRowLabel: string
  readonly enqueueToolbarAria: string
  readonly enqueueSteer: string
  readonly enqueueFollowUp: string
  readonly enqueueWrite: string
  readonly enqueueReset: string
  readonly enqueueStaleWrite: string
  readonly queueModeLabel: string
  readonly queueModeAria: string
  readonly queueModeOneAtATime: string
  readonly queueModeAll: string
  readonly boundaryRowLabel: string
  readonly boundaryToolbarAria: string
  readonly advancePostTools: string
  readonly advanceFinal: string
  readonly failCurrentRun: string
  readonly resetLab: string
  readonly inboxHeading: (count: number) => string
  readonly inboxStrandedBadge: string
  readonly inboxOrderedBadge: string
  readonly itemStrandedTag: string
  readonly inboxEmptyHint: string
  readonly ruleWriteChip: string
  readonly ruleSteerChip: string
  readonly ruleFollowUpChip: string
  readonly liveHeading: string
  readonly handoffTrailLabel: string
  readonly transcriptHeading: (head: number) => string
  readonly submissionsHeading: string
  readonly formatInboxDetail: (spec: InboxDetailSpec) => string
  readonly formatTranscriptSummary: (spec: TranscriptSummarySpec) => string
  readonly formatHandoffStep: (spec: HandoffStepSpec) => string
  readonly formatBoundaryNote: (spec: BoundaryNoteSpec) => string
}

interface FormatterStrings {
  readonly staleWriteLabel: (subId: number) => string
  readonly initialWriteNoHead: string
  readonly enqueuedSteer: (subId: number) => string
  readonly enqueuedFollowUp: (subId: number) => string
  readonly enqueuedStaleWrite: (targetHead: number, currentHead: number) => string
  readonly toolResultCommitted: string
  readonly finalAnswer: (answerId: number, inputs: readonly number[]) => string
  readonly handoffNewRun: (genId: number, inputs: readonly number[]) => string
  readonly handoffResetFinalNewRun: (genId: number, inputs: readonly number[]) => string
  readonly handoffResetFinalIdle: string
  readonly handoffTransfer: (fromTaskId: number, toGenId: number, inputs: readonly number[]) => string
  readonly handoffFinalNewRun: (answerId: number, genId: number, inputs: readonly number[]) => string
  readonly handoffFinalIdle: (answerId: number) => string
  readonly handoffRunFailed: (taskId: number) => string
  readonly noteInitial: string
  readonly noteIdleFinalNewRun: (
    seq: number,
    triggerLabel: string,
    placedIds: readonly number[],
    newGenId: number,
  ) => string
  readonly noteIdleFinalWritesOnly: (seq: number, staleIds: readonly number[]) => string
  readonly noteIdleStaleWrite: (subId: number, targetHead: number, currentHead: number) => string
  readonly noteIdleDirectWrite: (label: string, entryId: number) => string
  readonly noteIdleDirectInput: (subId: number, entryId: number, genId: number) => string
  readonly noteBusyQueued: (taskId: number | undefined, label: string) => string
  readonly noteNoActiveRunPostTools: string
  readonly notePostToolsResetNewRun: (
    seq: number,
    oldInputs: readonly number[],
    nextGenId: number,
    placedIds: readonly number[],
  ) => string
  readonly notePostToolsResetIdle: (seq: number, oldInputs: readonly number[]) => string
  readonly notePostToolsHandoff: (
    spec: Extract<BoundaryNoteSpec, { kind: 'postToolsHandoff' }>,
  ) => string
  readonly noteNoActiveRunFinal: string
  readonly noteFinalNewRun: (
    spec: Extract<BoundaryNoteSpec, { kind: 'finalNewRun' }>,
  ) => string
  readonly noteFinalIdle: (seq: number, answerId: number, oldInputs: readonly number[]) => string
  readonly noteNoActiveRunFail: string
  readonly noteRunFailed: (
    seq: number,
    oldInputs: readonly number[],
    hasRemainingFollowUp: boolean,
  ) => string
}

function buildFormatters(
  f: FormatterStrings,
): Pick<
  DurableInboxLiveLabCopy,
  'formatInboxDetail' | 'formatTranscriptSummary' | 'formatHandoffStep' | 'formatBoundaryNote'
> {
  const formatSubmissionLabel = (kind: InboxKind, subId: number): string =>
    kind === 'staleWrite' ? f.staleWriteLabel(subId) : `${kind} #${subId}`

  const formatInboxDetail = (spec: InboxDetailSpec): string => {
    switch (spec.kind) {
      case 'initialFollowUp':
        return '"A follow-up"'
      case 'initialSteer':
        return '"A steer"'
      case 'initialWriteNoHead':
        return f.initialWriteNoHead
      case 'enqueuedSteer':
        return f.enqueuedSteer(spec.subId)
      case 'enqueuedFollowUp':
        return f.enqueuedFollowUp(spec.subId)
      case 'enqueuedWrite':
        return `app.note #${spec.subId}`
      case 'enqueuedReset':
        return 'pi.reset (head: "self")'
      case 'enqueuedStaleWrite':
        return f.enqueuedStaleWrite(spec.targetHead, spec.currentHead)
    }
  }

  const formatTranscriptSummary = (spec: TranscriptSummarySpec): string => {
    switch (spec.kind) {
      case 'literal':
        return spec.text
      case 'inboxDetail': {
        const base = formatInboxDetail(spec.detail)
        return spec.suffixKind ? `${base} (${spec.suffixKind})` : base
      }
      case 'resetSelf':
        return `head: "self" (#${spec.entryId})`
      case 'toolResultCommitted':
        return f.toolResultCommitted
      case 'finalAnswer':
        return f.finalAnswer(spec.answerId, spec.inputs)
    }
  }

  const formatHandoffStep = (spec: HandoffStepSpec): string => {
    switch (spec.kind) {
      case 'initial':
        return `gen #${spec.taskId} (inputs [${spec.inputs.join(', ')}])`
      case 'newRun':
        return f.handoffNewRun(spec.genId, spec.inputs)
      case 'resetFinalNewRun':
        return f.handoffResetFinalNewRun(spec.genId, spec.inputs)
      case 'resetFinalIdle':
        return f.handoffResetFinalIdle
      case 'handoff':
        return f.handoffTransfer(spec.fromTaskId, spec.toGenId, spec.inputs)
      case 'finalNewRun':
        return f.handoffFinalNewRun(spec.answerId, spec.genId, spec.inputs)
      case 'finalIdle':
        return f.handoffFinalIdle(spec.answerId)
      case 'runFailed':
        return f.handoffRunFailed(spec.taskId)
    }
  }

  const formatBoundaryNote = (spec: BoundaryNoteSpec): string => {
    switch (spec.kind) {
      case 'initial':
        return f.noteInitial
      case 'idleFinalNewRun':
        return f.noteIdleFinalNewRun(
          spec.seq,
          formatSubmissionLabel(spec.triggerKind, spec.triggerSubId),
          spec.placedIds,
          spec.newGenId,
        )
      case 'idleFinalWritesOnly':
        return f.noteIdleFinalWritesOnly(spec.seq, spec.staleIds)
      case 'idleStaleWrite':
        return f.noteIdleStaleWrite(spec.subId, spec.targetHead, spec.currentHead)
      case 'idleDirectWrite':
        return f.noteIdleDirectWrite(formatSubmissionLabel(spec.subKind, spec.subId), spec.entryId)
      case 'idleDirectInput':
        return f.noteIdleDirectInput(spec.subId, spec.entryId, spec.genId)
      case 'busyQueued':
        return f.noteBusyQueued(spec.taskId, formatSubmissionLabel(spec.subKind, spec.subId))
      case 'noActiveRunPostTools':
        return f.noteNoActiveRunPostTools
      case 'postToolsResetNewRun':
        return f.notePostToolsResetNewRun(spec.seq, spec.oldInputs, spec.nextGenId, spec.placedIds)
      case 'postToolsResetIdle':
        return f.notePostToolsResetIdle(spec.seq, spec.oldInputs)
      case 'postToolsHandoff':
        return f.notePostToolsHandoff(spec)
      case 'noActiveRunFinal':
        return f.noteNoActiveRunFinal
      case 'finalNewRun':
        return f.noteFinalNewRun(spec)
      case 'finalIdle':
        return f.noteFinalIdle(spec.seq, spec.answerId, spec.oldInputs)
      case 'noActiveRunFail':
        return f.noteNoActiveRunFail
      case 'runFailed':
        return f.noteRunFailed(spec.seq, spec.oldInputs, spec.hasRemainingFollowUp)
    }
  }

  return {
    formatInboxDetail,
    formatTranscriptSummary,
    formatHandoffStep,
    formatBoundaryNote,
  }
}

export const DURABLE_INBOX_LIVE_LAB_COPY: Record<SiteLocale, DurableInboxLiveLabCopy> = {
  en: {
    enqueueRowLabel: 'Enqueue submission',
    enqueueToolbarAria: 'Inbox submission enqueue controls',
    enqueueSteer: 'Enqueue steer',
    enqueueFollowUp: 'Enqueue followUp',
    enqueueWrite: 'Enqueue write',
    enqueueReset: 'Enqueue reset',
    enqueueStaleWrite: 'Enqueue stale head write',
    queueModeLabel: 'Queue mode',
    queueModeAria: 'Steer and follow-up drain mode',
    queueModeOneAtATime: 'One at a time (one-at-a-time)',
    queueModeAll: 'Drain all (all)',
    boundaryRowLabel: 'Advance boundary',
    boundaryToolbarAria: 'Run boundary and failure controls',
    advancePostTools: 'Advance to postTools boundary',
    advanceFinal: 'Advance to final boundary',
    failCurrentRun: 'Simulate run failure / abort',
    resetLab: 'Reset inbox lab',
    inboxHeading: (count) => `PI.INBOX DURABLE QUEUE (${count} ${count === 1 ? 'item' : 'items'})`,
    inboxStrandedBadge: 'stranded · wait() hanging',
    inboxOrderedBadge: 'Queued in submission order',
    itemStrandedTag: 'stranded',
    inboxEmptyHint: 'pi.inbox.items = [] (no queued submissions)',
    ruleWriteChip: 'write: drained first in full at both boundaries',
    ruleSteerChip: 'steer: taken at postTools & final',
    ruleFollowUpChip: 'followUp: taken at final only',
    liveHeading: 'PI.LIVE LIVE DOC (BUSY LOCK TRUTH)',
    handoffTrailLabel: 'Lock handoff trail (never released)',
    transcriptHeading: (head) => `TRANSCRIPT TAIL (current head = #${head})`,
    submissionsHeading: 'SUBMISSION SETTLEMENT TABLE',
    ...buildFormatters({
      staleWriteLabel: (subId) => `stale write #${subId}`,
      initialWriteNoHead: 'app.note (no head)',
      enqueuedSteer: (subId) => `"Steering correction #${subId}"`,
      enqueuedFollowUp: (subId) => `"Next-turn follow-up #${subId}"`,
      enqueuedStaleWrite: (targetHead, currentHead) => `head: ${targetHead} (< current head #${currentHead})`,
      toolResultCommitted: 'count result committed (tool round finished)',
      finalAnswer: (answerId, inputs) => `Final answer #${answerId} (settled inputs [${inputs.join(', ')}])`,
      handoffNewRun: (genId, inputs) => `new run gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffResetFinalNewRun: (genId, inputs) => `reset→final new run gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffResetFinalIdle: 'reset→final lock released (idle)',
      handoffTransfer: (fromTaskId, toGenId, inputs) =>
        `handoff gen #${fromTaskId} → #${toGenId} (inputs [${inputs.join(', ')}])`,
      handoffFinalNewRun: (answerId, genId, inputs) =>
        `answer #${answerId} → new run gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffFinalIdle: (answerId) => `answer #${answerId} → clear pi.live (idle)`,
      handoffRunFailed: (taskId) => `run #${taskId} failed/aborted → lock released (no final)`,
      noteInitial:
        'Currently inside a tool call (pi.live.run holds lock taskId 9), preloaded with the three D.6.2 queued items: followUp #13, steer #14, and write #15. Click "Advance to postTools boundary" to observe drain order and lock handoff without release.',
      noteIdleFinalNewRun: (seq, triggerLabel, placedIds, newGenId) =>
        `seq ${seq}: Submitted "${triggerLabel}" to an idle conversation with stranded items; the new item queued behind existing ones and immediately triggered the final boundary, so earlier items [${placedIds.join(', ')}] started new run gen #${newGenId} first.`,
      noteIdleFinalWritesOnly: (seq, staleIds) =>
        `seq ${seq}: Idle conversation immediately ran the final boundary to process writes${staleIds.length ? ` (stale head #${staleIds.join(', #')} settled as unanswered: stale)` : ''}; conversation stays idle.`,
      noteIdleStaleWrite: (subId, targetHead, currentHead) =>
        `Submitted stale head write #${subId} while idle (head ${targetHead} < current head #${currentHead}); settled immediately as unanswered (stale) without appending to the transcript.`,
      noteIdleDirectWrite: (label, entryId) =>
        `Conversation idle with empty inbox: ${label} appended entry #${entryId} directly and settled as done without starting a run.`,
      noteIdleDirectInput: (subId, entryId, genId) =>
        `Conversation idle with empty inbox: input #${subId} was placed immediately (#${entryId}), acquiring the lock and starting new run gen #${genId}.`,
      noteBusyQueued: (taskId, label) =>
        `Conversation busy (pi.live.run.taskId = ${taskId}): ${label} was atomically written and queued in pi.inbox (queued).`,
      noteNoActiveRunPostTools:
        'No active run (pi.live is empty); cannot advance to the postTools boundary. Enqueue an input first to start a new run.',
      notePostToolsResetNewRun: (seq, oldInputs, nextGenId, placedIds) =>
        `seq ${seq}: Queued reset encountered at the postTools boundary — automatically promoted to a final boundary! Previous inputs [${oldInputs.join(', ')}] settled as unanswered (reset), and gen #${nextGenId} started in the fresh context for [${placedIds.join(', ')}].`,
      notePostToolsResetIdle: (seq, oldInputs) =>
        `seq ${seq}: Queued reset encountered at the postTools boundary — automatically promoted to a final boundary! Previous inputs [${oldInputs.join(', ')}] settled as unanswered (reset); with no pending inputs, pi.live.run was released.`,
      notePostToolsHandoff: (spec) => {
        const parts: string[] = []
        if (spec.appendedWrites.length) parts.push(`drained writes first: ${spec.appendedWrites.join(', ')}`)
        if (spec.staleIds.length) parts.push(`stale write #${spec.staleIds.join(', #')} settled as stale`)
        if (spec.appendedSteers.length) parts.push(`then took steer: ${spec.appendedSteers.join(', ')}`)
        if (!parts.length) parts.push('no write/steer items to drain from inbox')
        const keptNote = spec.keptFollows
          ? ` ${spec.keptFollows} followUp ${spec.keptFollows === 1 ? 'item remains' : 'items remain'} in inbox waiting for final.`
          : ''
        return `seq ${spec.seq} (postTools boundary, mode ${spec.queueMode}): ${parts.join('; ')}. pi.live.run lock handed off directly to gen #${spec.nextGenId} (never released), merging inputs into [${spec.mergedInputs.join(', ')}].${keptNote}`
      },
      noteNoActiveRunFinal: 'No active run (pi.live is empty); cannot advance to the final boundary.',
      noteFinalNewRun: (spec) =>
        `seq ${spec.seq} (final boundary, mode ${spec.queueMode}): Answer #${spec.answerId} settled previous inputs [${spec.oldInputs.join(', ')}] as done; the same commit drained writes and queued [${spec.placedIds.join(', ')}], immediately starting new run gen #${spec.nextGenId}.`,
      noteFinalIdle: (seq, answerId, oldInputs) =>
        `seq ${seq} (final boundary): Answer #${answerId} settled [${oldInputs.join(', ')}] as done; with no queued user messages, run / generation / tools were cleared and pi.live returned to {}.`,
      noteNoActiveRunFail: 'There is no active run to fail or abort.',
      noteRunFailed: (seq, oldInputs, hasRemainingFollowUp) =>
        `seq ${seq}: Run failed / aborted! Current inputs [${oldInputs.join(', ')}] settled as unanswered (model_error) and pi.live was cleared; because the final boundary did not execute, ${hasRemainingFollowUp ? 'queued followUp items remain stranded in pi.inbox and their wait() will never resolve until another submission arrives or they are explicitly withdrawn!' : 'the inbox remains unchanged.'}`,
    }),
  },
  'zh-CN': {
    enqueueRowLabel: '入队提交',
    enqueueToolbarAria: '收件箱提交入队操作栏',
    enqueueSteer: '入队 steer',
    enqueueFollowUp: '入队 followUp',
    enqueueWrite: '入队 write',
    enqueueReset: '入队 reset',
    enqueueStaleWrite: '入队过时 head write',
    queueModeLabel: '队列模式',
    queueModeAria: '引导与后续消息排空模式',
    queueModeOneAtATime: '逐条排空 (one-at-a-time)',
    queueModeAll: '全部排空 (all)',
    boundaryRowLabel: '边界推进',
    boundaryToolbarAria: '运行边界与故障推进操作栏',
    advancePostTools: '推进到 postTools 边界',
    advanceFinal: '推进到 final 边界',
    failCurrentRun: '模拟运行失败/中止',
    resetLab: '重置收件箱实验',
    inboxHeading: (count) => `PI.INBOX 持久化队列（${count} 项）`,
    inboxStrandedBadge: '滞留 stranded · wait() 挂起',
    inboxOrderedBadge: '按提交序排队',
    itemStrandedTag: '滞留',
    inboxEmptyHint: 'pi.inbox.items = []（当前无排队提交）',
    ruleWriteChip: 'write：两边界均最先全量排空',
    ruleSteerChip: 'steer：postTools & final 接入',
    ruleFollowUpChip: 'followUp：仅 final 接入',
    liveHeading: 'PI.LIVE 实时文档（忙碌锁判据）',
    handoffTrailLabel: '锁交接轨迹（不释放）',
    transcriptHeading: (head) => `对话记录尾部（当前 head = #${head}）`,
    submissionsHeading: 'SUBMISSION 结算表',
    ...buildFormatters({
      staleWriteLabel: (subId) => `过时 write #${subId}`,
      initialWriteNoHead: 'app.note (无 head)',
      enqueuedSteer: (subId) => `"补充纠偏 #${subId}"`,
      enqueuedFollowUp: (subId) => `"下一轮追问 #${subId}"`,
      enqueuedStaleWrite: (targetHead, currentHead) => `head: ${targetHead} (< 当前 head #${currentHead})`,
      toolResultCommitted: 'count 结果已提交（工具轮结束）',
      finalAnswer: (answerId, inputs) => `最终回答 #${answerId}（结算 inputs [${inputs.join(', ')}]）`,
      handoffNewRun: (genId, inputs) => `new run gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffResetFinalNewRun: (genId, inputs) => `reset→final 新运行 gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffResetFinalIdle: 'reset→final 锁释放（空闲）',
      handoffTransfer: (fromTaskId, toGenId, inputs) =>
        `交接 gen #${fromTaskId} → #${toGenId} (inputs [${inputs.join(', ')}])`,
      handoffFinalNewRun: (answerId, genId, inputs) =>
        `回答 #${answerId} → 新运行 gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffFinalIdle: (answerId) => `回答 #${answerId} → 清除 pi.live（空闲）`,
      handoffRunFailed: (taskId) => `运行 #${taskId} 失败/中止 → 释放锁（不执行 final）`,
      noteInitial:
        '当前处于工具调用中（pi.live.run 持有锁 taskId 9），预置了 D.6.2 的三条排队项：followUp #13、steer #14、write #15。点击「推进到 postTools 边界」观察排空顺序与无释放交接。',
      noteIdleFinalNewRun: (seq, triggerLabel, placedIds, newGenId) =>
        `seq ${seq}：向滞留队列的空闲对话提交「${triggerLabel}」，新项排在原滞留项之后并立即执行 final 边界，较早的队列项 [${placedIds.join(', ')}] 先启动新运行 gen #${newGenId}。`,
      noteIdleFinalWritesOnly: (seq, staleIds) =>
        `seq ${seq}：空闲对话立即执行 final 边界处理写入${staleIds.length ? `（过时 head #${staleIds.join(', #')} 结算为 unanswered: stale）` : ''}，对话保持空闲。`,
      noteIdleStaleWrite: (subId, targetHead, currentHead) =>
        `对话空闲时提交过时 head write #${subId}（head ${targetHead} < 当前起点 #${currentHead}），直接以 unanswered (stale) 结算，未写入对话记录。`,
      noteIdleDirectWrite: (label, entryId) =>
        `对话空闲且收件箱为空：${label} 直接追加条目 #${entryId} 并结算为 done，不启动运行。`,
      noteIdleDirectInput: (subId, entryId, genId) =>
        `对话空闲且收件箱为空：输入 #${subId} 立即放入 (#${entryId}) 并加锁启动新运行 gen #${genId}。`,
      noteBusyQueued: (taskId, label) =>
        `对话忙碌（pi.live.run.taskId = ${taskId}）：${label} 原子写入并进入 pi.inbox 排队（queued）。`,
      noteNoActiveRunPostTools:
        '当前无活跃运行（pi.live 为空），无法执行 postTools 边界。可先入队输入启动新运行。',
      notePostToolsResetNewRun: (seq, oldInputs, nextGenId, placedIds) =>
        `seq ${seq}：postTools 边界收到排队 reset，自动转为 final 边界！原输入 [${oldInputs.join(', ')}] 结算为 unanswered (reset)，并在新上下文启动 gen #${nextGenId} 回答 [${placedIds.join(', ')}]。`,
      notePostToolsResetIdle: (seq, oldInputs) =>
        `seq ${seq}：postTools 边界收到排队 reset，自动转为 final 边界！原输入 [${oldInputs.join(', ')}] 结算为 unanswered (reset)，无待处理输入，释放 pi.live.run。`,
      notePostToolsHandoff: (spec) => {
        const parts: string[] = []
        if (spec.appendedWrites.length) parts.push(`先写入 ${spec.appendedWrites.join('、')}`)
        if (spec.staleIds.length) parts.push(`过时 write #${spec.staleIds.join(', #')} 结算为 stale`)
        if (spec.appendedSteers.length) parts.push(`再接入 steer：${spec.appendedSteers.join('、')}`)
        if (!parts.length) parts.push('收件箱无 write/steer 可排空')
        const keptNote = spec.keptFollows ? `仍有 ${spec.keptFollows} 条 followUp 留在收件箱等待 final。` : ''
        return `seq ${spec.seq}（postTools 边界，模式 ${spec.queueMode}）：${parts.join('；')}。pi.live.run 锁直接交接给 gen #${spec.nextGenId}（绝不释放），inputs 合并为 [${spec.mergedInputs.join(', ')}]。${keptNote}`
      },
      noteNoActiveRunFinal: '当前无活跃运行（pi.live 为空），无法执行 final 边界。',
      noteFinalNewRun: (spec) =>
        `seq ${spec.seq}（final 边界，模式 ${spec.queueMode}）：回答 #${spec.answerId} 结算旧输入 [${spec.oldInputs.join(', ')}] 为 done；同一次提交排空 write 与排队的 [${spec.placedIds.join(', ')}]，直接启动新运行 gen #${spec.nextGenId}。`,
      noteFinalIdle: (seq, answerId, oldInputs) =>
        `seq ${seq}（final 边界）：回答 #${answerId} 结算 [${oldInputs.join(', ')}] 为 done；无排队用户消息，清除 run / generation / tools，pi.live 回到 {}。`,
      noteNoActiveRunFail: '当前没有正在进行的运行可供失败/中止。',
      noteRunFailed: (seq, oldInputs, hasRemainingFollowUp) =>
        `seq ${seq}：运行失败/中止！当前输入 [${oldInputs.join(', ')}] 结算为 unanswered (model_error) 并清空 pi.live；因不执行 final 边界，${hasRemainingFollowUp ? '排队的 followUp 滞留（stranded）在 pi.inbox 中，其 wait() 永不完成，直到另有提交或显式撤回！' : '收件箱保持原样。'}`,
    }),
  },
  ja: {
    enqueueRowLabel: '送信キュー追加',
    enqueueToolbarAria: 'インボックス送信のキュー追加操作バー',
    enqueueSteer: 'steer を追加',
    enqueueFollowUp: 'followUp を追加',
    enqueueWrite: 'write を追加',
    enqueueReset: 'reset を追加',
    enqueueStaleWrite: '古い head の write を追加',
    queueModeLabel: 'キューモード',
    queueModeAria: 'steer と followUp のドレインモード',
    queueModeOneAtATime: '1 件ずつドレイン (one-at-a-time)',
    queueModeAll: 'すべて一括ドレイン (all)',
    boundaryRowLabel: '境界を進める',
    boundaryToolbarAria: '実行境界および障害シミュレーション操作バー',
    advancePostTools: 'postTools 境界へ進める',
    advanceFinal: 'final 境界へ進める',
    failCurrentRun: '実行失敗 / 中断をシミュレート',
    resetLab: 'インボックス実験をリセット',
    inboxHeading: (count) => `PI.INBOX 永続キュー（${count} 件）`,
    inboxStrandedBadge: '取り残し stranded · wait() 待機中',
    inboxOrderedBadge: '送信順にキュー待機',
    itemStrandedTag: '取り残し',
    inboxEmptyHint: 'pi.inbox.items = []（待機中の送信なし）',
    ruleWriteChip: 'write：両境界で最優先に全件ドレイン',
    ruleSteerChip: 'steer：postTools と final で取り込み',
    ruleFollowUpChip: 'followUp：final でのみ取り込み',
    liveHeading: 'PI.LIVE ライブドキュメント（ビジーロック判定）',
    handoffTrailLabel: 'ロック引き継ぎ履歴（解放なし）',
    transcriptHeading: (head) => `会話履歴の末尾（現在の head = #${head}）`,
    submissionsHeading: 'SUBMISSION 確定テーブル',
    ...buildFormatters({
      staleWriteLabel: (subId) => `古い head の write #${subId}`,
      initialWriteNoHead: 'app.note (head なし)',
      enqueuedSteer: (subId) => `"軌道修正 #${subId}"`,
      enqueuedFollowUp: (subId) => `"次ターンの追質問 #${subId}"`,
      enqueuedStaleWrite: (targetHead, currentHead) => `head: ${targetHead} (< 現在の head #${currentHead})`,
      toolResultCommitted: 'count 結果をコミット済み（ツールラウンド終了）',
      finalAnswer: (answerId, inputs) => `最終回答 #${answerId}（inputs [${inputs.join(', ')}] を確定）`,
      handoffNewRun: (genId, inputs) => `新規実行 gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffResetFinalNewRun: (genId, inputs) => `reset→final 新規実行 gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffResetFinalIdle: 'reset→final ロック解放（アイドル）',
      handoffTransfer: (fromTaskId, toGenId, inputs) =>
        `引き継ぎ gen #${fromTaskId} → #${toGenId} (inputs [${inputs.join(', ')}])`,
      handoffFinalNewRun: (answerId, genId, inputs) =>
        `回答 #${answerId} → 新規実行 gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffFinalIdle: (answerId) => `回答 #${answerId} → pi.live をクリア（アイドル）`,
      handoffRunFailed: (taskId) => `実行 #${taskId} 失敗/中断 → ロック解放（final 未実行）`,
      noteInitial:
        '現在ツール呼び出し中です（pi.live.run がロック taskId 9 を保持）。D.6.2 の 3 件の待機項目（followUp #13、steer #14、write #15）を初期配置しています。「postTools 境界へ進める」をクリックして、ドレイン順序とロック非解放での引き継ぎを確認してください。',
      noteIdleFinalNewRun: (seq, triggerLabel, placedIds, newGenId) =>
        `seq ${seq}：取り残しキューがあるアイドル状態の会話へ「${triggerLabel}」を送信しました。新規項目は既存の待機項目の後ろに並び、即座に final 境界が実行されたため、先行していた [${placedIds.join(', ')}] が先に新規実行 gen #${newGenId} を開始しました。`,
      noteIdleFinalWritesOnly: (seq, staleIds) =>
        `seq ${seq}：アイドル状態の会話で即座に final 境界を実行して書き込みを処理しました${staleIds.length ? `（古い head #${staleIds.join(', #')} は unanswered: stale として確定）` : ''}。会話はアイドル状態を維持します。`,
      noteIdleStaleWrite: (subId, targetHead, currentHead) =>
        `会話のアイドル中に古い head write #${subId} が送信されました（head ${targetHead} < 現在の開始点 #${currentHead}）。会話履歴には書き込まれず、即座に unanswered (stale) として確定しました。`,
      noteIdleDirectWrite: (label, entryId) =>
        `会話がアイドルかつインボックスが空のため、${label} はエントリ #${entryId} を直接追記して done で確定し、実行は開始しませんでした。`,
      noteIdleDirectInput: (subId, entryId, genId) =>
        `会話がアイドルかつインボックスが空のため、入力 #${subId} を即座に配置 (#${entryId}) し、ロックを取得して新規実行 gen #${genId} を開始しました。`,
      noteBusyQueued: (taskId, label) =>
        `会話がビジー状態のため（pi.live.run.taskId = ${taskId}）、${label} はアトミックに書き込まれ pi.inbox で待機中（queued）になりました。`,
      noteNoActiveRunPostTools:
        '現在アクティブな実行がありません（pi.live が空）ため、postTools 境界を実行できません。先に入力を追加して新しい実行を開始してください。',
      notePostToolsResetNewRun: (seq, oldInputs, nextGenId, placedIds) =>
        `seq ${seq}：postTools 境界で待機中の reset を検出したため、自動的に final 境界へ切り替わりました！元の入力 [${oldInputs.join(', ')}] は unanswered (reset) として確定し、新しいコンテキストで [${placedIds.join(', ')}] に応答する gen #${nextGenId} を開始しました。`,
      notePostToolsResetIdle: (seq, oldInputs) =>
        `seq ${seq}：postTools 境界で待機中の reset を検出したため、自動的に final 境界へ切り替わりました！元の入力 [${oldInputs.join(', ')}] は unanswered (reset) として確定し、未処理入力がないため pi.live.run を解放しました。`,
      notePostToolsHandoff: (spec) => {
        const parts: string[] = []
        if (spec.appendedWrites.length) parts.push(`先に書き込み ${spec.appendedWrites.join('、')}`)
        if (spec.staleIds.length) parts.push(`古い write #${spec.staleIds.join(', #')} を stale として確定`)
        if (spec.appendedSteers.length) parts.push(`続けて steer を取り込み：${spec.appendedSteers.join('、')}`)
        if (!parts.length) parts.push('インボックスにドレイン対象の write / steer はありません')
        const keptNote = spec.keptFollows
          ? `残りの followUp ${spec.keptFollows} 件は final 境界までインボックスで待機します。`
          : ''
        return `seq ${spec.seq}（postTools 境界・モード ${spec.queueMode}）：${parts.join('、')}。pi.live.run ロックは解放せず直接 gen #${spec.nextGenId} へ引き継ぎ、inputs を [${spec.mergedInputs.join(', ')}] に統合しました。${keptNote}`
      },
      noteNoActiveRunFinal:
        '現在アクティブな実行がありません（pi.live が空）ため、final 境界を実行できません。',
      noteFinalNewRun: (spec) =>
        `seq ${spec.seq}（final 境界・モード ${spec.queueMode}）：回答 #${spec.answerId} が既存入力 [${spec.oldInputs.join(', ')}] を done で確定し、同じコミットで write と待機中の [${spec.placedIds.join(', ')}] をドレインして直ちに新規実行 gen #${spec.nextGenId} を開始しました。`,
      noteFinalIdle: (seq, answerId, oldInputs) =>
        `seq ${seq}（final 境界）：回答 #${answerId} が [${oldInputs.join(', ')}] を done で確定しました。待機中のユーザーメッセージがないため run / generation / tools をクリアし、pi.live は {} に戻りました。`,
      noteNoActiveRunFail: '現在、失敗または中断できる実行中のランはありません。',
      noteRunFailed: (seq, oldInputs, hasRemainingFollowUp) =>
        `seq ${seq}：実行が失敗/中断しました！現在の入力 [${oldInputs.join(', ')}] は unanswered (model_error) として確定し pi.live がクリアされました。final 境界が実行されないため、${hasRemainingFollowUp ? '待機中の followUp が pi.inbox に取り残され（stranded）、別の送信が到着するか明示的に取り消されるまで wait() は永遠に完了しません！' : 'インボックスはそのまま維持されます。'}`,
    }),
  },
  ko: {
    enqueueRowLabel: '제출 항목 추가',
    enqueueToolbarAria: '인박스 제출 항목 큐 추가 도구 모음',
    enqueueSteer: 'steer 추가',
    enqueueFollowUp: 'followUp 추가',
    enqueueWrite: 'write 추가',
    enqueueReset: 'reset 추가',
    enqueueStaleWrite: '오래된 head write 추가',
    queueModeLabel: '큐 모드',
    queueModeAria: 'steer 및 followUp 드레인 모드',
    queueModeOneAtATime: '하나씩 처리 (one-at-a-time)',
    queueModeAll: '모두 일괄 처리 (all)',
    boundaryRowLabel: '경계 진행',
    boundaryToolbarAria: '실행 경계 및 장애 시뮬레이션 도구 모음',
    advancePostTools: 'postTools 경계로 진행',
    advanceFinal: 'final 경계로 진행',
    failCurrentRun: '실행 실패 / 중단 시뮬레이션',
    resetLab: '인박스 실험 초기화',
    inboxHeading: (count) => `PI.INBOX 영구 큐 (${count}건)`,
    inboxStrandedBadge: '고립 stranded · wait() 대기 중',
    inboxOrderedBadge: '제출 순서대로 대기',
    itemStrandedTag: '고립',
    inboxEmptyHint: 'pi.inbox.items = [] (대기 중인 제출 항목 없음)',
    ruleWriteChip: 'write: 두 경계 모두 최우선 일괄 처리',
    ruleSteerChip: 'steer: postTools & final에서 수신',
    ruleFollowUpChip: 'followUp: final에서만 수신',
    liveHeading: 'PI.LIVE 실시간 문서 (비지 락 기준)',
    handoffTrailLabel: '락 인수인계 이력 (해제 없음)',
    transcriptHeading: (head) => `대화 기록 말단 (현재 head = #${head})`,
    submissionsHeading: 'SUBMISSION 정산 테이블',
    ...buildFormatters({
      staleWriteLabel: (subId) => `오래된 write #${subId}`,
      initialWriteNoHead: 'app.note (head 없음)',
      enqueuedSteer: (subId) => `"방향 수정 #${subId}"`,
      enqueuedFollowUp: (subId) => `"다음 턴 후속 질문 #${subId}"`,
      enqueuedStaleWrite: (targetHead, currentHead) => `head: ${targetHead} (< 현재 head #${currentHead})`,
      toolResultCommitted: 'count 결과 커밋 완료 (도구 라운드 종료)',
      finalAnswer: (answerId, inputs) => `최종 응답 #${answerId} (inputs [${inputs.join(', ')}] 정산 완료)`,
      handoffNewRun: (genId, inputs) => `새 실행 gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffResetFinalNewRun: (genId, inputs) => `reset→final 새 실행 gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffResetFinalIdle: 'reset→final 락 해제 (유휴)',
      handoffTransfer: (fromTaskId, toGenId, inputs) =>
        `인수인계 gen #${fromTaskId} → #${toGenId} (inputs [${inputs.join(', ')}])`,
      handoffFinalNewRun: (answerId, genId, inputs) =>
        `응답 #${answerId} → 새 실행 gen #${genId} (inputs [${inputs.join(', ')}])`,
      handoffFinalIdle: (answerId) => `응답 #${answerId} → pi.live 초기화 (유휴)`,
      handoffRunFailed: (taskId) => `실행 #${taskId} 실패/중단 → 락 해제 (final 미실행)`,
      noteInitial:
        '현재 도구 호출 중입니다(pi.live.run이 락 taskId 9 보유). D.6.2의 대기 항목 3건(followUp #13, steer #14, write #15)이 미리 배치되어 있습니다. "postTools 경계로 진행"을 클릭해 드레인 순서와 락 해제 없는 인수인계를 확인하세요.',
      noteIdleFinalNewRun: (seq, triggerLabel, placedIds, newGenId) =>
        `seq ${seq}: 고립된 큐가 남아 있는 유휴 대화에 "${triggerLabel}"을(를) 제출했습니다. 새 항목이 기존 대기 항목 뒤에 배치된 뒤 즉시 final 경계가 실행되어, 먼저 대기하던 [${placedIds.join(', ')}]이(가) 새 실행 gen #${newGenId}을(를) 시작했습니다.`,
      noteIdleFinalWritesOnly: (seq, staleIds) =>
        `seq ${seq}: 유휴 대화가 즉시 final 경계를 실행해 쓰기 항목을 처리했습니다${staleIds.length ? ` (오래된 head #${staleIds.join(', #')}은(는) unanswered: stale로 정산됨)` : ''}. 대화는 유휴 상태를 유지합니다.`,
      noteIdleStaleWrite: (subId, targetHead, currentHead) =>
        `유휴 상태에서 오래된 head write #${subId}이(가) 제출되었습니다(head ${targetHead} < 현재 시작점 #${currentHead}). 대화 기록에 추가되지 않고 즉시 unanswered (stale)로 정산되었습니다.`,
      noteIdleDirectWrite: (label, entryId) =>
        `대화가 유휴 상태이고 인박스가 비어 있어 ${label}이(가) 항목 #${entryId}을(를) 직접 추가하고 실행을 시작하지 않은 채 done으로 정산되었습니다.`,
      noteIdleDirectInput: (subId, entryId, genId) =>
        `대화가 유휴 상태이고 인박스가 비어 있어 입력 #${subId}이(가) 즉시 배치(#${entryId})되었으며, 락을 획득해 새 실행 gen #${genId}을(를) 시작했습니다.`,
      noteBusyQueued: (taskId, label) =>
        `대화가 실행 중이므로(pi.live.run.taskId = ${taskId}) ${label}이(가) 원자적으로 기록되어 pi.inbox 대기열(queued)에 들어갔습니다.`,
      noteNoActiveRunPostTools:
        '현재 활성 실행이 없어(pi.live 비어 있음) postTools 경계를 실행할 수 없습니다. 먼저 입력을 추가해 새 실행을 시작하세요.',
      notePostToolsResetNewRun: (seq, oldInputs, nextGenId, placedIds) =>
        `seq ${seq}: postTools 경계에서 대기 중인 reset이 감지되어 자동으로 final 경계로 전환되었습니다! 기존 입력 [${oldInputs.join(', ')}]은(는) unanswered (reset)로 정산되었고, 새 컨텍스트에서 [${placedIds.join(', ')}]에 응답할 gen #${nextGenId}이(가) 시작되었습니다.`,
      notePostToolsResetIdle: (seq, oldInputs) =>
        `seq ${seq}: postTools 경계에서 대기 중인 reset이 감지되어 자동으로 final 경계로 전환되었습니다! 기존 입력 [${oldInputs.join(', ')}]은(는) unanswered (reset)로 정산되었고, 대기 중인 입력이 없어 pi.live.run을 해제했습니다.`,
      notePostToolsHandoff: (spec) => {
        const parts: string[] = []
        if (spec.appendedWrites.length) parts.push(`먼저 쓰기 반영 ${spec.appendedWrites.join(', ')}`)
        if (spec.staleIds.length) parts.push(`오래된 write #${spec.staleIds.join(', #')}은(는) stale로 정산`)
        if (spec.appendedSteers.length) parts.push(`이어서 steer 수신: ${spec.appendedSteers.join(', ')}`)
        if (!parts.length) parts.push('인박스에 처리할 write/steer 항목이 없음')
        const keptNote = spec.keptFollows
          ? ` 남은 followUp ${spec.keptFollows}건은 final 경계까지 인박스에서 대기합니다.`
          : ''
        return `seq ${spec.seq} (postTools 경계, 모드 ${spec.queueMode}): ${parts.join('; ')}. pi.live.run 락을 해제하지 않고 gen #${spec.nextGenId}에 직접 인수인계하며 inputs를 [${spec.mergedInputs.join(', ')}](으)로 병합했습니다.${keptNote}`
      },
      noteNoActiveRunFinal:
        '현재 활성 실행이 없어(pi.live 비어 있음) final 경계를 실행할 수 없습니다.',
      noteFinalNewRun: (spec) =>
        `seq ${spec.seq} (final 경계, 모드 ${spec.queueMode}): 응답 #${spec.answerId}이(가) 기존 입력 [${spec.oldInputs.join(', ')}]을(를) done으로 정산했고, 같은 커밋에서 write와 대기 중인 [${spec.placedIds.join(', ')}]을(를) 처리해 곧바로 새 실행 gen #${spec.nextGenId}을(를) 시작했습니다.`,
      noteFinalIdle: (seq, answerId, oldInputs) =>
        `seq ${seq} (final 경계): 응답 #${answerId}이(가) [${oldInputs.join(', ')}]을(를) done으로 정산했습니다. 대기 중인 사용자 메시지가 없어 run / generation / tools를 비우고 pi.live가 {}로 돌아갔습니다.`,
      noteNoActiveRunFail: '현재 실패하거나 중단할 수 있는 진행 중인 실행이 없습니다.',
      noteRunFailed: (seq, oldInputs, hasRemainingFollowUp) =>
        `seq ${seq}: 실행이 실패/중단되었습니다! 현재 입력 [${oldInputs.join(', ')}]은(는) unanswered (model_error)로 정산되고 pi.live가 비워졌습니다. final 경계가 실행되지 않았기 때문에 ${hasRemainingFollowUp ? '대기 중인 followUp이 pi.inbox에 고립(stranded)되어 다른 제출이 도착하거나 명시적으로 철회되기 전까지 wait()가 영원히 완료되지 않습니다!' : '인박스는 그대로 유지됩니다.'}`,
    }),
  },
}
