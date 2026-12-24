import type { SiteLocale } from '../../lib/i18n'

export type ScenarioId =
  | 'baseline'
  | 'inplace-reload'
  | 'uninstall-reinstall'
  | 'plan-mode'
  | 'remove-overwrite'

export type ReloadTiming = 'mid-phase' | 'next-phase'

export interface DurableAgentResolutionLabCopy {
  readonly actionsLabel: string
  readonly actionsToolbarAria: string
  readonly btnInplaceReload: string
  readonly btnUninstallReinstall: string
  readonly btnPlanMode: string
  readonly btnRemoveOverwrite: string
  readonly btnBaseline: string
  readonly timingLabel: string
  readonly timingAria: string
  readonly timingMidPhase: string
  readonly timingNextPhase: string
  readonly pipelineTitle: string
  readonly storedAgentLabel: string
  readonly step1Title: string
  readonly step2Title: string
  readonly step3Title: string
  readonly step4Title: string
  readonly sectionOrderPrefix: string
  readonly registryTitle: string
  readonly systemDiffTitle: string
  readonly notes: {
    readonly baseVenv: string
    readonly baseTiming: string
    readonly inplaceVenv: string
    readonly inplaceTiming: string
    readonly uninstallVenv: string
    readonly uninstallCoding: string
    readonly planExt: string
  }
  readonly wrappedTiming: (ownerVer: string) => string
  readonly baseline: {
    readonly storedAgent: string
    readonly bashOwner: string
    readonly sysLabel: string
    readonly cacheStatus: string
    readonly timingSummary: string
    readonly invariant: string
  }
  readonly inplaceReload: {
    readonly storedAgent: string
    readonly bashOwner: (activeVer: string) => string
    readonly midSysLabel: string
    readonly midSysJson: string
    readonly nextSysLabel: string
    readonly nextSysJson: string
    readonly midCacheStatus: string
    readonly nextCacheStatus: string
    readonly midTimingSummary: string
    readonly nextTimingSummary: string
    readonly midInvariant: string
    readonly nextInvariant: string
  }
  readonly uninstallReinstall: {
    readonly storedAgent: string
    readonly midCodingSelected: string
    readonly nextCodingSelected: string
    readonly midBashOwner: string
    readonly nextBashOwner: string
    readonly nextBashWrapped: string
    readonly midSysLabel: string
    readonly midSysJson: string
    readonly nextSysLabel1: string
    readonly nextSysLabel2: string
    readonly midCacheStatus: string
    readonly nextCacheStatus: string
    readonly midTimingSummary: string
    readonly nextTimingSummary: string
    readonly invariant: string
  }
  readonly planMode: {
    readonly filteredRead: string
    readonly filteredSubmitPlan: string
    readonly enterSysLabel: string
    readonly enterSysJson: string
    readonly exitSysLabel: string
    readonly cacheStatus: string
    readonly timingSummary: string
    readonly invariant: string
  }
  readonly removeOverwrite: {
    readonly storedAgent: string
    readonly editOwner: string
    readonly editWrapped: string
    readonly bashWrapped: string
    readonly filteredEditWarn: string
    readonly sysLabel: string
    readonly sysJson: string
    readonly cacheStatus: string
    readonly timingSummary: string
    readonly invariant: string
  }
}

export const DURABLE_AGENT_RESOLUTION_LAB_COPY: Record<
  SiteLocale,
  DurableAgentResolutionLabCopy
