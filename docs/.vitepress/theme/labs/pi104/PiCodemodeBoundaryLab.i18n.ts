import type { SiteLocale } from '../../lib/i18n'

export interface PiCodemodeBoundaryCopy {
  readonly execModeLabel: string
  readonly execModeAria: string
  readonly modeDirect: string
  readonly modeCodemode: string
  readonly gateBlockAria: string
  readonly gateBlockLabel: string
  readonly crashAfterWriteAria: string
  readonly crashAfterWriteLabel: string
  readonly mcpOutputSchemaAria: string
  readonly mcpOutputSchemaLabel: string
  readonly meterLabel: string
  readonly meterSavedSuffix: (savedPct: number) => string
  readonly meterDirectSuffix: string
  readonly resizableAria: string
  readonly paneVmTitle: string
  readonly vmNoApisChip: string
  readonly toScriptValueStructured: string
  readonly toScriptValuePlain: string
  readonly vmReturnPlainText: string
  readonly storeDropped: string
  readonly vmUnusedChip: string
  readonly vmUnusedDesc: string
  readonly handleVmHostAria: string
  readonly paneHostTitle: string
  readonly hostCallReadSideEffect: string
  readonly hostCallBlockedStatus: string
  readonly hostCallWriteBlockedSideEffect: string
  readonly hostCallWriteCrashedSideEffect: string
  readonly hostCallWriteOkSideEffect: string
  readonly directReadStatus: string
  readonly directReadSideEffect: string
  readonly directWriteStatus: string
  readonly directWriteBlockedSideEffect: string
  readonly directWriteOkSideEffect: string
  readonly crashAlertDiskPersisted: string
  readonly handleHostLlmAria: string
  readonly paneLlmTitle: string
  readonly llmOnlyStep5Chip: string
  readonly llmAll50Chip: string
  readonly transcriptDirectResult50: string
  readonly transcriptDirectTotal: string
  readonly transcriptCodemodeBlockedNote: string
  readonly transcriptCodemodeCrashedNote: string
  readonly transcriptCodemodeOkNote: string
  readonly invariantDirect: string
  readonly invariantCrashed: string
  readonly invariantBlocked: string
  readonly invariantCodemodeOk: (savedPct: number) => string
}

