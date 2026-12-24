import type { SiteLocale } from '../../lib/i18n'

export type FaultId =
  | 'normal'
  | 'read-after-write'
  | 'draft-escape'
  | 'prepare-fail'
  | 'storage-rejected'
  | 'storage-uncertain'
  | 'adopt-fail'

export type FaultOutcome = 'committed' | 'rolled_back' | 'poisoned'
export type QueueLockState = 'idle' | 'released-rollback' | 'halted-poisoned'
export type DiskCertaintyState = 'synced' | 'unchanged' | 'unknown' | 'diverged'
export type IdSlotState = 'committed' | 'gap' | 'uncertain'

export type PipelineStepId =
  | 'admit-lock'
  | 'table-read'
  | 'table-write'
  | 'doc-draft'
  | 'callback-settle'
  | 'prepare-check'
  | 'storage-commit'
  | 'adopt-baseline'
  | 'publish-unlock'

export interface FaultMeta {
  readonly id: FaultId
  readonly failStepIndex: number
  readonly outcome: FaultOutcome
  readonly consumesId: boolean
  readonly diskTone: 'forest' | 'teal' | 'rose'
}

export interface FaultText {
  readonly short: string
  readonly title: string
  readonly errorText: string
  readonly diskCertainty: string
  readonly explanation: string
}

export interface FaultSpec extends FaultMeta, FaultText {}

export interface PipelineStepCopy {
  readonly id: PipelineStepId
  readonly label: string
}

export type ProbeLogPayload =
  | { readonly kind: 'opened' }
  | { readonly kind: 'commit-rejected-poisoned'; readonly cause: string }
  | { readonly kind: 'commit-ok'; readonly seq: number; readonly minted: number }
  | { readonly kind: 'rolled-back'; readonly faultId: FaultId; readonly minted: number }
  | { readonly kind: 'poisoned'; readonly faultId: FaultId }
  | { readonly kind: 'next-commit-poisoned'; readonly cause: string }
  | { readonly kind: 'next-commit-ok'; readonly minted: number; readonly seq: number }
  | { readonly kind: 'snapshot-poisoned'; readonly cause: string }
  | { readonly kind: 'snapshot-ok'; readonly seq: number; readonly committedCount: number }
  | { readonly kind: 'reopened' }
  | { readonly kind: 'reset' }

export interface DurableMutationQueueLabCopy {
  readonly stepperAria: string
  readonly prevScenario: string
  readonly nextScenario: string
  readonly reinjectScenario: string
  readonly pipelineHeading: string
  readonly pipelineListAria: string
  readonly outcomes: Record<FaultOutcome, string>
  readonly pipelineSteps: readonly PipelineStepCopy[]
  readonly queueLockHeading: string
  readonly queueLockStates: Record<QueueLockState, string>
  readonly queueLockDesc: string
  readonly mintIdHeading: (nextId: number) => string
  readonly idSlotStates: Record<IdSlotState, string>
  readonly mintIdDesc: string
  readonly diskCertaintyHeading: string
  readonly diskCertaintySynced: (seq: number) => string
  readonly diskCertaintyStates: Record<Exclude<DiskCertaintyState, 'synced'>, string>
  readonly sessionStatusHeading: string
  readonly sessionPoisonedChip: string
  readonly sessionUsableChip: string
  readonly sessionPoisonedDesc: string
  readonly sessionUsableDesc: string
  readonly toolbarAria: string
  readonly tryNextCommit: string
  readonly trySnapshot: string
  readonly reopenSession: string
  readonly resetLab: string
  readonly probeLogHeading: string
  readonly invariantLabel: (title: string) => string
  readonly faults: readonly FaultSpec[]
  readonly formatLog: (payload: ProbeLogPayload) => string
}

export const FAULT_METAS: readonly FaultMeta[] = [
  { id: 'normal', failStepIndex: -1, outcome: 'committed', consumesId: true, diskTone: 'forest' },
  { id: 'read-after-write', failStepIndex: 2, outcome: 'rolled_back', consumesId: true, diskTone: 'teal' },
  { id: 'draft-escape', failStepIndex: 4, outcome: 'rolled_back', consumesId: true, diskTone: 'teal' },
  { id: 'prepare-fail', failStepIndex: 5, outcome: 'rolled_back', consumesId: true, diskTone: 'teal' },
  { id: 'storage-rejected', failStepIndex: 6, outcome: 'rolled_back', consumesId: true, diskTone: 'teal' },
  { id: 'storage-uncertain', failStepIndex: 6, outcome: 'poisoned', consumesId: true, diskTone: 'rose' },
  { id: 'adopt-fail', failStepIndex: 7, outcome: 'poisoned', consumesId: true, diskTone: 'rose' },
]

function buildFaults(texts: Record<FaultId, FaultText>): readonly FaultSpec[] {
  return FAULT_METAS.map((meta) => ({ ...meta, ...texts[meta.id] }))
}

