import type { SiteLocale } from './i18n'

export interface GlossaryEntry {
  readonly id: string
  readonly book: 'Pi Agent' | 'Pi Durable' | 'Pi Roam' | 'Core'
  readonly link: string
  readonly linkEn?: string
  readonly source?: string
  readonly term: Record<SiteLocale, string>
  readonly summary: Record<SiteLocale, string>
  readonly detail: Record<SiteLocale, string>
}

export const GLOSSARY_ENTRIES: readonly GlossaryEntry[] = [
  {
    id: 'steering',
    book: 'Pi Agent',
    link: '/pi-agent/ch03/agent-loop',
    source: 'packages/agent/src/agent-loop.ts',
    term: {
      en: 'Steering Queue',
      'zh-CN': 'Steering 队列',
      ja: 'Steering キュー',
      ko: 'Steering 큐',
    },
    summary: {
      en: 'Inner-loop interruption queue: never aborts a running tool, but skips remaining queued tools or steers the next turn.',
      'zh-CN': '内循环插队消息，不会中止正在执行的工具，但会跳过剩余工具或驱动下一轮。',
      ja: '内側ループの割り込みキュー。実行中ツールは中断せず、残りのツールをスキップして次ターンを軌道修正します。',
      ko: '내부 루프 인터럽트 큐: 실행 중인 도구는 중단하지 않고 남은 도구를 건너뛰거나 다음 턴을 유도합니다.',
    },
    detail: {
      en: 'Polled via getSteeringMessages() at loop entry, after turns, and after prepareNextTurn (default one-at-a-time).',
      'zh-CN': '由 getSteeringMessages() 在循环开始、每轮结束后及 prepareNextTurn 后取出。默认 one-at-a-time，可切为 all。',
      ja: 'getSteeringMessages() がループ開始時・ターン終了時・prepareNextTurn 後に取得します（既定は one-at-a-time）。',
      ko: 'getSteeringMessages()가 루프 시작·턴 종료·prepareNextTurn 후 가져옵니다 (기본 one-at-a-time).',
    },
  },
  {
    id: 'follow-up',
    book: 'Pi Agent',
    link: '/pi-agent/ch03/agent-loop',
    source: 'packages/agent/src/agent-loop.ts',
    term: {
      en: 'Follow-up Queue',
      'zh-CN': 'Follow-up 队列',
      ja: 'Follow-up キュー',
      ko: 'Follow-up 큐',
    },
    summary: {
      en: 'Outer-loop queue drained only after inner-loop tools and steering messages are completely exhausted.',
      'zh-CN': '外循环排队消息，必须等内循环工具与 Steering 全部排空后才会取出。',
      ja: '内側ループのツールと Steering がすべて空になった後にのみ取り出される外側キューです。',
      ko: '내부 루프의 도구와 Steering이 모두 소진된 뒤에만 꺼내는 외부 큐입니다.',
    },
    detail: {
      en: 'In Pi Durable, failed or aborted runs leave follow-ups in pi.inbox until the next clean boundary or explicit handling.',
      'zh-CN': '在 Pi Durable 中，若当前运行失败或中止，follow-up 会滞留在 pi.inbox 直到下一次成功边界或显式处理。',
      ja: 'Pi Durable では実行失敗・中断時に follow-up が pi.inbox に残り、次の正常境界まで保持されます。',
      ko: 'Pi Durable에서는 실행 실패·중단 시 follow-up이 pi.inbox에 남아 다음 정상 경계까지 유지됩니다.',
    },
  },
  {
    id: 'agent-settled',
    book: 'Pi Agent',
    link: '/pi-agent/ch03/prompt-lifecycle',
    linkEn: '/pi-agent/ch03/agent-loop',
    source: 'packages/coding-agent/src/core/agent-session.ts',
    term: {
      en: 'agent_settled vs agent_end',
      'zh-CN': 'agent_settled vs agent_end',
      ja: 'agent_settled vs agent_end',
      ko: 'agent_settled vs agent_end',
    },
    summary: {
      en: 'A single prompt() can emit multiple agent_end events (auto-retry, overflow compaction), but emits agent_settled exactly once when truly idle.',
      'zh-CN': '一次 prompt() 可能触发多次 agent_end（自动重试、溢出压缩），但只在彻底空闲时发出一次 agent_settled。',
      ja: '1 回の prompt() で agent_end は複数回発火し得ますが、完全アイドル時に 1 度だけ発火するのが agent_settled です。',
      ko: '한 번의 prompt()에서 agent_end는 여러 번 발생할 수 있지만 완전히 유휴 상태가 될 때 단 한 번 agent_settled가 발생합니다.',
    },
    detail: {
      en: 'Clients and extensions must await agent_settled (which also carries aborted in v1.1.0+) rather than agent_end.',
      'zh-CN': '客户端和扩展必须以 agent_settled（v1.1+ 新增 aborted 字段）判断整轮结束，而不能把 agent_end 当成最终完成信号。',
      ja: 'クライアントや拡張は agent_end ではなく agent_settled（v1.1+ では aborted 付き）で完了判定する必要があります。',
      ko: '클라이언트와 확장은 agent_end가 아니라 agent_settled(v1.1+에서는 aborted 포함)로 완료를 판단해야 합니다.',
    },
  },
  {
    id: 'transform-messages',
    book: 'Pi Agent',
    link: '/pi-agent/ch02/wire-apis',
    linkEn: '/pi-agent/ch02/streaming-and-wire-apis',
    source: 'packages/ai/src/api/transform-messages.ts',
    term: {
      en: 'transformMessages() (v1.11)',
      'zh-CN': 'transformMessages()（v1.11）',
      ja: 'transformMessages() (v1.11)',
      ko: 'transformMessages() (v1.11)',
    },
    summary: {
      en: 'Two-pass request-time history adapter: Pass 1 drops thinking blocks from different models (v1.3+) and normalizes tool IDs; Pass 2 strips error turns and synthesizes orphan tool results.',
      'zh-CN': '按目标模型执行的两阶段改写：Pass 1 丢弃跨模型思考块（v1.3+）并规整工具 ID，Pass 2 清洗错误轮次并补齐孤儿工具结果。',
      ja: '送信直前の 2 パス変換：Pass 1 で別モデルの thinking を破棄（v1.3+）し ID を正規化、Pass 2 でエラー除去と孤児 toolResult 補完を行います。',
      ko: '요청 직전 2패스 변환: Pass 1에서 타 모델 thinking 블록을 폐기(v1.3+)하고 ID를 정규화하며, Pass 2에서 오류 턴 제거 및 고아 toolResult를 보완합니다.',
    },
    detail: {
      en: 'Always runs in-memory before requests; the on-disk JSONL transcript is never rewritten.',
      'zh-CN': '改写仅在发请求前于内存中执行，磁盘上的 JSONL 对话树保持不可变。',
      ja: '変換はリクエスト前のメモリ内のみで行われ、ディスク上の JSONL は書き換えられません。',
      ko: '변환은 요청 전 메모리에서만 수행되며 디스크의 JSONL 기록은 변경되지 않습니다.',
    },
  },
  {
    id: 'pi-schema',
    book: 'Pi Agent',
    link: '/pi-agent/ch08/pi-schema',
    linkEn: '/pi-agent/ch08/v111-pi-schema-gondolin',
    source: 'packages/schema/src/compiler.ts',
    term: {
      en: 'pi-schema (Eval-Free Compiler)',
      'zh-CN': 'pi-schema 无 eval 编译器',
      ja: 'pi-schema（eval レスコンパイラ）',
      ko: 'pi-schema (무 eval 컴파일러)',
    },
    summary: {
      en: 'Zero-dependency 8.5 KB gzip JSON Schema Draft 2020-12 & 7 compiler replacing TypeBox across core packages since v1.5.0.',
      'zh-CN': 'v1.5.0 起替代 TypeBox 的零依赖无 eval 编译器（8.5 KB gzip），兼容严格 CSP 与 Cloudflare Workers。',
      ja: 'v1.5.0 で TypeBox を置換した依存ゼロ・8.5 KB gzip の JSON Schema コンパイラ。厳格な CSP や Workers でも動作します。',
      ko: 'v1.5.0부터 TypeBox를 대체한 무의존 8.5 KB gzip JSON Schema 컴파일러로 엄격한 CSP와 Workers에서 동작합니다.',
    },
    detail: {
      en: 'Compiles schemas once into plain closures with 3-pass coerce/parse and unresolvedRefs: "reject" for noisy MCP servers.',
      'zh-CN': '一次性编译为纯 JS 闭包，支持三阶段 coerce/parse 与 unresolvedRefs: "reject" 兜底不规范 MCP 工具。',
      ja: 'クロージャへ 1 回コンパイルし、3 段階 coerce/parse と unresolvedRefs: "reject" を提供します。',
      ko: '순수 클로저로 1회 컴파일하며 3단계 coerce/parse 및 MCP 보호용 unresolvedRefs: "reject"를 지원합니다.',
    },
  },
  {
    id: 'compaction-cut',
    book: 'Core',
    link: '/pi-agent/compaction',
    linkEn: '/pi-agent/ch04/coding-agent-core',
    source: 'packages/coding-agent/src/core/compaction/compaction.ts',
    term: {
      en: 'Compaction Cut Point',
      'zh-CN': 'Compaction 切点',
      ja: 'Compaction カットポイント',
      ko: 'Compaction 분할 지점',
    },
    summary: {
      en: 'Never lands on a toolResult (avoiding orphaned tool outputs); mid-turn cuts summarize turnPrefixMessages separately.',
      'zh-CN': '压缩边界永远不能落在 toolResult 上，以避免孤立工具结果；若切在回合中间会单独总结 turnPrefixMessages。',
      ja: 'toolResult 上には絶対に切断せず、ターン途中での分割時は turnPrefixMessages を別途要約します。',
      ko: 'toolResult 위에는 절대 분할하지 않으며, 턴 중간 분할 시 turnPrefixMessages를 별도로 요약합니다.',
    },
    detail: {
      en: 'Pi Durable adds blocking and background token thresholds resolved via monotonic head advances.',
      'zh-CN': 'Pi Durable 还引入阻塞阈值与后台阈值，并发压缩竞态由单调前进的 head 解决。',
      ja: 'Pi Durable ではブロック/バックグラウンドの二重閾値と単調前進 head で競合を解決します。',
      ko: 'Pi Durable은 차단/백그라운드 이중 임계값과 단조 증가 head로 동시 압축 경합을 해결합니다.',
    },
  },
  {
    id: 'commit-gate',
    book: 'Pi Durable',
    link: '/pi-durable/ch01/section-01',
    linkEn: '/pi-durable/ch01/atomic-commit-gate',
    source: 'packages/durable/src/session.ts',
    term: {
      en: 'Atomic Commit Gate & Deferred Progress',
      'zh-CN': '原子提交闸门与延迟进度刷盘',
      ja: '原子コミットと遅延進捗フラッシュ',
      ko: '원자 커밋 게이트와 지연 진행 플러시',
    },
    summary: {
      en: 'All durable state (entries, checkpoints, documents) commits atomically; v1.5+ deferred progress batches streaming deltas up to 1 s for 5.7×–27× fewer SQLite transactions.',
      'zh-CN': '核心状态全部经单一原子提交落盘；v1.5+ 的延迟提交将流式进度按 1s 批刷盘，减少 5.7×–27× 事务开销。',
      ja: '中核状態はすべて原子コミットされ、v1.5+ の遅延コミットがストリーム進捗を最大 1 秒単位でバッチ化します。',
      ko: '핵심 상태는 모두 원자 커밋되며, v1.5+ 지연 커밋이 스트리밍 진행률을 최대 1초 단위로 배치 처리합니다.',
    },
    detail: {
      en: 'Group commit raises 128-conversation throughput at 4 ms RTT from ~5 to ~440 runs/s.',
      'zh-CN': '配合组提交（Group Commit），4 ms 延迟下 128 并发会话吞吐从 ~5 跃升至 ~440 runs/s。',
      ja: 'グループコミットと併用し、4 ms RTT 下の 128 並行スループットを ~5 から ~440 runs/s へ引き上げます。',
      ko: '그룹 커밋과 결합해 4 ms RTT 환경 128 동시 세션 처리량을 ~5에서 ~440 runs/s로 높입니다.',
    },
  },
  {
    id: 'replay-safe',
    book: 'Pi Durable',
    link: '/pi-durable/ch06/section-04',
    linkEn: '/pi-durable/ch06/runs-replay-compaction',
    source: 'packages/durable/src/harness/tool.ts',
    term: {
      en: 'Dual replay: "safe" & sleeping Tasks',
      'zh-CN': '双重 replay: "safe" 与 sleeping 第六态',
      ja: '二重 replay: "safe" と sleeping 状態',
      ko: '이중 replay: "safe"와 sleeping 6번째 상태',
    },
    summary: {
      en: 'After a crash, a tool reruns only if both its persisted intent checkpoint AND current code declare replay: "safe". v1.6+ tools can also park via sleeping + defineSignal.',
      'zh-CN': '崩溃后仅当检查点记录与当前注册代码均为 safe 时重跑；v1.6+ 工具与审批钩子可经 sleeping + 信号持久化休眠。',
      ja: 'クラッシュ後は記録と現行コード双方が safe の場合のみ再実行。v1.6+ では sleeping + シグナルで永続待機できます。',
      ko: '크래시 후 체크포인트와 현재 코드 모두 safe일 때만 재실행하며, v1.6+에서는 sleeping과 시그널로 영구 대기할 수 있습니다.',
    },
    detail: {
      en: 'Unsafe tools synthesize an interrupted toolResult preserving committed progress instead of risking duplicate side effects.',
      'zh-CN': '非安全工具直接合成 interrupted 结果并保留崩溃前已提交输出，杜绝重复副作用。',
      ja: 'unsafe ツールは二重副作用を避けるため、確定済み出力を保持した interrupted 結果を返します。',
      ko: 'unsafe 도구는 중복 부수효과를 막기 위해 커밋된 출력을 보존한 interrupted 결과를 반환합니다.',
    },
  },
  {
    id: 'pi-env-daemon',
    book: 'Pi Durable',
    link: '/pi-durable/ch11/section-03',
    linkEn: '/pi-durable/ch11/chord-and-pi-env',
    source: 'packages/env/daemon/src/',
    term: {
      en: 'pi-env Rust Daemon & Kept PTYs',
      'zh-CN': 'pi-env 远程守护进程与持久 PTY',
      ja: 'pi-env Rust デーモン & 永続 PTY',
      ko: 'pi-env Rust 데몬 및 영구 PTY',
    },
    summary: {
      en: '18.5K-line Rust daemon over a 13-byte binary protocol providing remote FS/search, Windows Job Objects, pi-env hold 4 MiB PTYs, and X25519MLKEM768 Radius relays.',
      'zh-CN': '18.5K 行 Rust 守护进程，经 13 字节二进制帧协议提供远端文件/模糊搜索、Job Objects、4 MiB 持久 PTY 与后量子中继。',
      ja: '13 バイト二進フレームで遠隔 FS/検索・Windows Job Object・4 MiB 永続 PTY・耐量子 Radius 中継を提供します。',
      ko: '13바이트 바이너리 프로토콜로 원격 파일/검색, Windows Job Object, 4 MiB 영구 PTY, 양자내성 중계를 제공합니다.',
    },
    detail: {
      en: 'Terminals outlive browser closes, plugin hot reloads, worker crashes, and server restarts.',
      'zh-CN': '交互式终端活在 pi-env hold 进程中，不随 Worker 崩溃或 Server 重启而中断。',
      ja: '対話端末は pi-env hold 内で生き続け、Worker 障害や Server 再起動でも切断されません。',
      ko: '대화형 터미널은 pi-env hold에 살아 있어 Worker 장애나 Server 재시작에도 끊기지 않습니다.',
    },
  },
  {
    id: 'chord-hot-reload',
    book: 'Pi Roam',
    link: '/pi-roam/ch01/chord-wire-reload',
    linkEn: '/pi-roam/ch01/chord-runtime',
    source: 'packages/chord/src/host/reload-cycle.ts',
    term: {
      en: 'Chord 4-Phase Hot Reload',
      'zh-CN': 'Chord 四阶段热重载',
      ja: 'Chord 4 段階ホットリロード',
      ko: 'Chord 4단계 핫 리로드',
    },
    summary: {
      en: 'Load → synchronous Staging (closure rollback) → atomic Commit → old: true call drain (5 s timeout) rolled out Server → Workers → Browser.',
      'zh-CN': 'Load → 同步 Staging（闭包回退）→ 原子 Commit → 旧工作排干（5s 上限）并按 Server → Worker → Browser 滚动生效。',
      ja: 'Load → 同期 Staging（閉包ロールバック）→ 原子 Commit → 旧呼び出し排出（上限 5 秒）を順に展開します。',
      ko: 'Load → 동기 Staging(클로저 롤백) → 원자 Commit → 기존 호출 드레인(5초 제한)을 순차 적용합니다.',
    },
    detail: {
      en: 'Only edits to apps/roam/src/ base files or chord.external native packages require a full server restart.',
      'zh-CN': '仅改动底座 apps/roam/src/ 或 chord.external 原生模块才触发 restartNeeded。',
      ja: 'apps/roam/src/ 基盤または chord.external ネイティブ依存を変更した場合のみ再起動が必要です。',
      ko: 'apps/roam/src/ 베이스나 chord.external 네이티브 의존성을 변경할 때만 재시작이 필요합니다.',
    },
  },
  {
    id: 'world-rule-c',
    book: 'Pi Roam',
    link: '/pi-roam/ch03/roles-world-engine',
    linkEn: '/pi-roam/ch03/things-and-world',
    source: 'apps/roam/src/things/rules.ts',
    term: {
      en: 'Rule (c) Cap & here: true Ticks',
      'zh-CN': 'Rule (c) 封顶与 here Tick',
      ja: 'Rule (c) 上限と here: true Tick',
      ko: 'Rule (c) 상한과 here: true Tick',
    },
    summary: {
      en: 'Accessing an ancestor Thing from a descendant workspace caps effective role at Participant, except ticks marked here: true which evaluate uncapped at the requested workspace.',
      'zh-CN': '在后代工作区访问祖先 Thing 时有效角色自动封顶为 Participant，但标注 here: true 的能力按当前工作区未封顶角色求值。',
      ja: '子ワークスペースから祖先 Thing へアクセスする際は Participant が上限ですが、here: true の能力は現在地権限で評価されます。',
      ko: '하위 워크스페이스에서 상위 Thing 접근 시 권한이 Participant로 제한되지만 here: true 능력은 현재 위치 권한으로 평가됩니다.',
    },
    detail: {
      en: 'Session agents stay Editor in their own session, capped at Participant on inherited docs, yet can still Use global machines.',
      'zh-CN': '会话 Agent 在本会话是 Editor、对上层项目文档受限于 Participant，却能凭借 Machine 的 here: true Use tick 执行命令。',
      ja: 'セッション Agent は自セッションでは Editor、上位文書では Participant 上限としつつ Machine の Use を利用できます。',
      ko: '세션 Agent는 자기 세션에선 Editor, 상위 문서에선 Participant로 제한되면서도 Machine의 Use를 사용할 수 있습니다.',
    },
  },
  {
    id: 'wire-k2-bypass',
    book: 'Pi Roam',
    link: '/pi-roam/ch01/chord-wire-reload',
    linkEn: '/pi-roam/ch01/chord-runtime',
    source: 'packages/chord/src/remote/provider.ts',
    term: {
      en: 'Wire v5 K=2 Bypass Invariant',
      'zh-CN': 'Wire v5 K=2 穿窗不变量',
      ja: 'Wire v5 K=2 バイパス不変条件',
      ko: 'Wire v5 K=2 우회 불변식',
    },
    summary: {
      en: 'Ack-clocked K=2 state window per (link, origin) folds stale deltas in PendingOps, while call results flush pending state first before bypassing K=2.',
      'zh-CN': '按 (link, origin) 实施 K=2 状态流控窗口；但 call 的 result/error 绕窗前必须先刷出等待中的 state。',
      ja: '(link, origin) ごとの K=2 ウィンドウで遅延差分を畳み込み、RPC 応答前には必ず待機 state を先に送出します。',
      ko: '(link, origin)별 K=2 윈도우로 지연 델타를 접고, RPC 응답 전에는 반드시 대기 중인 state를 먼저 플러시합니다.',
    },
    detail: {
      en: 'Prevents both kernel buffer bloat on slow tabs and optimistic UI flicker on committed writes.',
      'zh-CN': '既杜绝慢标签页堆积过时帧，又确保客户端收到 RPC 返回时画面绝不闪烁旧状态。',
      ja: '遅いタブでの滞留と、コミット済み書き込み後の楽観的 UI ちらつきを同時に防ぎます。',
      ko: '느린 탭의 버퍼 적체와 커밋된 쓰기 직후의 낙관적 UI 깜빡임을 동시에 방지합니다.',
    },
  },
]
