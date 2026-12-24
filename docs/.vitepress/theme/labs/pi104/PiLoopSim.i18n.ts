import type { SiteLocale } from '../../lib/i18n'

export type StopReason = 'toolUse' | 'stop' | 'length' | 'error' | 'aborted'
export type DeliveryMode = 'one-at-a-time' | 'all'
export type FinishAction = 'default' | 'continue' | 'end'
export type LoopNodeId =
  | 'entry'
  | 'poll-start'
  | 'prepare-next'
  | 'inject'
  | 'prepare-req'
  | 'stream'
  | 'tools'
  | 'finish'
  | 'poll-inner'
  | 'poll-outer'

export interface StopReasonOption {
  readonly value: StopReason
  readonly label: string
}

export interface LoopNodeCopy {
  readonly id: LoopNodeId
  readonly line: string
  readonly title: string
  readonly sub: string
}

export interface PiLoopSimCopy {
  readonly presetsAria: string
  readonly whatIfLabel: string
  readonly presets: {
    readonly golden: string
    readonly length: string
    readonly error: string
    readonly batchAll: string
  }
  readonly stopReasonLabel: string
  readonly stopReasonItems: ReadonlyArray<StopReasonOption>
  readonly deliveryModeLabel: string
  readonly deliveryModeAria: string
  readonly finishActionLabel: string
  readonly finishActionAria: string
  readonly toolbarAria: string
  readonly stepBack: string
  readonly stepForward: string
  readonly jumpEnd: string
  readonly resetSim: string
  readonly enqueueSteering: string
  readonly enqueueFollowUp: string
  readonly clearQueues: string
  readonly stepBadge: (step: number, total: number, turn: number) => string
  readonly pathSectionAria: string
  readonly pathHeading: string
  readonly innerLoopPill: string
  readonly outerLoopPill: string
  readonly loopNodes: ReadonlyArray<LoopNodeCopy>
  readonly exitsLabel: string
  readonly exit1Badge: string
  readonly exit1Desc: string
  readonly exit2Badge: string
  readonly exit2Desc: string
  readonly exit3Badge: string
  readonly exit3Desc: string
  readonly queuesSectionAria: string
  readonly queuesHeading: (mode: DeliveryMode) => string
  readonly steeringQueueBadge: string
  readonly followUpQueueBadge: string
  readonly pendingCount: (count: number) => string
  readonly queueEmpty: string
  readonly contextSectionAria: string
  readonly contextHeading: (count: number) => string
  readonly eventTraceLabel: string
  readonly steeringPool: readonly [string, string, string]
  readonly followUpPool: readonly [string, string, string]
  readonly trace: {
    readonly initialUserLabel: string
    readonly entryInvariant: string
    readonly entryDetail: string
    readonly pollStartDrainedInvariant: (mode: DeliveryMode, count: number) => string
    readonly pollStartDrainedDetail: (texts: readonly string[]) => string
    readonly pollStartIdleInvariant: string
    readonly pollStartIdleDetail: string
    readonly prepareNextInvariant: (turn: number) => string
    readonly prepareNextDetail: string
    readonly injectInvariant: (kind: 'steering' | 'follow-up') => string
    readonly injectDetail: string
    readonly errorExitInvariant: (reason: StopReason) => string
    readonly errorExitDetail: (steeringCount: number, followUpCount: number) => string
    readonly assistantLengthLabel: string
    readonly assistantStopLabel: string
    readonly streamInvariant: (turn: number, reason: StopReason) => string
    readonly streamDetail: string
    readonly toolUseInvariant: (steeringCount: number) => string
    readonly toolUseDetail: string
    readonly toolLengthResultLabel: string
    readonly toolLengthInvariant: string
    readonly toolLengthDetail: string
    readonly finishEndInvariant: string
    readonly finishEndDetail: (steeringCount: number, followUpCount: number) => string
    readonly finishNormalInvariant: (turn: number, isContinue: boolean) => string
    readonly finishNormalDetail: string
    readonly pollInnerInvariant: (
      hasToolResults: boolean,
      drainedCount: number,
      mode: DeliveryMode,
      followUpCount: number,
    ) => string
    readonly pollInnerDetailDrained: (texts: readonly string[]) => string
    readonly pollInnerDetailToolsOnly: string
    readonly pollOuterInvariant: (
      drainedCount: number,
      mode: DeliveryMode,
      nextTurn: number,
    ) => string
    readonly pollOuterDetail: string
    readonly exitIdleInvariant: string
    readonly exitIdleDetail: (turns: number, messageCount: number) => string
  }
}

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm
}