const EN_FAULTS: Record<FaultId, FaultText> = {
  normal: {
    short: 'Normal commit',
    title: 'Normal commit (steps 1–8 succeed)',
    errorText:
      'ok — Storage.commit(writes) returns a new seq, notifies subscribeCommits() synchronously, and releases the queue lock.',
    diskCertainty: 'Known synced: disk and in-memory baseline advance together',
    explanation:
      'A commit holds exclusive ownership of the single mutation queue until step 8 enqueues publication; observers only see immutable batches already on disk.',
  },
  'read-after-write': {
    short: 'ReadAfterWrite',
    title: 'Table read after table write (ReadAfterWrite)',
    errorText: 'ReadAfterWrite: Tx.conversation() cannot read tables after the first table write',
    diskCertainty: 'Known unchanged: never entered Storage.commit()',
    explanation:
      'Table reads go straight to storage and cannot see uncommitted writes in the active transaction, so read-after-write is forbidden. A normal rollback preserves original drafts and only leaves a gap in mintId().',
  },
  'draft-escape': {
    short: 'Draft escape / non-JSON',
    title: 'Non-JSON draft write / escaped callback / missing await',
    errorText:
      'Error: Session commit callback settled before its pending Tx operations / Transaction has settled',
    diskCertainty: 'Known unchanged: discarded and drafts revoked before settlement',
    explanation:
      'Drafts accept only strict JSON (undefined / Date fail immediately) and are revoked when the callback returns; any escaped reference or unawaited call rolls back safely.',
  },
  'prepare-fail': {
    short: 'prepare validation fail',
    title: 'prepare batch validation or checkpointWhen failure',
    errorText: 'Error: Task owner 12 is completing (or Conversation N does not exist)',
    diskCertainty: 'Known unchanged: blocked before Storage admission',
    explanation:
      'prepare checks owner liveness, fork source, and checkpoint predicates; failures happen before Storage admission, so the Session remains fully usable after rollback.',
  },
  'storage-rejected': {
    short: 'StorageRejected',
    title: 'Explicit storage rejection (StorageRejected)',
    errorText:
      'StorageRejected: rejected before any durable effect (e.g. Document copy N was rejected)',
    diskCertainty: 'Known unchanged: backend proves zero durable effect',
    explanation:
      'StorageRejected is the only safe storage-layer exception: the backend guarantees nothing hit disk, so the Session rolls back normally and keeps accepting future commits.',
  },
  'storage-uncertain': {
    short: 'Uncertain I/O failure',
    title: 'Uncertain storage I/O failure (disk vanished)',
    errorText:
      'Error: disk vanished → Session is poisoned by a failed commit after storage admission; reopen it',
    diskCertainty: 'Unknown / possibly diverged: cannot tell whether disk persisted the write',
    explanation:
      'Any non-StorageRejected error means the write may or may not have landed on disk. The Session neither retries nor publishes—it immediately enters Poisoned state and must be closed with close() and reopened!',
  },
  'adopt-fail': {
    short: 'Post-commit adopt fail',
    title: 'In-memory adoption failed after Storage commit',
    errorText:
      'Error: adopt failed → Session is poisoned by a failed commit after storage admission; reopen it',
    diskCertainty: 'Diverged: disk committed but memory stayed on the previous baseline',
    explanation:
      'Storage already returned a new seq, yet swapping the new document revision into memory failed, leaving memory behind disk. This also triggers fatal Poisoned state—close and reopen storage.',
  },
}

