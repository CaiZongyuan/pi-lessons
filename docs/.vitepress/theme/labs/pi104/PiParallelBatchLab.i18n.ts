import type { SiteLocale } from '../../lib/i18n'

export type ExecMode = 'parallel' | 'sequential'

export interface PiParallelBatchLabCopy {
  readonly presetsGroupAria: string
  readonly whatIfLabel: string
  readonly presetDefault: string
  readonly presetBlockB: string
  readonly presetBSeq: string
  readonly presetOnlyATerm: string
  readonly presetAllTerm: string
  readonly presetReset: string
  readonly toolExecutionLabel: string
  readonly execModeAria: string
  readonly execModeParallel: string
  readonly execModeSequential: string
  readonly blockBLabel: string
  readonly bSequentialAria: string
  readonly bSequentialLabel: string
  readonly terminateFlagLabel: string
  readonly terminateModeAria: string
  readonly termNone: string
  readonly termOnlyA: string
  readonly termAll: string
  readonly waterfallCardAria: string
  readonly waterfallHeading: string
  readonly effectiveModeChip: (mode: ExecMode) => string
  readonly totalWallTimeChip: (totalMs: number) => string
  readonly waterfallAria: string
  readonly colPhaseTool: string
  readonly colAttr: string
  readonly colTimelineAria: string
  readonly prepSpanLabel: (id: string, tool: string) => string
  readonly execSpanLabel: (id: string, execMs: number) => string
  readonly tagBlocked: string
  readonly tagSerialPrep: string
  readonly tagPrep: string
  readonly tagSourceOrder: string
  readonly commitLabelParallel: string
  readonly commitLabelSequential: string
  readonly reasonBlockedParallel: string
  readonly reasonParallelDone: (execMs: number) => string
  readonly reasonBlockedSequential: string
  readonly reasonSequentialDone: (timeMs: number) => string
  readonly termSet: string
  readonly termUnset: string
  readonly termBlockedNoTerminate: string
  readonly bannerDowngraded: (totalMs: number) => string
  readonly bannerBlockedParallel: string
  readonly bannerOnlyATerm: string
  readonly bannerAllTerm: string
  readonly bannerSequential: (totalMs: number) => string
  readonly bannerDefaultParallel: (totalMs: number) => string
  readonly formatBarLabel: (label: string, start: string, duration: string) => string
  readonly arrivalCardAria: string
  readonly arrivalHeading: string
  readonly transcriptCardAria: string
  readonly transcriptHeading: string
  readonly transcriptBlockedDesc: string
  readonly transcriptNormalDesc: (pos: number) => string
  readonly terminateCardAria: string
  readonly terminateHeading: string
  readonly terminateChipEarlyEnd: string
  readonly terminateChipContinue: string
  readonly toolChip: (id: string) => string
}

