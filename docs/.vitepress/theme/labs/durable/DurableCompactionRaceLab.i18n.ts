import type { SiteLocale } from '../../lib/i18n'

export type CompactionZone = 'normal' | 'background' | 'blocking' | 'overflow'

export interface DurableCompactionRaceLabCopy {
  readonly tabsAria: string
  readonly tabThresholds: string
  readonly tabRace: string
  readonly presetsLabel: string
  readonly presetsToolbarAria: string
  readonly presetExample25: string
  readonly presetSmallWindowTrap: string
  readonly meterLabel: string
  readonly zones: Readonly<Record<CompactionZone, string>>
  readonly backgroundThresholdChip: (threshold: number | null) => string
  readonly blockingThresholdChip: (threshold: number) => string
  readonly keepRecentChip: (tokens: number) => string
  readonly slidersHeading: string
  readonly sliderContextWindowLabel: string
  readonly sliderContextWindowAria: string
  readonly sliderReserveTokensLabel: string
  readonly sliderReserveTokensAria: string
  readonly sliderBackgroundTokensLabel: string
  readonly sliderBackgroundTokensAria: string
  readonly sliderKeepRecentTokensLabel: string
  readonly sliderKeepRecentTokensAria: string
  readonly sliderEstimatedTokensLabel: string
  readonly sliderEstimatedTokensAria: string
  readonly cutStripHeading: (totalTokens: number) => string
  readonly cutStatusSnapped: string
  readonly cutStatusSkipped: string
  readonly cutStatusValid: string
  readonly chipForbidToolResult: string
  readonly chipHeadStart: string
  readonly actualKeptChip: (kept: number, target: number) => string
  readonly summaryHeadChip: (headId: number | null) => string
  readonly smallWindowWarning: (keepRecent: number, blocking: number) => string
  readonly cutAlignmentInvariant: (keepRecent: number) => string
  readonly finishOrderLabel: string
  readonly finishOrderAria: string
  readonly finishOrderAFirst: string
  readonly finishOrderBFirst: string
  readonly cutRelationLabel: string
  readonly cutRelationAria: string
  readonly cutRelationAGtB: string
  readonly cutRelationALeB: string
  readonly axisHeading: string
  readonly rulerBCut: string
  readonly rulerBSampleTail: string
  readonly rulerACut: string
  readonly laneFirstCommitted: (name: string) => string
  readonly laneFirstBar: (replacedEnd: number, newHead: number) => string
  readonly laneSecondArrived: (name: string) => string
  readonly laneSecondWinBar: (newHead: number) => string
  readonly laneSecondStaleBar: (currentHead: number) => string
  readonly finalHeadHeading: string
  readonly finalHeadChip: (head: number) => string
  readonly finalHeadBothWritten: string
  readonly finalHeadSecondStale: string
  readonly billingHeading: string
  readonly billingCallA: string
  readonly billingCallB: string
  readonly billingTotalChip: (total: number) => string
  readonly raceInvariant: string
}

