import { defineAsyncComponent, type Component } from 'vue'
import type { SiteLocale } from '../lib/i18n'

export type LocalizedString = Record<SiteLocale, string>

export interface LabEntry {
  readonly figureId: string
  readonly book: 'Zero to Hero' | 'Pi Agent' | 'Pi Durable' | 'Pi Roam'
  readonly titles: LocalizedString
  readonly badge: string
  readonly routeZh: string
  readonly routeCanonical: string
  readonly source?: string
  readonly captions?: LocalizedString
  readonly keywords: readonly string[]
  readonly loader: () => Promise<{ default: Component }>
  readonly props?: Record<string, unknown>
}

export const LAB_ENTRIES: readonly LabEntry[] = [
  {
    figureId: 'Z.0',
    book: 'Zero to Hero',
    titles: {
      en: 'Zero to Hero: 6-Stage Evolution from 15-Line Stream to Pi Roam',
      'zh-CN': 'Zero to Hero：从 15 行流式调用到一人一台 Pi 六阶段演进台',
      ja: 'Zero to Hero：15 行ストリームから一人一台の Pi への 6 段階進化ラボ',
      ko: 'Zero to Hero: 15줄 스트림에서 1인 1 Pi까지의 6단계 진화 랩',
    },
    badge: 'Zero to Hero · Z.0',
    routeZh: '/',
    routeCanonical: '/',
    source: 'packages/ai · packages/agent · packages/durable · packages/env · apps/roam',
    captions: {
      en: 'Build-and-break progression across Pi Agent, Pi Durable, pi-env, and Pi Roam (v1.11.0).',
      'zh-CN': '贯穿 Pi Agent、Pi Durable、pi-env 与 Pi Roam（v1.11.0）的“手搓—崩坏—修复”演进路径。',
      ja: 'Pi Agent / Pi Durable / pi-env / Pi Roam (v1.11.0) を貫く構築・障害注入・修復の進化パス。',
      ko: 'Pi Agent, Pi Durable, pi-env, Pi Roam (v1.11.0)을 관통하는 구현·장애 주입·복구 진화 경로.',
    },
    keywords: ['zero to hero', 'evolution', 'mini-pi', 'SIGKILL', 'pi-env', 'Pi Roam', 'Z.0'],
    loader: () => import('./ZeroToHeroEvolutionLab.vue'),
  },

  {
    figureId: '3.1',
    book: 'Pi Agent',
    titles: {
      en: 'Nested runLoop & Steering / Follow-up Queue Simulator',
      'zh-CN': '嵌套 runLoop 与 Steering / Follow-up 队列模拟器',
      ja: 'ネスト runLoop と Steering / Follow-up キューシミュレータ',
      ko: '중첩 runLoop 및 Steering / Follow-up 큐 시뮬레이터',
    },
    badge: 'Interactive · P1',
    routeZh: '/pi-agent/ch03/agent-loop',
    routeCanonical: '/pi-agent/ch03/agent-loop',
    keywords: ['runLoop', 'steering', 'follow-up', 'queue', '循环', '3.1'],
    loader: () => import('./pi104/PiLoopSim.vue'),
  },
  {
    figureId: '3.8',
    book: 'Pi Agent',
    titles: {
      en: 'agent_end (willRetry) vs agent_settled Multi-Turn Trace',
      'zh-CN': 'agent_end (willRetry) vs agent_settled 多轮运行追踪',
      ja: 'agent_end (willRetry) と agent_settled のマルチターントレース',
      ko: 'agent_end (willRetry) vs agent_settled 멀티턴 추적',
    },
    badge: 'Multi-Track · P6',
    routeZh: '/pi-agent/ch03/prompt-lifecycle',
    routeCanonical: '/pi-agent/ch03/agent-loop',
    keywords: ['agent_end', 'agent_settled', 'willRetry', 'context_edit', '重试', '3.8'],
    loader: () => import('./pi104/PiAgentSettledLab.vue'),
  },
  {
    figureId: '2.5',
    book: 'Pi Agent',
    titles: {
      en: 'Two-Pass Cross-Provider transformMessages() Lab',
      'zh-CN': '跨提供商两阶段 transformMessages() 改写实验室',
      ja: 'プロバイダ横断 2 パス transformMessages() 変換ラボ',
      ko: '크로스 프로바이더 2패스 transformMessages() 변환 랩',
    },
    badge: 'Two-Pass · P5',
    routeZh: '/pi-agent/ch02/wire-apis',
    routeCanonical: '/pi-agent/ch02/streaming-and-wire-apis',
    keywords: ['transformMessages', 'thinking', 'orphan', 'provider', '2.5'],
    loader: () => import('./pi104/PiTransformMessagesLab.vue'),
  },
  {
    figureId: '3.2',
    book: 'Pi Agent',
    titles: {
      en: 'Parallel Tool Batch: Serial Preflight → Concurrent Run → Source-Order Reorder',
      'zh-CN': '并发工具批量：串行预检 → 并发执行 → 源码序重排',
      ja: '並列ツールバッチ：直列プリフライト → 並列実行 → ソース順再整列',
      ko: '병렬 도구 배치: 직렬 프리플라이트 → 동시 실행 → 소스 순서 재정렬',
    },
    badge: 'Waterfall · P6',
    routeZh: '/pi-agent/ch03/agent-loop',
    routeCanonical: '/pi-agent/ch03/agent-loop',
    keywords: ['parallel', 'sequential', 'toolResult', 'waterfall', '并发', '3.2'],
    loader: () => import('./pi104/PiParallelBatchLab.vue'),
  },
  {
    figureId: '2.3',
    book: 'Pi Agent',
    titles: {
      en: 'Streaming Event Grammar, Async Auth & Shared Partial Reference Lab',
      'zh-CN': '流式事件语法、异步鉴权与共享 partial 引用追踪',
      ja: 'ストリームイベント文法・非同期認証・共有 partial 参照ラボ',
      ko: '스트리밍 이벤트 문법, 비동기 인증 및 공유 partial 참조 랩',
    },
    badge: 'Protocol · P2',
    routeZh: '/pi-agent/ch02/streaming-events',
    routeCanonical: '/pi-agent/ch02/streaming-and-wire-apis',
    keywords: ['stream', 'partial', 'auth', 'SSE', 'event', '2.3', '2.4'],
    loader: () => import('./pi104/PiStreamingAuthLab.vue'),
  },
  {
    figureId: '5.6',
    book: 'Pi Agent',
    titles: {
      en: '6-Rung Project Trust Ladder & Untrusted Load Auditor',
      'zh-CN': '项目信任 6 阶梯与未信任实际加载审计器',
      ja: 'プロジェクト信頼 6 段階ラダーと非信頼ロード監査ラボ',
      ko: '프로젝트 신뢰 6단계 사다리 및 비신뢰 로드 감사기',
    },
    badge: 'Trust Boundary · P5',
    routeZh: '/pi-agent/ch05/resources',
    routeCanonical: '/pi-agent/ch05/config-trust-extensions',
    keywords: ['trust', 'AGENTS.md', 'sessionDir', 'security', '信任', '5.6', '7.5'],
    loader: () => import('./pi104/PiTrustLadderLab.vue'),
  },
  {
    figureId: '3.7',
    book: 'Pi Agent',
    titles: {
      en: 'prompt() 10-Gate Preflight & Dispatch Probe',
      'zh-CN': 'prompt() 10 闸门预检与调度结果探针',
      ja: 'prompt() 10 ゲート事前検証とディスパッチ探針',
      ko: 'prompt() 10-게이트 사전 검사 및 디스패치 프로브',
    },
    badge: 'Gate Probe · P5',
    routeZh: '/pi-agent/ch03/prompt-lifecycle',
    routeCanonical: '/pi-agent/ch03/agent-loop',
    keywords: ['prompt', 'preflight', 'streamingBehavior', 'gate', '3.7'],
    loader: () => import('./pi104/PiPromptGatesLab.vue'),
  },
  {
    figureId: '5.9',
    book: 'Pi Agent',
    titles: {
      en: 'Extension Fail-Closed Hook & Run-Mode UI Fallback Sandbox',
      'zh-CN': '扩展事件 Fail-Closed 与运行模式 UI 降级沙箱',
      ja: '拡張フック Fail-Closed と実行モード UI フォールバックサンドボックス',
      ko: '확장 훅 Fail-Closed 및 실행 모드 UI 폴백 샌드박스',
    },
    badge: 'Hook Guard · P5',
    routeZh: '/pi-agent/ch05/extension-events-contexts',
    routeCanonical: '/pi-agent/ch05/config-trust-extensions',
    keywords: ['extension', 'tool_call', 'fail-closed', 'confirm', 'print', '5.9'],
    loader: () => import('./pi104/PiExtensionFailClosedLab.vue'),
  },
  {
    figureId: '6.4',
    book: 'Pi Agent',
    titles: {
      en: 'Codemode Dual Boundary: Host Side Effects vs QuickJS Context',
      'zh-CN': 'Codemode 双边界：宿主机副作用 vs QuickJS 私有上下文',
      ja: 'Codemode 二重境界：ホスト副作用 vs QuickJS 分離コンテキスト',
      ko: 'Codemode 이중 경계: 호스트 부수효과 vs QuickJS 격리 컨텍스트',
    },
    badge: 'Dual Boundary · P7',
    routeZh: '/pi-agent/ch06/codemode',
    routeCanonical: '/pi-agent/ch06/mcp-codemode-tui',
    keywords: ['codemode', 'QuickJS', 'sandbox', 'nested', '6.4'],
    loader: () => import('./pi104/PiCodemodeBoundaryLab.vue'),
  },
  {
    figureId: '6.6',
    book: 'Pi Agent',
    titles: {
      en: 'TuiMainScreen vs TuiAltScreen Diff Renderer & Wide-Line Lab',
      'zh-CN': 'TuiMainScreen vs TuiAltScreen 差异渲染与宽行模拟',
      ja: 'TuiMainScreen vs TuiAltScreen 差分描画とワイド行ラボ',
      ko: 'TuiMainScreen vs TuiAltScreen 차분 렌더링 및 넓은 줄 랩',
    },
    badge: 'Terminal Diff · P1',
    routeZh: '/pi-agent/ch06/tui',
    routeCanonical: '/pi-agent/ch06/mcp-codemode-tui',
    keywords: ['TUI', 'TuiMainScreen', 'scrollback', 'ANSI', '6.6'],
    loader: () => import('./pi104/PiTuiDiffLab.vue'),
  },

  {
    figureId: 'D.1.4',
    book: 'Pi Durable',
    titles: {
      en: '17-Commit Single-Turn Scrubber & Arbitrary SIGKILL Preview',
      'zh-CN': '17-Commit 单轮全周期回溯与任意位点 SIGKILL 预览',
      ja: '17 コミット単一ターンスクラバー＆任意地点 SIGKILL プレビュー',
      ko: '17-커밋 단일 턴 스크러버 및 임의 지점 SIGKILL 미리보기',
    },
    badge: 'End-to-End · P7',
    routeZh: '/pi-durable/ch01/section-04',
    routeCanonical: '/pi-durable/ch01/atomic-commit-gate',
    keywords: ['17 commit', 'seq', 'SIGKILL', 'atomic', 'D.1.4', 'D.1.5'],
    loader: () => import('./durable/DurableTurnScrubberLab.vue'),
  },
  {
    figureId: 'D.5.3',
    book: 'Pi Durable',
    titles: {
      en: 'Side-Effect Sandwich & Indistinguishable Crash Window Lab',
      'zh-CN': '副作用三明治与磁盘不可区分崩溃窗口实验室',
      ja: '副作用サンドイッチとディスク上識別不能クラッシュ窓ラボ',
      ko: '부수효과 샌드위치 및 디스크 구분 불가 크래시 구간 랩',
    },
    badge: 'Crash Inject · P4',
    routeZh: '/pi-durable/ch05/section-03',
    routeCanonical: '/pi-durable/ch05/tasks-sleeping-signals',
    keywords: ['side-effect', 'SIGKILL', 'replay', 'idempotent', 'D.5.3'],
    loader: () => import('./durable/DurableCrashReplayLab.vue'),
    props: { mode: 'sandwich' },
  },
  {
    figureId: 'D.6.5',
    book: 'Pi Durable',
    titles: {
      en: 'pi.tool Dual replay: "safe" Crash-Recovery Verifier',
      'zh-CN': 'pi.tool 双重 replay: "safe" 崩溃恢复校验台',
      ja: 'pi.tool 二重 replay: "safe" クラッシュ復旧検証ラボ',
      ko: 'pi.tool 이중 replay: "safe" 크래시 복구 검증대',
    },
    badge: 'Replay Policy · P4',
    routeZh: '/pi-durable/ch06/section-04',
    routeCanonical: '/pi-durable/ch06/runs-replay-compaction',
    keywords: ['pi.tool', 'replay', 'safe', 'unsafe', 'interrupted', 'D.6.5'],
    loader: () => import('./durable/DurableCrashReplayLab.vue'),
    props: { mode: 'tool-replay' },
  },
  {
    figureId: 'D.2.4',
    book: 'Pi Durable',
    titles: {
      en: 'Mutation Queue: Safe Rollback (ID Holes) vs SessionFailed Injector',
      'zh-CN': '单一变更队列：安全回滚（ID 空洞）vs Session 故障注入器',
      ja: '単一変更キュー：安全ロールバック（ID 欠番）vs SessionFailed 注入器',
      ko: '단일 변경 큐: 안전 롤백(ID 공백) vs SessionFailed 주입기',
    },
    badge: 'Fault Inject · P4',
    routeZh: '/pi-durable/ch02/section-03',
    routeCanonical: '/pi-durable/ch02/mutation-queue-failures',
    keywords: ['mutation queue', 'SessionFailed', 'poisoned', 'mintId', 'D.2.3', 'D.2.4'],
    loader: () => import('./durable/DurableMutationQueueLab.vue'),
  },
  {
    figureId: 'D.3.2',
    book: 'Pi Durable',
    titles: {
      en: 'Transcript → Model Context Rule-by-Rule Derivation Workbench',
      'zh-CN': 'Transcript → Model Context 逐步派生工作台',
      ja: 'Transcript → モデルコンテキスト段階的導出ワークベンチ',
      ko: 'Transcript → 모델 컨텍스트 단계별 파생 워크벤치',
    },
    badge: 'Rule Stepper · P5',
    routeZh: '/pi-durable/ch03/section-02',
    routeCanonical: '/pi-durable/ch03/conversations-context',
    keywords: ['context', 'entries', 'messages', 'hoist', 'missing_result', 'D.3.2'],
    loader: () => import('./durable/DurableContextRulesLab.vue'),
  },
  {
    figureId: 'D.5.7',
    book: 'Pi Durable',
    titles: {
      en: 'Structured Concurrency, completing & Two-Phase Abort Tree Simulator',
      'zh-CN': '结构化并发、completing 与两阶段取消树模拟器',
      ja: '構造化並行性・completing・2 段階キャンセルツリーシミュレータ',
      ko: '구조화 동시성, completing 및 2단계 취소 트리 시뮬레이터',
    },
    badge: 'Abort Tree · P3',
    routeZh: '/pi-durable/ch05/section-06',
    routeCanonical: '/pi-durable/ch05/tasks-sleeping-signals',
    keywords: ['failFast', 'allSettled', 'any', 'completing', 'abort', 'orphaned', 'D.5.5', 'D.5.7'],
    loader: () => import('./durable/DurableConcurrencyAbortLab.vue'),
  },
  {
    figureId: 'D.4.5',
    book: 'Pi Durable',
    titles: {
      en: 'Document Semantics Matrix, Base+Delta Pruning & Fork Time-Traveler',
      'zh-CN': '文档语义矩阵、Base+Delta 裁剪与分叉时间旅行器',
      ja: 'ドキュメント意味行列・Base+Delta 刈り込み＆分岐タイムトラベル',
      ko: '문서 의미 행렬, Base+Delta 정리 및 분기 타임트래블러',
    },
    badge: 'Time Travel · P3',
    routeZh: '/pi-durable/ch04/section-03',
    routeCanonical: '/pi-durable/ch04/documents-revisions',
    keywords: ['document_revisions', 'checkpointWhen', 'rewindable', 'asOf', 'fork', 'D.4.1', 'D.4.5'],
    loader: () => import('./durable/DurableDocHistoryLab.vue'),
  },
  {
    figureId: 'D.6.2',
    book: 'Pi Durable',
    titles: {
      en: 'Inbox Drain Boundaries (postTools vs final), pi.live & Stranded Inputs',
      'zh-CN': 'Inbox 排空边界（postTools vs final）、pi.live 锁与滞留演示',
      ja: 'Inbox 排出境界（postTools vs final）・pi.live ロックと滞留デモ',
      ko: 'Inbox 드레인 경계(postTools vs final), pi.live 잠금 및 잔류 입력 데모',
    },
    badge: 'Boundary Sim · P1',
    routeZh: '/pi-durable/ch06/section-01',
    routeCanonical: '/pi-durable/ch06/runs-replay-compaction',
    keywords: ['pi.inbox', 'pi.live', 'postTools', 'final', 'stranded', 'D.6.2', 'D.6.3'],
    loader: () => import('./durable/DurableInboxLiveLab.vue'),
  },
  {
    figureId: 'D.9.5',
    book: 'Pi Durable',
    titles: {
      en: 'JSONL Sidecar + Commit Marker, fsync & Crash Truncation Simulator',
      'zh-CN': 'JSONL 边车 + Commit 标记、fsync 与崩溃截断恢复模拟器',
      ja: 'JSONL サイドカー＋Commit マーカー・fsync・クラッシュ切り詰め復旧シミュレータ',
      ko: 'JSONL 사이드카 + Commit 마커, fsync 및 크래시 잘림 복구 시뮬레이터',
    },
    badge: 'Storage Crash · P4',
    routeZh: '/pi-durable/ch09/section-03',
    routeCanonical: '/pi-durable/ch09/storage-backends',
    keywords: ['JSONL', 'sidecar', 'fsync', 'flushDir', 'JsonlCorruptionError', 'D.9.4', 'D.9.5'],
    loader: () => import('./durable/DurableJsonlCrashLab.vue'),
  },
  {
    figureId: 'D.6.6',
    book: 'Pi Durable',
    titles: {
      en: 'Compaction Dual-Threshold Budget & Concurrent Stale Race Lab',
      'zh-CN': 'Compaction 双阈值预算与并发压缩 stale 竞态演示',
      ja: 'Compaction 二重閾値予算と並行圧縮 stale 競合デモ',
      ko: 'Compaction 이중 임계 예산 및 동시 압축 stale 경합 랩',
    },
    badge: 'Threshold Race · P3',
    routeZh: '/pi-durable/ch06/section-05',
    routeCanonical: '/pi-durable/ch06/runs-replay-compaction',
    keywords: ['compaction', 'reserveTokens', 'backgroundTokens', 'stale', 'D.6.6', 'D.6.7'],
    loader: () => import('./durable/DurableCompactionRaceLab.vue'),
  },
  {
    figureId: 'D.5.2',
    book: 'Pi Durable',
    titles: {
      en: 'Task State Machine & 6-Rule Step-Check Priority Debugger',
      'zh-CN': '任务状态机与 6 规则步检优先级排错器',
      ja: 'タスク状態機械と 6 ルールステップ検証優先順位デバッガ',
      ko: '태스크 상태 머신 및 6규칙 스텝 검사 우선순위 디버거',
    },
    badge: 'Step Debugger · P5',
    routeZh: '/pi-durable/ch05/section-02',
    routeCanonical: '/pi-durable/ch05/tasks-sleeping-signals',
    keywords: ['task', 'sleeping', 'step check', 'faulted', 'checkpoint', 'D.5.1', 'D.5.2'],
    loader: () => import('./durable/DurableTaskStepCheckLab.vue'),
  },
  {
    figureId: 'D.7.3',
    book: 'Pi Durable',
    titles: {
      en: '4-Step Agent Resolution, pi.system Diff & Hot-Reload Lab',
      'zh-CN': 'Agent 4 步解析、pi.system 位置 diff 与热重载实验室',
      ja: 'Agent 4 段階解決・pi.system 位置差分・ホットリロードラボ',
      ko: 'Agent 4단계 해석, pi.system 위치 diff 및 핫 리로드 랩',
    },
    badge: 'Resolution · P5',
    routeZh: '/pi-durable/ch07/section-02',
    routeCanonical: '/pi-durable/ch07/extensions-agents-subagents',
    keywords: ['pi.agent', 'pi.system', 'hot-reload', 'cache', 'D.7.3', 'D.7.7'],
    loader: () => import('./durable/DurableAgentResolutionLab.vue'),
  },
  {
    figureId: 'D.8.4',
    book: 'Pi Durable',
    titles: {
      en: 'Observer Pipeline & Slow-Consumer (10,000-Op) Coalescing Lab',
      'zh-CN': '观察器管线与慢消费者（10,000 op）折叠模拟',
      ja: 'オブザーバパイプラインと低速コンシューマ（10,000 op）畳み込みラボ',
      ko: '옵저버 파이프라인 및 느린 소비자(10,000 op) 병합 랩',
    },
    badge: 'Coalescing · P1',
    routeZh: '/pi-durable/ch08/section-02',
    routeCanonical: '/pi-durable/ch08/observation-transcript',
    keywords: ['watch', 'Chord', 'coalescing', '10000', 'PendingOps', 'D.8.3', 'D.8.4'],
    loader: () => import('./durable/DurableObserverCoalesceLab.vue'),
  },

  {
    figureId: 'R.1',
    book: 'Pi Roam',
    titles: {
      en: 'Chord 4-Phase Hot Reload, Closure Rollback & Old-Work Drain Lab',
      'zh-CN': 'Chord 四阶段热重载、闭包回退与旧工作排干模拟器',
      ja: 'Chord 4 段階ホットリロード・閉包ロールバック・旧処理排出ラボ',
      ko: 'Chord 4단계 핫 리로드, 클로저 롤백 및 기존 작업 드레인 랩',
    },
    badge: 'Hot Reload · P3',
    routeZh: '/pi-roam/ch01/chord-wire-reload',
    routeCanonical: '/pi-roam/ch01/chord-runtime',
    source: 'packages/chord/src/host/reload-cycle.ts · staging.ts · apps/roam/src/base-code.ts',
    captions: {
      en: 'Step through all 4 Chord reload phases and inject staging throws, slow calls (>5s), or base src/ edits to verify closure rollback and old: true draining.',
      'zh-CN': '逐步演练 Chord 四阶段热重载，注入 Staging 异常、慢调用（>5s）或底座 src/ 修改，验证闭包回退与 old: true 排干语义。',
      ja: 'Chord 4 段階ホットリロードをステップ実行し、Staging 例外・遅延呼び出し（>5s）・基盤 src/ 編集を注入して閉包ロールバックと old: true 排出を検証します。',
      ko: 'Chord 4단계 핫 리로드를 단계별로 진행하고 Staging 예외, 지연 호출(>5s), 베이스 src/ 수정을 주입해 클로저 롤백과 old: true 드레인을 검증합니다.',
    },
    keywords: ['Chord', 'reload', 'staging', 'closure', 'old work', 'restartNeeded', 'R.1'],
    loader: () => import('./roam/RoamChordReloadLab.vue'),
  },
  {
    figureId: 'R.2',
    book: 'Pi Roam',
    titles: {
      en: 'World Inheritance, Rule (c) Cap & here: true Tick Explorer',
      'zh-CN': 'World 继承覆盖、Rule (c) 封顶与 here Tick 权限探索器',
      ja: 'World 継承上書き・Rule (c) 上限・here: true Tick 権限エクスプローラ',
      ko: 'World 상속 덮어쓰기, Rule (c) 상한 및 here: true Tick 권한 탐색기',
    },
    badge: 'Access Engine · P5',
    routeZh: '/pi-roam/ch03/roles-world-engine',
    routeCanonical: '/pi-roam/ch03/things-and-world',
    source: 'apps/roam/src/things/rules.ts · world.ts · elevations.ts',
    captions: {
      en: 'Explore Global → Project → Session inheritance, Private fences, Quiet Places, Device Policy locks, and Rule (c) vs here: true ticks with zero existence oracle.',
      'zh-CN': '探索 Global → Project → Session 继承、Private 围栏、Quiet Places、Device Policy 锁与 Rule (c) / here: true 能力评估，零存在性泄漏。',
      ja: 'Global → Project → Session 継承、Private 境界、Quiet Places、Device Policy ロック、Rule (c) と here: true の権限評価を存在リークなしで探索します。',
      ko: 'Global → Project → Session 상속, Private 울타리, Quiet Places, Device Policy 잠금, Rule (c) 대 here: true 권한 평가를 존재 유출 없이 탐색합니다.',
    },
    keywords: ['Things', 'World', 'Rule (c)', 'here', 'override', 'Private', 'Elevation', 'R.2'],
    loader: () => import('./roam/RoamWorldAccessLab.vue'),
  },
  {
    figureId: 'R.3',
    book: 'Pi Roam',
    titles: {
      en: 'Multi-Process Boundaries: Wire v5 K=2 Bypass, Opaque Widget & Kept PTY Lab',
      'zh-CN': '多进程边界、Wire v5 K=2 穿窗与不透明 Widget / PTY 隔离台',
      ja: 'マルチプロセス境界：Wire v5 K=2 バイパス・不透明 Widget・永続 PTY ラボ',
      ko: '다중 프로세스 경계: Wire v5 K=2 우회, 불투명 위젯 및 영구 PTY 랩',
    },
    badge: '3 Boundaries · P7',
    routeZh: '/pi-roam/ch06/widgets-terminals',
    routeCanonical: '/pi-roam/ch06/apps-widgets-terminals',
    source: 'packages/chord/src/remote/provider.ts · apps/roam/plugins/html-widgets/ · plugins/terminals/',
    captions: {
      en: 'Manipulate Wire v5 K=2 flow control & state-before-result bypass, opaque-origin HTML Widget postMessage flights, and pi-env PTY crash survival in one browser tab.',
      'zh-CN': '在同一实验台操控 Wire v5 K=2 流控与先刷 state 再穿窗、不透明源 HTML Widget postMessage 通道，以及 pi-env PTY 崩溃存活。',
      ja: 'Wire v5 K=2 フロー制御と state 先行バイパス、不透明オリジン HTML ウィジェットの postMessage、pi-env 永続 PTY の耐障害性を 1 画面で検証します。',
      ko: 'Wire v5 K=2 흐름 제어와 state 선행 우회, 불투명 오리진 HTML 위젯 postMessage 통신, pi-env PTY 크래시 생존을 한 화면에서 검증합니다.',
    },
    keywords: ['K=2', 'PendingOps', 'HTML Widget', 'opaque origin', 'pi-env', 'PTY', 'CLOSE_ACCESS', 'R.3'],
    loader: () => import('./roam/RoamMultiProcessLab.vue'),
  },
  {
    figureId: 'R.4',
    book: 'Pi Roam',
    titles: {
      en: '55 MiB Worker, Acting/Shaping Harness & Code Mode Approval-Parking Lab',
      'zh-CN': '55 MiB 会话 Worker、Acting/Shaping 与 Code Mode 审批休眠重放台',
      ja: '55 MiB Worker・Acting/Shaping Harness・Code Mode 承認スリープ再実行ラボ',
      ko: '55 MiB Worker, Acting/Shaping 하네스 및 Code Mode 승인 휴면 재생 랩',
    },
    badge: 'Memory & Replay · P4',
    routeZh: '/pi-roam/ch04/harness-codemode',
    routeCanonical: '/pi-roam/ch04/sessions-harness-codemode',
    source: 'apps/roam/src/worker.ts · plugins/harness/codemode.ts · plugins/sessions/',
    captions: {
      en: 'Trace zero-wake sidebar reads, 55 MiB USS worker budgets, 64 MiB QuickJS thread exit during approval sleep, and deterministic journal replay on wake.',
      'zh-CN': '追踪零唤醒侧栏读取、55 MiB USS Worker 内存预算、审批休眠时 64 MiB QuickJS 线程退出，以及唤醒后的确定性日志重放。',
      ja: 'ゼロ起床サイドバー読み取り、55 MiB USS Worker 予算、承認スリープ中の 64 MiB QuickJS スレッド解放、起床時の決定論的ジャーナル再実行を追跡します。',
      ko: '무기상 사이드바 읽기, 55 MiB USS 워커 메모리 예산, 승인 휴면 중 64 MiB QuickJS 스레드 해제, 기상 시 결정론적 저널 재생을 추적합니다.',
    },
    keywords: ['55 MiB', 'QuickJS', 'codemode', 'thingTools', 'thingHarness', 'RequestSettled', 'R.4'],
    loader: () => import('./roam/RoamHarnessCodemodeLab.vue'),
  },
]

const labMap = new Map<string, LabEntry>(LAB_ENTRIES.map((entry) => [entry.figureId, entry]))
const asyncCache = new Map<string, Component>()

export function getLabEntry(figureId: string): LabEntry | undefined {
  return labMap.get(figureId)
}

export function getLabComponent(figureId: string): Component | null {
  const entry = labMap.get(figureId)
  if (!entry) return null
  const cached = asyncCache.get(figureId)
  if (cached) return cached
  const comp = defineAsyncComponent(entry.loader)
  asyncCache.set(figureId, comp)
  return comp
}

export const PiOverflowCostLabAsync = defineAsyncComponent(
  () => import('./pi104/PiOverflowCostLab.vue'),
)
