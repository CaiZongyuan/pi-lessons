import type { SiteLocale } from '../../lib/i18n'

export type StreamScenarioId = 'success' | 'missing-key' | 'abort-mid' | 'partial-json'

export type StreamStepId =
  | 'ok-1'
  | 'ok-2'
  | 'ok-3'
  | 'ok-4'
  | 'ok-5'
  | 'ok-6'
  | 'ok-7'
  | 'ok-8'
  | 'mk-1'
  | 'mk-2'
  | 'ab-1'
  | 'ab-2'
  | 'ab-3'
  | 'ab-4'
  | 'ab-5'
  | 'ab-6'
  | 'pj-1'
  | 'pj-2'
  | 'pj-3'
  | 'pj-4'

export type LocalizedEventTypeStepId = 'mk-1' | 'mk-2' | 'ab-3' | 'ab-4' | 'ab-5'
export type ParserStageStepId = 'pj-1' | 'pj-2' | 'pj-3' | 'pj-4'

export interface PiStreamingAuthLabCopy {
  readonly presetsGroupAria: string
  readonly presetsLabel: string
  readonly presets: Record<StreamScenarioId, string>
  readonly scenarioSelectLabel: string
  readonly stepToolbarAria: string
  readonly prevEvent: string
  readonly nextEvent: string
  readonly jumpEnd: string
  readonly resetStream: string
  readonly grammarStripAria: string
  readonly grammarErrorNoStart: string
  readonly resizableAria: string
  readonly eventStreamHeading: (step: number, total: number) => string
  readonly pinRefButton: string
  readonly streamScrollAria: string
  readonly timelineAria: string
  readonly pinnedBadge: string
  readonly resizeHandleAria: string
  readonly pathATitle: string
  readonly pathABadge: string
  readonly pathACode: string
  readonly pathBTitle: string
  readonly pathBBadge: string
  readonly pathBCode: string
  readonly parserBoxTitle: string
  readonly accumulatedPartialJsonLabel: string
  readonly savedRefTitle: (seq: number) => string
  readonly refMutatedBadge: (seq: number) => string
  readonly refLiveBadge: string
  readonly snapshotTitle: (seq: number) => string
  readonly snapshotFrozenBadge: (seq: number) => string
  readonly scenarios: Record<StreamScenarioId, { readonly label: string; readonly invariant: string }>
  readonly stepEventTypes: Record<LocalizedEventTypeStepId, string>
  readonly stepPayloads: { readonly 'ok-8': string }
  readonly stepPreviews: { readonly 'mk-1': string }
  readonly stepNotes: Record<StreamStepId, string>
  readonly parserStages: Record<ParserStageStepId, string>
}

