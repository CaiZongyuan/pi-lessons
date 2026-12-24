import type { SiteLocale } from '../../lib/i18n'

export type CrashPresetId =
  | 'mid-sidecar'
  | 'before-marker'
  | 'torn-marker'
  | 'before-gc'
  | 'power-reorder'

export interface DurableJsonlCrashLabCopy {
  readonly crashPointLabel: string
  readonly presetToolbarAria: string
  readonly presetLabels: Record<CrashPresetId, string>
  readonly fsyncToggleLabel: string
  readonly fsyncToggleAria: string
  readonly reopenButton: string
  readonly backToCrashButton: string
  readonly ramCardHeading: string
  readonly statusOpenFailed: string
  readonly statusOpenRecovered: string
  readonly statusBeforeCrash: string
  readonly ramSummaryReopenCorrupt: string
  readonly ramSummaryReopenOk: string
  readonly ramSummaryBeforeGc: string
  readonly ramSummaryPowerReorderNoFsync: string
  readonly ramSummaryPowerReorderFsync: string
  readonly ramSummaryDefault: string
  readonly publishStepTexts: readonly [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ]
  readonly crashBoundaryFsyncOn: string
  readonly crashBoundaryFsyncOff: string
  readonly gcDeletedBadge: string
  readonly formatLineCount: (count: number) => string
  readonly deletedBoxText: string
  readonly notes: {
    readonly tornNoNewline: string
    readonly unconfirmedNoMarker: string
    readonly tornMarkerNoNewline: string
    readonly tornMarkerUnconfirmed: string
    readonly committedDurable: string
    readonly supersededByBase: string
    readonly latestBase: string
    readonly taskTerminalPendingDelete: string
    readonly markerReorderedAhead: string
    readonly danglingPointer: string
    readonly flushedNoMarker: string
    readonly gcRewrittenBaseOnly: string
  }
  readonly lostLines: {
    readonly docLost: string
    readonly taskLost: string
  }
  readonly outcomes: {
    readonly beforePowerReorderNoFsync: string
    readonly beforePowerReorderFsync: string
    readonly beforeGc: string
    readonly beforeDefault: string
    readonly afterCorrupt: string
    readonly afterBeforeGc: string
    readonly afterClean: string
  }
}

