import type { SiteLocale } from '../../lib/i18n'

export type TargetModelId = 'same-gpt5' | 'anthropic-text' | 'mistral-9' | 'openai-completions'
export type PassStep = 'input' | 'pass1' | 'pass2'

export interface TargetModelCopy {
  readonly label: string
  readonly idRule: string
}

export interface StepCopy {
  readonly title: string
  readonly summary: string
}

export interface TransformMessagesLabCopy {
  readonly presetsAria: string
  readonly whatIfLabel: string
  readonly presets: {
    readonly anthropicText: string
    readonly sameModelPass2: string
    readonly mistral9: string
    readonly sameProviderNewApi: string
    readonly resetInput: string
  }
  readonly targetModelLabel: string
  readonly targetModels: Record<TargetModelId, TargetModelCopy>
  readonly stepperAria: string
  readonly steps: Record<PassStep, StepCopy>
  readonly prevPass: string
  readonly nextPass: string
  readonly sourceModelChip: string
  readonly docVsCodeChip: string
  readonly splitCompareAria: string
  readonly diskPaneTitle: string
  readonly neverOverwrittenChip: string
  readonly skippedOnSendChip: string
  readonly resizeHandleAria: string
  readonly targetPaneTitle: (api: string, count: number) => string
  readonly sameModelChip: string
  readonly crossModelChip: string
  readonly messages: {
    readonly noResultToolCall: string
    readonly systemMidPatchRole: string
    readonly systemMidPatchBlock: string
    readonly diffImageDowngraded: string
    readonly diffImageKept: string
    readonly thinkingPlainText: string
    readonly redactedDropped: string
    readonly textSigStripped: string
    readonly diffSameModelKept: string
    readonly diffCrossModelRewritten: string
    readonly orderHeldDeferred: string
    readonly diffPass2Held: string
    readonly diffPass1NotReordered: string
    readonly diffToolCallIdRemapped: (id: string) => string
    readonly orderSynthetic: string
    readonly orphanRole: string
    readonly diffOrphanSynthesized: string
  }
  readonly invariants: {
    readonly input: string
    readonly pass1SameModel: string
    readonly pass1CrossModel: (label: string, idRule: string) => string
    readonly pass2SameModel: string
    readonly pass2CrossModel: (label: string) => string
  }
}