export const PI_STREAMING_AUTH_LAB_COPY: Record<SiteLocale, PiStreamingAuthLabCopy> = {
  en: {
    presetsGroupAria: 'Streaming protocol scenario presets',
    presetsLabel: 'What if…?',
    presets: {
      success: 'Full 3-block stream + partial overwrite',
      'missing-key': 'Missing API Key: dual-path comparison',
      'abort-mid': 'Abort after first delta',
      'partial-json': 'Live partial JSON argument repair',
    },
    scenarioSelectLabel: 'Streaming protocol scenario',
    stepToolbarAria: 'Stream event step controls',
    prevEvent: 'Previous event',
    nextEvent: 'Next event',
    jumpEnd: 'Jump to end',
    resetStream: 'Reset stream lab',
    grammarStripAria: 'Event grammar state position',
    grammarErrorNoStart: 'setup failed → error (no start)',
    resizableAria: 'Event timeline and partial reference comparison pane',
    eventStreamHeading: (step, total) => `EVENT STREAM (Step ${step} / ${total})`,
    pinRefButton: 'Capture ref at this event',
    streamScrollAria: 'Streaming event list scroll region',
    timelineAria: 'AssistantMessageEvent sequence',
    pinnedBadge: 'Captured',
    resizeHandleAria: 'Drag to resize event timeline and object snapshot panes',
    pathATitle: 'Path A: Models.stream() (async auth)',
    pathABadge: 'No sync throw · no start',
    pathACode: `const stream = models.stream(model, ctx) // Returns stream synchronously!
for await (const ev of stream) {
  // First event received directly:
  // { type: "error", reason: "error",
  //   error: { stopReason: "error",
  //            errorMessage: "Provider is not configured: nokey" } }
}`,
    pathBTitle: 'Path B: Direct adapter.streamSimple()',
    pathBBadge: 'Throws synchronously',
    pathBCode: `// ai/api/anthropic-messages.ts:933
assertRequestAuth(options) // Checked synchronously before stream creation!
// → throw Error("Missing API key")
// Caller never receives an AssistantMessageEventStream instance`,
    parserBoxTitle: 'parseStreamingJson() live parsing',
    accumulatedPartialJsonLabel: 'Accumulated partialJson:',
    savedRefTitle: (seq) => `savedRef = event.partial (ref saved at #${seq})`,
    refMutatedBadge: (seq) => `ref#0x1A mutated in place by #${seq}!`,
    refLiveBadge: 'ref#0x1A points to live output',
    snapshotTitle: (seq) => `snapshot = structuredClone(event.partial) (deep-cloned at #${seq})`,
    snapshotFrozenBadge: (seq) => `clone#${seq} frozen`,
    scenarios: {
      success: {
        label: 'Normal: thinking + text + toolCall',
        invariant:
          'Shared live partial object (ref#0x1A): adapters like Anthropic push the exact same output reference in every event. Saving only the reference at event #3 instead of deep-cloning means it has already been mutated in place by event #8!',
      },
      'missing-key': {
        label: 'Missing API Key: Models.stream() vs direct adapter',
        invariant:
          'Common pitfall (Figure 2.4): Models.stream() returns a stream synchronously via lazyStream, and a missing key in background applyAuth emits a single error event without start; calling adapter streamSimple() directly runs assertRequestAuth before stream creation and throws synchronously!',
      },
      'abort-mid': {
        label: 'Abort after text_delta #1',
        invariant:
          'Aborting a stream ($abort capture): after the consumer triggers signal.abort() at event #3, the 3 already-queued deltas are still delivered; the final message preserves all received text with stopReason "aborted" rather than "error".',
      },
      'partial-json': {
        label: 'Incomplete streaming JSON tool arguments',
        invariant:
          'Tool arguments are always a valid object (ai/utils/json-parse.ts:104): on each toolcall_delta, the adapter appends to a temporary partialJson buffer and runs parseStreamingJson (JSON.parse → partial-json repair → fallback {}), never throwing.',
      },
    },
    stepEventTypes: {
      'mk-1': 'Models.stream() returns stream synchronously',
      'mk-2': 'error (no start!)',
      'ab-3': 'text_delta [0] (consumer aborts here!)',
      'ab-4': 'text_delta [0] (queued, still delivered)',
      'ab-5': 'text_delta [0] ×2 (draining remaining queue)',
    },
    stepPayloads: {
      'ok-8': 'reason: "toolUse" · message (no partial)',
    },
    stepPreviews: {
      'mk-1':
        '// No events received yet; background setup() begins:\n// requireChatProvider → applyAuth → getAuth(model)',
    },
    stepNotes: {
      'ok-1': 'Provider accepts the request, allocates an empty output object (ref#0x1A), and pushes start.',
      'ok-2':
        'Appends an empty thinking block at content[0] (follows the "empty on start, grows only via delta" rule).',
      'ok-3':
        'Mutates ref#0x1A.content[0].thinking in place. Ideal point to compare capturing a reference vs deep-cloning!',
      'ok-4': 'thinking_end supplies the authoritative block text; ref#0x1A has been filled in place.',
      'ok-5':
        'The same ref#0x1A.content grows to 2 blocks; an earlier savedRef now "time-travels" and reveals the text block too!',
      'ok-6': 'The text block settles and ref#0x1A.content[1].text finishes concatenating.',
      'ok-7':
        'Appends a toolCall block and repairs truncated JSON on the fly with parseStreamingJson so arguments is always an object.',
      'ok-8':
        'Strips temporary fields and pushes terminal event done (carrying the final message without partial); all later pushes are dropped.',
      'mk-1':
        'Before any await / applyAuth() runs, the caller already holds the stream object, bypassing any outer try/catch.',
      'mk-2':
        'applyAuth throws ModelsError("auth"); lazyStream catches it and pushes the sole terminal error event (skipping start).',
      'ab-1': 'Request is established and an empty output object is initialized.',
      'ab-2': 'Appends an empty text block at content[0].',
      'ab-3':
        'Consumer calls controller.abort() immediately upon receiving the first delta, while subsequent chunks are already buffered upstream.',
      'ab-4':
        'Chunks already queued in the stream buffer are not silently dropped; they keep appending to the shared partial.',
      'ab-5':
        'Once the remaining two queued deltas are delivered, the adapter detects signal.aborted and enters the catch cleanup path.',
      'ab-6':
        'catch strips temporary fields while preserving all generated text and usage, yet transformMessages Pass 2 skips this aborted turn on the next request.',
      'pj-1': 'Initializes the toolCall block with temporary partialJson: "" and arguments: {}.',
      'pj-2':
        'JSON string is unclosed; after JSON.parse fails, partial-json closes the quote and brace to emit { path: "hello.t" } in real time.',
      'pj-3':
        'Object keys grow to path and limit; UI reads partial.content[i].arguments directly for live progress without concatenating deltas.',
      'pj-4':
        'When the block ends, temporary index / partialJson fields are removed to emit a clean final ToolCall object.',
    },
    parserStages: {
      'pj-1': 'Empty string fallback → {}',
      'pj-2': 'partial-json auto-closes unclosed string and object',
      'pj-3': 'partial-json parses partial numeric key → { path, limit: 1 }',
      'pj-4': 'JSON.parse succeeds cleanly · strips temporary partialJson field',
    },
  },
  'zh-CN': {
    presetsGroupAria: '流式协议场景预设',
    presetsLabel: '如果……会怎样？',
    presets: {
      success: '完整三块流 + partial 覆盖',
      'missing-key': '缺 API Key 双路径对照',
      'abort-mid': '首块 delta 后中止',
      'partial-json': '半截 JSON 参数实时修复',
    },
    scenarioSelectLabel: '流式协议场景',
    stepToolbarAria: '流式事件单步控制',
    prevEvent: '上一事件',
    nextEvent: '下一事件',
    jumpEnd: '直达终态',
    resetStream: '重置流式实验',
    grammarStripAria: '事件语法状态位置',
    grammarErrorNoStart: 'setup 失败 → error（无 start）',
    resizableAria: '事件时间轴与 partial 引用对照面板',
    eventStreamHeading: (step, total) => `EVENT STREAM（第 ${step} / ${total} 步）`,
    pinRefButton: '在此事件捕获引用',
    streamScrollAria: '流式事件列表滚动区',
    timelineAria: 'AssistantMessageEvent 事件序列',
    pinnedBadge: '已捕获点',
    resizeHandleAria: '拖动调整事件轴与对象快照面板比例',
    pathATitle: '路径 A：Models.stream()（异步鉴权）',
    pathABadge: '不抛同步异常 · 无 start',
    pathACode: `const stream = models.stream(model, ctx) // 同步返回流！
for await (const ev of stream) {
  // 直接收到第 1 条事件：
  // { type: "error", reason: "error",
  //   error: { stopReason: "error",
  //            errorMessage: "Provider is not configured: nokey" } }
}`,
    pathBTitle: '路径 B：直调 adapter.streamSimple()',
    pathBBadge: '同步抛出异常',
    pathBCode: `// ai/api/anthropic-messages.ts:933
assertRequestAuth(options) // 建流之前同步校验！
// → throw Error("Missing API key")
// 调用方根本拿不到 AssistantMessageEventStream 实例`,
    parserBoxTitle: 'parseStreamingJson() 实时解析',
    accumulatedPartialJsonLabel: '累积 partialJson：',
    savedRefTitle: (seq) => `savedRef = event.partial（在 #${seq} 保存引用）`,
    refMutatedBadge: (seq) => `ref#0x1A 已被 #${seq} 原地覆盖！`,
    refLiveBadge: 'ref#0x1A 指向实时 output',
    snapshotTitle: (seq) => `snapshot = structuredClone(event.partial)（在 #${seq} 深拷贝）`,
    snapshotFrozenBadge: (seq) => `clone#${seq} 原貌冻结`,
    scenarios: {
      success: {
        label: '正常: thinking + text + toolCall',
        invariant:
          '共享实时 partial 对象（ref#0x1A）：Anthropic 等适配器在每个事件中推入同一个 output 引用；若在事件 #3 仅保存引用而非深拷贝，到事件 #8 时它已被原地改写！',
      },
      'missing-key': {
        label: '缺 API Key: Models.stream() vs 直调适配器',
        invariant:
          '易踩的坑（图 2.4）：Models.stream() 经 lazyStream 同步返回流对象，后台 applyAuth 缺密钥只发 1 条无 start 的 error 事件；而直调适配器 streamSimple() 在建流前调用 assertRequestAuth，会同步抛出异常！',
      },
      'abort-mid': {
        label: 'text_delta #1 后中止',
        invariant:
          '中止流式传输（$abort 采集）：消费方在事件 #3 触发 signal.abort() 后，队列中已排队的 3 个 delta 仍会继续送达；最终消息保留全部已收文本，且 stopReason 为 "aborted" 而非 "error"。',
      },
      'partial-json': {
        label: '流式不完整 JSON 工具参数',
        invariant:
          '工具参数始终是合法对象（ai/utils/json-parse.ts:104）：每个 toolcall_delta 到来时适配器拼接临时 partialJson 并调用 parseStreamingJson（修复 JSON.parse → partial-json → 兜底 {}），绝不抛异常。',
      },
    },
    stepEventTypes: {
      'mk-1': 'Models.stream() 同步返回流',
      'mk-2': 'error（无 start！）',
      'ab-3': 'text_delta [0]（消费方此刻 abort！）',
      'ab-4': 'text_delta [0]（已排队仍送达）',
      'ab-5': 'text_delta [0] ×2（残余排空）',
    },
    stepPayloads: {
      'ok-8': 'reason: "toolUse" · message (无 partial)',
    },
    stepPreviews: {
      'mk-1':
        '// 尚未收到任何事件，后台开始执行 setup():\n// requireChatProvider → applyAuth → getAuth(model)',
    },
    stepNotes: {
      'ok-1': '厂商接受请求，创建空 output 对象（ref#0x1A）并推入 start。',
      'ok-2': '在 content[0] 追加空 thinking 块（遵循「start 时为空，仅靠 delta 增长」规则）。',
      'ok-3': '原地修改 ref#0x1A.content[0].thinking。适合在此处捕获引用 vs 深拷贝！',
      'ok-4': 'thinking_end 给出该块权威文本，原对象 ref#0x1A 已被就地追加完整。',
      'ok-5': '同一 ref#0x1A 的 content 增长到 2 个块；早期保存的 savedRef 此时也「穿越」出了 text 块！',
      'ok-6': '文本块收敛，ref#0x1A.content[1].text 完成拼接。',
      'ok-7': '追加 toolCall 块并用 parseStreamingJson 即时解析半截 JSON，保证 arguments 始终是对象。',
      'ok-8': '清除临时字段并推入终止事件 done（携带完整 message，不再携带 partial）；此后任何推入都会被丢弃。',
      'mk-1': '在任何 await / applyAuth() 执行前，调用方已经拿到流对象，不会触发外层 try/catch。',
      'mk-2': 'applyAuth 抛出 ModelsError("auth")，lazyStream 捕获后直接向流推入唯一终止事件 error（跳过 start）。',
      'ab-1': '请求已建立并初始化空 output 对象。',
      'ab-2': '在 content[0] 追加空文本块。',
      'ab-3': '消费方收到首块 delta 立刻调用 controller.abort()！但上游缓冲队列里已有后续分片。',
      'ab-4': '已在流缓冲中排队的分片不会被静默吞掉，继续叠加到共享 partial。',
      'ab-5': '其余两个已排队 delta 全部送达后，适配器检测到 signal.aborted 进入 catch 清理路径。',
      'ab-6': 'catch 剥离临时字段，保留已生成的全部文本与 usage，但下次请求时 transformMessages Pass 2 会跳过此 aborted 轮。',
      'pj-1': '初始化工具调用块，挂上临时字段 partialJson: ""，arguments 初始为 {}。',
      'pj-2': 'JSON 字符串未闭合；JSON.parse 失败后由 partial-json 补全引号与括号，实时输出 { path: "hello.t" }。',
      'pj-3': '对象键增长为 path 与 limit，UI 直接读 partial.content[i].arguments 渲染进度，无需自行拼接 delta。',
      'pj-4': '块停止时删除临时字段 index / partialJson，输出最终干净的 ToolCall 对象。',
    },
    parserStages: {
      'pj-1': '空串兜底 → {}',
      'pj-2': 'partial-json 自动补全未闭合字符串与对象',
      'pj-3': 'partial-json 解析半截数值键 → { path, limit: 1 }',
      'pj-4': 'JSON.parse 精确通过 · 剥离 partialJson 临时字段',
    },
  },
  ja: {
    presetsGroupAria: 'ストリーミングプロトコルシナリオのプリセット',
    presetsLabel: 'もし……こうなったら？',
    presets: {
      success: '3 ブロック完全ストリーム + partial 上書き',
      'missing-key': 'API Key 欠如：2 経路の比較',
      'abort-mid': '最初の delta 受信後に中断',
      'partial-json': '途中 JSON 引数のリアルタイム修復',
    },
    scenarioSelectLabel: 'ストリーミングプロトコルシナリオ',
    stepToolbarAria: 'ストリームイベントのステップ操作',
    prevEvent: '前のイベント',
    nextEvent: '次のイベント',
    jumpEnd: '終端へジャンプ',
    resetStream: 'ストリーム実験をリセット',
    grammarStripAria: 'イベント文法の状態位置',
    grammarErrorNoStart: 'setup 失敗 → error（start なし）',
    resizableAria: 'イベントタイムラインと partial 参照比較パネル',
    eventStreamHeading: (step, total) => `EVENT STREAM（ステップ ${step} / ${total}）`,
    pinRefButton: 'このイベントで参照をキャプチャ',
    streamScrollAria: 'ストリームイベント一覧のスクロール領域',
    timelineAria: 'AssistantMessageEvent イベント列',
    pinnedBadge: 'キャプチャ済み',
    resizeHandleAria: 'ドラッグしてイベントタイムラインとスナップショットパネルの比率を調整',
    pathATitle: '経路 A：Models.stream()（非同期認証）',
    pathABadge: '同期例外なし · start なし',
    pathACode: `const stream = models.stream(model, ctx) // ストリームを同期返却！
for await (const ev of stream) {
  // 最初のイベントとして直接受信:
  // { type: "error", reason: "error",
  //   error: { stopReason: "error",
  //            errorMessage: "Provider is not configured: nokey" } }
}`,
    pathBTitle: '経路 B：adapter.streamSimple() の直接呼び出し',
    pathBBadge: '同期的に例外をスロー',
    pathBCode: `// ai/api/anthropic-messages.ts:933
assertRequestAuth(options) // ストリーム生成前に同期検証！
// → throw Error("Missing API key")
// 呼び出し元は AssistantMessageEventStream インスタンスを受け取れない`,
    parserBoxTitle: 'parseStreamingJson() リアルタイム解析',
    accumulatedPartialJsonLabel: '蓄積された partialJson：',
    savedRefTitle: (seq) => `savedRef = event.partial（#${seq} で参照を保存）`,
    refMutatedBadge: (seq) => `ref#0x1A は #${seq} によりインプレース上書き済み！`,
    refLiveBadge: 'ref#0x1A はライブ output を参照中',
    snapshotTitle: (seq) => `snapshot = structuredClone(event.partial)（#${seq} でディープコピー）`,
    snapshotFrozenBadge: (seq) => `clone#${seq} 原本を凍結`,
    scenarios: {
      success: {
        label: '正常: thinking + text + toolCall',
        invariant:
          '共有ライブ partial オブジェクト（ref#0x1A）：Anthropic などのアダプターは各イベントで同一の output 参照をプッシュします。イベント #3 でディープコピーせず参照だけ保存すると、イベント #8 の時点でインプレース書き換えされてしまいます！',
      },
      'missing-key': {
        label: 'API Key 欠如: Models.stream() vs アダプター直接呼び出し',
        invariant:
          '落とし穴（図 2.4）：Models.stream() は lazyStream 経由でストリームを同期返却し、バックグラウンドの applyAuth でキー欠如時は start なしの error イベントを 1 件だけ流します。一方、アダプターの streamSimple() を直接呼ぶとストリーム生成前に assertRequestAuth が実行され、同期例外がスローされます！',
      },
      'abort-mid': {
        label: 'text_delta #1 の直後に中断',
        invariant:
          'ストリーミング中断（$abort キャプチャ）：コンシューマーがイベント #3 で signal.abort() を呼んでも、すでにキューに入っている 3 件の delta は引き続き配送されます。最終メッセージは受信済みテキストをすべて保持し、stopReason は "error" ではなく "aborted" になります。',
      },
      'partial-json': {
        label: 'ストリーミング中の不完全な JSON ツール引数',
        invariant:
          'ツール引数は常に有効なオブジェクト（ai/utils/json-parse.ts:104）：各 toolcall_delta の到着時にアダプターが一時的な partialJson を連結し、parseStreamingJson（JSON.parse → partial-json 修復 → フォールバック {}）を実行するため例外は発生しません。',
      },
    },
    stepEventTypes: {
      'mk-1': 'Models.stream() がストリームを同期返却',
      'mk-2': 'error（start なし！）',
      'ab-3': 'text_delta [0]（コンシューマーがここで abort！）',
      'ab-4': 'text_delta [0]（キュー済みのため配送継続）',
      'ab-5': 'text_delta [0] ×2（残留キューを排出）',
    },
    stepPayloads: {
      'ok-8': 'reason: "toolUse" · message（partial なし）',
    },
    stepPreviews: {
      'mk-1':
        '// まだイベント未受信、バックグラウンドで setup() を開始:\n// requireChatProvider → applyAuth → getAuth(model)',
    },
    stepNotes: {
      'ok-1': 'プロバイダーがリクエストを受理し、空の output オブジェクト（ref#0x1A）を作成して start をプッシュします。',
      'ok-2': 'content[0] に空の thinking ブロックを追加します（「start 時は空、delta でのみ伸長」の規約に準拠）。',
      'ok-3':
        'ref#0x1A.content[0].thinking をインプレース更新します。参照保存とディープコピーを比較する絶好の地点です！',
      'ok-4': 'thinking_end がこのブロックの確定テキストを返し、元の ref#0x1A がその場で完成します。',
      'ok-5':
        '同じ ref#0x1A の content が 2 ブロックに増え、先に保存していた savedRef にも text ブロックが「タイムリープ」して現れます！',
      'ok-6': 'テキストブロックが収束し、ref#0x1A.content[1].text の連結が完了します。',
      'ok-7':
        'toolCall ブロックを追加し、parseStreamingJson で途中の JSON を即時修復して arguments を常にオブジェクトに保ちます。',
      'ok-8':
        '一時フィールドを削除して終端イベント done（完全な message を持ち、partial は含まない）をプッシュします。以降のプッシュはすべて破棄されます。',
      'mk-1':
        'await / applyAuth() の実行前に呼び出し元はすでにストリームを受け取っているため、外側の try/catch には引っかかりません。',
      'mk-2':
        'applyAuth が ModelsError("auth") をスローし、lazyStream が捕捉して start を飛ばした唯一の終端 error イベントをプッシュします。',
      'ab-1': 'リクエストが確立され、空の output オブジェクトが初期化されます。',
      'ab-2': 'content[0] に空のテキストブロックを追加します。',
      'ab-3':
        'コンシューマーが最初の delta 受信直後に controller.abort() を呼び出しますが、上流バッファには後続チャンクがすでに並んでいます。',
      'ab-4':
        'ストリームバッファに積まれているチャンクは黙って捨てられず、共有 partial に順次追記されます。',
      'ab-5':
        '残りのキュー済み delta 2 件がすべて配送された後、アダプターが signal.aborted を検知して catch のクリーンアップ経路に入ります。',
      'ab-6':
        'catch が一時フィールドを取り除き生成済みテキストと usage を保持しますが、次回リクエスト時に transformMessages Pass 2 がこの aborted ターンをスキップします。',
      'pj-1':
        'ツール呼び出しブロックを初期化し、一時フィールド partialJson: "" と初期値 arguments: {} を設定します。',
      'pj-2':
        'JSON 文字列が閉じていないため JSON.parse は失敗しますが、partial-json が引用符と括弧を補完して { path: "hello.t" } をリアルタイム出力します。',
      'pj-3':
        'キーが path と limit に増え、UI は自前で delta を連結せず partial.content[i].arguments をそのまま読んで進捗を描画できます。',
      'pj-4':
        'ブロック終了時に一時フィールド index / partialJson を削除し、クリーンな最終 ToolCall オブジェクトを出力します。',
    },
    parserStages: {
      'pj-1': '空文字フォールバック → {}',
      'pj-2': 'partial-json が閉じていない文字列とオブジェクトを自動補完',
      'pj-3': 'partial-json が途中の数値キーを解析 → { path, limit: 1 }',
      'pj-4': 'JSON.parse が正常完了 · 一時フィールド partialJson を除去',
    },
  },
  ko: {
    presetsGroupAria: '스트리밍 프로토콜 시나리오 프리셋',
    presetsLabel: '만약 ……라면?',
    presets: {
      success: '3블록 전체 스트림 + partial 덮어쓰기',
      'missing-key': 'API Key 누락 이중 경로 비교',
      'abort-mid': '첫 delta 이후 중단',
      'partial-json': '미완성 JSON 인자 실시간 복구',
    },
    scenarioSelectLabel: '스트리밍 프로토콜 시나리오',
    stepToolbarAria: '스트림 이벤트 단계 제어',
    prevEvent: '이전 이벤트',
    nextEvent: '다음 이벤트',
    jumpEnd: '끝으로 이동',
    resetStream: '스트림 랩 초기화',
    grammarStripAria: '이벤트 문법 상태 위치',
    grammarErrorNoStart: 'setup 실패 → error (start 없음)',
    resizableAria: '이벤트 타임라인과 partial 참조 비교 패널',
    eventStreamHeading: (step, total) => `EVENT STREAM (${step} / ${total}단계)`,
    pinRefButton: '이 이벤트에서 참조 캡처',
    streamScrollAria: '스트림 이벤트 목록 스크롤 영역',
    timelineAria: 'AssistantMessageEvent 이벤트 시퀀스',
    pinnedBadge: '캡처됨',
    resizeHandleAria: '드래그하여 이벤트 타임라인과 객체 스냅샷 패널 비율 조절',
    pathATitle: '경로 A: Models.stream() (비동기 인증)',
    pathABadge: '동기 예외 없음 · start 없음',
    pathACode: `const stream = models.stream(model, ctx) // 스트림을 동기 반환!
for await (const ev of stream) {
  // 첫 번째 이벤트로 바로 수신:
  // { type: "error", reason: "error",
  //   error: { stopReason: "error",
  //            errorMessage: "Provider is not configured: nokey" } }
}`,
    pathBTitle: '경로 B: adapter.streamSimple() 직접 호출',
    pathBBadge: '동기 예외 발생',
    pathBCode: `// ai/api/anthropic-messages.ts:933
assertRequestAuth(options) // 스트림 생성 전에 동기 검증!
// → throw Error("Missing API key")
// 호출자는 AssistantMessageEventStream 인스턴스를 전혀 받지 못함`,
    parserBoxTitle: 'parseStreamingJson() 실시간 파싱',
    accumulatedPartialJsonLabel: '누적 partialJson:',
    savedRefTitle: (seq) => `savedRef = event.partial (#${seq}에서 참조 저장)`,
    refMutatedBadge: (seq) => `ref#0x1A가 #${seq}에 의해 제자리에서 덮어써짐!`,
    refLiveBadge: 'ref#0x1A가 실시간 output을 가리킴',
    snapshotTitle: (seq) => `snapshot = structuredClone(event.partial) (#${seq}에서 깊은 복사)`,
    snapshotFrozenBadge: (seq) => `clone#${seq} 원본 동결`,
    scenarios: {
      success: {
        label: '정상: thinking + text + toolCall',
        invariant:
          '공유 실시간 partial 객체 (ref#0x1A): Anthropic 등 어댑터는 모든 이벤트에 동일한 output 참조를 푸시합니다. 이벤트 #3에서 깊은 복사 대신 참조만 저장하면 이벤트 #8 시점에 이미 제자리에서 덮어써집니다!',
      },
      'missing-key': {
        label: 'API Key 누락: Models.stream() vs 어댑터 직접 호출',
        invariant:
          '자주 빠지는 함정 (그림 2.4): Models.stream()은 lazyStream을 통해 스트림 객체를 동기 반환하며, 백그라운드 applyAuth에서 키가 없으면 start 없이 error 이벤트 1건만 보냅니다. 반면 어댑터의 streamSimple()을 직접 호출하면 스트림 생성 전에 assertRequestAuth가 실행되어 동기 예외를 던집니다!',
      },
      'abort-mid': {
        label: 'text_delta #1 이후 중단',
        invariant:
          '스트리밍 중단 ($abort 캡처): 소비자가 이벤트 #3에서 signal.abort()를 호출해도 이미 큐에 들어 있는 3개의 delta는 계속 전달됩니다. 최종 메시지는 수신된 모든 텍스트를 보존하며 stopReason은 "error"가 아니라 "aborted"가 됩니다.',
      },
      'partial-json': {
        label: '스트리밍 미완성 JSON 도구 인자',
        invariant:
          '도구 인자는 항상 유효한 객체입니다 (ai/utils/json-parse.ts:104): 각 toolcall_delta가 도착할 때마다 어댑터가 임시 partialJson을 이어 붙이고 parseStreamingJson (JSON.parse → partial-json 복구 → 폴백 {})을 호출하므로 절대 예외가 발생하지 않습니다.',
      },
    },
    stepEventTypes: {
      'mk-1': 'Models.stream() 스트림 동기 반환',
      'mk-2': 'error (start 없음!)',
      'ab-3': 'text_delta [0] (소비자가 여기서 abort!)',
      'ab-4': 'text_delta [0] (이미 큐에 있어 계속 전달)',
      'ab-5': 'text_delta [0] ×2 (잔여 큐 배출)',
    },
    stepPayloads: {
      'ok-8': 'reason: "toolUse" · message (partial 없음)',
    },
    stepPreviews: {
      'mk-1':
        '// 아직 수신된 이벤트 없음, 백그라운드에서 setup() 시작:\n// requireChatProvider → applyAuth → getAuth(model)',
    },
    stepNotes: {
      'ok-1': '제공자가 요청을 수락하고 빈 output 객체 (ref#0x1A)를 생성한 뒤 start를 푸시합니다.',
      'ok-2': 'content[0]에 빈 thinking 블록을 추가합니다 ("start 시점에는 비어 있고 delta로만 증가" 규칙 준수).',
      'ok-3': 'ref#0x1A.content[0].thinking을 제자리에서 수정합니다. 참조 저장과 깊은 복사를 비교하기에 딱 좋은 시점입니다!',
      'ok-4': 'thinking_end가 이 블록의 확정 텍스트를 제공하며 원본 객체 ref#0x1A가 제자리에서 완성됩니다.',
      'ok-5': '동일한 ref#0x1A의 content가 2개 블록으로 늘어나면서, 앞서 저장해 둔 savedRef에도 text 블록이 "시간 여행"처럼 나타납니다!',
      'ok-6': '텍스트 블록이 마무리되고 ref#0x1A.content[1].text 이어 붙이기가 완료됩니다.',
      'ok-7': 'toolCall 블록을 추가하고 parseStreamingJson으로 잘린 JSON을 즉시 파싱해 arguments가 항상 객체가 되도록 보장합니다.',
      'ok-8': '임시 필드를 제거하고 종료 이벤트 done (완전한 message 포함, partial 없음)을 푸시합니다. 이후의 모든 푸시는 무시됩니다.',
      'mk-1': '어떤 await / applyAuth()가 실행되기 전에 호출자가 이미 스트림 객체를 받으므로 바깥 try/catch에 잡히지 않습니다.',
      'mk-2': 'applyAuth가 ModelsError("auth")를 던지면 lazyStream이 이를 잡아 start를 건너뛴 유일한 종료 error 이벤트를 스트림에 푸시합니다.',
      'ab-1': '요청이 수립되고 빈 output 객체가 초기화됩니다.',
      'ab-2': 'content[0]에 빈 텍스트 블록을 추가합니다.',
      'ab-3': '소비자가 첫 delta를 받자마자 controller.abort()를 호출하지만, 업스트림 버퍼 큐에는 이미 후속 청크들이 쌓여 있습니다.',
      'ab-4': '스트림 버퍼에 이미 대기 중인 청크는 조용히 버려지지 않고 공유 partial에 계속 누적됩니다.',
      'ab-5': '큐에 남아 있던 나머지 두 delta가 모두 전달된 뒤 어댑터가 signal.aborted를 감지하고 catch 정리 경로로 진입합니다.',
      'ab-6': 'catch가 임시 필드를 제거하고 생성된 전체 텍스트와 usage를 보존하지만, 다음 요청 시 transformMessages Pass 2가 이 aborted 턴을 건너뜁니다.',
      'pj-1': '도구 호출 블록을 초기화하고 임시 필드 partialJson: ""와 초기값 arguments: {}를 설정합니다.',
      'pj-2': 'JSON 문자열이 닫히지 않아 JSON.parse가 실패하면 partial-json이 따옴표와 중괄호를 보완해 실시간으로 { path: "hello.t" }를 출력합니다.',
      'pj-3': '객체 키가 path와 limit으로 늘어나며, UI는 delta를 직접 이어 붙일 필요 없이 partial.content[i].arguments를 바로 읽어 진행 상황을 렌더링합니다.',
      'pj-4': '블록이 끝날 때 임시 필드 index / partialJson을 삭제하고 깔끔한 최종 ToolCall 객체를 출력합니다.',
    },
    parserStages: {
      'pj-1': '빈 문자열 폴백 → {}',
      'pj-2': 'partial-json이 닫히지 않은 문자열과 객체를 자동 보완',
      'pj-3': 'partial-json이 미완성 숫자 키 파싱 → { path, limit: 1 }',
      'pj-4': 'JSON.parse 정확히 통과 · 임시 partialJson 필드 제거',
    },
  },
}