const ZH_FAULTS: Record<FaultId, FaultText> = {
  normal: {
    short: '正常提交',
    title: '正常提交（步骤 1–8 全通）',
    errorText: 'ok — Storage.commit(writes) 返回新 seq，同步通知 subscribeCommits() 后释放队列锁。',
    diskCertainty: '已知一致：磁盘与内存基线同步推进',
    explanation: '提交独占单一变更队列直至步骤 8 发布入队；观察者只看到已落盘的不可变批次。',
  },
  'read-after-write': {
    short: 'ReadAfterWrite',
    title: '表写入后再读表（ReadAfterWrite）',
    errorText: 'ReadAfterWrite: Tx.conversation() cannot read tables after the first table write',
    diskCertainty: '已知未变：从未进入 Storage.commit()',
    explanation:
      '表读取直达存储而看不到当前未提交写入，因此禁止写后读。普通回滚保留草稿原值，仅在 mintId() 留下空洞。',
  },
  'draft-escape': {
    short: '草稿逃逸/非JSON',
    title: '草稿写入非 JSON / 逃逸回调 / 遗漏 await',
    errorText:
      'Error: Session commit callback settled before its pending Tx operations / Transaction has settled',
    diskCertainty: '已知未变：结算前全部丢弃并撤销草稿',
    explanation:
      '草稿只接受严格 JSON（undefined / Date 直接失败），且在回调返回时撤销；任何逃逸或未 await 调用均安全回滚。',
  },
  'prepare-fail': {
    short: 'prepare 校验失败',
    title: 'prepare 批次校验或 checkpointWhen 失败',
    errorText: 'Error: Task owner 12 is completing（或 Conversation N does not exist）',
    diskCertainty: '已知未变：在 Storage 接纳之前拦截',
    explanation:
      'prepare 检查所有者存活、分叉来源与检查点谓词；失败发生在 Storage 接纳前，回滚后 Session 完全可用。',
  },
  'storage-rejected': {
    short: 'StorageRejected',
    title: '存储明确拒绝（StorageRejected）',
    errorText:
      'StorageRejected: rejected before any durable effect (e.g. Document copy N was rejected)',
    diskCertainty: '已知未变：后端证明零持久化效果',
    explanation:
      'StorageRejected 是存储层唯一安全异常：后端承诺绝未落盘，Session 普通回滚并继续接收下一次提交。',
  },
  'storage-uncertain': {
    short: '不确定 I/O 失败',
    title: '不确定存储 I/O 失败（disk vanished）',
    errorText:
      'Error: disk vanished → Session is poisoned by a failed commit after storage admission; reopen it',
    diskCertainty: '未知 / 可能分歧：无法判断磁盘是否已落盘',
    explanation:
      '非 StorageRejected 错误意味着写入可能已生效也可能未生效。Session 既不重试也不发布，立即中毒，必须 close() 后重开！',
  },
  'adopt-fail': {
    short: '提交后采纳失败',
    title: 'Storage 已提交后内存采纳失败',
    errorText:
      'Error: adopt failed → Session is poisoned by a failed commit after storage admission; reopen it',
    diskCertainty: '已分歧：磁盘已落盘但内存停留在旧基线',
    explanation:
      '存储已经返回 seq 但内存换入新文档修订失败，导致内存落后于磁盘；同样触发致命 Poisoned，必须关闭并重新打开存储。',
  },
}

const JA_FAULTS: Record<FaultId, FaultText> = {
  normal: {
    short: '正常コミット',
    title: '正常コミット（ステップ 1–8 すべて通過）',
    errorText:
      'ok — Storage.commit(writes) が新しい seq を返し、subscribeCommits() へ同期通知したあとキューロックを解放します。',
    diskCertainty: '一致確認済み：ディスクとメモリのベースラインが同期して前進',
    explanation:
      'コミットはステップ 8 の公開キュー投入まで単一変更キューを排他占有します。オブザーバにはディスクへ永続化済みの不変バッチしか見えません。',
  },
  'read-after-write': {
    short: 'ReadAfterWrite',
    title: 'テーブル書込後の再読取（ReadAfterWrite）',
    errorText: 'ReadAfterWrite: Tx.conversation() cannot read tables after the first table write',
    diskCertainty: '未変更確認済み：Storage.commit() に到達せず',
    explanation:
      'テーブル読取はストレージへ直接アクセスするため、現在の未コミット書込を参照できません。そのため書込後の読取は禁止されています。通常のロールバックでは草案の元値が保たれ、mintId() に欠番だけが残ります。',
  },
  'draft-escape': {
    short: '草案エスケープ/非JSON',
    title: '草案への非 JSON 書込 / コールバック外エスケープ / await 漏れ',
    errorText:
      'Error: Session commit callback settled before its pending Tx operations / Transaction has settled',
    diskCertainty: '未変更確認済み：確定前にすべて破棄し草案を失効',
    explanation:
      '草案は厳密な JSON のみを受け付け（undefined / Date は即失敗）、コールバック復帰時に失効します。エスケープや await 漏れがあっても安全にロールバックされます。',
  },
  'prepare-fail': {
    short: 'prepare 検証失敗',
    title: 'prepare バッチ検証または checkpointWhen 失敗',
    errorText: 'Error: Task owner 12 is completing（または Conversation N does not exist）',
    diskCertainty: '未変更確認済み：Storage 受付前にブロック',
    explanation:
      'prepare は所有者の生存・分岐元・チェックポイント述語を検証します。Storage の受付前に失敗するため、ロールバック後も Session は完全に利用可能です。',
  },
  'storage-rejected': {
    short: 'StorageRejected',
    title: 'ストレージによる明示的拒否（StorageRejected）',
    errorText:
      'StorageRejected: rejected before any durable effect (e.g. Document copy N was rejected)',
    diskCertainty: '未変更確認済み：バックエンドが永続化ゼロを保証',
    explanation:
      'StorageRejected はストレージ層で唯一の安全な例外です。バックエンドが一切ディスクへ書き込んでいないことを保証するため、Session は通常ロールバックして次のコミットを受け付け続けられます。',
  },
  'storage-uncertain': {
    short: '不確定 I/O 障害',
    title: '不確定なストレージ I/O 障害（disk vanished）',
    errorText:
      'Error: disk vanished → Session is poisoned by a failed commit after storage admission; reopen it',
    diskCertainty: '不明 / 乖離の可能性あり：ディスクへ書き込まれたか判定不能',
    explanation:
      'StorageRejected 以外のエラーでは、書き込みが反映されたかどうか判別できません。Session はリトライも公開もせず直ちにポイズン状態へ入り、close() 後の再オープンが必須になります！',
  },
  'adopt-fail': {
    short: 'コミット後採用失敗',
    title: 'Storage コミット後のメモリ採用失敗',
    errorText:
      'Error: adopt failed → Session is poisoned by a failed commit after storage admission; reopen it',
    diskCertainty: '乖離発生：ディスクは確定済みだがメモリは旧ベースラインのまま',
    explanation:
      'ストレージはすでに seq を返したのに新しいドキュメントリビジョンのメモリ反映が失敗し、メモリがディスクに遅れた状態です。これも致命的な Poisoned を発火するため、閉じて再オープンする必要があります。',
  },
}

