import type { SiteLocale } from '../../lib/i18n'

export type EventKind = 'tool_call' | 'user_bash' | 'input' | 'message_end'
export type RunMode = 'tui' | 'rpc' | 'print/json'
export type HandlerAction = 'allow' | 'mutate' | 'confirm' | 'block' | 'throw'
export type HandlerName = 'Ext A' | 'Ext B'

export interface ActionItem {
  readonly value: HandlerAction
  readonly label: string
}

export interface Stage4CodeParams {
  readonly event: EventKind
  readonly executeRuns: boolean
  readonly mutated: boolean
  readonly blockReason: string
  readonly reportedToErrorListener: boolean
}

export interface PiExtensionFailClosedLabCopy {
  readonly presetsLabel: string
  readonly presetsToolbarAria: string
  readonly presets: {
    readonly fig59: string
    readonly toolThrow: string
    readonly msgThrow: string
    readonly printConfirm: string
  }
  readonly eventLabel: string
  readonly eventAria: string
  readonly runModeLabel: string
  readonly runModeAria: string
  readonly extALabel: string
  readonly extBLabel: string
  readonly actionItems: readonly ActionItem[]
  readonly confirmSwitchAria: string
  readonly confirmApproveLabel: string
  readonly confirmNoUiLabel: string
  readonly policyFailClosed: string
  readonly policyFailOpen: string
  readonly outcomeToolRuns: string
  readonly outcomeToolSkipped: string
  readonly outcomeBashRuns: string
  readonly outcomeBashSkipped: string
  readonly outcomeFlowContinues: string
  readonly outcomeFlowShortCircuit: string
  readonly stage1Title: string
  readonly stage1ToolChip: string
  readonly stage1ToolDesc: string
  readonly stage1OtherDesc: string
  readonly stage2Title: string
  readonly stage3Title: string
  readonly stage4Title: string
  readonly skippedChip: string
  readonly skipWhyThrew: (event: EventKind) => string
  readonly skipWhyShortCircuit: string
  readonly allowChip: string
  readonly allowDetail: (name: HandlerName) => string
  readonly mutateToolChip: string
  readonly mutateToolDetail: (name: HandlerName) => string
  readonly mutateBashChip: string
  readonly mutateBashDetail: (name: HandlerName) => string
  readonly mutateInputChip: string
  readonly mutateInputDetail: (name: HandlerName) => string
  readonly mutateMessageChip: string
  readonly mutateMessageDetail: (name: HandlerName) => string
  readonly confirmDeniedReasonUserBash: string
  readonly confirmDeniedReasonOther: string
  readonly confirmDeniedUserChip: string
  readonly confirmDeniedNoUiChip: string
  readonly confirmDeniedUserDetail: (name: HandlerName, mode: RunMode, reason: string) => string
  readonly confirmDeniedNoUiDetail: (name: HandlerName) => string
  readonly confirmApprovedRpcChip: string
  readonly confirmApprovedTuiChip: string
  readonly confirmApprovedRpcDetail: (name: HandlerName) => string
  readonly confirmApprovedTuiDetail: (name: HandlerName) => string
  readonly blockToolChip: string
  readonly blockToolDetail: (name: HandlerName) => string
  readonly blockBashChip: string
  readonly blockBashDetail: (name: HandlerName) => string
  readonly blockInputChip: string
  readonly blockInputDetail: (name: HandlerName) => string
  readonly blockMessageChip: string
  readonly blockMessageDetail: string
  readonly throwToolChip: string
  readonly throwToolDetail: (name: HandlerName) => string
  readonly throwBashChip: string
  readonly throwBashDetail: (name: HandlerName) => string
  readonly throwOtherChip: string
  readonly throwOtherDetail: (name: HandlerName) => string
  readonly verdictSilentPrintConfirm: string
  readonly verdictFailClosedToolCall: string
  readonly verdictFailClosedUserBash: string
  readonly verdictFailOpen: (event: EventKind) => string
  readonly verdictBlockedToolCall: (blockReason: string) => string
  readonly verdictMutatedToolCall: string
  readonly verdictAllowed: string
  readonly formatStage4Code: (params: Stage4CodeParams) => string
}