export const PI_PARALLEL_BATCH_LAB_COPY: Record<SiteLocale, PiParallelBatchLabCopy> = {
  en: {
    presetsGroupAria: 'Parallel tool batch scenario presets',
    whatIfLabel: 'What if…?',
    presetDefault: 'Default parallel B→C→A',
    presetBlockB: 'Block B during preflight',
    presetBSeq: 'B declares sequential (downgrade batch)',
    presetOnlyATerm: 'Only A sets terminate',
    presetAllTerm: 'All set terminate (early exit)',
    presetReset: 'Reset batch state',
    toolExecutionLabel: 'toolExecution config',
    execModeAria: 'Select batch tool execution mode',
    execModeParallel: 'parallel (default)',
    execModeSequential: 'sequential',
    blockBLabel: 'B blocked by tool_call',
    bSequentialAria: 'B declares executionMode sequential',
    bSequentialLabel: 'B declares executionMode: sequential',
    terminateFlagLabel: 'terminate flag',
    terminateModeAria: 'Select tool result terminate flag',
    termNone: 'No terminate',
    termOnlyA: 'A only',
    termAll: 'All tools',
    waterfallCardAria: 'Batch tool execution waterfall timeline',
    waterfallHeading: 'Three-Tool Timing Waterfall (A: 40ms · B: 5ms · C: 20ms)',
    effectiveModeChip: (mode) => `Effective mode: ${mode}`,
    totalWallTimeChip: (totalMs) => `Total wall time: ${totalMs}ms`,
    waterfallAria: 'Preflight and concurrent execution timeline for tools A, B, and C',
    colPhaseTool: 'Phase / Tool',
    colAttr: 'Tag',
    colTimelineAria: 'Timeline',
    prepSpanLabel: (id, tool) => `Preflight ${id} (${tool})`,
    execSpanLabel: (id, execMs) => `Execute ${id} (${execMs}ms)`,
    tagBlocked: 'Blocked',
    tagSerialPrep: 'Serial preflight',
    tagPrep: 'Preflight',
    tagSourceOrder: 'Source order',
    commitLabelParallel: 'Write toolResult [A→B→C]',
    commitLabelSequential: 'turn_end toolResults=[A,B,C]',
    reasonBlockedParallel: 'Blocked by beforeToolCall during preflight; emits tool_execution_end immediately',
    reasonParallelDone: (execMs) => `Completed concurrently via Promise.all (${execMs}ms)`,
    reasonBlockedSequential: 'Blocked during sequential preflight; skips execute() and emits immediately',
    reasonSequentialDone: (timeMs) => `Completed sequentially one by one (t=${timeMs}ms)`,
    termSet: 'terminate: true',
    termUnset: 'Not set',
    termBlockedNoTerminate: 'Preflight-blocked error result (no terminate)',
    bannerDowngraded: (totalMs) =>
      `Whenever any tool in the batch (here B) declares executionMode: "sequential", executeToolCalls (:508) downgrades the entire batch to sequential execution (total wall time rises to ${totalMs}ms), so arrival order matches source order A → B → C.`,
    bannerBlockedParallel:
      'Preflight runs serially in source order: once B is blocked by tool_call, it emits tool_execution_end before Promise.all even starts, giving arrival order B (blocked) → C → A, while toolResult entries written to the transcript remain strictly A → B → C!',
    bannerOnlyATerm:
      'shouldTerminateToolBatch (:689) requires every finalized result in the batch to set terminate: true; when only A sets it, the batch does not terminate early and the loop requests the next model turn!',
    bannerAllTerm:
      'All three finalized results (A, B, C) carry terminate: true → shouldTerminateToolBatch returns true, writes toolResult [A→B→C], and ends the run immediately without another model call.',
    bannerSequential: (totalMs) =>
      `In sequential mode, each call finishes start → prepare → execute → finalize → tool_execution_end → toolResult before the next begins (total wall time ${totalMs}ms), so arrival order matches source order.`,
    bannerDefaultParallel: (totalMs) =>
      `Default parallel batch (total wall time ${totalMs}ms): after serial preflight, Promise.all runs tools concurrently; tool_execution_end arrives in completion order B(5ms) → C(20ms) → A(40ms), while toolResult entries written to the transcript strictly preserve source order A → B → C.`,
    formatBarLabel: (label, start, duration) => `${label}, starts at ${start}, duration ${duration}`,
    arrivalCardAria: 'tool_execution_end event arrival order',
    arrivalHeading: 'TOOL_EXECUTION_END ARRIVAL ORDER (LISTENER VIEW)',
    transcriptCardAria: 'toolResult order written to transcript',
    transcriptHeading: 'TOOLRESULT ORDER WRITTEN TO TRANSCRIPT (ALWAYS SOURCE ORDER)',
    transcriptBlockedDesc: 'isError: true · "Tool execution was blocked" (still in slot #2)',
    transcriptNormalDesc: (pos) =>
      `Written at position #${pos}, matching the original call order in the assistant message`,
    terminateCardAria: 'Batch early-termination evaluation',
    terminateHeading: 'SHOULDTERMINATETOOLBATCH CHECK (agent-loop.ts:689)',
    terminateChipEarlyEnd: 'End run early → agent_end',
    terminateChipContinue: 'Not all terminate → next turn',
    toolChip: (id) => `Tool ${id}`,
  },
  'zh-CN': {
    presetsGroupAria: '并发批量工具场景预设',
    whatIfLabel: '如果……会怎样？',
    presetDefault: '默认并发 B→C→A',
    presetBlockB: 'B 在预检被拦截',
    presetBSeq: 'B 声明 sequential 降级整批',
    presetOnlyATerm: '仅 A 设 terminate',
    presetAllTerm: '全批设 terminate 提前结束',
    presetReset: '重置批量状态',
    toolExecutionLabel: 'toolExecution 配置',
    execModeAria: '选择批量工具执行模式',
    execModeParallel: 'parallel（默认）',
    execModeSequential: 'sequential',
    blockBLabel: 'B 被 tool_call 拦截',
    bSequentialAria: 'B 声明 executionMode sequential',
    bSequentialLabel: 'B 声明 executionMode: sequential',
    terminateFlagLabel: 'terminate 标记',
    terminateModeAria: '选择工具结果 terminate 标记',
    termNone: '无终止标记',
    termOnlyA: '仅 A 设终止',
    termAll: '全部设终止',
    waterfallCardAria: '批量工具执行瀑布时间轴',
    waterfallHeading: '三工具时序瀑布（A: 40ms · B: 5ms · C: 20ms）',
    effectiveModeChip: (mode) => `实际模式：${mode}`,
    totalWallTimeChip: (totalMs) => `总墙钟耗时：${totalMs}ms`,
    waterfallAria: 'A B C 三工具预检与并发执行时间轴',
    colPhaseTool: '阶段 / 工具',
    colAttr: '属性',
    colTimelineAria: '时间轴',
    prepSpanLabel: (id, tool) => `预检 ${id} (${tool})`,
    execSpanLabel: (id, execMs) => `执行 ${id} (${execMs}ms)`,
    tagBlocked: '被拦截',
    tagSerialPrep: '串行预检',
    tagPrep: '预检',
    tagSourceOrder: '源码序',
    commitLabelParallel: '写入 toolResult [A→B→C]',
    commitLabelSequential: 'turn_end toolResults=[A,B,C]',
    reasonBlockedParallel: '预检期间被 beforeToolCall 阻断，立即发出 tool_execution_end',
    reasonParallelDone: (execMs) => `Promise.all 并发完成（耗时 ${execMs}ms）`,
    reasonBlockedSequential: '顺序模式预检拦截，跳过 execute() 立即发出',
    reasonSequentialDone: (timeMs) => `顺序模式逐个执行完成（t=${timeMs}ms）`,
    termSet: 'terminate: true',
    termUnset: '未设置',
    termBlockedNoTerminate: '预检阻断错误结果（无 terminate）',
    bannerDowngraded: (totalMs) =>
      `只要批内任一工具（此处 B）声明 executionMode: "sequential"，executeToolCalls (:508) 会将整批降级为顺序执行（总耗时升至 ${totalMs}ms），到达序与源码序同为 A → B → C。`,
    bannerBlockedParallel:
      '预检按源码序串行执行：B 被 tool_call 拦截后在 Promise.all 之前就立即发出 tool_execution_end，到达序为 B(预检拦截) → C → A，但写入 transcript 的 toolResult 仍严格为 A → B → C！',
    bannerOnlyATerm:
      'shouldTerminateToolBatch (:689) 要求批内「每一个」已最终确定的结果都设 terminate: true；仅 A 设置时，整批不会提前终止，循环仍继续请求下一轮模型！',
    bannerAllTerm:
      'A、B、C 三个最终结果全部携带 terminate: true → shouldTerminateToolBatch 返回 true，写入 toolResult [A→B→C] 后直接结束运行，不再发起下一轮模型调用。',
    bannerSequential: (totalMs) =>
      `顺序模式下每次调用跑完 start → prepare → execute → finalize → tool_execution_end → toolResult 后才开始下一个，总耗时 ${totalMs}ms，到达序与源码序一致。`,
    bannerDefaultParallel: (totalMs) =>
      `默认并发批量（总耗时 ${totalMs}ms）：串行预检后由 Promise.all 并发执行，tool_execution_end 按完成序 B(5ms) → C(20ms) → A(40ms) 到达，写入 transcript 的 toolResult 严格保持源码序 A → B → C。`,
    formatBarLabel: (label, start, duration) => `${label}，起始 ${start}，耗时 ${duration}`,
    arrivalCardAria: 'tool_execution_end 事件到达顺序',
    arrivalHeading: 'TOOL_EXECUTION_END 到达序（监听器视角）',
    transcriptCardAria: '写入 transcript 的 toolResult 顺序',
    transcriptHeading: '写入 TRANSCRIPT 的 TOOLRESULT 序（始终源码序）',
    transcriptBlockedDesc: 'isError: true · "Tool execution was blocked"（仍排在第 2 位）',
    transcriptNormalDesc: (pos) => `按助手消息中原始调用顺序第 ${pos} 位写入`,
    terminateCardAria: '批量提前终止判定',
    terminateHeading: 'SHOULDTERMINATETOOLBATCH 判定（agent-loop.ts:689）',
    terminateChipEarlyEnd: '提前结束运行 → agent_end',
    terminateChipContinue: '未全部设 terminate → 继续下一轮',
    toolChip: (id) => `工具 ${id}`,
  },
  ja: {
    presetsGroupAria: '並列ツールバッチのシナリオプリセット',
    whatIfLabel: 'もし……だったら？',
    presetDefault: 'デフォルト並列 B→C→A',
    presetBlockB: 'B をプリフライトでブロック',
    presetBSeq: 'B が sequential 宣言でバッチ全体を降格',
    presetOnlyATerm: 'A のみ terminate を設定',
    presetAllTerm: '全件 terminate で早期終了',
    presetReset: 'バッチ状態をリセット',
    toolExecutionLabel: 'toolExecution 設定',
    execModeAria: 'バッチツール実行モードを選択',
    execModeParallel: 'parallel（デフォルト）',
    execModeSequential: 'sequential',
    blockBLabel: 'B を tool_call でブロック',
    bSequentialAria: 'B が executionMode sequential を宣言',
    bSequentialLabel: 'B が executionMode: sequential を宣言',
    terminateFlagLabel: 'terminate フラグ',
    terminateModeAria: 'ツール結果の terminate フラグを選択',
    termNone: '指定なし',
    termOnlyA: 'A のみ終了',
    termAll: 'すべて終了',
    waterfallCardAria: 'バッチツール実行のウォーターフォールタイムライン',
    waterfallHeading: '3 ツール実行ウォーターフォール（A: 40ms・B: 5ms・C: 20ms）',
    effectiveModeChip: (mode) => `実効モード：${mode}`,
    totalWallTimeChip: (totalMs) => `総ウォール時間：${totalMs}ms`,
    waterfallAria: 'ツール A・B・C のプリフライトと並列実行タイムライン',
    colPhaseTool: 'フェーズ / ツール',
    colAttr: '種別',
    colTimelineAria: 'タイムライン',
    prepSpanLabel: (id, tool) => `プリフライト ${id} (${tool})`,
    execSpanLabel: (id, execMs) => `実行 ${id} (${execMs}ms)`,
    tagBlocked: 'ブロック',
    tagSerialPrep: '直列プリフライト',
    tagPrep: 'プリフライト',
    tagSourceOrder: 'ソース順',
    commitLabelParallel: 'toolResult 書き込み [A→B→C]',
    commitLabelSequential: 'turn_end toolResults=[A,B,C]',
    reasonBlockedParallel: 'プリフライト中に beforeToolCall でブロックされ、直ちに tool_execution_end を送出',
    reasonParallelDone: (execMs) => `Promise.all による並列実行完了（所要 ${execMs}ms）`,
    reasonBlockedSequential: '逐次モードのプリフライトでブロック、execute() をスキップして即時送出',
    reasonSequentialDone: (timeMs) => `逐次モードで順に実行完了（t=${timeMs}ms）`,
    termSet: 'terminate: true',
    termUnset: '未設定',
    termBlockedNoTerminate: 'プリフライトブロックのエラー結果（terminate なし）',
    bannerDowngraded: (totalMs) =>
      `バッチ内のいずれか 1 つでも（ここでは B）executionMode: "sequential" を宣言すると、executeToolCalls (:508) はバッチ全体を逐次実行へ降格します（総所要時間は ${totalMs}ms に増加）。到着順とソース順はともに A → B → C になります。`,
    bannerBlockedParallel:
      'プリフライトはソース順に直列実行されます。B が tool_call でブロックされると Promise.all の開始前に即座に tool_execution_end が送出され、到着順は B(ブロック) → C → A になりますが、transcript に書き込まれる toolResult は厳密に A → B → C のままです。',
    bannerOnlyATerm:
      'shouldTerminateToolBatch (:689) はバッチ内の確定済み結果「すべて」に terminate: true が設定されていることを要求します。A のみ設定してもバッチは早期終了せず、ループは次のモデルターンを要求し続けます。',
    bannerAllTerm:
      'A・B・C の確定済み結果すべてに terminate: true が付いているため、shouldTerminateToolBatch は true を返し、toolResult [A→B→C] を書き込んだ直後に次のモデル呼び出しを行わず実行を終了します。',
    bannerSequential: (totalMs) =>
      `逐次モードでは各呼び出しが start → prepare → execute → finalize → tool_execution_end → toolResult を完了してから次に進みます（総所要時間 ${totalMs}ms）。到着順とソース順は一致します。`,
    bannerDefaultParallel: (totalMs) =>
      `デフォルトの並列バッチ（総所要時間 ${totalMs}ms）：直列プリフライト後に Promise.all で並列実行され、tool_execution_end は完了順 B(5ms) → C(20ms) → A(40ms) で到着しますが、transcript に書き込まれる toolResult は厳密にソース順 A → B → C を保ちます。`,
    formatBarLabel: (label, start, duration) => `${label}、開始 ${start}、所要 ${duration}`,
    arrivalCardAria: 'tool_execution_end イベントの到着順',
    arrivalHeading: 'TOOL_EXECUTION_END 到着順（リスナー視点）',
    transcriptCardAria: 'transcript に書き込まれる toolResult の順序',
    transcriptHeading: 'TRANSCRIPT 書き込みの TOOLRESULT 順（常にソース順）',
    transcriptBlockedDesc: 'isError: true · "Tool execution was blocked"（2 番目の位置を維持）',
    transcriptNormalDesc: (pos) =>
      `アシスタントメッセージ内の元の呼び出し順どおり ${pos} 番目に書き込み`,
    terminateCardAria: 'バッチ早期終了の判定',
    terminateHeading: 'SHOULDTERMINATETOOLBATCH 判定（agent-loop.ts:689）',
    terminateChipEarlyEnd: '早期終了 → agent_end',
    terminateChipContinue: '全件 terminate ではない → 次ターンへ',
    toolChip: (id) => `ツール ${id}`,
  },
  ko: {
    presetsGroupAria: '병렬 도구 배치 시나리오 프리셋',
    whatIfLabel: '만약 ……라면?',
    presetDefault: '기본 병렬 B→C→A',
    presetBlockB: '사전 검사에서 B 차단',
    presetBSeq: 'B가 sequential 선언으로 배치 강등',
    presetOnlyATerm: 'A만 terminate 설정',
    presetAllTerm: '전체 terminate로 조기 종료',
    presetReset: '배치 상태 초기화',
    toolExecutionLabel: 'toolExecution 설정',
    execModeAria: '배치 도구 실행 모드 선택',
    execModeParallel: 'parallel(기본값)',
    execModeSequential: 'sequential',
    blockBLabel: 'B가 tool_call에 의해 차단됨',
    bSequentialAria: 'B가 executionMode sequential 선언',
    bSequentialLabel: 'B가 executionMode: sequential 선언',
    terminateFlagLabel: 'terminate 플래그',
    terminateModeAria: '도구 결과 terminate 플래그 선택',
    termNone: '종료 플래그 없음',
    termOnlyA: 'A만 종료',
    termAll: '모두 종료',
    waterfallCardAria: '배치 도구 실행 워터폴 타임라인',
    waterfallHeading: '3개 도구 타이밍 워터폴 (A: 40ms · B: 5ms · C: 20ms)',
    effectiveModeChip: (mode) => `실제 모드: ${mode}`,
    totalWallTimeChip: (totalMs) => `총 경과 시간: ${totalMs}ms`,
    waterfallAria: '도구 A, B, C 사전 검사 및 병렬 실행 타임라인',
    colPhaseTool: '단계 / 도구',
    colAttr: '속성',
    colTimelineAria: '타임라인',
    prepSpanLabel: (id, tool) => `사전 검사 ${id} (${tool})`,
    execSpanLabel: (id, execMs) => `실행 ${id} (${execMs}ms)`,
    tagBlocked: '차단됨',
    tagSerialPrep: '직렬 사전 검사',
    tagPrep: '사전 검사',
    tagSourceOrder: '소스 순서',
    commitLabelParallel: 'toolResult 기록 [A→B→C]',
    commitLabelSequential: 'turn_end toolResults=[A,B,C]',
    reasonBlockedParallel: '사전 검사 중 beforeToolCall에 차단되어 즉시 tool_execution_end 발행',
    reasonParallelDone: (execMs) => `Promise.all 병렬 실행 완료 (소요 ${execMs}ms)`,
    reasonBlockedSequential: '순차 모드 사전 검사에서 차단되어 execute()를 건너뛰고 즉시 발행',
    reasonSequentialDone: (timeMs) => `순차 모드에서 하나씩 실행 완료 (t=${timeMs}ms)`,
    termSet: 'terminate: true',
    termUnset: '미설정',
    termBlockedNoTerminate: '사전 검사 차단 오류 결과 (terminate 없음)',
    bannerDowngraded: (totalMs) =>
      `배치 내 어느 도구 하나라도(여기서는 B) executionMode: "sequential"을 선언하면 executeToolCalls (:508)가 배치 전체를 순차 실행으로 강등합니다(총 소요 시간 ${totalMs}ms로 증가). 도착 순서와 소스 순서 모두 A → B → C가 됩니다.`,
    bannerBlockedParallel:
      '사전 검사는 소스 순서대로 직렬 실행됩니다. B가 tool_call에 차단되면 Promise.all 시작 전에 즉시 tool_execution_end를 발행해 도착 순서는 B(차단됨) → C → A가 되지만, transcript에 기록되는 toolResult는 엄격하게 A → B → C 순서를 유지합니다!',
    bannerOnlyATerm:
      'shouldTerminateToolBatch (:689)는 배치 내 확정된 결과가 모두 terminate: true를 설정해야 합니다. A만 설정하면 배치가 조기 종료되지 않고 루프가 다음 모델 턴을 계속 요청합니다!',
    bannerAllTerm:
      'A, B, C 세 확정 결과 모두 terminate: true를 포함하므로 shouldTerminateToolBatch가 true를 반환하고, toolResult [A→B→C]를 기록한 뒤 다음 모델 호출 없이 실행을 즉시 종료합니다.',
    bannerSequential: (totalMs) =>
      `순차 모드에서는 각 호출이 start → prepare → execute → finalize → tool_execution_end → toolResult를 마친 뒤에야 다음 호출을 시작합니다(총 소요 시간 ${totalMs}ms). 도착 순서와 소스 순서가 일치합니다.`,
    bannerDefaultParallel: (totalMs) =>
      `기본 병렬 배치(총 소요 시간 ${totalMs}ms): 직렬 사전 검사 후 Promise.all로 병렬 실행되며, tool_execution_end는 완료 순서 B(5ms) → C(20ms) → A(40ms)로 도착하지만 transcript에 기록되는 toolResult는 소스 순서 A → B → C를 엄격히 유지합니다.`,
    formatBarLabel: (label, start, duration) => `${label}, 시작 ${start}, 소요 ${duration}`,
    arrivalCardAria: 'tool_execution_end 이벤트 도착 순서',
    arrivalHeading: 'TOOL_EXECUTION_END 도착 순서 (리스너 관점)',
    transcriptCardAria: 'transcript에 기록되는 toolResult 순서',
    transcriptHeading: 'TRANSCRIPT에 기록되는 TOOLRESULT 순서 (항상 소스 순서)',
    transcriptBlockedDesc: 'isError: true · "Tool execution was blocked" (여전히 2번째 위치 유지)',
    transcriptNormalDesc: (pos) =>
      `어시스턴트 메시지의 원래 호출 순서대로 ${pos}번째 위치에 기록`,
    terminateCardAria: '배치 조기 종료 판정',
    terminateHeading: 'SHOULDTERMINATETOOLBATCH 판정 (agent-loop.ts:689)',
    terminateChipEarlyEnd: '실행 조기 종료 → agent_end',
    terminateChipContinue: '모두 terminate 아님 → 다음 턴 진행',
    toolChip: (id) => `도구 ${id}`,
  },
}
