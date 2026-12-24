import type { SiteLocale } from '../../lib/i18n'

export type TaskStateName = 'pending' | 'running' | 'waiting' | 'completing' | 'terminal'
export type CommitTargetKind = 'terminal' | 'waiting'
export type PresetId =
  | 'doc-only'
  | 'checkpoint-then-throw'
  | 'terminal-then-throw'
  | 'close-no-outcome'

export const STATE_ORDER: readonly TaskStateName[] = [
  'pending',
  'running',
  'waiting',
  'completing',
  'terminal',
]

export interface StateMetaCopy {
  readonly label: string
  readonly group: string
}

export interface DurableTaskStepCheckCopy {
  readonly presetsLabel: string
  readonly presetsToolbarAria: string
  readonly presets: Record<PresetId, string>
  readonly checkboxes: {
    readonly checkpointChanged: string
    readonly wroteSideData: string
    readonly committedWaitOrTerminal: string
    readonly phaseThrew: string
    readonly abortRequested: string
    readonly harnessClosing: string
    readonly hasLiveChildren: string
  }
  readonly commitTargetLabel: string
  readonly commitTargetAria: string
  readonly commitTargetOptions: Record<CommitTargetKind, string>
  readonly statesCardHeading: string
  readonly abortFlagChip: string
  readonly liveChildrenChip: string
  readonly landingBadge: string
  readonly persistedOutcomeLabel: string
  readonly rulesCardHeading: string
  readonly ruleStatus: {
    readonly winner: string
    readonly shadowed: string
    readonly unmatched: string
  }
  readonly states: Record<TaskStateName, StateMetaCopy>
  readonly rules: {
    readonly r1Title: string
    readonly r1Condition: string
    readonly r1Action: string
    readonly r2Title: string
    readonly r2Action: string
    readonly r3Title: string
    readonly r3Action: string
    readonly r4Title: string
    readonly r4ActionWithChildren: string
    readonly r4ActionTerminal: string
    readonly r5Title: string
    readonly r5Action: string
    readonly r6Title: string
    readonly r6Condition: string
    readonly r6ActionWithChildren: string
    readonly r6ActionTerminal: string
  }
  readonly evaluation: {
    readonly rule1WaitingOutcome: string
    readonly rule1WaitingSummary: (phaseThrew: boolean) => string
    readonly rule1TerminalSummary: (phaseThrew: boolean, hasLiveChildren: boolean) => string
    readonly rule2ReopenNote: string
    readonly rule2Outcome: string
    readonly rule2Summary: string
    readonly rule3ReopenNoteWithChildren: string
    readonly rule3ReopenNoteDirect: string
    readonly rule3Outcome: string
    readonly rule3Summary: (hasLiveChildren: boolean) => string
    readonly rule4Summary: (checkpointChanged: boolean, hasLiveChildren: boolean) => string
    readonly rule5Outcome: string
    readonly rule5Summary: string
    readonly rule6Summary: (wroteSideData: boolean, hasLiveChildren: boolean) => string
  }
}

