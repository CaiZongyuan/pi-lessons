import type { SiteLocale } from '../../lib/i18n'

export type HistoryPolicy = 'latest' | 'rewindable'
export type ForkPolicy = 'initial' | 'current' | 'asOf'
export type CheckpointPolicy = 'off' | 'every2' | 'idle'

export interface CommitPoint {
  readonly seq: number
  readonly entryLabel: string
  readonly items: readonly string[]
  readonly deltaOp: string
  readonly note: string
}

export interface DurableDocHistoryLabCopy {
  readonly historyPolicyLabel: string
  readonly historyPolicyAria: string
  readonly historyLatest: string
  readonly historyRewindable: string
  readonly forkPolicyLabel: string
  readonly forkPolicyAria: string
  readonly checkpointPolicyLabel: string
  readonly checkpointPolicyAria: string
  readonly checkpointOff: string
  readonly checkpointEvery2: string
  readonly checkpointIdle: string
  readonly migrateSwitchLabel: string
  readonly cursorLabel: string
  readonly cursorSliderAria: string
  readonly cursorThumbAria: string
  readonly formatCursorSeq: (seq: number) => string
  readonly compilerNotice: string
  readonly noCheckpointTitle: string
  readonly noCheckpointBeforeCode: string
  readonly noCheckpointAfterCode: string
  readonly semanticsBadges: {
    readonly latestCurrent: string
    readonly latestInitial: string
    readonly rewindableAsOf: string
    readonly rewindableCurrent: string
    readonly rewindableInitial: string
  }
  readonly historyPoints: readonly CommitPoint[]
  readonly reasonFirstBase: string
  readonly reasonCheckpointEvery2: string
  readonly reasonCheckpointIdle: string
  readonly formatReasonChordDelta: (deltasSinceBase: number) => string
  readonly v2FirstWriteLabel: string
  readonly reasonMigrationV2Base: string
  readonly formatRevisionsTableHeading: (isRewindable: boolean) => string
  readonly formatRetainedChip: (count: number) => string
  readonly formatPrunedChip: (count: number) => string
  readonly v2WrittenChip: string
  readonly revisionsListAria: string
  readonly colContent: string
  readonly colStatus: string
  readonly statusPruned: string
  readonly statusRetained: string
  readonly formatSnapshotHeading: (entryLabel: string) => string
  readonly formatHopsBadge: (count: number) => string
  readonly throwsErrorBadge: string
  readonly snapshotNotCreatedPath: string
  readonly snapshotLatestErrorDetail: string
  readonly formatReplayPathMigrated: (pathText: string) => string
  readonly formatReplayPath: (pathText: string, rowCount: number) => string
  readonly formatForkChildHeading: (seq: number) => string
  readonly forkInitialDocId: string
  readonly forkNoRowsCopied: string
  readonly forkInitialValueText: string
  readonly forkInitialRuleNote: string
  readonly forkCurrentDocId: string
  readonly formatKeepStoredVersion: (version: 1 | 2) => string
  readonly forkCurrentRuleNote: string
  readonly forkAsOfMissingDocId: string
  readonly forkAsOfMissingValueText: string
  readonly forkAsOfMissingRuleNote: string
  readonly forkAsOfDocId: string
  readonly forkAsOfVersionNote: string
  readonly formatForkAsOfRuleNote: (entryLabel: string, seq: number) => string
  readonly invariant: {
    readonly title: string
    readonly sep: string
    readonly sepLast: string
    readonly part1: string
    readonly part2: string
    readonly part3: string
    readonly part4: string
    readonly part5: string
    readonly part6: string
    readonly part7: string
  }
}

interface HistoryPointStrings {
  readonly seq1Label: string
  readonly seq1DeltaOp: string
  readonly seq1Note: string
  readonly seq2DeltaOp: string
  readonly seq2Note: string
  readonly seq3Note: string
  readonly seq4Label: string
  readonly seq4Note: string
  readonly seq5Note: string
  readonly seq6Note: string
}