> = {
  en: {
    actionsLabel: 'Registry & config actions',
    actionsToolbarAria: 'Extension registry and agent configuration lab actions',
    btnInplaceReload: 'In-place reload install',
    btnUninstallReinstall: 'uninstall then install (moves to end)',
    btnPlanMode: 'Enable Plan Mode preset',
    btnRemoveOverwrite: 'Demo chained {remove} overwrite bug',
    btnBaseline: 'Reset to baseline',
    timingLabel: 'Hot-reload observation point',
    timingAria: 'Hot-reload phase timing switch',
    timingMidPhase: 'Mid-phase (keeps start snapshot)',
    timingNextPhase: 'Next phase (reads new snapshot)',
    pipelineTitle: 'PI.AGENT 4-STEP RESOLUTION PIPELINE (D.7.3 · derived on demand, never written to disk)',
    storedAgentLabel: 'On-disk pi.agent',
    step1Title: 'Select extensions in order',
    step2Title: 'Replace duplicates in place (last wins)',
    step3Title: 'Wrap winning tools by name',
    step4Title: 'Filter output tools & sections',
    sectionOrderPrefix: 'Section order: ',
    registryTitle: 'IN-MEMORY REGISTRY INSTALL ORDER (POSITION = PRIORITY)',
    systemDiffTitle: 'PI.SYSTEM POSITIONAL DIFF & CACHE IMPACT (D.7.7)',
    notes: {
      baseVenv: 'Replaces bash in place',
      baseTiming: 'Wraps the winning bash by name',
      inplaceVenv: 'Same-name install replaces v1→v2 in place',
      inplaceTiming: 'Continues wrapping the new bash',
      uninstallVenv: 'Now at position #1',
      uninstallCoding: 'Reinstalled at the end after uninstall!',
      planExt: 'Example 27 Plan Mode extension',
    },
    wrappedTiming: (ownerVer) => `${ownerVer} + timing wrapper`,
    baseline: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // extensions/tools unset → follow host defaults',
      bashOwner: 'venv v1 (replaces coding in place)',
      sysLabel: 'Baseline pi.system #10 (no new entry appended when unchanged)',
      cacheStatus: 'Prompt Cache HIT (stable baseline)',
      timingSummary:
        'By default, later extensions (venv) replace same-named tools in place, and wrappers (timing) decorate the final winner.',
      invariant:
        'pi.agent stores names only, never code; resolution strictly runs 4 steps: select extensions in order → collect and overwrite duplicates in place → wrap winners → filter tools.',
    },
    inplaceReload: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // zero disk writes! Hot reload never touches pi.agent',
      bashOwner: (activeVer) => `venv ${activeVer} (same slot, in-place override)`,
      midSysLabel: 'Mid-phase: no new pi.system (continues using start snapshot v1)',
      midSysJson:
        '// Active pi.tool / phase keeps its startup registry snapshot → returns "v1", never interrupted',
      nextSysLabel: 'Next phase · 1 local positional diff only (section order fully preserved)',
      nextSysJson:
        '{ "sections": { "venv_env": "<venv_env>python 3.13 (v2)</venv_env>" } } // preamble and cwd stay untouched in place',
      midCacheStatus: 'Prompt Cache 100% HIT (phase snapshot pinned to v1)',
      nextCacheStatus: 'Prompt Cache prefix HIT (tail section patched in place)',
      midTimingSummary:
        'Mid-phase view: in-flight tool calls still hold the startup v1 snapshot and return "v1"; a same-name install never signals or interrupts running work.',
      nextTimingSummary:
        'Next-phase view: the new phase acquires the v2 snapshot while extension order and slots stay intact; if section text changed, only 1 single-key patch is appended.',
      midInvariant:
        'A same-name install(v2) mid-run never interrupts the active phase (D.7.8): lookup, hooks, execution, and settlement within one phase remain pinned to the same registry snapshot (v1).',
      nextInvariant:
        'Same-name install replaces in place and preserves installation order, keeping tool priority, wrapper chains, and section order stable without breaking the Prompt Cache prefix!',
    },
    uninstallReinstall: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // follows host default install order',
      midCodingSelected: 'coding (v1 · snapshot pinned)',
      nextCodingSelected: 'coding (v2 · wins at end!)',
      midBashOwner: 'venv v1 (active phase unchanged)',
      nextBashOwner: 'coding v2 (reverses & overrides venv!)',
      nextBashWrapped: 'coding v2 + timing wrapper (winner reversed!)',
      midSysLabel: 'Mid-phase: not committed yet (keeps old snapshot order)',
      midSysJson: '// Reordering impact fires all at once on the next generation prepare',
      nextSysLabel1: 'Reorder entry 1/2 (clears all old sections)',
      nextSysLabel2: 'Reorder entry 2/2 (rebuilds all in new order · src/harness/prompt.ts)',
      midCacheStatus: 'Still valid in active phase (guaranteed miss next phase)',
      nextCacheStatus: 'Prompt Cache MISS (section reorder forces 2-entry full rewrite!)',
      midTimingSummary:
        'The current phase has not re-resolved yet and still sees the old order; once the next phase begins, the reordering fallout hits.',
      nextTimingSummary:
        "Uninstalling and reinstalling pushes coding to the end of the registry: coding's bash now overrides venv's bash, and the changed section order forces the Harness to emit two pi.system entries, completely busting the Prompt Cache!",
      invariant:
        'Never substitute uninstall + install for hot reload! Position equals priority: moving to the end flips same-named tool winners, and a single diff cannot move section positions — forcing "delete all + rebuild all" across two pi.system entries and invalidating the Prompt Cache.',
    },
    planMode: {
      filteredRead: 'read (kept in stored list order)',
      filteredSubmitPlan: 'submit_plan (added)',
      enterSysLabel: 'Enter Plan Mode · single incremental pi.system (Example 27)',
      enterSysJson:
        '{ "sections": { "plan_mode": "<plan_mode>Read-only planning...</plan_mode>" }, "toolsAdded": ["submit_plan"], "toolsRemoved": ["write","edit","bash"] }',
      exitSysLabel: 'On exit: configure({ extensions: null, tools: null })',
      cacheStatus: 'Prompt Cache prefix HIT (only appends/removes tail plan_mode)',
      timingSummary:
        'Plan Mode never mutates the registry; it only writes names via configure(). preamble / cwd / read stay in place, leaving the cache prefix intact.',
      invariant:
        'Example 27 best practice: enter read-only planning with extensions: { add: [Plan] } plus an explicit tools list; appends just 1 lightweight system patch, and passing null on exit restores host defaults.',
    },
    removeOverwrite: {
      storedAgent:
        'Call 1: configure({ tools: { remove: ["edit"] } }) → Call 2: configure({ tools: { remove: ["bash"] } }) ⇒ Disk only has { tools: { remove: ["bash"] } }!',
      editOwner: 'coding v1 (unexpectedly restored!)',
      editWrapped: 'coding v1 (no longer filtered)',
      bashWrapped: 'venv v1 + timing wrapper (will be filtered)',
      filteredEditWarn: 'edit ⚠ unexpectedly restored to model!',
      sysLabel: 'pi.system patch after Call 2 (edit shows up in toolsAdded!)',
      sysJson:
        '{ "toolsAdded": ["edit"], "toolsRemoved": ["bash"] } // Two { remove } calls do NOT accumulate!',
      cacheStatus: 'Tool declaration churn (edit unexpectedly returned, mutating tool list)',
      timingSummary:
        'configure() replaces each field wholesale — { remove } lists never accumulate! Removing edit then removing bash leaves only bash removed, re-exposing edit to the model.',
      invariant:
        'Spec §2.2 pitfall: each provided field in configure() replaces the prior value wholesale (null clears, undefined keeps). UI toggles must read the current remove list first and write the merged ["edit", "bash"]!',
    },
  },
  'zh-CN': {
    actionsLabel: '注册表与配置动作',
    actionsToolbarAria: '扩展注册表与智能体配置实验动作栏',
    btnInplaceReload: '同名热重载 install',
    btnUninstallReinstall: '先 uninstall 再 install 移到末尾',
    btnPlanMode: '启用 Plan Mode 预设',
    btnRemoveOverwrite: '演示连续 {remove} 覆盖误用',
    btnBaseline: '恢复默认基线',
    timingLabel: '热重载观察点',
    timingAria: '热重载生效阶段时机切换',
    timingMidPhase: '阶段中途（沿用启动快照）',
    timingNextPhase: '下一阶段（读取新快照）',
    pipelineTitle: 'PI.AGENT 4 步解析管线（D.7.3 · 不写存储，每次决策现场派生）',
    storedAgentLabel: '磁盘 pi.agent',
    step1Title: '按序选择扩展',
    step2Title: '同名原位替换（后者胜）',
    step3Title: '按名包装胜出者',
    step4Title: '过滤输出工具与区段',
    sectionOrderPrefix: '区段序：',
    registryTitle: '进程内存 REGISTRY 安装顺序（位置即优先级）',
    systemDiffTitle: 'PI.SYSTEM 位置 DIFF 与缓存影响（D.7.7）',
    notes: {
      baseVenv: '原位替换 bash',
      baseTiming: '按名称包装胜出的 bash',
      inplaceVenv: '同名 install 原位替换 v1→v2',
      inplaceTiming: '继续包装新 bash',
      uninstallVenv: '现在排第 1 位',
      uninstallCoding: '卸载后重装移到了末尾！',
      planExt: '示例 27 计划模式扩展',
    },
    wrappedTiming: (ownerVer) => `${ownerVer} + timing 包装`,
    baseline: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // extensions/tools 未设置 → 跟随宿主默认',
      bashOwner: 'venv v1（原位替换 coding）',
      sysLabel: '基线 pi.system #10（无变更时不追加新条目）',
      cacheStatus: 'Prompt Cache 命中（基线稳定）',
      timingSummary: '默认状态下，同名工具由靠后的扩展（venv）原位替换，包装器（timing）装饰最终胜出者。',
      invariant:
        'pi.agent 只存名称不存代码；解析严格走 4 步：按序选择扩展 → 按序收集并原位覆盖同名项 → 包装胜出者 → 过滤工具。',
    },
    inplaceReload: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // 磁盘零写入！热重载不触及 pi.agent',
      bashOwner: (activeVer) => `venv ${activeVer}（位置不变，原位覆盖）`,
      midSysLabel: '当前阶段中途：无新 pi.system（继续使用启动快照 v1）',
      midSysJson: '// 当前运行中的 pi.tool / 阶段保留启动时的注册表快照 → 返回 "v1"，绝不打断',
      nextSysLabel: '下一阶段 · 仅 1 条局部位置 diff（区段顺序完全保留）',
      nextSysJson:
        '{ "sections": { "venv_env": "<venv_env>python 3.13 (v2)</venv_env>" } } // preamble、cwd 保持原位不动',
      midCacheStatus: 'Prompt Cache 100% 命中（阶段快照固定为 v1）',
      nextCacheStatus: 'Prompt Cache 前缀命中（仅尾段原地补丁）',
      midTimingSummary:
        '阶段中途观察：正在执行的工具调用仍持有启动时的 v1 快照并返回 "v1"，同名 install 绝不会发信号打断在途工作。',
      nextTimingSummary:
        '下一阶段观察：新阶段取得 v2 快照，扩展顺序与位置未变，若区段文本有更新只追加 1 条单键补丁。',
      midInvariant:
        '运行期间同名 install(v2) 不会打断当前阶段（D.7.8）：同一阶段内查找、钩子、执行与结算固定使用同一份注册表快照（v1）。',
      nextInvariant:
        '同名 install 原位替换保留安装顺序，因此工具优先级、包装链与区段顺序全部稳定，不会破坏提示词缓存前缀！',
    },
    uninstallReinstall: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // 跟随宿主默认安装顺序',
      midCodingSelected: 'coding (v1 · 快照保留)',
      nextCodingSelected: 'coding (v2 · 末尾胜出！)',
      midBashOwner: 'venv v1（当前阶段未切换）',
      nextBashOwner: 'coding v2（反转覆盖 venv！）',
      nextBashWrapped: 'coding v2 + timing 包装（胜出者已反转！）',
      midSysLabel: '当前阶段中途：暂未提交（保留旧快照顺序）',
      midSysJson: '// 重排效果将在下一个 generation prepare 时一次性爆发',
      nextSysLabel1: '重排条目 1/2（清空全部旧区段）',
      nextSysLabel2: '重排条目 2/2（按新顺序全量重建 · src/harness/prompt.ts）',
      midCacheStatus: '当前阶段暂未失效（下一阶段必失效）',
      nextCacheStatus: 'Prompt Cache MISS（区段重排触发双条目全量重写！）',
      midTimingSummary: '当前阶段尚未重新解析，仍看到旧顺序；一旦进入下一阶段，重排后果就会显现。',
      nextTimingSummary:
        '卸载后重装将 coding 推到注册表末尾：不仅 coding 的 bash 反向覆盖了 venv 的 bash，而且区段顺序改变迫使 Harness 写入两条 pi.system 条目，彻底击穿提示词缓存！',
      invariant:
        '切忌用 uninstall + install 代替热重载！位置即优先级：移到末尾会改变同名工具胜者，且单条补丁无法移动区段位置，必须写“全删 + 全建”两条 pi.system，造成 Prompt Cache 失效。',
    },
    planMode: {
      filteredRead: 'read（按存储列表顺序保留）',
      filteredSubmitPlan: 'submit_plan（新增）',
      enterSysLabel: '进入 Plan Mode · 单条增量 pi.system（示例 27）',
      enterSysJson:
        '{ "sections": { "plan_mode": "<plan_mode>只读规划...</plan_mode>" }, "toolsAdded": ["submit_plan"], "toolsRemoved": ["write","edit","bash"] }',
      exitSysLabel: '退出时 configure({ extensions: null, tools: null })',
      cacheStatus: 'Prompt Cache 前缀命中（仅末尾增删 plan_mode）',
      timingSummary:
        'Plan Mode 不改动注册表，只通过 configure() 写入名称；preamble / cwd / read 均保留原位，缓存前缀不受破坏。',
      invariant:
        '示例 27 最佳实践：用 extensions: { add: [Plan] } 与显式 tools 列表切换只读计划模式；只追加 1 条轻量系统补丁，退出时置 null 即恢复跟随宿主默认值。',
    },
    removeOverwrite: {
      storedAgent:
        '调用1: configure({ tools: { remove: ["edit"] } }) → 调用2: configure({ tools: { remove: ["bash"] } }) ⇒ 磁盘仅剩 { tools: { remove: ["bash"] } }！',
      editOwner: 'coding v1（意外复活！）',
      editWrapped: 'coding v1（不再被过滤）',
      bashWrapped: 'venv v1 + timing 包装（将被过滤）',
      filteredEditWarn: 'edit ⚠ 意外恢复给模型！',
      sysLabel: '第二次调用后的 pi.system 补丁（edit 竟出现在 toolsAdded！）',
      sysJson: '{ "toolsAdded": ["edit"], "toolsRemoved": ["bash"] } // 两次 { remove } 不会累加！',
      cacheStatus: '工具声明抖动（edit 意外回归，触发工具区变更）',
      timingSummary:
        'configure() 对每个字段执行整体替换，{ remove } 列表绝不累加！先删 edit 再删 bash，结果只有 bash 被删，edit 重新暴露给模型。',
      invariant:
        '规范 §2.2 陷阱：configure() 中给定字段整体替换旧值，null 清除，undefined 不改。UI 开关必须先读取当前 remove 列表，合并写入 ["edit", "bash"]！',
    },
  },
  ja: {
    actionsLabel: 'レジストリと設定アクション',
    actionsToolbarAria: '拡張レジストリとエージェント設定ラボのアクションバー',
    btnInplaceReload: '同名ホットリロード install',
    btnUninstallReinstall: 'uninstall 後に install（末尾へ移動）',
    btnPlanMode: 'Plan Mode プリセットを有効化',
    btnRemoveOverwrite: '連続 {remove} 上書き誤用を再現',
    btnBaseline: 'デフォルト基準に戻す',
    timingLabel: 'ホットリロード観測時点',
    timingAria: 'ホットリロード反映フェーズのタイミング切替',
    timingMidPhase: 'フェーズ途中（開始スナップショット継続）',
    timingNextPhase: '次フェーズ（新スナップショット取得）',
    pipelineTitle: 'PI.AGENT 4 ステップ解決パイプライン（D.7.3 · ストレージ非書き込み・判断ごとにオンデマンド導出）',
    storedAgentLabel: 'ディスク上の pi.agent',
    step1Title: '登録順に拡張を選択',
    step2Title: '同名項目をインプレース上書き（後勝ち）',
    step3Title: '勝者ツールを名前でラップ',
    step4Title: '出力ツールとセクションをフィルタ',
    sectionOrderPrefix: 'セクション順：',
    registryTitle: 'プロセスメモリ REGISTRY の登録順（位置が優先度）',
    systemDiffTitle: 'PI.SYSTEM 位置 DIFF とキャッシュへの影響（D.7.7）',
    notes: {
      baseVenv: 'bash をインプレース置換',
      baseTiming: '勝者の bash を名前でラップ',
      inplaceVenv: '同名 install で v1→v2 をインプレース置換',
      inplaceTiming: '新しい bash を引き続きラップ',
      uninstallVenv: '現在は 1 番目に配置',
      uninstallCoding: 'アンインストール後の再登録で末尾へ移動！',
      planExt: '例 27 の Plan Mode 拡張',
    },
    wrappedTiming: (ownerVer) => `${ownerVer} + timing ラッパー`,
    baseline: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // extensions/tools 未設定 → ホスト既定値に追従',
      bashOwner: 'venv v1（coding をインプレース置換）',
      sysLabel: '基準 pi.system #10（変更なし時は新規エントリ未追記）',
      cacheStatus: 'Prompt Cache ヒット（基準状態で安定）',
      timingSummary:
        'デフォルト状態では、同名ツールは後続の拡張（venv）がインプレースで上書きし、ラッパー（timing）が最終勝者を装飾します。',
      invariant:
        'pi.agent は名前のみを保存しコードは保持しません。解決は厳密に 4 段階（順に拡張を選択 → 順に収集して同名項目をインプレース上書き → 勝者をラップ → ツールをフィルタ）で実行されます。',
    },
    inplaceReload: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // ディスク書き込みゼロ！ホットリロードは pi.agent に触れない',
      bashOwner: (activeVer) => `venv ${activeVer}（位置不変・インプレース上書き）`,
      midSysLabel: '現フェーズ途中：新規 pi.system なし（開始スナップショット v1 を継続使用）',
      midSysJson:
        '// 実行中の pi.tool / フェーズは開始時のレジストリスナップショットを保持 → "v1" を返し中断しない',
      nextSysLabel: '次フェーズ · 局所的な位置 diff 1 件のみ（セクション順序を完全維持）',
      nextSysJson:
        '{ "sections": { "venv_env": "<venv_env>python 3.13 (v2)</venv_env>" } } // preamble と cwd は元の位置のまま',
      midCacheStatus: 'Prompt Cache 100% ヒット（フェーズスナップショットは v1 に固定）',
      nextCacheStatus: 'Prompt Cache プレフィックスヒット（末尾セクションのみインプレースパッチ）',
      midTimingSummary:
        'フェーズ途中の観測：実行中のツール呼び出しは開始時の v1 スナップショットを保持したまま "v1" を返します。同名 install が進行中の処理へ割り込むことはありません。',
      nextTimingSummary:
        '次フェーズの観測：新しいフェーズで v2 スナップショットを取得します。拡張の順序と位置は変わらず、セクション本文の更新があっても単一キーのパッチ 1 件のみ追記されます。',
      midInvariant:
        '実行中の同名 install(v2) は現在のフェーズを中断しません（D.7.8）。同一フェーズ内の検索・フック・実行・精算はすべて同じレジストリスナップショット（v1）に固定されます。',
      nextInvariant:
        '同名 install によるインプレース置換は登録順序を保つため、ツール優先度・ラップ連鎖・セクション順序がすべて安定し、プロンプトキャッシュのプレフィックスを壊しません！',
    },
    uninstallReinstall: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // ホストのデフォルト登録順に追従',
      midCodingSelected: 'coding (v1 · スナップショット維持)',
      nextCodingSelected: 'coding (v2 · 末尾で後勝ち！)',
      midBashOwner: 'venv v1（現フェーズ未切替）',
      nextBashOwner: 'coding v2（venv を逆転上書き！）',
      nextBashWrapped: 'coding v2 + timing ラッパー（勝者が逆転！）',
      midSysLabel: '現フェーズ途中：未コミット（旧スナップショット順序を維持）',
      midSysJson: '// 並び替えの影響は次の generation prepare で一気に顕在化する',
      nextSysLabel1: '再配置エントリ 1/2（旧セクションを全削除）',
      nextSysLabel2: '再配置エントリ 2/2（新順序で全量再構築 · src/harness/prompt.ts）',
      midCacheStatus: '現フェーズでは未失効（次フェーズで必ず失効）',
      nextCacheStatus: 'Prompt Cache MISS（セクション再配置で 2 エントリ全量書き換え！）',
      midTimingSummary:
        '現フェーズでは再解決が走っていないため旧順序のまま見えますが、次フェーズへ入った瞬間に再配置の影響が一気に現れます。',
      nextTimingSummary:
        'アンインストール後に再登録すると coding がレジストリ末尾へ押し出されます。coding の bash が venv の bash を逆転上書きするだけでなく、セクション順序の変化により Harness が pi.system エントリを 2 件書き込む羽目になり、プロンプトキャッシュが完全に失効します！',
      invariant:
        'ホットリロードの代わりに uninstall + install を使ってはいけません！位置が優先度を決めるため、末尾へ移動すると同名ツールの勝者が変わり、単一パッチではセクション位置を動かせないため「全削除＋全再構築」の 2 件の pi.system 書き込みが発生して Prompt Cache が失効します。',
    },
    planMode: {
      filteredRead: 'read（保存リストの順序で保持）',
      filteredSubmitPlan: 'submit_plan（追加）',
      enterSysLabel: 'Plan Mode 開始 · 単一差分 pi.system（例 27）',
      enterSysJson:
        '{ "sections": { "plan_mode": "<plan_mode>読み取り専用の計画立案...</plan_mode>" }, "toolsAdded": ["submit_plan"], "toolsRemoved": ["write","edit","bash"] }',
      exitSysLabel: '終了時 configure({ extensions: null, tools: null })',
      cacheStatus: 'Prompt Cache プレフィックスヒット（末尾の plan_mode のみ追加・削除）',
      timingSummary:
        'Plan Mode はレジストリを変更せず、configure() で名前のみを書き込みます。preamble / cwd / read は元の位置を保つためキャッシュプレフィックスが崩れません。',
      invariant:
        '例 27 のベストプラクティス：extensions: { add: [Plan] } と明示的な tools リストで読み取り専用の計画モードへ切り替え、軽量なシステムパッチを 1 件だけ追記します。終了時に null を設定すればホスト既定値へ復帰します。',
    },
    removeOverwrite: {
      storedAgent:
        '呼出1: configure({ tools: { remove: ["edit"] } }) → 呼出2: configure({ tools: { remove: ["bash"] } }) ⇒ ディスク上には { tools: { remove: ["bash"] } } のみ残存！',
      editOwner: 'coding v1（意図せず復活！）',
      editWrapped: 'coding v1（フィルタ対象外に復帰）',
      bashWrapped: 'venv v1 + timing ラッパー（フィルタで除外）',
      filteredEditWarn: 'edit ⚠ モデルへ意図せず復活！',
      sysLabel: '2 回目の呼び出し後の pi.system パッチ（edit が toolsAdded に出現！）',
      sysJson:
        '{ "toolsAdded": ["edit"], "toolsRemoved": ["bash"] } // 2 回の { remove } は累積されない！',
      cacheStatus: 'ツール宣言の揺らぎ（edit が意図せず復帰しツール領域が変化）',
      timingSummary:
        'configure() は各フィールドを丸ごと置換するため、{ remove } リストは決して累積されません！edit を除外してから bash を除外すると、結果的に bash だけが除外され、edit がモデルへ再露出します。',
      invariant:
        '仕様 §2.2 の落とし穴：configure() では指定されたフィールドが旧値を丸ごと置換し、null で消去、undefined で無変更となります。UI トグルは現在の remove リストを読み取ってから ["edit", "bash"] をマージして書き込む必要があります！',
    },
  },
  ko: {
    actionsLabel: '레지스트리 및 설정 작업',
    actionsToolbarAria: '확장 레지스트리 및 에이전트 설정 랩 작업 도구 모음',
    btnInplaceReload: '동일 이름 핫 리로드 install',
    btnUninstallReinstall: 'uninstall 후 install (끝으로 이동)',
    btnPlanMode: 'Plan Mode 프리셋 활성화',
    btnRemoveOverwrite: '연속 {remove} 덮어쓰기 오용 시연',
    btnBaseline: '기본 기준선으로 복원',
    timingLabel: '핫 리로드 관찰 시점',
    timingAria: '핫 리로드 반영 단계 시점 전환',
    timingMidPhase: '단계 도중 (시작 스냅샷 유지)',
    timingNextPhase: '다음 단계 (새 스냅샷 읽기)',
    pipelineTitle: 'PI.AGENT 4단계 해석 파이프라인 (D.7.3 · 디스크에 쓰지 않고 매 결정마다 즉시 파생)',
    storedAgentLabel: '디스크 pi.agent',
    step1Title: '순서대로 확장 선택',
    step2Title: '동일 이름 제자리 교체 (나중 확장이 승자)',
    step3Title: '이름 기준으로 승자 래핑',
    step4Title: '출력 도구 및 섹션 필터링',
    sectionOrderPrefix: '섹션 순서: ',
    registryTitle: '프로세스 메모리 REGISTRY 설치 순서 (위치가 곧 우선순위)',
    systemDiffTitle: 'PI.SYSTEM 위치 DIFF 및 캐시 영향 (D.7.7)',
    notes: {
      baseVenv: 'bash를 제자리 교체',
      baseTiming: '승자 bash를 이름으로 래핑',
      inplaceVenv: '동일 이름 install로 v1→v2 제자리 교체',
      inplaceTiming: '새 bash를 계속 래핑',
      uninstallVenv: '현재 1번 위치',
      uninstallCoding: '제거 후 재설치되어 맨 끝으로 이동!',
      planExt: '예제 27 Plan Mode 확장',
    },
    wrappedTiming: (ownerVer) => `${ownerVer} + timing 래핑`,
    baseline: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // extensions/tools 미설정 → 호스트 기본값 따름',
      bashOwner: 'venv v1 (coding 제자리 교체)',
      sysLabel: '기준 pi.system #10 (변경 없으면 새 항목 추가 안 함)',
      cacheStatus: 'Prompt Cache 적중 (안정적 기준선)',
      timingSummary:
        '기본 상태에서는 같은 이름의 도구를 뒤쪽 확장(venv)이 제자리에서 교체하고, 래퍼(timing)가 최종 승자를 감쌉니다.',
      invariant:
        'pi.agent는 코드가 아니라 이름만 저장합니다. 해석은 엄격히 4단계(순서대로 확장 선택 → 순서대로 수집하며 동명 항목 제자리 덮어쓰기 → 승자 래핑 → 도구 필터링)로 진행됩니다.',
    },
    inplaceReload: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // 디스크 쓰기 0회! 핫 리로드는 pi.agent를 건드리지 않음',
      bashOwner: (activeVer) => `venv ${activeVer} (위치 불변, 제자리 덮어쓰기)`,
      midSysLabel: '현재 단계 도중: 새 pi.system 없음 (시작 스냅샷 v1 계속 사용)',
      midSysJson:
        '// 실행 중인 pi.tool / 단계는 시작 시점의 레지스트리 스냅샷을 유지 → "v1" 반환, 절대 중단 안 됨',
      nextSysLabel: '다음 단계 · 국소 위치 diff 1건만 추가 (섹션 순서 완전 보존)',
      nextSysJson:
        '{ "sections": { "venv_env": "<venv_env>python 3.13 (v2)</venv_env>" } } // preamble, cwd는 제자리 유지',
      midCacheStatus: 'Prompt Cache 100% 적중 (단계 스냅샷 v1 고정)',
      nextCacheStatus: 'Prompt Cache 프리픽스 적중 (마지막 섹션만 제자리 패치)',
      midTimingSummary:
        '단계 도중 관찰: 실행 중인 도구 호출은 시작 시점의 v1 스냅샷을 유지한 채 "v1"을 반환하며, 동일 이름 install은 진행 중인 작업에 절대 중단 신호를 보내지 않습니다.',
      nextTimingSummary:
        '다음 단계 관찰: 새 단계가 v2 스냅샷을 가져오더라도 확장 순서와 위치는 변하지 않으며, 섹션 텍스트가 바뀌었을 때만 단일 키 패치 1건을 추가합니다.',
      midInvariant:
        '실행 중 동일 이름 install(v2)은 현재 단계를 중단하지 않습니다 (D.7.8). 같은 단계 내 조회, 훅, 실행, 정산은 모두 동일한 레지스트리 스냅샷(v1)에 고정됩니다.',
      nextInvariant:
        '동일 이름 install의 제자리 교체는 설치 순서를 유지하므로 도구 우선순위, 래핑 체인, 섹션 순서가 모두 안정적이며 프롬프트 캐시 프리픽스를 깨뜨리지 않습니다!',
    },
    uninstallReinstall: {
      storedAgent: '{ model: "claude-sonnet-4-5" } // 호스트 기본 설치 순서 따름',
      midCodingSelected: 'coding (v1 · 스냅샷 유지)',
      nextCodingSelected: 'coding (v2 · 맨 끝 승자!)',
      midBashOwner: 'venv v1 (현재 단계 미전환)',
      nextBashOwner: 'coding v2 (venv를 역전 덮어쓰기!)',
      nextBashWrapped: 'coding v2 + timing 래핑 (승자 역전됨!)',
      midSysLabel: '현재 단계 도중: 아직 커밋되지 않음 (이전 스냅샷 순서 유지)',
      midSysJson: '// 순서 변경 여파는 다음 generation prepare 시점에 한꺼번에 발생',
      nextSysLabel1: '재정렬 항목 1/2 (기존 섹션 전부 삭제)',
      nextSysLabel2: '재정렬 항목 2/2 (새 순서로 전체 재구성 · src/harness/prompt.ts)',
      midCacheStatus: '현재 단계는 아직 유효 (다음 단계에서 반드시 무효화)',
      nextCacheStatus: 'Prompt Cache MISS (섹션 재정렬로 2개 항목 전체 재작성 발생!)',
      midTimingSummary:
        '현재 단계는 아직 재해석되지 않아 이전 순서가 보이지만, 다음 단계에 진입하는 즉시 재정렬 후폭풍이 드러납니다.',
      nextTimingSummary:
        '제거 후 재설치하면 coding이 레지스트리 맨 끝으로 밀려납니다. coding의 bash가 venv의 bash를 역전 덮어쓰는 것은 물론, 섹션 순서가 바뀌어 Harness가 pi.system 항목 2개를 써야 하므로 프롬프트 캐시가 완전히 무효화됩니다!',
      invariant:
        '핫 리로드 대신 uninstall + install을 절대 사용하지 마세요! 위치가 곧 우선순위이므로 맨 끝으로 밀리면 동명 도구의 승자가 뒤바뀌고, 단일 패치로는 섹션 위치를 옮길 수 없어 "전체 삭제 + 전체 재구성" pi.system 항목 2개를 기록하게 되어 Prompt Cache가 깨집니다.',
    },
    planMode: {
      filteredRead: 'read (저장 목록 순서대로 유지)',
      filteredSubmitPlan: 'submit_plan (추가됨)',
      enterSysLabel: 'Plan Mode 진입 · 단일 증분 pi.system (예제 27)',
      enterSysJson:
        '{ "sections": { "plan_mode": "<plan_mode>읽기 전용 계획...</plan_mode>" }, "toolsAdded": ["submit_plan"], "toolsRemoved": ["write","edit","bash"] }',
      exitSysLabel: '종료 시 configure({ extensions: null, tools: null })',
      cacheStatus: 'Prompt Cache 프리픽스 적중 (끝부분 plan_mode만 추가/제거)',
      timingSummary:
        'Plan Mode는 레지스트리를 건드리지 않고 configure()로 이름만 기록합니다. preamble / cwd / read가 제자리를 유지해 캐시 프리픽스가 손상되지 않습니다.',
      invariant:
        '예제 27 모범 사례: extensions: { add: [Plan] }와 명시적 tools 목록으로 읽기 전용 계획 모드로 전환하면 경량 시스템 패치 1건만 추가되며, 종료 시 null을 넘기면 호스트 기본값 추종으로 즉시 복원됩니다.',
    },
    removeOverwrite: {
      storedAgent:
        '호출1: configure({ tools: { remove: ["edit"] } }) → 호출2: configure({ tools: { remove: ["bash"] } }) ⇒ 디스크에는 { tools: { remove: ["bash"] } }만 남음!',
      editOwner: 'coding v1 (예기치 않게 부활!)',
      editWrapped: 'coding v1 (더 이상 필터링되지 않음)',
      bashWrapped: 'venv v1 + timing 래핑 (필터링될 예정)',
      filteredEditWarn: 'edit ⚠ 모델에 예기치 않게 복원됨!',
      sysLabel: '두 번째 호출 후 pi.system 패치 (edit가 toolsAdded에 등장!)',
      sysJson:
        '{ "toolsAdded": ["edit"], "toolsRemoved": ["bash"] } // 두 번의 { remove }는 누적되지 않음!',
      cacheStatus: '도구 선언 출렁임 (edit가 예기치 않게 복귀해 도구 영역 변경)',
      timingSummary:
        'configure()는 각 필드를 통째로 교체하므로 { remove } 목록은 절대 누적되지 않습니다! edit를 뺀 뒤 bash를 빼면 결과적으로 bash만 제외되고 edit는 모델에 다시 노출됩니다.',
      invariant:
        '명세 §2.2 함정: configure()에 전달된 필드는 이전 값을 통째로 덮어쓰며 null은 삭제, undefined는 유지합니다. UI 토글은 현재 remove 목록을 먼저 읽어 ["edit", "bash"]로 병합해 기록해야 합니다!',
    },
  },
}