export const DURABLE_TASK_STEP_CHECK_COPY: Record<SiteLocale, DurableTaskStepCheckCopy> = {
  en: {
    presetsLabel: 'Classic traps',
    presetsToolbarAria: 'Task step-check classic trap presets',
    presets: {
      'doc-only': 'Doc write without checkpoint change → faulted',
      'checkpoint-then-throw': 'Checkpoint updated then throws → Rule 4 wins',
      'terminal-then-throw': 'Commit terminal then throws → Rule 1 preserves outcome',
      'close-no-outcome': 'close() preserves state with no outcome',
    },
    checkboxes: {
      checkpointChanged: 'Updated checkpoint JSON',
      wroteSideData: 'Wrote entry / doc / memo',
      committedWaitOrTerminal: 'Committed waiting / terminal',
      phaseThrew: 'Phase threw an error',
      abortRequested: 'abortRequested is set',
      harnessClosing: 'Harness.close() is active',
      hasLiveChildren: 'Has live child tasks',
    },
    commitTargetLabel: 'Rule 1 commit target',
    commitTargetAria: 'Non-running state committed by the phase',
    commitTargetOptions: {
      terminal: 'Commit terminal (completed)',
      waiting: 'Commit waiting (await children)',
    },
    statesCardHeading: 'Five Task States (D.5.1 · Landing state after a RUNNING phase returns)',
    abortFlagChip: 'Flag: abortRequested = true (not a state)',
    liveChildrenChip: 'Live children > 0',
    landingBadge: 'Post-check state',
    persistedOutcomeLabel: 'Persisted outcome',
    rulesCardHeading: 'Six-Rule Step-Check Precedence Table (D.5.2 · First match from top wins)',
    ruleStatus: {
      winner: '★ First match',
      shadowed: 'True, shadowed',
      unmatched: 'Not matched',
    },
    states: {
      pending: { label: 'Queued to run', group: 'Live' },
      running: { label: 'Executing phase', group: 'Live' },
      waiting: { label: 'Awaiting children', group: 'Live' },
      completing: { label: 'Holding outcome · awaiting children', group: 'Has outcome' },
      terminal: { label: 'Final receipt', group: 'Has outcome' },
    },
    rules: {
      r1Title: 'Already committed terminal / completing / waiting',
      r1Condition: 'Record is no longer running',
      r1Action: 'End the invocation and write nothing further (preserve the committed outcome or wait state)',
      r2Title: 'Harness is closing (close() active)',
      r2Action: 'End the invocation; preserve checkpoint and abort flag for the next process, never write an outcome',
      r3Title: 'Task has abort flag set (abortRequested)',
      r3Action: 'Stop this run; once all live child work finishes, start a separate abort handler invocation',
      r4Title: 'Phase threw an uncaught error',
      r4ActionWithChildren: 'Write faulted outcome, staged in completing because live child tasks remain',
      r4ActionTerminal: 'Write terminal · faulted (plain JSON { message })',
      r5Title: 'Checkpoint JSON changed (ignoring key order)',
      r5Action: 'Stay running and execute the next phase (or hand off to a newly loaded task definition)',
      r6Title: 'Checkpoint unchanged (no durable progress)',
      r6Condition: 'Default fallback (writing entry / doc / memo does not count as progress)',
      r6ActionWithChildren: 'Write faulted (no durable progress), staged in completing while children are live',
      r6ActionTerminal: 'Write terminal · faulted (returned without durable progress)',
    },
    evaluation: {
      rule1WaitingOutcome: 'No outcome (waiting for child tasks to finish)',
      rule1WaitingSummary: (phaseThrew) =>
        `Matched Rule 1: The phase already committed waiting, so the step check ends the invocation immediately without writing anything further${phaseThrew ? ' (even if it subsequently threw before returning, the committed state is never overwritten)' : ''}.`,
      rule1TerminalSummary: (phaseThrew, hasLiveChildren) =>
        `Matched Rule 1: The phase already committed a terminal outcome, so ${phaseThrew ? 'the subsequent throw is ignored and the outcome stays intact (any later commit is rejected with Task N is terminal)' : 'the step check ends the invocation immediately'}.${hasLiveChildren ? ' Because live child tasks remain, the outcome is staged in completing until child work finishes and then moves to terminal.' : ''}`,
      rule2ReopenNote: 'close() preserves checkpoint; next open() sets pending',
      rule2Outcome: 'No outcome (closing never writes an outcome)',
      rule2Summary:
        'Matched Rule 2: Harness.close() takes precedence over abort flags, thrown errors, and progress checks! Both the current checkpoint and abortRequested flag are preserved verbatim with no outcome written, so the next process can reopen and resume from pending.',
      rule3ReopenNoteWithChildren: 'Wait for children to settle, then start abort run',
      rule3ReopenNoteDirect: 'Next start enters the abort handler directly',
      rule3Outcome: 'No outcome (awaiting abort handler to commit aborted)',
      rule3Summary: (hasLiveChildren) =>
        `Matched Rule 3: abortRequested is a persisted flag on a live record (not a sixth state). The invocation stops as soon as the current phase returns; ${hasLiveChildren ? 'once all live child tasks finish, ' : ''}the scheduler starts a separate run for the abort handler (or finishes as orphaned if no matching code is loaded).`,
      rule4Summary: (checkpointChanged, hasLiveChildren) =>
        `Matched Rule 4: The phase threw an error${checkpointChanged ? ' — even though it committed a new checkpoint first, Rule 4 still wins ahead of Rule 5!' : '.'} The Harness writes faulted${hasLiveChildren ? ', but because live child tasks remain, it stages the outcome in completing until child work terminates' : ' and ends the task'}.`,
      rule5Outcome: 'No outcome (proceeding to the next phase)',
      rule5Summary:
        'Matched Rule 5: The checkpoint JSON changed (ignoring key order), satisfying the durable progress requirement; the same invocation continues directly into the next phase (or hands off to a hot-reloaded definition).',
      rule6Summary: (wroteSideData, hasLiveChildren) =>
        `Matched Rule 6: The checkpoint JSON is identical to before the phase started! ${wroteSideData ? 'Even though the phase wrote entry / doc / memo data, none of those count as task progress. ' : ''}To prevent an infinite loop of re-running the same phase across restarts, the Harness forces faulted${hasLiveChildren ? ' (staged in completing because live child tasks remain)' : ''}.`,
    },
  },
  'zh-CN': {
    presetsLabel: '经典陷阱',
    presetsToolbarAria: '任务步检经典陷阱预设栏',
    presets: {
      'doc-only': '只写文档未改 checkpoint → faulted',
      'checkpoint-then-throw': '改完 checkpoint 后抛错 → 规则4胜出',
      'terminal-then-throw': '提交 terminal 后抛错 → 规则1保留结果',
      'close-no-outcome': 'close() 保留状态无 outcome',
    },
    checkboxes: {
      checkpointChanged: '修改了 checkpoint JSON',
      wroteSideData: '写入了 entry/doc/memo',
      committedWaitOrTerminal: '提交了 waiting/terminal',
      phaseThrew: '抛出异常',
      abortRequested: '已置 abortRequested',
      harnessClosing: 'Harness.close() 生效',
      hasLiveChildren: '仍有活跃子任务',
    },
    commitTargetLabel: '规则 1 提交目标',
    commitTargetAria: '阶段已提交的非运行状态类型',
    commitTargetOptions: {
      terminal: '提交 terminal (completed)',
      waiting: '提交 waiting (等子任务)',
    },
    statesCardHeading: '五种任务状态（D.5.1 · RUNNING 阶段返回后落点）',
    abortFlagChip: '标志位：abortRequested = true（非状态）',
    liveChildrenChip: '活跃子任务 > 0',
    landingBadge: '步检后落点',
    persistedOutcomeLabel: '持久结果',
    rulesCardHeading: '六条步检优先级表（D.5.2 · 自上而下首条命中生效）',
    ruleStatus: {
      winner: '★ 首条命中',
      shadowed: '条件成立但已短路',
      unmatched: '未命中',
    },
    states: {
      pending: { label: '排队待运行', group: '存活' },
      running: { label: '正在执行', group: '存活' },
      waiting: { label: '等待子任务', group: '存活' },
      completing: { label: '结果暂存·等子项', group: '持有结果' },
      terminal: { label: '终态回执', group: '持有结果' },
    },
    rules: {
      r1Title: '已提交 terminal / completing / waiting',
      r1Condition: '记录已不再是 running',
      r1Action: '结束调用实例，不再写入任何内容（保留原结果或等待状态）',
      r2Title: 'Harness 正在关闭（close() 生效）',
      r2Action: '结束调用实例；保留检查点与中止标记给下一进程，绝不写 outcome',
      r3Title: '任务带有中止标记（abortRequested）',
      r3Action: '停止本次运行；待活跃子工作全部结束后，单独启动 abort 处理函数',
      r4Title: '阶段抛出未捕获异常',
      r4ActionWithChildren: '写入 faulted 结果，因存在活跃子任务暂存为 completing',
      r4ActionTerminal: '写入 terminal · faulted（纯 JSON { message }）',
      r5Title: '检查点 JSON 发生变化（忽略键序）',
      r5Action: '保持 running，继续执行下一阶段（或交接给新加载的任务定义）',
      r6Title: '检查点未变（无持久化进展）',
      r6Condition: '默认兜底（写 entry / doc / memo 均不算进展）',
      r6ActionWithChildren: '写入 faulted（no durable progress），因子任务存活暂存为 completing',
      r6ActionTerminal: '写入 terminal · faulted（returned without durable progress）',
    },
    evaluation: {
      rule1WaitingOutcome: '无 outcome（等待子任务完成）',
      rule1WaitingSummary: (phaseThrew) =>
        `命中规则 1：阶段已提交 waiting，步检立即停止调用，不再写入任何内容${phaseThrew ? '（即便返回前随后抛错，也不会覆盖已提交状态）' : ''}。`,
      rule1TerminalSummary: (phaseThrew, hasLiveChildren) =>
        `命中规则 1：阶段已提交 terminal 结果，因此${phaseThrew ? '后续抛错被忽略，结果完整保留（任何后续提交均以 Task N is terminal 拒绝）' : '步检直接结束调用实例'}。${hasLiveChildren ? '因仍有活跃子任务，结果暂存为 completing，待子工作结束后转为 terminal。' : ''}`,
      rule2ReopenNote: 'close() 保留检查点，下次 open() 设为 pending',
      rule2Outcome: '无 outcome（关闭绝不写入结果）',
      rule2Summary:
        '命中规则 2：Harness.close() 优先级高于中止标记、异常与进展检查！当前检查点与 abortRequested 标记原样保留，绝不写 outcome，供下一个进程 reopen 后以 pending 恢复。',
      rule3ReopenNoteWithChildren: '先等子任务收尾，再启动 abort 运行',
      rule3ReopenNoteDirect: '下一次启动直接进入 abort 处理函数',
      rule3Outcome: '无 outcome（待 abort 处理函数提交 aborted）',
      rule3Summary: (hasLiveChildren) =>
        `命中规则 3：abortRequested 是存活记录上的持久化标志（而非第六种状态）。当前阶段返回后立即停止调用；${hasLiveChildren ? '等所有活跃子任务结束后，' : ''}由调度器另起一次运行执行 abort 处理函数（若无匹配代码则以 orphaned 结束）。`,
      rule4Summary: (checkpointChanged, hasLiveChildren) =>
        `命中规则 4：阶段抛错${checkpointChanged ? '——即便它先提交了新检查点，规则 4 仍在规则 5 之前胜出！' : '。'}Harness 写入 faulted${hasLiveChildren ? '，但因存在活跃子任务，先暂存为 completing 等待子工作终止' : '并结束任务'}。`,
      rule5Outcome: '无 outcome（继续执行下一阶段）',
      rule5Summary:
        '命中规则 5：检查点 JSON（忽略键序）已发生改变，满足持久化进展要求；同一调用实例立即继续执行下一阶段（或交接给已热重载的新定义）。',
      rule6Summary: (wroteSideData, hasLiveChildren) =>
        `命中规则 6：检查点 JSON 与阶段开始前完全相等！${wroteSideData ? '即使阶段写入了 entry / doc / memo，它们都不算任务进展，' : ''}为防止重启后无限重跑同一阶段，Harness 强制写入 faulted${hasLiveChildren ? '（因有活跃子任务暂存为 completing）' : ''}。`,
    },
  },
  ja: {
    presetsLabel: 'よくある落とし穴',
    presetsToolbarAria: 'タスクステップチェックの代表的な落とし穴プリセット',
    presets: {
      'doc-only': 'ドキュメント書込のみで checkpoint 未変更 → faulted',
      'checkpoint-then-throw': 'checkpoint 更新後に例外送出 → ルール 4 が勝つ',
      'terminal-then-throw': 'terminal コミット後に例外送出 → ルール 1 が結果を保持',
      'close-no-outcome': 'close() は状態を保持し outcome を書かない',
    },
    checkboxes: {
      checkpointChanged: 'checkpoint JSON を変更した',
      wroteSideData: 'entry / doc / memo に書き込んだ',
      committedWaitOrTerminal: 'waiting / terminal をコミットした',
      phaseThrew: '例外を送出した',
      abortRequested: 'abortRequested が立っている',
      harnessClosing: 'Harness.close() が有効',
      hasLiveChildren: 'アクティブな子タスクが残っている',
    },
    commitTargetLabel: 'ルール 1 コミット先',
    commitTargetAria: 'フェーズがコミットした非 running 状態の種別',
    commitTargetOptions: {
      terminal: 'terminal をコミット (completed)',
      waiting: 'waiting をコミット (子タスク待機)',
    },
    statesCardHeading: '5 つのタスク状態（D.5.1 · RUNNING フェーズ終了後の遷移先）',
    abortFlagChip: 'フラグ：abortRequested = true（状態ではない）',
    liveChildrenChip: 'アクティブな子タスク > 0',
    landingBadge: 'チェック後の遷移先',
    persistedOutcomeLabel: '永続化される結果',
    rulesCardHeading: '6 つのステップチェック優先度表（D.5.2 · 上から最初に一致したルールを適用）',
    ruleStatus: {
      winner: '★ 最初に一致',
      shadowed: '条件成立（短絡済み）',
      unmatched: '不一致',
    },
    states: {
      pending: { label: '実行待ち', group: '生存中' },
      running: { label: 'フェーズ実行中', group: '生存中' },
      waiting: { label: '子タスク待機中', group: '生存中' },
      completing: { label: '結果保留・子完了待ち', group: '結果保持' },
      terminal: { label: '終端確定', group: '結果保持' },
    },
    rules: {
      r1Title: 'terminal / completing / waiting をコミット済み',
      r1Condition: 'レコードがすでに running ではない',
      r1Action: '呼び出しインスタンスを終了し、何も追加書き込みしない（元の結果または待機状態を保持）',
      r2Title: 'Harness が終了中（close() が有効）',
      r2Action: '呼び出しインスタンスを終了し、チェックポイントと中止フラグを次のプロセスへ引き継ぐ（outcome は絶対に書かない）',
      r3Title: 'タスクに中止フラグがある（abortRequested）',
      r3Action: '今回の実行を停止し、アクティブな子処理がすべて完了した後に abort ハンドラを別実行で起動する',
      r4Title: 'フェーズが未捕捉の例外を送出した',
      r4ActionWithChildren: 'faulted 結果を書き込み、アクティブな子タスクが残っているため completing として保留する',
      r4ActionTerminal: 'terminal · faulted を書き込む（プレーン JSON { message }）',
      r5Title: 'チェックポイント JSON が変化した（キー順序は無視）',
      r5Action: 'running のまま次のフェーズへ続行する（または新たに読み込まれたタスク定義へ引き継ぐ）',
      r6Title: 'チェックポイント未変更（永続的な進捗なし）',
      r6Condition: 'デフォルトのフォールバック（entry / doc / memo の書込は進捗に含めない）',
      r6ActionWithChildren: 'faulted（no durable progress）を書き込み、子タスクが生存中のため completing として保留する',
      r6ActionTerminal: 'terminal · faulted を書き込む（returned without durable progress）',
    },
    evaluation: {
      rule1WaitingOutcome: 'outcome なし（子タスクの完了待ち）',
      rule1WaitingSummary: (phaseThrew) =>
        `ルール 1 に一致：フェーズはすでに waiting をコミット済みのため、ステップチェックは即座に呼び出しを終了し追加書き込みを行いません${phaseThrew ? '（返却前に続いて例外を送出しても、確定済み状態は上書きされません）' : ''}。`,
      rule1TerminalSummary: (phaseThrew, hasLiveChildren) =>
        `ルール 1 に一致：フェーズはすでに terminal 結果をコミット済みのため、${phaseThrew ? '後続の例外は無視され結果がそのまま保持されます（以降のコミット試行はすべて Task N is terminal で拒否されます）' : 'ステップチェックはそのまま呼び出しインスタンスを終了します'}。${hasLiveChildren ? 'アクティブな子タスクが残っているため結果は completing として保留され、子処理の終了後に terminal へ移行します。' : ''}`,
      rule2ReopenNote: 'close() はチェックポイントを保持し、次回 open() で pending に戻す',
      rule2Outcome: 'outcome なし（close 時に結果は絶対に書き込まない）',
      rule2Summary:
        'ルール 2 に一致：Harness.close() は中止フラグ・例外・進捗チェックよりも優先されます。現在のチェックポイントと abortRequested フラグはそのまま保持され outcome は一切書き込まれず、次のプロセスが reopen 後に pending として再開できます。',
      rule3ReopenNoteWithChildren: '子タスクの終了を待ってから abort 実行を開始',
      rule3ReopenNoteDirect: '次回の起動で直接 abort ハンドラへ入る',
      rule3Outcome: 'outcome なし（abort ハンドラによる aborted コミット待ち）',
      rule3Summary: (hasLiveChildren) =>
        `ルール 3 に一致：abortRequested は生存レコード上の永続フラグであり、6 番目の状態ではありません。現在のフェーズ終了後に即座に呼び出しを停止し、${hasLiveChildren ? 'すべてのアクティブな子タスクが完了した後に、' : ''}スケジューラが別実行として abort ハンドラを起動します（一致するコードがなければ orphaned で終了します）。`,
      rule4Summary: (checkpointChanged, hasLiveChildren) =>
        `ルール 4 に一致：フェーズが例外を送出しました${checkpointChanged ? '。先に新しいチェックポイントをコミットしていても、ルール 4 がルール 5 より前に優先されます。' : '。'}Harness は faulted を書き込み${hasLiveChildren ? 'ますが、アクティブな子タスクが残っているため、子処理が終了するまで completing として保留します' : '、タスクを終了します'}。`,
      rule5Outcome: 'outcome なし（次のフェーズへ続行）',
      rule5Summary:
        'ルール 5 に一致：チェックポイント JSON（キー順序を除く）が変化し、永続的進捗の要件を満たしました。同一の呼び出しインスタンスのまま次のフェーズへ即座に進みます（ホットリロード済みの新定義へ引き継ぐ場合もあります）。',
      rule6Summary: (wroteSideData, hasLiveChildren) =>
        `ルール 6 に一致：チェックポイント JSON がフェーズ開始前と完全に一致しています。${wroteSideData ? 'フェーズが entry / doc / memo を書き込んでいても、それらはタスクの進捗とはみなされません。' : ''}再起動後に同一フェーズを無限に再実行するのを防ぐため、Harness は強制的に faulted を書き込みます${hasLiveChildren ? '（アクティブな子タスクが残っているため completing として保留）' : ''}。`,
    },
  },
  ko: {
    presetsLabel: '대표 함정',
    presetsToolbarAria: '태스크 스텝 체크 대표 함정 프리셋',
    presets: {
      'doc-only': '문서만 기록하고 checkpoint 미변경 → faulted',
      'checkpoint-then-throw': 'checkpoint 갱신 후 예외 발생 → 규칙 4 우선',
      'terminal-then-throw': 'terminal 커밋 후 예외 발생 → 규칙 1이 결과 보존',
      'close-no-outcome': 'close()는 상태를 보존하고 outcome 미기록',
    },
    checkboxes: {
      checkpointChanged: 'checkpoint JSON 변경함',
      wroteSideData: 'entry / doc / memo 기록함',
      committedWaitOrTerminal: 'waiting / terminal 커밋함',
      phaseThrew: '예외 발생함',
      abortRequested: 'abortRequested 설정됨',
      harnessClosing: 'Harness.close() 활성',
      hasLiveChildren: '활성 하위 태스크 남아 있음',
    },
    commitTargetLabel: '규칙 1 커밋 대상',
    commitTargetAria: '단계가 커밋한 비-running 상태 유형',
    commitTargetOptions: {
      terminal: 'terminal 커밋 (completed)',
      waiting: 'waiting 커밋 (하위 태스크 대기)',
    },
    statesCardHeading: '5가지 태스크 상태 (D.5.1 · RUNNING 단계 반환 후 전이 위치)',
    abortFlagChip: '플래그: abortRequested = true (상태 아님)',
    liveChildrenChip: '활성 하위 태스크 > 0',
    landingBadge: '스텝 체크 후 상태',
    persistedOutcomeLabel: '영구 결과',
    rulesCardHeading: '6가지 스텝 체크 우선순위 표 (D.5.2 · 위에서 첫 번째로 일치하는 규칙 적용)',
    ruleStatus: {
      winner: '★ 첫 일치 적용',
      shadowed: '조건 충족 · 단락됨',
      unmatched: '미일치',
    },
    states: {
      pending: { label: '실행 대기 중', group: '활성' },
      running: { label: '실행 중', group: '활성' },
      waiting: { label: '하위 태스크 대기', group: '활성' },
      completing: { label: '결과 보류 · 하위 대기', group: '결과 보유' },
      terminal: { label: '최종 종료', group: '결과 보유' },
    },
    rules: {
      r1Title: '이미 terminal / completing / waiting 커밋됨',
      r1Condition: '레코드가 더 이상 running이 아님',
      r1Action: '호출 인스턴스를 종료하고 추가 기록 없음 (기존 결과 또는 대기 상태 보존)',
      r2Title: 'Harness 종료 중 (close() 활성)',
      r2Action: '호출 인스턴스를 종료하고 체크포인트와 중단 플래그를 다음 프로세스용으로 보존하며 outcome은 절대 기록하지 않음',
      r3Title: '태스크에 중단 플래그 설정됨 (abortRequested)',
      r3Action: '이번 실행을 중지하고 활성 하위 작업이 모두 끝난 뒤 별도의 abort 핸들러를 실행함',
      r4Title: '단계에서 미처리 예외 발생',
      r4ActionWithChildren: 'faulted 결과를 기록하되 활성 하위 태스크가 있어 completing 상태로 보류',
      r4ActionTerminal: 'terminal · faulted 기록 (순수 JSON { message })',
      r5Title: '체크포인트 JSON이 변경됨 (키 순서 무시)',
      r5Action: 'running을 유지하며 다음 단계를 계속 실행 (또는 새로 로드된 태스크 정의로 인계)',
      r6Title: '체크포인트 미변경 (영구 진행 없음)',
      r6Condition: '기본 폴백 (entry / doc / memo 기록은 진행으로 인정되지 않음)',
      r6ActionWithChildren: 'faulted (no durable progress) 기록, 하위 태스크가 살아 있어 completing으로 보류',
      r6ActionTerminal: 'terminal · faulted 기록 (returned without durable progress)',
    },
    evaluation: {
      rule1WaitingOutcome: 'outcome 없음 (하위 태스크 완료 대기 중)',
      rule1WaitingSummary: (phaseThrew) =>
        `규칙 1 일치: 단계가 이미 waiting을 커밋했으므로 스텝 체크는 추가 기록 없이 호출을 즉시 종료합니다${phaseThrew ? ' (반환 직전에 이어서 예외를 던져도 이미 커밋된 상태는 덮어쓰이지 않습니다)' : ''}.`,
      rule1TerminalSummary: (phaseThrew, hasLiveChildren) =>
        `규칙 1 일치: 단계가 이미 terminal 결과를 커밋했으므로 ${phaseThrew ? '이후 예외는 무시되고 결과는 온전히 보존됩니다 (후속 커밋 시도는 모두 Task N is terminal 오류로 거부됩니다)' : '스텝 체크가 호출 인스턴스를 즉시 종료합니다'}.${hasLiveChildren ? ' 활성 하위 태스크가 남아 있으므로 결과는 completing으로 보류되었다가 하위 작업이 끝나면 terminal로 전환됩니다.' : ''}`,
      rule2ReopenNote: 'close()가 체크포인트를 보존하며 다음 open() 시 pending으로 설정',
      rule2Outcome: 'outcome 없음 (종료 시 결과를 절대 기록하지 않음)',
      rule2Summary:
        '규칙 2 일치: Harness.close()는 중단 플래그, 예외, 진행 체크보다 우선합니다! 현재 체크포인트와 abortRequested 플래그는 그대로 보존되고 outcome은 기록되지 않아, 다음 프로세스가 reopen 후 pending 상태에서 이어서 복구할 수 있습니다.',
      rule3ReopenNoteWithChildren: '하위 태스크 마무리를 기다린 뒤 abort 실행 시작',
      rule3ReopenNoteDirect: '다음 시작 시 곧바로 abort 핸들러 진입',
      rule3Outcome: 'outcome 없음 (abort 핸들러가 aborted를 커밋할 때까지 대기)',
      rule3Summary: (hasLiveChildren) =>
        `규칙 3 일치: abortRequested는 활성 레코드에 저장되는 영구 플래그이며 여섯 번째 상태가 아닙니다. 현재 단계가 반환되면 호출을 즉시 중지하고, ${hasLiveChildren ? '모든 활성 하위 태스크가 끝난 뒤 ' : ''}스케줄러가 별도 실행을 띄워 abort 핸들러를 실행합니다 (일치하는 코드가 없으면 orphaned로 종료됩니다).`,
      rule4Summary: (checkpointChanged, hasLiveChildren) =>
        `규칙 4 일치: 단계에서 예외가 발생했습니다${checkpointChanged ? ' — 먼저 새 체크포인트를 커밋했더라도 규칙 4가 규칙 5보다 먼저 우선합니다!' : '.'} Harness는 faulted를 기록${hasLiveChildren ? '하되 활성 하위 태스크가 남아 있으므로 하위 작업이 끝날 때까지 completing으로 보류합니다' : '하고 태스크를 종료합니다'}.`,
      rule5Outcome: 'outcome 없음 (다음 단계 계속 실행)',
      rule5Summary:
        '규칙 5 일치: 체크포인트 JSON(키 순서 무시)이 변경되어 영구 진행 조건을 충족했습니다. 동일한 호출 인스턴스가 곧바로 다음 단계를 이어서 실행합니다 (핫 리로드된 새 정의로 인계될 수도 있습니다).',
      rule6Summary: (wroteSideData, hasLiveChildren) =>
        `규칙 6 일치: 체크포인트 JSON이 단계 시작 전과 완전히 동일합니다! ${wroteSideData ? '단계가 entry / doc / memo를 기록했더라도 이는 태스크 진행으로 인정되지 않습니다. ' : ''}재시작 후 같은 단계를 무한히 재실행하는 일을 막기 위해 Harness가 강제로 faulted를 기록합니다${hasLiveChildren ? ' (활성 하위 태스크가 남아 있어 completing으로 보류됨)' : ''}.`,
    },
  },
}