function buildHistoryPoints(s: HistoryPointStrings): readonly CommitPoint[] {
  return [
    { seq: 1, entryLabel: s.seq1Label, items: [], deltaOp: s.seq1DeltaOp, note: s.seq1Note },
    { seq: 2, entryLabel: 'entry #3', items: ['write docs'], deltaOp: s.seq2DeltaOp, note: s.seq2Note },
    {
      seq: 3,
      entryLabel: 'entry #6',
      items: ['write docs', 'fix build'],
      deltaOp: '[["p",["items"],1,0,["fix build"]]]',
      note: s.seq3Note,
    },
    {
      seq: 4,
      entryLabel: s.seq4Label,
      items: ['write docs', 'fix build', 'ship'],
      deltaOp: '[["p",["items"],2,0,["ship"]]]',
      note: s.seq4Note,
    },
    {
      seq: 5,
      entryLabel: 'entry #9',
      items: ['fix build', 'ship'],
      deltaOp: '[["p",["items"],0,1,[]]]',
      note: s.seq5Note,
    },
    {
      seq: 6,
      entryLabel: 'entry #10',
      items: ['fix build', 'ship', 'celebrate'],
      deltaOp: '[["p",["items"],2,0,["celebrate"]]]',
      note: s.seq6Note,
    },
  ]
}

const EN_HISTORY_POINTS = buildHistoryPoints({
  seq1Label: '— (conversation init)',
  seq1DeltaOp: 'tx.doc() not called yet',
  seq1Note: 'Document not created yet; reads return undefined',
  seq2DeltaOp: 'First tx.doc() creation',
  seq2Note: 'Creation writes a full base',
  seq3Note: 'Append "fix build"',
  seq4Label: 'entry #7 · fork point',
  seq4Note: 'Append "ship"',
  seq5Note: 'Remove "write docs"',
  seq6Note: 'Append "celebrate" (turn idle)',
})

const ZH_HISTORY_POINTS = buildHistoryPoints({
  seq1Label: '—（对话初始化）',
  seq1DeltaOp: '尚未调用 tx.doc()',
  seq1Note: '文档尚未创建，读取返回 undefined',
  seq2DeltaOp: '首次 tx.doc() 创建',
  seq2Note: '创建即写入完整 base',
  seq3Note: '追加 "fix build"',
  seq4Label: 'entry #7 · 分叉点',
  seq4Note: '追加 "ship"',
  seq5Note: '移除 "write docs"',
  seq6Note: '追加 "celebrate"（轮次空闲）',
})

const JA_HISTORY_POINTS = buildHistoryPoints({
  seq1Label: '—（会話初期化）',
  seq1DeltaOp: 'tx.doc() 未呼び出し',
  seq1Note: 'ドキュメント未作成のため読み取りは undefined を返す',
  seq2DeltaOp: '初回 tx.doc() 作成',
  seq2Note: '作成時は完全な base を書き込む',
  seq3Note: '"fix build" を追加',
  seq4Label: 'entry #7 · フォーク地点',
  seq4Note: '"ship" を追加',
  seq5Note: '"write docs" を削除',
  seq6Note: '"celebrate" を追加（ターン待機中）',
})

const KO_HISTORY_POINTS = buildHistoryPoints({
  seq1Label: '— (대화 초기화)',
  seq1DeltaOp: 'tx.doc() 아직 미호출',
  seq1Note: '문서가 아직 생성되지 않아 읽기는 undefined를 반환',
  seq2DeltaOp: '최초 tx.doc() 생성',
  seq2Note: '생성 시 전체 base 기록',
  seq3Note: '"fix build" 추가',
  seq4Label: 'entry #7 · 포크 지점',
  seq4Note: '"ship" 추가',
  seq5Note: '"write docs" 제거',
  seq6Note: '"celebrate" 추가 (턴 유휴)',
})

