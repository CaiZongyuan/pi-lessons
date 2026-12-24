import type { SiteLocale } from '../../lib/i18n'

export type PhaseId = 'load' | 'staging' | 'commit' | 'rollout'

export interface PhaseMeta {
  readonly id: PhaseId
  readonly index: number
  readonly short: string
  readonly title: string
}

export interface LaneCopy {
  readonly chip: string
  readonly detail: string
  readonly extra: string
}

export interface RoamChordReloadLabCopy {
  readonly phases: readonly PhaseMeta[]
  readonly scenarioLabel: string
  readonly scenarioAria: string
  readonly scenarioNormal: string
  readonly scenarioStagingRollback: string
  readonly scenarioDrainTimeout: string
  readonly scenarioBaseSrc: string
  readonly inFlightSwitchAria: string
  readonly inFlightSwitchPrefix: string
  readonly inFlightSwitchSuffix: string
  readonly stepperAria: string
  readonly prevPhaseBtn: string
  readonly nextPhaseBtn: string
  readonly resetBtn: string
  readonly ledgerHeading: string
  readonly formatCurrentPhase: (title: string) => string
  readonly verV1Kept: string
  readonly verV1ClosureRollback: string
  readonly verV2Switched: string
  readonly verV1ToV2Staging: string
  readonly verV1PendingRestart: string
  readonly verV1StagingThrowRollback: string
  readonly verV1ClosureCascadeRollback: string
  readonly verV1ToV2Candidate: string
  readonly verWebUiBlocked: string
  readonly verWebUiRemounted: string
  readonly verWebUiCommittedPending: string
  readonly verWebUiBuilding: string
  readonly verBaseSrcChanged: string
  readonly verBaseHashUnchanged: string
  readonly standbyChip: string
  readonly baseServerChip: string
  readonly baseServerDetailStep1: string
  readonly baseServerDetailOther: string
  readonly baseServerExtra: string
  readonly baseWorker: LaneCopy
  readonly baseBrowser: LaneCopy
  readonly baseInvariantStep1: string
  readonly baseInvariantOther: string
  readonly loadServer: LaneCopy
  readonly loadWorker: LaneCopy
  readonly loadBrowser: LaneCopy
  readonly loadInvariant: string
  readonly stagingRollbackServer: LaneCopy
  readonly stagingRollbackWorker: LaneCopy
  readonly stagingRollbackBrowser: LaneCopy
  readonly stagingRollbackInvariant: string
  readonly stagingPassServer: LaneCopy
  readonly stagingPassWorker: LaneCopy
  readonly stagingPassBrowser: LaneCopy
  readonly stagingPassInvariant: string
  readonly commitServerChipRollback: string
  readonly commitServerChipFull: string
  readonly commitServerDetailRollback: string
  readonly commitServerDetailFull: string
  readonly commitServerExtra: string
  readonly commitWorkerChipRollback: string
  readonly commitWorkerChipFull: string
  readonly commitWorkerDetailRollback: string
  readonly commitWorkerDetailFull: string
  readonly commitWorkerExtraInFlight: string
  readonly commitWorkerExtraIdle: string
  readonly commitBrowser: LaneCopy
  readonly commitInvariantRollback: string
  readonly commitInvariantFull: string
  readonly rolloutRollbackServer: LaneCopy
  readonly rolloutRollbackWorker: LaneCopy
  readonly rolloutRollbackBrowser: LaneCopy
  readonly rolloutRollbackInvariant: string
  readonly rolloutImmediateServer: LaneCopy
  readonly rolloutImmediateWorker: LaneCopy
  readonly rolloutImmediateBrowser: LaneCopy
  readonly rolloutImmediateInvariant: string
  readonly rolloutTimeoutServer: LaneCopy
  readonly rolloutTimeoutWorker: LaneCopy
  readonly rolloutTimeoutBrowser: LaneCopy
  readonly rolloutTimeoutInvariant: string
  readonly rolloutGracefulServer: LaneCopy
  readonly rolloutGracefulWorker: LaneCopy
  readonly rolloutGracefulBrowser: LaneCopy
  readonly rolloutGracefulInvariant: string
  readonly drainFenceHeading: string
  readonly drainChipBase: string
  readonly drainChipImmediate: string
  readonly drainChipTimeout: string
  readonly drainChipGraceful: string
  readonly meterLabel: string
  readonly fenceBeforeChip: string
  readonly fenceBeforeDesc: string
  readonly fenceAfterChip: string
  readonly fenceAfterTimeoutDesc: string
  readonly fenceAfterCleanDesc: string
  readonly reportHeading: string
  readonly invariantLabel: string
}

