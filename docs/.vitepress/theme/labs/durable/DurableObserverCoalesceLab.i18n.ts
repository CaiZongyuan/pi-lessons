import type { SiteLocale } from '../../lib/i18n'

export type ArchetypeKey = 'submit' | 'stream' | 'tool-out' | 'tool-done' | 'answer-handoff'
export type DeliveryStatus = 'delivered' | 'in-flight' | 'buffered' | 'coalesced'

export interface AgentEventRow {
  readonly stage: string
  readonly text: string
  readonly tone: string
}

export interface CommitArchetype {
  readonly key: ArchetypeKey
  readonly label: string
  readonly storageWrites: readonly string[]
  readonly chordOps: readonly string[]
  readonly agentEvents: readonly AgentEventRow[]
}

export interface DurableObserverCoalesceLabCopy {
  readonly emitSectionLabel: string
  readonly emitToolbarAria: string
  readonly emitOne: string
  readonly emitFifty: string
  readonly emitHundredOne: string
  readonly consumeOne: string
  readonly resetLab: string
  readonly slowConsumerLabel: string
  readonly inspectSelectLabel: string
  readonly commitLaneHeading: string
  readonly commitLaneChip: string
  readonly formatCommittedSeq: (seq: number) => string
  readonly formatDeliveredCount: (count: number) => string
  readonly formatCoalescedStats: (dropped: number, coalesces: number) => string
  readonly bufferMeterLabel: string
  readonly formatBufferUsage: (used: number, limit: number) => string
  readonly formatInFlightChip: (seq: number) => string
  readonly noInFlightChip: string
  readonly formatOmittedFrames: (count: number) => string
  readonly formatThreeViewsHeading: (archetypeLabel: string) => string
  readonly fixedBatchOrderChip: string
  readonly colStorageWrites: string
  readonly colChordOps: string
  readonly colWatchEvents: string
  readonly formatLogHeading: (count: number) => string
  readonly logCollapseChip: string
  readonly logRegionAria: string
  readonly formatCoalescedTitle: (seq: number, discarded: number) => string
  readonly deliveryStatus: Record<DeliveryStatus, string>
  readonly formatInvariantCoalesced: (dropped: number, committedSeq: number) => string
  readonly invariantIdle: string
  readonly archetypes: Record<ArchetypeKey, CommitArchetype>
}

export const ARCHETYPE_ORDER: readonly ArchetypeKey[] = [
  'submit',
  'stream',
  'tool-out',
  'tool-done',
  'answer-handoff',
]

interface ArchetypeStrings {
  readonly submitLabel: string
  readonly streamLabel: string
  readonly toolOutLabel: string
  readonly toolDoneLabel: string
  readonly answerHandoffLabel: string
  readonly handoffWriteEntries: string
  readonly handoffWriteDocChange: string
  readonly handoffEventEntries: string
  readonly handoffEventEnds: string
  readonly handoffEventSubmissions: string
  readonly handoffEventBeginnings: string
}