export const PI_CODEMODE_BOUNDARY_COPY: Record<SiteLocale, PiCodemodeBoundaryCopy> = {
  en: {
    execModeLabel: 'Execution mode',
    execModeAria: 'Tool call execution mode',
    modeDirect: 'Direct multi-turn (50 issues)',
    modeCodemode: 'Codemode script (filter in VM)',
    gateBlockAria: 'Inject permission gate block on 2nd nested call',
    gateBlockLabel: 'Permission gate blocks 2nd nested call',
    crashAfterWriteAria: 'Inject script exception after 1st file write',
    crashAfterWriteLabel: 'Script throws after 1st file write',
    mcpOutputSchemaAria: 'Enable structured return via MCP tool outputSchema',
    mcpOutputSchemaLabel: 'MCP tool has outputSchema',
    meterLabel: 'Tokens entering LLM context',
    meterSavedSuffix: (savedPct) => `(${savedPct}% saved vs. direct calls)`,
    meterDirectSuffix: '(all 50 raw payloads enter context)',
    resizableAria: 'Codemode three-boundary comparison view',
    paneVmTitle: '① QuickJS WASI VM Memory',
    vmNoApisChip: 'No fetch / setTimeout / fs',
    toScriptValueStructured: 'toScriptValue: declares outputSchema → resolves to structuredContent (with isError)',
    toScriptValuePlain: 'toScriptValue: no outputSchema → resolves to plain-text string',
    vmReturnPlainText: '"#101 [P0] OAuth refresh race\\n#102 [P2] docs typo\\n…(50 plain-text items total)"',
    storeDropped: 'Script failed → write not reported; store mutations discarded',
    vmUnusedChip: 'QuickJS sandbox unused',
    vmUnusedDesc:
      'In direct mode there is no private VM heap: every tool result must pass through the model context before the model can filter it on the next turn.',
    handleVmHostAria: 'Resize QuickJS sandbox and host pipeline panels',
    paneHostTitle: '② Host Hooks & Durable Side Effects',
    hostCallReadSideEffect: 'Read-only fetch of 50 issues (~18,400 tokens stay inside the VM)',
    hostCallBlockedStatus: 'Blocked by tool_call permission gate (block: true)',
    hostCallWriteBlockedSideEffect:
      'Denied by permission gate; skips execute() and rejects with Error inside the VM',
    hostCallWriteCrashedSideEffect:
      'Written to disk at triage.md — the script crashed afterward, and this write is never rolled back!',
    hostCallWriteOkSideEffect: 'Written to disk at triage.md (3 P0 summaries)',
    directReadStatus: '50 direct model tool-call turns',
    directReadSideEffect: 'All 50 raw issue payloads are appended directly to the conversation transcript',
    directWriteStatus: 'Write executed',
    directWriteBlockedSideEffect: 'Write blocked by permission gate',
    directWriteOkSideEffect: 'Written to disk at triage.md',
    crashAlertDiskPersisted: 'Disk file triage.md: persisted (not rolled back)',
    handleHostLlmAria: 'Resize host pipeline and model context panels',
    paneLlmTitle: '③ LLM Context Payload',
    llmOnlyStep5Chip: 'Only Step 5 output enters context',
    llmAll50Chip: 'All 50 items enter context',
    transcriptDirectResult50: 'toolResult ×50: 50 full issue bodies, comments, and labels (~18,400 tokens)',
    transcriptDirectTotal: '— Total entering context: ~19,600 tokens',
    transcriptCodemodeBlockedNote: '— 50 raw issues never entered context (~420 tokens only)',
    transcriptCodemodeCrashedNote: '— No codemode-store entry was appended, yet triage.md remains on disk!',
    transcriptCodemodeOkNote: '— 50 raw issues stopped inside the QuickJS VM (~420 tokens reach the model)',
    invariantDirect:
      'Direct multi-turn calls send every byte of all 50 issues into the LLM context (~19,600 tokens). Rule of thumb: call tools directly only when the model must read every byte of the output; use Codemode for counting, filtering, and aggregation.',
    invariantCrashed:
      'Asymmetric dual-boundary semantics: when the script throws after call_7/2 writes to disk, executeCodemode does not append a codemode-store entry (written only when done.ok === true), but host side effects already executed by nested tool calls (triage.md) are never undone or rolled back!',
    invariantBlocked:
      'Nested calls remain full first-class tool calls (Figure 6.4, Step 3): call_7/2 carries parentToolCallId: "call_7" and still runs through validate, the tool_call permission gate, and tool_result hooks; when blocked, it rejects with an Error inside QuickJS.',
    invariantCodemodeOk: (savedPct) =>
      `Dual-boundary isolation active: the QuickJS WASI sandbox (256 MiB heap, no network/timers, frozen built-ins) absorbs all 50 raw issues and returns only the 3-line summary from Step 5 to the model, saving ${savedPct}% of context tokens.`,
  },
  'zh-CN': {
    execModeLabel: '执行模式',
    execModeAria: '工具调用执行方式',
    modeDirect: '直接多轮调用 (50 条 Issue)',
    modeCodemode: 'Codemode 脚本 (VM 内过滤)',
    gateBlockAria: '注入权限门控拦截第 2 次嵌套调用',
    gateBlockLabel: '权限门控拦截第 2 次嵌套调用',
    crashAfterWriteAria: '注入第 1 次写文件后脚本抛异常',
    crashAfterWriteLabel: '第 1 次写文件后脚本抛异常',
    mcpOutputSchemaAria: '启用 MCP 工具 outputSchema 结构化返回',
    mcpOutputSchemaLabel: 'MCP 工具带 outputSchema',
    meterLabel: '进入 LLM 上下文的 Token 消耗',
    meterSavedSuffix: (savedPct) => `（较直接调用节省 ${savedPct}%）`,
    meterDirectSuffix: '（50 条原始载荷全部入上下文）',
    resizableAria: 'Codemode 三边界对照视图',
    paneVmTitle: '① QuickJS WASI VM 内存',
    vmNoApisChip: '无 fetch / setTimeout / fs',
    toScriptValueStructured: 'toScriptValue：声明 outputSchema → resolve 为 structuredContent（含 isError）',
    toScriptValuePlain: 'toScriptValue：无 outputSchema → resolve 为纯文本 string',
    vmReturnPlainText: '"#101 [P0] OAuth refresh race\\n#102 [P2] docs typo\\n…(共 50 条纯文本)"',
    storeDropped: '脚本失败 → 不报告写入，store 变更已丢弃',
    vmUnusedChip: '未使用 QuickJS 沙箱',
    vmUnusedDesc:
      '直接模式下不存在 VM 私有堆内存：每条工具结果都必须经由模型上下文传递，才能在下一轮被模型筛选。',
    handleVmHostAria: '调整 QuickJS 沙箱与宿主机流水线面板比例',
    paneHostTitle: '② 宿主机钩子与持久副作用',
    hostCallReadSideEffect: '只读拉取 50 条 Issue（约 18,400 tokens 留在 VM）',
    hostCallBlockedStatus: 'tool_call 权限门控阻断 (block: true)',
    hostCallWriteBlockedSideEffect: '被权限门控拒绝，跳过 execute()，VM 内 reject(Error)',
    hostCallWriteCrashedSideEffect: '已写入磁盘 triage.md —— 脚本随后崩溃，此写入绝不会回滚！',
    hostCallWriteOkSideEffect: '已写入磁盘 triage.md（3 条 P0 摘要）',
    directReadStatus: '50 轮直接模型工具调用',
    directReadSideEffect: '全部 50 条原始 Issue 载荷直接写入对话记录',
    directWriteStatus: '执行写入',
    directWriteBlockedSideEffect: '权限门控阻断写入',
    directWriteOkSideEffect: '已写入磁盘 triage.md',
    crashAlertDiskPersisted: '磁盘文件 triage.md：已持久化（不回滚）',
    handleHostLlmAria: '调整宿主机流水线与模型上下文面板比例',
    paneLlmTitle: '③ LLM 对话上下文载荷',
    llmOnlyStep5Chip: '仅步骤 5 输出入上下文',
    llmAll50Chip: '50 条全量入上下文',
    transcriptDirectResult50: 'toolResult ×50: 50 条完整 Issue 正文、评论、标签（~18,400 tokens）',
    transcriptDirectTotal: '— 总计进入上下文：~19,600 tokens',
    transcriptCodemodeBlockedNote: '— 50 条原始 Issue 从未进入上下文（仅 ~420 tokens）',
    transcriptCodemodeCrashedNote: '— codemode-store 未追加条目；但 triage.md 已留在磁盘！',
    transcriptCodemodeOkNote: '— 50 条原始 Issue 止于 QuickJS VM（仅 ~420 tokens 进入模型）',
    invariantDirect:
      '直接多轮调用会把 50 条 Issue 的每一个字节都送进 LLM 上下文（约 19,600 tokens）。经验法则：仅当模型需要读取结果的每一个字节时才直接调用；计数、筛选、聚合应使用 Codemode。',
    invariantCrashed:
      '双边界非对称语义：脚本在 call_7/2 写盘后抛异常，executeCodemode 不会追加 codemode-store 条目（仅 done.ok === true 时写入），但宿主机已执行的嵌套工具副作用（triage.md）不会撤销或回滚！',
    invariantBlocked:
      '嵌套调用仍是完整的一等工具调用（图 6.4 步骤 3）：call_7/2 携带 parentToolCallId: "call_7"，照常经过 validate、tool_call 权限门控与 tool_result 钩子，被阻断后在 QuickJS 内以 Error reject。',
    invariantCodemodeOk: (savedPct) =>
      `双边界隔离生效：QuickJS WASI 沙箱（256 MiB 堆、无网络/计时器、冻结内置对象）吞下 50 条原始 Issue，仅将步骤 5 的 3 行摘要送回模型，节省 ${savedPct}% 上下文 Token。`,
  },
  ja: {
    execModeLabel: '実行モード',
    execModeAria: 'ツール呼び出しの実行方式',
    modeDirect: '直接マルチターン (50 件の Issue)',
    modeCodemode: 'Codemode スクリプト (VM 内フィルタ)',
    gateBlockAria: '2 回目のネスト呼び出しに対する権限ゲートブロックを注入',
    gateBlockLabel: '権限ゲートが 2 回目のネスト呼び出しをブロック',
    crashAfterWriteAria: '1 回目のファイル書き込み後にスクリプト例外を注入',
    crashAfterWriteLabel: '1 回目のファイル書き込み後にスクリプト例外発生',
    mcpOutputSchemaAria: 'MCP ツールの outputSchema 構造化返却を有効化',
    mcpOutputSchemaLabel: 'MCP ツールに outputSchema あり',
    meterLabel: 'LLM コンテキストに入るトークン消費',
    meterSavedSuffix: (savedPct) => `（直接呼び出し比 ${savedPct}% 節約）`,
    meterDirectSuffix: '（50 件の生ペイロードがすべてコンテキストへ）',
    resizableAria: 'Codemode 3 境界比較ビュー',
    paneVmTitle: '① QuickJS WASI VM メモリ',
    vmNoApisChip: 'fetch / setTimeout / fs なし',
    toScriptValueStructured:
      'toScriptValue: outputSchema 宣言あり → structuredContent（isError を含む）として resolve',
    toScriptValuePlain: 'toScriptValue: outputSchema なし → プレーンテキスト string として resolve',
    vmReturnPlainText: '"#101 [P0] OAuth refresh race\\n#102 [P2] docs typo\\n…(プレーンテキスト全 50 件)"',
    storeDropped: 'スクリプト失敗 → 書き込みは報告されず、store の変更は破棄',
    vmUnusedChip: 'QuickJS サンドボックス未使用',
    vmUnusedDesc:
      '直接モードには VM 専用のプライベートヒープがないため、すべてのツール結果がいったんモデルコンテキストを経由してから次ターンでフィルタリングされます。',
    handleVmHostAria: 'QuickJS サンドボックスとホストパイプラインのパネル幅を調整',
    paneHostTitle: '② ホストフックと永続的な副作用',
    hostCallReadSideEffect: '読み取り専用で 50 件の Issue を取得（約 18,400 tokens は VM 内に留まる）',
    hostCallBlockedStatus: 'tool_call 権限ゲートでブロック (block: true)',
    hostCallWriteBlockedSideEffect:
      '権限ゲートで拒否され、execute() をスキップして VM 内で Error として reject',
    hostCallWriteCrashedSideEffect:
      'ディスクの triage.md へ書き込み済み — 後続でスクリプトがクラッシュしても、この書き込みはロールバックされません！',
    hostCallWriteOkSideEffect: 'ディスクの triage.md へ書き込み済み（P0 要約 3 件）',
    directReadStatus: 'モデルによる 50 ラウンドの直接ツール呼び出し',
    directReadSideEffect: '50 件すべての生 Issue ペイロードがそのまま会話履歴に書き込まれる',
    directWriteStatus: '書き込みを実行',
    directWriteBlockedSideEffect: '権限ゲートが書き込みをブロック',
    directWriteOkSideEffect: 'ディスクの triage.md へ書き込み済み',
    crashAlertDiskPersisted: 'ディスクファイル triage.md: 永続化済み（ロールバックなし）',
    handleHostLlmAria: 'ホストパイプラインとモデルコンテキストのパネル幅を調整',
    paneLlmTitle: '③ LLM 会話コンテキストペイロード',
    llmOnlyStep5Chip: 'ステップ 5 の出力のみコンテキストへ',
    llmAll50Chip: '50 件全量がコンテキストへ',
    transcriptDirectResult50: 'toolResult ×50: 50 件の完全な Issue 本文・コメント・ラベル（~18,400 tokens）',
    transcriptDirectTotal: '— コンテキストに入った合計: ~19,600 tokens',
    transcriptCodemodeBlockedNote: '— 50 件の生 Issue はコンテキストに入らず（わずか ~420 tokens）',
    transcriptCodemodeCrashedNote: '— codemode-store へのエントリ追加なし。しかし triage.md はディスクに残存！',
    transcriptCodemodeOkNote: '— 50 件の生 Issue は QuickJS VM で遮断（モデルへ渡るのは ~420 tokens のみ）',
    invariantDirect:
      '直接マルチターン呼び出しでは、50 件の Issue のすべてのバイトが LLM コンテキストに入ります（約 19,600 tokens）。経験則として、モデルが出力の全バイトを読む必要がある場合のみ直接呼び出し、カウント・フィルタリング・集約には Codemode を使います。',
    invariantCrashed:
      '二重境界の非対称セマンティクス: call_7/2 のディスク書き込み後にスクリプトが例外を投げると、executeCodemode は codemode-store エントリを追加しません（done.ok === true のときのみ記録）。ただし、ホスト側で実行済みのネストツール副作用（triage.md）は取り消されずロールバックもされません！',
    invariantBlocked:
      'ネスト呼び出しも完全なファーストクラスのツール呼び出しです（図 6.4 ステップ 3）。call_7/2 は parentToolCallId: "call_7" を保持したまま通常通り validate・tool_call 権限ゲート・tool_result フックを通過し、ブロックされると QuickJS 内で Error として reject されます。',
    invariantCodemodeOk: (savedPct) =>
      `二重境界の分離が有効: QuickJS WASI サンドボックス（256 MiB ヒープ、ネットワーク/タイマーなし、組み込みオブジェクト凍結）が 50 件の生 Issue を吸収し、ステップ 5 の 3 行要約だけをモデルへ返すため、コンテキストトークンを ${savedPct}% 節約できます。`,
  },
  ko: {
    execModeLabel: '실행 모드',
    execModeAria: '도구 호출 실행 방식',
    modeDirect: '직접 멀티턴 호출 (50개 Issue)',
    modeCodemode: 'Codemode 스크립트 (VM 내 필터링)',
    gateBlockAria: '2번째 중첩 호출에 권한 게이트 차단 주입',
    gateBlockLabel: '권한 게이트가 2번째 중첩 호출 차단',
    crashAfterWriteAria: '1번째 파일 쓰기 후 스크립트 예외 주입',
    crashAfterWriteLabel: '1번째 파일 쓰기 후 스크립트 예외 발생',
    mcpOutputSchemaAria: 'MCP 도구 outputSchema 구조화 반환 활성화',
    mcpOutputSchemaLabel: 'MCP 도구에 outputSchema 포함',
    meterLabel: 'LLM 컨텍스트로 유입되는 토큰 소비',
    meterSavedSuffix: (savedPct) => `(직접 호출 대비 ${savedPct}% 절감)`,
    meterDirectSuffix: '(50개 원본 페이로드 전체가 컨텍스트로 유입)',
    resizableAria: 'Codemode 3경계 비교 뷰',
    paneVmTitle: '① QuickJS WASI VM 메모리',
    vmNoApisChip: 'fetch / setTimeout / fs 없음',
    toScriptValueStructured: 'toScriptValue: outputSchema 선언됨 → structuredContent(isError 포함)로 resolve',
    toScriptValuePlain: 'toScriptValue: outputSchema 없음 → 일반 텍스트 string으로 resolve',
    vmReturnPlainText: '"#101 [P0] OAuth refresh race\\n#102 [P2] docs typo\\n…(총 50개 일반 텍스트)"',
    storeDropped: '스크립트 실패 → 쓰기 미보고, store 변경 사항 폐기됨',
    vmUnusedChip: 'QuickJS 샌드박스 미사용',
    vmUnusedDesc:
      '직접 모드에는 VM 전용 프라이빗 힙이 없으므로, 모든 도구 결과가 모델 컨텍스트를 거쳐야만 다음 턴에서 모델이 필터링할 수 있습니다.',
    handleVmHostAria: 'QuickJS 샌드박스와 호스트 파이프라인 패널 비율 조절',
    paneHostTitle: '② 호스트 훅 및 영구 부수효과',
    hostCallReadSideEffect: '읽기 전용으로 50개 Issue 조회(약 18,400 tokens가 VM 내부에 머무름)',
    hostCallBlockedStatus: 'tool_call 권한 게이트에서 차단됨 (block: true)',
    hostCallWriteBlockedSideEffect:
      '권한 게이트에 의해 거부됨, execute() 건너뛰고 VM 내부에서 reject(Error)',
    hostCallWriteCrashedSideEffect:
      '디스크의 triage.md에 기록됨 — 이후 스크립트가 크래시해도 이 쓰기는 절대 롤백되지 않습니다!',
    hostCallWriteOkSideEffect: '디스크의 triage.md에 기록됨(P0 요약 3건)',
    directReadStatus: '50라운드 직접 모델 도구 호출',
    directReadSideEffect: '50개 원본 Issue 페이로드 전체가 대화 기록에 직접 추가됨',
    directWriteStatus: '쓰기 실행',
    directWriteBlockedSideEffect: '권한 게이트가 쓰기를 차단함',
    directWriteOkSideEffect: '디스크의 triage.md에 기록됨',
    crashAlertDiskPersisted: '디스크 파일 triage.md: 영구 저장됨(롤백 없음)',
    handleHostLlmAria: '호스트 파이프라인과 모델 컨텍스트 패널 비율 조절',
    paneLlmTitle: '③ LLM 대화 컨텍스트 페이로드',
    llmOnlyStep5Chip: '단계 5 출력만 컨텍스트로 유입',
    llmAll50Chip: '50개 전체가 컨텍스트로 유입',
    transcriptDirectResult50: 'toolResult ×50: 50개 전체 Issue 본문, 댓글, 라벨(~18,400 tokens)',
    transcriptDirectTotal: '— 컨텍스트 유입 총계: ~19,600 tokens',
    transcriptCodemodeBlockedNote: '— 50개 원본 Issue는 컨텍스트에 유입되지 않음(~420 tokens만 사용)',
    transcriptCodemodeCrashedNote: '— codemode-store 항목은 추가되지 않았지만 triage.md는 디스크에 남아 있습니다!',
    transcriptCodemodeOkNote: '— 50개 원본 Issue는 QuickJS VM에서 차단됨(모델에는 ~420 tokens만 전달)',
    invariantDirect:
      '직접 멀티턴 호출은 50개 Issue의 모든 바이트를 LLM 컨텍스트로 전송합니다(약 19,600 tokens). 경험 법칙: 모델이 결과의 모든 바이트를 읽어야 할 때만 직접 호출하고, 집계·필터링·병합에는 Codemode를 사용하세요.',
    invariantCrashed:
      '이중 경계의 비대칭 의미론: call_7/2가 디스크에 기록한 뒤 스크립트가 예외를 던지면 executeCodemode는 codemode-store 항목을 추가하지 않습니다(done.ok === true일 때만 기록). 그러나 호스트에서 이미 실행된 중첩 도구 부수효과(triage.md)는 취소되거나 롤백되지 않습니다!',
    invariantBlocked:
      '중첩 호출도 완전한 일급 도구 호출입니다(그림 6.4 단계 3): call_7/2는 parentToolCallId: "call_7"을 유지한 채 validate, tool_call 권한 게이트, tool_result 훅을 그대로 거치며, 차단되면 QuickJS 내부에서 Error로 reject됩니다.',
    invariantCodemodeOk: (savedPct) =>
      `이중 경계 격리 활성화: QuickJS WASI 샌드박스(256 MiB 힙, 네트워크/타이머 없음, 내장 객체 동결)가 50개 원본 Issue를 흡수하고 단계 5의 3줄 요약만 모델로 반환하여 컨텍스트 토큰을 ${savedPct}% 절감합니다.`,
  },
}