export const TRANSFORM_MESSAGES_LAB_COPY: Record<SiteLocale, TransformMessagesLabCopy> = {
  en: {
    presetsAria: 'Cross-model rewrite preset experiments',
    whatIfLabel: 'What if…?',
    presets: {
      anthropicText: 'Switch to text-only Anthropic',
      sameModelPass2: 'Same model still runs Pass 2',
      mistral9: 'Switch to Mistral 9-char ID',
      sameProviderNewApi: 'Same provider, different API',
      resetInput: 'Reset to raw input',
    },
    targetModelLabel: 'Target Model',
    targetModels: {
      'same-gpt5': {
        label: 'Same model openai/gpt-5',
        idRule: 'Keep original call_id|item_id',
      },
      'anthropic-text': {
        label: 'anthropic/claude (text-only)',
        idRule: '[a-zA-Z0-9_-] ≤64 chars (| → _)',
      },
      'mistral-9': {
        label: 'mistral (9-char ID)',
        idRule: 'Strict 9 alphanumeric chars [a-zA-Z0-9]{9}',
      },
      'openai-completions': {
        label: 'openai-completions (different model)',
        idRule: 'Truncate/normalize ≤40 chars (| → _)',
      },
    },
    stepperAria: 'transformMessages two-pass stepper',
    steps: {
      input: {
        title: 'Raw Input (5 msgs)',
        summary:
          '5 raw records from openai/gpt-5 (openai-responses): image, visible thinking + signature, encrypted redacted thinking, 2 tool calls (1 answered, 1 orphan), an interleaved system patch, and 1 aborted assistant turn.',
      },
      pass1: {
        title: 'Pass 1 · Steps 0–3',
        summary:
          'Rewrite each message for the target model: Step 0 downgrades unsupported images; Step 1 converts cross-model visible thinking to plain text (never wrapped in <thinking> tags!) and drops redacted blocks; Step 2 strips signatures; Step 3 normalizes tool IDs and remaps existing toolResult entries.',
      },
      pass2: {
        title: 'Pass 2 · Steps 4–5',
        summary:
          'Runs unconditionally for all target models (even the same model!): Step 4 skips assistant turns with stopReason error/aborted; Step 5 synthesizes isError:true toolResult entries for orphaned calls and holds interleaved system patches until after all toolResults are emitted.',
      },
    },
    prevPass: 'Previous Pass',
    nextPass: 'Next Pass',
    sourceModelChip: 'Source: openai / openai-responses / gpt-5',
    docVsCodeChip: 'Docs ≠ Code: plain text without <thinking> tags',
    splitCompareAria: 'Side-by-side comparison of on-disk JSONL and transformed output',
    diskPaneTitle: 'On-disk JSONL (always 5 msgs · read-only)',
    neverOverwrittenChip: 'Never overwritten',
    skippedOnSendChip: 'Skipped on send, kept on disk',
    resizeHandleAria: 'Drag to resize on-disk and transformed panes',
    targetPaneTitle: (api, count) => `Sent to ${api} (${count} ${count === 1 ? 'msg' : 'msgs'})`,
    sameModelChip: 'Same model',
    crossModelChip: 'Cross-model rewrite',
    messages: {
      noResultToolCall: 'toolCall: call_def|fc_9876543210 (no result)',
      systemMidPatchRole: 'system (mid-batch patch)',
      systemMidPatchBlock: 'toolsAdded: ["grep"] (between call and result)',
      diffImageDowngraded: 'Step 0: image downgraded to text placeholder',
      diffImageKept: 'Image kept verbatim',
      thinkingPlainText: 'text: "Need to read two files." (plain text, no <thinking> tags)',
      redactedDropped: 'redacted thinking dropped',
      textSigStripped: 'text: "Reading." · sig:false (signature stripped)',
      diffSameModelKept: 'Same-model triple matches: thinking & signatures preserved',
      diffCrossModelRewritten: 'Steps 1–3: thinking → text · drop redacted · strip sigs · remap IDs',
      orderHeldDeferred: '#5 (held & deferred)',
      diffPass2Held: 'Pass 2 held: emitted after all tool results',
      diffPass1NotReordered: 'Not reordered in Pass 1',
      diffToolCallIdRemapped: (id) => `Step 3: toolCallId remapped to ${id}`,
      orderSynthetic: '#4 (synthetic)',
      orphanRole: 'toolResult (orphan repair)',
      diffOrphanSynthesized: 'Step 5: synthetic error result for unanswered call',
    },
    invariants: {
      input:
        'All 5 original messages remain intact in on-disk JSONL; transformMessages() rewrites an in-memory copy for the target model before each adapter call and never mutates disk.',
      pass1SameModel:
        'Pass 1: provider, api, and model all match — thinking blocks, redacted blocks, signatures, and original IDs are preserved; however, Pass 2 still runs unconditionally!',
      pass1CrossModel: (label, idRule) =>
        `Pass 1 cross-model rewrite (${label}): visible thinking becomes plain text (the code never adds <thinking> tags!), redacted blocks are dropped, signatures are stripped, and IDs remap via ${idRule}.`,
      pass2SameModel:
        'Pass 2 runs unconditionally (even for the same model!): drops the #5 aborted turn, synthesizes an isError:true result for call_def, and defers the interleaved system patch until after tool results; all 5 on-disk records remain untouched.',
      pass2CrossModel: (label) =>
        `Pass 2 complete (${label}): builds on Pass 1 by dropping the aborted turn, synthesizing an orphan toolResult under the remapped ID, and deferring the system patch; on-disk JSONL stays untouched at 5 messages.`,
    },
  },
  'zh-CN': {
    presetsAria: '跨模型改写预设实验',
    whatIfLabel: '如果……会怎样？',
    presets: {
      anthropicText: '跨切纯文本 Anthropic',
      sameModelPass2: '同模型仍跑 Pass 2',
      mistral9: '切 Mistral 9 位 ID',
      sameProviderNewApi: '同厂商但换 API',
      resetInput: '重置回原始输入',
    },
    targetModelLabel: '目标模型',
    targetModels: {
      'same-gpt5': {
        label: '同模型 openai/gpt-5',
        idRule: '保留原 call_id|item_id',
      },
      'anthropic-text': {
        label: 'anthropic/claude (纯文本)',
        idRule: '[a-zA-Z0-9_-] ≤64 字符（| → _）',
      },
      'mistral-9': {
        label: 'mistral (9位ID)',
        idRule: '严格 9 位字母数字 [a-zA-Z0-9]{9}',
      },
      'openai-completions': {
        label: 'openai-completions (异模型)',
        idRule: '截断/规范化 ≤40 字符（| → _）',
      },
    },
    stepperAria: 'transformMessages 两阶段步进器',
    steps: {
      input: {
        title: '原始输入 (5 条)',
        summary:
          '源自 openai/gpt-5 (openai-responses) 的 5 条原始记录：含图像、可见思考+签名、加密隐藏思考、2 个工具调用（1 已响应、1 孤儿）、夹在中间的 system 补丁与 1 个 aborted 助手轮。',
      },
      pass1: {
        title: 'Pass 1 · 步骤 0–3',
        summary:
          '逐条按目标模型改写：步骤 0 降级不支持的图像；步骤 1 跨模型将可见 thinking 转为纯文本（绝无 <thinking> 标签！）并丢弃 redacted；步骤 2 剥离签名；步骤 3 规范化工具 ID 并重映射已有 toolResult。',
      },
      pass2: {
        title: 'Pass 2 · 步骤 4–5',
        summary:
          '对所有目标模型（含同模型！）无条件执行：步骤 4 跳过 stopReason 为 error/aborted 的助手轮；步骤 5 为孤儿调用补齐 isError:true 的合成 toolResult，并把夹在中间的 system 补丁暂存到所有 toolResult 之后再放出。',
      },
    },
    prevPass: '上一遍',
    nextPass: '下一遍',
    sourceModelChip: '源模型：openai / openai-responses / gpt-5',
    docVsCodeChip: '文档 ≠ 代码：纯文本无 <thinking> 标签',
    splitCompareAria: '磁盘原貌与改写结果分栏对照',
    diskPaneTitle: '磁盘 JSONL 原貌（始终 5 条 · 只读未改）',
    neverOverwrittenChip: '永不覆写',
    skippedOnSendChip: '发送时跳过，磁盘保留',
    resizeHandleAria: '拖动调整磁盘与改写视图比例',
    targetPaneTitle: (api, count) => `发往 ${api} 的结果（${count} 条）`,
    sameModelChip: '同模型',
    crossModelChip: '跨模型改写',
    messages: {
      noResultToolCall: 'toolCall: call_def|fc_9876543210（无结果）',
      systemMidPatchRole: 'system (中途补丁)',
      systemMidPatchBlock: 'toolsAdded: ["grep"]（夹在调用与结果间）',
      diffImageDowngraded: '步骤 0：图像降级占位文本',
      diffImageKept: '图像原样保留',
      thinkingPlainText: 'text: "Need to read two files."（纯文本，无 <thinking> 标签）',
      redactedDropped: 'redacted thinking 已丢弃',
      textSigStripped: 'text: "Reading." · sig:false（签名已剥离）',
      diffSameModelKept: '同模型三元组一致：保留思考与签名',
      diffCrossModelRewritten: '步骤 1–3：思考转纯文本 · 删 redacted · 去签名 · 改 ID',
      orderHeldDeferred: '#5（暂存后移）',
      diffPass2Held: 'Pass 2 暂存：等工具结果全部输出后再放出',
      diffPass1NotReordered: 'Pass 1 暂未重排',
      diffToolCallIdRemapped: (id) => `步骤 3：toolCallId 重映射为 ${id}`,
      orderSynthetic: '#4（合成）',
      orphanRole: 'toolResult (孤儿补全)',
      diffOrphanSynthesized: '步骤 5：为未响应调用合成错误结果',
    },
    invariants: {
      input:
        '原始 5 条历史保留在磁盘 JSONL 中；transformMessages() 仅在每次发往适配器前按目标模型重写副本，永不修改磁盘。',
      pass1SameModel:
        'Pass 1：provider、api、model 三字段完全一致，思考块、redacted 块、签名和原 ID 全部保留；但 Pass 2 仍将无条件运行！',
      pass1CrossModel: (label, idRule) =>
        `Pass 1 跨模型改写（${label}）：可见思考转为普通文本（代码实际不加 <thinking> 标签！），redacted 丢弃，签名剥离，ID 按 ${idRule} 重映射。`,
      pass2SameModel:
        'Pass 2 无条件运行（即使同模型！）：删除 #5 aborted 轮，为 call_def 合成 isError:true 结果，并将夹在中间的 system 补丁延后到工具结果之后；磁盘 5 条原样不动。',
      pass2CrossModel: (label) =>
        `Pass 2 完成（${label}）：在 Pass 1 改写基础上删除 aborted 轮、按新 ID 合成孤儿 toolResult、将 system 补丁后移；磁盘 JSONL 保持 5 条未改动。`,
    },
  },
  ja: {
    presetsAria: 'モデル横断書き換えのプリセット実験',
    whatIfLabel: 'もし……ならどうなる？',
    presets: {
      anthropicText: 'テキスト専用 Anthropic へ切替',
      sameModelPass2: '同一モデルでも Pass 2 実行',
      mistral9: 'Mistral 9 文字 ID へ切替',
      sameProviderNewApi: '同一プロバイダで API 変更',
      resetInput: '元の入力へリセット',
    },
    targetModelLabel: 'ターゲットモデル',
    targetModels: {
      'same-gpt5': {
        label: '同一モデル openai/gpt-5',
        idRule: '元の call_id|item_id を維持',
      },
      'anthropic-text': {
        label: 'anthropic/claude (テキスト専用)',
        idRule: '[a-zA-Z0-9_-] 64 文字以内（| → _）',
      },
      'mistral-9': {
        label: 'mistral (9文字ID)',
        idRule: '厳密に英数字 9 文字 [a-zA-Z0-9]{9}',
      },
      'openai-completions': {
        label: 'openai-completions (別モデル)',
        idRule: '40 文字以内に切り詰め・正規化（| → _）',
      },
    },
    stepperAria: 'transformMessages 2 段階ステッパー',
    steps: {
      input: {
        title: '元の入力 (5 件)',
        summary:
          'openai/gpt-5 (openai-responses) 由来の生レコード 5 件：画像、可視 thinking と署名、暗号化済み redacted 思考、2 件のツール呼び出し（応答済み 1・孤児 1）、途中に挟まった system パッチ、aborted なアシスタントターン 1 件を含みます。',
      },
      pass1: {
        title: 'Pass 1 · ステップ 0–3',
        summary:
          'ターゲットモデル向けに 1 件ずつ変換します。ステップ 0 で非対応画像を代替テキストへ降格し、ステップ 1 で別モデルの可視 thinking をプレーンテキスト化（<thinking> タグは付与しない！）しつつ redacted を破棄、ステップ 2 で署名を除去、ステップ 3 でツール ID を正規化して既存 toolResult を再マップします。',
      },
      pass2: {
        title: 'Pass 2 · ステップ 4–5',
        summary:
          'すべてのターゲットモデル（同一モデルを含む！）で無条件に実行します。ステップ 4 で stopReason が error/aborted のアシスタントターンをスキップし、ステップ 5 で孤児呼び出しに isError:true の合成 toolResult を補完して、途中の system パッチを全 toolResult の後ろへ繰り下げます。',
      },
    },
    prevPass: '前のパス',
    nextPass: '次のパス',
    sourceModelChip: '元モデル：openai / openai-responses / gpt-5',
    docVsCodeChip: '仕様書 ≠ 実装：プレーンテキストに <thinking> タグなし',
    splitCompareAria: 'ディスク原本と変換結果の左右比較',
    diskPaneTitle: 'ディスク上の JSONL 原本（常に 5 件 · 読み取り専用）',
    neverOverwrittenChip: '上書きなし',
    skippedOnSendChip: '送信時スキップ・ディスク保持',
    resizeHandleAria: 'ディスク表示と変換結果表示の幅比をドラッグ調整',
    targetPaneTitle: (api, count) => `${api} への送信結果（${count} 件）`,
    sameModelChip: '同一モデル',
    crossModelChip: '異モデル変換',
    messages: {
      noResultToolCall: 'toolCall: call_def|fc_9876543210（結果なし）',
      systemMidPatchRole: 'system (途中パッチ)',
      systemMidPatchBlock: 'toolsAdded: ["grep"]（呼び出しと結果の間）',
      diffImageDowngraded: 'ステップ 0：画像を代替テキストへ降格',
      diffImageKept: '画像をそのまま保持',
      thinkingPlainText: 'text: "Need to read two files."（プレーンテキスト、<thinking> タグなし）',
      redactedDropped: 'redacted thinking を破棄',
      textSigStripped: 'text: "Reading." · sig:false（署名を除去）',
      diffSameModelKept: '同一モデル 3 要素一致：思考と署名を保持',
      diffCrossModelRewritten: 'ステップ 1–3：思考をテキスト化 · redacted 破棄 · 署名除去 · ID 変更',
      orderHeldDeferred: '#5（保留して後送り）',
      diffPass2Held: 'Pass 2 で保留：全ツール結果の出力後に送出',
      diffPass1NotReordered: 'Pass 1 では未並べ替え',
      diffToolCallIdRemapped: (id) => `ステップ 3：toolCallId を ${id} へ再マップ`,
      orderSynthetic: '#4（合成）',
      orphanRole: 'toolResult (孤児補完)',
      diffOrphanSynthesized: 'ステップ 5：未応答呼び出しにエラー結果を合成',
    },
    invariants: {
      input:
        '元の 5 件の履歴はディスク上の JSONL にそのまま保持されます。transformMessages() はアダプタ送信直前にターゲットモデル向けコピーだけを書き換え、ディスクは一切変更しません。',
      pass1SameModel:
        'Pass 1：provider・api・model の 3 項目が完全一致するため、thinking ブロック・redacted ブロック・署名・元の ID はすべて保持されます。ただし Pass 2 は無条件で実行されます！',
      pass1CrossModel: (label, idRule) =>
        `Pass 1 異モデル変換（${label}）：可視思考を通常テキストへ変換（実装では <thinking> タグを付けません！）、redacted を破棄、署名を除去し、ID を「${idRule}」に従って再マップします。`,
      pass2SameModel:
        'Pass 2 は無条件実行（同一モデルでも！）：#5 の aborted ターンを除外し、call_def に isError:true の結果を合成し、途中の system パッチをツール結果の後ろへ繰り下げます。ディスク上の 5 件は無変更です。',
      pass2CrossModel: (label) =>
        `Pass 2 完了（${label}）：Pass 1 の変換に加えて aborted ターンを除外し、新しい ID で孤児 toolResult を合成、system パッチを後ろへ移動しました。ディスク JSONL は 5 件のまま変更されません。`,
    },
  },
  ko: {
    presetsAria: '크로스 모델 변환 프리셋 실험',
    whatIfLabel: '만약 이렇게 바꾼다면?',
    presets: {
      anthropicText: '텍스트 전용 Anthropic 전환',
      sameModelPass2: '동일 모델도 Pass 2 실행',
      mistral9: 'Mistral 9자리 ID 전환',
      sameProviderNewApi: '같은 프로바이더 · 다른 API',
      resetInput: '원본 입력으로 초기화',
    },
    targetModelLabel: '대상 모델',
    targetModels: {
      'same-gpt5': {
        label: '동일 모델 openai/gpt-5',
        idRule: '원본 call_id|item_id 유지',
      },
      'anthropic-text': {
        label: 'anthropic/claude (텍스트 전용)',
        idRule: '[a-zA-Z0-9_-] 64자 이하 (| → _)',
      },
      'mistral-9': {
        label: 'mistral (9자리 ID)',
        idRule: '정확히 영숫자 9자리 [a-zA-Z0-9]{9}',
      },
      'openai-completions': {
        label: 'openai-completions (다른 모델)',
        idRule: '40자 이하 절단·정규화 (| → _)',
      },
    },
    stepperAria: 'transformMessages 2단계 스테퍼',
    steps: {
      input: {
        title: '원본 입력 (5건)',
        summary:
          'openai/gpt-5 (openai-responses)에서 온 원본 레코드 5건: 이미지, 가시 thinking과 서명, 암호화된 redacted 사고, 도구 호출 2건(응답됨 1 · 고아 1), 중간에 끼어든 system 패치, aborted 어시스턴트 턴 1건이 포함되어 있습니다.',
      },
      pass1: {
        title: 'Pass 1 · 단계 0–3',
        summary:
          '대상 모델에 맞춰 메시지를 하나씩 변환합니다. 단계 0은 미지원 이미지를 대체 텍스트로 강등하고, 단계 1은 다른 모델의 가시 thinking을 일반 텍스트로 변환(<thinking> 태그는 절대 붙이지 않음!)하며 redacted를 폐기합니다. 단계 2는 서명을 제거하고, 단계 3은 도구 ID를 정규화해 기존 toolResult를 재매핑합니다.',
      },
      pass2: {
        title: 'Pass 2 · 단계 4–5',
        summary:
          '모든 대상 모델(동일 모델 포함!)에 무조건 실행됩니다. 단계 4는 stopReason이 error/aborted인 어시스턴트 턴을 건너뛰고, 단계 5는 고아 호출에 isError:true 합성 toolResult를 보충하며 중간에 끼어든 system 패치를 모든 toolResult 뒤로 보류했다가 출력합니다.',
      },
    },
    prevPass: '이전 패스',
    nextPass: '다음 패스',
    sourceModelChip: '원본 모델: openai / openai-responses / gpt-5',
    docVsCodeChip: '문서 ≠ 코드: 일반 텍스트에 <thinking> 태그 없음',
    splitCompareAria: '디스크 원본과 변환 결과 분할 비교',
    diskPaneTitle: '디스크 JSONL 원본 (항상 5건 · 읽기 전용)',
    neverOverwrittenChip: '덮어쓰기 없음',
    skippedOnSendChip: '전송 시 생략, 디스크 유지',
    resizeHandleAria: '드래그하여 디스크와 변환 결과 창 비율 조절',
    targetPaneTitle: (api, count) => `${api}로 전송할 결과 (${count}건)`,
    sameModelChip: '동일 모델',
    crossModelChip: '크로스 모델 변환',
    messages: {
      noResultToolCall: 'toolCall: call_def|fc_9876543210 (결과 없음)',
      systemMidPatchRole: 'system (중간 패치)',
      systemMidPatchBlock: 'toolsAdded: ["grep"] (호출과 결과 사이)',
      diffImageDowngraded: '단계 0: 이미지를 대체 텍스트로 강등',
      diffImageKept: '이미지 원본 유지',
      thinkingPlainText: 'text: "Need to read two files." (일반 텍스트, <thinking> 태그 없음)',
      redactedDropped: 'redacted thinking 폐기됨',
      textSigStripped: 'text: "Reading." · sig:false (서명 제거됨)',
      diffSameModelKept: '동일 모델 3요소 일치: 사고와 서명 유지',
      diffCrossModelRewritten: '단계 1–3: 사고→텍스트 · redacted 폐기 · 서명 제거 · ID 변경',
      orderHeldDeferred: '#5 (보류 후 이동)',
      diffPass2Held: 'Pass 2 보류: 모든 도구 결과 출력 후 방출',
      diffPass1NotReordered: 'Pass 1 미재정렬',
      diffToolCallIdRemapped: (id) => `단계 3: toolCallId 재매핑 → ${id}`,
      orderSynthetic: '#4 (합성)',
      orphanRole: 'toolResult (고아 보완)',
      diffOrphanSynthesized: '단계 5: 미응답 호출용 오류 결과 합성',
    },
    invariants: {
      input:
        '원본 5건의 대화 기록은 디스크 JSONL에 그대로 유지됩니다. transformMessages()는 어댑터 전송 직전 대상 모델용 복사본만 다시 쓰며 디스크를 절대 수정하지 않습니다.',
      pass1SameModel:
        'Pass 1: provider, api, model 세 필드가 모두 일치해 thinking 블록, redacted 블록, 서명, 원본 ID가 전부 유지됩니다. 하지만 Pass 2는 여전히 무조건 실행됩니다!',
      pass1CrossModel: (label, idRule) =>
        `Pass 1 크로스 모델 변환 (${label}): 가시 사고는 일반 텍스트로 바뀌고(실제 코드에는 <thinking> 태그가 붙지 않음!), redacted는 폐기되며 서명은 제거되고 ID는 ${idRule} 규칙으로 재매핑됩니다.`,
      pass2SameModel:
        'Pass 2 무조건 실행 (동일 모델이라도!): #5 aborted 턴을 제거하고 call_def용 isError:true 결과를 합성하며, 중간에 끼어든 system 패치를 도구 결과 뒤로 미룹니다. 디스크의 5건은 그대로 유지됩니다.',
      pass2CrossModel: (label) =>
        `Pass 2 완료 (${label}): Pass 1 변환에 이어 aborted 턴을 제거하고 새 ID로 고아 toolResult를 합성하며 system 패치를 뒤로 이동했습니다. 디스크 JSONL은 5건 그대로 변경되지 않습니다.`,
    },
  },
}