function buildArchetypes(s: ArchetypeStrings): Record<ArchetypeKey, CommitArchetype> {
  return {
    submit: {
      key: 'submit',
      label: s.submitLabel,
      storageWrites: [
        'entry: pi.user #7 ("Count to 3.")',
        'submission: #8 status="placed"',
        'doc.change: pi.live.run = { taskId: 9, inputs: [8] }',
      ],
      chordOps: [
        '["s", ["docs","pi.live","run"], {"taskId":9,"inputs":[8]}]',
        '["p", ["entries"], 0, 0, [{"kind":"pi.user","id":7}]]',
      ],
      agentEvents: [
        { stage: '2. entries', text: 'message_start → message_end (pi.user #7)', tone: 'blue' },
        { stage: '5. submissions', text: 'submission (#8 placed)', tone: 'violet' },
        { stage: '7. beginnings', text: 'run_start → turn_start', tone: 'forest' },
      ],
    },
    stream: {
      key: 'stream',
      label: s.streamLabel,
      storageWrites: [
        'doc.change: pi.live.generation.message += thinking_delta + text_start',
      ],
      chordOps: [
        '["a", ["docs","pi.live","generation","message","content",0,"thinking"], "use the tool."]',
        '["p", ["docs","pi.live","generation","message","content"], 1, 0, [{"type":"text","text":""}]]',
      ],
      agentEvents: [
        { stage: '1. progress', text: 'message_update (changes: text_start, thinking_delta)', tone: 'indigo' },
      ],
    },
    'tool-out': {
      key: 'tool-out',
      label: s.toolOutLabel,
      storageWrites: [
        'doc.change: pi.live.tools[0].output += "2\\n"',
      ],
      chordOps: [
        '["a", ["docs","pi.live","tools",0,"output"], "2\\n"]',
      ],
      agentEvents: [
        { stage: '1. progress', text: 'tool_execution_update ({ output: { append: "2\\n" } })', tone: 'indigo' },
      ],
    },
    'tool-done': {
      key: 'tool-done',
      label: s.toolDoneLabel,
      storageWrites: [
        'doc.change: pi.live.tools[0] status="done", entry=13, delete output/details',
        'entry: pi.tool-result #13',
        'task: #12 terminal · completed',
      ],
      chordOps: [
        '["s", ["docs","pi.live","tools",0,"status"], "done"]',
        '["s", ["docs","pi.live","tools",0,"entry"], 13]',
        '["d", ["docs","pi.live","tools",0,"output"]]',
        '["d", ["docs","pi.live","tools",0,"details"]]',
        '["p", ["entries"], 3, 0, [{"kind":"pi.tool-result","id":13}]]',
      ],
      agentEvents: [
        { stage: '2. entries', text: 'tool_execution_end → message_start → message_end (#13)', tone: 'teal' },
      ],
    },
    'answer-handoff': {
      key: 'answer-handoff',
      label: s.answerHandoffLabel,
      storageWrites: [
        s.handoffWriteEntries,
        'submission: #8 done, #13 placed',
        s.handoffWriteDocChange,
      ],
      chordOps: [
        '["s", ["docs","pi.live","run"], {"taskId":23,"inputs":[13]}]',
        '["s", ["docs","pi.inbox","items"], []]',
        '["s", ["docs","pi.usage","models","faux/faux-1"], 218]',
        '["p", ["entries"], 4, 0, [entry21, entry22]]',
      ],
      agentEvents: [
        { stage: '2. entries', text: s.handoffEventEntries, tone: 'blue' },
        { stage: '4. ends', text: s.handoffEventEnds, tone: 'amber' },
        { stage: '5. submissions', text: s.handoffEventSubmissions, tone: 'violet' },
        { stage: '6. documents', text: 'inbox_update → usage_changed', tone: 'teal' },
        { stage: '7. beginnings', text: s.handoffEventBeginnings, tone: 'forest' },
      ],
    },
  }
}