export const PI_EXTENSION_FAIL_CLOSED_LAB_COPY: Record<SiteLocale, PiExtensionFailClosedLabCopy> = {
  en: {
    presetsLabel: 'Scenarios',
    presetsToolbarAria: 'Classic extension dispatch scenarios',
    presets: {
      fig59: 'Fig 5.9: A mutates input, B blocks',
      toolThrow: 'Fail-Closed: tool_call throws',
      msgThrow: 'Fail-Open: message_end throws',
      printConfirm: 'print mode: silent confirm deny',
    },
    eventLabel: 'Event',
    eventAria: 'Dispatched event kind',
    runModeLabel: 'Run mode',
    runModeAria: 'Session run mode',
    extALabel: 'Ext A behavior',
    extBLabel: 'Ext B behavior',
    actionItems: [
      { value: 'allow', label: 'Allow (undefined)' },
      { value: 'mutate', label: 'Mutate event.input / payload' },
      { value: 'confirm', label: 'Call ctx.ui.confirm()' },
      { value: 'block', label: 'Return block / intercept' },
      { value: 'throw', label: 'Throw Error' },
    ],
    confirmSwitchAria: 'User approves confirmation dialog in interactive mode',
    confirmApproveLabel: 'Approve dialog (true)',
    confirmNoUiLabel: 'No UI: confirm is always false',
    policyFailClosed: 'Exception policy: Fail-Closed (2/41 exceptions)',
    policyFailOpen: 'Exception policy: Fail-Open (39/41 default)',
    outcomeToolRuns: 'execute() will run',
    outcomeToolSkipped: 'Skip execute() · isError: true',
    outcomeBashRuns: 'Run local / override shell',
    outcomeBashSkipped: 'Local shell not executed',
    outcomeFlowContinues: 'Continue main flow',
    outcomeFlowShortCircuit: 'Chain short-circuited',
    stage1Title: 'Stage 1 · Pre-dispatch Entry',
    stage1ToolChip: 'validateToolArguments() passed',
    stage1ToolDesc: 'TypeBox Schema validation runs before the extension chain and is never re-run afterward.',
    stage1OtherDesc: 'Awaits each handler sequentially in extension load order.',
    stage2Title: 'Stage 2 · Ext A (loaded first)',
    stage3Title: 'Stage 3 · Ext B (loaded second)',
    stage4Title: 'Stage 4 · AgentSession / agent-loop Final Output',
    skippedChip: 'Not run (short-circuited)',
    skipWhyThrew: (event) => `${event} uses Fail-Closed; Ext A's exception aborted the dispatch chain.`,
    skipWhyShortCircuit: 'Ext A short-circuited and returned early; subsequent handlers will not run.',
    allowChip: 'Return undefined',
    allowDetail: (name) => `${name} did not intercept; dispatch continues.`,
    mutateToolChip: 'Mutate event.input in place',
    mutateToolDetail: (name) =>
      `${name} mutated event.input (e.g., injecting extra fields or rewriting command) and returned undefined. Note: TypeBox Schema validation is NOT re-run (types.ts:1211)!`,
    mutateBashChip: 'Return { operations }',
    mutateBashDetail: (name) =>
      `${name} returned an override execution backend { operations } (e.g., SSH / sandbox VM); user_bash takes the first returned result and stops subsequent handlers.`,
    mutateInputChip: 'Chained transform rewrite',
    mutateInputDetail: (name) =>
      `${name} returned { action: "transform", text }; the rewritten text is passed to the next handler.`,
    mutateMessageChip: 'Chained message replacement',
    mutateMessageDetail: (name) =>
      `${name} returned a same-role { message } replacement; changing role is rejected with an error.`,
    confirmDeniedReasonUserBash: 'User command was not approved',
    confirmDeniedReasonOther: 'confirm returned false; handler actively blocked',
    confirmDeniedUserChip: 'confirm() → false (user denied)',
    confirmDeniedNoUiChip: 'confirm() → false (silent no-UI)',
    confirmDeniedUserDetail: (name, mode, reason) =>
      `${name} showed a confirmation prompt in ${mode} mode that was rejected, returning a block result (${reason}).`,
    confirmDeniedNoUiDetail: (name) =>
      `${name} did not check ctx.hasUI first: in print/json mode, noOpUIContext makes ctx.ui.confirm() silently resolve to false immediately, blocking the call!`,
    confirmApprovedRpcChip: 'RPC confirm() → true',
    confirmApprovedTuiChip: 'TUI confirm() → true',
    confirmApprovedRpcDetail: (name) =>
      `${name} sent extension_ui_request, received true from the RPC client, and allowed execution.`,
    confirmApprovedTuiDetail: (name) =>
      `${name} received user approval (true) in the interactive terminal and allowed execution.`,
    blockToolChip: '{ block: true }',
    blockToolDetail: (name) =>
      `${name} returned { block: true, reason: "bash was not approved" }; the first block immediately stops subsequent handlers.`,
    blockBashChip: 'Return override { result }',
    blockBashDetail: (name) =>
      `${name} returned a complete { result } to intercept local shell execution; the first returned result wins and subsequent handlers do not run.`,
    blockInputChip: '{ action: "handled" }',
    blockInputDetail: (name) =>
      `${name} returned handled, stopping propagation to subsequent handlers and the model loop.`,
    blockMessageChip: 'Role change rejected (non-blocking)',
    blockMessageDetail:
      'message_end only supports same-role replacement, not block; attempting to change role logs an error and continues.',
    throwToolChip: 'throw Error (Fail-Closed)',
    throwToolDetail: (name) =>
      `${name} threw an exception: emitToolCall has no try (runner.ts:1242), so the exception bypasses error listeners and propagates directly to _beforeToolCall → agent-loop.ts:769!`,
    throwBashChip: 'Report & rethrow (Fail-Closed)',
    throwBashDetail: (name) =>
      `${name} threw an exception: emitUserBash reports to error listeners first, then rethrows (runner.ts:1285) — never falling back to local execution!`,
    throwOtherChip: 'Log & skip (Fail-Open)',
    throwOtherDetail: (name) =>
      `${name} threw an exception: the runner reports { extensionPath, event, error, stack } to error listeners, then continues to the next handler (runner.ts:1104).`,
    verdictSilentPrintConfirm:
      'Silent no-UI block trap: in print / json mode, ctx.hasUI === false, so noOpUIContext makes ctx.ui.confirm() immediately resolve to false! If a permission extension does not check ctx.hasUI first, every protected tool is rejected without any prompt.',
    verdictFailClosedToolCall:
      'Fail-Closed Exception #1 (tool_call): runner.ts:1242 has no try block, so exceptions bypass error listeners, propagate to agent-loop.ts:769, turn into an isError: true tool result, and skip execute()!',
    verdictFailClosedUserBash:
      'Fail-Closed Exception #2 (user_bash): runner.ts:1285 reports to error listeners first and then rethrows — TUI/RPC never falls back to local shell execution!',
    verdictFailOpen: (event) =>
      `Fail-Open default rule (remaining 39 events): when a ${event} handler throws, ExtensionRunner reports { extensionPath, event, error, stack }, skips it, and continues subsequent handlers and the main flow (runner.ts:1104).`,
    verdictBlockedToolCall: (blockReason) =>
      `Blocked execute(): the agent loop converts { block: true, reason: "${blockReason}" } into a regular failed tool result (isError: true); the model sees this reason (defaulting to "Tool execution was blocked" if omitted).`,
    verdictMutatedToolCall:
      'Schema re-validation skipped warning: validateToolArguments() already ran before tool_call dispatch; mutating event.input in place does NOT re-trigger TypeBox validation (types.ts:1211), and the mutated arguments go straight into execute()!',
    verdictAllowed:
      'Ext A → Ext B awaited in order with no blocking signal; the target operation proceeds normally.',
    formatStage4Code: ({ event, executeRuns, mutated, blockReason, reportedToErrorListener }) => {
      if (event === 'tool_call') {
        return executeRuns
          ? `beforeToolCall → allow → execute(toolCallId, ${mutated ? 'mutatedInput /* not re-validated by TypeBox! */' : 'validatedArgs'})\nResult: returns normal ToolResult`
          : `createErrorToolResult("${blockReason}")\nisError: true · skip execute() · errorListener ${
              reportedToErrorListener ? 'recorded' : 'not triggered (no try at runner.ts:1242)'
            }`
      }
      if (event === 'user_bash') {
        return executeRuns
          ? `emitUserBash → ${mutated ? 'execute using { operations } returned by handler' : 'run local executeBash()'}`
          : `emitUserBash → blocked / rethrown (${blockReason}) · never falls back to local bash`
      }
      return `emit("${event}") → ${
        executeRuns
          ? 'main flow continues (throwing handlers are reported to errorListener and skipped)'
          : `terminated early (${blockReason})`
      }`
    },
  },
  'zh-CN': {
    presetsLabel: '典型场景',
    presetsToolbarAria: '扩展分发经典案例',
    presets: {
      fig59: '原图 5.9：A 改入参 B 拒绝',
      toolThrow: 'Fail-Closed：tool_call 抛异常',
      msgThrow: 'Fail-Open：message_end 抛异常',
      printConfirm: 'print 模式 confirm 静默拒绝',
    },
    eventLabel: '事件',
    eventAria: '分发事件类型',
    runModeLabel: '运行模式',
    runModeAria: '会话运行模式',
    extALabel: '扩展 A 行为',
    extBLabel: '扩展 B 行为',
    actionItems: [
      { value: 'allow', label: '放行 (undefined)' },
      { value: 'mutate', label: '修改 event.input / 载荷' },
      { value: 'confirm', label: '调用 ctx.ui.confirm()' },
      { value: 'block', label: '返回 block / 拦截' },
      { value: 'throw', label: '抛出异常 Error' },
    ],
    confirmSwitchAria: '交互模式下用户批准确认框',
    confirmApproveLabel: '弹窗点批准 (true)',
    confirmNoUiLabel: '无 UI：confirm 恒为 false',
    policyFailClosed: '异常策略：Fail-Closed（2/41 例外）',
    policyFailOpen: '异常策略：Fail-Open（39/41 默认）',
    outcomeToolRuns: 'execute() 将执行',
    outcomeToolSkipped: '跳过 execute() · isError: true',
    outcomeBashRuns: '执行本地/替换 shell',
    outcomeBashSkipped: '不执行本地 shell',
    outcomeFlowContinues: '继续主流程',
    outcomeFlowShortCircuit: '链路短路结束',
    stage1Title: '阶段 1 · 前置入口',
    stage1ToolChip: 'validateToolArguments() 已通过',
    stage1ToolDesc: 'TypeBox Schema 检查先于扩展链运行，之后永不复验。',
    stage1OtherDesc: '按扩展加载顺序依次 await 每个处理器。',
    stage2Title: '阶段 2 · Ext A（先加载）',
    stage3Title: '阶段 3 · Ext B（后加载）',
    stage4Title: '阶段 4 · AgentSession / agent-loop 最终产物',
    skippedChip: '未运行（已短路）',
    skipWhyThrew: (event) => `${event} 采取 Fail-Closed，Ext A 异常中止分发链。`,
    skipWhyShortCircuit: 'Ext A 已短路返回，后续处理器不会运行。',
    allowChip: '返回 undefined',
    allowDetail: (name) => `${name} 未拦截，继续分发。`,
    mutateToolChip: '原地改写 event.input',
    mutateToolDetail: (name) =>
      `${name} 修改了 event.input（例如注入额外字段或改写 command）并返回 undefined。注意：不会再次执行 TypeBox Schema 校验（types.ts:1211）！`,
    mutateBashChip: '返回 { operations }',
    mutateBashDetail: (name) =>
      `${name} 返回替代执行后端 { operations }（如 SSH / 沙箱 VM）；user_bash 取首个返回结果并停止后续处理器。`,
    mutateInputChip: 'transform 串联改写',
    mutateInputDetail: (name) =>
      `${name} 返回 { action: "transform", text }，改写后的文本传递给下一处理器。`,
    mutateMessageChip: '串联替换 message',
    mutateMessageDetail: (name) =>
      `${name} 返回同角色 { message } 替换内容；若改了 role 会被拒绝并报错。`,
    confirmDeniedReasonUserBash: '用户命令未获批准',
    confirmDeniedReasonOther: '确认返回 false，处理器主动拦截',
    confirmDeniedUserChip: 'confirm() → false（用户拒绝）',
    confirmDeniedNoUiChip: 'confirm() → false（无 UI 静默）',
    confirmDeniedUserDetail: (name, mode, reason) =>
      `${name} 在 ${mode} 模式弹出确认框被拒绝，返回阻断结果（${reason}）。`,
    confirmDeniedNoUiDetail: (name) =>
      `${name} 未先检查 ctx.hasUI：在 print/json 模式下 noOpUIContext 让 ctx.ui.confirm() 立即静默返回 false，直接阻断调用！`,
    confirmApprovedRpcChip: 'RPC confirm() → true',
    confirmApprovedTuiChip: 'TUI confirm() → true',
    confirmApprovedRpcDetail: (name) =>
      `${name} 发送 extension_ui_request 等待客户端回复 true，放行。`,
    confirmApprovedTuiDetail: (name) =>
      `${name} 在交互终端获得用户批准 true，放行。`,
    blockToolChip: '{ block: true }',
    blockToolDetail: (name) =>
      `${name} 返回 { block: true, reason: "bash was not approved" }；首遇 block 立即停止后续处理器。`,
    blockBashChip: '返回替代 { result }',
    blockBashDetail: (name) =>
      `${name} 返回完整 { result } 拦截本地 shell 执行；首个返回结果生效，后续处理器不运行。`,
    blockInputChip: '{ action: "handled" }',
    blockInputDetail: (name) =>
      `${name} 返回 handled，停止向后续处理器和模型循环传递。`,
    blockMessageChip: '角色变更被拒（不可阻断）',
    blockMessageDetail:
      'message_end 仅支持同角色替换，不支持 block；若尝试改变 role 会记录错误并继续。',
    throwToolChip: 'throw Error（Fail-Closed）',
    throwToolDetail: (name) =>
      `${name} 抛出异常：emitToolCall 没有 try（runner.ts:1242），异常未经错误监听器报告直接穿透到 _beforeToolCall → agent-loop.ts:769！`,
    throwBashChip: '报告后重抛（Fail-Closed）',
    throwBashDetail: (name) =>
      `${name} 抛出异常：emitUserBash 先报告错误监听器，随后再次抛出（runner.ts:1285），绝不回退到本地执行！`,
    throwOtherChip: '记录并跳过（Fail-Open）',
    throwOtherDetail: (name) =>
      `${name} 抛出异常：运行器向错误监听器报告 { extensionPath, event, error, stack }，随后继续执行下一个处理器（runner.ts:1104）。`,
    verdictSilentPrintConfirm:
      '无 UI 静默阻断陷阱：print / json 模式下 ctx.hasUI === false，noOpUIContext 会让 ctx.ui.confirm() 立即解析为 false！若权限扩展未先检查 ctx.hasUI，所有受保护工具都会在无提示状态下被拒绝。',
    verdictFailClosedToolCall:
      'Fail-Closed 例外 #1（tool_call）：runner.ts:1242 不包含 try，异常未经错误监听器直接传出并由 agent-loop.ts:769 转为 isError: true 工具结果，跳过 execute()！',
    verdictFailClosedUserBash:
      'Fail-Closed 例外 #2（user_bash）：runner.ts:1285 先向错误监听器报告，再重新抛出，TUI/RPC 绝不回退到本地 shell 执行！',
    verdictFailOpen: (event) =>
      `Fail-Open 默认规则（其余 39 个事件）：${event} 处理器抛错时，ExtensionRunner 报告 { extensionPath, event, error, stack } 后跳过它并继续执行后续处理器与主流程（runner.ts:1104）。`,
    verdictBlockedToolCall: (blockReason) =>
      `已阻断 execute()：智能体循环将 { block: true, reason: "${blockReason}" } 转为普通失败工具结果（isError: true），模型会读到该 reason（若省略则默认 "Tool execution was blocked"）。`,
    verdictMutatedToolCall:
      'Schema 复验跳过警告：validateToolArguments() 在 tool_call 分发之前已完成，处理器原地修改 event.input 后不会再次触发 TypeBox 校验（types.ts:1211），改写后的参数将直接送入 execute()！',
    verdictAllowed: 'Ext A → Ext B 顺序等待执行完毕，无阻断信号；目标操作正常继续执行。',
    formatStage4Code: ({ event, executeRuns, mutated, blockReason, reportedToErrorListener }) => {
      if (event === 'tool_call') {
        return executeRuns
          ? `beforeToolCall → 放行 → execute(toolCallId, ${mutated ? 'mutatedInput /* 未经 TypeBox 复验! */' : 'validatedArgs'})\n结果：正常返回 ToolResult`
          : `createErrorToolResult("${blockReason}")\nisError: true · 跳过 execute() · 错误监听器${
              reportedToErrorListener ? '已记录' : '未触发（runner.ts:1242 无 try）'
            }`
      }
      if (event === 'user_bash') {
        return executeRuns
          ? `emitUserBash → ${mutated ? '使用处理器返回的 { operations } 执行' : '运行本地 executeBash()'}`
          : `emitUserBash → 拦截 / 异常重抛（${blockReason}）· 绝不回退本地 bash`
      }
      return `emit("${event}") → ${
        executeRuns
          ? '主流程继续（抛错处理器已通过 errorListener 报告并跳过）'
          : `提前终止（${blockReason}）`
      }`
    },
  },
  ja: {
    presetsLabel: '典型シナリオ',
    presetsToolbarAria: '拡張ディスパッチの代表的なケース',
    presets: {
      fig59: '図 5.9：A が入力改変・B が拒否',
      toolThrow: 'Fail-Closed：tool_call 例外送出',
      msgThrow: 'Fail-Open：message_end 例外送出',
      printConfirm: 'print モード：confirm のサイレント拒否',
    },
    eventLabel: 'イベント',
    eventAria: 'ディスパッチするイベント種別',
    runModeLabel: '実行モード',
    runModeAria: 'セッション実行モード',
    extALabel: 'Ext A の動作',
    extBLabel: 'Ext B の動作',
    actionItems: [
      { value: 'allow', label: '通過 (undefined)' },
      { value: 'mutate', label: 'event.input / ペイロードを改変' },
      { value: 'confirm', label: 'ctx.ui.confirm() を呼び出す' },
      { value: 'block', label: 'block を返して遮断' },
      { value: 'throw', label: 'Error 例外を送出' },
    ],
    confirmSwitchAria: '対話モードで確認ダイアログを承認する',
    confirmApproveLabel: '確認ダイアログで承認 (true)',
    confirmNoUiLabel: 'UI なし：confirm は常に false',
    policyFailClosed: '例外ポリシー：Fail-Closed（41 件中 2 件の例外）',
    policyFailOpen: '例外ポリシー：Fail-Open（41 件中 39 件のデフォルト）',
    outcomeToolRuns: 'execute() が実行される',
    outcomeToolSkipped: 'execute() をスキップ · isError: true',
    outcomeBashRuns: 'ローカル / 代替 shell を実行',
    outcomeBashSkipped: 'ローカル shell は実行しない',
    outcomeFlowContinues: 'メインフローを続行',
    outcomeFlowShortCircuit: 'チェーンを短絡終了',
    stage1Title: 'ステージ 1 · ディスパッチ前入口',
    stage1ToolChip: 'validateToolArguments() 通過済み',
    stage1ToolDesc: 'TypeBox Schema 検証は拡張チェーンより先に実行され、以降は二度と再検証されません。',
    stage1OtherDesc: '拡張の読み込み順に各ハンドラーを順次 await します。',
    stage2Title: 'ステージ 2 · Ext A（先に読み込み）',
    stage3Title: 'ステージ 3 · Ext B（後に読み込み）',
    stage4Title: 'ステージ 4 · AgentSession / agent-loop 最終結果',
    skippedChip: '未実行（短絡済み）',
    skipWhyThrew: (event) =>
      `${event} は Fail-Closed のため、Ext A の例外でディスパッチチェーンが中断されました。`,
    skipWhyShortCircuit: 'Ext A が短絡リターンしたため、後続ハンドラーは実行されません。',
    allowChip: 'undefined を返す',
    allowDetail: (name) => `${name} は遮断せず、ディスパッチを続行します。`,
    mutateToolChip: 'event.input をインプレース改変',
    mutateToolDetail: (name) =>
      `${name} が event.input を改変（追加フィールドの注入や command の書き換えなど）して undefined を返しました。注意：TypeBox Schema 検証は再実行されません（types.ts:1211）！`,
    mutateBashChip: '{ operations } を返す',
    mutateBashDetail: (name) =>
      `${name} が代替実行バックエンド { operations }（SSH やサンドボックス VM など）を返しました。user_bash は最初の戻り値を採用し、後続ハンドラーを停止します。`,
    mutateInputChip: 'transform 連鎖書き換え',
    mutateInputDetail: (name) =>
      `${name} が { action: "transform", text } を返し、書き換え後のテキストが次のハンドラーへ渡されます。`,
    mutateMessageChip: 'message を連鎖置換',
    mutateMessageDetail: (name) =>
      `${name} が同一ロールの { message } を返して内容を置換します。role を変更すると拒否されエラーになります。`,
    confirmDeniedReasonUserBash: 'ユーザーコマンドが承認されませんでした',
    confirmDeniedReasonOther: 'confirm が false を返し、ハンドラーが能動的に遮断',
    confirmDeniedUserChip: 'confirm() → false（ユーザー拒否）',
    confirmDeniedNoUiChip: 'confirm() → false（UI なしサイレント）',
    confirmDeniedUserDetail: (name, mode, reason) =>
      `${name} が ${mode} モードで表示した確認ダイアログが拒否され、遮断結果（${reason}）を返しました。`,
    confirmDeniedNoUiDetail: (name) =>
      `${name} が事前に ctx.hasUI を確認していません。print/json モードでは noOpUIContext により ctx.ui.confirm() が即座にサイレントで false を返し、呼び出しが遮断されます！`,
    confirmApprovedRpcChip: 'RPC confirm() → true',
    confirmApprovedTuiChip: 'TUI confirm() → true',
    confirmApprovedRpcDetail: (name) =>
      `${name} が extension_ui_request を送信し、クライアントから true の応答を受け取って通過させました。`,
    confirmApprovedTuiDetail: (name) =>
      `${name} が対話ターミナルでユーザーから承認（true）を得て通過させました。`,
    blockToolChip: '{ block: true }',
    blockToolDetail: (name) =>
      `${name} が { block: true, reason: "bash was not approved" } を返しました。最初に block を検出した時点で後続ハンドラーを即座に停止します。`,
    blockBashChip: '代替 { result } を返す',
    blockBashDetail: (name) =>
      `${name} が完全な { result } を返してローカル shell 実行を遮断しました。最初の戻り値が有効になり、後続ハンドラーは実行されません。`,
    blockInputChip: '{ action: "handled" }',
    blockInputDetail: (name) =>
      `${name} が handled を返し、後続ハンドラーおよびモデルループへの伝播を停止しました。`,
    blockMessageChip: 'ロール変更は拒否（遮断不可）',
    blockMessageDetail:
      'message_end は同一ロールの置換のみをサポートし、block は不可です。role の変更を試みるとエラーを記録して続行します。',
    throwToolChip: 'throw Error（Fail-Closed）',
    throwToolDetail: (name) =>
      `${name} が例外を送出しました。emitToolCall に try がないため（runner.ts:1242）、例外はエラーリスナーへ報告されず直接 _beforeToolCall → agent-loop.ts:769 へ伝播します！`,
    throwBashChip: '報告後に再送出（Fail-Closed）',
    throwBashDetail: (name) =>
      `${name} が例外を送出しました。emitUserBash は先にエラーリスナーへ報告してから再送出し（runner.ts:1285）、ローカル実行には決してフォールバックしません！`,
    throwOtherChip: '記録してスキップ（Fail-Open）',
    throwOtherDetail: (name) =>
      `${name} が例外を送出しました。ランナーはエラーリスナーへ { extensionPath, event, error, stack } を報告し、次のハンドラーの実行を続行します（runner.ts:1104）。`,
    verdictSilentPrintConfirm:
      'UI なしサイレント遮断の罠：print / json モードでは ctx.hasUI === false となり、noOpUIContext によって ctx.ui.confirm() が即座に false を返します！権限拡張が先に ctx.hasUI を確認しないと、保護されたすべてのツールがプロンプトなしで拒否されます。',
    verdictFailClosedToolCall:
      'Fail-Closed 例外 #1（tool_call）：runner.ts:1242 には try がないため、例外はエラーリスナーを経由せず直接伝播し、agent-loop.ts:769 で isError: true のツール結果に変換されて execute() をスキップします！',
    verdictFailClosedUserBash:
      'Fail-Closed 例外 #2（user_bash）：runner.ts:1285 で先にエラーリスナーへ報告してから再送出するため、TUI/RPC はローカル shell 実行へ決してフォールバックしません！',
    verdictFailOpen: (event) =>
      `Fail-Open デフォルト規則（残り 39 イベント）：${event} ハンドラーが例外を送出すると、ExtensionRunner は { extensionPath, event, error, stack } を報告してそのハンドラーをスキップし、後続ハンドラーとメインフローを続行します（runner.ts:1104）。`,
    verdictBlockedToolCall: (blockReason) =>
      `execute() を遮断：エージェントループは { block: true, reason: "${blockReason}" } を通常の失敗ツール結果（isError: true）に変換し、モデルはその reason を読み取ります（省略時はデフォルトの "Tool execution was blocked"）。`,
    verdictMutatedToolCall:
      'Schema 再検証スキップの警告：validateToolArguments() は tool_call ディスパッチ前に完了しており、ハンドラーが event.input をインプレース改変しても TypeBox 検証は再実行されず（types.ts:1211）、改変後の引数がそのまま execute() に渡されます！',
    verdictAllowed:
      'Ext A → Ext B が順に完了し、遮断シグナルはありません。対象操作は通常どおり続行されます。',
    formatStage4Code: ({ event, executeRuns, mutated, blockReason, reportedToErrorListener }) => {
      if (event === 'tool_call') {
        return executeRuns
          ? `beforeToolCall → 通過 → execute(toolCallId, ${mutated ? 'mutatedInput /* TypeBox 再検証なし! */' : 'validatedArgs'})\n結果：通常の ToolResult を返却`
          : `createErrorToolResult("${blockReason}")\nisError: true · execute() スキップ · errorListener ${
              reportedToErrorListener ? '記録済み' : '未発火（runner.ts:1242 に try なし）'
            }`
      }
      if (event === 'user_bash') {
        return executeRuns
          ? `emitUserBash → ${mutated ? 'ハンドラーが返した { operations } で実行' : 'ローカルの executeBash() を実行'}`
          : `emitUserBash → 遮断 / 例外再送出（${blockReason}）· ローカル bash へはフォールバックしない`
      }
      return `emit("${event}") → ${
        executeRuns
          ? 'メインフロー続行（例外を送出したハンドラーは errorListener に報告してスキップ）'
          : `早期終了（${blockReason}）`
      }`
    },
  },
  ko: {
    presetsLabel: '대표 시나리오',
    presetsToolbarAria: '확장 디스패치 대표 사례',
    presets: {
      fig59: '원도 5.9: A 입력 수정 · B 차단',
      toolThrow: 'Fail-Closed: tool_call 예외 발생',
      msgThrow: 'Fail-Open: message_end 예외 발생',
      printConfirm: 'print 모드 confirm 무음 거부',
    },
    eventLabel: '이벤트',
    eventAria: '디스패치 이벤트 유형',
    runModeLabel: '실행 모드',
    runModeAria: '세션 실행 모드',
    extALabel: '확장 A 동작',
    extBLabel: '확장 B 동작',
    actionItems: [
      { value: 'allow', label: '허용 (undefined)' },
      { value: 'mutate', label: 'event.input / 페이로드 수정' },
      { value: 'confirm', label: 'ctx.ui.confirm() 호출' },
      { value: 'block', label: 'block 반환 / 차단' },
      { value: 'throw', label: 'Error 예외 발생' },
    ],
    confirmSwitchAria: '대화형 모드에서 사용자가 확인 대화상자를 승인',
    confirmApproveLabel: '대화상자 승인 (true)',
    confirmNoUiLabel: 'UI 없음: confirm은 항상 false',
    policyFailClosed: '예외 정책: Fail-Closed (2/41 예외)',
    policyFailOpen: '예외 정책: Fail-Open (39/41 기본)',
    outcomeToolRuns: 'execute() 실행됨',
    outcomeToolSkipped: 'execute() 건너뜀 · isError: true',
    outcomeBashRuns: '로컬/대체 shell 실행',
    outcomeBashSkipped: '로컬 shell 미실행',
    outcomeFlowContinues: '메인 흐름 계속',
    outcomeFlowShortCircuit: '체인 단락 종료',
    stage1Title: '단계 1 · 사전 진입점',
    stage1ToolChip: 'validateToolArguments() 통과',
    stage1ToolDesc: 'TypeBox Schema 검증은 확장 체인보다 먼저 실행되며 이후에는 다시 검증되지 않습니다.',
    stage1OtherDesc: '확장 로드 순서대로 각 핸들러를 순차적으로 await합니다.',
    stage2Title: '단계 2 · Ext A (먼저 로드됨)',
    stage3Title: '단계 3 · Ext B (나중에 로드됨)',
    stage4Title: '단계 4 · AgentSession / agent-loop 최종 결과',
    skippedChip: '미실행 (단락됨)',
    skipWhyThrew: (event) =>
      `${event}의 Fail-Closed 정책에 따라 Ext A 예외로 디스패치 체인이 중단되었습니다.`,
    skipWhyShortCircuit: 'Ext A가 단락 반환했으므로 후속 핸들러는 실행되지 않습니다.',
    allowChip: 'undefined 반환',
    allowDetail: (name) => `${name}가 차단하지 않고 디스패치를 계속합니다.`,
    mutateToolChip: 'event.input 제자리 수정',
    mutateToolDetail: (name) =>
      `${name}가 event.input을 수정(예: 추가 필드 주입 또는 command 재작성)하고 undefined를 반환했습니다. 주의: TypeBox Schema 검증은 다시 실행되지 않습니다 (types.ts:1211)!`,
    mutateBashChip: '{ operations } 반환',
    mutateBashDetail: (name) =>
      `${name}가 대체 실행 백엔드 { operations }(예: SSH / 샌드박스 VM)를 반환했습니다. user_bash는 첫 번째 반환 결과를 채택하고 후속 핸들러를 중단합니다.`,
    mutateInputChip: 'transform 연쇄 재작성',
    mutateInputDetail: (name) =>
      `${name}가 { action: "transform", text }를 반환하여 수정된 텍스트를 다음 핸들러로 전달합니다.`,
    mutateMessageChip: 'message 연쇄 교체',
    mutateMessageDetail: (name) =>
      `${name}가 동일 역할의 { message } 교체본을 반환합니다. role을 변경하면 거부되며 오류가 발생합니다.`,
    confirmDeniedReasonUserBash: '사용자 명령이 승인되지 않음',
    confirmDeniedReasonOther: 'confirm이 false를 반환하여 핸들러가 능동적으로 차단',
    confirmDeniedUserChip: 'confirm() → false (사용자 거부)',
    confirmDeniedNoUiChip: 'confirm() → false (UI 없음 무음)',
    confirmDeniedUserDetail: (name, mode, reason) =>
      `${name}가 ${mode} 모드에서 띄운 확인 대화상자가 거부되어 차단 결과(${reason})를 반환했습니다.`,
    confirmDeniedNoUiDetail: (name) =>
      `${name}가 먼저 ctx.hasUI를 확인하지 않았습니다. print/json 모드에서는 noOpUIContext로 인해 ctx.ui.confirm()이 즉시 조용히 false를 반환하여 호출을 바로 차단합니다!`,
    confirmApprovedRpcChip: 'RPC confirm() → true',
    confirmApprovedTuiChip: 'TUI confirm() → true',
    confirmApprovedRpcDetail: (name) =>
      `${name}가 extension_ui_request를 전송해 클라이언트로부터 true 응답을 받고 허용했습니다.`,
    confirmApprovedTuiDetail: (name) =>
      `${name}가 대화형 터미널에서 사용자 승인(true)을 받아 허용했습니다.`,
    blockToolChip: '{ block: true }',
    blockToolDetail: (name) =>
      `${name}가 { block: true, reason: "bash was not approved" }를 반환했습니다. 첫 번째 block을 만나면 후속 핸들러를 즉시 중단합니다.`,
    blockBashChip: '대체 { result } 반환',
    blockBashDetail: (name) =>
      `${name}가 완전한 { result }를 반환하여 로컬 shell 실행을 가로챘습니다. 첫 번째 반환 결과가 적용되며 후속 핸들러는 실행되지 않습니다.`,
    blockInputChip: '{ action: "handled" }',
    blockInputDetail: (name) =>
      `${name}가 handled를 반환하여 후속 핸들러와 모델 루프로의 전달을 중단했습니다.`,
    blockMessageChip: '역할 변경 거부됨 (차단 불가)',
    blockMessageDetail:
      'message_end는 동일 역할 교체만 지원하며 block은 지원하지 않습니다. role 변경을 시도하면 오류를 기록하고 계속 진행합니다.',
    throwToolChip: 'throw Error (Fail-Closed)',
    throwToolDetail: (name) =>
      `${name}가 예외를 발생시켰습니다. emitToolCall에 try가 없으므로(runner.ts:1242) 예외가 오류 리스너를 거치지 않고 _beforeToolCall → agent-loop.ts:769로 직접 전파됩니다!`,
    throwBashChip: '보고 후 재발생 (Fail-Closed)',
    throwBashDetail: (name) =>
      `${name}가 예외를 발생시켰습니다. emitUserBash는 먼저 오류 리스너에 보고한 뒤 다시 예외를 던지며(runner.ts:1285) 절대 로컬 실행으로 폴백하지 않습니다!`,
    throwOtherChip: '기록 후 건너뜀 (Fail-Open)',
    throwOtherDetail: (name) =>
      `${name}가 예외를 발생시켰습니다. 러너가 오류 리스너에 { extensionPath, event, error, stack }을 보고한 뒤 다음 핸들러를 계속 실행합니다 (runner.ts:1104).`,
    verdictSilentPrintConfirm:
      'UI 없음 무음 차단 함정: print / json 모드에서는 ctx.hasUI === false이므로 noOpUIContext가 ctx.ui.confirm()을 즉시 false로 반환합니다! 권한 확장이 먼저 ctx.hasUI를 확인하지 않으면 보호된 모든 도구가 아무 안내 없이 거부됩니다.',
    verdictFailClosedToolCall:
      'Fail-Closed 예외 #1 (tool_call): runner.ts:1242에 try가 없어 예외가 오류 리스너를 거치지 않고 그대로 전달되며, agent-loop.ts:769에서 isError: true 도구 결과로 변환되어 execute()를 건너뜁니다!',
    verdictFailClosedUserBash:
      'Fail-Closed 예외 #2 (user_bash): runner.ts:1285가 먼저 오류 리스너에 보고한 뒤 예외를 다시 던지므로 TUI/RPC는 절대 로컬 shell 실행으로 폴백하지 않습니다!',
    verdictFailOpen: (event) =>
      `Fail-Open 기본 규칙 (나머지 39개 이벤트): ${event} 핸들러에서 예외가 발생하면 ExtensionRunner가 { extensionPath, event, error, stack }을 보고한 뒤 해당 핸들러를 건너뛰고 후속 핸들러와 메인 흐름을 계속 실행합니다 (runner.ts:1104).`,
    verdictBlockedToolCall: (blockReason) =>
      `execute() 차단됨: 에이전트 루프가 { block: true, reason: "${blockReason}" }을 일반 실패 도구 결과(isError: true)로 변환하며 모델이 해당 reason을 읽게 됩니다 (생략 시 기본값 "Tool execution was blocked").`,
    verdictMutatedToolCall:
      'Schema 재검증 생략 경고: validateToolArguments()는 tool_call 디스패치 전에 이미 완료되었으므로 핸들러가 event.input을 제자리에서 수정해도 TypeBox 검증이 다시 실행되지 않으며(types.ts:1211), 수정된 인자가 그대로 execute()로 전달됩니다!',
    verdictAllowed:
      'Ext A → Ext B가 순차적으로 완료되었고 차단 신호가 없습니다. 대상 작업이 정상적으로 계속 실행됩니다.',
    formatStage4Code: ({ event, executeRuns, mutated, blockReason, reportedToErrorListener }) => {
      if (event === 'tool_call') {
        return executeRuns
          ? `beforeToolCall → 허용 → execute(toolCallId, ${mutated ? 'mutatedInput /* TypeBox 재검증 없음! */' : 'validatedArgs'})\n결과: 정상 ToolResult 반환`
          : `createErrorToolResult("${blockReason}")\nisError: true · execute() 건너뜀 · errorListener ${
              reportedToErrorListener ? '기록됨' : '미호출 (runner.ts:1242 try 없음)'
            }`
      }
      if (event === 'user_bash') {
        return executeRuns
          ? `emitUserBash → ${mutated ? '핸들러가 반환한 { operations }로 실행' : '로컬 executeBash() 실행'}`
          : `emitUserBash → 차단 / 예외 재발생 (${blockReason}) · 로컬 bash로 폴백하지 않음`
      }
      return `emit("${event}") → ${
        executeRuns
          ? '메인 흐름 계속 (예외 발생 핸들러는 errorListener에 보고 후 건너뜀)'
          : `조기 종료 (${blockReason})`
      }`
    },
  },
}
