import type { SiteLocale } from '../../lib/i18n'

export type InputKind = 'plain' | 'ext-cmd' | 'skill' | 'template' | 'input-handled'
export type StreamingBehavior = 'none' | 'steer' | 'followUp'
export type GateStatus = 'passed' | 'stopped' | 'error' | 'skipped' | 'deferred'
export type PresetKey = 'ext-streaming' | 'compaction-first' | 'skill-order' | 'settled-defer'

export interface InputSample {
  readonly raw: string
  readonly expanded: string
  readonly tag: string
}

export interface PiPromptGatesCopy {
  readonly presetsLabel: string
  readonly presetsToolbarAria: string
  readonly presets: Record<PresetKey, string>
  readonly inputKindLabel: string
  readonly inputKindAria: string
  readonly inputKindOptions: Record<InputKind, string>
  readonly switches: {
    readonly isStreamingAria: string
    readonly streamingBehaviorAria: string
    readonly manualCompactionAria: string
    readonly inAgentSettledAria: string
    readonly inAgentSettledLabel: string
  }
  readonly cards: {
    readonly dispositionTitle: string
    readonly deferredAtEntry: string
    readonly stoppedAtGate: (gate: number) => string
    readonly diffTitle: string
    readonly gate3SeenLabel: string
    readonly gate4ExpandedLabel: string
  }
  readonly entryGuard: {
    readonly activeChip: string
    readonly inactiveChip: string
    readonly title: string
    readonly description: string
  }
  readonly ladderAria: string
  readonly statusLabels: Record<GateStatus, string>
  readonly samples: Record<InputKind, InputSample>
  readonly evaluation: {
    readonly settledSummary: string
    readonly settledDetailLine: string
    readonly extCmdSummary: string
    readonly extCmdDetailLine: string
    readonly compactionSummary: string
    readonly inputHandledSummary: string
    readonly inputHandledDetailLine: string
    readonly streamingSteerSummary: string
    readonly streamingFollowUpSummary: string
    readonly streamingNoneSummary: string
    readonly expansionNoteSkill: (raw: string) => string
    readonly expansionNoteTemplate: (raw: string) => string
    readonly startedSummary: string
  }
  readonly gates: {
    readonly g1Title: string
    readonly g1Detail: string
    readonly g1NoteExtCmd: string
    readonly g2Title: string
    readonly g2Detail: string
    readonly g2NoteStopped: string
    readonly g3Title: string
    readonly g3Detail: string
    readonly g3NoteRaw: (raw: string) => string
    readonly g3NoteHandled: string
    readonly g4Title: string
    readonly g4Detail: string
    readonly g4NoteSkill: string
    readonly g4NoteTemplate: string
    readonly g5Title: string
    readonly g5Detail: string
    readonly g5Outcome: string
    readonly g5NoteNone: string
    readonly g5NoteQueued: (behavior: Exclude<StreamingBehavior, 'none'>) => string
    readonly g6Title: string
    readonly g6Detail: string
    readonly g7Title: string
    readonly g7Detail: string
    readonly g8Title: string
    readonly g8Detail: string
    readonly g9Title: string
    readonly g9Detail: string
    readonly g9NoteStarted: string
    readonly g10Title: string
    readonly g10Detail: string
    readonly g10NoteStarted: string
  }
}