export const DURABLE_OBSERVER_COALESCE_COPY: Record<SiteLocale, DurableObserverCoalesceLabCopy> = {
  en: {
    emitSectionLabel: 'Emit commits',
    emitToolbarAria: 'Observer commit emission controls',
    emitOne: '+1 commit',
    emitFifty: '+50 burst',
    emitHundredOne: '+101 burst',
    consumeOne: 'Consumer finishes 1 frame',
    resetLab: 'Reset observer lab',
    slowConsumerLabel: 'Slow consumer blocks callback (simulate unsettled listener Promise)',
    inspectSelectLabel: 'Inspect commit slice',
    commitLaneHeading: 'Serialized commit queue (COMMIT LANE)',
    commitLaneChip: '● Always unblocked · Never awaits listeners',
    formatCommittedSeq: (seq) => `Committed to disk: seq ${seq}`,
    formatDeliveredCount: (count) => `Delivered to consumer: ${count} ${count === 1 ? 'frame' : 'frames'}`,
    formatCoalescedStats: (dropped, coalesces) =>
      `Coalesced skipped frames: ${dropped} (${coalesces} ${coalesces === 1 ? 'coalesce' : 'coalesces'})`,
    bufferMeterLabel: 'watch() undelivered frame buffer (limit 100 frames)',
    formatBufferUsage: (used, limit) => `${used} / ${limit} frames`,
    formatInFlightChip: (seq) => `In-flight seq ${seq} (never replaced)`,
    noInFlightChip: 'No in-flight callback',
    formatOmittedFrames: (count) => `… ${count} more frames …`,
    formatThreeViewsHeading: (archetypeLabel) =>
      `Three perspectives on one commit (D.8.3 / D.8.5 · ${archetypeLabel})`,
    fixedBatchOrderChip: 'Fixed batch order: progress → entries → ends → submissions → docs → beginnings',
    colStorageWrites: '1. Storage writes StorageWrite[]',
    colChordOps: '2. Chord view ops (docs first, then entries)',
    colWatchEvents: '3. watchEvents() fixed batch order',
    formatLogHeading: (count) => `Live commit & frame delivery log (last ${count} · stick to bottom)`,
    logCollapseChip: 'Past 100 frames, buffer collapses to [["r", newest]]',
    logRegionAria: 'Observer commit and coalescing delivery log',
    formatCoalescedTitle: (seq, discarded) =>
      `Triggered >100 coalesce → [["r", V${seq}]] (replaced prior ${discarded} frames)`,
    deliveryStatus: {
      delivered: 'Delivered',
      'in-flight': 'In-flight',
      buffered: 'Buffered',
      coalesced: 'Coalesced',
    },
    formatInvariantCoalesced: (dropped, committedSeq) =>
      `Buffer exceeded 100 frames and coalesced (${dropped} intermediate frames skipped): the waiting queue collapsed into a single frame [["r", V${committedSeq}]], while the serialized commit queue was never blocked. This proves watch() is an eventual-state mirror, never a per-commit audit log!`,
    invariantIdle:
      'watch() buffers at most 100 undelivered frames and never blocks commits; the currently in-flight frame is never replaced. Enable the slow consumer and click "+101 burst" to watch the buffer collapse into [["r", newest]].',
    archetypes: buildArchetypes({
      submitLabel: 'Frame #1 · User input & run start',
      streamLabel: 'Frame #6 · Streaming partial delta',
      toolOutLabel: 'Frame #10 · Tool output progress commit',
      toolDoneLabel: 'Frame #14 · Tool completion & result entry (D.8.3)',
      answerHandoffLabel: 'Frame #20 · Answer ends & hands off to followUp run (D.8.5)',
      handoffWriteEntries: 'entry: pi.assistant #21 (answer) + pi.user #22 (followUp)',
      handoffWriteDocChange: 'doc.change: pi.inbox drained, pi.usage updated, pi.live.run → taskId 23',
      handoffEventEntries: 'message_start/end (#21 answer) + message_start/end (#22 followUp)',
      handoffEventEnds: 'turn_end → run_end (finish previous run first)',
      handoffEventSubmissions: 'submission ×2 (#8 done, #13 placed)',
      handoffEventBeginnings: 'run_start → turn_start (then start new run)',
    }),
  },
  'zh-CN': {
    emitSectionLabel: '提交发射',
    emitToolbarAria: '观察器提交发射操作栏',
    emitOne: '+1 次提交',
    emitFifty: '+50 突发提交',
    emitHundredOne: '+101 突发提交',
    consumeOne: '消费者完成当前 1 帧',
    resetLab: '清空观察器实验',
    slowConsumerLabel: '慢消费者阻塞回调（模拟 listener Promise 未落定）',
    inspectSelectLabel: '检视提交切面',
    commitLaneHeading: '提交串行队列（COMMIT LANE）',
    commitLaneChip: '● 始终畅通 · 永不等待监听',
    formatCommittedSeq: (seq) => `已落盘提交：seq ${seq}`,
    formatDeliveredCount: (count) => `消费者已交付：${count} 帧`,
    formatCoalescedStats: (dropped, coalesces) =>
      `折叠跳过中间帧：${dropped} 帧（折叠 ${coalesces} 次）`,
    bufferMeterLabel: 'watch() 未交付帧缓冲（上限 100 帧）',
    formatBufferUsage: (used, limit) => `${used} / ${limit} 帧`,
    formatInFlightChip: (seq) => `在途交付 seq ${seq}（永不替换）`,
    noInFlightChip: '无在途回调',
    formatOmittedFrames: (count) => `… 省略 ${count} 帧 …`,
    formatThreeViewsHeading: (archetypeLabel) =>
      `单次提交三视角对照（D.8.3 / D.8.5 · ${archetypeLabel}）`,
    fixedBatchOrderChip: '固定批序：progress → entries → ends → submissions → docs → beginnings',
    colStorageWrites: '1. 存储写入 StorageWrite[]',
    colChordOps: '2. Chord 视图操作（先文档，后条目）',
    colWatchEvents: '3. watchEvents() 固定批序',
    formatLogHeading: (count) => `提交与帧交付实时流水（最近 ${count} 条 · 自动贴底）`,
    logCollapseChip: '超过 100 帧后缓冲坍缩为 [["r", newest]]',
    logRegionAria: '观察器提交与折叠流水日志',
    formatCoalescedTitle: (seq, discarded) =>
      `触发 >100 折叠 → [["r", V${seq}]]（覆盖前 ${discarded} 帧）`,
    deliveryStatus: {
      delivered: '已交付',
      'in-flight': '在途回调中',
      buffered: '缓冲排队',
      coalesced: '已折叠跳过',
    },
    formatInvariantCoalesced: (dropped, committedSeq) =>
      `缓冲区已溢过 100 帧并触发折叠（共跳过 ${dropped} 个中间帧）：等待队列坍缩为单帧 [["r", V${committedSeq}]]，但提交串行队列全程未受任何阻塞。这证明 watch() 是最终状态镜像，绝不是逐次落盘的审计日志！`,
    invariantIdle:
      'watch() 最多缓存 100 个未交付帧且永不阻塞提交；正在交付的在途帧永不被替换。尝试开启慢消费者并点击「+101 突发提交」，观察缓冲区坍缩为 [["r", newest]]。',
    archetypes: buildArchetypes({
      submitLabel: '帧 #1 · 用户输入并启动运行',
      streamLabel: '帧 #6 · 流式部分内容增量',
      toolOutLabel: '帧 #10 · 工具输出进度提交',
      toolDoneLabel: '帧 #14 · 工具完成与结果条目（D.8.3）',
      answerHandoffLabel: '帧 #20 · 回答结束并衔接 followUp 新运行（D.8.5）',
      handoffWriteEntries: 'entry: pi.assistant #21 (回答) + pi.user #22 (followUp)',
      handoffWriteDocChange: 'doc.change: pi.inbox 排空, pi.usage 更新, pi.live.run → taskId 23',
      handoffEventEntries: 'message_start/end (#21 回答) + message_start/end (#22 followUp)',
      handoffEventEnds: 'turn_end → run_end（先结束旧运行）',
      handoffEventSubmissions: 'submission ×2（#8 done, #13 placed）',
      handoffEventBeginnings: 'run_start → turn_start（再启动新运行）',
    }),
  },
  ja: {
    emitSectionLabel: 'コミット発行',
    emitToolbarAria: 'オブザーバのコミット発行操作バー',
    emitOne: '+1 コミット',
    emitFifty: '+50 バースト発行',
    emitHundredOne: '+101 バースト発行',
    consumeOne: 'コンシューマが 1 フレーム完了',
    resetLab: 'オブザーバラボをリセット',
    slowConsumerLabel: '低速コンシューマがコールバックをブロック（listener Promise 未解決を模擬）',
    inspectSelectLabel: 'コミット断面を確認',
    commitLaneHeading: '直列コミットキュー（COMMIT LANE）',
    commitLaneChip: '● 常時ノンブロック · リスナー待機なし',
    formatCommittedSeq: (seq) => `永続化済みコミット：seq ${seq}`,
    formatDeliveredCount: (count) => `コンシューマ配信済み：${count} フレーム`,
    formatCoalescedStats: (dropped, coalesces) =>
      `畳み込みでスキップ：${dropped} フレーム（畳み込み ${coalesces} 回）`,
    bufferMeterLabel: 'watch() 未配信フレームバッファ（上限 100 フレーム）',
    formatBufferUsage: (used, limit) => `${used} / ${limit} フレーム`,
    formatInFlightChip: (seq) => `配信中 seq ${seq}（置換されない）`,
    noInFlightChip: '配信中コールバックなし',
    formatOmittedFrames: (count) => `… 他 ${count} フレームを省略 …`,
    formatThreeViewsHeading: (archetypeLabel) =>
      `単一コミットの 3 視点対照（D.8.3 / D.8.5 · ${archetypeLabel}）`,
    fixedBatchOrderChip: '固定バッチ順：progress → entries → ends → submissions → docs → beginnings',
    colStorageWrites: '1. ストレージ書き込み StorageWrite[]',
    colChordOps: '2. Chord ビュー操作（ドキュメント優先、次にエントリ）',
    colWatchEvents: '3. watchEvents() 固定バッチ順',
    formatLogHeading: (count) => `コミット・フレーム配信ライブストリーム（直近 ${count} 件 · 自動追従）`,
    logCollapseChip: '100 フレーム超過でバッファは [["r", newest]] に集約',
    logRegionAria: 'オブザーバのコミット・畳み込み配信ログ',
    formatCoalescedTitle: (seq, discarded) =>
      `>100 畳み込み発動 → [["r", V${seq}]]（直前 ${discarded} フレームを置換）`,
    deliveryStatus: {
      delivered: '配信済み',
      'in-flight': 'コールバック中',
      buffered: 'バッファ待機',
      coalesced: '畳み込み済み',
    },
    formatInvariantCoalesced: (dropped, committedSeq) =>
      `バッファが 100 フレームを超過して畳み込みが発動しました（中間 ${dropped} フレームをスキップ）。待機キューは単一フレーム [["r", V${committedSeq}]] へ集約されましたが、直列コミットキューは一度もブロックされませんでした。これは watch() が最終状態のミラーであり、逐次コミットの監査ログではないことを示しています。`,
    invariantIdle:
      'watch() は未配信フレームを最大 100 件まで保持し、コミットを決してブロックしません。配信中のフレームも置換されません。低速コンシューマを有効にして「+101 バースト発行」を押し、バッファが [["r", newest]] へ集約される様子を確認してください。',
    archetypes: buildArchetypes({
      submitLabel: 'フレーム #1 · ユーザー入力と実行開始',
      streamLabel: 'フレーム #6 · ストリーミング部分デルタ',
      toolOutLabel: 'フレーム #10 · ツール出力進捗コミット',
      toolDoneLabel: 'フレーム #14 · ツール完了と結果エントリ（D.8.3）',
      answerHandoffLabel: 'フレーム #20 · 応答終了と followUp 新規実行への引き継ぎ（D.8.5）',
      handoffWriteEntries: 'entry: pi.assistant #21 (応答) + pi.user #22 (followUp)',
      handoffWriteDocChange: 'doc.change: pi.inbox ドレイン, pi.usage 更新, pi.live.run → taskId 23',
      handoffEventEntries: 'message_start/end (#21 応答) + message_start/end (#22 followUp)',
      handoffEventEnds: 'turn_end → run_end（先に旧実行を終了）',
      handoffEventSubmissions: 'submission ×2（#8 done, #13 placed）',
      handoffEventBeginnings: 'run_start → turn_start（続けて新規実行を開始）',
    }),
  },
  ko: {
    emitSectionLabel: '커밋 발행',
    emitToolbarAria: '옵저버 커밋 발행 작업 모음',
    emitOne: '+1 커밋',
    emitFifty: '+50 버스트 커밋',
    emitHundredOne: '+101 버스트 커밋',
    consumeOne: '소비자가 현재 1프레임 완료',
    resetLab: '옵저버 랩 초기화',
    slowConsumerLabel: '느린 소비자가 콜백 차단 (listener Promise 미완료 시뮬레이션)',
    inspectSelectLabel: '커밋 단면 검사',
    commitLaneHeading: '직렬 커밋 큐 (COMMIT LANE)',
    commitLaneChip: '● 항상 원활 · 리스너 대기 없음',
    formatCommittedSeq: (seq) => `디스크 커밋 완료: seq ${seq}`,
    formatDeliveredCount: (count) => `소비자 전달 완료: ${count}프레임`,
    formatCoalescedStats: (dropped, coalesces) =>
      `병합으로 건너뛴 중간 프레임: ${dropped}프레임 (병합 ${coalesces}회)`,
    bufferMeterLabel: 'watch() 미전달 프레임 버퍼 (상한 100프레임)',
    formatBufferUsage: (used, limit) => `${used} / ${limit} 프레임`,
    formatInFlightChip: (seq) => `전달 중 seq ${seq} (교체 불가)`,
    noInFlightChip: '진행 중 콜백 없음',
    formatOmittedFrames: (count) => `… ${count}프레임 생략 …`,
    formatThreeViewsHeading: (archetypeLabel) =>
      `단일 커밋 3가지 관점 대조 (D.8.3 / D.8.5 · ${archetypeLabel})`,
    fixedBatchOrderChip: '고정 배치 순서: progress → entries → ends → submissions → docs → beginnings',
    colStorageWrites: '1. 스토리지 쓰기 StorageWrite[]',
    colChordOps: '2. Chord 뷰 연산 (문서 우선, 항목 후속)',
    colWatchEvents: '3. watchEvents() 고정 배치 순서',
    formatLogHeading: (count) => `커밋 및 프레임 전달 실시간 로그 (최근 ${count}건 · 하단 고정)`,
    logCollapseChip: '100프레임 초과 시 버퍼가 [["r", newest]]로 축소',
    logRegionAria: '옵저버 커밋 및 병합 전달 로그',
    formatCoalescedTitle: (seq, discarded) =>
      `>100 병합 트리거 → [["r", V${seq}]] (이전 ${discarded}프레임 대체)`,
    deliveryStatus: {
      delivered: '전달됨',
      'in-flight': '콜백 진행 중',
      buffered: '버퍼 대기',
      coalesced: '병합 생략됨',
    },
    formatInvariantCoalesced: (dropped, committedSeq) =>
      `버퍼가 100프레임을 초과해 병합이 발생했습니다(중간 ${dropped}프레임 생략). 대기 큐는 단일 프레임 [["r", V${committedSeq}]]로 축소되었지만 직렬 커밋 큐는 전 과정에서 전혀 차단되지 않았습니다. 이는 watch()가 최종 상태 미러이지 매 커밋을 기록하는 감사 로그가 아님을 증명합니다!`,
    invariantIdle:
      'watch()는 미전달 프레임을 최대 100개까지 버퍼링하며 커밋을 절대 차단하지 않습니다. 현재 전달 중인 프레임도 교체되지 않습니다. 느린 소비자를 켜고 "+101 버스트 커밋"을 클릭해 버퍼가 [["r", newest]]로 축소되는 과정을 관찰해 보세요.',
    archetypes: buildArchetypes({
      submitLabel: '프레임 #1 · 사용자 입력 및 실행 시작',
      streamLabel: '프레임 #6 · 스트리밍 부분 델타',
      toolOutLabel: '프레임 #10 · 도구 출력 진행 커밋',
      toolDoneLabel: '프레임 #14 · 도구 완료 및 결과 항목 (D.8.3)',
      answerHandoffLabel: '프레임 #20 · 응답 종료 및 followUp 새 실행 인계 (D.8.5)',
      handoffWriteEntries: 'entry: pi.assistant #21 (응답) + pi.user #22 (followUp)',
      handoffWriteDocChange: 'doc.change: pi.inbox 비움, pi.usage 갱신, pi.live.run → taskId 23',
      handoffEventEntries: 'message_start/end (#21 응답) + message_start/end (#22 followUp)',
      handoffEventEnds: 'turn_end → run_end (이전 실행 먼저 종료)',
      handoffEventSubmissions: 'submission ×2 (#8 done, #13 placed)',
      handoffEventBeginnings: 'run_start → turn_start (이어서 새 실행 시작)',
    }),
  },
}