export const DURABLE_COMPACTION_RACE_LAB_COPY: Record<SiteLocale, DurableCompactionRaceLabCopy> = {
  en: {
    tabsAria: 'Compaction mechanism lab view switcher',
    tabThresholds: 'Dual Thresholds & Cut-Point Alignment',
    tabRace: 'Concurrent Compaction Stale Race',
    presetsLabel: 'Quick Scenarios',
    presetsToolbarAria: 'Compaction threshold parameter presets',
    presetExample25: 'Example 25 Preset (3000 window)',
    presetSmallWindowTrap: 'Small-Window keepRecent Overflow Trap',
    meterLabel: 'Estimated Request Size & Compaction Zone',
    zones: {
      normal: 'Normal (no compaction)',
      background: 'Background compaction zone (send request + background write)',
      blocking: 'Blocking compaction zone (compact first, then recompute)',
      overflow: 'Over window (overflow · at most 1 recovery attempt)',
    },
    backgroundThresholdChip: (threshold) =>
      threshold === null
        ? 'Background threshold: disabled (backgroundTokens=0)'
        : `Background threshold: ${threshold} tok`,
    blockingThresholdChip: (threshold) => `Blocking threshold (window − reserve): ${threshold} tok`,
    keepRecentChip: (tokens) => `keepRecentTokens: ${tokens} tok`,
    slidersHeading: 'TOKEN BUDGET SLIDERS (SETTINGS.COMPACTION)',
    sliderContextWindowLabel: 'contextWindow (context window)',
    sliderContextWindowAria: 'Adjust contextWindow (context window)',
    sliderReserveTokensLabel: 'reserveTokens (blocking reserve)',
    sliderReserveTokensAria: 'Adjust reserveTokens (blocking reserve)',
    sliderBackgroundTokensLabel: 'backgroundTokens (background lead, 0 to disable)',
    sliderBackgroundTokensAria: 'Adjust backgroundTokens (background lead)',
    sliderKeepRecentTokensLabel: 'keepRecentTokens (retained tail budget)',
    sliderKeepRecentTokensAria: 'Adjust keepRecentTokens (retained tail budget)',
    sliderEstimatedTokensLabel: 'Estimated request tokens',
    sliderEstimatedTokensAria: 'Adjust estimated request token count',
    cutStripHeading: (totalTokens) => `CUT-POINT ALIGNMENT STRIP (TOTAL ${totalTokens} TOK)`,
    cutStatusSnapped: 'Advanced past toolResult',
    cutStatusSkipped: 'No compaction (keep all)',
    cutStatusValid: 'Cut landed on valid message',
    chipForbidToolResult: 'No cut on toolResult',
    chipHeadStart: 'head start',
    actualKeptChip: (kept, target) => `Kept: ${kept} tok (target ${target} tok)`,
    summaryHeadChip: (headId) =>
      headId === null ? 'Summary head: none (no compaction)' : `Summary head: #${headId}`,
    smallWindowWarning: (keepRecent, blocking) =>
      `Small-window warning: keepRecentTokens (${keepRecent}) ≥ blocking threshold (${blocking})! Compaction can barely shrink the prefix, making it likely to trigger overflow → model_error before shrinkage or on the follow-up request.`,
    cutAlignmentInvariant: (keepRecent) =>
      `Accumulates backward from the newest entry up to ${keepRecent} tok; if the raw cut falls on a toolResult, it must advance forward (toward newer entries) to the next user/assistant message so the retained suffix never contains an orphaned toolResult (final kept tokens may be less than ${keepRecent} tok).`,
    finishOrderLabel: 'Finish Order',
    finishOrderAria: 'Concurrent compaction completion order',
    finishOrderAFirst: 'A finishes first, B second',
    finishOrderBFirst: 'B finishes first, A second',
    cutRelationLabel: 'Cut Relation',
    cutRelationAria: 'Cut-point ordering between concurrent compactions A and B',
    cutRelationAGtB: 'A cut 150 > B cut 70',
    cutRelationALeB: 'A cut 60 ≤ B cut 70',
    axisHeading: 'Conversation Entry ID Axis (#1 … #60 … #70 … #100 … #150)',
    rulerBCut: '#70 (B cut)',
    rulerBSampleTail: '#100 (B sample tail)',
    rulerACut: '#150 (A cut)',
    laneFirstCommitted: (name) => `1. First to land: ${name}`,
    laneFirstBar: (replacedEnd, newHead) =>
      `Replace #1..#${replacedEnd} → set new head #${newHead}`,
    laneSecondArrived: (name) => `2. Arrives second: ${name}`,
    laneSecondWinBar: (newHead) =>
      `Non-regressing head → place and advance head to #${newHead}`,
    laneSecondStaleBar: (currentHead) =>
      `Behind current head #${currentHead} → rejected as stale`,
    finalHeadHeading: 'Effective Final Context Head',
    finalHeadChip: (head) => `Final head = #${head}`,
    finalHeadBothWritten: 'Both summaries committed; the later one supersedes the earlier',
    finalHeadSecondStale: 'Second settles as unanswered (stale)',
    billingHeading: 'PI.USAGE BILLING (BOTH RUNS BILLED)',
    billingCallA: 'Summary call A: 1,420 tok',
    billingCallB: 'Summary call B: 1,180 tok',
    billingTotalChip: (total) => `Total recorded in pi.usage: ${total} tok`,
    raceInvariant:
      'Compaction tasks never coordinate with locks; the sole arbiter is the inbox monotonic head rule (new head ≥ current head → placed/done, otherwise unanswered: stale). Regardless of which task becomes stale, both summary model calls already ran and are fully billed to pi.usage.',
  },
  'zh-CN': {
    tabsAria: '压缩机制实验视图切换',
    tabThresholds: '双阈值与切点对齐',
    tabRace: '并发压缩 stale 竞态',
    presetsLabel: '快速场景',
    presetsToolbarAria: '压缩阈值参数预设栏',
    presetExample25: '示例 25 参数 (3000 窗口)',
    presetSmallWindowTrap: '小窗口 keepRecent 溢出陷阱',
    meterLabel: '估算请求长度与压缩区间',
    zones: {
      normal: '正常（不压缩）',
      background: '后台压缩区间（发请求 + 后台 write）',
      blocking: '阻塞压缩区间（先压缩再重算）',
      overflow: '已超窗口（overflow · 最多补救 1 次）',
    },
    backgroundThresholdChip: (threshold) =>
      threshold === null
        ? '后台界线：已关闭 (backgroundTokens=0)'
        : `后台界线：${threshold} tok`,
    blockingThresholdChip: (threshold) => `阻塞界线（window − reserve）：${threshold} tok`,
    keepRecentChip: (tokens) => `keepRecentTokens：${tokens} tok`,
    slidersHeading: 'TOKEN 预算滑块（SETTINGS.COMPACTION）',
    sliderContextWindowLabel: 'contextWindow（上下文窗口）',
    sliderContextWindowAria: '调整 contextWindow 上下文窗口',
    sliderReserveTokensLabel: 'reserveTokens（阻塞预留）',
    sliderReserveTokensAria: '调整 reserveTokens 阻塞预留',
    sliderBackgroundTokensLabel: 'backgroundTokens（后台提前量，0 关闭）',
    sliderBackgroundTokensAria: '调整 backgroundTokens 后台提前量',
    sliderKeepRecentTokensLabel: 'keepRecentTokens（保留尾部预算）',
    sliderKeepRecentTokensAria: '调整 keepRecentTokens 保留最近 token',
    sliderEstimatedTokensLabel: '当前估算请求 Token 数',
    sliderEstimatedTokensAria: '调整当前估算请求 token 数',
    cutStripHeading: (totalTokens) => `切点对齐条（总计 ${totalTokens} TOK）`,
    cutStatusSnapped: '已从 toolResult 前移对齐',
    cutStatusSkipped: '免压缩（全量保留）',
    cutStatusValid: '切点落在合法消息',
    chipForbidToolResult: '禁落 toolResult',
    chipHeadStart: 'head 起点',
    actualKeptChip: (kept, target) => `实际保留：${kept} tok（目标 ${target} tok）`,
    summaryHeadChip: (headId) =>
      headId === null ? '摘要 head：无（不压缩）' : `摘要 head：#${headId}`,
    smallWindowWarning: (keepRecent, blocking) =>
      `小窗口警告：keepRecentTokens (${keepRecent}) ≥ 阻塞界线 (${blocking})！压缩几乎无法缩减前缀，极易在未缩容前或二次请求时直接触发 overflow → model_error。`,
    cutAlignmentInvariant: (keepRecent) =>
      `从最新条目向前累加至 ${keepRecent} tok；若原始切点落在 toolResult 上，必向后（较新方向）移到下一条 user/assistant 消息，保证保留区不含孤立 toolResult（最终保留可少于 ${keepRecent} tok）。`,
    finishOrderLabel: '完成顺序',
    finishOrderAria: '并发压缩完成先后顺序',
    finishOrderAFirst: 'A 先完成，B 后完成',
    finishOrderBFirst: 'B 先完成，A 后完成',
    cutRelationLabel: '切点关系',
    cutRelationAria: '并发压缩 A 与 B 的切点大小关系',
    cutRelationAGtB: 'A 切点 150 > B 切点 70',
    cutRelationALeB: 'A 切点 60 ≤ B 切点 70',
    axisHeading: '对话记录 ID 轴（#1 … #60 … #70 … #100 … #150）',
    rulerBCut: '#70 (B 切点)',
    rulerBSampleTail: '#100 (B 采样尾)',
    rulerACut: '#150 (A 切点)',
    laneFirstCommitted: (name) => `1. 先落地：${name}`,
    laneFirstBar: (replacedEnd, newHead) =>
      `替换 #1..#${replacedEnd} → 确立新起点 #${newHead}`,
    laneSecondArrived: (name) => `2. 后到达：${name}`,
    laneSecondWinBar: (newHead) => `不回退起点 → 放入并推进 head 至 #${newHead}`,
    laneSecondStaleBar: (currentHead) => `早于当前起点 #${currentHead} → 判为 stale 丢弃`,
    finalHeadHeading: '最终生效上下文起点',
    finalHeadChip: (head) => `最终 head = #${head}`,
    finalHeadBothWritten: '两次摘要均成功写入，后者覆盖前者',
    finalHeadSecondStale: '后者以 unanswered (stale) 结算',
    billingHeading: 'PI.USAGE 账单（两次均计费）',
    billingCallA: 'A 摘要调用：1,420 tok',
    billingCallB: 'B 摘要调用：1,180 tok',
    billingTotalChip: (total) => `合计计入 pi.usage：${total} tok`,
    raceInvariant:
      '压缩任务之间从不加锁协调；唯一裁决规则就是收件箱的单调 head 规则（新 head ≥ 当前 head 即 placed/done，否则 unanswered: stale）。无论谁成为 stale，两次摘要模型调用都已真实发生并全部计入 pi.usage。',
  },
  ja: {
    tabsAria: '圧縮メカニズム実験のビュー切替',
    tabThresholds: '二重閾値とカット位置の整列',
    tabRace: '並行圧縮の stale 競合',
    presetsLabel: 'クイックシナリオ',
    presetsToolbarAria: '圧縮閾値パラメータプリセット',
    presetExample25: '例 25 パラメータ (3000 ウィンドウ)',
    presetSmallWindowTrap: '小ウィンドウ keepRecent オーバーフローの罠',
    meterLabel: '推定リクエスト長と圧縮区間',
    zones: {
      normal: '通常（圧縮なし）',
      background: 'バックグラウンド圧縮区間（リクエスト送信 + バックグラウンド write）',
      blocking: 'ブロッキング圧縮区間（先に圧縮して再計算）',
      overflow: 'ウィンドウ超過（overflow · 救済は最大 1 回）',
    },
    backgroundThresholdChip: (threshold) =>
      threshold === null
        ? 'バックグラウンド境界：無効 (backgroundTokens=0)'
        : `バックグラウンド境界：${threshold} tok`,
    blockingThresholdChip: (threshold) => `ブロッキング境界（window − reserve）：${threshold} tok`,
    keepRecentChip: (tokens) => `keepRecentTokens：${tokens} tok`,
    slidersHeading: 'TOKEN 予算スライダー（SETTINGS.COMPACTION）',
    sliderContextWindowLabel: 'contextWindow（コンテキストウィンドウ）',
    sliderContextWindowAria: 'contextWindow コンテキストウィンドウを調整',
    sliderReserveTokensLabel: 'reserveTokens（ブロッキング予約分）',
    sliderReserveTokensAria: 'reserveTokens ブロッキング予約分を調整',
    sliderBackgroundTokensLabel: 'backgroundTokens（バックグラウンド先行量、0 で無効）',
    sliderBackgroundTokensAria: 'backgroundTokens バックグラウンド先行量を調整',
    sliderKeepRecentTokensLabel: 'keepRecentTokens（末尾保持予算）',
    sliderKeepRecentTokensAria: 'keepRecentTokens 保持トークン数を調整',
    sliderEstimatedTokensLabel: '現在の推定リクエスト Token 数',
    sliderEstimatedTokensAria: '現在の推定リクエストトークン数を調整',
    cutStripHeading: (totalTokens) => `カット位置整列バー（合計 ${totalTokens} TOK）`,
    cutStatusSnapped: 'toolResult から前方へ整列済み',
    cutStatusSkipped: '圧縮不要（全件保持）',
    cutStatusValid: '有効なメッセージ位置でカット',
    chipForbidToolResult: 'toolResult 不可',
    chipHeadStart: 'head 起点',
    actualKeptChip: (kept, target) => `実際の保持：${kept} tok（目標 ${target} tok）`,
    summaryHeadChip: (headId) =>
      headId === null ? '要約 head：なし（圧縮なし）' : `要約 head：#${headId}`,
    smallWindowWarning: (keepRecent, blocking) =>
      `小ウィンドウ警告：keepRecentTokens (${keepRecent}) ≥ ブロッキング境界 (${blocking})！圧縮してもプレフィックスをほとんど削減できず、縮小前や次のリクエストで即座に overflow → model_error を引き起こす恐れがあります。`,
    cutAlignmentInvariant: (keepRecent) =>
      `最新のエントリから過去方向へ ${keepRecent} tok に達するまで加算します。元のカット位置が toolResult に落ちた場合は、孤立した toolResult を保持領域に残さないよう必ず新しい方向の次の user/assistant メッセージへ移動します（最終的な保持量は ${keepRecent} tok 未満になり得ます）。`,
    finishOrderLabel: '完了順',
    finishOrderAria: '並行圧縮の完了順序',
    finishOrderAFirst: 'A が先、B が後に完了',
    finishOrderBFirst: 'B が先、A が後に完了',
    cutRelationLabel: 'カット位置関係',
    cutRelationAria: '並行圧縮 A と B のカット位置の大小関係',
    cutRelationAGtB: 'A カット 150 > B カット 70',
    cutRelationALeB: 'A カット 60 ≤ B カット 70',
    axisHeading: '会話レコード ID 軸（#1 … #60 … #70 … #100 … #150）',
    rulerBCut: '#70 (B カット)',
    rulerBSampleTail: '#100 (B サンプル末尾)',
    rulerACut: '#150 (A カット)',
    laneFirstCommitted: (name) => `1. 先に確定：${name}`,
    laneFirstBar: (replacedEnd, newHead) =>
      `#1..#${replacedEnd} を置換 → 新しい起点 #${newHead} を確定`,
    laneSecondArrived: (name) => `2. 後に到着：${name}`,
    laneSecondWinBar: (newHead) => `起点が後退しない → 配置して head を #${newHead} へ前進`,
    laneSecondStaleBar: (currentHead) => `現在の起点 #${currentHead} より古い → stale として破棄`,
    finalHeadHeading: '最終的に有効となるコンテキスト起点',
    finalHeadChip: (head) => `最終 head = #${head}`,
    finalHeadBothWritten: '両方の要約が書き込まれ、後者が前者を上書き',
    finalHeadSecondStale: '後者は unanswered (stale) として処理',
    billingHeading: 'PI.USAGE 課金（2 回とも計上）',
    billingCallA: 'A 要約呼び出し：1,420 tok',
    billingCallB: 'B 要約呼び出し：1,180 tok',
    billingTotalChip: (total) => `pi.usage への合計計上：${total} tok`,
    raceInvariant:
      '圧縮タスク同士はロックで協調しません。唯一の裁定ルールは受信箱の単調 head ルール（新しい head ≥ 現在の head なら placed/done、それ以外は unanswered: stale）です。どちらが stale になっても、2 回の要約モデル呼び出し自体は実際に実行され、すべて pi.usage に計上されます。',
  },
  ko: {
    tabsAria: '압축 메커니즘 랩 뷰 전환',
    tabThresholds: '이중 임계값 및 컷 포인트 정렬',
    tabRace: '동시 압축 stale 경합',
    presetsLabel: '빠른 시나리오',
    presetsToolbarAria: '압축 임계값 파라미터 프리셋',
    presetExample25: '예제 25 프리셋 (3000 윈도우)',
    presetSmallWindowTrap: '작은 윈도우 keepRecent 오버플로 함정',
    meterLabel: '추정 요청 길이 및 압축 구간',
    zones: {
      normal: '정상 (압축 안 함)',
      background: '백그라운드 압축 구간 (요청 전송 + 백그라운드 write)',
      blocking: '블로킹 압축 구간 (먼저 압축 후 재계산)',
      overflow: '윈도우 초과 (overflow · 최대 1회 복구 시도)',
    },
    backgroundThresholdChip: (threshold) =>
      threshold === null
        ? '백그라운드 임계선: 비활성 (backgroundTokens=0)'
        : `백그라운드 임계선: ${threshold} tok`,
    blockingThresholdChip: (threshold) => `블로킹 임계선 (window − reserve): ${threshold} tok`,
    keepRecentChip: (tokens) => `keepRecentTokens: ${tokens} tok`,
    slidersHeading: 'TOKEN 예산 슬라이더 (SETTINGS.COMPACTION)',
    sliderContextWindowLabel: 'contextWindow (컨텍스트 윈도우)',
    sliderContextWindowAria: 'contextWindow 컨텍스트 윈도우 조절',
    sliderReserveTokensLabel: 'reserveTokens (블로킹 예비량)',
    sliderReserveTokensAria: 'reserveTokens 블로킹 예비량 조절',
    sliderBackgroundTokensLabel: 'backgroundTokens (백그라운드 선행 여유분, 0이면 비활성)',
    sliderBackgroundTokensAria: 'backgroundTokens 백그라운드 선행 여유분 조절',
    sliderKeepRecentTokensLabel: 'keepRecentTokens (최근 유지 예산)',
    sliderKeepRecentTokensAria: 'keepRecentTokens 최근 유지 토큰 조절',
    sliderEstimatedTokensLabel: '현재 추정 요청 토큰 수',
    sliderEstimatedTokensAria: '현재 추정 요청 토큰 수 조절',
    cutStripHeading: (totalTokens) => `컷 포인트 정렬 바 (총 ${totalTokens} TOK)`,
    cutStatusSnapped: 'toolResult에서 앞쪽으로 정렬됨',
    cutStatusSkipped: '압축 생략 (전체 유지)',
    cutStatusValid: '유효한 메시지에 컷 위치 정렬',
    chipForbidToolResult: 'toolResult 금지',
    chipHeadStart: 'head 시작점',
    actualKeptChip: (kept, target) => `실제 유지: ${kept} tok (목표 ${target} tok)`,
    summaryHeadChip: (headId) =>
      headId === null ? '요약 head: 없음 (압축 안 함)' : `요약 head: #${headId}`,
    smallWindowWarning: (keepRecent, blocking) =>
      `작은 윈도우 경고: keepRecentTokens (${keepRecent}) ≥ 블로킹 임계선 (${blocking})! 압축으로 프리픽스를 거의 줄이지 못해, 축소 전이나 후속 요청에서 곧바로 overflow → model_error가 발생할 위험이 큽니다.`,
    cutAlignmentInvariant: (keepRecent) =>
      `최신 항목부터 과거 방향으로 ${keepRecent} tok에 도달할 때까지 누적합니다. 원래 컷 위치가 toolResult에 걸리면 유지 영역에 고립된 toolResult가 남지 않도록 반드시 최신 방향의 다음 user/assistant 메시지로 이동합니다(최종 유지량은 ${keepRecent} tok보다 적을 수 있음).`,
    finishOrderLabel: '완료 순서',
    finishOrderAria: '동시 압축 완료 순서',
    finishOrderAFirst: 'A 먼저 완료, B 나중 완료',
    finishOrderBFirst: 'B 먼저 완료, A 나중 완료',
    cutRelationLabel: '컷 위치 관계',
    cutRelationAria: '동시 압축 A와 B의 컷 위치 크기 관계',
    cutRelationAGtB: 'A 컷 150 > B 컷 70',
    cutRelationALeB: 'A 컷 60 ≤ B 컷 70',
    axisHeading: '대화 레코드 ID 축 (#1 … #60 … #70 … #100 … #150)',
    rulerBCut: '#70 (B 컷)',
    rulerBSampleTail: '#100 (B 샘플 끝)',
    rulerACut: '#150 (A 컷)',
    laneFirstCommitted: (name) => `1. 먼저 도착: ${name}`,
    laneFirstBar: (replacedEnd, newHead) =>
      `#1..#${replacedEnd} 대체 → 새 시작점 #${newHead} 확정`,
    laneSecondArrived: (name) => `2. 나중에 도착: ${name}`,
    laneSecondWinBar: (newHead) => `시작점 후퇴 없음 → 배치 후 head를 #${newHead}로 전진`,
    laneSecondStaleBar: (currentHead) => `현재 시작점 #${currentHead}보다 이전 → stale로 폐기`,
    finalHeadHeading: '최종 적용 컨텍스트 시작점',
    finalHeadChip: (head) => `최종 head = #${head}`,
    finalHeadBothWritten: '두 요약 모두 성공적으로 기록되며 후자가 전자를 덮어씀',
    finalHeadSecondStale: '후자는 unanswered (stale)로 정산',
    billingHeading: 'PI.USAGE 청구 (두 호출 모두 과금)',
    billingCallA: 'A 요약 호출: 1,420 tok',
    billingCallB: 'B 요약 호출: 1,180 tok',
    billingTotalChip: (total) => `pi.usage 총 합계: ${total} tok`,
    raceInvariant:
      '압축 태스크 간에는 락으로 조율하지 않으며, 유일한 판정 규칙은 인박스의 단조 head 규칙(새 head ≥ 현재 head이면 placed/done, 아니면 unanswered: stale)입니다. 어느 쪽이 stale이 되든 두 요약 모델 호출은 이미 실제로 실행되었으므로 모두 pi.usage에 청구됩니다.',
  },
}
