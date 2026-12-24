import type { SiteLocale } from '../../lib/i18n'

export type TriagePresetId =
  | 'anthropic-overflow'
  | 'bedrock-formatted'
  | 'bedrock-raw'
  | 'overloaded-529'
  | 'quota'
  | 'silent-stop'
  | 'length-99'

export type TriageActionId = 'compact-retry' | 'backoff-retry' | 'fail-fast' | 'normal-end'

export interface TriagePresetCopy {
  readonly label: string
  readonly note: string
}

export interface TriageActionCopy {
  readonly label: string
  readonly desc: string
}

export interface PiOverflowCostLabCopy {
  readonly eyebrow: string
  readonly title: string
  readonly tabsAria: string
  readonly tabTriage: string
  readonly tabCost: string
  readonly presetsLabel: string
  readonly presetsToolbarAria: string
  readonly presets: Readonly<Record<TriagePresetId, TriagePresetCopy>>
  readonly triageSliderLabel: string
  readonly triageSliderThumbAria: string
  readonly triageMeterLabel: string
  readonly payloadCardTitle: string
  readonly noErrorMessage: string
  readonly cardOverflowTitle: string
  readonly cardRetryTitle: string
  readonly retryShortCircuited: string
  readonly cardActionTitle: string
  readonly overflowReasonNone: string
  readonly overflowReasonRawThrottleMisclassified: string
  readonly overflowReasonProviderPattern: string
  readonly overflowReasonFormattedThrottleExcluded: string
  readonly overflowReasonSilentStopOverflow: (tokens: string, windowSize: string) => string
  readonly overflowReasonWithinWindow: (tokens: string, windowSize: string) => string
  readonly overflowReasonLengthOverflow: (pct: string) => string
  readonly overflowReasonLengthNormal: (pct: string) => string
  readonly retryReasonOnlyError: string
  readonly retryReasonNonRetryable: string
  readonly retryReasonOverloaded: string
  readonly retryReasonThrottlingMissing: string
  readonly retryReasonNoMatch: string
  readonly actions: Readonly<Record<TriageActionId, TriageActionCopy>>
  readonly modelLabel: string
  readonly modelControlAria: string
  readonly cliffToolbarAria: string
  readonly cliffBtn272000: string
  readonly cliffBtn272001: string
  readonly cliffBtnOpus5m: string
  readonly cliffBtnOpus1h: string
  readonly newInputSliderLabel: (cacheRead: string) => string
  readonly newInputThumbAria: string
  readonly cache1hSliderLabel: string
  readonly cache1hThumbAria: string
  readonly cliffMeterLabel: string
  readonly cliffCrossedSuffix: string
  readonly cliffAxisMark: string
  readonly breakdownTitle: string
  readonly colItem: string
  readonly colTokens: string
  readonly colRate: string
  readonly colAmount: string
  readonly cacheWrite1hNote: (tokens: string) => string
  readonly totalCardTitle: string
  readonly tierGptHigh: string
  readonly tierGptBase: string
  readonly tierOpusFlat: string
  readonly ratioVsBaseChip: (ratio: string) => string
  readonly referenceBenchmarks: string
  readonly costInvariantGptCliff: string
  readonly costInvariantGptBase: (totalInput: string) => string
  readonly costInvariantOpus: string
}

