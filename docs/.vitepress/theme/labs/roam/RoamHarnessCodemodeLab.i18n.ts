import type { SiteLocale } from '../../lib/i18n'

export type StageId = 'sidebar' | 'wake' | 'codemode' | 'park' | 'resume'

export interface StageCopy {
  readonly short: string
  readonly title: string
}

export interface RoamHarnessCodemodeLabCopy {
  readonly stepperAria: string
  readonly stages: Record<StageId, StageCopy>
  readonly prevStep: string
  readonly nextStep: string
  readonly resetBtn: string
  readonly disableBashAria: string
  readonly disableBashLabel: {
    readonly prefix: string
    readonly mid: string
    readonly suffix: string
  }
  readonly approvalGateAria: string
  readonly approvalGateLabel: {
    readonly prefix: string
    readonly suffix: string
  }
  readonly workerCardHeading: string
  readonly workerIdleChip: string
  readonly workerRunningChip: string
  readonly workerMeterLabel: string
  readonly quickJsCardHeading: string
  readonly quickJsIdleChip: string
  readonly quickJsRunningChip: string
  readonly quickJsMeterLabel: string
  readonly desiredCardHeading: string
  readonly observedCardHeading: string
  readonly shapingSectionAria: string
  readonly shapingCardHeading: string
  readonly shapingChipDisabled: string
  readonly shapingChipFull: string
  readonly actingColLabel: string
  readonly bashDisabledChip: string
  readonly shapingColLabel: string
  readonly toolsBashPrunedChip: string
  readonly traceSectionLabel: string
  readonly widgetCallTitle: string
  readonly readCall: {
    readonly badgeIdle: string
    readonly badgeCodemode: string
    readonly badgeParkGated: string
    readonly badgeParkUngated: string
    readonly badgeResumeGated: string
    readonly badgeResumeUngated: string
    readonly noteResumeGated: string
    readonly noteDefault: string
  }
  readonly writeCall: {
    readonly badgeIdle: string
    readonly badgeCodemodeGated: string
    readonly badgeCodemodeUngated: string
    readonly badgeParkGated: string
    readonly badgeParkUngated: string
    readonly badgeResume: string
    readonly noteGated: string
    readonly noteDefault: string
  }
  readonly widgetCall: {
    readonly badgeResume: string
    readonly badgeParkUngated: string
    readonly badgeWaiting: string
    readonly note: string
  }
  readonly invariants: {
    readonly sidebar: string
    readonly wake: string
    readonly codemode: string
    readonly parkGated: string
    readonly parkUngated: string
    readonly resumeGated: string
    readonly resumeUngated: string
  }
  readonly invariantLead: string
}