export const DURABLE_JSONL_CRASH_COPY: Record<SiteLocale, DurableJsonlCrashLabCopy> = {
  en: {
    crashPointLabel: 'Crash Point',
    presetToolbarAria: 'JSONL crash injection point toolbar',
    presetLabels: {
      'mid-sidecar': '1. Mid-sidecar write',
      'before-marker': '2. Sidecar done · before marker',
      'torn-marker': '3. Torn marker (no \\n)',
      'before-gc': '4. After marker · before GC',
      'power-reorder': '5. Power-loss reorder flush',
    },
    fsyncToggleLabel: 'Enable fsync durability barrier',
    fsyncToggleAria: 'Enable fsync durability barrier',
    reopenButton: '↻ Reopen Directory',
    backToCrashButton: 'Back to Crash Moment',
    ramCardHeading: 'Volatile Memory / OS Page Cache (RAM · wiped on crash)',
    statusOpenFailed: 'OPEN failed: JsonlCorruptionError',
    statusOpenRecovered: 'OPEN recovered',
    statusBeforeCrash: 'Pre-crash state',
    ramSummaryReopenCorrupt:
      'New process starting: JsonlStorage.open() detected missing committed pointers, aborted open, and threw JsonlCorruptionError.',
    ramSummaryReopenOk:
      'New process rebuilt its in-memory index: only records validated by a main.jsonl marker on disk were loaded.',
    ramSummaryBeforeGc:
      'In-memory state already published seq 6 (doc 2 new base {"n":3}, task 12 terminal); crashed right before post-publish GC.',
    ramSummaryPowerReorderNoFsync:
      'Both sidecar writes and the main marker sit in the OS page cache (fsync: false); on power loss, the disk controller flushed the main marker out of order while the sidecar pages were lost!',
    ramSummaryPowerReorderFsync:
      'fsync: true forces step 2 to flush sidecar files to media before appending the main marker; power loss can at most drop an unflushed main marker, never reorder it ahead.',
    ramSummaryDefault:
      'Pending in-memory commit seq 6: update doc-2 to {"n":3} and advance task-12 to the effect phase (RAM is wiped on crash).',
    publishStepTexts: [
      'appendFile sidecar',
      'flushFile sidecar',
      'appendFile main marker',
      'prepared.apply() publish',
      'flushFile main marker',
      'Write .reclaim / delete task sidecar',
      'flushFile .reclaim',
      'renameFile replace sidecar',
    ],
    crashBoundaryFsyncOn: '⚡ Crash / Power-Loss Boundary (fsync: true · sidecars flushed first)',
    crashBoundaryFsyncOff:
      '⚡ Crash / Power-Loss Boundary (fsync: false · page-cache reordering allowed)',
    gcDeletedBadge: 'Deleted by GC',
    formatLineCount: (count) => `${count} ${count === 1 ? 'line' : 'lines'}`,
    deletedBoxText:
      'Task is already terminal; reopen finished GC and deleted the leftover sidecar file.',
    notes: {
      tornNoNewline: 'Partial line (no \\n)',
      unconfirmedNoMarker: 'Unconfirmed (no marker)',
      tornMarkerNoNewline: 'Partial line (no \\n)',
      tornMarkerUnconfirmed: 'Torn marker → unconfirmed',
      committedDurable: 'Fully persisted & published',
      supersededByBase: 'Superseded by new base · pending GC',
      latestBase: 'Latest base',
      taskTerminalPendingDelete: 'Task terminal · file pending deletion',
      markerReorderedAhead: 'Marker flushed out of order!',
      danglingPointer: 'Dangling pointer',
      flushedNoMarker: 'Flushed, no marker yet',
      gcRewrittenBaseOnly: 'GC rewrite done · base only',
    },
    lostLines: {
      docLost: '⛔ [Expected seq 6 · ord 0, lost in page cache on power loss]',
      taskLost: '⛔ [Expected seq 6 · ord 1, lost in page cache on power loss]',
    },
    outcomes: {
      beforePowerReorderNoFsync:
        'Power-loss scene (fsync: false): main.jsonl flushed the seq 6 marker out of order, while the corresponding sidecar lines were lost. Click "↻ Reopen Directory" to inspect the recovery result.',
      beforePowerReorderFsync:
        'Power-loss scene (fsync: true): step 2 flushed sidecars first, and power failed before the marker hit disk—never producing "marker without sidecar" corruption. Click "↻ Reopen Directory" to truncate the unconfirmed tail.',
      beforeGc:
        'Crash scene (after marker, before GC removes sidecars): seq 6 is fully published; only reclamation was interrupted, leaving old base/delta rows and the completed task-12.jsonl.',
      beforeDefault:
        'Crash scene: seq 6 has not yet formed a complete marker line in main.jsonl. Click "↻ Reopen Directory" to run truncation recovery.',
      afterCorrupt:
        'Threw JsonlCorruptionError: main.jsonl confirmed (seq 6, ord 0/1), but the matching sidecar records are missing! Per spec §13 there is no auto-repair—enable fsync: true to prevent power-loss reordering or restore from backup.',
      afterBeforeGc:
        'JsonlStorage.open() recovery complete: seq 6 preserved (doc 2 → {"n":3}, task 12 → terminal completed); interrupted GC completed automatically by rewriting doc-2.jsonl to the new base only and deleting leftover task-12.jsonl.',
      afterClean:
        'JsonlStorage.open() clean recovery: truncated partial lines without \\n and all unconfirmed sidecar tails. Storage rolled back to seq 5 (doc 2 → {"n":2}, task 12 → running · intent, reset to pending on Harness reopen); the next commit will reuse seq 6!',
    },
  },
  'zh-CN': {
    crashPointLabel: '崩溃位点',
    presetToolbarAria: 'JSONL 崩溃注入位点选择栏',
    presetLabels: {
      'mid-sidecar': '1. 边车写入中途',
      'before-marker': '2. 边车写完·marker 前',
      'torn-marker': '3. marker 半行无换行',
      'before-gc': '4. marker 后·GC 删边车前',
      'power-reorder': '5. 断电乱序刷盘',
    },
    fsyncToggleLabel: '启用 fsync 刷盘保障',
    fsyncToggleAria: '启用 fsync 刷盘保障',
    reopenButton: '↻ 重新打开目录',
    backToCrashButton: '返回崩溃瞬间',
    ramCardHeading: '易失内存 / OS 页缓存（RAM · 崩溃瞬间归零）',
    statusOpenFailed: 'OPEN 失败：JsonlCorruptionError',
    statusOpenRecovered: 'OPEN 已恢复',
    statusBeforeCrash: '崩溃前现场',
    ramSummaryReopenCorrupt:
      '新进程启动中：JsonlStorage.open() 检测到已确认指针缺失，中止打开并抛出 JsonlCorruptionError。',
    ramSummaryReopenOk:
      '新进程已重建内存索引：仅加载磁盘上通过 marker 校验的记录。',
    ramSummaryBeforeGc:
      '进程内存已发布 seq 6（doc 2 新基值 {"n":3}，task 12 terminal）；正准备执行发布后 GC 时遭遇崩溃。',
    ramSummaryPowerReorderNoFsync:
      'OS 页缓存（fsync: false）中同时挂着旁文件与 main 标记；断电时磁盘控制器将 main 标记乱序先刷盘，旁文件页丢失！',
    ramSummaryPowerReorderFsync:
      'fsync: true 强制第 2 步先将旁文件 flush 到介质，再追加 main 标记；断电最多丢失未落盘的 main 标记，绝不会乱序。',
    ramSummaryDefault:
      '进程内存待发布提交 seq 6：将 doc-2 更新为 {"n":3}、将 task-12 推进至 effect 阶段（崩溃后 RAM 归零）。',
    publishStepTexts: [
      'appendFile 旁文件',
      'flushFile 旁文件',
      'appendFile main 标记',
      'prepared.apply() 发布',
      'flushFile main 标记',
      '写 .reclaim / 删任务旁文件',
      'flushFile .reclaim',
      'renameFile 替换旁文件',
    ],
    crashBoundaryFsyncOn: '⚡ 崩溃 / 断电边界（fsync: true · 旁文件先落盘）',
    crashBoundaryFsyncOff: '⚡ 崩溃 / 断电边界（fsync: false · 允许页缓存乱序）',
    gcDeletedBadge: 'GC 已删除',
    formatLineCount: (count) => `${count} 行`,
    deletedBoxText: '任务已 terminal，reopen 补完 GC 并删除残余旁文件。',
    notes: {
      tornNoNewline: '无 \\n 半行',
      unconfirmedNoMarker: '无 marker 确认',
      tornMarkerNoNewline: '半行无 \\n',
      tornMarkerUnconfirmed: 'marker 残缺 → 未确认',
      committedDurable: '已完整落盘发布',
      supersededByBase: '已被新基值取代 · 待 GC',
      latestBase: '最新基值',
      taskTerminalPendingDelete: '任务已 terminal · 整文件待删',
      markerReorderedAhead: 'marker 乱序先落盘！',
      danglingPointer: '指针悬空',
      flushedNoMarker: '已 flush 但无 marker',
      gcRewrittenBaseOnly: 'GC 重写完成 · 仅留基值',
    },
    lostLines: {
      docLost: '⛔ [期望 seq 6 · ord 0，断电丢失在页缓存]',
      taskLost: '⛔ [期望 seq 6 · ord 1，断电丢失在页缓存]',
    },
    outcomes: {
      beforePowerReorderNoFsync:
        '断电现场（fsync: false）：main.jsonl 的 seq 6 marker 乱序先落盘，但对应旁文件行丢失。点击「↻ 重新打开目录」查看恢复结果。',
      beforePowerReorderFsync:
        '断电现场（fsync: true）：第 2 步先刷盘旁文件，marker 尚未落盘便断电，绝不会出现“有 marker 无旁文件”的损坏。点击「↻ 重新打开目录」截去未确认尾部。',
      beforeGc:
        '崩溃现场（marker 后、GC 删边车前）：seq 6 已完整发布；仅回收未完成，残留旧基值行与已完成任务的 task-12.jsonl。',
      beforeDefault:
        '崩溃现场：seq 6 尚未在 main.jsonl 形成完整标记行。点击「↻ 重新打开目录」执行截断恢复。',
      afterCorrupt:
        '抛出 JsonlCorruptionError：main.jsonl 确认了 (seq 6, ord 0/1)，但旁文件对应记录缺失！spec §13 规定无自动修复机制，必须启用 fsync: true 防止断电乱序或从备份恢复。',
      afterBeforeGc:
        'JsonlStorage.open() 恢复完成：seq 6 保留（doc 2 → {"n":3}，task 12 → terminal completed）；自动补完中断的 GC：重写 doc-2.jsonl 仅留新基值并删除残留 task-12.jsonl。',
      afterClean:
        'JsonlStorage.open() 干净恢复：截去无换行半行与全部未确认旁文件尾部。存储回退到 seq 5（doc 2 → {"n":2}，task 12 → running · intent，Harness 重开后置为 pending）；下一次提交将复用 seq 6！',
    },
  },
  ja: {
    crashPointLabel: 'クラッシュ位置',
    presetToolbarAria: 'JSONL クラッシュ注入ポイント選択バー',
    presetLabels: {
      'mid-sidecar': '1. サイドカー書き込み途中',
      'before-marker': '2. サイドカー完了 · marker 前',
      'torn-marker': '3. marker 不完全行（改行なし）',
      'before-gc': '4. marker 後 · GC 削除前',
      'power-reorder': '5. 電源断で順序逆転フラッシュ',
    },
    fsyncToggleLabel: 'fsync 永続化バリアを有効化',
    fsyncToggleAria: 'fsync 永続化バリアを有効化',
    reopenButton: '↻ ディレクトリを再オープン',
    backToCrashButton: 'クラッシュ直前に戻る',
    ramCardHeading: '揮発性メモリ / OS ページキャッシュ（RAM · クラッシュ時に消失）',
    statusOpenFailed: 'OPEN 失敗：JsonlCorruptionError',
    statusOpenRecovered: 'OPEN 復旧完了',
    statusBeforeCrash: 'クラッシュ直前',
    ramSummaryReopenCorrupt:
      '新プロセス起動中：JsonlStorage.open() が確定済みポインタの欠損を検出し、オープンを中止して JsonlCorruptionError を送出しました。',
    ramSummaryReopenOk:
      '新プロセスがメモリ索引を再構築しました：ディスク上で marker 検証を通過したレコードのみを読み込んでいます。',
    ramSummaryBeforeGc:
      'プロセスメモリはすでに seq 6 を公開済み（doc 2 の新ベース {"n":3}、task 12 は terminal）。公開後 GC を実行する直前でクラッシュしました。',
    ramSummaryPowerReorderNoFsync:
      'OS ページキャッシュ（fsync: false）上にサイドカーと main マーカーの両方が滞留しており、電源断時にディスクコントローラが main マーカーを先に順序逆転フラッシュしてサイドカーのページが失われました！',
    ramSummaryPowerReorderFsync:
      'fsync: true はステップ 2 でサイドカーを先にストレージ媒体へ flush してから main マーカーを追記します。電源断で失われるのは未反映の main マーカーだけで、順序逆転は起きません。',
    ramSummaryDefault:
      'プロセスメモリ上の未公開コミット seq 6：doc-2 を {"n":3} に更新し、task-12 を effect フェーズへ進行中（クラッシュ後に RAM は消失）。',
    publishStepTexts: [
      'appendFile サイドカー',
      'flushFile サイドカー',
      'appendFile main マーカー',
      'prepared.apply() 公開',
      'flushFile main マーカー',
      '.reclaim 書き込み / タスク削除',
      'flushFile .reclaim',
      'renameFile サイドカー置換',
    ],
    crashBoundaryFsyncOn: '⚡ クラッシュ / 電源断境界（fsync: true · サイドカーを先に永続化）',
    crashBoundaryFsyncOff:
      '⚡ クラッシュ / 電源断境界（fsync: false · ページキャッシュの順序逆転を許容）',
    gcDeletedBadge: 'GC で削除済み',
    formatLineCount: (count) => `${count} 行`,
    deletedBoxText:
      'タスクはすでに terminal のため、reopen 時に GC を補完して残存サイドカーファイルを削除しました。',
    notes: {
      tornNoNewline: '\\n なしの途中行',
      unconfirmedNoMarker: 'marker なし（未確定）',
      tornMarkerNoNewline: '途中行（\\n なし）',
      tornMarkerUnconfirmed: 'marker 破損 → 未確定',
      committedDurable: '完全に永続化・公開済み',
      supersededByBase: '新ベースで置換済み · GC 待ち',
      latestBase: '最新ベース',
      taskTerminalPendingDelete: 'タスクは terminal · ファイル削除待ち',
      markerReorderedAhead: 'marker が順序逆転で先に永続化！',
      danglingPointer: 'ダングリングポインタ',
      flushedNoMarker: 'flush 済み・marker なし',
      gcRewrittenBaseOnly: 'GC 書き換え完了 · ベースのみ',
    },
    lostLines: {
      docLost: '⛔ [期待 seq 6 · ord 0、電源断でページキャッシュから消失]',
      taskLost: '⛔ [期待 seq 6 · ord 1、電源断でページキャッシュから消失]',
    },
    outcomes: {
      beforePowerReorderNoFsync:
        '電源断直後（fsync: false）：main.jsonl の seq 6 marker が順序逆転で先に永続化され、対応するサイドカー行が失われました。「↻ ディレクトリを再オープン」をクリックして復旧結果を確認してください。',
      beforePowerReorderFsync:
        '電源断直後（fsync: true）：ステップ 2 でサイドカーを先にフラッシュし、marker が書き込まれる前に電源断したため「marker だけありサイドカーがない」破損は起きません。「↻ ディレクトリを再オープン」で未確定の末尾を切り捨てます。',
      beforeGc:
        'クラッシュ直後（marker 後・GC によるサイドカー削除前）：seq 6 は完全に公開済みです。回収だけが未完了で、古いベース行と完了済みタスクの task-12.jsonl が残存しています。',
      beforeDefault:
        'クラッシュ直後：seq 6 はまだ main.jsonl に完全なマーカー行を形成していません。「↻ ディレクトリを再オープン」をクリックして切り捨て復旧を実行してください。',
      afterCorrupt:
        'JsonlCorruptionError を送出：main.jsonl は (seq 6, ord 0/1) を確定していますが、対応するサイドカーレコードが欠損しています！spec §13 により自動修復機構はないため、fsync: true を有効にして順序逆転を防ぐか、バックアップから復元する必要があります。',
      afterBeforeGc:
        'JsonlStorage.open() 復旧完了：seq 6 を保持（doc 2 → {"n":3}、task 12 → terminal completed）し、中断された GC を自動補完して doc-2.jsonl を新ベースのみに書き換え、残存していた task-12.jsonl を削除しました。',
      afterClean:
        'JsonlStorage.open() クリーン復旧：改行なしの途中行と未確定のサイドカー末尾をすべて切り捨てました。ストレージは seq 5 へロールバックされ（doc 2 → {"n":2}、task 12 → running · intent、Harness 再起動後は pending）、次のコミットは seq 6 を再利用します！',
    },
  },
  ko: {
    crashPointLabel: '크래시 지점',
    presetToolbarAria: 'JSONL 크래시 주입 지점 선택 툴바',
    presetLabels: {
      'mid-sidecar': '1. 사이드카 기록 도중',
      'before-marker': '2. 사이드카 완료 · marker 전',
      'torn-marker': '3. 개행 없는 잘린 marker',
      'before-gc': '4. marker 후 · GC 삭제 전',
      'power-reorder': '5. 정전 순서 역전 플러시',
    },
    fsyncToggleLabel: 'fsync 플러시 보장 활성화',
    fsyncToggleAria: 'fsync 플러시 보장 활성화',
    reopenButton: '↻ 디렉터리 다시 열기',
    backToCrashButton: '크래시 시점으로 돌아가기',
    ramCardHeading: '휘발성 메모리 / OS 페이지 캐시 (RAM · 크래시 시 초기화)',
    statusOpenFailed: 'OPEN 실패: JsonlCorruptionError',
    statusOpenRecovered: 'OPEN 복구 완료',
    statusBeforeCrash: '크래시 직전 상태',
    ramSummaryReopenCorrupt:
      '새 프로세스 시작 중: JsonlStorage.open()이 확정된 포인터 누락을 감지해 열기를 중단하고 JsonlCorruptionError를 던졌습니다.',
    ramSummaryReopenOk:
      '새 프로세스가 메모리 인덱스를 재구성했습니다: 디스크에서 marker 검증을 통과한 레코드만 로드했습니다.',
    ramSummaryBeforeGc:
      '프로세스 메모리에 이미 seq 6이 발행되었습니다(doc 2 새 베이스 {"n":3}, task 12 terminal). 발행 후 GC를 실행하려던 직전에 크래시가 발생했습니다.',
    ramSummaryPowerReorderNoFsync:
      'OS 페이지 캐시(fsync: false)에 사이드카와 main 마커가 함께 머물러 있었고, 정전 시 디스크 컨트롤러가 main 마커를 순서 역전해 먼저 플러시하면서 사이드카 페이지가 유실되었습니다!',
    ramSummaryPowerReorderFsync:
      'fsync: true는 2단계에서 사이드카 파일을 먼저 매체에 flush한 뒤 main 마커를 추가하도록 강제합니다. 정전이 나도 미반영 main 마커만 유실될 뿐 순서 역전은 절대 일어나지 않습니다.',
    ramSummaryDefault:
      '프로세스 메모리에서 발행 대기 중인 커밋 seq 6: doc-2를 {"n":3}으로 갱신하고 task-12를 effect 단계로 진행 중입니다(크래시 후 RAM 초기화).',
    publishStepTexts: [
      'appendFile 사이드카',
      'flushFile 사이드카',
      'appendFile main 마커',
      'prepared.apply() 발행',
      'flushFile main 마커',
      '.reclaim 기록 / 태스크 사이드카 삭제',
      'flushFile .reclaim',
      'renameFile 사이드카 교체',
    ],
    crashBoundaryFsyncOn: '⚡ 크래시 / 정전 경계 (fsync: true · 사이드카 먼저 디스크 반영)',
    crashBoundaryFsyncOff: '⚡ 크래시 / 정전 경계 (fsync: false · 페이지 캐시 순서 역전 허용)',
    gcDeletedBadge: 'GC 삭제됨',
    formatLineCount: (count) => `${count}줄`,
    deletedBoxText:
      '태스크가 이미 terminal 상태이므로 reopen 시 GC를 마무리하고 잔여 사이드카 파일을 삭제했습니다.',
    notes: {
      tornNoNewline: '\\n 없는 잘린 행',
      unconfirmedNoMarker: 'marker 확정 없음',
      tornMarkerNoNewline: '잘린 행 (\\n 없음)',
      tornMarkerUnconfirmed: 'marker 손상 → 미확정',
      committedDurable: '완전히 디스크 반영·발행됨',
      supersededByBase: '새 베이스로 대체됨 · GC 대기',
      latestBase: '최신 베이스',
      taskTerminalPendingDelete: '태스크 terminal · 파일 전체 삭제 대기',
      markerReorderedAhead: 'marker 순서 역전 선반영!',
      danglingPointer: '댕글링 포인터',
      flushedNoMarker: 'flush 완료 · marker 없음',
      gcRewrittenBaseOnly: 'GC 재작성 완료 · 베이스만 유지',
    },
    lostLines: {
      docLost: '⛔ [기대 seq 6 · ord 0, 정전으로 페이지 캐시에서 유실]',
      taskLost: '⛔ [기대 seq 6 · ord 1, 정전으로 페이지 캐시에서 유실]',
    },
    outcomes: {
      beforePowerReorderNoFsync:
        '정전 현장(fsync: false): main.jsonl의 seq 6 marker가 순서 역전으로 먼저 디스크에 반영되었지만 대응하는 사이드카 행이 유실되었습니다. “↻ 디렉터리 다시 열기”를 눌러 복구 결과를 확인하세요.',
      beforePowerReorderFsync:
        '정전 현장(fsync: true): 2단계에서 사이드카를 먼저 플러시했고 marker가 디스크에 반영되기 전에 정전이 발생해 “marker만 있고 사이드카가 없는” 손상은 절대 생기지 않습니다. “↻ 디렉터리 다시 열기”를 눌러 미확정 꼬리를 잘라내세요.',
      beforeGc:
        '크래시 현장(marker 이후, GC 사이드카 삭제 전): seq 6은 완전히 발행되었습니다. 회수만 미완료 상태로 오래된 베이스/델타 행과 완료된 태스크의 task-12.jsonl이 남아 있습니다.',
      beforeDefault:
        '크래시 현장: seq 6이 아직 main.jsonl에 완전한 마커 행을 형성하지 못했습니다. “↻ 디렉터리 다시 열기”를 눌러 절단 복구를 실행하세요.',
      afterCorrupt:
        'JsonlCorruptionError 발생: main.jsonl이 (seq 6, ord 0/1)을 확정했지만 대응하는 사이드카 레코드가 누락되었습니다! spec §13에 따라 자동 복구 메커니즘은 없으며, 정전 순서 역전을 막기 위해 fsync: true를 활성화하거나 백업에서 복원해야 합니다.',
      afterBeforeGc:
        'JsonlStorage.open() 복구 완료: seq 6이 보존되었고(doc 2 → {"n":3}, task 12 → terminal completed), 중단된 GC를 자동으로 마무리해 doc-2.jsonl을 새 베이스만 남도록 재작성하고 잔여 task-12.jsonl을 삭제했습니다.',
      afterClean:
        'JsonlStorage.open() 정상 복구: 개행 없는 잘린 행과 모든 미확정 사이드카 꼬리를 잘라냈습니다. 스토리지는 seq 5로 롤백되며(doc 2 → {"n":2}, task 12 → running · intent, Harness 재오픈 시 pending으로 전환), 다음 커밋은 seq 6을 재사용합니다!',
    },
  },
}