export const PI_OVERFLOW_COST_LAB_COPY: Record<SiteLocale, PiOverflowCostLabCopy> = {
  en: {
    eyebrow: 'CH 2.4 SUPPLEMENT',
    title: 'Interactive Lab · Failure Triage & Tiered Pricing Cliff',
    tabsAria: 'Failure triage and tiered pricing views',
    tabTriage: 'Failure Triage Order',
    tabCost: 'Tiered Pricing Cliff',
    presetsLabel: 'Error & Edge-Case Presets',
    presetsToolbarAria: 'Error response preset scenarios',
    presets: {
      'anthropic-overflow': {
        label: 'Anthropic Overflow Error',
        note: 'Matches /prompt is too long/i among the 25 provider overflow regexes, without a throttling prefix.',
      },
      'bedrock-formatted': {
        label: 'Bedrock Formatted Throttle',
        note: 'The Bedrock adapter formats this as "Throttling error: …" (bedrock-converse-stream.ts:375): overflow detection excludes that prefix, yet the retryable list lacks "throttling"—so it neither compacts nor retries!',
      },
      'bedrock-raw': {
        label: 'Bedrock Raw ThrottlingException',
        note: 'If overflow detection sees the raw SDK text "ThrottlingException:", the exclusion prefix fails to match, and /too many tokens/i misclassifies it as context overflow and triggers compaction!',
      },
      'overloaded-529': {
        label: '529 Overloaded',
        note: 'Not an overflow; bypasses quota/billing exclusions and matches the retryable overload pattern → triggers 2s / 4s / 8s exponential backoff retries.',
      },
      quota: {
        label: 'Quota Exhausted',
        note: 'isRetryableAssistantError checks the non-retryable list first (insufficient_quota / quota exceeded / billing), failing immediately without wasting retry attempts.',
      },
      'silent-stop': {
        label: 'Silent stop Overflow',
        note: 'Even when stopReason === "stop" (e.g., z.ai), isContextOverflow still returns true whenever input + cacheRead strictly exceeds the 200,000 window. Drag the slider below 200,000 to watch it flip.',
      },
      'length-99': {
        label: '99% Window length Zero-Output',
        note: 'Condition 3 (e.g., Xiaomi MiMo): stopReason === "length", output === 0, and input + cacheRead ≥ 99% of window (198,000). Lower the slider to 197,000 and it is no longer classified as overflow.',
      },
    },
    triageSliderLabel: 'input + cacheRead (vs. 200,000 context window)',
    triageSliderThumbAria: 'Triage input plus cacheRead token total',
    triageMeterLabel: 'Triage Context Window Usage',
    payloadCardTitle: 'Simulated Response Payload',
    noErrorMessage: '(no error message)',
    cardOverflowTitle: '① isContextOverflow (Runs First)',
    cardRetryTitle: '② isRetryableAssistantError (Runs Second)',
    retryShortCircuited: 'Short-circuited by overflow triage',
    cardActionTitle: '③ Final Pi Action',
    overflowReasonNone: 'Matched none of the 3 context-overflow conditions',
    overflowReasonRawThrottleMisclassified:
      'Missed the "Throttling error:" exclusion prefix and was misclassified as overflow by /too many tokens/i',
    overflowReasonProviderPattern: 'Matched provider overflow pattern (prompt is too long)',
    overflowReasonFormattedThrottleExcluded: 'Matched "Throttling error:" throttle exclusion rule → false',
    overflowReasonSilentStopOverflow: (tokens, windowSize) =>
      `Silent overflow: stopReason="stop" and ${tokens} > ${windowSize}`,
    overflowReasonWithinWindow: (tokens, windowSize) => `Within window: ${tokens} ≤ ${windowSize}`,
    overflowReasonLengthOverflow: (pct) => `Length overflow: output=0 and usage ${pct}% ≥ 99.0%`,
    overflowReasonLengthNormal: (pct) =>
      `Usage ${pct}% < 99.0%; treated as standard maxTokens truncation`,
    retryReasonOnlyError: 'isRetryableAssistantError only inspects stopReason === "error"',
    retryReasonNonRetryable: 'Matched non-retryable rule first (insufficient_quota / billing) → false',
    retryReasonOverloaded:
      'Passed non-retryable filter and matched retryable pattern (529 Overloaded) → true',
    retryReasonThrottlingMissing:
      'Retryable regex list does not contain the "throttling" keyword → false',
    retryReasonNoMatch: 'Matched no retryable provider pattern → false',
    actions: {
      'compact-retry': {
        label: 'Compact & Retry',
        desc: 'Runs context compaction first, hides the failed response, then calls agent.continue().',
      },
      'backoff-retry': {
        label: 'Backoff Retry',
        desc: 'Waits baseDelayMs × 2^(attempt-1) (2s / 4s / 8s) before retrying.',
      },
      'fail-fast': {
        label: 'Fail Immediately',
        desc: 'Aborts this run and surfaces the error upstream without retrying or compacting.',
      },
      'normal-end': {
        label: 'Normal End / Standard Truncation',
        desc: 'Neither overflow nor error recovery was triggered; the turn completes normally.',
      },
    },
    modelLabel: 'Model',
    modelControlAria: 'Pricing model selection',
    cliffToolbarAria: 'Pricing cliff quick presets',
    cliffBtn272000: 'Stop at 272,000 Threshold',
    cliffBtn272001: '+1 Token to Cross 272,001',
    cliffBtnOpus5m: 'Opus Default 5m Cache',
    cliffBtnOpus1h: 'Opus 1h Cache (2× input)',
    newInputSliderLabel: (cacheRead) => `New input (fixed cacheRead = ${cacheRead}, output = 1,000)`,
    newInputThumbAria: 'New input token count for cost calculation',
    cache1hSliderLabel: '1-hour cache write cacheWrite1h (billed at base input rate × 2)',
    cache1hThumbAria: 'Anthropic 1-hour cache write token count',
    cliffMeterLabel: 'Total Billed Input vs. 272,000 Cliff Threshold',
    cliffCrossedSuffix: ' (Crossed tiered cliff!)',
    cliffAxisMark: '▲ 272,000 Tier Threshold (inputTokens > 272,000)',
    breakdownTitle: 'Per-Request Itemized Cost Breakdown',
    colItem: 'Item',
    colTokens: 'Tokens',
    colRate: 'Rate ($/1M)',
    colAmount: 'Cost',
    cacheWrite1hNote: (tokens) => `(incl. 1h ${tokens})`,
    totalCardTitle: 'TOTAL COST · Tiered Repricing Shock',
    tierGptHigh: 'Upper tier active (entire request repriced, incl. output)',
    tierGptBase: 'Base tier active (≤ 272,000)',
    tierOpusFlat: 'No tier threshold (watch 1h cache at 2× input)',
    ratioVsBaseChip: (ratio) => `vs. $0.490000 ≈ ${ratio}×`,
    referenceBenchmarks: [
      'Source benchmark reference (ai/models.ts:1198):',
      'gpt-5.5 @ 272,000 → $0.490000',
      'gpt-5.5 @ 272,001 → $0.965010 (+1 token ≈ 2×)',
      'opus-5-5 5m cache → $0.148000',
      'opus-5-5 1h cache → $0.208000 (cacheWrite $0.10→$0.16)',
    ].join('\n'),
    costInvariantGptCliff:
      'Crossed the 272,000 cliff! calculateCost() determines the tier using input + cacheRead + cacheWrite. Once strictly above 272,000, the higher tier reprices every component of the entire request—not only do input ($5→$10) and cacheRead ($0.5→$1) double, even the 1,000 output tokens jump from $30/M to $45/M.',
    costInvariantGptBase: (totalInput) =>
      `Current total input ${totalInput} ≤ 272,000, matching base rates. Click "+1 Token to Cross 272,001" to see how adding a single new input token makes the total bill jump from $0.490000 to $0.965010.`,
    costInvariantOpus:
      'claude-opus-5-5 has no 272k tier cliff, but 1-hour cache writes (cacheWrite1h) are billed at 2× the base input rate ($4 × 2 = $8/M) instead of the default cache write rate ($5/M): writing 20,000 tokens rises from $0.100000 to $0.160000.',
  },
  'zh-CN': {
    eyebrow: 'CH 2.4 SUPPLEMENT',
    title: '互动实验室 · 请求失败分诊与分级计费悬崖',
    tabsAria: '请求失败与计费分析视图',
    tabTriage: '失败分诊顺序',
    tabCost: '分级计费悬崖',
    presetsLabel: '错误与边界预设',
    presetsToolbarAria: '错误响应预设场景',
    presets: {
      'anthropic-overflow': {
        label: 'Anthropic 溢出报错',
        note: '匹配 25 种厂商溢出正则中的 /prompt is too long/i，且不含限流前缀。',
      },
      'bedrock-formatted': {
        label: 'Bedrock 格式化限流',
        note: 'Bedrock 适配器格式化为 "Throttling error: …"（bedrock-converse-stream.ts:375）：溢出检查排除了该前缀，但可重试列表没有 "throttling"，结果既不压缩也不重试！',
      },
      'bedrock-raw': {
        label: 'Bedrock 原始 ThrottlingException',
        note: '若溢出检查直接遇到原始 SDK 文本 "ThrottlingException:"，排除前缀失效，/too many tokens/i 误判为上下文溢出并触发压缩！',
      },
      'overloaded-529': {
        label: '529 Overloaded',
        note: '不是溢出；不命中配额/计费排除词，命中可重试过载模式 → 触发 2s / 4s / 8s 指数退避重试。',
      },
      quota: {
        label: '额度耗尽',
        note: 'isRetryableAssistantError 先检查不可重试列表（insufficient_quota / quota exceeded / billing），直接失败不浪费重试次数。',
      },
      'silent-stop': {
        label: '静默 stop 溢出',
        note: '即使 stopReason === "stop"（如 z.ai），只要 input + cacheRead 严格超过 200,000 窗口，isContextOverflow 仍返回 true。尝试拖动滑块降至 200,000 以下观察翻转。',
      },
      'length-99': {
        label: '99% 窗口 length 零输出',
        note: '条件 3（如 Xiaomi MiMo）：stopReason === "length"、output === 0 且 input + cacheRead ≥ 99% 窗口（198,000）。滑块降到 197,000 即不再判定为溢出。',
      },
    },
    triageSliderLabel: 'input + cacheRead（对照 200,000 上下文窗口）',
    triageSliderThumbAria: '分诊输入与缓存读取总量',
    triageMeterLabel: '分诊上下文窗口占比',
    payloadCardTitle: '模拟响应载荷',
    noErrorMessage: '(无错误文本)',
    cardOverflowTitle: '① isContextOverflow（先执行）',
    cardRetryTitle: '② isRetryableAssistantError（后执行）',
    retryShortCircuited: '已被溢出分诊短路',
    cardActionTitle: '③ Pi 最终处置动作',
    overflowReasonNone: '未命中 3 种上下文溢出条件',
    overflowReasonRawThrottleMisclassified:
      '未命中 "Throttling error:" 排除前缀，被 /too many tokens/i 误匹配为溢出',
    overflowReasonProviderPattern: '命中厂商溢出模式（prompt is too long）',
    overflowReasonFormattedThrottleExcluded: '命中 "Throttling error:" 限流排除规则 → false',
    overflowReasonSilentStopOverflow: (tokens, windowSize) =>
      `静默溢出：stopReason="stop" 且 ${tokens} > ${windowSize}`,
    overflowReasonWithinWindow: (tokens, windowSize) => `未超过窗口：${tokens} ≤ ${windowSize}`,
    overflowReasonLengthOverflow: (pct) => `长度溢出：output=0 且占用 ${pct}% ≥ 99.0%`,
    overflowReasonLengthNormal: (pct) => `占用 ${pct}% < 99.0%，按普通 maxTokens 截断处理`,
    retryReasonOnlyError: 'isRetryableAssistantError 仅检查 stopReason === "error"',
    retryReasonNonRetryable: '先命中不可重试规则（insufficient_quota / billing）→ false',
    retryReasonOverloaded: '通过不可重试排除并命中可重试模式（529 Overloaded）→ true',
    retryReasonThrottlingMissing: '可重试正则表中不包含 "throttling" 关键词 → false',
    retryReasonNoMatch: '未命中可重试提供商模式 → false',
    actions: {
      'compact-retry': {
        label: '压缩并重试',
        desc: '先执行上下文压缩，隐藏失败响应后调用 agent.continue()。',
      },
      'backoff-retry': {
        label: '退避重试',
        desc: '按 baseDelayMs × 2^(attempt-1)（2s / 4s / 8s）等待后重试。',
      },
      'fail-fast': {
        label: '直接失败',
        desc: '终止本次运行并将错误向上游暴露，不再重试也不压缩。',
      },
      'normal-end': {
        label: '正常结束 / 常规截断',
        desc: '未触发溢出或错误恢复，正常结束本轮。',
      },
    },
    modelLabel: '模型',
    modelControlAria: '计费模型目录选择',
    cliffToolbarAria: '计费悬崖快速定位',
    cliffBtn272000: '停在 272,000 临界点',
    cliffBtn272001: '加 1 Token 跨过 272,001',
    cliffBtnOpus5m: 'Opus 默认 5m 缓存',
    cliffBtnOpus1h: 'Opus 1h 缓存 (2× input)',
    newInputSliderLabel: (cacheRead) =>
      `新输入 input（固定 cacheRead = ${cacheRead}，output = 1,000）`,
    newInputThumbAria: '计费新输入 Token 数量',
    cache1hSliderLabel: '1 小时缓存写入 cacheWrite1h（按基础 input 费率 × 2 计费）',
    cache1hThumbAria: 'Anthropic 1 小时缓存写入量',
    cliffMeterLabel: '计费总输入相对 272,000 悬崖阈值',
    cliffCrossedSuffix: '（已跨过阶梯悬崖！）',
    cliffAxisMark: '▲ 272,000 阶梯阈值 (inputTokens > 272,000)',
    breakdownTitle: '单次请求逐项计费明细',
    colItem: '项',
    colTokens: 'Token',
    colRate: '费率 ($/1M)',
    colAmount: '金额',
    cacheWrite1hNote: (tokens) => `(含 1h ${tokens})`,
    totalCardTitle: 'TOTAL COST · 阶梯重定价冲击',
    tierGptHigh: '高阶梯生效（整单含 output 重定价）',
    tierGptBase: '基础阶梯生效（≤ 272,000）',
    tierOpusFlat: '无阶梯阈值（关注 1h 缓存 2× input）',
    ratioVsBaseChip: (ratio) => `相对 $0.490000 ≈ ${ratio}×`,
    referenceBenchmarks: [
      '原书实测对照（ai/models.ts:1198）：',
      'gpt-5.5 @ 272,000 → $0.490000',
      'gpt-5.5 @ 272,001 → $0.965010（+1 token ≈ 2×）',
      'opus-5-5 5m 缓存  → $0.148000',
      'opus-5-5 1h 缓存  → $0.208000（cacheWrite $0.10→$0.16）',
    ].join('\n'),
    costInvariantGptCliff:
      '已跨越 272,000 悬崖！calculateCost() 按 input + cacheRead + cacheWrite 的总和判定阶梯，一旦严格大于 272,000，新阶梯会为整次请求的每一部分重新定价——不仅 input 翻倍 ($5→$10)、cacheRead 翻倍 ($0.5→$1)，连 1,000 个 output token 也从 $30/M 涨到 $45/M。',
    costInvariantGptBase: (totalInput) =>
      `当前总输入 ${totalInput} ≤ 272,000，命中基础费率。点击「加 1 Token 跨过 272,001」即可观察仅增加 1 个新输入 token 如何令总账单从 $0.490000 跃升至 $0.965010。`,
    costInvariantOpus:
      'claude-opus-5-5 没有 272k 阶梯，但 1 小时缓存写入（cacheWrite1h）按基础 input 费率的 2 倍（$4 × 2 = $8/M）而非默认缓存写入费率（$5/M）计费：20,000 token 的写入费用从 $0.100000 升至 $0.160000。',
  },
  ja: {
    eyebrow: 'CH 2.4 SUPPLEMENT',
    title: '対話ラボ · リクエスト障害分類と段階課金クリフ',
    tabsAria: 'リクエスト障害分類と課金分析ビュー',
    tabTriage: '障害分類の実行順',
    tabCost: '段階課金クリフ',
    presetsLabel: 'エラー・境界ケースプリセット',
    presetsToolbarAria: 'エラー応答プリセットシナリオ',
    presets: {
      'anthropic-overflow': {
        label: 'Anthropic オーバーフローエラー',
        note: '25 種類のプロバイダ別オーバーフロー正規表現のうち /prompt is too long/i に一致し、スロットリング接頭辞も含みません。',
      },
      'bedrock-formatted': {
        label: 'Bedrock 整形済みスロットリング',
        note: 'Bedrock アダプタは "Throttling error: …" と整形します（bedrock-converse-stream.ts:375）。オーバーフロー判定はこの接頭辞を除外しますが、リトライ対象一覧に "throttling" がないため、圧縮もリトライも行われません！',
      },
      'bedrock-raw': {
        label: 'Bedrock 生の ThrottlingException',
        note: 'オーバーフロー判定が SDK 生テキスト "ThrottlingException:" に直接遭遇すると除外接頭辞が効かず、/too many tokens/i がコンテキストオーバーフローと誤認して圧縮を発火させます！',
      },
      'overloaded-529': {
        label: '529 Overloaded',
        note: 'オーバーフローではありません。クォータ／課金の除外語に該当せず、リトライ可能な過負荷パターンに一致 → 2s / 4s / 8s の指数バックオフでリトライします。',
      },
      quota: {
        label: 'クォータ枯渇',
        note: 'isRetryableAssistantError はまずリトライ不可リスト（insufficient_quota / quota exceeded / billing）を確認し、リトライ回数を浪費せず即座に失敗させます。',
      },
      'silent-stop': {
        label: 'サイレント stop オーバーフロー',
        note: 'stopReason === "stop"（例：z.ai）であっても、input + cacheRead が 200,000 ウィンドウを厳密に超えれば isContextOverflow は true を返します。スライダーを 200,000 以下に下げて反転を確認してください。',
      },
      'length-99': {
        label: '99% ウィンドウ length ゼロ出力',
        note: '条件 3（例：Xiaomi MiMo）：stopReason === "length"、output === 0、かつ input + cacheRead ≥ ウィンドウの 99%（198,000）。スライダーを 197,000 に下げるとオーバーフロー判定が解除されます。',
      },
    },
    triageSliderLabel: 'input + cacheRead（200,000 コンテキストウィンドウ基準）',
    triageSliderThumbAria: '障害分類用の入力とキャッシュ読取トークン合計',
    triageMeterLabel: '障害分類コンテキストウィンドウ使用率',
    payloadCardTitle: '模擬レスポンスペイロード',
    noErrorMessage: '(エラーテキストなし)',
    cardOverflowTitle: '① isContextOverflow（先に実行）',
    cardRetryTitle: '② isRetryableAssistantError（後に実行）',
    retryShortCircuited: 'オーバーフロー判定で短絡済み',
    cardActionTitle: '③ Pi の最終アクション',
    overflowReasonNone: '3 種類のコンテキストオーバーフロー条件のいずれにも該当しません',
    overflowReasonRawThrottleMisclassified:
      '"Throttling error:" の除外接頭辞に一致せず、/too many tokens/i によりオーバーフローと誤判定',
    overflowReasonProviderPattern: 'プロバイダ別オーバーフローパターンに一致（prompt is too long）',
    overflowReasonFormattedThrottleExcluded:
      '"Throttling error:" のスロットリング除外ルールに一致 → false',
    overflowReasonSilentStopOverflow: (tokens, windowSize) =>
      `サイレントオーバーフロー：stopReason="stop" かつ ${tokens} > ${windowSize}`,
    overflowReasonWithinWindow: (tokens, windowSize) =>
      `ウィンドウ内：${tokens} ≤ ${windowSize}`,
    overflowReasonLengthOverflow: (pct) =>
      `長さオーバーフロー：output=0 かつ使用率 ${pct}% ≥ 99.0%`,
    overflowReasonLengthNormal: (pct) =>
      `使用率 ${pct}% < 99.0% のため通常の maxTokens 打ち切りとして処理`,
    retryReasonOnlyError: 'isRetryableAssistantError は stopReason === "error" のみを検査',
    retryReasonNonRetryable:
      '先にリトライ不可ルール（insufficient_quota / billing）に一致 → false',
    retryReasonOverloaded:
      'リトライ不可除外を通過し、リトライ可能パターン（529 Overloaded）に一致 → true',
    retryReasonThrottlingMissing:
      'リトライ可能正規表現リストに "throttling" キーワードが含まれない → false',
    retryReasonNoMatch: 'リトライ可能なプロバイダパターンに一致せず → false',
    actions: {
      'compact-retry': {
        label: '圧縮してリトライ',
        desc: 'まずコンテキスト圧縮を実行し、失敗レスポンスを隠したうえで agent.continue() を呼び出します。',
      },
      'backoff-retry': {
        label: 'バックオフリトライ',
        desc: 'baseDelayMs × 2^(attempt-1)（2s / 4s / 8s）待機してからリトライします。',
      },
      'fail-fast': {
        label: '即座に失敗',
        desc: '今回の実行を中断してエラーを上位へ返し、リトライも圧縮も行いません。',
      },
      'normal-end': {
        label: '正常終了 / 通常打ち切り',
        desc: 'オーバーフローやエラー復旧は発火せず、このターンは通常通り終了します。',
      },
    },
    modelLabel: 'モデル',
    modelControlAria: '課金モデル選択',
    cliffToolbarAria: '課金クリフ クイック設定',
    cliffBtn272000: '272,000 境界で停止',
    cliffBtn272001: '+1 Token で 272,001 を突破',
    cliffBtnOpus5m: 'Opus 標準 5m キャッシュ',
    cliffBtnOpus1h: 'Opus 1h キャッシュ (2× input)',
    newInputSliderLabel: (cacheRead) =>
      `新規入力 input（固定 cacheRead = ${cacheRead}、output = 1,000）`,
    newInputThumbAria: '課金用の新規入力トークン数',
    cache1hSliderLabel: '1 時間キャッシュ書込 cacheWrite1h（基本 input 単価 × 2 で課金）',
    cache1hThumbAria: 'Anthropic 1 時間キャッシュ書込トークン数',
    cliffMeterLabel: '課金対象入力合計と 272,000 クリフ閾値の比較',
    cliffCrossedSuffix: '（段階課金クリフを突破！）',
    cliffAxisMark: '▲ 272,000 段階閾値 (inputTokens > 272,000)',
    breakdownTitle: '1 リクエストあたりの項目別課金内訳',
    colItem: '項目',
    colTokens: 'Token',
    colRate: '単価 ($/1M)',
    colAmount: '金額',
    cacheWrite1hNote: (tokens) => `(うち 1h ${tokens})`,
    totalCardTitle: 'TOTAL COST · 段階再課金インパクト',
    tierGptHigh: '上位段階が適用（output 含めリクエスト全体を再課金）',
    tierGptBase: '基本段階が適用（≤ 272,000）',
    tierOpusFlat: '段階閾値なし（1h キャッシュの 2× input に注目）',
    ratioVsBaseChip: (ratio) => `$0.490000 比 ≈ ${ratio}×`,
    referenceBenchmarks: [
      '原書実測リファレンス（ai/models.ts:1198）：',
      'gpt-5.5 @ 272,000      → $0.490000',
      'gpt-5.5 @ 272,001      → $0.965010（+1 token ≈ 2×）',
      'opus-5-5 5m キャッシュ → $0.148000',
      'opus-5-5 1h キャッシュ → $0.208000（cacheWrite $0.10→$0.16）',
    ].join('\n'),
    costInvariantGptCliff:
      '272,000 のクリフを突破しました！calculateCost() は input + cacheRead + cacheWrite の合計で課金段階を判定し、272,000 を厳密に超えるとリクエスト全体の全項目が上位単価で再計算されます——input（$5→$10）と cacheRead（$0.5→$1）が倍増するだけでなく、1,000 output トークンまで $30/M から $45/M へ跳ね上がります。',
    costInvariantGptBase: (totalInput) =>
      `現在の入力合計は ${totalInput} ≤ 272,000 で基本単価が適用されています。「+1 Token で 272,001 を突破」を押すと、新規入力をわずか 1 トークン増やすだけで総額が $0.490000 から $0.965010 へ急騰する様子を確認できます。`,
    costInvariantOpus:
      'claude-opus-5-5 には 272k の段階閾値はありませんが、1 時間キャッシュ書込（cacheWrite1h）は標準キャッシュ書込単価（$5/M）ではなく基本 input 単価の 2 倍（$4 × 2 = $8/M）で課金されます。20,000 トークンの書込費用は $0.100000 から $0.160000 に増加します。',
  },
  ko: {
    eyebrow: 'CH 2.4 SUPPLEMENT',
    title: '인터랙티브 랩 · 요청 실패 분류 및 계단식 요금 절벽',
    tabsAria: '요청 실패 분류 및 요금 분석 뷰',
    tabTriage: '실패 분류 순서',
    tabCost: '계단식 요금 절벽',
    presetsLabel: '오류 및 경계 조건 프리셋',
    presetsToolbarAria: '오류 응답 프리셋 시나리오',
    presets: {
      'anthropic-overflow': {
        label: 'Anthropic 오버플로 오류',
        note: '25개 프로바이더 오버플로 정규식 중 /prompt is too long/i에 일치하며 스로틀링 접두사가 없습니다.',
      },
      'bedrock-formatted': {
        label: 'Bedrock 포맷된 스로틀링',
        note: 'Bedrock 어댑터는 이를 "Throttling error: …"로 포맷합니다(bedrock-converse-stream.ts:375). 오버플로 검사는 이 접두사를 제외하지만 재시도 가능 목록에 "throttling"이 없어, 압축도 재시도도 실행되지 않습니다!',
      },
      'bedrock-raw': {
        label: 'Bedrock 원본 ThrottlingException',
        note: '오버플로 검사가 원본 SDK 텍스트 "ThrottlingException:"을 그대로 만나면 제외 접두사가 적용되지 않아 /too many tokens/i가 컨텍스트 오버플로로 오판하고 압축을 트리거합니다!',
      },
      'overloaded-529': {
        label: '529 Overloaded',
        note: '오버플로가 아닙니다. 할당량/결제 제외 규칙을 통과하고 재시도 가능한 과부하 패턴에 일치 → 2s / 4s / 8s 지수 백오프 재시도를 트리거합니다.',
      },
      quota: {
        label: '할당량 소진',
        note: 'isRetryableAssistantError가 재시도 불가 목록(insufficient_quota / quota exceeded / billing)을 먼저 확인해 재시도 횟수를 낭비하지 않고 즉시 실패 처리합니다.',
      },
      'silent-stop': {
        label: '조용한 stop 오버플로',
        note: 'stopReason === "stop"(예: z.ai)이더라도 input + cacheRead가 200,000 윈도우를 엄격히 초과하면 isContextOverflow는 true를 반환합니다. 슬라이더를 200,000 아래로 내려 전환을 확인해 보세요.',
      },
      'length-99': {
        label: '99% 윈도우 length 무출력',
        note: '조건 3(예: Xiaomi MiMo): stopReason === "length", output === 0, 그리고 input + cacheRead ≥ 윈도우의 99%(198,000). 슬라이더를 197,000으로 내리면 더 이상 오버플로로 판정되지 않습니다.',
      },
    },
    triageSliderLabel: 'input + cacheRead (200,000 컨텍스트 윈도우 대비)',
    triageSliderThumbAria: '분류용 입력 및 캐시 읽기 토큰 합계',
    triageMeterLabel: '분류 컨텍스트 윈도우 점유율',
    payloadCardTitle: '시뮬레이션 응답 페이로드',
    noErrorMessage: '(오류 메시지 없음)',
    cardOverflowTitle: '① isContextOverflow (먼저 실행)',
    cardRetryTitle: '② isRetryableAssistantError (나중에 실행)',
    retryShortCircuited: '오버플로 분류로 단락됨',
    cardActionTitle: '③ Pi 최종 처리 동작',
    overflowReasonNone: '3가지 컨텍스트 오버플로 조건 중 어느 것에도 해당하지 않음',
    overflowReasonRawThrottleMisclassified:
      '"Throttling error:" 제외 접두사에 걸리지 않아 /too many tokens/i에 의해 오버플로로 오탐됨',
    overflowReasonProviderPattern: '프로바이더 오버플로 패턴에 일치 (prompt is too long)',
    overflowReasonFormattedThrottleExcluded: '"Throttling error:" 스로틀링 제외 규칙에 일치 → false',
    overflowReasonSilentStopOverflow: (tokens, windowSize) =>
      `조용한 오버플로: stopReason="stop" 및 ${tokens} > ${windowSize}`,
    overflowReasonWithinWindow: (tokens, windowSize) => `윈도우 범위 내: ${tokens} ≤ ${windowSize}`,
    overflowReasonLengthOverflow: (pct) => `길이 오버플로: output=0 및 사용률 ${pct}% ≥ 99.0%`,
    overflowReasonLengthNormal: (pct) =>
      `사용률 ${pct}% < 99.0%이므로 일반 maxTokens 잘림으로 처리`,
    retryReasonOnlyError: 'isRetryableAssistantError는 stopReason === "error"일 때만 검사',
    retryReasonNonRetryable:
      '재시도 불가 규칙(insufficient_quota / billing)에 먼저 일치 → false',
    retryReasonOverloaded:
      '재시도 불가 필터를 통과하고 재시도 가능 패턴(529 Overloaded)에 일치 → true',
    retryReasonThrottlingMissing: '재시도 가능 정규식 목록에 "throttling" 키워드가 없음 → false',
    retryReasonNoMatch: '재시도 가능한 프로바이더 패턴에 일치하지 않음 → false',
    actions: {
      'compact-retry': {
        label: '압축 후 재시도',
        desc: '먼저 컨텍스트 압축을 실행하고 실패 응답을 숨긴 뒤 agent.continue()를 호출합니다.',
      },
      'backoff-retry': {
        label: '백오프 재시도',
        desc: 'baseDelayMs × 2^(attempt-1) (2s / 4s / 8s)만큼 대기한 뒤 재시도합니다.',
      },
      'fail-fast': {
        label: '즉시 실패',
        desc: '이번 실행을 중단하고 재시도나 압축 없이 오류를 상위로 노출합니다.',
      },
      'normal-end': {
        label: '정상 종료 / 일반 잘림',
        desc: '오버플로나 오류 복구가 트리거되지 않아 이번 턴이 정상 종료됩니다.',
      },
    },
    modelLabel: '모델',
    modelControlAria: '요금 계산 모델 선택',
    cliffToolbarAria: '요금 절벽 빠른 이동',
    cliffBtn272000: '272,000 임계점에 멈추기',
    cliffBtn272001: '+1 토큰으로 272,001 넘기',
    cliffBtnOpus5m: 'Opus 기본 5m 캐시',
    cliffBtnOpus1h: 'Opus 1h 캐시 (2× input)',
    newInputSliderLabel: (cacheRead) =>
      `신규 입력 input (고정 cacheRead = ${cacheRead}, output = 1,000)`,
    newInputThumbAria: '요금 계산용 신규 입력 토큰 수',
    cache1hSliderLabel: '1시간 캐시 쓰기 cacheWrite1h (기본 input 단가 × 2 적용)',
    cache1hThumbAria: 'Anthropic 1시간 캐시 쓰기 토큰 수',
    cliffMeterLabel: '총 과금 입력 대비 272,000 절벽 임계값',
    cliffCrossedSuffix: ' (계단식 절벽 돌파!)',
    cliffAxisMark: '▲ 272,000 계단 임계값 (inputTokens > 272,000)',
    breakdownTitle: '단일 요청 항목별 요금 명세',
    colItem: '항목',
    colTokens: '토큰',
    colRate: '단가 ($/1M)',
    colAmount: '금액',
    cacheWrite1hNote: (tokens) => `(1h ${tokens} 포함)`,
    totalCardTitle: 'TOTAL COST · 계단식 재산정 충격',
    tierGptHigh: '상위 구간 적용 (output 포함 전체 요청 재산정)',
    tierGptBase: '기본 구간 적용 (≤ 272,000)',
    tierOpusFlat: '계단 임계값 없음 (1h 캐시 2× input 주목)',
    ratioVsBaseChip: (ratio) => `$0.490000 대비 ≈ ${ratio}×`,
    referenceBenchmarks: [
      '원서 실측 대조 (ai/models.ts:1198):',
      'gpt-5.5 @ 272,000 → $0.490000',
      'gpt-5.5 @ 272,001 → $0.965010 (+1 token ≈ 2×)',
      'opus-5-5 5m 캐시  → $0.148000',
      'opus-5-5 1h 캐시  → $0.208000 (cacheWrite $0.10→$0.16)',
    ].join('\n'),
    costInvariantGptCliff:
      '272,000 절벽을 넘었습니다! calculateCost()는 input + cacheRead + cacheWrite의 합계로 구간을 판정하며, 272,000을 엄격히 초과하는 순간 요청 전체의 모든 항목이 상위 요율로 재산정됩니다. input($5→$10)과 cacheRead($0.5→$1)가 두 배가 될 뿐만 아니라 1,000개의 output 토큰까지 $30/M에서 $45/M으로 상승합니다.',
    costInvariantGptBase: (totalInput) =>
      `현재 총 입력은 ${totalInput} ≤ 272,000으로 기본 요율이 적용됩니다. "+1 토큰으로 272,001 넘기"를 클릭하면 신규 입력 토큰 단 1개 추가로 총 비용이 $0.490000에서 $0.965010로 급등하는 모습을 확인할 수 있습니다.`,
    costInvariantOpus:
      'claude-opus-5-5에는 272k 계단 임계값이 없지만, 1시간 캐시 쓰기(cacheWrite1h)는 기본 캐시 쓰기 요율($5/M)이 아닌 기본 input 요율의 2배($4 × 2 = $8/M)로 과금됩니다. 20,000 토큰의 쓰기 비용이 $0.100000에서 $0.160000으로 올라갑니다.',
  },
}