export const PI_PROMPT_GATES_COPY: Record<SiteLocale, PiPromptGatesCopy> = {
  en: {
    presetsLabel: 'Quick presets',
    presetsToolbarAria: 'Preflight gate quick-test presets',
    presets: {
      'ext-streaming': 'Demo: extension command while streaming',
      'compaction-first': 'Demo: compaction throws before streaming',
      'skill-order': 'Demo: input hook before skill expansion',
      'settled-defer': 'Demo: deferred inside agent_settled',
    },
    inputKindLabel: 'Input kind',
    inputKindAria: 'Select input kind',
    inputKindOptions: {
      plain: 'Plain text',
      'ext-cmd': '/ext-cmd extension command',
      skill: '/skill:foo',
      template: '/template prompt template',
      'input-handled': 'input hook returns handled',
    },
    switches: {
      isStreamingAria: 'Toggle streaming state isStreaming',
      streamingBehaviorAria: 'Streaming queue policy streamingBehavior',
      manualCompactionAria: 'Toggle manual compaction state manualCompactionInProgress',
      inAgentSettledAria: 'Simulate calling inside agent_settled callback',
      inAgentSettledLabel: 'Inside agent_settled callback',
    },
    cards: {
      dispositionTitle: 'PROMPT DISPOSITION',
      deferredAtEntry: 'Deferred at entry (:1955)',
      stoppedAtGate: (gate) => `Stopped at Gate ${gate}`,
      diffTitle: 'Input text at Gate 3 vs Gate 4',
      gate3SeenLabel: 'Seen by Gate 3 input hook',
      gate4ExpandedLabel: 'After Gate 4 expansion',
    },
    entryGuard: {
      activeChip: 'Deferred',
      inactiveChip: 'Proceeds',
      title: 'Entry guard · Currently firing agent_settled listeners? (:1955)',
      description:
        'If true, queues this call for deferral and reruns it after all listeners return, without throwing a streaming error.',
    },
    ladderAria: 'prompt() 10-gate preflight ladder',
    statusLabels: {
      passed: 'Passed',
      stopped: 'Matched',
      error: 'Thrown',
      deferred: 'Deferred',
      skipped: 'Skipped',
    },
    samples: {
      plain: {
        raw: 'Help me check src/core/agent-session.ts',
        expanded: 'Help me check src/core/agent-session.ts',
        tag: 'Plain user prompt',
      },
      'ext-cmd': {
        raw: '/ext-cmd status',
        expanded: '(Did not enter expansion; executed directly by the extension command handler)',
        tag: 'Extension slash command',
      },
      skill: {
        raw: '/skill:foo review the current diff',
        expanded: '<skill name="foo">…skill body…</skill>\nreview the current diff',
        tag: 'Skill invocation',
      },
      template: {
        raw: '/template review-pr #104',
        expanded: 'Check every edge case of PR #104 against the code review checklist…',
        tag: 'Prompt template',
      },
      'input-handled': {
        raw: 'Trigger extension shortcut command',
        expanded: '(input hook returned { action: "handled" }, short-circuit exit)',
        tag: 'Intercepted by input hook',
      },
    },
    evaluation: {
      settledSummary:
        'Calling prompt() while agent_settled listeners are running immediately defers preflight until all listeners return (CA/src/core/agent-session.ts:1955), returning PromptDisposition: "deferred" instead of throwing on current streaming or state flags.',
      settledDetailLine:
        'deferred · Waiting for agent_settled listener queue to drain before re-entering the 10 gates',
      extCmdSummary:
        'Gate 1 runs before manual compaction (Gate 2) and the streaming check (Gate 5): even while the agent is streaming or manually compacting, a matching /ext-cmd runs immediately and returns "handled". Note that steer()/followUp() do not allow queueing extension commands.',
      extCmdDetailLine: 'Executed extension command handler · Skipped streaming & compaction gates',
      compactionSummary:
        'Gate 2 runs before the streaming queue check (Gate 5): even if streamingBehavior: "steer" or "followUp" is passed, an active manual compaction throws Cannot submit a prompt while compaction is in progress… first instead of queueing.',
      inputHandledSummary:
        'Gate 3 runs the extension input event before skill/template expansion (CA/src/core/agent-session.ts:1978). Once a handler returns { action: "handled" }, prompt() exits immediately with "handled" and skips all remaining 7 gates.',
      inputHandledDetailLine: 'Extension input hook returned handled · Short-circuit exit',
      streamingSteerSummary:
        'Gate 5 sees the agent is streaming with streamingBehavior set to "steer": the text after the input hook and skill/template expansion enters the agent.steer() queue and returns "queued", waiting for the current tool batch to finish before injecting into the next turn.',
      streamingFollowUpSummary:
        'Gate 5 sees the agent is streaming with streamingBehavior set to "followUp": the expanded text enters the agent.followUp() queue and returns "queued", waiting until the current run becomes completely idle.',
      streamingNoneSummary:
        'Gate 5 sees the agent is streaming while the caller omitted streamingBehavior (none), so it throws immediately. Clients must explicitly specify steer or followUp for any prompt() that may arrive mid-run.',
      expansionNoteSkill: (raw) =>
        `Key order: Gate 3's input hook sees the raw text "${raw}" first, and expansion into the skill body happens only at Gate 4. `,
      expansionNoteTemplate: (raw) =>
        `Key order: Gate 3's input hook sees the raw text "${raw}" first, and template expansion happens only at Gate 4. `,
      startedSummary:
        'Passed all 10 preflight gates in order: Gate 9 (before_agent_start) runs before Gate 10 (image normalization), so a handler that switches models also governs image scaling config; finally _runAgentPrompt() runs and returns "started".',
    },
    gates: {
      g1Title: '1 · text starts with / and matches an extension command',
      g1Detail: 'Run extension command handler (before compaction & streaming checks)',
      g1NoteExtCmd: 'Matched /ext-cmd; runs immediately even while streaming or compacting',
      g2Title: '2 · manualCompactionInProgress is active',
      g2Detail: 'Reject normal prompt submissions while manual compaction is running',
      g2NoteStopped: 'Throws before Gate 5; does not enter steer/followUp queue',
      g3Title: '3 · Extension input event (:1978)',
      g3Detail: 'continue · transform text/images · handled',
      g3NoteRaw: (raw) => `Received raw text "${raw}" (not yet expanded)`,
      g3NoteHandled: 'Extension handler returned handled; short-circuit return',
      g4Title: '4 · Expand /skill:name, then prompt templates',
      g4Detail: 'Rewrites prompt text in place without early exit',
      g4NoteSkill: 'Expanded /skill:foo into the skill instruction body',
      g4NoteTemplate: 'Expanded /template into the full template prompt',
      g5Title: '5 · Agent is currently streaming (isStreaming)',
      g5Detail: 'steer → agent.steer; followUp → agent.followUp',
      g5Outcome: '"queued" or throw when streamingBehavior is missing',
      g5NoteNone: 'No streamingBehavior provided; throwing error',
      g5NoteQueued: (behavior) => `Enqueued to ${behavior}`,
      g6Title: '6 · Flush deferred bash & custom messages',
      g6Detail: 'Prevents !cmd entries from landing between a tool call and its tool result',
      g7Title: '7 · Model selected and credentials configured',
      g7Detail: 'Validates active model and provider auth/OAuth state',
      g8Title: '8 · _checkCompaction(last assistant, false)',
      g8Detail: 'Checks threshold before sending prompt to decide whether to auto-compact first',
      g9Title: '9 · Extension before_agent_start (:2045)',
      g9Detail: 'Mutate systemPromptOptions · inject messages · override system prompt',
      g9NoteStarted: 'Runs before image normalization; switching models also updates scaling parameters',
      g10Title: '10 · Normalize images · build message array',
      g10Detail: '[prompt patch?, user, nextTurn messages, extension messages]',
      g10NoteStarted: 'First item includes prompt patch only when system prompt sections changed',
    },
  },
  'zh-CN': {
    presetsLabel: '快速验证',
    presetsToolbarAria: '预检闸门快捷验证场景',
    presets: {
      'ext-streaming': '演示：流式期运行扩展命令',
      'compaction-first': '演示：压缩期早于流式抛错',
      'skill-order': '演示：input 早于技能展开',
      'settled-defer': '演示：settled 回调内推迟',
    },
    inputKindLabel: '输入类型',
    inputKindAria: '输入类型选择',
    inputKindOptions: {
      plain: '普通文本',
      'ext-cmd': '/ext-cmd 扩展命令',
      skill: '/skill:foo',
      template: '/template 模板',
      'input-handled': 'input 钩子返回 handled',
    },
    switches: {
      isStreamingAria: '启用流式输出状态 isStreaming',
      streamingBehaviorAria: '流式排队策略 streamingBehavior',
      manualCompactionAria: '启用手动压缩状态 manualCompactionInProgress',
      inAgentSettledAria: '模拟在 agent_settled 回调内调用',
      inAgentSettledLabel: '在 agent_settled 回调内',
    },
    cards: {
      dispositionTitle: 'PROMPT DISPOSITION 调度结果',
      deferredAtEntry: '入口推迟 (:1955)',
      stoppedAtGate: (gate) => `停在闸门 ${gate}`,
      diffTitle: '输入文本在闸门 3 vs 闸门 4 的形态',
      gate3SeenLabel: '闸门 3 input 钩子所见',
      gate4ExpandedLabel: '闸门 4 展开后',
    },
    entryGuard: {
      activeChip: '命中推迟',
      inactiveChip: '直接进入',
      title: '入口守卫 · 是否正在触发 agent_settled 监听器 (:1955)',
      description: '若为 true，将本次调用入队延迟并在监听器返回后重新运行，不抛出流式异常。',
    },
    ladderAria: 'prompt() 十闸门预检阶梯',
    statusLabels: {
      passed: '通过',
      stopped: '命中返回',
      error: '抛错中止',
      deferred: '已推迟',
      skipped: '未执行',
    },
    samples: {
      plain: {
        raw: '帮我检查 src/core/agent-session.ts',
        expanded: '帮我检查 src/core/agent-session.ts',
        tag: '普通用户提示',
      },
      'ext-cmd': {
        raw: '/ext-cmd status',
        expanded: '（未进入展开阶段，已由扩展命令处理器直接执行）',
        tag: '扩展斜杠命令',
      },
      skill: {
        raw: '/skill:foo 审查当前变更',
        expanded: '<skill name="foo">…技能正文…</skill>\n审查当前变更',
        tag: '技能调用',
      },
      template: {
        raw: '/template review-pr #104',
        expanded: '请按代码审查清单逐项核对 PR #104 的边界条件…',
        tag: '提示词模板',
      },
      'input-handled': {
        raw: '触发扩展快捷键指令',
        expanded: '（input 钩子返回 { action: "handled" }，短路退出）',
        tag: 'input 钩子截停',
      },
    },
    evaluation: {
      settledSummary:
        '在 agent_settled 监听器运行期间调用 prompt() 会立即推迟到所有监听器返回之后再执行预检（CA/src/core/agent-session.ts:1955），返回 PromptDisposition: "deferred"，不会因为当前流式或状态标记而直接抛错。',
      settledDetailLine: 'deferred · 等待 agent_settled 回调队列清空后再重入 10 闸门',
      extCmdSummary:
        '闸门 1 位于手动压缩（闸门 2）与流式检查（闸门 5）之前：即使智能体正在流式输出甚至正在手动压缩，匹配扩展命令的 /ext-cmd 仍立即运行并返回 "handled"。注意 steer()/followUp() 则不允许排队扩展命令。',
      extCmdDetailLine: '已执行扩展命令处理器 · 跳过流式与压缩闸门',
      compactionSummary:
        '闸门 2 在流式排队检查（闸门 5）之前运行：即便已传入 streamingBehavior: "steer" 或 "followUp"，手动压缩进行中仍会先抛出 Cannot submit a prompt while compaction is in progress…，不会排队。',
      inputHandledSummary:
        '闸门 3 的扩展 input 事件先于技能/模板展开运行（CA/src/core/agent-session.ts:1978）。处理器返回 { action: "handled" } 后立即结束并返回 "handled"，后续 7 道闸门全部跳过。',
      inputHandledDetailLine: '扩展 input 钩子返回 handled · 短路退出',
      streamingSteerSummary:
        '闸门 5 检测到智能体正在流式输出，且 streamingBehavior 为 "steer"：已完成 input 钩子与技能/模板展开的文本进入 agent.steer() 队列，返回 "queued"，等待当前工具批结束后插入下一轮。',
      streamingFollowUpSummary:
        '闸门 5 检测到智能体正在流式输出，且 streamingBehavior 为 "followUp"：展开后的文本进入 agent.followUp() 队列，返回 "queued"，等待当前运行完全空闲后再执行。',
      streamingNoneSummary:
        '闸门 5 检测到智能体正在流式输出，但调用方未传入 streamingBehavior（none）：直接抛出异常。客户端对任何可能在中途到达的 prompt() 都必须显式指定 steer 或 followUp。',
      expansionNoteSkill: (raw) =>
        `关键顺序：闸门 3 的 input 钩子先看到原始文本 "${raw}"，直到闸门 4 才展开为技能正文；`,
      expansionNoteTemplate: (raw) =>
        `关键顺序：闸门 3 的 input 钩子先看到原始文本 "${raw}"，直到闸门 4 才展开模板；`,
      startedSummary:
        '依次通过全部 10 道预检：闸门 9（before_agent_start）在闸门 10（图像规范化）之前运行，因此切换模型的处理器也能决定图像缩放配置；最终进入 _runAgentPrompt() 返回 "started"。',
    },
    gates: {
      g1Title: '1 · text 以 / 开头且匹配扩展命令',
      g1Detail: '执行扩展命令处理器（早于压缩与流式检查）',
      g1NoteExtCmd: '命中 /ext-cmd，即使正在流式或压缩也立即运行',
      g2Title: '2 · manualCompactionInProgress 手动压缩进行中',
      g2Detail: '拒绝在手动压缩期间提交普通提示',
      g2NoteStopped: '早于闸门 5 抛错，不进入 steer/followUp 队列',
      g3Title: '3 · 扩展 input 事件 (:1978)',
      g3Detail: 'continue · transform text/images · handled',
      g3NoteRaw: (raw) => `收到原始文本 "${raw}"（尚未展开）`,
      g3NoteHandled: '扩展处理器返回 handled，短路返回',
      g4Title: '4 · 展开 /skill:name，再展开提示词模板',
      g4Detail: '就地改写提示文本，不产生提前退出',
      g4NoteSkill: '已将 /skill:foo 展开为技能指令正文',
      g4NoteTemplate: '已将 /template 展开为完整模板提示词',
      g5Title: '5 · 智能体正在流式输出 (isStreaming)',
      g5Detail: 'steer → agent.steer；followUp → agent.followUp',
      g5Outcome: '"queued" 或缺少 streamingBehavior 时 throw',
      g5NoteNone: '未提供 streamingBehavior，抛出异常',
      g5NoteQueued: (behavior) => `已入队至 ${behavior}`,
      g6Title: '6 · 冲刷延迟的 bash 与自定义消息',
      g6Detail: '防止 !cmd 记录落入工具调用与工具结果之间',
      g7Title: '7 · 模型已选择且凭据已配置',
      g7Detail: '校验当前 model 与提供商 auth/OAuth 状态',
      g8Title: '8 · _checkCompaction(last assistant, false)',
      g8Detail: '发送提示前按阈值判断是否先执行自动压缩',
      g9Title: '9 · 扩展 before_agent_start (:2045)',
      g9Detail: '修改 systemPromptOptions · 注入消息 · 强制系统提示词',
      g9NoteStarted: '先于图像规范化运行，切模型会同步影响缩放参数',
      g10Title: '10 · 规范化图像 · 构造消息数组',
      g10Detail: '[prompt patch?, user, nextTurn messages, extension messages]',
      g10NoteStarted: '仅当系统提示词分节变更时，首条才含 prompt patch',
    },
  },
  ja: {
    presetsLabel: 'クイック検証',
    presetsToolbarAria: 'プリフライトゲートのクイック検証プリセット',
    presets: {
      'ext-streaming': 'デモ：ストリーミング中に拡張コマンド実行',
      'compaction-first': 'デモ：compaction がストリーミングより先に例外',
      'skill-order': 'デモ：input フックがスキル展開より先',
      'settled-defer': 'デモ：agent_settled コールバック内で延期',
    },
    inputKindLabel: '入力タイプ',
    inputKindAria: '入力タイプを選択',
    inputKindOptions: {
      plain: '通常テキスト',
      'ext-cmd': '/ext-cmd 拡張コマンド',
      skill: '/skill:foo',
      template: '/template テンプレート',
      'input-handled': 'input フックが handled を返す',
    },
    switches: {
      isStreamingAria: 'ストリーミング状態 isStreaming を切り替え',
      streamingBehaviorAria: 'ストリーミングキュー戦略 streamingBehavior',
      manualCompactionAria: '手動 compaction 状態 manualCompactionInProgress を切り替え',
      inAgentSettledAria: 'agent_settled コールバック内からの呼び出しをシミュレート',
      inAgentSettledLabel: 'agent_settled コールバック内',
    },
    cards: {
      dispositionTitle: 'PROMPT DISPOSITION 判定結果',
      deferredAtEntry: '入口で延期 (:1955)',
      stoppedAtGate: (gate) => `ゲート ${gate} で停止`,
      diffTitle: 'ゲート 3 vs ゲート 4 での入力テキスト',
      gate3SeenLabel: 'ゲート 3 input フックが受け取る値',
      gate4ExpandedLabel: 'ゲート 4 展開後',
    },
    entryGuard: {
      activeChip: '延期に一致',
      inactiveChip: 'そのまま通過',
      title: '入口ガード · agent_settled リスナー発火中か (:1955)',
      description:
        'true の場合、この呼び出しを遅延キューへ積んで全リスナー終了後に再実行し、ストリーミング例外は投げません。',
    },
    ladderAria: 'prompt() 10 ゲート・プリフライトラダー',
    statusLabels: {
      passed: '通過',
      stopped: '一致・終了',
      error: '例外で中断',
      deferred: '延期済み',
      skipped: '未実行',
    },
    samples: {
      plain: {
        raw: 'src/core/agent-session.ts を確認して',
        expanded: 'src/core/agent-session.ts を確認して',
        tag: '通常のユーザープロンプト',
      },
      'ext-cmd': {
        raw: '/ext-cmd status',
        expanded: '（展開フェーズに入らず、拡張コマンドハンドラで直接実行済み）',
        tag: '拡張スラッシュコマンド',
      },
      skill: {
        raw: '/skill:foo 現在の変更をレビュー',
        expanded: '<skill name="foo">…スキル本文…</skill>\n現在の変更をレビュー',
        tag: 'スキル呼び出し',
      },
      template: {
        raw: '/template review-pr #104',
        expanded: 'コードレビューチェックリストに沿って PR #104 のエッジケースを順次確認してください…',
        tag: 'プロンプトテンプレート',
      },
      'input-handled': {
        raw: '拡張ショートカットコマンドを実行',
        expanded: '（input フックが { action: "handled" } を返し、短絡終了）',
        tag: 'input フックで短絡',
      },
    },
    evaluation: {
      settledSummary:
        'agent_settled リスナー実行中に prompt() を呼び出すと、全リスナーの終了後までプリフライトを即座に延期し（CA/src/core/agent-session.ts:1955）、現在のストリーミング状態やフラグで即エラーを投げずに PromptDisposition: "deferred" を返します。',
      settledDetailLine:
        'deferred · agent_settled コールバックキューが空になってから 10 ゲートへ再突入',
      extCmdSummary:
        'ゲート 1 は手動 compaction（ゲート 2）やストリーミング検査（ゲート 5）より前に実行されます。エージェントがストリーミング中または手動 compaction 中でも、一致する拡張コマンド /ext-cmd は即座に実行されて "handled" を返します。なお steer()/followUp() では拡張コマンドをキュー投入できません。',
      extCmdDetailLine: '拡張コマンドハンドラを実行 · ストリーミング／compaction ゲートをスキップ',
      compactionSummary:
        'ゲート 2 はストリーミングキュー検査（ゲート 5）より前に実行されます。streamingBehavior: "steer" または "followUp" を指定していても、手動 compaction 実行中はキューに入らず先に Cannot submit a prompt while compaction is in progress… をスローします。',
      inputHandledSummary:
        'ゲート 3 の拡張 input イベントはスキル／テンプレート展開より前に実行されます（CA/src/core/agent-session.ts:1978）。ハンドラが { action: "handled" } を返すと即座に "handled" で終了し、残り 7 ゲートはすべてスキップされます。',
      inputHandledDetailLine: '拡張 input フックが handled を返却 · 短絡終了',
      streamingSteerSummary:
        'ゲート 5 でエージェントのストリーミング中と streamingBehavior: "steer" を検出：input フックとスキル／テンプレート展開を経たテキストが agent.steer() キューに入り、"queued" を返して現在のツールバッチ完了後の次ターンへ差し込まれます。',
      streamingFollowUpSummary:
        'ゲート 5 でエージェントのストリーミング中と streamingBehavior: "followUp" を検出：展開済みテキストが agent.followUp() キューに入り、"queued" を返して現在の実行が完全にアイドルになってから実行されます。',
      streamingNoneSummary:
        'ゲート 5 でストリーミング中を検出しましたが、呼び出し側が streamingBehavior を未指定（none）のため即座に例外をスローします。実行途中に到達し得る prompt() には必ず steer または followUp を明示してください。',
      expansionNoteSkill: (raw) =>
        `重要な順序：ゲート 3 の input フックは未展開のテキスト "${raw}" を先に受け取り、ゲート 4 で初めてスキル本文へ展開されます。`,
      expansionNoteTemplate: (raw) =>
        `重要な順序：ゲート 3 の input フックは未展開のテキスト "${raw}" を先に受け取り、ゲート 4 で初めてテンプレートが展開されます。`,
      startedSummary:
        '全 10 ゲートのプリフライトを順に通過：ゲート 9（before_agent_start）はゲート 10（画像正規化）より前に実行されるため、モデルを切り替えるハンドラも画像リサイズ設定を決定できます。最終的に _runAgentPrompt() へ進み "started" を返します。',
    },
    gates: {
      g1Title: '1 · text が / で始まり拡張コマンドに一致',
      g1Detail: '拡張コマンドハンドラを実行（compaction・ストリーミング検査より前）',
      g1NoteExtCmd: '/ext-cmd に一致：ストリーミング中や compaction 中でも即座に実行',
      g2Title: '2 · manualCompactionInProgress 手動 compaction 実行中',
      g2Detail: '手動 compaction 中の通常プロンプト送信を拒否',
      g2NoteStopped: 'ゲート 5 より前にスローされ、steer/followUp キューには入らない',
      g3Title: '3 · 拡張 input イベント (:1978)',
      g3Detail: 'continue · transform text/images · handled',
      g3NoteRaw: (raw) => `未展開のテキスト "${raw}" を受信`,
      g3NoteHandled: '拡張ハンドラが handled を返却し短絡リターン',
      g4Title: '4 · /skill:name を展開し、続けてプロンプトテンプレートを展開',
      g4Detail: 'プロンプト文字列をその場で書き換え（早期終了なし）',
      g4NoteSkill: '/skill:foo をスキル指示本文に展開済み',
      g4NoteTemplate: '/template を完全なテンプレートプロンプトに展開済み',
      g5Title: '5 · エージェントがストリーミング中 (isStreaming)',
      g5Detail: 'steer → agent.steer / followUp → agent.followUp',
      g5Outcome: '"queued"、または streamingBehavior 未指定時は throw',
      g5NoteNone: 'streamingBehavior が未指定のため例外をスロー',
      g5NoteQueued: (behavior) => `${behavior} キューへ投入済み`,
      g6Title: '6 · 遅延された bash・カスタムメッセージをフラッシュ',
      g6Detail: '!cmd 記録がツール呼び出しとツール結果の間に挟まるのを防止',
      g7Title: '7 · モデル選択済み・認証情報設定済み',
      g7Detail: '現在の model とプロバイダの auth/OAuth 状態を検証',
      g8Title: '8 · _checkCompaction(last assistant, false)',
      g8Detail: 'プロンプト送信前にしきい値を確認し、自動 compaction を先行実行するか判定',
      g9Title: '9 · 拡張 before_agent_start (:2045)',
      g9Detail: 'systemPromptOptions 変更 · メッセージ注入 · システムプロンプト上書き',
      g9NoteStarted: '画像正規化より前に実行され、モデル切替がリサイズ設定にも反映される',
      g10Title: '10 · 画像を正規化 · メッセージ配列を構築',
      g10Detail: '[prompt patch?, user, nextTurn messages, extension messages]',
      g10NoteStarted: 'システムプロンプトのセクションが変化したときのみ先頭に prompt patch を含む',
    },
  },
  ko: {
    presetsLabel: '빠른 검증',
    presetsToolbarAria: '사전 검사 게이트 빠른 검증 프리셋',
    presets: {
      'ext-streaming': '데모: 스트리밍 중 확장 명령 실행',
      'compaction-first': '데모: compaction이 스트리밍보다 먼저 예외 발생',
      'skill-order': '데모: input 훅이 스킬 확장보다 먼저 실행',
      'settled-defer': '데모: agent_settled 콜백 내부에서 연기',
    },
    inputKindLabel: '입력 유형',
    inputKindAria: '입력 유형 선택',
    inputKindOptions: {
      plain: '일반 텍스트',
      'ext-cmd': '/ext-cmd 확장 명령',
      skill: '/skill:foo',
      template: '/template 템플릿',
      'input-handled': 'input 훅이 handled 반환',
    },
    switches: {
      isStreamingAria: '스트리밍 상태 isStreaming 전환',
      streamingBehaviorAria: '스트리밍 큐 정책 streamingBehavior',
      manualCompactionAria: '수동 compaction 상태 manualCompactionInProgress 전환',
      inAgentSettledAria: 'agent_settled 콜백 내부 호출 시뮬레이션',
      inAgentSettledLabel: 'agent_settled 콜백 내부',
    },
    cards: {
      dispositionTitle: 'PROMPT DISPOSITION 처리 결과',
      deferredAtEntry: '진입부 연기 (:1955)',
      stoppedAtGate: (gate) => `게이트 ${gate}에서 정지`,
      diffTitle: '게이트 3 vs 게이트 4 입력 텍스트 형태',
      gate3SeenLabel: '게이트 3 input 훅이 받는 값',
      gate4ExpandedLabel: '게이트 4 확장 후',
    },
    entryGuard: {
      activeChip: '연기 적용',
      inactiveChip: '바로 진입',
      title: '진입 가드 · agent_settled 리스너 실행 중인지 확인 (:1955)',
      description:
        'true이면 이번 호출을 지연 큐에 넣고 모든 리스너가 반환된 뒤 재실행하며, 스트리밍 예외를 던지지 않습니다.',
    },
    ladderAria: 'prompt() 10단계 사전 검사 게이트 목록',
    statusLabels: {
      passed: '통과',
      stopped: '일치 반환',
      error: '예외 중단',
      deferred: '연기됨',
      skipped: '미실행',
    },
    samples: {
      plain: {
        raw: 'src/core/agent-session.ts를 확인해 줘',
        expanded: 'src/core/agent-session.ts를 확인해 줘',
        tag: '일반 사용자 프롬프트',
      },
      'ext-cmd': {
        raw: '/ext-cmd status',
        expanded: '(확장 단계에 진입하지 않고 확장 명령 핸들러가 직접 실행함)',
        tag: '확장 슬래시 명령',
      },
      skill: {
        raw: '/skill:foo 현재 변경 사항 리뷰',
        expanded: '<skill name="foo">…스킬 본문…</skill>\n현재 변경 사항 리뷰',
        tag: '스킬 호출',
      },
      template: {
        raw: '/template review-pr #104',
        expanded: '코드 리뷰 체크리스트에 따라 PR #104의 경계 조건을 항목별로 확인해 주세요…',
        tag: '프롬프트 템플릿',
      },
      'input-handled': {
        raw: '확장 단축키 명령 트리거',
        expanded: '(input 훅이 { action: "handled" }를 반환해 단락 종료함)',
        tag: 'input 훅에서 가로챔',
      },
    },
    evaluation: {
      settledSummary:
        'agent_settled 리스너 실행 중에 prompt()를 호출하면 모든 리스너가 반환된 이후로 사전 검사를 즉시 연기하며(CA/src/core/agent-session.ts:1955), 현재 스트리밍이나 상태 플래그 때문에 바로 예외를 던지지 않고 PromptDisposition: "deferred"를 반환합니다.',
      settledDetailLine: 'deferred · agent_settled 콜백 큐가 비워진 뒤 10개 게이트로 재진입',
      extCmdSummary:
        '게이트 1은 수동 compaction(게이트 2)과 스트리밍 검사(게이트 5)보다 먼저 실행됩니다. 에이전트가 스트리밍 중이거나 수동 compaction 중이어도 일치하는 /ext-cmd 확장 명령은 즉시 실행되어 "handled"를 반환합니다. 단, steer()/followUp()은 확장 명령 큐잉을 허용하지 않습니다.',
      extCmdDetailLine: '확장 명령 핸들러 실행됨 · 스트리밍 및 compaction 게이트 건너뜀',
      compactionSummary:
        '게이트 2는 스트리밍 큐 검사(게이트 5)보다 먼저 실행됩니다. streamingBehavior: "steer" 또는 "followUp"을 전달했더라도 수동 compaction이 진행 중이면 큐에 넣지 않고 먼저 Cannot submit a prompt while compaction is in progress… 예외를 던집니다.',
      inputHandledSummary:
        '게이트 3의 확장 input 이벤트는 스킬/템플릿 확장보다 먼저 실행됩니다(CA/src/core/agent-session.ts:1978). 핸들러가 { action: "handled" }를 반환하면 즉시 "handled"로 종료되며 남은 7개 게이트는 모두 건너뜁니다.',
      inputHandledDetailLine: '확장 input 훅이 handled 반환 · 단락 종료',
      streamingSteerSummary:
        '게이트 5가 에이전트 스트리밍 중이며 streamingBehavior가 "steer"임을 감지합니다. input 훅과 스킬/템플릿 확장을 마친 텍스트가 agent.steer() 큐에 들어가고 "queued"를 반환하며, 현재 도구 배치가 끝난 뒤 다음 턴에 삽입됩니다.',
      streamingFollowUpSummary:
        '게이트 5가 에이전트 스트리밍 중이며 streamingBehavior가 "followUp"임을 감지합니다. 확장된 텍스트가 agent.followUp() 큐에 들어가고 "queued"를 반환하며, 현재 실행이 완전히 유휴 상태가 된 뒤 실행됩니다.',
      streamingNoneSummary:
        '게이트 5가 스트리밍 중임을 감지했지만 호출자가 streamingBehavior를 지정하지 않아(none) 즉시 예외를 던집니다. 클라이언트는 실행 도중 도착할 수 있는 모든 prompt()에 steer 또는 followUp을 명시해야 합니다.',
      expansionNoteSkill: (raw) =>
        `핵심 순서: 게이트 3의 input 훅이 먼저 원본 텍스트 "${raw}"를 보고, 게이트 4에 도달해서야 스킬 본문으로 확장됩니다. `,
      expansionNoteTemplate: (raw) =>
        `핵심 순서: 게이트 3의 input 훅이 먼저 원본 텍스트 "${raw}"를 보고, 게이트 4에 도달해서야 템플릿이 확장됩니다. `,
      startedSummary:
        '10개 사전 검사 게이트를 순서대로 모두 통과했습니다. 게이트 9(before_agent_start)가 게이트 10(이미지 정규화)보다 먼저 실행되므로 모델을 전환하는 핸들러도 이미지 스케일링 설정을 결정할 수 있으며, 최종적으로 _runAgentPrompt()에 진입해 "started"를 반환합니다.',
    },
    gates: {
      g1Title: '1 · text가 /로 시작하며 확장 명령과 일치',
      g1Detail: '확장 명령 핸들러 실행 (compaction 및 스트리밍 검사보다 먼저)',
      g1NoteExtCmd: '/ext-cmd 일치: 스트리밍 중이거나 compaction 중이어도 즉시 실행',
      g2Title: '2 · manualCompactionInProgress 수동 compaction 진행 중',
      g2Detail: '수동 compaction 도중 일반 프롬프트 제출 거부',
      g2NoteStopped: '게이트 5보다 먼저 예외 발생, steer/followUp 큐에 진입하지 않음',
      g3Title: '3 · 확장 input 이벤트 (:1978)',
      g3Detail: 'continue · transform text/images · handled',
      g3NoteRaw: (raw) => `원본 텍스트 "${raw}" 수신 (아직 확장 전)`,
      g3NoteHandled: '확장 핸들러가 handled를 반환하여 단락 반환',
      g4Title: '4 · /skill:name 확장 후 프롬프트 템플릿 확장',
      g4Detail: '프롬프트 텍스트를 제자리에서 치환하며 조기 종료 없음',
      g4NoteSkill: '/skill:foo를 스킬 지시 본문으로 확장함',
      g4NoteTemplate: '/template을 전체 템플릿 프롬프트로 확장함',
      g5Title: '5 · 에이전트가 스트리밍 중 (isStreaming)',
      g5Detail: 'steer → agent.steer; followUp → agent.followUp',
      g5Outcome: '"queued" 또는 streamingBehavior 누락 시 throw',
      g5NoteNone: 'streamingBehavior 미지정으로 예외 발생',
      g5NoteQueued: (behavior) => `${behavior} 큐에 추가됨`,
      g6Title: '6 · 지연된 bash 및 커스텀 메시지 플러시',
      g6Detail: '!cmd 기록이 도구 호출과 도구 결과 사이에 끼어드는 것을 방지',
      g7Title: '7 · 모델 선택 및 자격 증명 구성 확인',
      g7Detail: '현재 model과 프로바이더 auth/OAuth 상태 검증',
      g8Title: '8 · _checkCompaction(last assistant, false)',
      g8Detail: '프롬프트 전송 전 임계값을 확인해 자동 compaction 선행 여부를 판단',
      g9Title: '9 · 확장 before_agent_start (:2045)',
      g9Detail: 'systemPromptOptions 수정 · 메시지 주입 · 시스템 프롬프트 강제 지정',
      g9NoteStarted: '이미지 정규화보다 먼저 실행되므로 모델 전환이 스케일링 파라미터에도 반영됨',
      g10Title: '10 · 이미지 정규화 · 메시지 배열 구성',
      g10Detail: '[prompt patch?, user, nextTurn messages, extension messages]',
      g10NoteStarted: '시스템 프롬프트 섹션이 변경된 경우에만 첫 항목에 prompt patch가 포함됨',
    },
  },
}