export const PI_LOOP_SIM_COPY: Record<SiteLocale, PiLoopSimCopy> = {
  en: {
    presetsAria: 'runLoop scenario presets',
    whatIfLabel: 'What if…',
    presets: {
      golden: 'Standard dual-queue path',
      length: 'Truncated length with tools',
      error: 'Provider error skips queues',
      batchAll: 'Batch drain in all mode',
    },
    stopReasonLabel: 'Turn 1 stopReason',
    stopReasonItems: [
      { value: 'toolUse', label: 'toolUse (normal tool call)' },
      { value: 'stop', label: 'stop (plain text answer)' },
      { value: 'length', label: 'length (truncated with tool calls)' },
      { value: 'error', label: 'error (provider failure)' },
      { value: 'aborted', label: 'aborted (user cancelled)' },
    ],
    deliveryModeLabel: 'Queue delivery mode',
    deliveryModeAria: 'Select queue delivery mode',
    finishActionLabel: 'finishTurn hook',
    finishActionAria: 'Select finishTurn hook return value',
    toolbarAria: 'runLoop single-step playback controls',
    stepBack: 'Step back',
    stepForward: 'Step forward',
    jumpEnd: 'Jump to end',
    resetSim: 'Reset simulation',
    enqueueSteering: 'Enqueue Steering',
    enqueueFollowUp: 'Enqueue Follow-up',
    clearQueues: 'Clear queues',
    stepBadge: (step, total, turn) => `Step ${step} / ${total} · Turn ${turn}`,
    pathSectionAria: 'runLoop nodes and stop exit states',
    pathHeading: 'RUNLOOP PATH & BRANCHES (agent/agent-loop.ts)',
    innerLoopPill: 'Inner loop (:295 → :186)',
    outerLoopPill: 'Outer loop (:302 → :186)',
    loopNodes: [
      { id: 'entry', line: ':102', title: 'runAgentLoop', sub: 'agent_start · turn_start · prompt' },
      { id: 'poll-start', line: ':176', title: 'poll steering', sub: 'Check Steering queue before Turn 1' },
      { id: 'prepare-next', line: ':186', title: 'prepareNextTurn', sub: 'Skipped on Turn 1; re-polls :204 · turn_start on next turns' },
      { id: 'inject', line: ':211', title: 'inject pending', sub: 'declareToolChanges · inject queued messages' },
      { id: 'prepare-req', line: ':219', title: 'prepareRequest', sub: 'Can swap context, model, and thinking level' },
      { id: 'stream', line: ':242', title: 'streamAssistantResponse', sub: 'transformContext → convertToLlm → streamFn' },
      { id: 'tools', line: ':263', title: 'tool calls', sub: 'Executes on toolUse; fails all on length :493' },
      { id: 'finish', line: ':286', title: 'finishTurn → turn_end', sub: 'Returns continue / end / no decision' },
      { id: 'poll-inner', line: ':295', title: 'poll steering (inner)', sub: 'Checks inner loop after each turn_end' },
      { id: 'poll-outer', line: ':302', title: 'poll follow-ups (outer)', sub: 'Polled only when inner loop is about to exit' },
    ],
    exitsLabel: '3 exact stop exits',
    exit1Badge: ':245 Exit 1',
    exit1Desc: 'error / aborted (ignores finishTurn, skips both queues)',
    exit2Badge: ':289 Exit 2',
    exit2Desc: 'finishTurn returns { action: "end" }',
    exit3Badge: ':317 Exit 3',
    exit3Desc: 'No tool results · No Steering · No Follow-up · No continue',
    queuesSectionAria: 'Steering and Follow-up queue status',
    queuesHeading: (mode) => `PENDING QUEUES (mode: ${mode})`,
    steeringQueueBadge: 'Steering (inner :295)',
    followUpQueueBadge: 'Follow-up (outer :302)',
    pendingCount: (count) => `${count} pending`,
    queueEmpty: 'Queue empty',
    contextSectionAria: 'Context messages and emitted events',
    contextHeading: (count) => `CURRENTCONTEXT.MESSAGES (${count})`,
    eventTraceLabel: 'Event trace',
    steeringPool: ['Check only src/ first', 'Verify with read-only commands', 'Ignore test fixture files'],
    followUpPool: ['Add unit tests at the end', 'Output a summary of changes', 'Check type export boundaries'],
    trace: {
      initialUserLabel: 'user: "Inspect agent-loop.ts"',
      entryInvariant:
        'runAgentLoop (:102) emits agent_start and the initial turn_start first, so Turn 1 skips prepareNextTurn.',
      entryDetail:
        'The initial prompt is written to context; queued Steering and Follow-up messages stand by.',
      pollStartDrainedInvariant: (mode, count) =>
        `Loop start (:176) polls Steering and drains ${count} ${plural(count, 'item', 'items')} in ${mode} mode; Turn 1 skips :186 and goes straight to injection.`,
      pollStartDrainedDetail: (texts) =>
        `Drained ${texts.map((t) => `"${t}"`).join(', ')} from the Steering queue to inject alongside the Turn 1 context.`,
      pollStartIdleInvariant:
        'Loop start (:176) polls Steering (here simulating messages arriving during Turn 1 streaming/tools); Turn 1 skips prepareNextTurn (:186).',
      pollStartIdleDetail:
        'In real runs, users often press Enter to send Steering while streaming or running tools; it waits until tools finish and is drained at :295.',
      prepareNextInvariant: (turn) =>
        `Turn ${turn} enters prepareNextTurn (:186) and emits turn_start; because pending messages were already drained, :204 does not poll again, preventing double delivery in one-at-a-time mode.`,
      prepareNextDetail:
        'Only if the previous poll was empty and prepareNextTurn takes several seconds (such as compaction) does :204 poll Steering again.',
      injectInvariant: (kind) =>
        `inject pending (:211) diffs tools via declareToolChanges and appends the drained ${kind} messages into context.`,
      injectDetail:
        'Messages move from the queue into currentContext.messages, then execution proceeds to prepareRequest (:219).',
      errorExitInvariant: (reason) =>
        `Rose exit (:245): stopReason="${reason}" immediately terminates the loop! finishTurn (:252) still runs, but its decision is ignored and both Steering and Follow-up queues are skipped.`,
      errorExitDetail: (steeringCount, followUpCount) =>
        `${steeringCount} Steering and ${followUpCount} Follow-up ${plural(steeringCount + followUpCount, 'item remains', 'items remain')} unconsumed; agent_end fires immediately.`,
      assistantLengthLabel: 'assistant(length · truncated tool call)',
      assistantStopLabel: 'assistant(stop · answer complete)',
      streamInvariant: (turn, reason) =>
        `Turn ${turn} streamAssistantResponse (:242) completes with stopReason="${reason}".`,
      streamDetail:
        'The model boundary runs transformContext → convertToLlm → normalizeContext → streamFn in order.',
      toolUseInvariant: (steeringCount) =>
        `tool calls (:263) runs read and appends toolResult to context; Steering (${steeringCount} queued) never interrupts an in-flight tool!`,
      toolUseDetail:
        'Tool results are appended to currentContext.messages (:274), ensuring the inner loop continues on the next check.',
      toolLengthResultLabel: 'toolResult(isError:true · length truncated, not executed)',
      toolLengthInvariant:
        'Common pitfall (:493): on stopReason="length", the loop never runs truncated tool calls — it fails all of them and uses the inner loop for another turn!',
      toolLengthDetail:
        'The model receives isError:true to retry with complete arguments instead of executing side effects with half-formed inputs.',
      finishEndInvariant:
        'Exit 2 (:289): finishTurn returned { action: "end" }, ending the run right after turn_end without polling queues.',
      finishEndDetail: (steeringCount, followUpCount) =>
        `Even with ${steeringCount} Steering or ${followUpCount} Follow-up items remaining, they stay queued for the next run.`,
      finishNormalInvariant: (turn, isContinue) =>
        `finishTurn (:286) returned ${isContinue ? '{ action: "continue" }' : 'undefined (default)'} and emitted turn_end(T${turn}).`,
      finishNormalDetail:
        'One turn is complete (an assistant response plus its tool calls and results), entering the inner queue poll at :295.',
      pollInnerInvariant: (hasToolResults, drainedCount, mode, followUpCount) => {
        const parts: string[] = []
        if (hasToolResults) parts.push('pending toolResult present')
        if (drainedCount > 0) {
          parts.push(`drained ${drainedCount} Steering (${mode})`)
        }
        return `Inner loop returns (:295 → :186): ${parts.join(' and ')}. Follow-up (${followUpCount} queued) must keep waiting for the inner loop to drain!`
      },
      pollInnerDetailDrained: (texts) =>
        `Dequeued Steering: ${texts.map((t) => `"${t}"`).join(', ')}; the Follow-up queue remains untouched.`,
      pollInnerDetailToolsOnly:
        'Tool results were written to context, so the inner loop returns directly to prepareNextTurn for the next turn.',
      pollOuterInvariant: (drainedCount, mode, nextTurn) => {
        const outerReason =
          drainedCount > 0
            ? `inner loop drained, and outer loop (:302) drained ${drainedCount} Follow-up via ${mode}`
            : 'inner loop drained, but finishTurn requested { action: "continue" }'
        return `Outer loop returns (:302 → :186): ${outerReason}, driving runLoop into Turn ${nextTurn}.`
      },
      pollOuterDetail:
        'runLoop itself has no turn limit; as long as Follow-up items or an explicit continue remain in the outer loop, it keeps running.',
      exitIdleInvariant:
        'Exit 3 (:317): no pending tool results, no Steering, no Follow-up, and no explicit continue → emits agent_end cleanly and returns newMessages.',
      exitIdleDetail: (turns, messageCount) =>
        `The run completed in ${turns} ${plural(turns, 'turn', 'turns')} and produced ${messageCount} context ${plural(messageCount, 'message', 'messages')}.`,
    },
  },
  'zh-CN': {
    presetsAria: 'runLoop 场景预设',
    whatIfLabel: '如果……会怎样？',
    presets: {
      golden: '双队列标准路径',
      length: '输出截断 length 含工具',
      error: '厂商 error 跳过双队列',
      batchAll: 'all 模式批量出队',
    },
    stopReasonLabel: '首轮 stopReason',
    stopReasonItems: [
      { value: 'toolUse', label: 'toolUse（正常工具调用）' },
      { value: 'stop', label: 'stop（纯文本回答）' },
      { value: 'length', label: 'length（截断含工具调用）' },
      { value: 'error', label: 'error（厂商失败）' },
      { value: 'aborted', label: 'aborted（用户中止）' },
    ],
    deliveryModeLabel: '队列投递模式',
    deliveryModeAria: '选择队列投递模式',
    finishActionLabel: 'finishTurn 钩子',
    finishActionAria: '选择 finishTurn 钩子返回值',
    toolbarAria: 'runLoop 单步执行控制',
    stepBack: '后退一步',
    stepForward: '前进一步',
    jumpEnd: '跳至终点',
    resetSim: '重置循环模拟',
    enqueueSteering: '入队 Steering',
    enqueueFollowUp: '入队 Follow-up',
    clearQueues: '清空双队列',
    stepBadge: (step, total, turn) => `步骤 ${step} / ${total} · 第 ${turn} 轮`,
    pathSectionAria: 'runLoop 节点与停止出口状态',
    pathHeading: 'RUNLOOP 路径与分支（agent/agent-loop.ts）',
    innerLoopPill: '内层回路 (:295 → :186)',
    outerLoopPill: '外层回路 (:302 → :186)',
    loopNodes: [
      { id: 'entry', line: ':102', title: 'runAgentLoop', sub: 'agent_start · turn_start · prompt' },
      { id: 'poll-start', line: ':176', title: 'poll steering', sub: '首轮前检查 Steering 队列' },
      { id: 'prepare-next', line: ':186', title: 'prepareNextTurn', sub: '首轮跳过；续轮重轮询 :204 · turn_start' },
      { id: 'inject', line: ':211', title: 'inject pending', sub: 'declareToolChanges · 注入待处理消息' },
      { id: 'prepare-req', line: ':219', title: 'prepareRequest', sub: '可替换上下文、模型与思考级别' },
      { id: 'stream', line: ':242', title: 'streamAssistantResponse', sub: 'transformContext → convertToLlm → streamFn' },
      { id: 'tools', line: ':263', title: 'tool calls', sub: 'toolUse 执行；length 全部判错 :493' },
      { id: 'finish', line: ':286', title: 'finishTurn → turn_end', sub: '返回 continue / end / 无决定' },
      { id: 'poll-inner', line: ':295', title: 'poll steering（内层）', sub: '每轮 turn_end 后检查内层回路' },
      { id: 'poll-outer', line: ':302', title: 'poll follow-ups（外层）', sub: '仅在内层即将退出时轮询' },
    ],
    exitsLabel: '3 个精确停止出口',
    exit1Badge: ':245 出口 1',
    exit1Desc: 'error / aborted（忽略 finishTurn，跳过双队列）',
    exit2Badge: ':289 出口 2',
    exit2Desc: 'finishTurn 返回 { action: "end" }',
    exit3Badge: ':317 出口 3',
    exit3Desc: '无工具结果 · 无 Steering · 无 Follow-up · 无 continue',
    queuesSectionAria: 'Steering 与 Follow-up 双队列状态',
    queuesHeading: (mode) => `待处理双队列（模式：${mode}）`,
    steeringQueueBadge: 'Steering（内层 :295）',
    followUpQueueBadge: 'Follow-up（外层 :302）',
    pendingCount: (count) => `待投递 ${count} 条`,
    queueEmpty: '队列已空',
    contextSectionAria: '上下文消息与已发出事件',
    contextHeading: (count) => `CURRENTCONTEXT.MESSAGES（${count} 条）`,
    eventTraceLabel: '事件轨迹',
    steeringPool: ['先只查 src/ 目录', '改用只读命令验证', '忽略测试夹具文件'],
    followUpPool: ['最后补充单元测试', '输出一份改动摘要', '检查类型导出边界'],
    trace: {
      initialUserLabel: 'user: "排查 agent-loop.ts"',
      entryInvariant:
        'runAgentLoop (:102) 先发出 agent_start 与首次 turn_start，因此首轮会跳过 prepareNextTurn。',
      entryDetail: '初始提示已写入上下文；队列中的 Steering 与 Follow-up 处于待命状态。',
      pollStartDrainedInvariant: (mode, count) =>
        `循环起点 (:176) 轮询 Steering，按 ${mode} 模式取出 ${count} 条；首轮跳过 :186 直达注入阶段。`,
      pollStartDrainedDetail: (texts) =>
        `已从 Steering 队列取出 ${texts.map((t) => `“${t}”`).join('、')}，将随首轮上下文一起注入。`,
      pollStartIdleInvariant:
        '循环起点 (:176) 轮询 Steering（此处模拟队列在首轮工具/生成期间才到达），首轮跳过 prepareNextTurn (:186)。',
      pollStartIdleDetail:
        '真实运行中用户常在流式输出或工具执行期间按 Enter 投递 Steering，它要等本轮工具完成后才在 :295 取出。',
      prepareNextInvariant: (turn) =>
        `第 ${turn} 轮进入 prepareNextTurn (:186) 并发出 turn_start；因上次已取出待处理消息，:204 不会二次取出，防止 one-at-a-time 同轮双投。`,
      prepareNextDetail:
        '若前一次轮询为空且 prepareNextTurn 耗时数秒（例如压缩），:204 才会再次轮询 Steering。',
      injectInvariant: (kind) =>
        `inject pending (:211) 通过 declareToolChanges 检查工具差异，并将已取出的 ${kind} 消息正式推入上下文。`,
      injectDetail: '消息已从队列移入 currentContext.messages，随后进入 prepareRequest (:219)。',
      errorExitInvariant: (reason) =>
        `玫瑰色出口 (:245)：stopReason="${reason}" 立即终止循环！finishTurn (:252) 虽仍运行但其决定被忽略，Steering 与 Follow-up 双队列全部跳过。`,
      errorExitDetail: (steeringCount, followUpCount) =>
        `队列中剩余 Steering ${steeringCount} 条、Follow-up ${followUpCount} 条均不会被消费，直接触发 agent_end。`,
      assistantLengthLabel: 'assistant(length · 截断工具调用)',
      assistantStopLabel: 'assistant(stop · 回答完成)',
      streamInvariant: (turn, reason) =>
        `第 ${turn} 轮 streamAssistantResponse (:242) 完成，返回 stopReason="${reason}"。`,
      streamDetail: '模型边界依次执行 transformContext → convertToLlm → normalizeContext → streamFn。',
      toolUseInvariant: (steeringCount) =>
        `tool calls (:263) 执行 read 并把 toolResult 推入上下文；Steering（当前 ${steeringCount} 条）绝不打断正在运行的工具！`,
      toolUseDetail: '工具结果写回 currentContext.messages (:274)，保证内层循环在下一次判定时继续。',
      toolLengthResultLabel: 'toolResult(isError:true · length 截断未执行)',
      toolLengthInvariant:
        '易踩的坑 (:493)：stopReason="length" 时循环不会执行任何截断的工具调用，而是全部判错并仍借内层循环再跑一轮！',
      toolLengthDetail: '模型收到 isError:true 提示重新发出完整参数，不会用半截参数执行副作用。',
      finishEndInvariant:
        '出口 2 (:289)：finishTurn 返回 { action: "end" }，本轮 turn_end 后直接结束运行，不再轮询队列。',
      finishEndDetail: (steeringCount, followUpCount) =>
        `即使仍有 ${steeringCount} 条 Steering 或 ${followUpCount} 条 Follow-up，都会留待下次运行。`,
      finishNormalInvariant: (turn, isContinue) =>
        `finishTurn (:286) 返回 ${isContinue ? '{ action: "continue" }' : 'undefined（默认）'}，发出 turn_end(T${turn})。`,
      finishNormalDetail: '一个轮次定义完毕（一次助手响应 + 其工具调用与结果），进入内层队列轮询点 :295。',
      pollInnerInvariant: (hasToolResults, drainedCount, mode, followUpCount) => {
        const parts: string[] = []
        if (hasToolResults) parts.push('存在未终止的 toolResult')
        if (drainedCount > 0) parts.push(`取出 ${drainedCount} 条 Steering (${mode})`)
        return `内层循环返回 (:295 → :186)：${parts.join(' 且 ')}。Follow-up（${followUpCount} 条）必须继续等待内层排空！`
      },
      pollInnerDetailDrained: (texts) =>
        `已出队 Steering：${texts.map((t) => `“${t}”`).join('、')}；Follow-up 队列未被触碰。`,
      pollInnerDetailToolsOnly: '工具结果已写入上下文，内层循环直接回到 prepareNextTurn 开启下一轮。',
      pollOuterInvariant: (drainedCount, mode, nextTurn) => {
        const outerReason =
          drainedCount > 0
            ? `内层已排空，外层 (:302) 按 ${mode} 取出 ${drainedCount} 条 Follow-up`
            : '内层已排空，但 finishTurn 要求 { action: "continue" }'
        return `外层循环返回 (:302 → :186)：${outerReason}，驱动 runLoop 开启第 ${nextTurn} 轮。`
      },
      pollOuterDetail: 'runLoop 本身没有轮次上限；只要外层仍有 Follow-up 或显式 continue，就会继续运行。',
      exitIdleInvariant:
        '出口 3 (:317)：无未终止工具结果、无 Steering、无 Follow-up、无显式 continue → 正常发出 agent_end 并返回 newMessages。',
      exitIdleDetail: (turns, messageCount) =>
        `整次运行共经历 ${turns} 个轮次，产生 ${messageCount} 条上下文消息。`,
    },
  },
  ja: {
    presetsAria: 'runLoop シナリオプリセット',
    whatIfLabel: 'もし……なら？',
    presets: {
      golden: '二層キューの標準経路',
      length: 'length 打ち切り＋ツール呼び出し',
      error: 'プロバイダ error で両キューをスキップ',
      batchAll: 'all モードで一括取り出し',
    },
    stopReasonLabel: '初回ターンの stopReason',
    stopReasonItems: [
      { value: 'toolUse', label: 'toolUse（通常のツール呼び出し）' },
      { value: 'stop', label: 'stop（テキスト回答のみ）' },
      { value: 'length', label: 'length（ツール呼び出し途中で打ち切り）' },
      { value: 'error', label: 'error（プロバイダ障害）' },
      { value: 'aborted', label: 'aborted（ユーザー中断）' },
    ],
    deliveryModeLabel: 'キュー配信モード',
    deliveryModeAria: 'キュー配信モードを選択',
    finishActionLabel: 'finishTurn フック',
    finishActionAria: 'finishTurn フックの戻り値を選択',
    toolbarAria: 'runLoop ステップ実行コントロール',
    stepBack: '1 ステップ戻る',
    stepForward: '1 ステップ進む',
    jumpEnd: '末尾へ移動',
    resetSim: 'シミュレーションをリセット',
    enqueueSteering: 'Steering を追加',
    enqueueFollowUp: 'Follow-up を追加',
    clearQueues: '両キューを空にする',
    stepBadge: (step, total, turn) => `ステップ ${step} / ${total} · ターン ${turn}`,
    pathSectionAria: 'runLoop のノードと終了出口の状態',
    pathHeading: 'RUNLOOP の経路と分岐（agent/agent-loop.ts）',
    innerLoopPill: '内側ループ (:295 → :186)',
    outerLoopPill: '外側ループ (:302 → :186)',
    loopNodes: [
      { id: 'entry', line: ':102', title: 'runAgentLoop', sub: 'agent_start · turn_start · prompt' },
      { id: 'poll-start', line: ':176', title: 'poll steering', sub: '初回ターン前に Steering キューを確認' },
      { id: 'prepare-next', line: ':186', title: 'prepareNextTurn', sub: '初回はスキップ・継続ターンは :204 を再確認 · turn_start' },
      { id: 'inject', line: ':211', title: 'inject pending', sub: 'declareToolChanges · 保留メッセージを注入' },
      { id: 'prepare-req', line: ':219', title: 'prepareRequest', sub: 'コンテキスト・モデル・思考レベルを差し替え可能' },
      { id: 'stream', line: ':242', title: 'streamAssistantResponse', sub: 'transformContext → convertToLlm → streamFn' },
      { id: 'tools', line: ':263', title: 'tool calls', sub: 'toolUse で実行・length は全件エラー化 :493' },
      { id: 'finish', line: ':286', title: 'finishTurn → turn_end', sub: 'continue / end / 判定なし を返却' },
      { id: 'poll-inner', line: ':295', title: 'poll steering（内側）', sub: '毎ターンの turn_end 後に内側ループを確認' },
      { id: 'poll-outer', line: ':302', title: 'poll follow-ups（外側）', sub: '内側ループ終了直前にのみポーリング' },
    ],
    exitsLabel: '3 つの厳密な終了出口',
    exit1Badge: ':245 出口 1',
    exit1Desc: 'error / aborted（finishTurn を無視し、両キューをスキップ）',
    exit2Badge: ':289 出口 2',
    exit2Desc: 'finishTurn が { action: "end" } を返却',
    exit3Badge: ':317 出口 3',
    exit3Desc: 'ツール結果なし · Steering なし · Follow-up なし · continue なし',
    queuesSectionAria: 'Steering と Follow-up の二層キュー状態',
    queuesHeading: (mode) => `待機中の二層キュー（モード：${mode}）`,
    steeringQueueBadge: 'Steering（内側 :295）',
    followUpQueueBadge: 'Follow-up（外側 :302）',
    pendingCount: (count) => `待機中 ${count} 件`,
    queueEmpty: 'キューは空です',
    contextSectionAria: 'コンテキストメッセージと発火済みイベント',
    contextHeading: (count) => `CURRENTCONTEXT.MESSAGES（${count} 件）`,
    eventTraceLabel: 'イベントトレース',
    steeringPool: ['まず src/ ディレクトリだけ確認', '読み取り専用コマンドで検証', 'テストフィクスチャを除外'],
    followUpPool: ['最後に単体テストを追加', '変更点の要約を出力', '型エクスポート境界を確認'],
    trace: {
      initialUserLabel: 'user: "agent-loop.ts を調査"',
      entryInvariant:
        'runAgentLoop (:102) が先に agent_start と初回の turn_start を発火するため、初回ターンは prepareNextTurn をスキップします。',
      entryDetail:
        '初期プロンプトがコンテキストへ書き込まれ、Steering と Follow-up キューのメッセージが待機状態です。',
      pollStartDrainedInvariant: (mode, count) =>
        `ループ開始点 (:176) で Steering を確認し、${mode} モードで ${count} 件を取り出しました。初回ターンは :186 を飛ばして注入フェーズへ進みます。`,
      pollStartDrainedDetail: (texts) =>
        `Steering キューから ${texts.map((t) => `「${t}」`).join('、')} を取り出しました。初回ターンのコンテキストと一緒に注入されます。`,
      pollStartIdleInvariant:
        'ループ開始点 (:176) で Steering を確認（ここでは初回ツールの実行・生成中に到着したケースを再現）し、初回ターンは prepareNextTurn (:186) をスキップします。',
      pollStartIdleDetail:
        '実運用ではストリーミング中やツール実行中にユーザーが Enter で Steering を送ることが多く、そのターンのツール完了後に :295 で取り出されます。',
      prepareNextInvariant: (turn) =>
        `ターン ${turn} で prepareNextTurn (:186) に入り turn_start を発火します。直前に保留メッセージを取得済みのため :204 では再取得せず、one-at-a-time での二重配信を防ぎます。`,
      prepareNextDetail:
        '直前のポーリングが空で、かつ prepareNextTurn に数秒かかった場合（圧縮など）にのみ :204 で Steering を再確認します。',
      injectInvariant: (kind) =>
        `inject pending (:211) が declareToolChanges でツール差分を確認し、取り出した ${kind} メッセージをコンテキストへ追加します。`,
      injectDetail:
        'メッセージがキューから currentContext.messages へ移され、続いて prepareRequest (:219) へ進みます。',
      errorExitInvariant: (reason) =>
        `ローズ出口 (:245)：stopReason="${reason}" によりループを即座に終了します！finishTurn (:252) は実行されますがその判定は無視され、Steering と Follow-up の両キューはスキップされます。`,
      errorExitDetail: (steeringCount, followUpCount) =>
        `キューに残った Steering ${steeringCount} 件・Follow-up ${followUpCount} 件は消費されず、直ちに agent_end が発火します。`,
      assistantLengthLabel: 'assistant(length · 途中で切れたツール呼び出し)',
      assistantStopLabel: 'assistant(stop · 回答完了)',
      streamInvariant: (turn, reason) =>
        `ターン ${turn} の streamAssistantResponse (:242) が完了し、stopReason="${reason}" を返しました。`,
      streamDetail:
        'モデル境界では transformContext → convertToLlm → normalizeContext → streamFn の順に処理されます。',
      toolUseInvariant: (steeringCount) =>
        `tool calls (:263) が read を実行して toolResult をコンテキストへ追加します。Steering（現在 ${steeringCount} 件）が実行中のツールを中断することはありません！`,
      toolUseDetail:
        'ツール結果が currentContext.messages (:274) へ書き戻され、内側ループは次の判定で継続します。',
      toolLengthResultLabel: 'toolResult(isError:true · length 打ち切り・未実行)',
      toolLengthInvariant:
        '落とし穴 (:493)：stopReason="length" のとき途中で切れたツール呼び出しは一切実行されず、すべてエラー扱いにして内側ループでもう 1 ターン回します！',
      toolLengthDetail:
        'モデルは isError:true を受け取って完全な引数を再出力でき、中途半端な引数で副作用を実行するのを防ぎます。',
      finishEndInvariant:
        '出口 2 (:289)：finishTurn が { action: "end" } を返したため、このターンの turn_end 後にキューを確認せず実行を終了します。',
      finishEndDetail: (steeringCount, followUpCount) =>
        `Steering ${steeringCount} 件や Follow-up ${followUpCount} 件が残っていても、次回の実行まで保留されます。`,
      finishNormalInvariant: (turn, isContinue) =>
        `finishTurn (:286) が ${isContinue ? '{ action: "continue" }' : 'undefined（デフォルト）'} を返し、turn_end(T${turn}) を発火しました。`,
      finishNormalDetail:
        '1 ターン（アシスタント応答＋そのツール呼び出しと結果）が完了し、内側キュー確認点 :295 へ進みます。',
      pollInnerInvariant: (hasToolResults, drainedCount, mode, followUpCount) => {
        const parts: string[] = []
        if (hasToolResults) parts.push('未完了の toolResult あり')
        if (drainedCount > 0) parts.push(`Steering を ${drainedCount} 件取り出し (${mode})`)
        return `内側ループへ復帰 (:295 → :186)：${parts.join('、かつ ')}。Follow-up（${followUpCount} 件）は内側ループが空になるまで待機します！`
      },
      pollInnerDetailDrained: (texts) =>
        `取り出した Steering：${texts.map((t) => `「${t}」`).join('、')}。Follow-up キューには手を触れていません。`,
      pollInnerDetailToolsOnly:
        'ツール結果がコンテキストへ書き込まれたため、内側ループはそのまま prepareNextTurn へ戻って次のターンを開始します。',
      pollOuterInvariant: (drainedCount, mode, nextTurn) => {
        const outerReason =
          drainedCount > 0
            ? `内側ループが空になり、外側 (:302) が ${mode} で Follow-up を ${drainedCount} 件取り出したため`
            : '内側ループが空になりましたが、finishTurn が { action: "continue" } を要求したため'
        return `外側ループへ復帰 (:302 → :186)：${outerReason}、runLoop がターン ${nextTurn} を開始します。`
      },
      pollOuterDetail:
        'runLoop 自体にターン数上限はありません。外側に Follow-up または明示的な continue が残る限り実行を続けます。',
      exitIdleInvariant:
        '出口 3 (:317)：未完了のツール結果なし・Steering なし・Follow-up なし・明示的な continue なし → 正常に agent_end を発火して newMessages を返します。',
      exitIdleDetail: (turns, messageCount) =>
        `この実行は合計 ${turns} ターンで完了し、${messageCount} 件のコンテキストメッセージを生成しました。`,
    },
  },
  ko: {
    presetsAria: 'runLoop 시나리오 프리셋',
    whatIfLabel: '만약……이라면?',
    presets: {
      golden: '이중 큐 표준 경로',
      length: 'length 잘림 + 도구 호출',
      error: '프로바이더 error로 큐 건너뛰기',
      batchAll: 'all 모드 일괄 꺼내기',
    },
    stopReasonLabel: '첫 턴 stopReason',
    stopReasonItems: [
      { value: 'toolUse', label: 'toolUse (정상 도구 호출)' },
      { value: 'stop', label: 'stop (일반 텍스트 응답)' },
      { value: 'length', label: 'length (도구 호출 포함 출력 잘림)' },
      { value: 'error', label: 'error (프로바이더 오류)' },
      { value: 'aborted', label: 'aborted (사용자 중단)' },
    ],
    deliveryModeLabel: '큐 전달 모드',
    deliveryModeAria: '큐 전달 모드 선택',
    finishActionLabel: 'finishTurn 훅',
    finishActionAria: 'finishTurn 훅 반환값 선택',
    toolbarAria: 'runLoop 단계별 실행 제어',
    stepBack: '이전 단계',
    stepForward: '다음 단계',
    jumpEnd: '끝으로 이동',
    resetSim: '시뮬레이션 초기화',
    enqueueSteering: 'Steering 추가',
    enqueueFollowUp: 'Follow-up 추가',
    clearQueues: '두 큐 비우기',
    stepBadge: (step, total, turn) => `단계 ${step} / ${total} · ${turn}턴`,
    pathSectionAria: 'runLoop 노드 및 종료 출구 상태',
    pathHeading: 'RUNLOOP 경로와 분기 (agent/agent-loop.ts)',
    innerLoopPill: '내부 루프 (:295 → :186)',
    outerLoopPill: '외부 루프 (:302 → :186)',
    loopNodes: [
      { id: 'entry', line: ':102', title: 'runAgentLoop', sub: 'agent_start · turn_start · prompt' },
      { id: 'poll-start', line: ':176', title: 'poll steering', sub: '첫 턴 전에 Steering 큐 확인' },
      { id: 'prepare-next', line: ':186', title: 'prepareNextTurn', sub: '첫 턴 건너뜀 · 후속 턴은 :204 재확인 · turn_start' },
      { id: 'inject', line: ':211', title: 'inject pending', sub: 'declareToolChanges · 대기 메시지 주입' },
      { id: 'prepare-req', line: ':219', title: 'prepareRequest', sub: '컨텍스트, 모델, 사고 수준 교체 가능' },
      { id: 'stream', line: ':242', title: 'streamAssistantResponse', sub: 'transformContext → convertToLlm → streamFn' },
      { id: 'tools', line: ':263', title: 'tool calls', sub: 'toolUse 실행 · length 전체 오류 처리 :493' },
      { id: 'finish', line: ':286', title: 'finishTurn → turn_end', sub: 'continue / end / 결정 없음 반환' },
      { id: 'poll-inner', line: ':295', title: 'poll steering (내부)', sub: '매 턴 turn_end 후 내부 루프 확인' },
      { id: 'poll-outer', line: ':302', title: 'poll follow-ups (외부)', sub: '내부 루프가 종료되기 직전에만 폴링' },
    ],
    exitsLabel: '3개의 정확한 종료 출구',
    exit1Badge: ':245 출구 1',
    exit1Desc: 'error / aborted (finishTurn 무시, 두 큐 모두 건너뜀)',
    exit2Badge: ':289 출구 2',
    exit2Desc: 'finishTurn이 { action: "end" } 반환',
    exit3Badge: ':317 출구 3',
    exit3Desc: '도구 결과 없음 · Steering 없음 · Follow-up 없음 · continue 없음',
    queuesSectionAria: 'Steering 및 Follow-up 이중 큐 상태',
    queuesHeading: (mode) => `대기 중인 이중 큐 (모드: ${mode})`,
    steeringQueueBadge: 'Steering (내부 :295)',
    followUpQueueBadge: 'Follow-up (외부 :302)',
    pendingCount: (count) => `대기 중 ${count}건`,
    queueEmpty: '큐가 비어 있습니다',
    contextSectionAria: '컨텍스트 메시지 및 발행된 이벤트',
    contextHeading: (count) => `CURRENTCONTEXT.MESSAGES (${count}건)`,
    eventTraceLabel: '이벤트 추적',
    steeringPool: ['먼저 src/ 디렉터리만 확인', '읽기 전용 명령으로 검증', '테스트 픽스처 파일 제외'],
    followUpPool: ['마지막에 단위 테스트 추가', '변경 요약 출력', '타입 export 경계 확인'],
    trace: {
      initialUserLabel: 'user: "agent-loop.ts 점검"',
      entryInvariant:
        'runAgentLoop (:102)이 먼저 agent_start와 첫 turn_start를 발행하므로 첫 턴은 prepareNextTurn을 건너뜁니다.',
      entryDetail:
        '초기 프롬프트가 컨텍스트에 기록되었으며, Steering과 Follow-up 큐의 메시지가 대기 중입니다.',
      pollStartDrainedInvariant: (mode, count) =>
        `루프 시작점 (:176)에서 Steering을 폴링해 ${mode} 모드로 ${count}건을 꺼냈습니다. 첫 턴은 :186을 건너뛰고 주입 단계로 직행합니다.`,
      pollStartDrainedDetail: (texts) =>
        `Steering 큐에서 ${texts.map((t) => `“${t}”`).join(', ')} 항목을 꺼냈으며 첫 턴 컨텍스트와 함께 주입됩니다.`,
      pollStartIdleInvariant:
        '루프 시작점 (:176)에서 Steering을 폴링합니다(여기서는 첫 턴 도구 실행/생성 중에 도착한 상황을 시뮬레이션). 첫 턴은 prepareNextTurn (:186)을 건너뜁니다.',
      pollStartIdleDetail:
        '실제 실행에서는 스트리밍이나 도구 실행 중 사용자가 Enter로 Steering을 보내는 경우가 많으며, 현재 턴의 도구가 끝난 뒤 :295에서 꺼냅니다.',
      prepareNextInvariant: (turn) =>
        `${turn}턴에서 prepareNextTurn (:186)에 진입하고 turn_start를 발행합니다. 직전에 대기 메시지를 이미 꺼냈으므로 :204에서 중복 폴링하지 않아 one-at-a-time 동시 이중 전달을 방지합니다.`,
      prepareNextDetail:
        '이전 폴링이 비어 있었고 prepareNextTurn이 수 초 걸린 경우(예: 컨텍스트 압축)에만 :204에서 Steering을 다시 폴링합니다.',
      injectInvariant: (kind) =>
        `inject pending (:211)이 declareToolChanges로 도구 변경 사항을 확인하고, 꺼낸 ${kind} 메시지를 컨텍스트에 공식 추가합니다.`,
      injectDetail:
        '메시지가 큐에서 currentContext.messages로 이동했으며 이어서 prepareRequest (:219)로 진행합니다.',
      errorExitInvariant: (reason) =>
        `로즈 출구 (:245): stopReason="${reason}"으로 루프가 즉시 종료됩니다! finishTurn (:252)은 실행되지만 결정은 무시되며 Steering과 Follow-up 두 큐 모두 건너뜁니다.`,
      errorExitDetail: (steeringCount, followUpCount) =>
        `큐에 남은 Steering ${steeringCount}건, Follow-up ${followUpCount}건은 소비되지 않고 즉시 agent_end가 발행됩니다.`,
      assistantLengthLabel: 'assistant(length · 잘린 도구 호출)',
      assistantStopLabel: 'assistant(stop · 응답 완료)',
      streamInvariant: (turn, reason) =>
        `${turn}턴 streamAssistantResponse (:242)가 완료되어 stopReason="${reason}"을 반환했습니다.`,
      streamDetail:
        '모델 경계에서 transformContext → convertToLlm → normalizeContext → streamFn 순으로 실행됩니다.',
      toolUseInvariant: (steeringCount) =>
        `tool calls (:263)가 read를 실행하고 toolResult를 컨텍스트에 추가합니다. Steering(현재 ${steeringCount}건)은 실행 중인 도구를 절대 중단시키지 않습니다!`,
      toolUseDetail:
        '도구 결과가 currentContext.messages (:274)에 기록되어 내부 루프가 다음 판정에서 계속 진행됩니다.',
      toolLengthResultLabel: 'toolResult(isError:true · length 잘림 미실행)',
      toolLengthInvariant:
        '주의할 함정 (:493): stopReason="length"일 때 루프는 잘린 도구 호출을 실행하지 않고 모두 오류로 처리한 뒤 내부 루프로 한 턴 더 실행합니다!',
      toolLengthDetail:
        '모델이 isError:true를 받아 완전한 인수로 다시 호출하도록 유도하며, 반쪽짜리 인수로 부수효과가 실행되는 것을 막습니다.',
      finishEndInvariant:
        '출구 2 (:289): finishTurn이 { action: "end" }를 반환하여 이번 턴의 turn_end 직후 큐를 폴링하지 않고 실행을 종료합니다.',
      finishEndDetail: (steeringCount, followUpCount) =>
        `Steering ${steeringCount}건이나 Follow-up ${followUpCount}건이 남아 있더라도 다음 실행으로 보류됩니다.`,
      finishNormalInvariant: (turn, isContinue) =>
        `finishTurn (:286)이 ${isContinue ? '{ action: "continue" }' : 'undefined(기본값)'}를 반환하고 turn_end(T${turn})를 발행했습니다.`,
      finishNormalDetail:
        '한 턴(어시스턴트 응답 + 해당 도구 호출 및 결과)이 완료되어 내부 큐 폴링 지점 :295로 진입합니다.',
      pollInnerInvariant: (hasToolResults, drainedCount, mode, followUpCount) => {
        const parts: string[] = []
        if (hasToolResults) parts.push('처리할 toolResult 존재')
        if (drainedCount > 0) parts.push(`Steering ${drainedCount}건 꺼냄 (${mode})`)
        return `내부 루프로 복귀 (:295 → :186): ${parts.join(' 및 ')}. Follow-up(${followUpCount}건)은 내부 루프가 비워질 때까지 계속 대기합니다!`
      },
      pollInnerDetailDrained: (texts) =>
        `큐에서 꺼낸 Steering: ${texts.map((t) => `“${t}”`).join(', ')}. Follow-up 큐는 건드리지 않았습니다.`,
      pollInnerDetailToolsOnly:
        '도구 결과가 컨텍스트에 기록되어 내부 루프가 곧바로 prepareNextTurn으로 돌아가 다음 턴을 시작합니다.',
      pollOuterInvariant: (drainedCount, mode, nextTurn) => {
        const outerReason =
          drainedCount > 0
            ? `내부 루프가 비워졌고 외부 (:302)가 ${mode} 모드로 Follow-up ${drainedCount}건을 꺼내`
            : '내부 루프가 비워졌지만 finishTurn이 { action: "continue" }를 요청해'
        return `외부 루프로 복귀 (:302 → :186): ${outerReason} runLoop이 ${nextTurn}턴을 시작합니다.`
      },
      pollOuterDetail:
        'runLoop 자체에는 턴 상한이 없으며, 외부에 Follow-up이나 명시적 continue가 남아 있는 한 계속 실행됩니다.',
      exitIdleInvariant:
        '출구 3 (:317): 미완료 도구 결과 없음 · Steering 없음 · Follow-up 없음 · 명시적 continue 없음 → 정상적으로 agent_end를 발행하고 newMessages를 반환합니다.',
      exitIdleDetail: (turns, messageCount) =>
        `전체 실행은 총 ${turns}턴을 거쳐 ${messageCount}건의 컨텍스트 메시지를 생성했습니다.`,
    },
  },
}
