import type { SiteLocale } from '../../lib/i18n'

export type JoinPolicy = 'failFast' | 'allSettled'
export type ScenarioId = 'idle' | 'sibling-fail' | 'parent-completing' | 'esc-abort' | 'orphan-abort'
export type NodeId =
  | 'conv-root'
  | 'gen-9'
  | 'tool-a'
  | 'tool-b'
  | 'sub-fg'
  | 'bg-anchor'
  | 'bg-worker'
  | 'bg-reporter'
export type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

export interface NodeStateCopy {
  readonly status: string
  readonly detail: string
}

export interface WaterfallRowCopy {
  readonly label: string
  readonly badge: string
}

export interface DurableConcurrencyAbortCopy {
  readonly policyLabel: string
  readonly policyAria: string
  readonly policyFailFast: string
  readonly policyAllSettled: string
  readonly formatCurrentDrill: (scenario: ScenarioId, policy: JoinPolicy) => string
  readonly scenariosToolbarAria: string
  readonly btnSiblingFail: string
  readonly btnParentCompleting: string
  readonly btnEscAbort: string
  readonly btnOrphanAbort: string
  readonly btnResetTree: string
  readonly treeHeading: string
  readonly treeAria: string
  readonly treeDataLabels: Record<NodeId, string>
  readonly treeRowTitles: Record<NodeId, string>
  readonly detailsHeading: string
  readonly phase1Chip: string
  readonly phase1BeforeCode: string
  readonly phase1AfterCode: string
  readonly phase2Chip: string
  readonly phase2BeforeCode: string
  readonly phase2AfterCode: string
  readonly formatSelectedNode: (nodeId: NodeId) => string
  readonly btnUndoSpawnAttempt: string
  readonly btnTryCompletingSpawn: string
  readonly completingErrorLead: string
  readonly completingErrorBeforeCompleting: string
  readonly completingErrorBetweenCodes: string
  readonly completingErrorAfterTerminal: string
  readonly waterfallHeading: string
  readonly waterfallAria: string
  readonly colTaskStage: string
  readonly colTransition: string
  readonly colTimelineAria: string
  readonly formatBarLabel: (label: string, start: number, end: number) => string
  readonly invariantOrphan: {
    readonly title: string
    readonly beforeBlocked: string
    readonly betweenBlockedAndJson: string
    readonly betweenJsonAndStrong: string
    readonly strongNoCleanup: string
    readonly afterStrong: string
  }
  readonly invariantEsc: {
    readonly title: string
    readonly beforeBgCode: string
    readonly betweenBgAndWait: string
    readonly betweenWaitAndAbort: string
    readonly afterAbort: string
  }
  readonly invariantCompleting: {
    readonly title: string
    readonly beforeCode: string
    readonly afterCode: string
  }
  readonly formatSiblingInvariantTitle: (policy: JoinPolicy) => string
  readonly invariantSiblingFailFast: string
  readonly invariantSiblingAllSettled: string
  readonly invariantIdle: {
    readonly title: string
    readonly beforeCode: string
    readonly afterCode: string
  }
  readonly nodeStates: {
    readonly idle: (policy: JoinPolicy) => Record<NodeId, NodeStateCopy>
    readonly siblingFail: (isFF: boolean) => Record<NodeId, NodeStateCopy>
    readonly parentCompleting: (spawnAttempted: boolean) => Record<NodeId, NodeStateCopy>
    readonly escAbort: Record<NodeId, NodeStateCopy>
    readonly orphanAbort: Record<NodeId, NodeStateCopy>
  }
  readonly waterfallRows: {
    readonly idle: (policy: JoinPolicy) => Record<'wf-gen' | 'wf-a' | 'wf-b' | 'wf-fg' | 'wf-bg', WaterfallRowCopy>
    readonly siblingFail: (isFF: boolean) => Record<'wf-gen' | 'wf-b' | 'wf-a' | 'wf-fg' | 'wf-bg', WaterfallRowCopy>
    readonly parentCompleting: Record<'wf-gen' | 'wf-a' | 'wf-fg' | 'wf-bg', WaterfallRowCopy>
    readonly escAbort: Record<'wf-p1' | 'wf-fg' | 'wf-ab' | 'wf-gen' | 'wf-bg', WaterfallRowCopy>
    readonly orphanAbort: Record<'wf-blk' | 'wf-orp' | 'wf-gen', WaterfallRowCopy>
  }
}