export const ROAM_CHORD_RELOAD_COPY: Record<SiteLocale, RoamChordReloadLabCopy> = {
  en: {
    phases: [
      { id: 'load', index: 1, short: '1. Build & Load', title: '1. Build & Load (Load)' },
      { id: 'staging', index: 2, short: '2. Synchronous Staging', title: '2. Synchronous Staging (Staging)' },
      { id: 'commit', index: 3, short: '3. Atomic Commit', title: '3. Atomic Commit (Commit)' },
      { id: 'rollout', index: 4, short: '4. Drain & Rollout', title: '4. Old-Work Drain & Cross-Host Rollout (Drain & Rollout)' },
    ],
    scenarioLabel: 'Hot-reload scenario preset',
    scenarioAria: 'Select hot-reload scenario preset',
    scenarioNormal: 'Normal hot reload',
    scenarioStagingRollback: 'Staging throw (closure rollback)',
    scenarioDrainTimeout: 'Slow call exceeds 5s drain timeout',
    scenarioBaseSrc: 'Modify base src/ files',
    inFlightSwitchAria: 'Toggle whether an in-flight old: true call is active',
    inFlightSwitchPrefix: 'In-flight old call (',
    inFlightSwitchSuffix: ')',
    stepperAria: 'Chord four-phase hot-reload steps',
    prevPhaseBtn: 'Previous phase',
    nextPhaseBtn: 'Next phase',
    resetBtn: 'Reset reload simulation',
    ledgerHeading: 'Plugin & Base Version Ledger (Server → Worker → Browser)',
    formatCurrentPhase: (title) => `Current: ${title}`,
    verV1Kept: 'v1 (kept)',
    verV1ClosureRollback: 'v1 (closure rollback)',
    verV2Switched: 'v2 (switched)',
    verV1ToV2Staging: 'v1 → v2 staging',
    verV1PendingRestart: 'v1 (restart pending)',
    verV1StagingThrowRollback: 'v1 (staging throw rollback)',
    verV1ClosureCascadeRollback: 'v1 (closure cascade rollback)',
    verV1ToV2Candidate: 'v1 → v2 candidate',
    verWebUiBlocked: 'v1 (publish blocked)',
    verWebUiRemounted: 'v2 (RemountAtApplies)',
    verWebUiCommittedPending: 'v2 (committed, pending push)',
    verWebUiBuilding: 'v1 → v2 building',
    verBaseSrcChanged: 'Source change detected · restartNeeded',
    verBaseHashUnchanged: 'Hash unchanged',
    standbyChip: 'Standby',
    baseServerChip: 'restartNeeded = true',
    baseServerDetailStep1:
      'BaseRecords detects changes under apps/roam/src/ and immediately sets restartNeeded = true.',
    baseServerDetailOther:
      'Hot reload refuses to replace core base logic in place; startCheck must pass before running pi-roam restart.',
    baseServerExtra: 'ObservedPlugins pauses publishing new Web bundles to avoid frontend/backend contract drift.',
    baseWorker: {
      chip: 'Keep running v1',
      detail: 'Session Worker retains its current process and loaded versions without triggering plugin drain or restart.',
      extra: 'In-progress conversations stay unaffected until pi-roam restart performs a coordinated restart.',
    },
    baseBrowser: {
      chip: 'Script publish blocked',
      detail: 'Server blocks new Web script publication (webPublished: false); clients stay on the compatible v1 UI.',
      extra: 'Top status banner instructs operators to verify startCheck passes and then run pi-roam restart.',
    },
    baseInvariantStep1:
      'BaseRecords detects base apps/roam/src/ changes in Phase 1 and sets restartNeeded = true: base code cannot be hot-swapped in place via plugin reload.',
    baseInvariantOther:
      'Safety-block invariant: whenever restartNeeded = true, Chord never publishes new Web scripts to browsers; operators must pass startCheck and execute pi-roam restart for a full cutover.',
    loadServer: {
      chip: 'esbuild + CodeCache',
      detail: 'ObservedPlugins compiles modified plugins into new Facets and reuses V8 CodeCache to speed up evaluation.',
      extra: 'If a single plugin fails syntax or top-level evaluation, only that plugin is isolated and kept on v1.',
    },
    loadWorker: {
      chip: 'Awaiting build artifacts',
      detail: 'Workers run pre-built artifacts directly via createPluginRuntime without ever launching esbuild.',
      extra: 'Meanwhile, live v1 Attempts keep serving production RPC at full speed.',
    },
    loadBrowser: {
      chip: 'Running v1',
      detail: 'Browsers have not received any new script notice yet; HeldStore and PageSlot retain the current view.',
      extra: 'Browser scripts are dispatched only after Server and Worker commits succeed.',
    },
    loadInvariant:
      'Phase 1 (Load) performs isolated compilation and module evaluation only: esbuild runs solely on the Server (auto-stopping when idle), while Workers consume bundles directly via createPluginRuntime to protect memory budgets.',
    stagingRollbackServer: {
      chip: 'Closure rollback triggered',
      detail:
        'Provider v2 throws during synchronous setup dry-run → reverts to v1; Consumer v2 recorded a dependency on Provider v2 → cascades back to v1 via Closure Rule!',
      extra: 'Independent Web UI (pi.web.theme) passes staging and stays in the upgrade set.',
    },
    stagingRollbackWorker: {
      chip: 'Dry-run recording self',
      detail: 'The recording self validates object factories with zero side effects, surfacing contract gaps early without mutating real documents.',
      extra: 'Neither affected Provider nor Consumer enters the old-work restart list.',
    },
    stagingRollbackBrowser: {
      chip: 'Web UI candidate ready',
      detail: 'The independent Web UI plugin falls outside the rollback closure and waits to upgrade normally after Phase 3 atomic commit.',
      extra: 'Failed server plugins never leak half-baked contracts to the browser.',
    },
    stagingRollbackInvariant:
      'Phase 2 (Staging Closure Rule): synchronous staging runs on a side-effect-free recording self. When Provider v2 throws, every co-updated Consumer whose recorded dependencies point to it must roll back to v1 together, while unrelated plugins remain unaffected.',
    stagingPassServer: {
      chip: 'Full staging passed',
      detail: 'Provider v2, Consumer v2, and Web UI v2 all pass synchronous dry-run on the recording self with zero contract conflicts.',
      extra: 'Records startup dependencies for each successor object to drive the Phase 4 activation barrier.',
    },
    stagingPassWorker: {
      chip: 'Dependency graph recorded',
      detail: 'New factories write nothing to persistent documents or tables, yet every handle and contract signature is verified.',
      extra: 'Existing v1 objects experience zero interruption during staging.',
    },
    stagingPassBrowser: {
      chip: 'Awaiting atomic commit',
      detail: 'Clients remain on v1, waiting for Phase 3 registry cutover before pulling the new bundle.',
      extra: 'Enforces the strict Server → Workers → Clients rollout order.',
    },
    stagingPassInvariant:
      'Phase 2 (Synchronous Staging) validates all factories and dependency closures ahead of time using a recording self: only the staged passing set advances to Phase 3 atomic commit.',
    commitServerChipRollback: 'Partial atomic commit',
    commitServerChipFull: 'Full atomic commit',
    commitServerDetailRollback:
      'Single atomic batch swaps only the conflict-free Web UI v2; Provider and Consumer contract tables stay pinned on v1.',
    commitServerDetailFull:
      'Single atomic batch swaps served contract tables, registries, and Facet contributions, waking holds parked on unbound contracts.',
    commitServerExtra: 'No intermediate state where contracts updated before registries switched can ever occur.',
    commitWorkerChipRollback: 'No service restart needed',
    commitWorkerChipFull: 'Mark objects restarted',
    commitWorkerDetailRollback: 'Provider and Consumer stay on v1; existing live Attempts keep serving in place.',
    commitWorkerDetailFull:
      'Affected live objects are marked restarted for Phase 4: old Attempts take over old: true draining while new calls park at the successor entry.',
    commitWorkerExtraInFlight: '1 call already running at commit instant is classified as old: true.',
    commitWorkerExtraIdle: 'No in-flight old calls; Phase 4 can cut over immediately.',
    commitBrowser: {
      chip: 'Preparing script push',
      detail: 'Server writes verified Web UI v2 bundles into the release manifest, ready to notify tabs to remount.',
      extra: 'Remote object handles held by HeldStore stay connected without dropping.',
    },
    commitInvariantRollback:
      'Phase 3 (Atomic Commit): Provider and Consumer inside the rollback closure keep their v1 contracts untouched; only the independent Web UI v2 commits atomically, keeping the cluster strongly consistent.',
    commitInvariantFull:
      'Phase 3 (Atomic Commit): the host swaps contract tables and registries in one atomic batch; any call already running at commit instant becomes old: true, while new calls route to the successor version.',
    rolloutRollbackServer: {
      chip: 'Web UI rollout only',
      detail: 'ReloadReport logs the Provider staging error and Consumer closure rollback; only Web UI v2 is published.',
      extra: 'Zero server downtime; the developer fixes Provider and runs Apply again.',
    },
    rolloutRollbackWorker: {
      chip: 'v1 runs with zero restart',
      detail: 'Provider and Consumer remain on v1 without triggering any seal fence or Attempt restart.',
      extra: 'In-flight business calls are completely insulated from the broken change.',
    },
    rolloutRollbackBrowser: {
      chip: 'RemountAtApplies done',
      detail: 'Browser remounts Web UI v2 in place, keeping HeldStore and PageSlot intact and flushing two extra React commits to release old closures.',
      extra: 'Unrelated UI upgrades land normally.',
    },
    rolloutRollbackInvariant:
      'Phase 4 rollout outcome: the broken change was isolated by the Closure Rule in Phase 2, the server stays stable on v1, and the independent Web UI v2 still completes its RemountAtApplies upgrade cleanly.',
    rolloutImmediateServer: {
      chip: 'Server v2 ready',
      detail: 'Server completed the three-stage rollout across Worker and Browser (Server → Worker → Client).',
      extra: 'No in-flight old: true calls; drain duration is 0 ms.',
    },
    rolloutImmediateWorker: {
      chip: 'Zero-wait v2 activation',
      detail: 'With no in-flight old calls, the old Attempt immediately closes native handles and successor v2 activates on existing documents and tables.',
      extra: 'Seal fence clears with zero blocking.',
    },
    rolloutImmediateBrowser: {
      chip: 'RemountAtApplies done',
      detail: 'Client applies the new script and executes RemountAtApplies: HeldStore state and PageSlot stay intact, with two extra React commits releasing stale alternate fiber references.',
      extra: 'User scroll position, input drafts, and session subscriptions are all preserved.',
    },
    rolloutImmediateInvariant:
      'Phase 4 (no old work to drain): with no in-flight old: true calls, the old Attempt seals and releases handles immediately, successor v2 takes over in milliseconds, and browser RemountAtApplies preserves HeldStore and PageSlot state.',
    rolloutTimeoutServer: {
      chip: 'Exceeded 5s seal limit',
      detail: 'The old: true call took 6.5s, exceeding reloadDrainTimeout = 5000ms; the seal fence fires forcibly!',
      extra: 'ReloadReport records the forced seal event so a single slow call can never wedge hot reload indefinitely.',
    },
    rolloutTimeoutWorker: {
      chip: 'Forced seal → v2 active',
      detail: 'The seal fence force-closes the old Attempt’s native handles and activates successor v2; writes committed before the seal stay intact while trailing writes after the seal are rejected.',
      extra: 'Prevents old and new Attempts from holding the same native resource or tearing documents with concurrent writes.',
    },
    rolloutTimeoutBrowser: {
      chip: 'RemountAtApplies done',
      detail: 'Once successor v2 takes over, the browser completes RemountAtApplies and HeldStore rebinds to v2 without losing PageSlot.',
      extra: 'Two extra React commits drop closures pointing at the retired plugin bundle.',
    },
    rolloutTimeoutInvariant:
      'Phase 4 seal-fence invariant (6.5s > 5000ms): when a slow old call exceeds reloadDrainTimeout, the seal fence force-closes old native handles and releases the successor; writes committed before sealing stay safe while post-seal writes from old code are blocked.',
    rolloutGracefulServer: {
      chip: '3-tier rollout complete',
      detail: 'Server → Worker → Browser activated in order; ReloadReport is all green with restartNeeded = false.',
      extra: 'old: true drained naturally in 1.2s, well below the 5.0s cap.',
    },
    rolloutGracefulWorker: {
      chip: '1.2s graceful drain → v2',
      detail: 'Old Attempt finishes old: true work (including trusted downstream calls propagated via CallNode) in 1.2s, then seals and hands off so successor v2 activates on the existing documents.',
      extra: 'New requests arriving during drain park automatically at the new version’s entry with zero dropped calls.',
    },
    rolloutGracefulBrowser: {
      chip: 'RemountAtApplies done',
      detail: 'After Worker cutover, the browser runs RemountAtApplies: HeldStore subscriptions and PageSlot remain intact, and React flushes two extra commits to clear alternate fibers.',
      extra: 'No full page reload and no hot-reload memory leaks.',
    },
    rolloutGracefulInvariant:
      'Phase 4 graceful-drain invariant: the old Attempt completes old: true calls already running at commit time (1.2s < 5000ms), then seals and hands off so the successor activates immediately over existing documents and tables; browser RemountAtApplies keeps HeldStore and PageSlot intact.',
    drainFenceHeading: 'Old-Work Drain & Seal Fence (SEAL FENCE)',
    drainChipBase: 'Base changed · Drain skipped',
    drainChipImmediate: '0 ms · Immediate cutover',
    drainChipTimeout: '6,500 ms > 5,000 ms · Forced seal',
    drainChipGraceful: '1,200 ms < 5,000 ms · Graceful drain',
    meterLabel: 'Old-work drain duration vs. 5000ms seal limit',
    fenceBeforeChip: 'Writes committed before seal',
    fenceBeforeDesc: 'Fully preserved; successor v2 activates directly on the latest document and table revisions.',
    fenceAfterChip: 'Late writes after seal',
    fenceAfterTimeoutDesc: 'Old native handles are force-closed and trailing writes are rejected by the seal fence, preventing dual-version torn writes.',
    fenceAfterCleanDesc: 'Old calls finished naturally before the seal, with zero late-write conflict.',
    reportHeading: 'RELOADREPORT Structured Receipt',
    invariantLabel: 'Chord Hot-Reload Invariant: ',
  },
  'zh-CN': {
    phases: [
      { id: 'load', index: 1, short: '1. 构建与加载', title: '1. 构建与加载 (Load)' },
      { id: 'staging', index: 2, short: '2. 同步暂存演练', title: '2. 同步暂存演练 (Staging)' },
      { id: 'commit', index: 3, short: '3. 原子提交切换', title: '3. 原子提交切换 (Commit)' },
      { id: 'rollout', index: 4, short: '4. 排干与跨端滚动', title: '4. 旧工作排干与跨端滚动 (Drain & Rollout)' },
    ],
    scenarioLabel: '热重载场景预设',
    scenarioAria: '选择热重载场景预设',
    scenarioNormal: '正常热重载',
    scenarioStagingRollback: '暂存阶段抛错（闭包回退）',
    scenarioDrainTimeout: '慢调用超过 5s 排干超时',
    scenarioBaseSrc: '改动底座 src/ 文件',
    inFlightSwitchAria: '切换是否存在进行中的旧调用 old: true',
    inFlightSwitchPrefix: '存在进行中的旧调用 (',
    inFlightSwitchSuffix: ')',
    stepperAria: 'Chord 四阶段热重载步骤',
    prevPhaseBtn: '上一阶段',
    nextPhaseBtn: '下一阶段',
    resetBtn: '重置热重载模拟',
    ledgerHeading: '插件与底座版本账本（Server → Worker → Browser）',
    formatCurrentPhase: (title) => `当前：${title}`,
    verV1Kept: 'v1 (保留)',
    verV1ClosureRollback: 'v1 (闭包回退)',
    verV2Switched: 'v2 (已切换)',
    verV1ToV2Staging: 'v1 → v2 暂存中',
    verV1PendingRestart: 'v1 (待重启)',
    verV1StagingThrowRollback: 'v1 (暂存抛错回退)',
    verV1ClosureCascadeRollback: 'v1 (闭包联动回退)',
    verV1ToV2Candidate: 'v1 → v2 候选',
    verWebUiBlocked: 'v1 (发布已阻断)',
    verWebUiRemounted: 'v2 (RemountAtApplies)',
    verWebUiCommittedPending: 'v2 (已提交待下发)',
    verWebUiBuilding: 'v1 → v2 构建中',
    verBaseSrcChanged: '检测到源码改动 · restartNeeded',
    verBaseHashUnchanged: '哈希未变更',
    standbyChip: '待命',
    baseServerChip: 'restartNeeded = true',
    baseServerDetailStep1: 'BaseRecords 扫描发现 apps/roam/src/ 发生改动，立即标记 restartNeeded = true。',
    baseServerDetailOther: '热重载拒绝替换底座核心逻辑，要求先执行 startCheck 再运行 pi-roam restart。',
    baseServerExtra: 'ObservedPlugins 暂停发布新 Web 产物，避免前后端契约漂移。',
    baseWorker: {
      chip: '维持旧版运行',
      detail: 'Session Worker 保持当前进程与已加载版本，不触发插件重启排干。',
      extra: '现有进行中对话不受影响，待 pi-roam restart 统一平滑重启。',
    },
    baseBrowser: {
      chip: '脚本发布已阻断',
      detail: 'Server 阻断新 Web 脚本发布（webPublished: false），客户端停留在兼容的 v1 界面。',
      extra: '顶部状态条提示运维人员：验证 startCheck 通过后执行 pi-roam restart。',
    },
    baseInvariantStep1:
      'BaseRecords 在阶段 1 即识别底座 apps/roam/src/ 变更并置位 restartNeeded = true：底座代码无法通过插件热重载原地替换。',
    baseInvariantOther:
      '安全阻断不变量：当 restartNeeded = true 时，Chord 绝不向浏览器发布新版 Web 脚本，必须先通过 startCheck 检查并执行 pi-roam restart 整机切换。',
    loadServer: {
      chip: 'esbuild + CodeCache',
      detail: 'ObservedPlugins 编译变更插件为新 Facet，并复用 V8 CodeCache 加速求值。',
      extra: '若单插件语法或顶层求值报错，仅隔离该插件并保留其 v1。',
    },
    loadWorker: {
      chip: '等待构建产物',
      detail: 'Worker 侧使用 createPluginRuntime 直接执行已构建产物，无需启动 esbuild。',
      extra: '此时旧版 v1 Attempt 仍全速处理线上 RPC。',
    },
    loadBrowser: {
      chip: '继续运行 v1',
      detail: '浏览器尚未收到新脚本通知，HeldStore 与 PageSlot 保持当前视图。',
      extra: '只有 Server 与 Worker 提交完成后才会下发浏览器脚本。',
    },
    loadInvariant:
      '阶段 1（Load）只做隔离编译与模块求值：esbuild 仅运行在 Server（空闲自动停机），Worker 通过 createPluginRuntime 直接消费产物以守住内存预算。',
    stagingRollbackServer: {
      chip: '闭包回退触发',
      detail:
        'Provider v2 在同步 setup 演练抛错 → 退回 v1；Consumer v2 录制请求依赖 Provider v2 → 经 Closure Rule 联动回退到 v1！',
      extra: '无依赖关系的 Web UI (pi.web.theme) 通过暂存演练，继续保留在升级集合中。',
    },
    stagingRollbackWorker: {
      chip: '同步演练录制 self',
      detail: '录制型 self 以零副作用方式校验对象工厂，提前暴露契约缺口而不污染真实文档。',
      extra: '受影响的 Provider 与 Consumer 均不进入旧工作重启名单。',
    },
    stagingRollbackBrowser: {
      chip: 'Web UI 候选就绪',
      detail: '独立的 Web UI 插件未落入回退闭包，等待阶段 3 原子提交后照常升级。',
      extra: '已失败的服务插件绝不会泄漏半成品契约到浏览器。',
    },
    stagingRollbackInvariant:
      '阶段 2（Staging Closure Rule）：同步暂存演练在无副作用的录制型 self 上运行。Provider v2 抛错后，所有录制依赖指向它的已变更 Consumer 必须随闭包一并退回 v1，而无关插件不受牵连。',
    stagingPassServer: {
      chip: '全量暂存通过',
      detail: 'Provider v2、Consumer v2 与 Web UI v2 均在录制型 self 上同步演练通过，无契约冲突。',
      extra: '记录每个继任对象的启动依赖，供阶段 4 激活栅栏使用。',
    },
    stagingPassWorker: {
      chip: '依赖图已录制',
      detail: '新工厂未写入任何持久化文档或表，但已校验全部句柄与契约签名。',
      extra: '旧版 v1 对象在演练期间零中断。',
    },
    stagingPassBrowser: {
      chip: '待原子提交',
      detail: '客户端仍运行 v1，等待阶段 3 切换注册表后再接收新包。',
      extra: '遵循严格的 Server → Workers → Clients 滚动顺序。',
    },
    stagingPassInvariant:
      '阶段 2（Synchronous Staging）通过录制型 self 提前验证全部工厂与依赖闭包：只有通过演练的插件集合才能进入阶段 3 的原子提交。',
    commitServerChipRollback: '部分原子提交',
    commitServerChipFull: '全量原子提交',
    commitServerDetailRollback:
      '单批次原子提交仅切换无冲突的 Web UI v2；Provider 与 Consumer 契约表稳固停留在 v1。',
    commitServerDetailFull:
      '单批次原子切换服务契约表、注册表与 Facet 贡献，并唤醒等待未绑定契约的挂起请求。',
    commitServerExtra: '不会出现“契约已更新但注册表未切换”的中间态。',
    commitWorkerChipRollback: '无需重启服务对象',
    commitWorkerChipFull: '标记对象 restarted',
    commitWorkerDetailRollback: 'Provider / Consumer 均保留 v1，现有 live Attempt 原地继续服务。',
    commitWorkerDetailFull:
      '受影响的 live 对象标记为 restarted，准备进入阶段 4：旧 Attempt 接管 old: true 排干，新请求停泊在继任者入口。',
    commitWorkerExtraInFlight: '提交瞬间已有 1 个进行中调用标记为 old: true。',
    commitWorkerExtraIdle: '当前无在途旧调用，阶段 4 可直接切换。',
    commitBrowser: {
      chip: '准备脚本下发',
      detail: 'Server 将通过验证的 Web UI v2 产物写入发布清单，准备通知标签页刷新挂载。',
      extra: 'HeldStore 持有的远端对象句柄保持不断链。',
    },
    commitInvariantRollback:
      '阶段 3（Atomic Commit）：回退闭包内的 Provider/Consumer 保持 v1 契约不变，唯有无关的 Web UI v2 原子提交，整个集群保持强一致。',
    commitInvariantFull:
      '阶段 3（Atomic Commit）：宿主在一个原子批次内切换契约表与注册表；任何在提交瞬间已在运行的调用自动归类为 old: true，新调用则路由给继任版本。',
    rolloutRollbackServer: {
      chip: '仅滚动 Web UI',
      detail: 'ReloadReport 汇报 Provider 暂存错误及 Consumer 闭包回退；仅发布 Web UI v2。',
      extra: '零服务端中断，开发者修复 Provider 后再次 Apply 即可。',
    },
    rolloutRollbackWorker: {
      chip: 'v1 零重启继续',
      detail: 'Provider 与 Consumer 留在 v1，无需触发封口栅栏或重启 Attempt。',
      extra: '进行中的业务调用完全不受故障变更影响。',
    },
    rolloutRollbackBrowser: {
      chip: 'RemountAtApplies 完成',
      detail: '浏览器原地重挂 Web UI v2，保留 HeldStore 与 PageSlot，并多刷两次 React 提交释放旧闭包。',
      extra: '无关界面升级照常落地。',
    },
    rolloutRollbackInvariant:
      '阶段 4 滚动结果：失败变更已被闭包规则隔离在阶段 2，服务端 v1 稳定运行，无依赖的 Web UI v2 依然顺利完成 RemountAtApplies 升级。',
    rolloutImmediateServer: {
      chip: 'Server v2 就绪',
      detail: 'Server 已完成向 Worker 与 Browser 的三段式滚动（Server → Worker → Client）。',
      extra: '无在途 old: true 调用，排干耗时 0 ms。',
    },
    rolloutImmediateWorker: {
      chip: '零等待激活 v2',
      detail: '无在途旧调用，旧 Attempt 立即关闭原生句柄，继任者 v2 在原文档与表上激活。',
      extra: '封口栅栏零阻塞通过。',
    },
    rolloutImmediateBrowser: {
      chip: 'RemountAtApplies 完成',
      detail: '客户端应用新脚本并执行 RemountAtApplies：HeldStore 状态与 PageSlot 完整保留，额外提交两次以释放 alternate fiber 旧引用。',
      extra: '用户滚动位置、输入框草稿与会话订阅全部保留。',
    },
    rolloutImmediateInvariant:
      '阶段 4（无旧工作排干）：当没有在途 old: true 调用时，旧 Attempt 立即封口释放句柄，继任者 v2 毫秒级接管，浏览器 RemountAtApplies 保持 HeldStore 与 PageSlot 不丢状态。',
    rolloutTimeoutServer: {
      chip: '已越过 5s 封口上限',
      detail: 'old: true 调用耗时 6.5s 超过 reloadDrainTimeout = 5000ms，封口栅栏强制触发！',
      extra: '报告记录强制封口事件，确保单条慢调用永不永久卡死热重载。',
    },
    rolloutTimeoutWorker: {
      chip: '封口强关 → v2 激活',
      detail: '封口栅栏强制关闭旧 Attempt 的原生句柄并激活继任者 v2；封口前已提交的写入完整保留，封口后的尾写入被拒绝。',
      extra: '避免旧/新 Attempt 同时持有同一原生资源或并发写撕裂文档。',
    },
    rolloutTimeoutBrowser: {
      chip: 'RemountAtApplies 完成',
      detail: '继任者 v2 接管后，浏览器完成 RemountAtApplies，HeldStore 自动重绑至 v2 而不丢 PageSlot。',
      extra: '额外两次 React 提交清除了指向退役插件包的闭包。',
    },
    rolloutTimeoutInvariant:
      '阶段 4 封口栅栏不变量（6.5s > 5000ms）：慢旧调用超过 reloadDrainTimeout 时，封口栅栏强制关闭旧原生句柄并放行继任者；封口前已提交的写入安全保留，封口后禁止旧代码继续落盘。',
    rolloutGracefulServer: {
      chip: '三端滚动完成',
      detail: 'Server → Worker → Browser 按序生效，ReloadReport 全绿且 restartNeeded = false。',
      extra: 'old: true 在 1.2s 内自然排干，远低于 5.0s 上限。',
    },
    rolloutGracefulWorker: {
      chip: '1.2s 优雅排干 → v2',
      detail: '旧 Attempt 沿着 old: true（含经 CallNode 传播的受信任下游调用）在 1.2s 完成收尾，随后封口移交，继任者 v2 在原文档上激活。',
      extra: '排干期间到达的新请求自动停泊在新版本入口，零丢单。',
    },
    rolloutGracefulBrowser: {
      chip: 'RemountAtApplies 完成',
      detail: '浏览器在 Worker 切换后执行 RemountAtApplies：HeldStore 订阅与 PageSlot 完好保留，React 多刷两次提交释放 alternate fiber。',
      extra: '无整页刷新、无热重载内存泄漏。',
    },
    rolloutGracefulInvariant:
      '阶段 4 优雅排干不变量：旧 Attempt 继续完成提交瞬间已在跑的 old: true 调用（1.2s < 5000ms），排干并封口后继任者立即在现有文档与表之上激活；浏览器 RemountAtApplies 保留 HeldStore 与 PageSlot。',
    drainFenceHeading: '旧工作排干与封口栅栏（SEAL FENCE）',
    drainChipBase: '底座改动 · 未进入排干',
    drainChipImmediate: '0 ms · 直接切换',
    drainChipTimeout: '6,500 ms > 5,000 ms 强制封口',
    drainChipGraceful: '1,200 ms < 5,000 ms 优雅排干',
    meterLabel: '旧工作排干耗时相对 5000ms 封口上限',
    fenceBeforeChip: '封口前已提交写入',
    fenceBeforeDesc: '完整保留，继任者 v2 直接在最新文档与表修订上激活。',
    fenceAfterChip: '封口后滞后写入',
    fenceAfterTimeoutDesc: '旧原生句柄已被强关，尾写入被封口栅栏拒绝，杜绝双版本并发写撕裂。',
    fenceAfterCleanDesc: '旧调用在封口前已自然结束，无滞后写入冲突。',
    reportHeading: 'RELOADREPORT 结构化回执',
    invariantLabel: 'Chord 热重载不变量：',
  },
  ja: {
    phases: [
      { id: 'load', index: 1, short: '1. ビルドとロード', title: '1. ビルドとロード (Load)' },
      { id: 'staging', index: 2, short: '2. 同期ステージング検証', title: '2. 同期ステージング検証 (Staging)' },
      { id: 'commit', index: 3, short: '3. 原子コミット切替', title: '3. 原子コミット切替 (Commit)' },
      { id: 'rollout', index: 4, short: '4. ドレインと段階展開', title: '4. 旧ワークのドレインと段階展開 (Drain & Rollout)' },
    ],
    scenarioLabel: 'ホットリロードシナリオのプリセット',
    scenarioAria: 'ホットリロードシナリオのプリセットを選択',
    scenarioNormal: '通常ホットリロード',
    scenarioStagingRollback: 'ステージング例外送出（閉包ロールバック）',
    scenarioDrainTimeout: '遅延呼び出しによる 5s ドレイン超過',
    scenarioBaseSrc: 'ベース src/ ファイルの変更',
    inFlightSwitchAria: '実行中の旧呼び出し old: true の有無を切り替え',
    inFlightSwitchPrefix: '実行中の旧呼び出しあり (',
    inFlightSwitchSuffix: ')',
    stepperAria: 'Chord 4 段階ホットリロード手順',
    prevPhaseBtn: '前のフェーズ',
    nextPhaseBtn: '次のフェーズ',
    resetBtn: 'ホットリロード状態をリセット',
    ledgerHeading: 'プラグインとベースのバージョン台帳（Server → Worker → Browser）',
    formatCurrentPhase: (title) => `現在：${title}`,
    verV1Kept: 'v1（維持）',
    verV1ClosureRollback: 'v1（閉包ロールバック）',
    verV2Switched: 'v2（切替済み）',
    verV1ToV2Staging: 'v1 → v2 ステージング中',
    verV1PendingRestart: 'v1（再起動待ち）',
    verV1StagingThrowRollback: 'v1（ステージング例外で差し戻し）',
    verV1ClosureCascadeRollback: 'v1（閉包ルールで連動差し戻し）',
    verV1ToV2Candidate: 'v1 → v2 候補',
    verWebUiBlocked: 'v1（配信ブロック）',
    verWebUiRemounted: 'v2 (RemountAtApplies)',
    verWebUiCommittedPending: 'v2（コミット済み・配信待ち）',
    verWebUiBuilding: 'v1 → v2 ビルド中',
    verBaseSrcChanged: 'ソース変更を検出 · restartNeeded',
    verBaseHashUnchanged: 'ハッシュ変更なし',
    standbyChip: '待機中',
    baseServerChip: 'restartNeeded = true',
    baseServerDetailStep1:
      'BaseRecords が apps/roam/src/ の変更を検出し、即座に restartNeeded = true を設定します。',
    baseServerDetailOther:
      'ホットリロードはベース中核ロジックのインプレース置換を拒否し、startCheck 通過後の pi-roam restart を要求します。',
    baseServerExtra: 'ObservedPlugins は新しい Web 成果物の配信を停止し、フロントエンド・バックエンド間の契約ドリフトを防ぎます。',
    baseWorker: {
      chip: '旧バージョンを維持',
      detail: 'Session Worker は現在のプロセスとロード済みバージョンを維持し、プラグインの再起動やドレインを起こしません。',
      extra: '進行中の対話に影響はなく、pi-roam restart による一括再起動を待ちます。',
    },
    baseBrowser: {
      chip: 'スクリプト配信をブロック',
      detail: 'Server が新しい Web スクリプト配信を遮断し（webPublished: false）、クライアントは互換性のある v1 画面に留まります。',
      extra: '上部ステータスバーで運用者へ通知：startCheck 合格を確認した上で pi-roam restart を実行します。',
    },
    baseInvariantStep1:
      'BaseRecords はフェーズ 1 でベース apps/roam/src/ の変更を検知し restartNeeded = true を立てます。ベースコードはプラグインのホットリロードでインプレース置換できません。',
    baseInvariantOther:
      '安全ブロック不変条件：restartNeeded = true の間、Chord はブラウザへ新しい Web スクリプトを決して配信せず、startCheck の検証と pi-roam restart による全体切替を必須とします。',
    loadServer: {
      chip: 'esbuild + CodeCache',
      detail: 'ObservedPlugins が変更プラグインを新しい Facet としてビルドし、V8 CodeCache を再利用して評価を高速化します。',
      extra: '単一プラグインで構文エラーやトップレベル評価エラーが起きても、そのプラグインだけを隔離し v1 を維持します。',
    },
    loadWorker: {
      chip: 'ビルド成果物を待機',
      detail: 'Worker 側は esbuild を起動せず、createPluginRuntime でビルド済み成果物を直接実行します。',
      extra: 'この間も既存の v1 Attempt が本番 RPC をフルスピードで処理し続けます。',
    },
    loadBrowser: {
      chip: 'v1 を継続実行',
      detail: 'ブラウザにはまだ新スクリプト通知が届いておらず、HeldStore と PageSlot は現在のビューを保持します。',
      extra: 'Server と Worker のコミット完了後にのみブラウザスクリプトが配信されます。',
    },
    loadInvariant:
      'フェーズ 1（Load）は隔離ビルドとモジュール評価のみを行います。esbuild は Server 上だけで動作（アイドル時に自動停止）し、Worker は createPluginRuntime で成果物を直接消費してメモリ予算を守ります。',
    stagingRollbackServer: {
      chip: '閉包ロールバック発動',
      detail:
        'Provider v2 が同期 setup ドライランで例外送出 → v1 へ差し戻し。Provider v2 への依存を記録した Consumer v2 も Closure Rule で連動して v1 へ戻ります！',
      extra: '依存関係のない Web UI (pi.web.theme) はステージングを通過し、アップグレード対象に残ります。',
    },
    stagingRollbackWorker: {
      chip: '記録型 self で同期検証',
      detail: '記録型 self が副作用ゼロでオブジェクトファクトリを検証し、実ドキュメントを汚さずに契約不整合を早期検出します。',
      extra: '影響を受けた Provider と Consumer は旧ワーク再起動リストに入りません。',
    },
    stagingRollbackBrowser: {
      chip: 'Web UI 候補が準備完了',
      detail: '独立した Web UI プラグインはロールバック閉包に含まれないため、フェーズ 3 の原子コミット後に通常通りアップグレードされます。',
      extra: '失敗したサーバープラグインの不完全な契約がブラウザへ漏れることはありません。',
    },
    stagingRollbackInvariant:
      'フェーズ 2（Staging Closure Rule）：同期ステージングは副作用のない記録型 self 上で実行されます。Provider v2 が失敗すると、そこへ依存を記録した変更済み Consumer は閉包として一括で v1 へ戻され、無関係なプラグインは影響を受けません。',
    stagingPassServer: {
      chip: '全件ステージング通過',
      detail: 'Provider v2・Consumer v2・Web UI v2 のすべてが記録型 self 上の同期検証を契約衝突なしで通過しました。',
      extra: '各後継オブジェクトの起動依存関係を記録し、フェーズ 4 の起動バリアで利用します。',
    },
    stagingPassWorker: {
      chip: '依存グラフを記録済み',
      detail: '新ファクトリは永続ドキュメントやテーブルへ一切書き込まずに、すべてのハンドルと契約署名を検証済みです。',
      extra: '既存の v1 オブジェクトは検証中も無停止で動作します。',
    },
    stagingPassBrowser: {
      chip: '原子コミット待ち',
      detail: 'クライアントは引き続き v1 を実行し、フェーズ 3 のレジストリ切替後に新バンドルを受信します。',
      extra: 'Server → Workers → Clients の厳格な段階展開順序を守ります。',
    },
    stagingPassInvariant:
      'フェーズ 2（Synchronous Staging）は記録型 self によって全ファクトリと依存閉包を事前検証します。検証を通過したプラグイン集合だけがフェーズ 3 の原子コミットへ進めます。',
    commitServerChipRollback: '部分原子コミット',
    commitServerChipFull: '全量原子コミット',
    commitServerDetailRollback:
      '単一の原子バッチで衝突のない Web UI v2 のみを切り替え、Provider と Consumer の契約テーブルは v1 に固定します。',
    commitServerDetailFull:
      '単一の原子バッチで提供中の契約テーブル・レジストリ・Facet 貢献を切り替え、未バインド契約を待っていた保留リクエストを起こします。',
    commitServerExtra: '「契約だけ更新されてレジストリが未切替」といった中間状態は絶対に生じません。',
    commitWorkerChipRollback: 'サービス再起動不要',
    commitWorkerChipFull: 'オブジェクトを restarted 化',
    commitWorkerDetailRollback: 'Provider と Consumer は v1 を維持し、稼働中の live Attempt がそのまま処理を継続します。',
    commitWorkerDetailFull:
      '影響を受ける live オブジェクトに restarted を付与してフェーズ 4 へ進みます。旧 Attempt が old: true のドレインを引き受け、新規リクエストは後継の入口で待機します。',
    commitWorkerExtraInFlight: 'コミット瞬間に実行中だった 1 件の呼び出しが old: true に分類されました。',
    commitWorkerExtraIdle: '実行中の旧呼び出しはなく、フェーズ 4 で即座に切り替え可能です。',
    commitBrowser: {
      chip: 'スクリプト配信準備',
      detail: 'Server が検証済みの Web UI v2 成果物を配信マニフェストへ書き込み、タブへ再マウント通知を送る準備を整えます。',
      extra: 'HeldStore が保持するリモートオブジェクトハンドルは切断されず維持されます。',
    },
    commitInvariantRollback:
      'フェーズ 3（Atomic Commit）：ロールバック閉包内の Provider / Consumer は v1 契約のまま据え置かれ、無関係な Web UI v2 のみが原子コミットされるため、クラスタ全体の強い一貫性が保たれます。',
    commitInvariantFull:
      'フェーズ 3（Atomic Commit）：ホストは単一の原子バッチで契約テーブルとレジストリを切り替えます。コミット時点で実行中の呼び出しは自動的に old: true に分類され、新規呼び出しは後継バージョンへルーティングされます。',
    rolloutRollbackServer: {
      chip: 'Web UI のみ展開',
      detail: 'ReloadReport が Provider のステージング失敗と Consumer の閉包ロールバックを報告し、Web UI v2 のみを配信します。',
      extra: 'サーバー停止はゼロ。開発者が Provider を修正して再度 Apply するだけで復旧できます。',
    },
    rolloutRollbackWorker: {
      chip: 'v1 を無再起動で継続',
      detail: 'Provider と Consumer は v1 に留まり、シールフェンスや Attempt の再起動は発動しません。',
      extra: '実行中の業務呼び出しは障害のある変更から完全に隔離されます。',
    },
    rolloutRollbackBrowser: {
      chip: 'RemountAtApplies 完了',
      detail: 'ブラウザが Web UI v2 をインプレースで再マウントし、HeldStore と PageSlot を保持したまま React コミットを 2 回追加フラッシュして旧クロージャを解放します。',
      extra: '無関係な UI アップグレードは通常通り反映されます。',
    },
    rolloutRollbackInvariant:
      'フェーズ 4 の展開結果：失敗した変更はフェーズ 2 の閉包ルールで隔離され、サーバー側は v1 で安定稼働したまま、非依存の Web UI v2 だけが RemountAtApplies アップグレードを完了します。',
    rolloutImmediateServer: {
      chip: 'Server v2 準備完了',
      detail: 'Server が Worker と Browser への 3 段階展開（Server → Worker → Client）を完了しました。',
      extra: '実行中の old: true 呼び出しはなく、ドレイン時間は 0 ms です。',
    },
    rolloutImmediateWorker: {
      chip: '待機ゼロで v2 起動',
      detail: '実行中の旧呼び出しがないため、旧 Attempt は直ちにネイティブハンドルを閉じ、後継 v2 が既存ドキュメントとテーブル上で起動します。',
      extra: 'シールフェンスをブロックなしで通過しました。',
    },
    rolloutImmediateBrowser: {
      chip: 'RemountAtApplies 完了',
      detail: 'クライアントが新スクリプトを適用して RemountAtApplies を実行。HeldStore の状態と PageSlot を完全保持し、2 回の追加コミットで古い alternate fiber 参照を解放します。',
      extra: 'スクロール位置・入力中の下書き・セッション購読はすべて維持されます。',
    },
    rolloutImmediateInvariant:
      'フェーズ 4（旧ワークなし）：実行中の old: true 呼び出しがない場合、旧 Attempt は即座にシールしてハンドルを解放し、後継 v2 がミリ秒単位で引き継ぎます。ブラウザの RemountAtApplies も HeldStore と PageSlot の状態を失いません。',
    rolloutTimeoutServer: {
      chip: '5s シール上限を超過',
      detail: 'old: true 呼び出しが 6.5s かかり reloadDrainTimeout = 5000ms を超過したため、シールフェンスが強制発動しました！',
      extra: 'レポートに強制シールイベントを記録し、単一の遅延呼び出しがホットリロードを永久に詰まらせる事態を防ぎます。',
    },
    rolloutTimeoutWorker: {
      chip: '強制シール → v2 起動',
      detail: 'シールフェンスが旧 Attempt のネイティブハンドルを強制クローズして後継 v2 を起動します。シール前にコミット済みの書き込みは保持され、シール後の遅延書き込みは拒否されます。',
      extra: '新旧 Attempt が同一のネイティブ資源を同時保持したり並行書き込みでドキュメントを破損したりするのを防ぎます。',
    },
    rolloutTimeoutBrowser: {
      chip: 'RemountAtApplies 完了',
      detail: '後継 v2 の引き継ぎ後、ブラウザは RemountAtApplies を完了し、PageSlot を失わずに HeldStore を v2 へ再バインドします。',
      extra: '2 回の追加 React コミットにより退役プラグインバンドルへのクロージャ参照を回収しました。',
    },
    rolloutTimeoutInvariant:
      'フェーズ 4 シールフェンス不変条件（6.5s > 5000ms）：遅延した旧呼び出しが reloadDrainTimeout を超えると、シールフェンスが旧ネイティブハンドルを強制閉鎖して後継を解放します。シール前の確定書き込みは安全に保持され、シール後の旧コードによる永続化は遮断されます。',
    rolloutGracefulServer: {
      chip: '3 層ロールアウト完了',
      detail: 'Server → Worker → Browser が順序通りに反映され、ReloadReport はすべて正常かつ restartNeeded = false です。',
      extra: 'old: true は 1.2s で自然ドレインし、5.0s 上限を大きく下回りました。',
    },
    rolloutGracefulWorker: {
      chip: '1.2s 正常ドレイン → v2',
      detail: '旧 Attempt が old: true（CallNode 経由で伝播した信頼済み下流呼び出しを含む）を 1.2s で完了させてシール引き渡しを行い、後継 v2 が既存ドキュメント上で起動します。',
      extra: 'ドレイン中に届いた新規リクエストは新バージョンの入口で自動待機し、取りこぼしゼロです。',
    },
    rolloutGracefulBrowser: {
      chip: 'RemountAtApplies 完了',
      detail: 'Worker 切替後にブラウザが RemountAtApplies を実行。HeldStore 購読と PageSlot を完全保持し、React の 2 回追加コミットで alternate fiber を解放します。',
      extra: 'ページ全体の再読み込みもホットリロード由来のメモリリークもありません。',
    },
    rolloutGracefulInvariant:
      'フェーズ 4 グレースフルドレイン不変条件：旧 Attempt はコミット時点で実行中だった old: true 呼び出しを完遂し（1.2s < 5000ms）、ドレインとシール完了後に後継が既存ドキュメントとテーブル上で即時起動します。ブラウザの RemountAtApplies も HeldStore と PageSlot を保持します。',
    drainFenceHeading: '旧ワークのドレインとシールフェンス（SEAL FENCE）',
    drainChipBase: 'ベース変更 · ドレイン未実行',
    drainChipImmediate: '0 ms · 即時切替',
    drainChipTimeout: '6,500 ms > 5,000 ms · 強制シール',
    drainChipGraceful: '1,200 ms < 5,000 ms · 正常ドレイン',
    meterLabel: '5000ms シール上限に対する旧ワークのドレイン時間',
    fenceBeforeChip: 'シール前にコミット済みの書き込み',
    fenceBeforeDesc: 'すべて安全に保持され、後継 v2 が最新のドキュメントとテーブルリビジョン上で直接起動します。',
    fenceAfterChip: 'シール後の遅延書き込み',
    fenceAfterTimeoutDesc: '旧ネイティブハンドルが強制クローズされ、後続の書き込みはシールフェンスに拒否されるため、新旧並行書き込みによる破損を防ぎます。',
    fenceAfterCleanDesc: '旧呼び出しはシール前に自然終了しており、遅延書き込みの競合はありません。',
    reportHeading: 'RELOADREPORT 構造化レポート',
    invariantLabel: 'Chord ホットリロード不変条件：',
  },
  ko: {
    phases: [
      { id: 'load', index: 1, short: '1. 빌드 및 로드', title: '1. 빌드 및 로드 (Load)' },
      { id: 'staging', index: 2, short: '2. 동기 스테이징 검증', title: '2. 동기 스테이징 검증 (Staging)' },
      { id: 'commit', index: 3, short: '3. 원자 커밋 전환', title: '3. 원자 커밋 전환 (Commit)' },
      { id: 'rollout', index: 4, short: '4. 드레인 및 순차 배포', title: '4. 이전 작업 드레인 및 순차 배포 (Drain & Rollout)' },
    ],
    scenarioLabel: '핫 리로드 시나리오 프리셋',
    scenarioAria: '핫 리로드 시나리오 프리셋 선택',
    scenarioNormal: '정상 핫 리로드',
    scenarioStagingRollback: '스테이징 예외 발생 (클로저 롤백)',
    scenarioDrainTimeout: '느린 호출 5s 드레인 시간 초과',
    scenarioBaseSrc: '베이스 src/ 파일 수정',
    inFlightSwitchAria: '진행 중인 이전 호출 old: true 여부 전환',
    inFlightSwitchPrefix: '진행 중인 이전 호출 있음 (',
    inFlightSwitchSuffix: ')',
    stepperAria: 'Chord 4단계 핫 리로드 단계',
    prevPhaseBtn: '이전 단계',
    nextPhaseBtn: '다음 단계',
    resetBtn: '핫 리로드 시뮬레이션 초기화',
    ledgerHeading: '플러그인 및 베이스 버전 원장 (Server → Worker → Browser)',
    formatCurrentPhase: (title) => `현재: ${title}`,
    verV1Kept: 'v1 (유지)',
    verV1ClosureRollback: 'v1 (클로저 롤백)',
    verV2Switched: 'v2 (전환됨)',
    verV1ToV2Staging: 'v1 → v2 스테이징 중',
    verV1PendingRestart: 'v1 (재시작 대기)',
    verV1StagingThrowRollback: 'v1 (스테이징 예외 롤백)',
    verV1ClosureCascadeRollback: 'v1 (클로저 연쇄 롤백)',
    verV1ToV2Candidate: 'v1 → v2 후보',
    verWebUiBlocked: 'v1 (배포 차단됨)',
    verWebUiRemounted: 'v2 (RemountAtApplies)',
    verWebUiCommittedPending: 'v2 (커밋됨 · 배포 대기)',
    verWebUiBuilding: 'v1 → v2 빌드 중',
    verBaseSrcChanged: '소스 변경 감지 · restartNeeded',
    verBaseHashUnchanged: '해시 변경 없음',
    standbyChip: '대기 중',
    baseServerChip: 'restartNeeded = true',
    baseServerDetailStep1:
      'BaseRecords가 apps/roam/src/ 변경을 감지하고 즉시 restartNeeded = true를 설정합니다.',
    baseServerDetailOther:
      '핫 리로드는 베이스 핵심 로직의 제자리 교체를 거부하며, startCheck 통과 후 pi-roam restart 실행을 요구합니다.',
    baseServerExtra: 'ObservedPlugins는 새 Web 산출물 배포를 중단해 프런트엔드와 백엔드 간 계약 불일치를 방지합니다.',
    baseWorker: {
      chip: '이전 버전 유지',
      detail: 'Session Worker는 현재 프로세스와 로드된 버전을 그대로 유지하며 플러그인 재시작이나 드레인을 유발하지 않습니다.',
      extra: '진행 중인 대화는 영향을 받지 않으며 pi-roam restart로 일괄 안전 재시작될 때까지 대기합니다.',
    },
    baseBrowser: {
      chip: '스크립트 배포 차단됨',
      detail: 'Server가 새 Web 스크립트 배포를 차단(webPublished: false)해 클라이언트가 호환되는 v1 UI에 머뭅니다.',
      extra: '상단 상태 표시줄이 운영자에게 안내합니다: startCheck 통과를 확인한 뒤 pi-roam restart를 실행하세요.',
    },
    baseInvariantStep1:
      'BaseRecords는 1단계에서 베이스 apps/roam/src/ 변경을 식별해 restartNeeded = true를 설정합니다. 베이스 코드는 플러그인 핫 리로드로 제자리 교체할 수 없습니다.',
    baseInvariantOther:
      '안전 차단 불변식: restartNeeded = true일 때 Chord는 브라우저에 새 Web 스크립트를 절대 배포하지 않으며, 반드시 startCheck 검증 후 pi-roam restart로 전체 전환해야 합니다.',
    loadServer: {
      chip: 'esbuild + CodeCache',
      detail: 'ObservedPlugins가 변경된 플러그인을 새 Facet으로 컴파일하고 V8 CodeCache를 재사용해 평가 속도를 높입니다.',
      extra: '단일 플러그인에서 구문 오류나 최상위 평가 오류가 나면 해당 플러그인만 격리하고 v1을 유지합니다.',
    },
    loadWorker: {
      chip: '빌드 산출물 대기',
      detail: 'Worker는 esbuild를 띄우지 않고 createPluginRuntime으로 사전 빌드된 산출물을 바로 실행합니다.',
      extra: '이 시점에도 기존 v1 Attempt가 운영 RPC를 최고 속도로 계속 처리합니다.',
    },
    loadBrowser: {
      chip: 'v1 계속 실행',
      detail: '브라우저는 아직 새 스크립트 알림을 받지 않았으며 HeldStore와 PageSlot이 현재 화면을 유지합니다.',
      extra: 'Server와 Worker 커밋이 끝난 뒤에만 브라우저 스크립트가 배포됩니다.',
    },
    loadInvariant:
      '1단계(Load)는 격리 컴파일과 모듈 평가만 수행합니다. esbuild는 Server에서만 실행(유휴 시 자동 종료)되며 Worker는 createPluginRuntime으로 산출물을 직접 소비해 메모리 예산을 지킵니다.',
    stagingRollbackServer: {
      chip: '클로저 롤백 발동',
      detail:
        'Provider v2가 동기 setup 드라이런에서 예외를 던져 v1로 복귀하고, Provider v2에 대한 의존성을 기록한 Consumer v2도 Closure Rule에 따라 v1로 연쇄 롤백됩니다!',
      extra: '의존성이 없는 Web UI (pi.web.theme)는 스테이징을 통과해 업그레이드 집합에 그대로 남습니다.',
    },
    stagingRollbackWorker: {
      chip: '기록형 self 동기 검증',
      detail: '기록형 self가 부수효과 없이 객체 팩토리를 검증해 실제 문서를 오염시키지 않고 계약 결함을 조기에 드러냅니다.',
      extra: '영향받은 Provider와 Consumer는 이전 작업 재시작 목록에 들어가지 않습니다.',
    },
    stagingRollbackBrowser: {
      chip: 'Web UI 후보 준비 완료',
      detail: '독립된 Web UI 플러그인은 롤백 클로저에 포함되지 않아 3단계 원자 커밋 후 정상 업그레이드됩니다.',
      extra: '실패한 서버 플러그인의 미완성 계약이 브라우저로 유출되지 않습니다.',
    },
    stagingRollbackInvariant:
      '2단계(Staging Closure Rule): 동기 스테이징 드라이런은 부수효과 없는 기록형 self에서 실행됩니다. Provider v2가 예외를 내면 이를 의존 대상으로 기록한 변경된 Consumer도 클로저로 함께 v1로 복귀하며, 무관한 플러그인은 영향을 받지 않습니다.',
    stagingPassServer: {
      chip: '전체 스테이징 통과',
      detail: 'Provider v2, Consumer v2, Web UI v2 모두 기록형 self에서 계약 충돌 없이 동기 드라이런을 통과했습니다.',
      extra: '각 후속 객체의 기동 의존성을 기록해 4단계 활성화 장벽에서 사용합니다.',
    },
    stagingPassWorker: {
      chip: '의존 그래프 기록됨',
      detail: '새 팩토리는 영구 문서나 테이블에 아무것도 쓰지 않은 상태에서 모든 핸들과 계약 시그니처를 검증했습니다.',
      extra: '기존 v1 객체는 드라이런 중 전혀 중단되지 않습니다.',
    },
    stagingPassBrowser: {
      chip: '원자 커밋 대기',
      detail: '클라이언트는 v1을 계속 실행하며 3단계 레지스트리 전환 이후 새 번들을 받을 준비를 합니다.',
      extra: '엄격한 Server → Workers → Clients 순차 배포 순서를 따릅니다.',
    },
    stagingPassInvariant:
      '2단계(Synchronous Staging)는 기록형 self로 모든 팩토리와 의존 클로저를 사전 검증합니다. 드라이런을 통과한 플러그인 집합만 3단계 원자 커밋으로 진입합니다.',
    commitServerChipRollback: '부분 원자 커밋',
    commitServerChipFull: '전체 원자 커밋',
    commitServerDetailRollback:
      '단일 원자 배치로 충돌 없는 Web UI v2만 전환하고 Provider와 Consumer 계약 테이블은 v1에 견고하게 유지합니다.',
    commitServerDetailFull:
      '단일 원자 배치로 서비스 계약 테이블, 레지스트리, Facet 기여를 전환하고 미바인딩 계약을 기다리던 대기 요청을 깨웁니다.',
    commitServerExtra: '계약은 갱신됐는데 레지스트리는 아직 안 바뀐 중간 상태가 절대 생기지 않습니다.',
    commitWorkerChipRollback: '서비스 재시작 불필요',
    commitWorkerChipFull: '객체 restarted 표시',
    commitWorkerDetailRollback: 'Provider와 Consumer 모두 v1을 유지하며 기존 live Attempt가 제자리에서 계속 서비스합니다.',
    commitWorkerDetailFull:
      '영향받은 live 객체를 restarted로 표시해 4단계로 진입합니다. 이전 Attempt가 old: true 드레인을 맡고 새 요청은 후속 진입점에서 대기합니다.',
    commitWorkerExtraInFlight: '커밋 순간 이미 실행 중이던 호출 1건이 old: true로 분류되었습니다.',
    commitWorkerExtraIdle: '진행 중인 이전 호출이 없어 4단계에서 즉시 전환할 수 있습니다.',
    commitBrowser: {
      chip: '스크립트 배포 준비',
      detail: 'Server가 검증된 Web UI v2 산출물을 배포 매니페스트에 기록하고 탭에 재마운트 알림을 보낼 준비를 합니다.',
      extra: 'HeldStore가 보유한 원격 객체 핸들은 끊어지지 않고 유지됩니다.',
    },
    commitInvariantRollback:
      '3단계(Atomic Commit): 롤백 클로저 안의 Provider/Consumer는 v1 계약을 유지하고 무관한 Web UI v2만 원자 커밋되어 클러스터 전체의 강한 일관성을 지킵니다.',
    commitInvariantFull:
      '3단계(Atomic Commit): 호스트가 한 원자 배치에서 계약 테이블과 레지스트리를 전환합니다. 커밋 순간 이미 실행 중이던 호출은 자동으로 old: true로 분류되고, 새 호출은 후속 버전으로 라우팅됩니다.',
    rolloutRollbackServer: {
      chip: 'Web UI만 배포',
      detail: 'ReloadReport가 Provider 스테이징 오류와 Consumer 클로저 롤백을 보고하며 Web UI v2만 배포합니다.',
      extra: '서버 중단 0회이며 개발자가 Provider를 수정한 뒤 다시 Apply하면 됩니다.',
    },
    rolloutRollbackWorker: {
      chip: 'v1 무재시작 지속',
      detail: 'Provider와 Consumer가 v1에 남아 봉인 펜스나 Attempt 재시작을 발동할 필요가 없습니다.',
      extra: '진행 중인 업무 호출은 오류 변경의 영향을 전혀 받지 않습니다.',
    },
    rolloutRollbackBrowser: {
      chip: 'RemountAtApplies 완료',
      detail: '브라우저가 Web UI v2를 제자리 재마운트하며 HeldStore와 PageSlot을 보존하고 React 커밋을 두 번 추가 플러시해 이전 클로저를 해제합니다.',
      extra: '무관한 UI 업그레이드는 정상 반영됩니다.',
    },
    rolloutRollbackInvariant:
      '4단계 배포 결과: 실패한 변경은 2단계 클로저 규칙으로 격리되었고 서버는 v1으로 안정 실행되며, 의존성이 없는 Web UI v2는 정상적으로 RemountAtApplies 업그레이드를 마칩니다.',
    rolloutImmediateServer: {
      chip: 'Server v2 준비 완료',
      detail: 'Server가 Worker와 Browser로의 3단계 순차 배포(Server → Worker → Client)를 완료했습니다.',
      extra: '진행 중인 old: true 호출이 없어 드레인 소요 시간은 0 ms입니다.',
    },
    rolloutImmediateWorker: {
      chip: '대기 없이 v2 활성화',
      detail: '진행 중인 이전 호출이 없으므로 이전 Attempt가 네이티브 핸들을 즉시 닫고 후속 v2가 기존 문서와 테이블 위에서 활성화됩니다.',
      extra: '봉인 펜스를 블로킹 없이 통과했습니다.',
    },
    rolloutImmediateBrowser: {
      chip: 'RemountAtApplies 완료',
      detail: '클라이언트가 새 스크립트를 적용하고 RemountAtApplies를 실행합니다. HeldStore 상태와 PageSlot이 온전히 보존되며 추가 커밋 2회로 이전 alternate fiber 참조를 해제합니다.',
      extra: '사용자 스크롤 위치, 입력 초안, 세션 구독이 모두 그대로 유지됩니다.',
    },
    rolloutImmediateInvariant:
      '4단계(이전 작업 없음): 진행 중인 old: true 호출이 없으면 이전 Attempt가 즉시 봉인되어 핸들을 반납하고 후속 v2가 밀리초 단위로 인계하며, 브라우저 RemountAtApplies도 HeldStore와 PageSlot 상태를 잃지 않습니다.',
    rolloutTimeoutServer: {
      chip: '5s 봉인 상한 초과',
      detail: 'old: true 호출이 6.5s 걸려 reloadDrainTimeout = 5000ms를 초과해 봉인 펜스가 강제 발동했습니다!',
      extra: '리포트에 강제 봉인 이벤트를 기록해 느린 호출 하나가 핫 리로드를 영구 정지시키지 못하게 합니다.',
    },
    rolloutTimeoutWorker: {
      chip: '강제 봉인 → v2 활성화',
      detail: '봉인 펜스가 이전 Attempt의 네이티브 핸들을 강제 종료하고 후속 v2를 활성화합니다. 봉인 전 커밋된 쓰기는 온전히 보존되고 봉인 후 지연 쓰기는 거부됩니다.',
      extra: '구/신 Attempt가 같은 네이티브 리소스를 동시에 점유하거나 동시 쓰기로 문서를 훼손하는 일을 막습니다.',
    },
    rolloutTimeoutBrowser: {
      chip: 'RemountAtApplies 완료',
      detail: '후속 v2가 인계한 뒤 브라우저가 RemountAtApplies를 마치고 HeldStore가 PageSlot 손실 없이 v2에 자동 재바인딩됩니다.',
      extra: '추가 React 커밋 2회로 퇴역 플러그인 번들을 가리키던 클로저를 정리했습니다.',
    },
    rolloutTimeoutInvariant:
      '4단계 봉인 펜스 불변식 (6.5s > 5000ms): 느린 이전 호출이 reloadDrainTimeout을 넘기면 봉인 펜스가 이전 네이티브 핸들을 강제 종료하고 후속 버전을 활성화합니다. 봉인 전 커밋된 쓰기는 안전하게 보존되며 봉인 후 구 코드의 추가 기록은 차단됩니다.',
    rolloutGracefulServer: {
      chip: '3계층 순차 배포 완료',
      detail: 'Server → Worker → Browser가 순서대로 적용되었으며 ReloadReport는 모두 정상이고 restartNeeded = false입니다.',
      extra: 'old: true가 1.2s 만에 자연 드레인되어 5.0s 상한보다 훨씬 여유롭게 완료되었습니다.',
    },
    rolloutGracefulWorker: {
      chip: '1.2s 정상 드레인 → v2',
      detail: '이전 Attempt가 old: true(CallNode를 통해 전파된 신뢰 하위 호출 포함)를 1.2s 만에 마무리한 뒤 봉인·인계하여 후속 v2가 기존 문서 위에서 활성화됩니다.',
      extra: '드레인 중 도착한 새 요청은 새 버전 진입점에 자동 대기되어 누락이 전혀 없습니다.',
    },
    rolloutGracefulBrowser: {
      chip: 'RemountAtApplies 완료',
      detail: 'Worker 전환 후 브라우저가 RemountAtApplies를 실행합니다. HeldStore 구독과 PageSlot이 온전히 유지되고 React가 2회 추가 커밋으로 alternate fiber를 해제합니다.',
      extra: '전체 페이지 새로고침도 핫 리로드 메모리 누수도 없습니다.',
    },
    rolloutGracefulInvariant:
      '4단계 정상 드레인 불변식: 이전 Attempt는 커밋 순간 이미 실행 중이던 old: true 호출을 마저 끝내고(1.2s < 5000ms) 봉인한 뒤 후속 버전이 기존 문서와 테이블 위에서 즉시 활성화됩니다. 브라우저 RemountAtApplies도 HeldStore와 PageSlot을 보존합니다.',
    drainFenceHeading: '이전 작업 드레인 및 봉인 펜스 (SEAL FENCE)',
    drainChipBase: '베이스 변경 · 드레인 미진입',
    drainChipImmediate: '0 ms · 즉시 전환',
    drainChipTimeout: '6,500 ms > 5,000 ms · 강제 봉인',
    drainChipGraceful: '1,200 ms < 5,000 ms · 정상 드레인',
    meterLabel: '5000ms 봉인 상한 대비 이전 작업 드레인 소요 시간',
    fenceBeforeChip: '봉인 전 커밋된 쓰기',
    fenceBeforeDesc: '온전히 보존되며 후속 v2가 최신 문서 및 테이블 리비전 위에서 직접 활성화됩니다.',
    fenceAfterChip: '봉인 후 지연 쓰기',
    fenceAfterTimeoutDesc: '이전 네이티브 핸들이 강제 종료되고 후속 쓰기가 봉인 펜스에 의해 거부되어 구/신 버전 동시 쓰기 손상을 방지합니다.',
    fenceAfterCleanDesc: '이전 호출이 봉인 전에 자연 종료되어 지연 쓰기 충돌이 없습니다.',
    reportHeading: 'RELOADREPORT 구조화 리포트',
    invariantLabel: 'Chord 핫 리로드 불변식: ',
  },
}
