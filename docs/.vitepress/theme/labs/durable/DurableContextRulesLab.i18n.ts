import type { SiteLocale } from '../../lib/i18n'

export type PresetId = 'capture' | 'fork-mid-tool' | 'edit-outside-head'
export type RuleStepId = 'r1-3' | 'r4' | 'r5-6' | 'r7' | 'r8' | 'r9'

export interface PresetCopy {
  readonly label: string
  readonly summary: string
}

export interface RuleStepCopy {
  readonly short: string
  readonly title: string
  readonly explanation: string
}

export interface DurableContextRulesLabCopy {
  readonly presetGroupLabel: string
  readonly presets: Record<PresetId, PresetCopy>
  readonly entryTexts: {
    readonly forkCutoffCall: string
    readonly editOutsideHead: string
    readonly editInRange: string
  }
  readonly outputCountChip: (count: number) => string
  readonly stepperAria: string
  readonly ruleSteps: Record<RuleStepId, RuleStepCopy>
  readonly prevRule: string
  readonly nextRule: string
  readonly entriesPaneTitle: string
  readonly entriesCountChip: (count: number) => string
  readonly entriesListAria: string
  readonly resizeHandleAria: string
  readonly messagesPaneTitle: string
  readonly messagesReadyChip: (count: number) => string
  readonly messagesIntermediateChip: (count: number) => string
  readonly messagesListAria: string
  readonly originFromEntry: (id: number) => string
  readonly originSynthetic: string
  readonly invariantLead: (short: string) => string
  readonly badges: {
    readonly rule5HeadFront: string
    readonly rule6InPlace: string
    readonly rule4ReplacedBy: (editId: number) => string
    readonly pendingRule9Drop: string
    readonly rule7HoistedBefore15: string
    readonly rule7AlignedByCallOrder: string
    readonly rule8SyntheticError: string
  }
  readonly entryStatuses: {
    readonly beforeHead: string
    readonly headTarget: (target: number) => string
    readonly droppedByRule9: string
    readonly editsTarget: (target: number) => string
    readonly noMessageContribution: string
    readonly replacedByEdit: string
    readonly inActiveRange: string
  }
}