const KO_FAULTS: Record<FaultId, FaultText> = {
  normal: {
    short: '정상 커밋',
    title: '정상 커밋 (1–8단계 모두 통과)',
    errorText:
      'ok — Storage.commit(writes)가 새 seq를 반환하고 subscribeCommits()에 동기 통지한 뒤 큐 락을 해제합니다.',
    diskCertainty: '일치 확인됨: 디스크와 메모리 기준선이 함께 전진',
    explanation:
      '커밋은 8단계 발행 큐 적재까지 단일 변경 큐를 독점하며, 관찰자는 디스크에 영속화된 불변 배치만 보게 됩니다.',
  },
  'read-after-write': {
    short: 'ReadAfterWrite',
    title: '테이블 쓰기 후 다시 읽기 (ReadAfterWrite)',
    errorText: 'ReadAfterWrite: Tx.conversation() cannot read tables after the first table write',
    diskCertainty: '변경 없음 확인: Storage.commit()에 진입하지 않음',
    explanation:
      '테이블 읽기는 스토리지로 직행하므로 현재 미커밋 쓰기를 볼 수 없어 쓰기 후 읽기가 금지됩니다. 일반 롤백은 초안 원본 값을 유지하며 mintId()에 빈칸만 남깁니다.',
  },
  'draft-escape': {
    short: '초안 탈출/비JSON',
    title: '초안에 비JSON 쓰기 / 콜백 탈출 / await 누락',
    errorText:
      'Error: Session commit callback settled before its pending Tx operations / Transaction has settled',
    diskCertainty: '변경 없음 확인: 정산 전에 모두 폐기하고 초안 철회',
    explanation:
      '초안은 엄격한 JSON만 허용하며(undefined / Date 즉시 실패) 콜백이 반환되면 철회됩니다. 참조 탈출이나 await 누락 호출도 모두 안전하게 롤백됩니다.',
  },
  'prepare-fail': {
    short: 'prepare 검증 실패',
    title: 'prepare 배치 검증 또는 checkpointWhen 실패',
    errorText: 'Error: Task owner 12 is completing (또는 Conversation N does not exist)',
    diskCertainty: '변경 없음 확인: Storage 접수 전에 차단됨',
    explanation:
      'prepare는 소유자 활성 여부, 분기 원본, 체크포인트 조건식을 검증합니다. Storage 접수 전에 실패하므로 롤백 후에도 Session은 완전히 정상 사용 가능합니다.',
  },
  'storage-rejected': {
    short: 'StorageRejected',
    title: '스토리지 명시적 거부 (StorageRejected)',
    errorText:
      'StorageRejected: rejected before any durable effect (e.g. Document copy N was rejected)',
    diskCertainty: '변경 없음 확인: 백엔드가 영속화 0건을 보장',
    explanation:
      'StorageRejected는 스토리지 계층의 유일한 안전 예외입니다. 백엔드가 디스크에 전혀 기록하지 않았음을 보장하므로 Session이 일반 롤백하고 다음 커밋을 계속 접수합니다.',
  },
  'storage-uncertain': {
    short: '불확실한 I/O 오류',
    title: '불확실한 스토리지 I/O 오류 (disk vanished)',
    errorText:
      'Error: disk vanished → Session is poisoned by a failed commit after storage admission; reopen it',
    diskCertainty: '미확인 / 불일치 가능: 디스크 기록 여부를 판별할 수 없음',
    explanation:
      'StorageRejected가 아닌 오류는 쓰기가 반영되었을 수도, 안 되었을 수도 있음을 뜻합니다. Session은 재시도도 발행도 하지 않고 즉시 오염(Poisoned) 상태로 전환되며, close() 후 다시 열어야 합니다!',
  },
  'adopt-fail': {
    short: '커밋 후 채택 실패',
    title: 'Storage 커밋 이후 메모리 채택 실패',
    errorText:
      'Error: adopt failed → Session is poisoned by a failed commit after storage admission; reopen it',
    diskCertainty: '불일치: 디스크는 커밋되었으나 메모리는 이전 기준선에 머무름',
    explanation:
      '스토리지가 이미 seq를 반환했지만 새 문서 리비전을 메모리에 반영하지 못해 메모리가 디스크보다 뒤처졌습니다. 이 경우 역시 치명적 Poisoned가 발생하므로 스토리지를 닫고 다시 열어야 합니다.',
  },
}