export const DURABLE_DOC_HISTORY_COPY: Record<SiteLocale, DurableDocHistoryLabCopy> = {
  en: {
    historyPolicyLabel: 'History policy (history)',
    historyPolicyAria: 'Document history policy',
    historyLatest: 'latest (current only)',
    historyRewindable: 'rewindable (time-travel)',
    forkPolicyLabel: 'Fork policy (fork)',
    forkPolicyAria: 'Fork copy policy',
    checkpointPolicyLabel: 'Checkpoint policy (checkpointWhen)',
    checkpointPolicyAria: 'Checkpoint trigger policy',
    checkpointOff: 'Off',
    checkpointEvery2: 'Every 2 deltas',
    checkpointIdle: 'When idle',
    migrateSwitchLabel: 'Trigger v1→v2 lazy migration',
    cursorLabel: 'Fork / snapshotAsOf(E) time cursor (SEQ 1–6)',
    cursorSliderAria: 'Fork and snapshotAsOf cursor seq',
    cursorThumbAria: 'Drag to move Fork and snapshotAsOf cursor seq',
    formatCursorSeq: (seq) => `seq ${seq} · ${EN_HISTORY_POINTS[seq - 1]?.entryLabel ?? ''}`,
    compilerNotice:
      'Compiler constraint: fork: "asOf" is only valid with history: "rewindable"; automatically switched to "current".',
    noCheckpointTitle: '⚠️ No checkpoint, no bound: ',
    noCheckpointBeforeCode: 'When ',
    noCheckpointAfterCode:
      ' is omitted, only one base is written on creation (seq 2), and every write afterward is a delta. Storage never creates bases automatically, so replay chains and disk footprint grow without bound over the document’s lifetime!',
    semanticsBadges: {
      latestCurrent: 'Combo #2 · conv / latest / current (drafts, reviews)',
      latestInitial: 'Combo #3 · conv / latest / initial (pi.live / pi.inbox / pi.usage / pi.provider)',
      rewindableAsOf: 'Combo #4 · conv / rewindable / asOf (pi.agent / app.plan)',
      rewindableCurrent: 'Combo #5 · conv / rewindable / current',
      rewindableInitial: 'Combo #6 · conv / rewindable / initial',
    },
    historyPoints: EN_HISTORY_POINTS,
    reasonFirstBase: 'First tx.doc() always writes a base',
    reasonCheckpointEvery2: 'checkpointWhen(deltasSinceBase >= 2) → true',
    reasonCheckpointIdle: 'checkpointWhen(idle) → true',
    formatReasonChordDelta: (deltasSinceBase) => `Chord delta (deltasSinceBase: ${deltasSinceBase})`,
    v2FirstWriteLabel: 'v2 first write',
    reasonMigrationV2Base: 'First write after version 1 → 2 forces persisting a v2 base',
    formatRevisionsTableHeading: (isRewindable) =>
      isRewindable ? 'document_revisions table (ID 4 · app.todos)' : 'document_revisions table (ID 5 · latest doc)',
    formatRetainedChip: (count) => (count === 1 ? '1 row retained' : `${count} rows retained`),
    formatPrunedChip: (count) => (count === 1 ? '1 row pruned' : `${count} rows pruned`),
    v2WrittenChip: 'v2 base written · old v1 token rejected',
    revisionsListAria: 'document_revisions stored revision rows',
    colContent: 'Stored payload (Chord op / full JSON)',
    colStatus: 'Status',
    statusPruned: 'Pruned',
    statusRetained: 'Retained',
    formatSnapshotHeading: (entryLabel) => `snapshotAsOf(${entryLabel}) replay path`,
    formatHopsBadge: (count) => (count === 1 ? '1-step replay' : `${count}-step replay`),
    throwsErrorBadge: 'Throws error',
    snapshotNotCreatedPath: 'Document did not exist at seq 1 → snapshotAsOf() returns undefined (reads never create)',
    snapshotLatestErrorDetail:
      'The latest policy retains only the newest base and subsequent deltas; older revisions are pruned by all three storage backends whenever a new base is written.',
    formatReplayPathMigrated: (pathText) =>
      `Replay chain: ${pathText} (v1 rows migrated on the fly via the v2 token’s migrate(), without writing to storage)`,
    formatReplayPath: (pathText, rowCount) =>
      `Replay chain: ${pathText} (${rowCount} ${rowCount === 1 ? 'row' : 'rows'} read)`,
    formatForkChildHeading: (seq) => `New base in forked child conv 11 (fork @ seq ${seq})`,
    forkInitialDocId: 'No doc (not copied)',
    forkNoRowsCopied: 'No revision rows copied',
    forkInitialValueText:
      'Child conversation conv 11 runs initial() only on its first tx.doc() call, creating a brand-new document instance generation.',
    forkInitialRuleNote:
      'Suited for per-branch counters or sandbox state (such as pi.live / pi.inbox / pi.usage / pi.provider).',
    forkCurrentDocId: 'id 13 · single new base @ seq 7',
    formatKeepStoredVersion: (version) => `Preserves stored version ${version}`,
    forkCurrentRuleNote:
      'Copies the parent conversation’s latest value (seq 6); the commit that performs the fork must not mutate the parent’s current-policy document in the same commit.',
    forkAsOfMissingDocId: 'No doc (parent doc absent at seq 1)',
    forkAsOfMissingValueText:
      'The parent conversation did not have this document at seq 1, so the child runs initial() on its first tx.doc() call.',
    forkAsOfMissingRuleNote: 'asOf copies the historical state at the exact forked entry.',
    forkAsOfDocId: 'id 12 · single new base @ seq 7',
    forkAsOfVersionNote:
      'Preserves stored version 1 from the fork point (lazily migrated on the child’s first read with a v2 token)',
    formatForkAsOfRuleNote: (entryLabel, seq) =>
      `Copies the parent conversation’s historical value at ${entryLabel} (seq ${seq}), ideal for plan docs and built-in pi.agent.`,
    invariant: {
      title: 'Semantic immutability & lazy migration invariant: ',
      sep: ', ',
      sepLast: ', and ',
      part1: ' are immutable once stored (changing them throws ',
      part2: '); only the value schema may evolve by bumping ',
      part3: ' with ',
      part4: ' — ',
      part5: ' migrates on read without writing to storage, and once the first write persists a new-version ',
      part6: ', older tokens are rejected with ',
      part7: '.',
    },
  },
  'zh-CN': {
    historyPolicyLabel: '历史策略 (history)',
    historyPolicyAria: '文档历史策略 history',
    historyLatest: 'latest（仅最新）',
    historyRewindable: 'rewindable（可回溯）',
    forkPolicyLabel: '分叉策略 (fork)',
    forkPolicyAria: '分叉复制策略 fork',
    checkpointPolicyLabel: '检查点策略 (checkpointWhen)',
    checkpointPolicyAria: '检查点判定策略 checkpointWhen',
    checkpointOff: '关闭',
    checkpointEvery2: '每 2 个 delta',
    checkpointIdle: '空闲时',
    migrateSwitchLabel: '触发 v1→v2 懒迁移',
    cursorLabel: 'Fork / snapshotAsOf(E) 时间游标（SEQ 1–6）',
    cursorSliderAria: 'Fork 与 snapshotAsOf 游标 seq',
    cursorThumbAria: '拖动移动 Fork 与 snapshotAsOf 游标 seq',
    formatCursorSeq: (seq) => `seq ${seq} · ${ZH_HISTORY_POINTS[seq - 1]?.entryLabel ?? ''}`,
    compilerNotice: '编译器约束：fork: "asOf" 仅允许与 history: "rewindable" 组合，已自动切至 "current"。',
    noCheckpointTitle: '⚠️ 没有检查点，就没有上限：',
    noCheckpointBeforeCode: '未提供 ',
    noCheckpointAfterCode:
      ' 时，仅在创建（seq 2）写入一个 base，此后永远只写 delta。存储绝不会自动生成基值，读取重放链与占用空间将随文档寿命无限增长！',
    semanticsBadges: {
      latestCurrent: '组合 #2 · conv / latest / current（草稿、审阅）',
      latestInitial: '组合 #3 · conv / latest / initial（pi.live / pi.inbox / pi.usage / pi.provider）',
      rewindableAsOf: '组合 #4 · conv / rewindable / asOf（pi.agent / app.plan）',
      rewindableCurrent: '组合 #5 · conv / rewindable / current',
      rewindableInitial: '组合 #6 · conv / rewindable / initial',
    },
    historyPoints: ZH_HISTORY_POINTS,
    reasonFirstBase: '首次 tx.doc() 必写 base',
    reasonCheckpointEvery2: 'checkpointWhen(deltasSinceBase >= 2) → true',
    reasonCheckpointIdle: 'checkpointWhen(空闲静止) → true',
    formatReasonChordDelta: (deltasSinceBase) => `Chord 增量（deltasSinceBase: ${deltasSinceBase}）`,
    v2FirstWriteLabel: 'v2 首次写入',
    reasonMigrationV2Base: 'version 1 → 2 首次写入强制落盘 v2 base',
    formatRevisionsTableHeading: (isRewindable) =>
      isRewindable ? 'document_revisions 存储表（ID 4 · app.todos）' : 'document_revisions 存储表（ID 5 · latest 文档）',
    formatRetainedChip: (count) => `保留 ${count} 行`,
    formatPrunedChip: (count) => `已裁剪 ${count} 行`,
    v2WrittenChip: 'v2 base 已写入 · 旧 v1 token 无法打开',
    revisionsListAria: 'document_revisions 存储记录列表',
    colContent: '存储内容（Chord 操作 / 完整 JSON）',
    colStatus: '状态',
    statusPruned: '已裁剪删除',
    statusRetained: '保留',
    formatSnapshotHeading: (entryLabel) => `snapshotAsOf(${entryLabel}) 重放路径`,
    formatHopsBadge: (count) => `${count} 步重放`,
    throwsErrorBadge: '抛出异常',
    snapshotNotCreatedPath: '文档在 seq 1 尚未创建 → snapshotAsOf() 返回 undefined（读取绝不创建）',
    snapshotLatestErrorDetail: 'latest 策略只保留最新基值及其后的增量；写入新 base 时旧修订已被三类存储后端删除。',
    formatReplayPathMigrated: (pathText) =>
      `重放链路：${pathText}（v1 记录经 v2 token 的 migrate() 即时迁移，不写库）`,
    formatReplayPath: (pathText, rowCount) => `重放链路：${pathText}（共读取 ${rowCount} 行）`,
    formatForkChildHeading: (seq) => `分叉子对话 conv 11 的新基值（fork @ seq ${seq}）`,
    forkInitialDocId: '无文档（not copied）',
    forkNoRowsCopied: '不复制任何修订行',
    forkInitialValueText: '子对话 conv 11 首次调用 tx.doc() 时才运行 initial() 创建全新文档实例世代。',
    forkInitialRuleNote: '适用于每分支独立计数或沙箱状态（如 pi.live / pi.inbox / pi.usage / pi.provider）。',
    forkCurrentDocId: 'id 13 · 单个新 base @ seq 7',
    formatKeepStoredVersion: (version) => `保留已存 version ${version}`,
    forkCurrentRuleNote: '复制父对话当前最新值（seq 6）；执行分叉的同一次提交严禁同时修改父对话的 current 策略文档。',
    forkAsOfMissingDocId: '无文档（seq 1 时父文档尚不存在）',
    forkAsOfMissingValueText: '在 seq 1 分叉时父对话尚无此文档，子对话首次 tx.doc() 时运行 initial()。',
    forkAsOfMissingRuleNote: 'asOf 按分叉条目时刻的历史状态复制。',
    forkAsOfDocId: 'id 12 · 单个新 base @ seq 7',
    forkAsOfVersionNote: '保留分叉时刻已存 version 1（子对话首次用 v2 读取时懒迁移）',
    formatForkAsOfRuleNote: (entryLabel, seq) =>
      `复制父对话在 ${entryLabel} (seq ${seq}) 时的历史值，适合计划文档与内置 pi.agent。`,
    invariant: {
      title: '语义永久性与懒迁移不变量：',
      sep: '、',
      sepLast: '、',
      part1: ' 一经存储即不可更改（篡改语义会抛 ',
      part2: '）；仅值结构可通过提升 ',
      part3: ' 与 ',
      part4: ' 演进——',
      part5: ' 按需迁移不写库，首次写入落盘新版本 ',
      part6: ' 后，旧版本 token 将因 ',
      part7: ' 被拒绝。',
    },
  },
  ja: {
    historyPolicyLabel: '履歴ポリシー (history)',
    historyPolicyAria: 'ドキュメント履歴ポリシー history',
    historyLatest: 'latest（最新のみ）',
    historyRewindable: 'rewindable（巻き戻し可）',
    forkPolicyLabel: 'フォークポリシー (fork)',
    forkPolicyAria: 'フォーク複製ポリシー fork',
    checkpointPolicyLabel: 'チェックポイントポリシー (checkpointWhen)',
    checkpointPolicyAria: 'チェックポイント判定ポリシー checkpointWhen',
    checkpointOff: 'オフ',
    checkpointEvery2: '2 delta ごと',
    checkpointIdle: 'アイドル時',
    migrateSwitchLabel: 'v1→v2 遅延マイグレーションを発火',
    cursorLabel: 'Fork / snapshotAsOf(E) 時間カーソル（SEQ 1–6）',
    cursorSliderAria: 'Fork と snapshotAsOf のカーソル seq',
    cursorThumbAria: 'ドラッグして Fork と snapshotAsOf のカーソル seq を移動',
    formatCursorSeq: (seq) => `seq ${seq} · ${JA_HISTORY_POINTS[seq - 1]?.entryLabel ?? ''}`,
    compilerNotice:
      'コンパイラ制約：fork: "asOf" は history: "rewindable" との組み合わせのみ許可されるため、自動的に "current" へ切り替えました。',
    noCheckpointTitle: '⚠️ チェックポイントなしでは上限なし：',
    noCheckpointBeforeCode: '',
    noCheckpointAfterCode:
      ' を省略すると、作成時（seq 2）に base が 1 回書かれるだけで以降は常に delta のみが追記されます。ストレージが自動で base を生成することはないため、読み取り時のリプレイ連鎖と占有容量がドキュメント寿命とともに際限なく増大します！',
    semanticsBadges: {
      latestCurrent: '組合せ #2 · conv / latest / current（下書き・レビュー）',
      latestInitial: '組合せ #3 · conv / latest / initial（pi.live / pi.inbox / pi.usage / pi.provider）',
      rewindableAsOf: '組合せ #4 · conv / rewindable / asOf（pi.agent / app.plan）',
      rewindableCurrent: '組合せ #5 · conv / rewindable / current',
      rewindableInitial: '組合せ #6 · conv / rewindable / initial',
    },
    historyPoints: JA_HISTORY_POINTS,
    reasonFirstBase: '初回 tx.doc() は必ず base を書き込む',
    reasonCheckpointEvery2: 'checkpointWhen(deltasSinceBase >= 2) → true',
    reasonCheckpointIdle: 'checkpointWhen(アイドル静止) → true',
    formatReasonChordDelta: (deltasSinceBase) => `Chord 差分（deltasSinceBase: ${deltasSinceBase}）`,
    v2FirstWriteLabel: 'v2 初回書き込み',
    reasonMigrationV2Base: 'version 1 → 2 の初回書き込みで v2 base の永続化を強制',
    formatRevisionsTableHeading: (isRewindable) =>
      isRewindable
        ? 'document_revisions テーブル（ID 4 · app.todos）'
        : 'document_revisions テーブル（ID 5 · latest ドキュメント）',
    formatRetainedChip: (count) => `${count} 行を保持`,
    formatPrunedChip: (count) => `${count} 行を削除済み`,
    v2WrittenChip: 'v2 base 書き込み済み · 旧 v1 トークンは利用不可',
    revisionsListAria: 'document_revisions 保存レコード一覧',
    colContent: '保存内容（Chord 操作 / 完全な JSON）',
    colStatus: '状態',
    statusPruned: '削除済み',
    statusRetained: '保持',
    formatSnapshotHeading: (entryLabel) => `snapshotAsOf(${entryLabel}) リプレイ経路`,
    formatHopsBadge: (count) => `${count} ステップ再生`,
    throwsErrorBadge: '例外を送出',
    snapshotNotCreatedPath:
      'seq 1 時点でドキュメント未作成 → snapshotAsOf() は undefined を返す（読み取りでは作成しない）',
    snapshotLatestErrorDetail:
      'latest ポリシーは最新の base とそれ以降の差分のみを保持します。新しい base を書き込むと古いリビジョンは 3 種すべてのストレージバックエンドから削除されます。',
    formatReplayPathMigrated: (pathText) =>
      `リプレイ連鎖：${pathText}（v1 レコードを v2 トークンの migrate() でオンデマンド変換、書き込みなし）`,
    formatReplayPath: (pathText, rowCount) => `リプレイ連鎖：${pathText}（合計 ${rowCount} 行を読み取り）`,
    formatForkChildHeading: (seq) => `フォーク先の子会話 conv 11 の新 base（fork @ seq ${seq}）`,
    forkInitialDocId: 'ドキュメントなし（not copied）',
    forkNoRowsCopied: 'リビジョン行は一切複製しない',
    forkInitialValueText:
      '子会話 conv 11 が初めて tx.doc() を呼び出したときに initial() を実行し、新しいドキュメント世代を作成します。',
    forkInitialRuleNote:
      'ブランチごとの独立カウンタやサンドボックス状態（pi.live / pi.inbox / pi.usage / pi.provider など）に適しています。',
    forkCurrentDocId: 'id 13 · 単一の新 base @ seq 7',
    formatKeepStoredVersion: (version) => `保存済み version ${version} を保持`,
    forkCurrentRuleNote:
      '親会話の現在の最新値（seq 6）を複製します。フォークを実行する同一コミット内で親の current ポリシードキュメントを同時変更することは禁止されています。',
    forkAsOfMissingDocId: 'ドキュメントなし（seq 1 時点で親ドキュメント未存在）',
    forkAsOfMissingValueText:
      'seq 1 でのフォーク時点で親会話にこのドキュメントが存在しないため、子会話は初回 tx.doc() 時に initial() を実行します。',
    forkAsOfMissingRuleNote: 'asOf はフォーク対象エントリ時点の履歴状態を複製します。',
    forkAsOfDocId: 'id 12 · 単一の新 base @ seq 7',
    forkAsOfVersionNote:
      'フォーク時点に保存されていた version 1 を保持（子会話が初めて v2 で読み取る際に遅延マイグレーション）',
    formatForkAsOfRuleNote: (entryLabel, seq) =>
      `親会話の ${entryLabel} (seq ${seq}) 時点の履歴値を複製します。計画ドキュメントや組み込みの pi.agent に適しています。`,
    invariant: {
      title: 'セマンティクス不変性と遅延マイグレーションの不変条件：',
      sep: '・',
      sepLast: '・',
      part1: ' は一度保存すると変更できません（定義を変更すると ',
      part2: ' を送出します）。値の構造だけが ',
      part3: ' の引き上げと ',
      part4: ' によって進化でき、',
      part5: ' は読み取り時にオンデマンドで変換してストレージへは書き込まず、初回書き込みで新バージョンの ',
      part6: ' が永続化された後は、旧バージョンのトークンが ',
      part7: ' で拒否されます。',
    },
  },
  ko: {
    historyPolicyLabel: '이력 정책 (history)',
    historyPolicyAria: '문서 이력 정책 history',
    historyLatest: 'latest (최신만 유지)',
    historyRewindable: 'rewindable (시점 되감기)',
    forkPolicyLabel: '포크 정책 (fork)',
    forkPolicyAria: '포크 복사 정책 fork',
    checkpointPolicyLabel: '체크포인트 정책 (checkpointWhen)',
    checkpointPolicyAria: '체크포인트 판정 정책 checkpointWhen',
    checkpointOff: '끄기',
    checkpointEvery2: 'delta 2개마다',
    checkpointIdle: '유휴 시',
    migrateSwitchLabel: 'v1→v2 지연 마이그레이션 트리거',
    cursorLabel: 'Fork / snapshotAsOf(E) 시점 커서 (SEQ 1–6)',
    cursorSliderAria: 'Fork 및 snapshotAsOf 커서 seq',
    cursorThumbAria: '드래그하여 Fork 및 snapshotAsOf 커서 seq 이동',
    formatCursorSeq: (seq) => `seq ${seq} · ${KO_HISTORY_POINTS[seq - 1]?.entryLabel ?? ''}`,
    compilerNotice:
      '컴파일러 제약: fork: "asOf"는 history: "rewindable"과만 조합할 수 있어 자동으로 "current"로 전환되었습니다.',
    noCheckpointTitle: '⚠️ 체크포인트가 없으면 상한도 없습니다: ',
    noCheckpointBeforeCode: '',
    noCheckpointAfterCode:
      '을 제공하지 않으면 생성 시점(seq 2)에 base가 한 번 기록된 뒤 이후에는 영구히 delta만 기록됩니다. 스토리지가 자동으로 base를 생성하지 않으므로 읽기 리플레이 체인과 저장 공간이 문서 수명에 따라 무한히 증가합니다!',
    semanticsBadges: {
      latestCurrent: '조합 #2 · conv / latest / current (초안, 리뷰)',
      latestInitial: '조합 #3 · conv / latest / initial (pi.live / pi.inbox / pi.usage / pi.provider)',
      rewindableAsOf: '조합 #4 · conv / rewindable / asOf (pi.agent / app.plan)',
      rewindableCurrent: '조합 #5 · conv / rewindable / current',
      rewindableInitial: '조합 #6 · conv / rewindable / initial',
    },
    historyPoints: KO_HISTORY_POINTS,
    reasonFirstBase: '최초 tx.doc()는 반드시 base 기록',
    reasonCheckpointEvery2: 'checkpointWhen(deltasSinceBase >= 2) → true',
    reasonCheckpointIdle: 'checkpointWhen(유휴 정지) → true',
    formatReasonChordDelta: (deltasSinceBase) => `Chord 델타 (deltasSinceBase: ${deltasSinceBase})`,
    v2FirstWriteLabel: 'v2 첫 쓰기',
    reasonMigrationV2Base: 'version 1 → 2 첫 쓰기 시 v2 base 영속화 강제',
    formatRevisionsTableHeading: (isRewindable) =>
      isRewindable ? 'document_revisions 테이블 (ID 4 · app.todos)' : 'document_revisions 테이블 (ID 5 · latest 문서)',
    formatRetainedChip: (count) => `${count}행 보존`,
    formatPrunedChip: (count) => `${count}행 정리됨`,
    v2WrittenChip: 'v2 base 기록됨 · 구 v1 토큰 열기 불가',
    revisionsListAria: 'document_revisions 저장 레코드 목록',
    colContent: '저장 내용 (Chord 연산 / 전체 JSON)',
    colStatus: '상태',
    statusPruned: '정리 삭제됨',
    statusRetained: '보존',
    formatSnapshotHeading: (entryLabel) => `snapshotAsOf(${entryLabel}) 리플레이 경로`,
    formatHopsBadge: (count) => `${count}단계 리플레이`,
    throwsErrorBadge: '예외 발생',
    snapshotNotCreatedPath:
      'seq 1 시점에 문서가 아직 생성되지 않음 → snapshotAsOf()는 undefined를 반환 (읽기는 절대 생성하지 않음)',
    snapshotLatestErrorDetail:
      'latest 정책은 최신 base와 그 이후의 델타만 유지합니다. 새 base를 기록할 때 이전 리비전은 세 가지 스토리지 백엔드 모두에서 삭제됩니다.',
    formatReplayPathMigrated: (pathText) =>
      `리플레이 체인: ${pathText} (v1 레코드를 v2 토큰의 migrate()로 즉시 마이그레이션, 저장소 기록 없음)`,
    formatReplayPath: (pathText, rowCount) => `리플레이 체인: ${pathText} (총 ${rowCount}행 읽기)`,
    formatForkChildHeading: (seq) => `포크된 자식 대화 conv 11의 새 base (fork @ seq ${seq})`,
    forkInitialDocId: '문서 없음 (not copied)',
    forkNoRowsCopied: '리비전 행을 복사하지 않음',
    forkInitialValueText:
      '자식 대화 conv 11이 처음으로 tx.doc()를 호출할 때 initial()을 실행해 완전히 새로운 문서 인스턴스 세대를 생성합니다.',
    forkInitialRuleNote:
      '브랜치별 독립 카운터나 샌드박스 상태(예: pi.live / pi.inbox / pi.usage / pi.provider)에 적합합니다.',
    forkCurrentDocId: 'id 13 · 단일 새 base @ seq 7',
    formatKeepStoredVersion: (version) => `저장된 version ${version} 유지`,
    forkCurrentRuleNote:
      '부모 대화의 현재 최신 값(seq 6)을 복사합니다. 포크를 수행하는 동일한 커밋에서 부모 대화의 current 정책 문서를 동시에 수정하는 것은 금지됩니다.',
    forkAsOfMissingDocId: '문서 없음 (seq 1 시점에 부모 문서 미존재)',
    forkAsOfMissingValueText:
      'seq 1에서 포크할 때 부모 대화에 이 문서가 없었으므로 자식 대화는 첫 tx.doc() 호출 시 initial()을 실행합니다.',
    forkAsOfMissingRuleNote: 'asOf는 포크 대상 엔트리 시점의 이력 상태를 기준으로 복사합니다.',
    forkAsOfDocId: 'id 12 · 단일 새 base @ seq 7',
    forkAsOfVersionNote:
      '포크 시점에 저장된 version 1 유지 (자식 대화가 v2로 처음 읽을 때 지연 마이그레이션)',
    formatForkAsOfRuleNote: (entryLabel, seq) =>
      `부모 대화의 ${entryLabel} (seq ${seq}) 시점 이력 값을 복사하며, 계획 문서와 내장 pi.agent에 적합합니다.`,
    invariant: {
      title: '시맨틱 불변성 및 지연 마이그레이션 불변식: ',
      sep: ', ',
      sepLast: ', ',
      part1: '는 한 번 저장되면 변경할 수 없습니다(시맨틱을 바꾸면 ',
      part2: ' 오류가 발생합니다). 값 스키마만 ',
      part3: ' 상향과 ',
      part4: '로 진화할 수 있으며, ',
      part5: ' 호출은 읽기 시점에 저장소 기록 없이 즉시 변환하고, 첫 쓰기가 새 버전의 ',
      part6: '를 영속화하면 구버전 토큰은 ',
      part7: ' 오류로 거부됩니다.',
    },
  },
}