export const DURABLE_CONCURRENCY_ABORT_COPY: Record<SiteLocale, DurableConcurrencyAbortCopy> = {
  en: {
    policyLabel: 'Wait join policy (JoinPolicy)',
    policyAria: 'Wait join policy: failFast or allSettled',
    policyFailFast: 'failFast (cancel all on first failure)',
    policyAllSettled: 'allSettled (wait for all to finish)',
    formatCurrentDrill: (scenario, policy) => {
      if (scenario === 'idle') return 'Active drill: Running (ready to trigger)'
      if (scenario === 'sibling-fail') return `Active drill: Sibling failure (${policy})`
      if (scenario === 'parent-completing') return 'Active drill: Parent held in completing'
      if (scenario === 'esc-abort') return 'Active drill: Two-phase Esc abort'
      return 'Active drill: blocked → orphaned'
    },
    scenariosToolbarAria: 'Concurrency and abort scenario triggers',
    btnSiblingFail: 'Sibling task fails',
    btnParentCompleting: 'Parent finishes early (completing)',
    btnEscAbort: 'Esc aborts conversation (two-phase)',
    btnOrphanAbort: 'Abort blocked task with unloaded code (orphaned)',
    btnResetTree: 'Reset ownership tree',
    treeHeading: 'Ownership tree (select a node to inspect edges and state)',
    treeAria: 'Task and conversation ownership tree',
    treeDataLabels: {
      'conv-root': 'Root conversation conv 1 (unowned)',
      'gen-9': 'Generation #9 (pi.generation · owner: conv 1)',
      'tool-a': 'Tool A #12 (pi.tool · owner: #9)',
      'tool-b': 'Tool B #13 (pi.tool · owner: #9)',
      'sub-fg': 'Foreground Subagent #14 → child conv #20 → child gen #21',
      'bg-anchor': 'background: true anchor #30 (app.subagent-anchor)',
      'bg-worker': 'Background task #33 (child conv #32 · owner: #30)',
      'bg-reporter': 'Reporter #34 (app.subagent-reporter)',
    },
    treeRowTitles: {
      'conv-root': 'Root conv 1',
      'gen-9': 'Generation #9',
      'tool-a': 'Tool A #12',
      'tool-b': 'Tool B #13',
      'sub-fg': 'Foreground Subagent #14 → conv #20',
      'bg-anchor': '🚧 background: true anchor #30',
      'bg-worker': 'Background task #33 (conv #32)',
      'bg-reporter': 'Reporter #34',
    },
    detailsHeading: 'Two-phase propagation & node details',
    phase1Chip: '① Top-down abortRequested marking',
    phase1BeforeCode:
      'The scheduler cascades persistent abort markers downward in separate commits and stops immediately at any ',
    phase1AfterCode: ' anchor.',
    phase2Chip: '② Bottom-up cleanup handlers',
    phase2BeforeCode: 'Leaf nodes (tools / child conversations) run compensation and reach ',
    phase2AfterCode:
      ' first; the owner runs its own abort handler last, guaranteeing every child outcome it observes is terminal.',
    formatSelectedNode: (nodeId) => `Selected node: ${nodeId}`,
    btnUndoSpawnAttempt: 'Undo illegal spawn attempt',
    btnTryCompletingSpawn: '⚠️ Attempt to spawn a child while completing',
    completingErrorLead: 'Transaction rejected in prepare: ',
    completingErrorBeforeCompleting: 'Spawning children is forbidden once the owner is ',
    completingErrorBetweenCodes: ', ',
    completingErrorAfterTerminal:
      ', or already abort-marked (including in the same commit that finishes itself); commit child creation first, then finish the parent in a subsequent commit!',
    waterfallHeading: 'Concurrency & abort timeline waterfall',
    waterfallAria: 'Concurrent wait and two-phase abort timeline waterfall',
    colTaskStage: 'Task / Phase',
    colTransition: 'State transition',
    colTimelineAria: 'Timeline',
    formatBarLabel: (label, start, end) => `${label}, window ${start}–${end}`,
    invariantOrphan: {
      title: 'orphaned invariant: ',
      beforeBlocked: 'Missing code alone only leaves a task ',
      betweenBlockedAndJson: ' and never orphans it automatically; only aborting a blocked task finishes it with ',
      betweenJsonAndStrong: ' and retires its document, ',
      strongNoCleanup: 'without running any cleanup code',
      afterStrong: '.',
    },
    invariantEsc: {
      title: 'Two-phase abort & background firewall: ',
      beforeBgCode: 'Abort markers propagate top-down while cleanup handlers execute bottom-up; a ',
      betweenBgAndWait: ' anchor stops ordinary Esc and ',
      betweenWaitAndAbort: ', and crossing it requires explicitly calling ',
      afterAbort: '.',
    },
    invariantCompleting: {
      title: 'Five completing rules: ',
      beforeCode:
        'the outcome is locked, stage and abort handlers never run again, the task still counts as live, terminal transition and document retirement wait until all owned work finishes, and spawning children while ',
      afterCode: ' is strictly forbidden.',
    },
    formatSiblingInvariantTitle: (policy) => `${policy} semantics: `,
    invariantSiblingFailFast:
      'The first non-completed sibling causes the next coordinator commit to write abortRequested to all remaining live siblings, while never marking the waiter itself; once all children reach terminal, the waiter resumes decide and chooses its own outcome.',
    invariantSiblingAllSettled:
      'allSettled never cancels sibling tasks; it waits until every task in the wait list finishes and reads all outcomes at once.',
    invariantIdle: {
      title: 'Structured concurrency invariant: ',
      beforeCode: 'Foreground work started by a task belongs to it—the owner cannot enter ',
      afterCode:
        ' until all owned work finishes, and aborting the owner cascades across ownership edges to abort the entire foreground subtree.',
    },
    nodeStates: {
      siblingFail: (isFF) => ({
        'conv-root': {
          status: 'Busy · awaiting foreground',
          detail: 'Root conversation waits for foreground task #9 to settle.',
        },
        'gen-9': {
          status: isFF ? 'waiting → decide → failed' : 'waiting (allSettled) → decide',
          detail: isFF
            ? 'failFast never marks the waiter itself! Once every child reaches terminal, it resumes the decide stage and commits failed on its own.'
            : 'Under allSettled, sibling tasks are not aborted; #9 waits for Tool A and the foreground Subagent to finish naturally, then inspects all outcomes together.',
        },
        'tool-a': {
          status: isFF ? 'marked → terminal(aborted)' : 'running → terminal(completed)',
          detail: isFF
            ? 'Because Tool B failed, the scheduler writes abortRequested on the next coordinator commit; Tool A runs refund compensation and ends as aborted.'
            : 'allSettled does not cancel live siblings, so Tool A completes normally.',
        },
        'tool-b': {
          status: 'terminal (failed)',
          detail: 'Fails first at seq 6 (e.g., expired-2 charge rejected), triggering parent #9’s join policy evaluation.',
        },
        'sub-fg': {
          status: isFF ? 'marked → child conv aborted → aborted' : 'running → terminal(completed)',
          detail: isFF
            ? 'failFast marks #14 and cascades abort across ownership edges to child conv #20 and child gen #21, cleaning up bottom-up.'
            : 'Under allSettled, the foreground subagent continues and finishes its reply.',
        },
        'bg-anchor': {
          status: 'completed · firewall isolated',
          detail: 'The background: true anchor sits outside #9’s ownership subtree and is completely unaffected by sibling failure.',
        },
        'bg-worker': {
          status: 'running (unaffected)',
          detail: 'Background subagent keeps running independently.',
        },
        'bg-reporter': {
          status: 'running (unaffected)',
          detail: 'Reporter continues waiting on the background child conversation to deliver its result back to the parent.',
        },
      }),
      parentCompleting: (spawnAttempted) => ({
        'conv-root': {
          status: 'Busy · waitForIdle waiting',
          detail: 'A completing task still counts as live, so the conversation does not become idle prematurely.',
        },
        'gen-9': {
          status: spawnAttempted ? 'completing · new child rejected!' : 'completing (outcome locked)',
          detail: spawnAttempted
            ? 'Blocked during transaction prepare: Error: Task owner 9 is completing! If uncaught, the task ends as faulted and the commit rolls back.'
            : 'Parent #9 committed completed, but owned Tool A and the foreground Subagent are still running, so it stays in completing; stages and abort handlers no longer run, and the scheduler commits final terminal once owned work drains to zero.',
        },
        'tool-a': {
          status: 'running (blocking parent terminal)',
          detail: 'Foreground child owned by #9; until it finishes, #9 cannot leave completing and its task document cannot retire.',
        },
        'tool-b': {
          status: 'terminal (completed)',
          detail: 'Already completed earlier.',
        },
        'sub-fg': {
          status: 'running (blocking parent terminal)',
          detail: 'Foreground subagent is still active, extending parent #9’s hold in completing.',
        },
        'bg-anchor': {
          status: 'completed · non-blocking',
          detail: 'A background: true task never holds its parent task or conversation in completing.',
        },
        'bg-worker': {
          status: 'running (independent background)',
          detail: 'Not constrained by parent completing state.',
        },
        'bg-reporter': {
          status: 'running (independent background)',
          detail: 'Delivers the reply in the background.',
        },
      }),
      escAbort: {
        'conv-root': {
          status: 'Esc aborts foreground · queued inputs → aborted',
          detail:
            'Conversation.abort() marks all foreground work, settles queued inputs as unanswered(aborted), preserves queued writes, and stops at the background boundary by default.',
        },
        'gen-9': {
          status: 'Phase ① marked → Phase ② cleans up last (aborted)',
          detail:
            'Receives abortRequested at seq 17 first; #9’s own abort handler can only run last at seq 23–24 after every owned foreground child has reached terminal!',
        },
        'tool-a': {
          status: 'Phase ① marked → Phase ② leaf cleans up first',
          detail: 'Cascade-marked at seq 18; as a leaf node it runs abort compensation first and commits terminal(aborted).',
        },
        'tool-b': {
          status: 'Phase ① marked → Phase ② leaf cleans up first',
          detail: 'Cascade-marked at seq 18; runs compensation first and commits terminal(aborted).',
        },
        'sub-fg': {
          status: 'Phase ① pierces child conv → Phase ② bottom-up cleanup',
          detail: 'Abort crosses into foreground child conv #20: child generation #21 terminates first, then #14 finishes.',
        },
        'bg-anchor': {
          status: '🛡️ Firewall blocks Esc!',
          detail:
            'The background: true firewall stops an ordinary Esc cascade! Crossing it requires explicitly calling abort(ctx, { background: true }) or aborting the child conversation directly.',
        },
        'bg-worker': {
          status: 'running (protected by firewall)',
          detail: 'Untouched by Esc; continues completing the background task.',
        },
        'bg-reporter': {
          status: 'running (protected by firewall)',
          detail: 'Still delivers the completed reply back to the parent conversation as a follow-up.',
        },
      },
      orphanAbort: {
        'conv-root': {
          status: 'Some tasks blocked / orphaned',
          detail: 'When a task definition is not loaded after restart, it only enters blocked; it is never orphaned automatically.',
        },
        'gen-9': {
          status: 'waiting on [12, 13, 14]',
          detail: 'Waiting on its child set; receiving #12’s orphaned outcome alerts it that no cleanup ran.',
        },
        'tool-a': {
          status: 'blocked(missing_task) → terminal(orphaned)',
          detail:
            'With its code unloaded, neither execution nor its abort handler can run; only an explicit abort commits { status: "orphaned", reason: "missing_task" } and retires the task document—external side effects may remain uncleaned!',
        },
        'tool-b': {
          status: 'terminal (completed)',
          detail: 'Code is present; completed normally.',
        },
        'sub-fg': {
          status: 'terminal (completed)',
          detail: 'Code is present; completed normally.',
        },
        'bg-anchor': {
          status: 'completed · firewall',
          detail: 'Independent background anchor.',
        },
        'bg-worker': {
          status: 'running',
          detail: 'Running normally in the background.',
        },
        'bg-reporter': {
          status: 'running',
          detail: 'Running normally in the background.',
        },
      },
      idle: (policy) => ({
        'conv-root': {
          status: 'running (active conv)',
          detail: 'Top-level unowned conversation holding the current foreground generation and background anchor.',
        },
        'gen-9': {
          status: `waiting (${policy}) on [12, 13, 14]`,
          detail: 'The generation task owns every tool task in this turn and cannot terminate until all children finish.',
        },
        'tool-a': {
          status: 'running',
          detail: 'Foreground tool task owned by #9.',
        },
        'tool-b': {
          status: 'running',
          detail: 'Foreground tool task owned by #9.',
        },
        'sub-fg': {
          status: 'running (foreground conv #20)',
          detail: 'Foreground subagent conversation owned by tool task #14: aborting #14 directly aborts the child conversation.',
        },
        'bg-anchor': {
          status: 'background: true firewall',
          detail: 'Conversation-owned background anchor: both Esc and waitForIdle() stop here.',
        },
        'bg-worker': {
          status: 'running (background conv #32)',
          detail: 'Attached under the background anchor; its lifetime spans across parent conversation turns.',
        },
        'bg-reporter': {
          status: 'running (background Reporter)',
          detail: 'Forwards messages to the background child conversation and relays replies back to the parent.',
        },
      }),
    },
    waterfallRows: {
      siblingFail: (isFF) => ({
        'wf-gen': { label: 'Generation #9', badge: isFF ? 'seq 11 decide → failed' : 'allSettled waiting' },
        'wf-b': { label: 'Tool B #13 (failed)', badge: 'seq 6 failed' },
        'wf-a': { label: 'Tool A #12', badge: isFF ? 'seq 7 marked → aborted' : 'runs to completion' },
        'wf-fg': { label: 'Foreground Subagent #14', badge: isFF ? 'seq 7 marked → aborted' : 'runs to completion' },
        'wf-bg': { label: 'Background subtree #30/#33', badge: 'firewall isolated' },
      }),
      parentCompleting: {
        'wf-gen': { label: 'Generation #9', badge: 'seq 15 completing → seq 17 terminal' },
        'wf-a': { label: 'Tool A #12', badge: 'seq 16 terminal(completed)' },
        'wf-fg': { label: 'Foreground Subagent #14', badge: 'seq 16 releases parent' },
        'wf-bg': { label: 'Background subtree #30/#33', badge: 'does not block completing' },
      },
      escAbort: {
        'wf-p1': { label: 'Phase ① Top-down marking', badge: 'seq 17→18 abortRequested' },
        'wf-fg': { label: 'Leaf: child gen #21→#14', badge: 'seq 19–20 cleanup first (aborted)' },
        'wf-ab': { label: 'Leaf: Tool A/B', badge: 'seq 21–22 compensate (aborted)' },
        'wf-gen': { label: 'Phase ② Parent #9 cleanup', badge: 'seq 23–24 runs last (aborted)' },
        'wf-bg': { label: 'Background anchor #30 firewall', badge: 'unmarked · keeps running' },
      },
      orphanAbort: {
        'wf-blk': { label: 'Tool A #12 (missing code)', badge: 'blocked: missing_task' },
        'wf-orp': { label: 'abortTask(12) orphaned finish', badge: 'orphaned · 0 cleanup ran' },
        'wf-gen': { label: 'Generation #9 observes', badge: 'reads orphaned + retired doc' },
      },
      idle: (policy) => ({
        'wf-gen': { label: 'Generation #9', badge: `waiting (${policy})` },
        'wf-a': { label: 'Tool A #12', badge: 'running' },
        'wf-b': { label: 'Tool B #13', badge: 'running' },
        'wf-fg': { label: 'Foreground Subagent #14', badge: 'owned conv #20' },
        'wf-bg': { label: 'Background anchor #30 + Reporter', badge: 'background: true' },
      }),
    },
  },

  'zh-CN': {
    policyLabel: '等待聚合策略（JoinPolicy）',
    policyAria: '等待聚合策略 failFast 或 allSettled',
    policyFailFast: 'failFast（一败全撤）',
    policyAllSettled: 'allSettled（静待全结）',
    formatCurrentDrill: (scenario, policy) => {
      if (scenario === 'idle') return '当前演练：运行中（待触发）'
      if (scenario === 'sibling-fail') return `当前演练：兄弟失败 (${policy})`
      if (scenario === 'parent-completing') return '当前演练：父任务 completing 暂留'
      if (scenario === 'esc-abort') return '当前演练：Esc 两阶段取消'
      return '当前演练：blocked → orphaned'
    },
    scenariosToolbarAria: '并发与中止场景触发器',
    btnSiblingFail: '兄弟任务失败',
    btnParentCompleting: '父任务先结束 (completing)',
    btnEscAbort: 'Esc 取消对话 (两阶段)',
    btnOrphanAbort: '取消已卸载代码的 blocked 任务 (orphaned)',
    btnResetTree: '重置所有权树',
    treeHeading: '所有权树（选择节点查看边与状态）',
    treeAria: '任务与对话所有权树',
    treeDataLabels: {
      'conv-root': '根对话 conv 1 (无所有者)',
      'gen-9': 'Generation #9 (pi.generation · owner: conv 1)',
      'tool-a': 'Tool A #12 (pi.tool · owner: #9)',
      'tool-b': 'Tool B #13 (pi.tool · owner: #9)',
      'sub-fg': '前台 Subagent #14 → 子对话 #20 → 子生成 #21',
      'bg-anchor': 'background: true 锚点 #30 (app.subagent-anchor)',
      'bg-worker': '后台任务 #33 (子对话 #32 · owner: #30)',
      'bg-reporter': 'Reporter #34 (app.subagent-reporter)',
    },
    treeRowTitles: {
      'conv-root': '根对话 conv 1',
      'gen-9': 'Generation #9',
      'tool-a': 'Tool A #12',
      'tool-b': 'Tool B #13',
      'sub-fg': '前台 Subagent #14 → conv #20',
      'bg-anchor': '🚧 background: true 锚点 #30',
      'bg-worker': '后台任务 #33 (conv #32)',
      'bg-reporter': 'Reporter #34',
    },
    detailsHeading: '两阶段传播与节点详情',
    phase1Chip: '① 自顶向下标记 abortRequested',
    phase1BeforeCode: '调度器在独立提交中向下级联写入持久中止标记，遇到 ',
    phase1AfterCode: ' 锚点立即止步。',
    phase2Chip: '② 自底向上执行清理处理器',
    phase2BeforeCode: '叶节点（工具/子对话）先补偿并进入 ',
    phase2AfterCode: '，所有者最后运行自身中止处理器，保证看到的下级结果全是终态。',
    formatSelectedNode: (nodeId) => `选中节点：${nodeId}`,
    btnUndoSpawnAttempt: '撤销非法派生尝试',
    btnTryCompletingSpawn: '⚠️ 在 completing 中尝试再派生子任务',
    completingErrorLead: '事务被 prepare 拒绝：',
    completingErrorBeforeCompleting: '所有者处于 ',
    completingErrorBetweenCodes: '、',
    completingErrorAfterTerminal:
      ' 或已有中止标记时严禁派生子任务（包括结束自身的同一次提交）；必须先提交创建子任务，再在后续提交中结束父任务！',
    waterfallHeading: '并发与中止时序瀑布',
    waterfallAria: '并发等待与两阶段中止时序瀑布',
    colTaskStage: '任务 / 阶段',
    colTransition: '状态跃迁',
    colTimelineAria: '时间轴',
    formatBarLabel: (label, start, end) => `${label}，时序窗口 ${start}–${end}`,
    invariantOrphan: {
      title: 'orphaned 不变量：',
      beforeBlocked: '单纯缺少代码只会让任务保持 ',
      betweenBlockedAndJson: '，绝不会自动孤立；只有中止被阻塞任务才会以 ',
      betweenJsonAndStrong: ' 结束并退役文档，且',
      strongNoCleanup: '未运行任何清理代码',
      afterStrong: '。',
    },
    invariantEsc: {
      title: '两阶段取消与后台防火墙：',
      beforeBgCode: '中止标记自顶向下写入、清理处理器自底向上执行；',
      betweenBgAndWait: ' 锚点拦住普通 Esc 与 ',
      betweenWaitAndAbort: '，越墙须显式调用 ',
      afterAbort: '。',
    },
    invariantCompleting: {
      title: 'completing 五条规则：',
      beforeCode: '结果已锁定、阶段/中止处理器永不再跑、仍被视作存活、终态与任务文档退役延后至子工作清空，且绝不可在 ',
      afterCode: ' 中继续派生子任务。',
    },
    formatSiblingInvariantTitle: (policy) => `${policy} 语义：`,
    invariantSiblingFailFast:
      '首个非 completed 兄弟会在下次协调提交为其余存活兄弟写入 abortRequested，但等待方自身绝不被标记，待子任务全结后自行在 decide 阶段决定结果。',
    invariantSiblingAllSettled: 'allSettled 绝不取消兄弟任务，等待列表全部结束后一次读取所有 outcomes。',
    invariantIdle: {
      title: '结构化并发不变量：',
      beforeCode: '任务启动的前台工作归其所有——子工作未结束前所有者不能进入 ',
      afterCode: '，中止所有者也会沿所有权边级联中止所有前台子树。',
    },
    nodeStates: {
      siblingFail: (isFF) => ({
        'conv-root': {
          status: '忙碌 · 等前景结束',
          detail: '根对话等待前台任务 #9 结算。',
        },
        'gen-9': {
          status: isFF ? 'waiting → decide → failed' : 'waiting (allSettled) → decide',
          detail: isFF
            ? 'failFast 绝不标记等待方自身！在所有子任务到达终态后恢复 decide 阶段并自主提交 failed。'
            : 'allSettled 下兄弟任务不被中止；#9 静待 Tool A 与前台 Subagent 自然完成，再统一读取全部 outcomes。',
        },
        'tool-a': {
          status: isFF ? 'marked → terminal(aborted)' : 'running → terminal(completed)',
          detail: isFF
            ? '因 Tool B 失败，调度器在下次协调提交为其写入 abortRequested，运行补偿退款后以 aborted 结束。'
            : 'allSettled 策略不取消存活兄弟，Tool A 正常执行完毕。',
        },
        'tool-b': {
          status: 'terminal (failed)',
          detail: 'seq 6 率先失败（例如 expired-2 扣款被拒），触发父任务 #9 的等待策略判断。',
        },
        'sub-fg': {
          status: isFF ? 'marked → 子对话中止 → aborted' : 'running → terminal(completed)',
          detail: isFF
            ? 'failFast 标记 #14 并沿所有权边级联中止子对话 #20 与子生成 #21，自底向上完成清理。'
            : 'allSettled 下前台子智能体继续完成回答。',
        },
        'bg-anchor': {
          status: 'completed · 防火墙隔离',
          detail: 'background: true 锚点不在 #9 的所有权子树内，完全不受兄弟失败影响。',
        },
        'bg-worker': {
          status: 'running（不受影响）',
          detail: '后台子智能体继续独立运行。',
        },
        'bg-reporter': {
          status: 'running（不受影响）',
          detail: 'Reporter 持续等待后台子对话并将结果投递回父对话。',
        },
      }),
      parentCompleting: (spawnAttempted) => ({
        'conv-root': {
          status: '忙碌 · waitForIdle 等待中',
          detail: 'completing 任务仍被视作存活，对话不会提前变空闲。',
        },
        'gen-9': {
          status: spawnAttempted ? 'completing · 拒绝新子任务!' : 'completing (outcome 已固定)',
          detail: spawnAttempted
            ? '非法操作被事务 prepare 拦截：Error: Task owner 9 is completing！若未捕获，任务将以 faulted 结束且提交回滚。'
            : '父任务 #9 提交了 completed，但所属 Tool A / 前台 Subagent 仍在运行，因此暂留 completing；阶段与中止处理器不再运行，待子工作清零后由调度器提交最终 terminal。',
        },
        'tool-a': {
          status: 'running（阻塞父任务终态）',
          detail: '归 #9 所有的前台子任务；完成前 #9 无法离开 completing，任务文档也不会退役。',
        },
        'tool-b': {
          status: 'terminal (completed)',
          detail: '已提前完成。',
        },
        'sub-fg': {
          status: 'running（阻塞父任务终态）',
          detail: '前台子智能体仍在进行，延长父任务 #9 的 completing 暂留。',
        },
        'bg-anchor': {
          status: 'completed · 不阻塞空闲',
          detail: 'background: true 任务绝不会把父任务或对话拖入 completing。',
        },
        'bg-worker': {
          status: 'running（后台独立）',
          detail: '不受父任务 completing 约束。',
        },
        'bg-reporter': {
          status: 'running（后台独立）',
          detail: '后台投递回答。',
        },
      }),
      escAbort: {
        'conv-root': {
          status: 'Esc 中止前台 · 排队输入→aborted',
          detail: 'Conversation.abort() 标记所有前台工作，将排队输入结算为 unanswered(aborted)，保留排队写入；默认止步于后台边界。',
        },
        'gen-9': {
          status: '阶段① marked → 阶段② 最后清理 aborted',
          detail: '先在 seq 17 写入 abortRequested；必须等所有所属前台子任务都进入终态后，#9 自己的中止处理器才能在 seq 23–24 最后运行！',
        },
        'tool-a': {
          status: '阶段① marked → 阶段② 叶节点先清理',
          detail: 'seq 18 被级联标记；作为叶节点率先运行中止补偿并提交 terminal(aborted)。',
        },
        'tool-b': {
          status: '阶段① marked → 阶段② 叶节点先清理',
          detail: 'seq 18 被级联标记；率先执行补偿并提交 terminal(aborted)。',
        },
        'sub-fg': {
          status: '阶段① 穿透子对话 → 阶段② 自底向上清理',
          detail: '中止穿透前台子对话 #20：先终止子生成 #21，再结束 #14 自身。',
        },
        'bg-anchor': {
          status: '🛡️ 防火墙拦截 Esc！',
          detail: 'background: true 防火墙截断普通 Esc 级联！如需越过此墙，必须显式调用 abort(ctx, { background: true }) 或直接中止子对话。',
        },
        'bg-worker': {
          status: 'running（防火墙保护下继续）',
          detail: '未被 Esc 触及，继续完成后台任务。',
        },
        'bg-reporter': {
          status: 'running（防火墙保护下继续）',
          detail: '完成后仍会把回答作为 follow-up 投递给父对话。',
        },
      },
      orphanAbort: {
        'conv-root': {
          status: '部分任务被阻塞 / 孤立',
          detail: '重启后未加载某任务定义时，它仅进入 blocked；绝不会自动孤立。',
        },
        'gen-9': {
          status: 'waiting on [12, 13, 14]',
          detail: '等待子任务集合；收到 #12 的 orphaned 结果后可感知其未做清理。',
        },
        'tool-a': {
          status: 'blocked(missing_task) → terminal(orphaned)',
          detail:
            '代码已卸载导致无法接手执行或运行中止处理器；只有显式中止它才会提交 { status: "orphaned", reason: "missing_task" } 并退役任务文档——外部副作用可能仍未清理！',
        },
        'tool-b': {
          status: 'terminal (completed)',
          detail: '代码存在，已正常完成。',
        },
        'sub-fg': {
          status: 'terminal (completed)',
          detail: '代码存在，已正常完成。',
        },
        'bg-anchor': {
          status: 'completed · 防火墙',
          detail: '独立后台锚点。',
        },
        'bg-worker': {
          status: 'running',
          detail: '后台正常运行。',
        },
        'bg-reporter': {
          status: 'running',
          detail: '后台正常运行。',
        },
      },
      idle: (policy) => ({
        'conv-root': {
          status: 'running（活跃对话）',
          detail: '顶层无所有者对话，持有当前前台生成与后台锚点。',
        },
        'gen-9': {
          status: `waiting (${policy}) on [12, 13, 14]`,
          detail: '生成任务拥有本轮全部工具任务；所有子任务结束前不可直接终结。',
        },
        'tool-a': {
          status: 'running',
          detail: '由 #9 拥有的前台工具任务。',
        },
        'tool-b': {
          status: 'running',
          detail: '由 #9 拥有的前台工具任务。',
        },
        'sub-fg': {
          status: 'running (前台子对话 #20)',
          detail: '前台子智能体对话由工具任务 #14 拥有：中止 #14 会直接中止子对话。',
        },
        'bg-anchor': {
          status: 'background: true 防火墙',
          detail: '由对话拥有的后台锚点：Esc 与 waitForIdle() 均止步于此。',
        },
        'bg-worker': {
          status: 'running (后台子对话 #32)',
          detail: '挂在后台锚点下，生命周期跨越父对话各个轮次。',
        },
        'bg-reporter': {
          status: 'running (后台 Reporter)',
          detail: '将消息投递给后台子对话并把回答发回父对话。',
        },
      }),
    },
    waterfallRows: {
      siblingFail: (isFF) => ({
        'wf-gen': { label: 'Generation #9', badge: isFF ? 'seq 11 decide → failed' : 'allSettled 等待' },
        'wf-b': { label: 'Tool B #13 (失败)', badge: 'seq 6 failed' },
        'wf-a': { label: 'Tool A #12', badge: isFF ? 'seq 7 marked → aborted' : '继续完成' },
        'wf-fg': { label: '前台 Subagent #14', badge: isFF ? 'seq 7 marked → aborted' : '继续完成' },
        'wf-bg': { label: '后台子树 #30/#33', badge: '防火墙隔离' },
      }),
      parentCompleting: {
        'wf-gen': { label: 'Generation #9', badge: 'seq 15 completing → seq 17 terminal' },
        'wf-a': { label: 'Tool A #12', badge: 'seq 16 terminal(completed)' },
        'wf-fg': { label: '前台 Subagent #14', badge: 'seq 16 释放父任务' },
        'wf-bg': { label: '后台子树 #30/#33', badge: '不阻塞 completing' },
      },
      escAbort: {
        'wf-p1': { label: '阶段① 自顶向下标记', badge: 'seq 17→18 abortRequested' },
        'wf-fg': { label: '叶节点：子生成 #21→#14', badge: 'seq 19–20 先清理 aborted' },
        'wf-ab': { label: '叶节点：Tool A/B', badge: 'seq 21–22 补偿 aborted' },
        'wf-gen': { label: '阶段② 父任务 #9 清理', badge: 'seq 23–24 最后运行 aborted' },
        'wf-bg': { label: '后台锚点 #30 防火墙', badge: '未标记 · 继续运行' },
      },
      orphanAbort: {
        'wf-blk': { label: 'Tool A #12 (缺代码)', badge: 'blocked: missing_task' },
        'wf-orp': { label: 'abortTask(12) 孤立终结', badge: 'orphaned · 0 清理代码' },
        'wf-gen': { label: 'Generation #9 感知', badge: '读取 orphaned + 退役文档' },
      },
      idle: (policy) => ({
        'wf-gen': { label: 'Generation #9', badge: `waiting (${policy})` },
        'wf-a': { label: 'Tool A #12', badge: 'running' },
        'wf-b': { label: 'Tool B #13', badge: 'running' },
        'wf-fg': { label: '前台 Subagent #14', badge: 'owned conv #20' },
        'wf-bg': { label: '后台锚点 #30 + Reporter', badge: 'background: true' },
      }),
    },
  },

  ja: {
    policyLabel: '待機集約ポリシー（JoinPolicy）',
    policyAria: '待機集約ポリシー：failFast または allSettled',
    policyFailFast: 'failFast（1 件失敗で全中断）',
    policyAllSettled: 'allSettled（全完了まで待機）',
    formatCurrentDrill: (scenario, policy) => {
      if (scenario === 'idle') return '現在の演習：実行中（トリガー待機）'
      if (scenario === 'sibling-fail') return `現在の演習：兄弟タスク失敗 (${policy})`
      if (scenario === 'parent-completing') return '現在の演習：親タスク completing 保留'
      if (scenario === 'esc-abort') return '現在の演習：Esc 2 段階キャンセル'
      return '現在の演習：blocked → orphaned'
    },
    scenariosToolbarAria: '並行実行と中断のシナリオトリガー',
    btnSiblingFail: '兄弟タスクが失敗',
    btnParentCompleting: '親タスクが先に終了 (completing)',
    btnEscAbort: 'Esc で会話をキャンセル (2 段階)',
    btnOrphanAbort: 'コード未ロードの blocked タスクを中断 (orphaned)',
    btnResetTree: '所有権ツリーをリセット',
    treeHeading: '所有権ツリー（ノードを選択してエッジと状態を確認）',
    treeAria: 'タスクと会話の所有権ツリー',
    treeDataLabels: {
      'conv-root': 'ルート会話 conv 1（所有者なし）',
      'gen-9': 'Generation #9 (pi.generation · owner: conv 1)',
      'tool-a': 'Tool A #12 (pi.tool · owner: #9)',
      'tool-b': 'Tool B #13 (pi.tool · owner: #9)',
      'sub-fg': 'フォアグラウンド Subagent #14 → 子会話 #20 → 子生成 #21',
      'bg-anchor': 'background: true アンカー #30 (app.subagent-anchor)',
      'bg-worker': 'バックグラウンドタスク #33（子会話 #32 · owner: #30）',
      'bg-reporter': 'Reporter #34 (app.subagent-reporter)',
    },
    treeRowTitles: {
      'conv-root': 'ルート会話 conv 1',
      'gen-9': 'Generation #9',
      'tool-a': 'Tool A #12',
      'tool-b': 'Tool B #13',
      'sub-fg': 'フォアグラウンド Subagent #14 → conv #20',
      'bg-anchor': '🚧 background: true アンカー #30',
      'bg-worker': 'バックグラウンドタスク #33 (conv #32)',
      'bg-reporter': 'Reporter #34',
    },
    detailsHeading: '2 段階伝播とノード詳細',
    phase1Chip: '① トップダウンで abortRequested をマーク',
    phase1BeforeCode: 'スケジューラは独立したコミットで永続的な中断マークを下位へ連鎖書き込みし、',
    phase1AfterCode: ' アンカーに到達した時点で即座に停止します。',
    phase2Chip: '② ボトムアップでクリーンアップハンドラを実行',
    phase2BeforeCode: 'リーフノード（ツール／子会話）が先に補償処理を行って ',
    phase2AfterCode:
      ' に到達し、所有者は最後に自身の中断ハンドラを実行します。これにより観測する子タスクの結果はすべて終端状態であることが保証されます。',
    formatSelectedNode: (nodeId) => `選択中のノード：${nodeId}`,
    btnUndoSpawnAttempt: '不正な子タスク生成の試行を取り消す',
    btnTryCompletingSpawn: '⚠️ completing 中に子タスクを再生成してみる',
    completingErrorLead: 'トランザクションの prepare で拒否：',
    completingErrorBeforeCompleting: '所有者が ',
    completingErrorBetweenCodes: '、',
    completingErrorAfterTerminal:
      '、または既に中断マーク済みの場合は子タスク生成が厳禁です（自身を終了する同一コミット内も含む）。先に子タスク作成をコミットし、後続のコミットで親タスクを終了してください。',
    waterfallHeading: '並行待機と中断のタイムラインウォーターフォール',
    waterfallAria: '並行待機と 2 段階中断のタイムラインウォーターフォール',
    colTaskStage: 'タスク / フェーズ',
    colTransition: '状態遷移',
    colTimelineAria: 'タイムライン',
    formatBarLabel: (label, start, end) => `${label}、時間ウィンドウ ${start}–${end}`,
    invariantOrphan: {
      title: 'orphaned 不変条件：',
      beforeBlocked: 'コードが欠けているだけではタスクは ',
      betweenBlockedAndJson: ' に留まるだけで自動的には孤立しません。ブロック中のタスクを明示的に中断した場合のみ ',
      betweenJsonAndStrong: ' で終了してドキュメントが退役し、',
      strongNoCleanup: 'クリーンアップコードは一切実行されません',
      afterStrong: '。',
    },
    invariantEsc: {
      title: '2 段階キャンセルとバックグラウンド・ファイアウォール：',
      beforeBgCode: '中断マークはトップダウンで書き込まれ、クリーンアップハンドラはボトムアップで実行されます。',
      betweenBgAndWait: ' アンカーは通常の Esc と ',
      betweenWaitAndAbort: ' を遮断し、壁を越えるには明示的に ',
      afterAbort: ' を呼び出す必要があります。',
    },
    invariantCompleting: {
      title: 'completing の 5 つのルール：',
      beforeCode:
        '結果は固定され、フェーズ／中断ハンドラは二度と実行されず、依然として生存扱いとなり、終端遷移とタスクドキュメントの退役は配下の作業が完了するまで延期され、',
      afterCode: ' 中の新たな子タスク生成は厳禁です。',
    },
    formatSiblingInvariantTitle: (policy) => `${policy} セマンティクス：`,
    invariantSiblingFailFast:
      '最初に completed 以外になった兄弟タスクを受け、次の調整コミットで残りの生存兄弟へ abortRequested を書き込みますが、待機側自身は決してマークされません。全子タスクが終端状態に達した後に decide フェーズで自ら結果を決定します。',
    invariantSiblingAllSettled:
      'allSettled は兄弟タスクを決してキャンセルせず、待機リスト内の全タスクが終了してからすべての outcomes を一括で読み取ります。',
    invariantIdle: {
      title: '構造化並行性の不変条件：',
      beforeCode: 'タスクが起動したフォアグラウンド作業はそのタスクに所有されます。子作業が終わるまで所有者は ',
      afterCode: ' に入れず、所有者を中断すると所有権エッジに沿ってフォアグラウンドの部分木全体へ中断が連鎖します。',
    },
    nodeStates: {
      siblingFail: (isFF) => ({
        'conv-root': {
          status: 'ビジー · フォアグラウンド待機中',
          detail: 'ルート会話はフォアグラウンドタスク #9 の収束を待機しています。',
        },
        'gen-9': {
          status: isFF ? 'waiting → decide → failed' : 'waiting (allSettled) → decide',
          detail: isFF
            ? 'failFast は待機側自身を決してマークしません。すべての子タスクが終端状態になった後に decide フェーズを再開し、自ら failed をコミットします。'
            : 'allSettled では兄弟タスクは中断されません。#9 は Tool A とフォアグラウンド Subagent の自然な完了を待ち、すべての outcomes をまとめて読み取ります。',
        },
        'tool-a': {
          status: isFF ? 'marked → terminal(aborted)' : 'running → terminal(completed)',
          detail: isFF
            ? 'Tool B の失敗を受け、スケジューラが次の調整コミットで abortRequested を書き込みます。補償返金を実行したうえで aborted として終了します。'
            : 'allSettled ポリシーは生存中の兄弟をキャンセルしないため、Tool A は正常に完了します。',
        },
        'tool-b': {
          status: 'terminal (failed)',
          detail: 'seq 6 で最初に失敗し（例：expired-2 の課金拒否）、親タスク #9 の待機ポリシー判定を引き起こします。',
        },
        'sub-fg': {
          status: isFF ? 'marked → 子会話中断 → aborted' : 'running → terminal(completed)',
          detail: isFF
            ? 'failFast が #14 をマークし、所有権エッジに沿って子会話 #20 と子生成 #21 へ中断を連鎖させ、ボトムアップでクリーンアップします。'
            : 'allSettled ではフォアグラウンドのサブエージェントが引き続き応答を完了します。',
        },
        'bg-anchor': {
          status: 'completed · ファイアウォール隔離',
          detail: 'background: true アンカーは #9 の所有権部分木の外にあるため、兄弟失敗の影響を一切受けません。',
        },
        'bg-worker': {
          status: 'running（影響なし）',
          detail: 'バックグラウンドのサブエージェントは独立して動作し続けます。',
        },
        'bg-reporter': {
          status: 'running（影響なし）',
          detail: 'Reporter はバックグラウンド子会話の完了を待ち続け、結果を親会話へ届けます。',
        },
      }),
      parentCompleting: (spawnAttempted) => ({
        'conv-root': {
          status: 'ビジー · waitForIdle 待機中',
          detail: 'completing 状態のタスクは依然として生存扱いとなるため、会話は早期にアイドル状態になりません。',
        },
        'gen-9': {
          status: spawnAttempted ? 'completing · 新規子タスク拒否！' : 'completing (outcome 確定済み)',
          detail: spawnAttempted
            ? '不正操作がトランザクションの prepare で遮断されました：Error: Task owner 9 is completing。未捕捉の場合、タスクは faulted で終了しコミットはロールバックされます。'
            : '親タスク #9 は completed をコミットしましたが、所有する Tool A とフォアグラウンド Subagent が実行中のため completing に留まります。フェーズと中断ハンドラは再実行されず、配下の作業がゼロになった時点でスケジューラが最終 terminal をコミットします。',
        },
        'tool-a': {
          status: 'running（親の終端遷移をブロック）',
          detail: '#9 が所有するフォアグラウンド子タスクです。完了するまで #9 は completing を抜けられず、タスクドキュメントも退役しません。',
        },
        'tool-b': {
          status: 'terminal (completed)',
          detail: '先に完了済みです。',
        },
        'sub-fg': {
          status: 'running（親の終端遷移をブロック）',
          detail: 'フォアグラウンドのサブエージェントが実行中のため、親タスク #9 の completing 滞留が延びます。',
        },
        'bg-anchor': {
          status: 'completed · アイドルを阻害しない',
          detail: 'background: true タスクは親タスクや会話を completing に引き留めることは決してありません。',
        },
        'bg-worker': {
          status: 'running（バックグラウンド独立）',
          detail: '親タスクの completing の制約を受けません。',
        },
        'bg-reporter': {
          status: 'running（バックグラウンド独立）',
          detail: 'バックグラウンドで応答を配送します。',
        },
      }),
      escAbort: {
        'conv-root': {
          status: 'Esc でフォアグラウンド中断 · キュー入力→aborted',
          detail:
            'Conversation.abort() はすべてのフォアグラウンド作業をマークし、待機入力を unanswered(aborted) として精算しつつ待機書き込みを保持します。既定ではバックグラウンド境界で停止します。',
        },
        'gen-9': {
          status: 'フェーズ① marked → フェーズ② 最後にクリーンアップ aborted',
          detail:
            'まず seq 17 で abortRequested が書き込まれます。所有する全フォアグラウンド子タスクが終端状態に入った後、seq 23–24 で最後に #9 自身の中断ハンドラが実行されます。',
        },
        'tool-a': {
          status: 'フェーズ① marked → フェーズ② リーフから先にクリーンアップ',
          detail: 'seq 18 で連鎖マークされます。リーフノードとして先に中断補償を実行し、terminal(aborted) をコミットします。',
        },
        'tool-b': {
          status: 'フェーズ① marked → フェーズ② リーフから先にクリーンアップ',
          detail: 'seq 18 で連鎖マークされます。先に補償を実行して terminal(aborted) をコミットします。',
        },
        'sub-fg': {
          status: 'フェーズ① 子会話へ貫通 → フェーズ② ボトムアップでクリーンアップ',
          detail: '中断がフォアグラウンド子会話 #20 へ貫通し、先に子生成 #21 を終了させてから #14 自身を終えます。',
        },
        'bg-anchor': {
          status: '🛡️ ファイアウォールが Esc を遮断！',
          detail:
            'background: true ファイアウォールが通常の Esc 連鎖を遮断します。壁を越えるには abort(ctx, { background: true }) を明示的に呼び出すか、子会話を直接中断する必要があります。',
        },
        'bg-worker': {
          status: 'running（ファイアウォール保護下で継続）',
          detail: 'Esc の影響を受けず、バックグラウンドタスクの実行を継続します。',
        },
        'bg-reporter': {
          status: 'running（ファイアウォール保護下で継続）',
          detail: '完了後も応答を follow-up として親会話へ届けます。',
        },
      },
      orphanAbort: {
        'conv-root': {
          status: '一部タスクがブロック / 孤立',
          detail: '再起動後にタスク定義がロードされていない場合、そのタスクは blocked になるだけで自動的には孤立しません。',
        },
        'gen-9': {
          status: 'waiting on [12, 13, 14]',
          detail: '子タスク群を待機中です。#12 の orphaned 結果を受け取ることでクリーンアップ未実施を検知できます。',
        },
        'tool-a': {
          status: 'blocked(missing_task) → terminal(orphaned)',
          detail:
            'コードがアンロード済みのため実行再開も中断ハンドラ実行もできません。明示的に中断した場合のみ { status: "orphaned", reason: "missing_task" } をコミットしてタスクドキュメントを退役させます（外部の副作用は未整理のまま残る可能性があります）。',
        },
        'tool-b': {
          status: 'terminal (completed)',
          detail: 'コードが存在するため正常に完了しました。',
        },
        'sub-fg': {
          status: 'terminal (completed)',
          detail: 'コードが存在するため正常に完了しました。',
        },
        'bg-anchor': {
          status: 'completed · ファイアウォール',
          detail: '独立したバックグラウンドアンカーです。',
        },
        'bg-worker': {
          status: 'running',
          detail: 'バックグラウンドで正常に実行中です。',
        },
        'bg-reporter': {
          status: 'running',
          detail: 'バックグラウンドで正常に実行中です。',
        },
      },
      idle: (policy) => ({
        'conv-root': {
          status: 'running（アクティブ会話）',
          detail: '所有者を持たない最上位会話で、現在のフォアグラウンド生成とバックグラウンドアンカーを保持します。',
        },
        'gen-9': {
          status: `waiting (${policy}) on [12, 13, 14]`,
          detail: '生成タスクはこのターンの全ツールタスクを所有し、すべての子タスクが終わるまで直接終端へ移れません。',
        },
        'tool-a': {
          status: 'running',
          detail: '#9 が所有するフォアグラウンドツールタスクです。',
        },
        'tool-b': {
          status: 'running',
          detail: '#9 が所有するフォアグラウンドツールタスクです。',
        },
        'sub-fg': {
          status: 'running (フォアグラウンド子会話 #20)',
          detail: 'フォアグラウンドのサブエージェント会話はツールタスク #14 が所有しており、#14 の中断で子会話も直接中断されます。',
        },
        'bg-anchor': {
          status: 'background: true ファイアウォール',
          detail: '会話が所有するバックグラウンドアンカーで、Esc と waitForIdle() はどちらもここで止まります。',
        },
        'bg-worker': {
          status: 'running (バックグラウンド子会話 #32)',
          detail: 'バックグラウンドアンカー配下にあり、親会話の複数ターンをまたいで存続します。',
        },
        'bg-reporter': {
          status: 'running (バックグラウンド Reporter)',
          detail: 'バックグラウンド子会話へメッセージを届け、応答を親会話へ送り返します。',
        },
      }),
    },
    waterfallRows: {
      siblingFail: (isFF) => ({
        'wf-gen': { label: 'Generation #9', badge: isFF ? 'seq 11 decide → failed' : 'allSettled 待機' },
        'wf-b': { label: 'Tool B #13 (失敗)', badge: 'seq 6 failed' },
        'wf-a': { label: 'Tool A #12', badge: isFF ? 'seq 7 marked → aborted' : '実行継続して完了' },
        'wf-fg': { label: 'フォアグラウンド Subagent #14', badge: isFF ? 'seq 7 marked → aborted' : '実行継続して完了' },
        'wf-bg': { label: 'バックグラウンド部分木 #30/#33', badge: 'ファイアウォール隔離' },
      }),
      parentCompleting: {
        'wf-gen': { label: 'Generation #9', badge: 'seq 15 completing → seq 17 terminal' },
        'wf-a': { label: 'Tool A #12', badge: 'seq 16 terminal(completed)' },
        'wf-fg': { label: 'フォアグラウンド Subagent #14', badge: 'seq 16 親タスクを解放' },
        'wf-bg': { label: 'バックグラウンド部分木 #30/#33', badge: 'completing を阻害しない' },
      },
      escAbort: {
        'wf-p1': { label: 'フェーズ① トップダウンマーク', badge: 'seq 17→18 abortRequested' },
        'wf-fg': { label: 'リーフ：子生成 #21→#14', badge: 'seq 19–20 先にクリーンアップ aborted' },
        'wf-ab': { label: 'リーフ：Tool A/B', badge: 'seq 21–22 補償 aborted' },
        'wf-gen': { label: 'フェーズ② 親タスク #9 クリーンアップ', badge: 'seq 23–24 最後に実行 aborted' },
        'wf-bg': { label: 'バックグラウンドアンカー #30 防壁', badge: '未マーク · 実行継続' },
      },
      orphanAbort: {
        'wf-blk': { label: 'Tool A #12 (コード欠損)', badge: 'blocked: missing_task' },
        'wf-orp': { label: 'abortTask(12) 孤立終了', badge: 'orphaned · クリーンアップ 0' },
        'wf-gen': { label: 'Generation #9 が検知', badge: 'orphaned 読取 + 文書退役' },
      },
      idle: (policy) => ({
        'wf-gen': { label: 'Generation #9', badge: `waiting (${policy})` },
        'wf-a': { label: 'Tool A #12', badge: 'running' },
        'wf-b': { label: 'Tool B #13', badge: 'running' },
        'wf-fg': { label: 'フォアグラウンド Subagent #14', badge: 'owned conv #20' },
        'wf-bg': { label: 'バックグラウンドアンカー #30 + Reporter', badge: 'background: true' },
      }),
    },
  },

  ko: {
    policyLabel: '대기 집계 정책 (JoinPolicy)',
    policyAria: '대기 집계 정책: failFast 또는 allSettled',
    policyFailFast: 'failFast (하나 실패 시 전체 중단)',
    policyAllSettled: 'allSettled (모두 완료까지 대기)',
    formatCurrentDrill: (scenario, policy) => {
      if (scenario === 'idle') return '현재 시나리오: 실행 중 (트리거 대기)'
      if (scenario === 'sibling-fail') return `현재 시나리오: 형제 태스크 실패 (${policy})`
      if (scenario === 'parent-completing') return '현재 시나리오: 부모 태스크 completing 보류'
      if (scenario === 'esc-abort') return '현재 시나리오: Esc 2단계 취소'
      return '현재 시나리오: blocked → orphaned'
    },
    scenariosToolbarAria: '동시성 및 중단 시나리오 트리거',
    btnSiblingFail: '형제 태스크 실패',
    btnParentCompleting: '부모 태스크 먼저 종료 (completing)',
    btnEscAbort: 'Esc로 대화 취소 (2단계)',
    btnOrphanAbort: '코드 언로드된 blocked 태스크 중단 (orphaned)',
    btnResetTree: '소유권 트리 초기화',
    treeHeading: '소유권 트리 (노드를 선택해 간선과 상태 확인)',
    treeAria: '태스크 및 대화 소유권 트리',
    treeDataLabels: {
      'conv-root': '루트 대화 conv 1 (소유자 없음)',
      'gen-9': 'Generation #9 (pi.generation · owner: conv 1)',
      'tool-a': 'Tool A #12 (pi.tool · owner: #9)',
      'tool-b': 'Tool B #13 (pi.tool · owner: #9)',
      'sub-fg': '포그라운드 Subagent #14 → 하위 대화 #20 → 하위 생성 #21',
      'bg-anchor': 'background: true 앵커 #30 (app.subagent-anchor)',
      'bg-worker': '백그라운드 태스크 #33 (하위 대화 #32 · owner: #30)',
      'bg-reporter': 'Reporter #34 (app.subagent-reporter)',
    },
    treeRowTitles: {
      'conv-root': '루트 대화 conv 1',
      'gen-9': 'Generation #9',
      'tool-a': 'Tool A #12',
      'tool-b': 'Tool B #13',
      'sub-fg': '포그라운드 Subagent #14 → conv #20',
      'bg-anchor': '🚧 background: true 앵커 #30',
      'bg-worker': '백그라운드 태스크 #33 (conv #32)',
      'bg-reporter': 'Reporter #34',
    },
    detailsHeading: '2단계 전파 및 노드 상세',
    phase1Chip: '① 하향식 abortRequested 마킹',
    phase1BeforeCode: '스케줄러가 별도 커밋에서 영구 중단 마커를 아래로 연쇄 기록하며, ',
    phase1AfterCode: ' 앵커를 만나면 즉시 멈춥니다.',
    phase2Chip: '② 상향식 정리 핸들러 실행',
    phase2BeforeCode: '리프 노드(도구/하위 대화)가 먼저 보상 처리 후 ',
    phase2AfterCode:
      '에 도달하고, 소유자는 마지막에 자신의 중단 핸들러를 실행해 관측하는 모든 하위 결과가 종단 상태임을 보장합니다.',
    formatSelectedNode: (nodeId) => `선택된 노드: ${nodeId}`,
    btnUndoSpawnAttempt: '불법 하위 태스크 생성 시도 되돌리기',
    btnTryCompletingSpawn: '⚠️ completing 상태에서 하위 태스크 추가 생성 시도',
    completingErrorLead: '트랜잭션 prepare 단계에서 거부됨: ',
    completingErrorBeforeCompleting: '소유자가 ',
    completingErrorBetweenCodes: ', ',
    completingErrorAfterTerminal:
      ' 상태이거나 이미 중단 마커가 찍힌 경우에는 하위 태스크 생성이 엄격히 금지됩니다(자신을 종료하는 동일 커밋 포함). 먼저 하위 태스크 생성을 커밋한 뒤 후속 커밋에서 부모 태스크를 종료해야 합니다!',
    waterfallHeading: '동시성 및 중단 시퀀스 워터폴',
    waterfallAria: '동시 대기 및 2단계 중단 시퀀스 워터폴',
    colTaskStage: '태스크 / 단계',
    colTransition: '상태 전이',
    colTimelineAria: '타임라인',
    formatBarLabel: (label, start, end) => `${label}, 시간 구간 ${start}–${end}`,
    invariantOrphan: {
      title: 'orphaned 불변식: ',
      beforeBlocked: '코드가 빠져 있다는 이유만으로는 태스크가 ',
      betweenBlockedAndJson: ' 상태에 머물 뿐 자동으로 고아화되지 않습니다. 차단된 태스크를 명시적으로 중단해야만 ',
      betweenJsonAndStrong: '로 종료되고 문서가 퇴역하며, ',
      strongNoCleanup: '정리 코드는 전혀 실행되지 않습니다',
      afterStrong: '.',
    },
    invariantEsc: {
      title: '2단계 취소와 백그라운드 방화벽: ',
      beforeBgCode: '중단 마커는 하향식으로 기록되고 정리 핸들러는 상향식으로 실행됩니다. ',
      betweenBgAndWait: ' 앵커는 일반 Esc와 ',
      betweenWaitAndAbort: '를 차단하며, 이 경계를 넘으려면 명시적으로 ',
      afterAbort: '를 호출해야 합니다.',
    },
    invariantCompleting: {
      title: 'completing 5대 규칙: ',
      beforeCode:
        '결과는 고정되며 단계/중단 핸들러는 다시 실행되지 않고, 여전히 활성 상태로 간주되며, 종단 전이와 태스크 문서 퇴역은 하위 작업이 모두 비워질 때까지 연기되고, ',
      afterCode: ' 중에 하위 태스크를 추가로 생성하는 것은 절대 금지됩니다.',
    },
    formatSiblingInvariantTitle: (policy) => `${policy} 의미론: `,
    invariantSiblingFailFast:
      '최초의 비-completed 형제가 발생하면 다음 조정 커밋에서 남은 활성 형제들에 abortRequested를 기록하지만 대기 주체 자신은 절대 마킹하지 않으며, 모든 하위 태스크가 종료된 뒤 decide 단계에서 스스로 결과를 결정합니다.',
    invariantSiblingAllSettled:
      'allSettled는 형제 태스크를 절대 취소하지 않으며, 대기 목록이 모두 종료된 뒤 모든 outcomes를 한꺼번에 읽습니다.',
    invariantIdle: {
      title: '구조적 동시성 불변식: ',
      beforeCode: '태스크가 시작한 포그라운드 작업은 해당 태스크가 소유합니다. 하위 작업이 끝나기 전에는 소유자가 ',
      afterCode:
        '에 진입할 수 없으며, 소유자를 중단하면 소유권 간선을 따라 모든 포그라운드 하위 트리에 중단이 연쇄 전파됩니다.',
    },
    nodeStates: {
      siblingFail: (isFF) => ({
        'conv-root': {
          status: '바쁨 · 포그라운드 종료 대기',
          detail: '루트 대화가 포그라운드 태스크 #9의 정산을 기다립니다.',
        },
        'gen-9': {
          status: isFF ? 'waiting → decide → failed' : 'waiting (allSettled) → decide',
          detail: isFF
            ? 'failFast는 대기 주체 자신은 절대 마킹하지 않습니다! 모든 하위 태스크가 종단 상태에 도달한 뒤 decide 단계를 재개해 스스로 failed를 커밋합니다.'
            : 'allSettled에서는 형제 태스크가 중단되지 않으며, #9는 Tool A와 포그라운드 Subagent가 자연스럽게 끝날 때까지 기다린 뒤 모든 outcomes를 한꺼번에 읽습니다.',
        },
        'tool-a': {
          status: isFF ? 'marked → terminal(aborted)' : 'running → terminal(completed)',
          detail: isFF
            ? 'Tool B 실패로 스케줄러가 다음 조정 커밋에서 abortRequested를 기록하며, 환불 보상을 실행한 뒤 aborted로 종료됩니다.'
            : 'allSettled 정책은 살아 있는 형제를 취소하지 않으므로 Tool A가 정상 완료됩니다.',
        },
        'tool-b': {
          status: 'terminal (failed)',
          detail: 'seq 6에서 먼저 실패해(예: expired-2 결제 거부) 부모 태스크 #9의 대기 정책 평가를 촉발합니다.',
        },
        'sub-fg': {
          status: isFF ? 'marked → 하위 대화 중단 → aborted' : 'running → terminal(completed)',
          detail: isFF
            ? 'failFast가 #14를 마킹하고 소유권 간선을 따라 하위 대화 #20과 하위 생성 #21을 연쇄 중단한 뒤 상향식으로 정리합니다.'
            : 'allSettled에서는 포그라운드 서브에이전트가 계속 응답을 완료합니다.',
        },
        'bg-anchor': {
          status: 'completed · 방화벽 격리',
          detail: 'background: true 앵커는 #9의 소유권 하위 트리 밖에 있으므로 형제 실패의 영향을 전혀 받지 않습니다.',
        },
        'bg-worker': {
          status: 'running (영향 없음)',
          detail: '백그라운드 서브에이전트가 독립적으로 계속 실행됩니다.',
        },
        'bg-reporter': {
          status: 'running (영향 없음)',
          detail: 'Reporter가 백그라운드 하위 대화를 계속 기다리며 결과를 부모 대화로 전달합니다.',
        },
      }),
      parentCompleting: (spawnAttempted) => ({
        'conv-root': {
          status: '바쁨 · waitForIdle 대기 중',
          detail: 'completing 태스크도 여전히 활성 상태로 간주되므로 대화가 일찍 유휴 상태로 바뀌지 않습니다.',
        },
        'gen-9': {
          status: spawnAttempted ? 'completing · 새 하위 태스크 거부!' : 'completing (outcome 고정됨)',
          detail: spawnAttempted
            ? '불법 동작이 트랜잭션 prepare에서 차단됨: Error: Task owner 9 is completing! 예외를 잡지 않으면 태스크는 faulted로 끝나고 커밋이 롤백됩니다.'
            : '부모 태스크 #9가 completed를 커밋했지만 소유 중인 Tool A와 포그라운드 Subagent가 아직 실행 중이므로 completing에 머뭅니다. 단계와 중단 핸들러는 더 이상 실행되지 않으며, 하위 작업이 0이 되면 스케줄러가 최종 terminal을 커밋합니다.',
        },
        'tool-a': {
          status: 'running (부모 종단 전이 차단)',
          detail: '#9가 소유한 포그라운드 하위 태스크입니다. 완료되기 전까지 #9는 completing을 벗어날 수 없고 태스크 문서도 퇴역하지 않습니다.',
        },
        'tool-b': {
          status: 'terminal (completed)',
          detail: '이미 먼저 완료되었습니다.',
        },
        'sub-fg': {
          status: 'running (부모 종단 전이 차단)',
          detail: '포그라운드 서브에이전트가 아직 진행 중이라 부모 태스크 #9의 completing 보류가 연장됩니다.',
        },
        'bg-anchor': {
          status: 'completed · 유휴 차단 안 함',
          detail: 'background: true 태스크는 부모 태스크나 대화를 completing에 붙잡아 두지 않습니다.',
        },
        'bg-worker': {
          status: 'running (백그라운드 독립)',
          detail: '부모 태스크의 completing 제약을 받지 않습니다.',
        },
        'bg-reporter': {
          status: 'running (백그라운드 독립)',
          detail: '백그라운드에서 응답을 전달합니다.',
        },
      }),
      escAbort: {
        'conv-root': {
          status: 'Esc 포그라운드 중단 · 대기 입력→aborted',
          detail:
            'Conversation.abort()가 모든 포그라운드 작업을 마킹하고 대기 중인 입력을 unanswered(aborted)로 정산하며 대기 쓰기는 보존합니다. 기본값은 백그라운드 경계에서 멈춥니다.',
        },
        'gen-9': {
          status: '단계① marked → 단계② 마지막 정리 aborted',
          detail:
            '먼저 seq 17에서 abortRequested가 기록됩니다. 소유한 모든 포그라운드 하위 태스크가 종단 상태에 들어간 뒤에야 seq 23–24에서 #9 자신의 중단 핸들러가 마지막으로 실행됩니다!',
        },
        'tool-a': {
          status: '단계① marked → 단계② 리프 먼저 정리',
          detail: 'seq 18에서 연쇄 마킹되며, 리프 노드로서 먼저 중단 보상을 실행하고 terminal(aborted)을 커밋합니다.',
        },
        'tool-b': {
          status: '단계① marked → 단계② 리프 먼저 정리',
          detail: 'seq 18에서 연쇄 마킹되며, 먼저 보상을 실행하고 terminal(aborted)을 커밋합니다.',
        },
        'sub-fg': {
          status: '단계① 하위 대화 관통 → 단계② 상향식 정리',
          detail: '중단이 포그라운드 하위 대화 #20으로 관통해 하위 생성 #21을 먼저 종료한 뒤 #14 자신을 마무리합니다.',
        },
        'bg-anchor': {
          status: '🛡️ 방화벽이 Esc 차단!',
          detail:
            'background: true 방화벽이 일반 Esc 연쇄를 끊습니다! 이 경계를 넘으려면 abort(ctx, { background: true })를 명시적으로 호출하거나 하위 대화를 직접 중단해야 합니다.',
        },
        'bg-worker': {
          status: 'running (방화벽 보호하에 계속)',
          detail: 'Esc의 영향을 받지 않고 백그라운드 태스크를 계속 수행합니다.',
        },
        'bg-reporter': {
          status: 'running (방화벽 보호하에 계속)',
          detail: '완료 후에도 응답을 follow-up으로 부모 대화에 전달합니다.',
        },
      },
      orphanAbort: {
        'conv-root': {
          status: '일부 태스크 차단 / 고아화',
          detail: '재시작 후 태스크 정의가 로드되지 않으면 blocked 상태에 들어갈 뿐 자동으로 고아화되지는 않습니다.',
        },
        'gen-9': {
          status: 'waiting on [12, 13, 14]',
          detail: '하위 태스크 집합을 대기 중이며, #12의 orphaned 결과를 받으면 정리가 실행되지 않았음을 인지할 수 있습니다.',
        },
        'tool-a': {
          status: 'blocked(missing_task) → terminal(orphaned)',
          detail:
            '코드가 언로드되어 실행 재개나 중단 핸들러 실행이 불가능합니다. 명시적으로 중단해야만 { status: "orphaned", reason: "missing_task" }를 커밋하고 태스크 문서를 퇴역시키며, 외부 부수효과는 정리되지 않은 채 남을 수 있습니다!',
        },
        'tool-b': {
          status: 'terminal (completed)',
          detail: '코드가 존재해 정상 완료되었습니다.',
        },
        'sub-fg': {
          status: 'terminal (completed)',
          detail: '코드가 존재해 정상 완료되었습니다.',
        },
        'bg-anchor': {
          status: 'completed · 방화벽',
          detail: '독립적인 백그라운드 앵커입니다.',
        },
        'bg-worker': {
          status: 'running',
          detail: '백그라운드에서 정상 실행 중입니다.',
        },
        'bg-reporter': {
          status: 'running',
          detail: '백그라운드에서 정상 실행 중입니다.',
        },
      },
      idle: (policy) => ({
        'conv-root': {
          status: 'running (활성 대화)',
          detail: '최상위 비소유 대화로 현재 포그라운드 생성과 백그라운드 앵커를 보유합니다.',
        },
        'gen-9': {
          status: `waiting (${policy}) on [12, 13, 14]`,
          detail: '생성 태스크는 이번 턴의 모든 도구 태스크를 소유하며, 모든 하위 태스크가 끝나기 전에는 바로 종료할 수 없습니다.',
        },
        'tool-a': {
          status: 'running',
          detail: '#9가 소유한 포그라운드 도구 태스크입니다.',
        },
        'tool-b': {
          status: 'running',
          detail: '#9가 소유한 포그라운드 도구 태스크입니다.',
        },
        'sub-fg': {
          status: 'running (포그라운드 하위 대화 #20)',
          detail: '포그라운드 서브에이전트 대화는 도구 태스크 #14가 소유하므로 #14를 중단하면 하위 대화도 즉시 중단됩니다.',
        },
        'bg-anchor': {
          status: 'background: true 방화벽',
          detail: '대화가 소유한 백그라운드 앵커로 Esc와 waitForIdle() 모두 여기서 멈춥니다.',
        },
        'bg-worker': {
          status: 'running (백그라운드 하위 대화 #32)',
          detail: '백그라운드 앵커 아래에 매달려 부모 대화의 여러 턴을 가로질러 유지됩니다.',
        },
        'bg-reporter': {
          status: 'running (백그라운드 Reporter)',
          detail: '백그라운드 하위 대화로 메시지를 전달하고 응답을 부모 대화로 회신합니다.',
        },
      }),
    },
    waterfallRows: {
      siblingFail: (isFF) => ({
        'wf-gen': { label: 'Generation #9', badge: isFF ? 'seq 11 decide → failed' : 'allSettled 대기' },
        'wf-b': { label: 'Tool B #13 (실패)', badge: 'seq 6 failed' },
        'wf-a': { label: 'Tool A #12', badge: isFF ? 'seq 7 marked → aborted' : '계속 실행 후 완료' },
        'wf-fg': { label: '포그라운드 Subagent #14', badge: isFF ? 'seq 7 marked → aborted' : '계속 실행 후 완료' },
        'wf-bg': { label: '백그라운드 하위 트리 #30/#33', badge: '방화벽 격리' },
      }),
      parentCompleting: {
        'wf-gen': { label: 'Generation #9', badge: 'seq 15 completing → seq 17 terminal' },
        'wf-a': { label: 'Tool A #12', badge: 'seq 16 terminal(completed)' },
        'wf-fg': { label: '포그라운드 Subagent #14', badge: 'seq 16 부모 태스크 해제' },
        'wf-bg': { label: '백그라운드 하위 트리 #30/#33', badge: 'completing 차단 안 함' },
      },
      escAbort: {
        'wf-p1': { label: '단계① 하향식 마킹', badge: 'seq 17→18 abortRequested' },
        'wf-fg': { label: '리프: 하위 생성 #21→#14', badge: 'seq 19–20 먼저 정리 aborted' },
        'wf-ab': { label: '리프: Tool A/B', badge: 'seq 21–22 보상 aborted' },
        'wf-gen': { label: '단계② 부모 태스크 #9 정리', badge: 'seq 23–24 마지막 실행 aborted' },
        'wf-bg': { label: '백그라운드 앵커 #30 방화벽', badge: '미마킹 · 계속 실행' },
      },
      orphanAbort: {
        'wf-blk': { label: 'Tool A #12 (코드 누락)', badge: 'blocked: missing_task' },
        'wf-orp': { label: 'abortTask(12) 고아 종료', badge: 'orphaned · 정리 코드 0' },
        'wf-gen': { label: 'Generation #9 인지', badge: 'orphaned 읽기 + 문서 퇴역' },
      },
      idle: (policy) => ({
        'wf-gen': { label: 'Generation #9', badge: `waiting (${policy})` },
        'wf-a': { label: 'Tool A #12', badge: 'running' },
        'wf-b': { label: 'Tool B #13', badge: 'running' },
        'wf-fg': { label: '포그라운드 Subagent #14', badge: 'owned conv #20' },
        'wf-bg': { label: '백그라운드 앵커 #30 + Reporter', badge: 'background: true' },
      }),
    },
  },
}