export const DURABLE_CONTEXT_RULES_LAB_COPY: Record<SiteLocale, DurableContextRulesLabCopy> = {
  en: {
    presetGroupLabel: 'Transcript sample preset',
    presets: {
      capture: {
        label: 'Capture Sample #8–#20',
        summary:
          'Full D.3.2 transcript capture: includes aborted reply #12, out-of-order tool results #14/#16 surrounding an intervening user steer #15, unanswered call-c (#17), edit #19, and head summary #20.',
      },
      'fork-mid-tool': {
        label: 'Fork Between toolUse & Results',
        summary:
          'Example 09 scenario: fork at assistant entry #13 that emitted call-a and call-b. The child conversation inherits history through #13 without results #14/#16, so Rule 8 synthesizes two missing_result entries at the end!',
      },
      'edit-outside-head': {
        label: 'Edit Outside head Range',
        summary:
          'Boundary check: edit #9 lies before the head (#10) range and has zero effect; only the in-range edit (#19) replaces the target message!',
      },
    },
    entryTexts: {
      forkCutoffCall: 'calls call-a, call-b (fork cutoff parent.at = #13)',
      editOutsideHead: 'edits: replace #11 → "IGNORED EDIT" (outside head range)',
      editInRange: 'edits: replace #11 (active in range)',
    },
    outputCountChip: (count) => `Output: ${count} ${count === 1 ? 'message' : 'messages'}`,
    stepperAria: '9 context derivation rule steps',
    ruleSteps: {
      'r1-3': {
        short: 'Rules 1–3 · head Slice',
        title: 'Rules 1–3: Find Latest head Marker & Slice Active Range',
        explanation:
          'Locate the newest entry carrying a head pointer (e.g., #20 with head: #10) and read only entries from that start ID to the end; older entries (#8, #9) remain on disk but are no longer sent to the model.',
      },
      r4: {
        short: 'Rule 4 · edits Override',
        title: 'Rule 4: Apply In-Range Edits (Newest Wins)',
        explanation:
          'Only edit entries inside the head range take effect; the newest edit for a given target replaces its text (#19 replaces #11) or hides it (omit) without ever mutating the original stored row.',
      },
      'r5-6': {
        short: 'Rules 5–6 · Hoist head & Keep system',
        title: 'Rules 5–6: Move head Marker First, Keep pi.system In Place',
        explanation:
          'The head-bearing summary entry #20 moves to index 1 of the derived message queue, while every pi.system entry (#10) stays in its written position to preserve prefix caching and incremental diff semantics.',
      },
      r7: {
        short: 'Rule 7 · Tool Results Before steer',
        title: 'Rule 7: Place Tool Results in Call Order Ahead of Intervening User Steers',
        explanation:
          'Providers require each toolResult immediately after the assistant message that issued the call: #16 (call-a) and #14 (call-b) move right after #13 in call order, ahead of the intervening user steer #15!',
      },
      r8: {
        short: 'Rule 8 · Synthesize missing_result',
        title: 'Rule 8: Synthesize Error Results for Dangling Calls & Drop Orphan Results',
        explanation:
          'When an assistant call (such as call-c in #17 or call-a/b cut off by a fork) has no stored result, the engine synthesizes an error result with isError: true and details.reason="missing_result", copying the assistant timestamp.',
      },
      r9: {
        short: 'Rule 9 · Drop aborted/error/deferred',
        title: 'Rule 9: Exclude Model-Less Entries & aborted/error/deferred Assistants',
        explanation:
          'Finally, filter out model-less entries (#18 app.note, #19 app.edit) and assistant entries whose stopReason is aborted, error, or deferred (#12), yielding a clean provider-ready request.',
      },
    },
    prevRule: '← Previous rule',
    nextRule: 'Next rule →',
    entriesPaneTitle: 'Immutable stored entries (append-only on disk)',
    entriesCountChip: (count) => `${count} ${count === 1 ? 'entry' : 'entries'}`,
    entriesListAria: 'Immutable stored entries list',
    resizeHandleAria: 'Resize stored entries and derived messages panels',
    messagesPaneTitle: 'Derived context().messages (recomputed per rule)',
    messagesReadyChip: (count) => `Provider-ready · ${count}`,
    messagesIntermediateChip: (count) => `Intermediate · ${count}`,
    messagesListAria: 'Derived model context messages list',
    originFromEntry: (id) => `from #${id}`,
    originSynthetic: 'no stored entry (synthetic)',
    invariantLead: (short) => `${short}: `,
    badges: {
      rule5HeadFront: 'rule 5 · head hoisted',
      rule6InPlace: 'rule 6 · kept in place',
      rule4ReplacedBy: (editId) => `rule 4 · replaced by #${editId}`,
      pendingRule9Drop: 'pending rule 9 drop',
      rule7HoistedBefore15: 'rule 7 · moved ahead of #15',
      rule7AlignedByCallOrder: 'rule 7 · aligned to call order',
      rule8SyntheticError: 'rule 8 · synthetic isError',
    },
    entryStatuses: {
      beforeHead: 'before head · not sent',
      headTarget: (target) => `H · head #${target}`,
      droppedByRule9: 'dropped by rule 9',
      editsTarget: (target) => `edits #${target}`,
      noMessageContribution: 'no model message',
      replacedByEdit: 'replaced by edit',
      inActiveRange: 'in active range',
    },
  },
  'zh-CN': {
    presetGroupLabel: '对话记录样本预设',
    presets: {
      capture: {
        label: '捕获样本 #8–#20',
        summary:
          '原书 D.3.2 完整捕获：包含中止响应 #12、乱序工具结果 #14/#16 夹着用户插队 #15、缺失结果的 call-c (#17)、编辑 #19 与头指针摘要 #20。',
      },
      'fork-mid-tool': {
        label: 'toolUse 与结果间分叉',
        summary:
          '示例 09 场景：在发出 call-a 与 call-b 的助手消息 #13 处创建分叉。子对话共享截至 #13 的历史，却没有 #14/#16 结果；Rule 8 在末尾自动合成两条 missing_result！',
      },
      'edit-outside-head': {
        label: 'head 之外的 edit',
        summary:
          '边界验证：#9 处的 edit 位于 head (#10) 范围之前，因此完全不生效；只有范围内的编辑 (#19) 才会替换目标消息！',
      },
    },
    entryTexts: {
      forkCutoffCall: 'calls call-a, call-b（分叉截断点 parent.at = #13）',
      editOutsideHead: 'edits: replace #11 → "IGNORED EDIT"（位于 head 之外）',
      editInRange: 'edits: replace #11（范围内有效）',
    },
    outputCountChip: (count) => `当前输出 ${count} 条消息`,
    stepperAria: '9 条上下文推导规则步骤',
    ruleSteps: {
      'r1-3': {
        short: 'Rules 1–3 · head 切片',
        title: 'Rules 1–3：查找最新 head 标记并切片活动范围',
        explanation:
          '找到最新携带 head 的条目（如 #20，head: #10），只读取从该起点到末尾的条目；早于起点的条目（#8、#9）仍在磁盘上，但不再送给模型。',
      },
      r4: {
        short: 'Rule 4 · edits 覆盖',
        title: 'Rule 4：应用活动范围内的编辑（最新优先）',
        explanation:
          '只有位于 head 范围内的编辑条目才会生效；对同一目标的最新编辑覆盖文本（#19 替换 #11）或隐藏它（omit），且绝不改写原始存储行。',
      },
      'r5-6': {
        short: 'Rules 5–6 · head 提升与原地 system',
        title: 'Rules 5–6：head 标记条目前置，pi.system 保留在原写入位置',
        explanation:
          '带 head 的摘要条目 #20 移至消息队列第 1 位；所有 pi.system 条目（#10）保持原地不搬家，保护前缀缓存与增量语义。',
      },
      r7: {
        short: 'Rule 7 · 工具结果提至 steer 前',
        title: 'Rule 7：按调用顺序将工具结果提前至助手消息后、插队用户消息前',
        explanation:
          '提供商要求 toolResult 紧贴发出调用的 assistant 消息：#16 (call-a) 与 #14 (call-b) 按调用顺序跃迁至 #13 后方，整体排在用户插队消息 #15 之前！',
      },
      r8: {
        short: 'Rule 8 · 合成 missing_result',
        title: 'Rule 8：为悬挂调用合成错误结果，丢弃孤立结果',
        explanation:
          '若助手调用（如 #17 的 call-c 或分叉截断的 call-a/b）缺少已存结果，系统合成 isError: true、details.reason="missing_result" 的错误结果，时间戳复制自助手消息。',
      },
      r9: {
        short: 'Rule 9 · 剔除 aborted/error/deferred',
        title: 'Rule 9：排除无 model 条目与中止/报错/延迟助手消息',
        explanation:
          '最终过滤掉无 model 的条目（#18 app.note、#19 app.edit）及停止原因为 aborted / error / deferred 的助手条目（#12），输出提供商可直接接受的干净请求。',
      },
    },
    prevRule: '← 上一步规则',
    nextRule: '下一步规则 →',
    entriesPaneTitle: '不可变存储 entries（磁盘只追加）',
    entriesCountChip: (count) => `${count} 条`,
    entriesListAria: '不可变存储 entries 列表',
    resizeHandleAria: '调整存储 entries 与派生 messages 面板宽度',
    messagesPaneTitle: '派生 context().messages（按规则实时重算）',
    messagesReadyChip: (count) => `提供商就绪 · ${count} 条`,
    messagesIntermediateChip: (count) => `中间态 · ${count} 条`,
    messagesListAria: '派生模型上下文 messages 列表',
    originFromEntry: (id) => `来自 #${id}`,
    originSynthetic: '无对应条目（合成）',
    invariantLead: (short) => `${short}：`,
    badges: {
      rule5HeadFront: 'rule 5 · head 前置',
      rule6InPlace: 'rule 6 · 原位保留',
      rule4ReplacedBy: (editId) => `rule 4 · 由 #${editId} 替换`,
      pendingRule9Drop: '待 rule 9 剔除',
      rule7HoistedBefore15: 'rule 7 · 提至 #15 前',
      rule7AlignedByCallOrder: 'rule 7 · 按调用序对齐',
      rule8SyntheticError: 'rule 8 · 合成 isError',
    },
    entryStatuses: {
      beforeHead: 'head 之前 · 不发送',
      headTarget: (target) => `H · head #${target}`,
      droppedByRule9: 'rule 9 已剔除',
      editsTarget: (target) => `edits #${target}`,
      noMessageContribution: '不贡献消息',
      replacedByEdit: '已被 edit 替换',
      inActiveRange: '在活动范围内',
    },
  },
  ja: {
    presetGroupLabel: '会話ログサンプルプリセット',
    presets: {
      capture: {
        label: 'キャプチャサンプル #8–#20',
        summary:
          '原書 D.3.2 の完全キャプチャ：中断応答 #12、割り込みユーザー入力 #15 を挟んだ順不同のツール結果 #14/#16、結果欠損の call-c (#17)、編集 #19、head 要約 #20 を含みます。',
      },
      'fork-mid-tool': {
        label: 'toolUse と結果の間で分岐',
        summary:
          '例 09 シナリオ：call-a と call-b を発行したアシスタント #13 で分岐を作成します。子会話は #13 までの履歴を共有しますが #14/#16 の結果を持たないため、Rule 8 が末尾に 2 件の missing_result を自動合成します！',
      },
      'edit-outside-head': {
        label: 'head 範囲外の edit',
        summary:
          '境界検証：#9 の edit は head (#10) の範囲より前にあるため一切適用されません。範囲内の編集 (#19) だけが対象メッセージを置換します！',
      },
    },
    entryTexts: {
      forkCutoffCall: 'calls call-a, call-b（分岐カットオフ parent.at = #13）',
      editOutsideHead: 'edits: replace #11 → "IGNORED EDIT"（head 範囲外）',
      editInRange: 'edits: replace #11（範囲内で有効）',
    },
    outputCountChip: (count) => `現在の出力 ${count} 件`,
    stepperAria: '9 つのコンテキスト導出ルールステップ',
    ruleSteps: {
      'r1-3': {
        short: 'Rules 1–3 · head スライス',
        title: 'Rules 1–3：最新の head マーカーを探索し有効範囲を切り出す',
        explanation:
          'head ポインタを持つ最新エントリ（例：#20、head: #10）を見つけ、その開始位置から末尾までを読み取ります。それ以前のエントリ（#8・#9）はディスク上に残りますが、モデルには送信されません。',
      },
      r4: {
        short: 'Rule 4 · edits 上書き',
        title: 'Rule 4：有効範囲内の編集を適用（最新優先）',
        explanation:
          'head 範囲内にある編集エントリだけが適用されます。同一対象への最新編集がテキストを置換（#19 が #11 を置換）または非表示（omit）にし、元の保存行は決して書き換えません。',
      },
      'r5-6': {
        short: 'Rules 5–6 · head 先頭化と system 原位置保持',
        title: 'Rules 5–6：head マーカーを先頭へ配置し pi.system は元の書き込み位置を維持',
        explanation:
          'head を持つ要約エントリ #20 をメッセージ列の先頭（1 番目）へ移動します。一方、すべての pi.system エントリ（#10）はその場に留め、プレフィックスキャッシュと差分セマンティクスを保護します。',
      },
      r7: {
        short: 'Rule 7 · ツール結果を steer の前へ',
        title: 'Rule 7：ツール結果を呼び出し順でアシスタント直後・割り込みユーザー入力の前へ移動',
        explanation:
          'プロバイダは toolResult が呼び出し元の assistant メッセージ直後に並ぶことを要求します。#16 (call-a) と #14 (call-b) を呼び出し順に #13 の直後へ移動し、割り込みユーザー入力 #15 より前に配置します！',
      },
      r8: {
        short: 'Rule 8 · missing_result を合成',
        title: 'Rule 8：未応答呼び出しへエラー結果を合成し、孤立結果を破棄',
        explanation:
          'アシスタント呼び出し（#17 の call-c や分岐で途切れた call-a/b など）に保存済み結果がない場合、isError: true および details.reason="missing_result" のエラー結果を合成し、タイムスタンプはアシスタント側から複製します。',
      },
      r9: {
        short: 'Rule 9 · aborted/error/deferred を除外',
        title: 'Rule 9：model なしエントリと aborted/error/deferred のアシスタント応答を除外',
        explanation:
          '最後に model を持たないエントリ（#18 app.note、#19 app.edit）と、stopReason が aborted / error / deferred のアシスタントエントリ（#12）を除外し、プロバイダへそのまま送信できるクリーンなリクエストを出力します。',
      },
    },
    prevRule: '← 前のルール',
    nextRule: '次のルール →',
    entriesPaneTitle: '不変ストレージ entries（ディスク追記専用）',
    entriesCountChip: (count) => `${count} 件`,
    entriesListAria: '不変ストレージ entries 一覧',
    resizeHandleAria: '保存 entries と導出 messages パネルの幅を調整',
    messagesPaneTitle: '導出 context().messages（ルールごとにリアルタイム再計算）',
    messagesReadyChip: (count) => `送信可能 · ${count} 件`,
    messagesIntermediateChip: (count) => `中間状態 · ${count} 件`,
    messagesListAria: '導出モデルコンテキスト messages 一覧',
    originFromEntry: (id) => `#${id} 由来`,
    originSynthetic: '対応エントリなし（合成）',
    invariantLead: (short) => `${short}：`,
    badges: {
      rule5HeadFront: 'rule 5 · head 先頭化',
      rule6InPlace: 'rule 6 · 原位置保持',
      rule4ReplacedBy: (editId) => `rule 4 · #${editId} で置換`,
      pendingRule9Drop: 'rule 9 で除外予定',
      rule7HoistedBefore15: 'rule 7 · #15 の前へ移動',
      rule7AlignedByCallOrder: 'rule 7 · 呼び出し順に整列',
      rule8SyntheticError: 'rule 8 · isError 合成',
    },
    entryStatuses: {
      beforeHead: 'head 以前 · 未送信',
      headTarget: (target) => `H · head #${target}`,
      droppedByRule9: 'rule 9 で除外済み',
      editsTarget: (target) => `edits #${target}`,
      noMessageContribution: 'メッセージ出力なし',
      replacedByEdit: 'edit で置換済み',
      inActiveRange: '有効範囲内',
    },
  },
  ko: {
    presetGroupLabel: '대화 기록 샘플 프리셋',
    presets: {
      capture: {
        label: '캡처 샘플 #8–#20',
        summary:
          '원서 D.3.2 전체 캡처: 중단된 응답 #12, 끼어든 사용자 입력 #15를 사이에 둔 비순차 도구 결과 #14/#16, 결과가 누락된 call-c (#17), 편집 #19 및 head 요약 #20을 포함합니다.',
      },
      'fork-mid-tool': {
        label: 'toolUse와 결과 사이 분기',
        summary:
          '예제 09 시나리오: call-a와 call-b를 발행한 어시스턴트 메시지 #13에서 분기합니다. 자식 대화는 #13까지의 이력을 공유하지만 #14/#16 결과가 없으므로 Rule 8이 끝에 두 개의 missing_result를 자동 합성합니다!',
      },
      'edit-outside-head': {
        label: 'head 범위 밖의 edit',
        summary:
          '경계 검증: #9의 edit는 head (#10) 범위 이전에 위치하므로 전혀 적용되지 않습니다. 범위 내의 편집(#19)만 대상 메시지를 대체합니다!',
      },
    },
    entryTexts: {
      forkCutoffCall: 'calls call-a, call-b (분기 절단점 parent.at = #13)',
      editOutsideHead: 'edits: replace #11 → "IGNORED EDIT" (head 범위 밖)',
      editInRange: 'edits: replace #11 (범위 내 유효)',
    },
    outputCountChip: (count) => `현재 출력 ${count}개 메시지`,
    stepperAria: '9가지 컨텍스트 도출 규칙 단계',
    ruleSteps: {
      'r1-3': {
        short: 'Rules 1–3 · head 슬라이스',
        title: 'Rules 1–3: 최신 head 마커 탐색 및 활성 범위 슬라이스',
        explanation:
          'head 포인터를 가진 가장 최신 항목(예: #20, head: #10)을 찾아 해당 시작점부터 끝까지만 읽습니다. 시작점 이전 항목(#8, #9)은 디스크에 남아 있지만 모델에는 전송되지 않습니다.',
      },
      r4: {
        short: 'Rule 4 · edits 덮어쓰기',
        title: 'Rule 4: 활성 범위 내 편집 적용 (최신 우선)',
        explanation:
          'head 범위 안에 있는 편집 항목만 적용됩니다. 같은 대상에 대한 최신 편집이 텍스트를 대체(#19가 #11 대체)하거나 숨기며(omit), 원본 저장 행은 절대 수정하지 않습니다.',
      },
      'r5-6': {
        short: 'Rules 5–6 · head 선두 배치 및 system 유지',
        title: 'Rules 5–6: head 마커를 선두로 올리고 pi.system은 원래 위치 유지',
        explanation:
          'head를 가진 요약 항목 #20을 메시지 큐의 1번 위치로 이동하며, 모든 pi.system 항목(#10)은 원래 기록 위치에 그대로 두어 프리픽스 캐시와 증분 시맨틱을 보호합니다.',
      },
      r7: {
        short: 'Rule 7 · 도구 결과를 steer 앞으로',
        title: 'Rule 7: 도구 결과를 호출 순서대로 어시스턴트 직후·끼어든 사용자 메시지 앞으로 이동',
        explanation:
          '프로바이더는 toolResult가 호출을 발행한 assistant 메시지 바로 뒤에 오길 요구합니다. #16 (call-a)과 #14 (call-b)를 호출 순으로 #13 바로 뒤이자 끼어든 사용자 메시지 #15 앞으로 이동합니다!',
      },
      r8: {
        short: 'Rule 8 · missing_result 합성',
        title: 'Rule 8: 미응답 호출에 오류 결과 합성 및 고아 결과 폐기',
        explanation:
          '어시스턴트 호출(#17의 call-c 또는 분기로 잘린 call-a/b 등)에 저장된 결과가 없으면, 엔진이 어시스턴트 타임스탬프를 복사해 isError: true, details.reason="missing_result"인 오류 결과를 합성합니다.',
      },
      r9: {
        short: 'Rule 9 · aborted/error/deferred 제외',
        title: 'Rule 9: model 없는 항목 및 aborted/error/deferred 어시스턴트 제외',
        explanation:
          '마지막으로 model이 없는 항목(#18 app.note, #19 app.edit)과 stopReason이 aborted / error / deferred인 어시스턴트 항목(#12)을 걸러내어 프로바이더가 즉시 받을 수 있는 깨끗한 요청을 출력합니다.',
      },
    },
    prevRule: '← 이전 규칙',
    nextRule: '다음 규칙 →',
    entriesPaneTitle: '불변 저장 entries (디스크 추가 전용)',
    entriesCountChip: (count) => `${count}건`,
    entriesListAria: '불변 저장 entries 목록',
    resizeHandleAria: '저장 entries와 도출 messages 패널 너비 조절',
    messagesPaneTitle: '도출된 context().messages (규칙별 실시간 재계산)',
    messagesReadyChip: (count) => `프로바이더 전송 가능 · ${count}건`,
    messagesIntermediateChip: (count) => `중간 상태 · ${count}건`,
    messagesListAria: '도출 모델 컨텍스트 messages 목록',
    originFromEntry: (id) => `#${id}에서 도출`,
    originSynthetic: '대응 항목 없음 (합성)',
    invariantLead: (short) => `${short}: `,
    badges: {
      rule5HeadFront: 'rule 5 · head 선두 배치',
      rule6InPlace: 'rule 6 · 원래 위치 유지',
      rule4ReplacedBy: (editId) => `rule 4 · #${editId}로 대체됨`,
      pendingRule9Drop: 'rule 9 제외 예정',
      rule7HoistedBefore15: 'rule 7 · #15 앞으로 이동',
      rule7AlignedByCallOrder: 'rule 7 · 호출 순 정렬',
      rule8SyntheticError: 'rule 8 · isError 합성',
    },
    entryStatuses: {
      beforeHead: 'head 이전 · 미전송',
      headTarget: (target) => `H · head #${target}`,
      droppedByRule9: 'rule 9 제외됨',
      editsTarget: (target) => `edits #${target}`,
      noMessageContribution: '메시지 기여 없음',
      replacedByEdit: 'edit로 대체됨',
      inActiveRange: '활성 범위 내',
    },
  },
}