export const DURABLE_MUTATION_QUEUE_COPY: Record<SiteLocale, DurableMutationQueueLabCopy> = {
  en: {
    stepperAria: '7 mutation queue fault injection points',
    prevScenario: 'Previous scenario',
    nextScenario: 'Next scenario',
    reinjectScenario: 'Re-inject current scenario',
    pipelineHeading: 'Serial Mutation Queue Pipeline (single lock held until publish enqueue)',
    pipelineListAria: '8 commit pipeline steps',
    outcomes: {
      committed: 'Committed',
      rolled_back: 'Safe rollback',
      poisoned: 'Session poisoned',
    },
    pipelineSteps: [
      { id: 'admit-lock', label: '1 Admit & lock' },
      { id: 'table-read', label: '2 Table reads' },
      { id: 'table-write', label: '3 Table writes' },
      { id: 'doc-draft', label: '4 Doc drafts' },
      { id: 'callback-settle', label: '5 Callback settle' },
      { id: 'prepare-check', label: 'prepare validate' },
      { id: 'storage-commit', label: '6 Storage.commit' },
      { id: 'adopt-baseline', label: '7 Adopt baseline' },
      { id: 'publish-unlock', label: '8 Publish & unlock' },
    ],
    queueLockHeading: 'Mutation Queue Lock',
    queueLockStates: {
      idle: 'Idle (ready for next commit)',
      'released-rollback': 'Released (rolled back, zero publish)',
      'halted-poisoned': 'Halted (poisoned, rejecting admission)',
    },
    queueLockDesc:
      'A commit acquires the lock when its callback starts and releases it only after Storage settles and commit observers are notified synchronously.',
    mintIdHeading: (nextId) => `mintId() Monotonic Counter (next ID = #${nextId})`,
    idSlotStates: {
      committed: 'committed',
      gap: 'gap',
      uncertain: 'unknown',
    },
    mintIdDesc:
      'Rollbacks never reclaim minted IDs; gaps in the ID sequence are the only trace that a prior write was attempted.',
    diskCertaintyHeading: 'Disk vs. Memory Certainty',
    diskCertaintySynced: (seq) => `Known synced (seq ${seq})`,
    diskCertaintyStates: {
      unchanged: 'Known unchanged (zero disk write guaranteed)',
      unknown: 'Unknown / possibly diverged',
      diverged: 'Diverged: disk ahead of memory',
    },
    sessionStatusHeading: 'Session Status',
    sessionPoisonedChip: 'Poisoned (must close and reopen)',
    sessionUsableChip: 'Healthy (Usable)',
    sessionPoisonedDesc:
      'All state-dependent commit() / snapshot() / watch calls throw the poisoned error immediately; only close() still runs.',
    sessionUsableDesc:
      'Subsequent commit() calls and lock-free snapshot() reads continue working normally.',
    toolbarAria: 'Session liveness and recovery probes',
    tryNextCommit: 'Try next commit()',
    trySnapshot: 'Read snapshot()',
    reopenSession: 'close() and reopen',
    resetLab: 'Reset queue state',
    probeLogHeading: 'Live Probe Execution Log',
    invariantLabel: (title) => `Invariant 8 (${title}): `,
    faults: buildFaults(EN_FAULTS),
    formatLog: (p) => {
      switch (p.kind) {
        case 'opened':
          return 'Session opened (seq=2, next mintId=3, queue idle)'
        case 'commit-rejected-poisoned':
          return `commit() rejected → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'commit-ok':
          return `ok — commit seq=${p.seq} persisted and published, used id=${p.minted}`
        case 'rolled-back': {
          const f = EN_FAULTS[p.faultId]
          return `Rolled back (${f.short}) → ${f.errorText}; ID #${p.minted} consumed and never reused`
        }
        case 'poisoned': {
          const f = EN_FAULTS[p.faultId]
          return `Fatal poison (${f.short}) → ${f.errorText} (zero publish)`
        }
        case 'next-commit-poisoned':
          return `next commit() failed → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'next-commit-ok':
          return `next commit() succeeded → ok { kind: "app.note", id: ${p.minted}, seq: ${p.seq} } (ID holes from earlier rollbacks remain permanently)`
        case 'snapshot-poisoned':
          return `snapshot() failed → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'snapshot-ok':
          return `snapshot() succeeded (lock-free read of cached baseline) → seq=${p.seq}, ${p.committedCount} committed ${p.committedCount === 1 ? 'record' : 'records'}`
        case 'reopened':
          return 'close() finished in order (seal admission → notify → drain → settle) and reopened via Harness.open(): new Session accurately reloads disk truth and is healthy again!'
        case 'reset':
          return 'Session reset (seq=2, next mintId=3, status healthy)'
      }
    },
  },
  'zh-CN': {
    stepperAria: '变更队列 7 个故障注入点',
    prevScenario: '上一个场景',
    nextScenario: '下一个场景',
    reinjectScenario: '再次注入当前场景',
    pipelineHeading: '变更串行队列执行管线（单锁持至发布入队）',
    pipelineListAria: '提交流水线 8 个步骤',
    outcomes: {
      committed: '提交成功',
      rolled_back: '安全回滚',
      poisoned: 'Session 中毒',
    },
    pipelineSteps: [
      { id: 'admit-lock', label: '1 接纳持锁' },
      { id: 'table-read', label: '2 表读取' },
      { id: 'table-write', label: '3 表写入' },
      { id: 'doc-draft', label: '4 文档草稿' },
      { id: 'callback-settle', label: '5 回调结算' },
      { id: 'prepare-check', label: 'prepare 校验' },
      { id: 'storage-commit', label: '6 Storage.commit' },
      { id: 'adopt-baseline', label: '7 采纳基线' },
      { id: 'publish-unlock', label: '8 发布释锁' },
    ],
    queueLockHeading: '队列锁 (Mutation Queue Lock)',
    queueLockStates: {
      idle: '空闲（可接纳下一提交）',
      'released-rollback': '已释放（回滚无发布）',
      'halted-poisoned': '已停摆（中毒拒绝接纳）',
    },
    queueLockDesc:
      '提交在回调开始时持锁，直到 Storage 结算并同步触发 commit observers 后释放。',
    mintIdHeading: (nextId) => `mintId() 单调计数器（下个 ID = #${nextId}）`,
    idSlotStates: {
      committed: '落盘',
      gap: '空洞',
      uncertain: '未知',
    },
    mintIdDesc: '回滚不会回收已签发的 ID；ID 序列间隙是唯一痕迹，证明之前尝试过写入。',
    diskCertaintyHeading: '磁盘 vs 内存确定性',
    diskCertaintySynced: (seq) => `已知一致（seq ${seq}）`,
    diskCertaintyStates: {
      unchanged: '已知未变（保证零落盘）',
      unknown: '未知 / 可能分歧',
      diverged: '已分歧：磁盘领先内存',
    },
    sessionStatusHeading: 'Session 状态',
    sessionPoisonedChip: '已中毒 Poisoned（必须 close 并重开）',
    sessionUsableChip: '健康 Usable',
    sessionPoisonedDesc:
      '所有依赖状态的 commit() / snapshot() / watch 均立即抛出中毒错误，只有 close() 仍可运行。',
    sessionUsableDesc: '后续 commit() 与免排队 snapshot() 均可继续正常工作。',
    toolbarAria: 'Session 活性与恢复探针',
    tryNextCommit: '尝试下一次 commit()',
    trySnapshot: '读取 snapshot()',
    reopenSession: 'close() 并重开',
    resetLab: '重置队列状态',
    probeLogHeading: '实时探针执行日志',
    invariantLabel: (title) => `不变量 8（${title}）：`,
    faults: buildFaults(ZH_FAULTS),
    formatLog: (p) => {
      switch (p.kind) {
        case 'opened':
          return 'Session 已打开（seq=2，下个 mintId=3，队列空闲）'
        case 'commit-rejected-poisoned':
          return `commit() 被拒绝 → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'commit-ok':
          return `ok — commit seq=${p.seq} 落盘并发布，使用 id=${p.minted}`
        case 'rolled-back': {
          const f = ZH_FAULTS[p.faultId]
          return `回滚（${f.short}）→ ${f.errorText}；ID #${p.minted} 已消耗不复用`
        }
        case 'poisoned': {
          const f = ZH_FAULTS[p.faultId]
          return `致命中毒（${f.short}）→ ${f.errorText}（零发布）`
        }
        case 'next-commit-poisoned':
          return `next commit() 失败 → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'next-commit-ok':
          return `next commit() 成功 → ok { kind: "app.note", id: ${p.minted}, seq: ${p.seq} }（前面回滚消耗的 ID 空洞永久保留）`
        case 'snapshot-poisoned':
          return `snapshot() 失败 → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'snapshot-ok':
          return `snapshot() 成功（免排队读取内存缓存基线）→ seq=${p.seq}，当前已提交 ${p.committedCount} 条记录`
        case 'reopened':
          return 'close() 按序完成（封闭接纳 → 通知 → 等待汇合 → 结算）并重新 Harness.open()：新 Session 准确读回磁盘真相，恢复健康！'
        case 'reset':
          return '已重置 Session（seq=2，下个 mintId=3，状态健康）'
      }
    },
  },
  ja: {
    stepperAria: '変更キューの 7 つの障害注入ポイント',
    prevScenario: '前のシナリオ',
    nextScenario: '次のシナリオ',
    reinjectScenario: '現在のシナリオを再注入',
    pipelineHeading: '変更直列キューの実行パイプライン（公開キュー投入まで単一ロックを保持）',
    pipelineListAria: 'コミットパイプラインの 8 ステップ',
    outcomes: {
      committed: 'コミット成功',
      rolled_back: '安全にロールバック',
      poisoned: 'Session ポイズン化',
    },
    pipelineSteps: [
      { id: 'admit-lock', label: '1 受付・ロック取得' },
      { id: 'table-read', label: '2 テーブル読取' },
      { id: 'table-write', label: '3 テーブル書込' },
      { id: 'doc-draft', label: '4 ドキュメント草案' },
      { id: 'callback-settle', label: '5 コールバック確定' },
      { id: 'prepare-check', label: 'prepare 検証' },
      { id: 'storage-commit', label: '6 Storage.commit' },
      { id: 'adopt-baseline', label: '7 ベースライン採用' },
      { id: 'publish-unlock', label: '8 公開・ロック解放' },
    ],
    queueLockHeading: 'キューロック (Mutation Queue Lock)',
    queueLockStates: {
      idle: 'アイドル（次のコミットを受付可能）',
      'released-rollback': '解放済み（ロールバック・公開なし）',
      'halted-poisoned': '停止（ポイズン化により受付拒否）',
    },
    queueLockDesc:
      'コミットはコールバック開始時にロックを取得し、Storage の確定後に commit observers を同期通知してから解放します。',
    mintIdHeading: (nextId) => `mintId() 単調カウンタ（次の ID = #${nextId}）`,
    idSlotStates: {
      committed: '永続化',
      gap: '欠番',
      uncertain: '不明',
    },
    mintIdDesc:
      'ロールバックしても発行済みの ID は回収されません。ID 列の欠番が、以前に書き込みを試みた唯一の痕跡になります。',
    diskCertaintyHeading: 'ディスク vs メモリの確実性',
    diskCertaintySynced: (seq) => `一致確認済み（seq ${seq}）`,
    diskCertaintyStates: {
      unchanged: '未変更確認済み（永続化ゼロ保証）',
      unknown: '不明 / 乖離の可能性あり',
      diverged: '乖離発生：ディスクがメモリより先行',
    },
    sessionStatusHeading: 'Session 状態',
    sessionPoisonedChip: 'ポイズン化 Poisoned（close して再オープン必須）',
    sessionUsableChip: '正常 Usable',
    sessionPoisonedDesc:
      '状態に依存する commit() / snapshot() / watch は即座にポイズンエラーを送出し、実行できるのは close() のみになります。',
    sessionUsableDesc:
      '後続の commit() とロック不要の snapshot() はそのまま正常に動作します。',
    toolbarAria: 'Session の生存確認と復旧プローブ',
    tryNextCommit: '次の commit() を試す',
    trySnapshot: 'snapshot() を読む',
    reopenSession: 'close() して再オープン',
    resetLab: 'キュー状態をリセット',
    probeLogHeading: 'リアルタイムプローブ実行ログ',
    invariantLabel: (title) => `不変条件 8（${title}）：`,
    faults: buildFaults(JA_FAULTS),
    formatLog: (p) => {
      switch (p.kind) {
        case 'opened':
          return 'Session をオープンしました（seq=2、次の mintId=3、キューはアイドル）'
        case 'commit-rejected-poisoned':
          return `commit() が拒否されました → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'commit-ok':
          return `ok — commit seq=${p.seq} を永続化・公開しました（使用 id=${p.minted}）`
        case 'rolled-back': {
          const f = JA_FAULTS[p.faultId]
          return `ロールバック（${f.short}）→ ${f.errorText}。ID #${p.minted} は消費済みで再利用されません`
        }
        case 'poisoned': {
          const f = JA_FAULTS[p.faultId]
          return `致命的ポイズン化（${f.short}）→ ${f.errorText}（公開ゼロ）`
        }
        case 'next-commit-poisoned':
          return `次の commit() が失敗しました → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'next-commit-ok':
          return `次の commit() が成功しました → ok { kind: "app.note", id: ${p.minted}, seq: ${p.seq} }（以前のロールバックで消費された ID 欠番は永久に保持）`
        case 'snapshot-poisoned':
          return `snapshot() が失敗しました → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'snapshot-ok':
          return `snapshot() が成功しました（キュー待ちなしでメモリキャッシュ基準を読取）→ seq=${p.seq}、コミット済み ${p.committedCount} 件`
        case 'reopened':
          return 'close() が順序どおり完了し（受付封鎖 → 通知 → 合流待ち → 確定）、Harness.open() で再オープンしました：新しい Session がディスクの真実を正確に読み戻し、正常状態へ復帰しました！'
        case 'reset':
          return 'Session をリセットしました（seq=2、次の mintId=3、状態は正常）'
      }
    },
  },
  ko: {
    stepperAria: '변경 큐의 7개 장애 주입 지점',
    prevScenario: '이전 시나리오',
    nextScenario: '다음 시나리오',
    reinjectScenario: '현재 시나리오 다시 주입',
    pipelineHeading: '직렬 변경 큐 실행 파이프라인 (발행 큐 적재까지 단일 락 유지)',
    pipelineListAria: '커밋 파이프라인 8단계',
    outcomes: {
      committed: '커밋 성공',
      rolled_back: '안전 롤백',
      poisoned: 'Session 오염됨',
    },
    pipelineSteps: [
      { id: 'admit-lock', label: '1 접수 및 락 획득' },
      { id: 'table-read', label: '2 테이블 읽기' },
      { id: 'table-write', label: '3 테이블 쓰기' },
      { id: 'doc-draft', label: '4 문서 초안' },
      { id: 'callback-settle', label: '5 콜백 정산' },
      { id: 'prepare-check', label: 'prepare 검증' },
      { id: 'storage-commit', label: '6 Storage.commit' },
      { id: 'adopt-baseline', label: '7 기준선 채택' },
      { id: 'publish-unlock', label: '8 발행 및 락 해제' },
    ],
    queueLockHeading: '큐 락 (Mutation Queue Lock)',
    queueLockStates: {
      idle: '유휴 (다음 커밋 접수 가능)',
      'released-rollback': '해제됨 (롤백 · 발행 없음)',
      'halted-poisoned': '중단됨 (오염으로 접수 거부)',
    },
    queueLockDesc:
      '커밋은 콜백 시작 시 락을 획득하며, Storage 정산 후 commit observers를 동기 통지한 뒤에야 해제합니다.',
    mintIdHeading: (nextId) => `mintId() 단조 카운터 (다음 ID = #${nextId})`,
    idSlotStates: {
      committed: '영속화',
      gap: '빈칸',
      uncertain: '미확정',
    },
    mintIdDesc:
      '롤백하더라도 이미 발급된 ID는 회수되지 않습니다. ID 시퀀스의 빈칸이 이전 쓰기 시도를 증명하는 유일한 흔적입니다.',
    diskCertaintyHeading: '디스크 vs 메모리 확실성',
    diskCertaintySynced: (seq) => `일치 확인됨 (seq ${seq})`,
    diskCertaintyStates: {
      unchanged: '변경 없음 확인 (영속화 0건 보장)',
      unknown: '미확인 / 불일치 가능',
      diverged: '불일치: 디스크가 메모리보다 앞섬',
    },
    sessionStatusHeading: 'Session 상태',
    sessionPoisonedChip: '오염됨 Poisoned (close 후 재오픈 필수)',
    sessionUsableChip: '정상 Usable',
    sessionPoisonedDesc:
      '상태에 의존하는 commit() / snapshot() / watch 호출은 모두 즉시 오염 오류를 던지며, close()만 계속 실행할 수 있습니다.',
    sessionUsableDesc:
      '후속 commit()과 큐 대기 없는 snapshot() 읽기 모두 정상적으로 계속 동작합니다.',
    toolbarAria: 'Session 활성도 및 복구 프로브',
    tryNextCommit: '다음 commit() 시도',
    trySnapshot: 'snapshot() 읽기',
    reopenSession: 'close() 후 재오픈',
    resetLab: '큐 상태 초기화',
    probeLogHeading: '실시간 프로브 실행 로그',
    invariantLabel: (title) => `불변식 8 (${title}): `,
    faults: buildFaults(KO_FAULTS),
    formatLog: (p) => {
      switch (p.kind) {
        case 'opened':
          return 'Session이 열렸습니다 (seq=2, 다음 mintId=3, 큐 유휴)'
        case 'commit-rejected-poisoned':
          return `commit() 거부됨 → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'commit-ok':
          return `ok — commit seq=${p.seq} 영속화 및 발행 완료, 사용 id=${p.minted}`
        case 'rolled-back': {
          const f = KO_FAULTS[p.faultId]
          return `롤백 (${f.short}) → ${f.errorText} · ID #${p.minted} 소비됨(재사용 불가)`
        }
        case 'poisoned': {
          const f = KO_FAULTS[p.faultId]
          return `치명적 오염 (${f.short}) → ${f.errorText} (발행 0건)`
        }
        case 'next-commit-poisoned':
          return `다음 commit() 실패 → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'next-commit-ok':
          return `다음 commit() 성공 → ok { kind: "app.note", id: ${p.minted}, seq: ${p.seq} } (이전 롤백에서 소비된 ID 빈칸은 영구 유지)`
        case 'snapshot-poisoned':
          return `snapshot() 실패 → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${p.cause})`
        case 'snapshot-ok':
          return `snapshot() 성공 (큐 대기 없이 메모리 캐시 기준선 읽기) → seq=${p.seq}, 현재 커밋된 레코드 ${p.committedCount}건`
        case 'reopened':
          return 'close()가 순서대로 완료되고(접수 차단 → 통지 → 합류 대기 → 정산) Harness.open()으로 다시 열었습니다: 새 Session이 디스크 진실을 정확히 읽어와 정상 상태로 복구되었습니다!'
        case 'reset':
          return 'Session을 초기화했습니다 (seq=2, 다음 mintId=3, 상태 정상)'
      }
    },
  },
}