export const ROAM_HARNESS_CODEMODE_LAB_COPY: Record<SiteLocale, RoamHarnessCodemodeLabCopy> = {
  en: {
    stepperAria: 'Five-stage Session Worker and Code Mode lifecycle',
    stages: {
      sidebar: { short: '1. Browse Sidebar', title: '1. Browse Sidebar (Server Read-Only)' },
      wake: { short: '2. Wake Worker', title: '2. User Message → Wake Worker' },
      codemode: { short: '3. Code Mode Script', title: '3. Execute Code Mode Script' },
      park: { short: '4. Park & Hibernate', title: '4. beforeTool Approval Park & Hibernate' },
      resume: { short: '5. Replay & Commit', title: '5. Approved → Replay & Resume' },
    },
    prevStep: 'Previous',
    nextStep: 'Next',
    resetBtn: 'Reset Lifecycle',
    disableBashAria: 'Tool toggle: disable bash (pi.tools.coding)',
    disableBashLabel: {
      prefix: 'Tool toggle: disable ',
      mid: ' (',
      suffix: ')',
    },
    approvalGateAria: 'Inject beforeTool human approval gate',
    approvalGateLabel: {
      prefix: 'Inject ',
      suffix: ' human approval gate',
    },
    workerCardHeading: 'SESSION WORKER USS MEMORY BUDGET',
    workerIdleChip: 'Hibernated / Not spawned',
    workerRunningChip: 'Running (WORKER_V8_FLAGS)',
    workerMeterLabel: 'Worker USS vs. 55 MiB budget',
    quickJsCardHeading: 'CODE MODE QUICKJS WASI HEAP CAP',
    quickJsIdleChip: 'worker_thread not resident',
    quickJsRunningChip: 'Lazy-loaded & running',
    quickJsMeterLabel: 'QuickJS WASI heap vs. 64 MiB cap',
    desiredCardHeading: 'DESIRED STATE (SERVER AUTHORITATIVE INTENT)',
    observedCardHeading: 'OBSERVED STATE (WORKER · OWNAGENT)',
    shapingSectionAria: 'Acting vs. Shaping layering and Code Mode replay trace',
    shapingCardHeading: 'ACTING (THINGTOOLS) vs. SHAPING (THINGHARNESS) LIVE PROJECTION',
    shapingChipDisabled: 'thingHarness recomputed: bash removed from prompt & bindings',
    shapingChipFull: 'Full coding toolset available (including bash)',
    actingColLabel: 'Acting · thingTools registered tools',
    bashDisabledChip: 'bash (disabled)',
    shapingColLabel: 'Shaping · thingHarness injected Code Mode bindings',
    toolsBashPrunedChip: 'tools.bash (pruned)',
    traceSectionLabel: 'Code Mode script calls & Durable replay trace',
    widgetCallTitle: 'Diff Preview',
    readCall: {
      badgeIdle: 'Not run yet',
      badgeCodemode: 'Executed · Result cached in Durable',
      badgeParkGated: 'Result persisted (kept across hibernation)',
      badgeParkUngated: 'Executed & cached',
      badgeResumeGated: 'Durable cache replay · 0 duplicate I/O',
      badgeResumeUngated: 'Completed',
      noteResumeGated:
        'Re-executing the script hits the Durable history log directly and never re-reads from disk.',
      noteDefault:
        'Read-only call produces a deterministic receipt persisted with the Durable checkpoint.',
    },
    writeCall: {
      badgeIdle: 'Not run yet',
      badgeCodemodeGated: 'Hit beforeTool approval hook',
      badgeCodemodeUngated: 'Executed write directly',
      badgeParkGated: 'Parked awaiting RequestSettled',
      badgeParkUngated: 'No gate · Direct write completed',
      badgeResume: 'Approved · Write completed',
      noteGated:
        'beforeTool issues a human Request (notice: false) and parks the task on RequestSettled, waiting for human approval with zero memory footprint.',
      noteDefault:
        'The write tool executes and commits its result entry to the durable session log.',
    },
    widgetCall: {
      badgeResume: 'Executed · Rendered opaque sandbox widget',
      badgeParkUngated: 'No gate · Executed straight through',
      badgeWaiting: 'Waiting for write to finish',
      note: 'After resuming, the script creates an interactive HTML Widget inside the same Code Mode task and reports Observed state via OwnAgent(incarnation, seq).',
    },
    invariants: {
      sidebar:
        'On-demand spawning & Desired/Observed separation: while browsing the sidebar, the Server serves AgentKind summaries directly without spawning any Session Worker (Worker USS = 0 MiB), keeping hundreds of historical sessions near zero RAM.',
      wake: 'LocalRunner spawns a Worker with WORKER_V8_FLAGS only when the user actually sends a message (~38 MiB < 55 MiB budget), while strictly layering Acting (thingTools execution) from Shaping (thingHarness prompt and binding pruning).',
      codemode:
        'Code Mode lazily starts a 64 MiB heap-capped QuickJS WASI worker_thread only when executing a script; every tool call is recorded in the host Durable ledger to back deterministic resume later.',
      parkGated:
        'Zero-memory approval parking: beforeTool emits a human Request (notice: false) and parks the Durable task at RequestSettled; the QuickJS thread exits immediately and the idle Worker can hibernate completely (0 MiB), resuming cleanly hours later once approved.',
      parkUngated:
        'With the beforeTool human approval gate disabled, the script skips RequestSettled parking; the QuickJS thread (22 MiB) and Worker (42 MiB) stay resident in RAM and execute write and widget__make straight through.',
      resumeGated:
        'Durable replay-resume invariant: approval wakes a new Worker generation (incarnation: 2); as QuickJS re-runs the script, it replays the cached tools.read result without re-triggering side effects, then executes the approved tools.write and widget__make and commits Observed state via OwnAgent.',
      resumeUngated:
        'Completion invariant: all tool results and Observed state report back to the Server atomically through OwnAgent(incarnation, seq), so the sidebar reflects the final summary without polling the Worker.',
    },
    invariantLead: 'Worker & Code Mode Invariant: ',
  },
  'zh-CN': {
    stepperAria: 'Session Worker 与 Code Mode 五阶段生命周期',
    stages: {
      sidebar: { short: '1. 侧边栏浏览', title: '1. 侧边栏浏览（仅读 Server）' },
      wake: { short: '2. 唤醒 Worker', title: '2. 用户发消息 → 唤醒 Worker' },
      codemode: { short: '3. Code Mode 脚本', title: '3. Code Mode 执行脚本' },
      park: { short: '4. 审批挂起与休眠', title: '4. beforeTool 审批挂起与休眠' },
      resume: { short: '5. 重放续跑提交', title: '5. 审批通过 → 重放续跑' },
    },
    prevStep: '上一步',
    nextStep: '下一步',
    resetBtn: '重置生命周期',
    disableBashAria: '工具开关：关闭 bash (pi.tools.coding)',
    disableBashLabel: {
      prefix: '工具开关：关闭 ',
      mid: ' (',
      suffix: ')',
    },
    approvalGateAria: '注入 beforeTool 人工审批闸门',
    approvalGateLabel: {
      prefix: '注入 ',
      suffix: ' 人工审批闸门',
    },
    workerCardHeading: 'SESSION WORKER USS 内存预算',
    workerIdleChip: '休眠 / 未启动',
    workerRunningChip: '运行中 (WORKER_V8_FLAGS)',
    workerMeterLabel: 'Worker USS 相对 55 MiB 预算',
    quickJsCardHeading: 'CODE MODE QUICKJS WASI 堆上限',
    quickJsIdleChip: 'worker_thread 未驻留',
    quickJsRunningChip: '懒加载运行中',
    quickJsMeterLabel: 'QuickJS WASI 堆相对 64 MiB 上限',
    desiredCardHeading: 'DESIRED 状态（SERVER 权威意图）',
    observedCardHeading: 'OBSERVED 状态（WORKER · OWNAGENT）',
    shapingSectionAria: 'Acting 与 Shaping 分层及 Code Mode 重放轨迹',
    shapingCardHeading: 'ACTING (THINGTOOLS) vs SHAPING (THINGHARNESS) 实时投影',
    shapingChipDisabled: 'thingHarness 已重算：bash 已从提示词与绑定移除',
    shapingChipFull: '全量编码工具可用（含 bash）',
    actingColLabel: 'Acting · thingTools 注册工具',
    bashDisabledChip: 'bash (已关闭)',
    shapingColLabel: 'Shaping · thingHarness 注入 Code Mode 绑定',
    toolsBashPrunedChip: 'tools.bash (已裁剪)',
    traceSectionLabel: 'Code Mode 脚本调用与 Durable 重放轨迹',
    widgetCallTitle: '改动预览',
    readCall: {
      badgeIdle: '尚未运行',
      badgeCodemode: '已执行 · 结果写入 Durable 缓存',
      badgeParkGated: '结果已持久化（休眠保留）',
      badgeParkUngated: '已执行并缓存',
      badgeResumeGated: 'Durable 缓存重放 · 0 次重复 I/O',
      badgeResumeUngated: '已完成',
      noteResumeGated: '重新执行脚本时直接命中 Durable 历史记录，绝不重复读取磁盘。',
      noteDefault: '只读调用产生确定性回执并随 Durable 检查点落盘。',
    },
    writeCall: {
      badgeIdle: '尚未运行',
      badgeCodemodeGated: '命中 beforeTool 审批钩子',
      badgeCodemodeUngated: '直接执行写入',
      badgeParkGated: '已挂起等待 RequestSettled',
      badgeParkUngated: '无闸门 · 直接写入完成',
      badgeResume: '审批通过 · 执行写入完成',
      noteGated:
        'beforeTool 签发人工 Request (notice: false)，任务停泊于 RequestSettled，零内存等待人工决定。',
      noteDefault: '写入工具执行并把结果条目提交到持久会话日志。',
    },
    widgetCall: {
      badgeResume: '已执行 · 渲染不透明沙箱组件',
      badgeParkUngated: '无闸门 · 连续执行完成',
      badgeWaiting: '等待 write 完成后继续',
      note: '脚本续跑后在同一 Code Mode 任务内生成交互式 HTML Widget，并通过 OwnAgent(incarnation, seq) 回报 Observed 状态。',
    },
    invariants: {
      sidebar:
        '按需拉起与 Desired/Observed 分离：仅浏览侧边栏时，Server 直接提供 AgentKind 摘要而不启动任何 Session Worker（Worker USS = 0 MiB），确保数百个历史会话几乎零内存驻留。',
      wake: 'LocalRunner 仅在用户真正发言时以 WORKER_V8_FLAGS 拉起 Worker（~38 MiB < 55 MiB 预算）；同时把 Acting（thingTools 工具执行）与 Shaping（thingHarness 提示词与绑定裁剪）严格分层。',
      codemode:
        'Code Mode 延迟启动 64 MiB 堆上限的 QuickJS WASI worker_thread（仅在实际跑脚本时分配）；每次工具调用都会经宿主 Durable 账本留痕，为后续断点续跑提供缓存基础。',
      parkGated:
        '审批挂起零内存驻留：beforeTool 抛出人工 Request（notice: false）并将 Durable 任务停泊在 RequestSettled；QuickJS 线程立即退出、空闲 Worker 可整进程休眠（0 MiB），等几小时后审批通过再精确恢复。',
      parkUngated:
        '已关闭 beforeTool 人工审批闸门：脚本不进入 RequestSettled 停泊，QuickJS 线程（22 MiB）与 Worker（42 MiB）持续驻留内存并直接贯穿执行 write 与 widget__make。',
      resumeGated:
        'Durable 重放续跑不变量：审批通过唤醒新代次 Worker（incarnation: 2），QuickJS 重跑脚本时直接重放已缓存的 tools.read 结果而不重复触发副作用，再执行获批的 tools.write 与 widget__make 并通过 OwnAgent 提交 Observed 状态。',
      resumeUngated:
        '执行收尾不变量：所有工具结果与 Observed 状态通过 OwnAgent(incarnation, seq) 原子汇报回 Server，侧边栏无需轮询 Worker 即可看到最终摘要。',
    },
    invariantLead: 'Worker 与 Code Mode 不变量：',
  },
  ja: {
    stepperAria: 'Session Worker と Code Mode の 5 段階ライフサイクル',
    stages: {
      sidebar: { short: '1. サイドバー閲覧', title: '1. サイドバー閲覧（Server 読み取りのみ）' },
      wake: { short: '2. Worker 起動', title: '2. ユーザー発言 → Worker 起動' },
      codemode: { short: '3. Code Mode スクリプト', title: '3. Code Mode スクリプト実行' },
      park: { short: '4. 承認待機と休眠', title: '4. beforeTool 承認待機と休眠' },
      resume: { short: '5. リプレイ再開と確定', title: '5. 承認完了 → リプレイ再開' },
    },
    prevStep: '前の段階',
    nextStep: '次の段階',
    resetBtn: 'ライフサイクルをリセット',
    disableBashAria: 'ツール切替：bash (pi.tools.coding) を無効化',
    disableBashLabel: {
      prefix: 'ツール切替：',
      mid: ' (',
      suffix: ') を無効化',
    },
    approvalGateAria: 'beforeTool 手動承認ゲートを注入',
    approvalGateLabel: {
      prefix: '',
      suffix: ' 手動承認ゲートを注入',
    },
    workerCardHeading: 'SESSION WORKER USS メモリ予算',
    workerIdleChip: '休眠 / 未起動',
    workerRunningChip: '実行中 (WORKER_V8_FLAGS)',
    workerMeterLabel: 'Worker USS（55 MiB 予算比）',
    quickJsCardHeading: 'CODE MODE QUICKJS WASI ヒープ上限',
    quickJsIdleChip: 'worker_thread 未常駐',
    quickJsRunningChip: '遅延ロード実行中',
    quickJsMeterLabel: 'QuickJS WASI ヒープ（64 MiB 上限比）',
    desiredCardHeading: 'DESIRED 状態（SERVER 権威インテント）',
    observedCardHeading: 'OBSERVED 状態（WORKER · OWNAGENT）',
    shapingSectionAria: 'Acting と Shaping の分離および Code Mode リプレイ軌跡',
    shapingCardHeading: 'ACTING (THINGTOOLS) vs SHAPING (THINGHARNESS) リアルタイム投影',
    shapingChipDisabled: 'thingHarness 再計算済み：bash をプロンプトとバインディングから除外',
    shapingChipFull: '全コーディングツール利用可能（bash を含む）',
    actingColLabel: 'Acting · thingTools 登録ツール',
    bashDisabledChip: 'bash (無効)',
    shapingColLabel: 'Shaping · thingHarness 注入 Code Mode バインディング',
    toolsBashPrunedChip: 'tools.bash (除外済み)',
    traceSectionLabel: 'Code Mode スクリプト呼び出しと Durable リプレイ軌跡',
    widgetCallTitle: '変更プレビュー',
    readCall: {
      badgeIdle: '未実行',
      badgeCodemode: '実行済み · 結果を Durable キャッシュに記録',
      badgeParkGated: '結果永続化済み（休眠中も保持）',
      badgeParkUngated: '実行・キャッシュ済み',
      badgeResumeGated: 'Durable キャッシュリプレイ · 重複 I/O 0 回',
      badgeResumeUngated: '完了',
      noteResumeGated:
        'スクリプト再実行時は Durable 履歴ログに直接ヒットし、ディスクを再読み込みしません。',
      noteDefault:
        '読み取り専用呼び出しは決定論的なレシートを生成し、Durable チェックポイントとともに永続化されます。',
    },
    writeCall: {
      badgeIdle: '未実行',
      badgeCodemodeGated: 'beforeTool 承認フックに到達',
      badgeCodemodeUngated: '書き込みを直接実行',
      badgeParkGated: 'RequestSettled 待機で休止中',
      badgeParkUngated: 'ゲートなし · 直接書き込み完了',
      badgeResume: '承認済み · 書き込み完了',
      noteGated:
        'beforeTool が手動 Request (notice: false) を発行してタスクを RequestSettled に退避させ、メモリ消費ゼロで人間の判断を待ちます。',
      noteDefault:
        '書き込みツールを実行し、結果エントリを永続セッションログへコミットします。',
    },
    widgetCall: {
      badgeResume: '実行済み · 不透明サンドボックス Widget を描画',
      badgeParkUngated: 'ゲートなし · そのまま連続実行完了',
      badgeWaiting: 'write 完了後に続行予定',
      note: 'スクリプト再開後、同一 Code Mode タスク内で対話型 HTML Widget を生成し、OwnAgent(incarnation, seq) 経由で Observed 状態を報告します。',
    },
    invariants: {
      sidebar:
        'オンデマンド起動と Desired/Observed 分離：サイドバー閲覧中は Server が AgentKind の要約を直接返し、Session Worker を一切起動しません（Worker USS = 0 MiB）。これにより数百件の過去セッションをほぼゼロメモリで保持できます。',
      wake: 'LocalRunner はユーザーが実際に発言した時点で初めて WORKER_V8_FLAGS 付きで Worker を起動します（~38 MiB < 55 MiB 予算）。同時に Acting（thingTools のツール実行）と Shaping（thingHarness のプロンプト・バインディング制御）を厳格に分離します。',
      codemode:
        'Code Mode は 64 MiB ヒープ上限の QuickJS WASI worker_thread をスクリプト実行時のみ遅延起動します。各ツール呼び出しはホストの Durable 台帳に記録され、後の途中再開に備えたキャッシュ基盤になります。',
      parkGated:
        '承認待機時のメモリ消費ゼロ：beforeTool が手動 Request（notice: false）を発行して Durable タスクを RequestSettled で待機させると、QuickJS スレッドは即座に終了し、アイドル状態の Worker もプロセスごと休眠（0 MiB）できます。数時間後に承認されれば正確に再開します。',
      parkUngated:
        'beforeTool 手動承認ゲートを無効化した場合：スクリプトは RequestSettled で休止せず、QuickJS スレッド（22 MiB）と Worker（42 MiB）がメモリに常駐したまま write と widget__make を続けて実行完了します。',
      resumeGated:
        'Durable リプレイ再開の不変条件：承認完了で新世代 Worker（incarnation: 2）が起動し、QuickJS はスクリプトを再実行しながらキャッシュ済みの tools.read 結果を副作用なしでリプレイした後、承認済みの tools.write と widget__make を実行し OwnAgent 経由で Observed 状態をコミットします。',
      resumeUngated:
        '完了時の不変条件：すべてのツール結果と Observed 状態は OwnAgent(incarnation, seq) 経由で Server へ原子的に報告されるため、サイドバーは Worker をポーリングせずに最終要約を表示できます。',
    },
    invariantLead: 'Worker と Code Mode の不変条件：',
  },
  ko: {
    stepperAria: 'Session Worker 및 Code Mode 5단계 수명 주기',
    stages: {
      sidebar: { short: '1. 사이드바 탐색', title: '1. 사이드바 탐색 (Server 읽기 전용)' },
      wake: { short: '2. Worker 깨우기', title: '2. 사용자 메시지 → Worker 기동' },
      codemode: { short: '3. Code Mode 스크립트', title: '3. Code Mode 스크립트 실행' },
      park: { short: '4. 승인 대기 및 휴면', title: '4. beforeTool 승인 대기 및 휴면' },
      resume: { short: '5. 리플레이 재개 커밋', title: '5. 승인 완료 → 리플레이 재개' },
    },
    prevStep: '이전 단계',
    nextStep: '다음 단계',
    resetBtn: '수명 주기 초기화',
    disableBashAria: '도구 토글: bash (pi.tools.coding) 비활성화',
    disableBashLabel: {
      prefix: '도구 토글: ',
      mid: ' (',
      suffix: ') 비활성화',
    },
    approvalGateAria: 'beforeTool 수동 승인 게이트 주입',
    approvalGateLabel: {
      prefix: '',
      suffix: ' 수동 승인 게이트 주입',
    },
    workerCardHeading: 'SESSION WORKER USS 메모리 예산',
    workerIdleChip: '휴면 / 미기동',
    workerRunningChip: '실행 중 (WORKER_V8_FLAGS)',
    workerMeterLabel: 'Worker USS (55 MiB 예산 대비)',
    quickJsCardHeading: 'CODE MODE QUICKJS WASI 힙 상한',
    quickJsIdleChip: 'worker_thread 미상주',
    quickJsRunningChip: '지연 로드 실행 중',
    quickJsMeterLabel: 'QuickJS WASI 힙 (64 MiB 상한 대비)',
    desiredCardHeading: 'DESIRED 상태 (SERVER 권한 의도)',
    observedCardHeading: 'OBSERVED 상태 (WORKER · OWNAGENT)',
    shapingSectionAria: 'Acting과 Shaping 계층 분리 및 Code Mode 리플레이 추적',
    shapingCardHeading: 'ACTING (THINGTOOLS) vs SHAPING (THINGHARNESS) 실시간 투영',
    shapingChipDisabled: 'thingHarness 재계산 완료: 프롬프트 및 바인딩에서 bash 제거됨',
    shapingChipFull: '전체 코딩 도구 사용 가능 (bash 포함)',
    actingColLabel: 'Acting · thingTools 등록 도구',
    bashDisabledChip: 'bash (비활성화됨)',
    shapingColLabel: 'Shaping · thingHarness 주입 Code Mode 바인딩',
    toolsBashPrunedChip: 'tools.bash (제거됨)',
    traceSectionLabel: 'Code Mode 스크립트 호출 및 Durable 리플레이 추적',
    widgetCallTitle: '변경 미리보기',
    readCall: {
      badgeIdle: '아직 미실행',
      badgeCodemode: '실행됨 · 결과 Durable 캐시 기록',
      badgeParkGated: '결과 영구 저장됨 (휴면 중 유지)',
      badgeParkUngated: '실행 및 캐시 완료',
      badgeResumeGated: 'Durable 캐시 리플레이 · 중복 I/O 0회',
      badgeResumeUngated: '완료됨',
      noteResumeGated:
        '스크립트를 다시 실행할 때 Durable 이력 로그에서 즉시 적중하므로 디스크를 중복 읽기하지 않습니다.',
      noteDefault:
        '읽기 전용 호출은 결정론적 영수증을 생성하며 Durable 체크포인트와 함께 디스크에 기록됩니다.',
    },
    writeCall: {
      badgeIdle: '아직 미실행',
      badgeCodemodeGated: 'beforeTool 승인 훅 적중',
      badgeCodemodeUngated: '쓰기 직접 실행',
      badgeParkGated: 'RequestSettled 대기로 일시 중지됨',
      badgeParkUngated: '게이트 없음 · 직접 쓰기 완료',
      badgeResume: '승인 완료 · 쓰기 실행 완료',
      noteGated:
        'beforeTool이 수동 Request (notice: false)를 발행하고 태스크를 RequestSettled에 대기시켜 메모리 소비 0으로 사람의 결정을 기다립니다.',
      noteDefault:
        '쓰기 도구가 실행되고 결과 항목을 영구 세션 로그에 커밋합니다.',
    },
    widgetCall: {
      badgeResume: '실행됨 · 불투명 샌드박스 위젯 렌더링',
      badgeParkUngated: '게이트 없음 · 연속 실행 완료',
      badgeWaiting: 'write 완료 후 계속 진행 대기',
      note: '스크립트가 재개되면 같은 Code Mode 태스크 안에서 인터랙티브 HTML Widget을 생성하고 OwnAgent(incarnation, seq)로 Observed 상태를 보고합니다.',
    },
    invariants: {
      sidebar:
        '온디맨드 기동과 Desired/Observed 분리: 사이드바만 탐색할 때는 Server가 AgentKind 요약만 직접 반환하고 어떤 Session Worker도 기동하지 않아(Worker USS = 0 MiB), 수백 개의 이전 세션을 사실상 메모리 0으로 유지합니다.',
      wake: 'LocalRunner는 사용자가 실제로 메시지를 보낼 때만 WORKER_V8_FLAGS로 Worker를 기동합니다(~38 MiB < 55 MiB 예산). 동시에 Acting(thingTools 도구 실행)과 Shaping(thingHarness 프롬프트 및 바인딩 정리)을 엄격히 계층 분리합니다.',
      codemode:
        'Code Mode는 실제로 스크립트를 실행할 때만 64 MiB 힙 상한의 QuickJS WASI worker_thread를 지연 기동합니다. 모든 도구 호출은 호스트 Durable 원장에 기록되어 이후 중단 지점부터 재개할 캐시 기반이 됩니다.',
      parkGated:
        '승인 대기 시 제로 메모리 상주: beforeTool이 수동 Request(notice: false)를 발행해 Durable 태스크를 RequestSettled에 정박시키면 QuickJS 스레드는 즉시 종료되고 유휴 Worker도 프로세스 전체가 휴면(0 MiB)할 수 있으며, 몇 시간 뒤 승인이 떨어지면 정확히 복원됩니다.',
      parkUngated:
        'beforeTool 수동 승인 게이트가 꺼져 있으면 스크립트가 RequestSettled 대기에 들어가지 않고, QuickJS 스레드(22 MiB)와 Worker(42 MiB)가 메모리에 상주한 채 write와 widget__make를 끝까지 바로 실행합니다.',
      resumeGated:
        'Durable 리플레이 재개 불변식: 승인이 완료되면 새 세대 Worker(incarnation: 2)가 깨어나며, QuickJS가 스크립트를 다시 실행할 때 이미 캐시된 tools.read 결과를 부수효과 없이 리플레이한 뒤 승인된 tools.write와 widget__make를 실행하고 OwnAgent로 Observed 상태를 커밋합니다.',
      resumeUngated:
        '실행 마무리 불변식: 모든 도구 결과와 Observed 상태는 OwnAgent(incarnation, seq)를 통해 Server에 원자적으로 보고되므로, 사이드바는 Worker를 폴링하지 않고도 최종 요약을 확인할 수 있습니다.',
    },
    invariantLead: 'Worker 및 Code Mode 불변식: ',
  },
}
