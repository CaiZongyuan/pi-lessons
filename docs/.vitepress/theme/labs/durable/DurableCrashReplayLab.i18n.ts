import type { SiteLocale } from '../../lib/i18n'

export interface ZoneSpec {
  readonly id: number
  readonly short: string
  readonly label: string
  readonly ramText: string
  readonly worldBefore: string
  readonly diskCheckpoint: string
  readonly diskLiveOutput: string
}

export interface DurableCrashReplayLabCopy {
  readonly sliderHeading: string
  readonly sliderAria: string
  readonly sliderThumbAria: string
  readonly toolbarAria: string
  readonly presetDeploy: string
  readonly presetFetch: string
  readonly storedPolicyLabel: string
  readonly storedPolicyAria: string
  readonly policyUnsafeDefault: string
  readonly currentPolicyLabel: string
  readonly currentPolicyAria: string
  readonly policyMissing: string
  readonly simulateReplayBtn: string
  readonly indistTitleActive: string
  readonly indistTitleIdle: string
  readonly formatIndistHit: (zone: number) => string
  readonly indistHintIdle: string
  readonly indistWorldLabel: string
  readonly indistZone1Label: string
  readonly indistZone1Before: string
  readonly indistZone1Strong: string
  readonly indistZone1After: string
  readonly indistZone2Label: string
  readonly indistZone2Before: string
  readonly indistZone2Strong: string
  readonly indistZone2After: string
  readonly indistDiskLabel: string
  readonly ramHeading: string
  readonly ramDestroyedChip: string
  readonly progressBarAria: string
  readonly committedOutputLabel: string
  readonly progress6of10: string
  readonly progress10of10: string
  readonly progress0of10: string
  readonly crashLinePrefix: string
  readonly durableHeading: string
  readonly storageIntactChip: string
  readonly worldTruthLabel: string
  readonly diskTasksCheckpointLabel: string
  readonly liveProgressLabel: string
  readonly formatRecoveryHeading: (replayCount: number) => string
  readonly formatConclusionLabel: (stored: string, current: string) => string
  readonly buildZones: (isToolMode: boolean, storedPolicy: string, toolName: string) => readonly ZoneSpec[]
  readonly zone0Badge: string
  readonly zone0HeadlineTool: string
  readonly zone0HeadlineSandwich: string
  readonly zone0ReExecuteEffect: string
  readonly zone0Explanation: string
  readonly zone3Badge: string
  readonly zone3Headline: string
  readonly zone3Explanation: string
  readonly safeBadge: string
  readonly safeHeadlineTool: string
  readonly safeHeadlineSandwich: string
  readonly safeExternalEffectZone2: string
  readonly safeExternalEffectZone1: string
  readonly safeExplanation: string
  readonly blockReasonMissing: string
  readonly blockReasonStoredUnsafe: string
  readonly blockReasonCurrentUnsafe: string
  readonly blockReasonBothUnsafe: string
  readonly blockedBadge: string
  readonly formatBlockedHeadline: (blockReason: string) => string
  readonly formatBlockedPartialOutput: (toolName: string) => string
  readonly blockedZone1NoOutput: string
  readonly blockedExplanation: string
}

export const DURABLE_CRASH_REPLAY_COPY: Record<SiteLocale, DurableCrashReplayLabCopy> = {
  en: {
    sliderHeading: 'SIGKILL 4-Zone Injection Point',
    sliderAria: 'SIGKILL crash injection zone',
    sliderThumbAria: 'Drag to select one of the 4 SIGKILL crash zones',
    toolbarAria: 'Crash zone quick select and preset cases',
    presetDeploy: 'Case: deploy (unsafe)',
    presetFetch: 'Case: fetch_report (safe)',
    storedPolicyLabel: 'Stored intent replay (disk checkpoint)',
    storedPolicyAria: 'Stored intent replay policy',
    policyUnsafeDefault: 'unsafe (default)',
    currentPolicyLabel: 'Current registered code replay (new process)',
    currentPolicyAria: 'Current registered code replay policy',
    policyMissing: 'Missing / removed',
    simulateReplayBtn: '↻ Simulate open() + resume()',
    indistTitleActive: '⚠️ Indistinguishable disk window (Zone 1 vs. Zone 2) active',
    indistTitleIdle: 'Indistinguishable disk window (Zone 1 vs. Zone 2) overview',
    formatIndistHit: (zone) => `Currently in Zone ${zone}`,
    indistHintIdle: 'Drag to Zone 1 or 2 to compare',
    indistWorldLabel: 'True external world state (invisible to the new process)',
    indistZone1Label: 'Zone 1: ',
    indistZone1Before: 'Side effect ',
    indistZone1Strong: 'has not occurred',
    indistZone1After: ' (0 charges / 0 steps executed).',
    indistZone2Label: 'Zone 2: ',
    indistZone2Before: 'Side effect ',
    indistZone2Strong: 'already occurred',
    indistZone2After: ' (charged / 6/10 lines emitted).',
    indistDiskLabel: 'Checkpoint seen on disk by the restarted process (byte-for-byte identical!)',
    ramHeading: 'Volatile Memory (RAM · Destroyed instantly by SIGKILL · pid 98319)',
    ramDestroyedChip: 'Destroyed',
    progressBarAria: 'Committed output progress',
    committedOutputLabel: 'Persisted partial output',
    progress6of10: '6/10 lines committed',
    progress10of10: '10/10 lines committed',
    progress0of10: '0/10 lines',
    crashLinePrefix: '⚡ RAM / Disk Crash Boundary — ',
    durableHeading: 'Durable Storage & External World Ground Truth',
    storageIntactChip: 'SQLite / JSONL intact',
    worldTruthLabel: 'True external world state',
    diskTasksCheckpointLabel: 'Disk `tasks` checkpoint',
    liveProgressLabel: '`pi.live` progress record',
    formatRecoveryHeading: (replayCount) =>
      `New Process Recovery Decision (pid 98314${replayCount > 0 ? ` · Run #${replayCount}` : ''})`,
    formatConclusionLabel: (stored, current) => `Recovery Verdict (${stored} × ${current}): `,
    buildZones: (isToolMode, storedPolicy, toolName) => {
      if (isToolMode) {
        return [
          {
            id: 0,
            short: '0: Before intent',
            label: 'Zone 0 · call phase (crash before intent commit)',
            ramText: 'Validating arguments and running beforeTool hooks; execute() has not started yet.',
            worldBefore: 'Zero external changes: tool code has never executed.',
            diskCheckpoint: '{ status: "running", checkpoint: { phase: "call" } }',
            diskLiveOutput: 'pi.live.tools[0].output = "" (0/10 lines)',
          },
          {
            id: 1,
            short: '1: After intent · Pre-effect',
            label: 'Zone 1 · Intent persisted, side effect not yet executed',
            ramText: 'seq 14/15 committed the execute intent; SIGKILL hits right before invoking the external command.',
            worldBefore: 'Real world: production untouched (0 side-effect executions).',
            diskCheckpoint: `{ status: "running", checkpoint: { phase: "execute", arguments: { target: "site" }, replay: "${storedPolicy}" } }`,
            diskLiveOutput: 'pi.live.tools[0].output = "step 1/10 … step 6/10" (or still empty)',
          },
          {
            id: 2,
            short: '2: Post-effect · Pre-result',
            label: 'Zone 2 · Side effect ran through 6/10, result not yet committed',
            ramText: `pid 98319 is executing ${toolName}; step 7/10 is still in memory when SIGKILL arrives at +905 ms.`,
            worldBefore: `Real world: external side effect has already happened! ${toolName} ran 6/10 steps and mutated external state.`,
            diskCheckpoint: `{ status: "running", checkpoint: { phase: "execute", arguments: { target: "site" }, replay: "${storedPolicy}" } }`,
            diskLiveOutput: 'pi.live.tools[0].output persisted 6/10 lines (seq 16…26)',
          },
          {
            id: 3,
            short: '3: After result commit',
            label: 'Zone 3 · pi.tool-result and terminal committed atomically',
            ramText: 'Tool invocation finished and is about to hand control back to the parent generation task.',
            worldBefore: 'Real world: all 10/10 steps completed, and disk holds the final result entry.',
            diskCheckpoint: '{ status: "terminal", outcome: { status: "completed", result: { entryId: 28 } } }',
            diskLiveOutput: 'pi.live.tools[0] marked completed (10/10 lines)',
          },
        ]
      }
      return [
        {
          id: 0,
          short: '0: Before intent',
          label: 'Zone 0 · prepare phase (crash before intent commit)',
          ramText: 'prepare is generating the idempotency key and has not yet committed { phase: "charge", key: "charge-a" }.',
          worldBefore: 'External payment gateway: no charge request received (0 charges).',
          diskCheckpoint: '{ status: "running", checkpoint: { phase: "prepare" } }',
          diskLiveOutput: 'Committed progress: 0/10 lines (no external handle)',
        },
        {
          id: 1,
          short: '1: After intent · Pre-effect',
          label: 'Zone 1 · Intent committed, charge/external call not yet sent',
          ramText: 'Intent { phase: "charge", key: "charge-a" } is on disk; SIGKILL hits before sending the HTTP charge request.',
          worldBefore: 'External payment gateway: not charged yet (account balance unchanged).',
          diskCheckpoint: `{ status: "running", checkpoint: { phase: "charge", key: "charge-a", replay: "${storedPolicy}" } }`,
          diskLiveOutput: 'Restarted process sees the exact same intent checkpoint on disk',
        },
        {
          id: 2,
          short: '2: Post-effect · Pre-result',
          label: 'Zone 2 · External side effect occurred, result entry not yet committed',
          ramText: 'payments.charge("charge-a") already returned a receipt (or the tool emitted 6/10 lines), then SIGKILL hits before committing terminal!',
          worldBefore: 'External payment gateway: charge already succeeded! (Customer billed / 6/10 steps landed)',
          diskCheckpoint: `{ status: "running", checkpoint: { phase: "charge", key: "charge-a", replay: "${storedPolicy}" } }`,
          diskLiveOutput: 'pi.live persisted 6/10 lines of progress; terminal and receipt entry are not on disk yet',
        },
        {
          id: 3,
          short: '3: After result commit',
          label: 'Zone 3 · terminal and receipt entry committed in the same batch',
          ramText: 'Task has finished; the waiter is about to read the result.',
          worldBefore: 'External payment gateway: charge completed, with both receipt and terminal stored in one atomic batch.',
          diskCheckpoint: '{ status: "terminal", outcome: { status: "completed", result: { entryId: 25 } } }',
          diskLiveOutput: 'Task is terminal; all task documents have been retired',
        },
      ]
    },
    zone0Badge: 'Safe rerun from scratch',
    zone0HeadlineTool: 'Task is still in call phase: rerun validation and beforeTool completely, then enter first execution',
    zone0HeadlineSandwich: 'Task is still in prepare phase: regenerate and commit intent without having touched the external world',
    zone0ReExecuteEffect: 'First execution (no side effect occurred previously)',
    zone0Explanation: 'A crash before intent commit has the lowest cost: no side effect occurred, so simply rerun the preparation phase.',
    zone3Badge: 'Terminal skip (0 reruns)',
    zone3Headline: 'Task is already terminal: open() + resume() executes zero code',
    zone3Explanation: 'The terminal status and result entry land in the same atomic batch, so reopening never re-triggers the side effect.',
    safeBadge: 'Dual safe passed · Rerun 1..10',
    safeHeadlineTool: 'Stored safe ∧ current safe: clear stale 6/10 lines (seq 31) and rerun steps 1..10 in new process pid 98314!',
    safeHeadlineSandwich: 'Safe replay condition satisfied: retry the external call with the same idempotency key "charge-a", deduplicate remotely, and commit terminal!',
    safeExternalEffectZone2: 'Remote deduplicates by idempotency key (or harmless read-only re-query)',
    safeExternalEffectZone1: 'First actual external call execution',
    safeExplanation: 'Rerunning is allowed only when BOTH the stored intent and the currently registered code declare replay: "safe"; a safe tool clears stale progress, completes steps 1..10 cleanly, and finishes as completed.',
    blockReasonMissing: 'tool is missing from the current registry (treated as unsafe)',
    blockReasonStoredUnsafe: 'stored intent is unsafe — never replay even if code was later changed to safe',
    blockReasonCurrentUnsafe: 'code was downgraded to unsafe — no longer replay even though the stored intent was safe',
    blockReasonBothUnsafe: 'both sides default to unsafe — refusing to risk executing the side effect twice',
    blockedBadge: 'Replay refused · Emit interrupted',
    formatBlockedHeadline: (blockReason) =>
      `Dual safe not satisfied (${blockReason}): immediately emit pi.tool-result (interrupted) while preserving the 6 committed lines!`,
    formatBlockedPartialOutput: (toolName) =>
      `${toolName} site: step 1/10 (pid 98319)\n… (preserving all 6/10 committed output lines) …\n${toolName} site: step 6/10 (pid 98319)`,
    blockedZone1NoOutput: '(no progress output before Zone 1 crash)',
    blockedExplanation:
      'Pi Durable never guesses between Zone 1 and Zone 2: if either side is not safe, it halts re-execution, preserves persisted output with isError: true + code: "interrupted", finishes the task as failed, and leaves the decision to the next model turn.',
  },
  'zh-CN': {
    sliderHeading: 'SIGKILL 4 区域注入位置',
    sliderAria: 'SIGKILL 崩溃注入区域',
    sliderThumbAria: '拖动选择 4 个 SIGKILL 崩溃区域',
    toolbarAria: '崩溃区域快捷选择与典型案例',
    presetDeploy: '案例：deploy (unsafe)',
    presetFetch: '案例：fetch_report (safe)',
    storedPolicyLabel: '已存意图 replay（磁盘检查点）',
    storedPolicyAria: '已存意图 replay 策略',
    policyUnsafeDefault: 'unsafe（默认）',
    currentPolicyLabel: '当前注册代码 replay（新进程）',
    currentPolicyAria: '当前注册代码 replay 策略',
    policyMissing: '缺失 / 已移除',
    simulateReplayBtn: '↻ 模拟 open() + resume()',
    indistTitleActive: '⚠️ 磁盘不可区分窗口（区域 1 vs 区域 2）已激活',
    indistTitleIdle: '磁盘不可区分窗口（区域 1 vs 区域 2）说明',
    formatIndistHit: (zone) => `当前命中区域 ${zone}`,
    indistHintIdle: '拖到区域 1 或 2 对比',
    indistWorldLabel: '外部世界真实状态（新进程看不见）',
    indistZone1Label: '区域 1：',
    indistZone1Before: '副作用',
    indistZone1Strong: '尚未发生',
    indistZone1After: '（0 次扣款 / 0 步执行）。',
    indistZone2Label: '区域 2：',
    indistZone2Before: '副作用',
    indistZone2Strong: '已经发生',
    indistZone2After: '（已扣款 / 已输出 6/10 行）。',
    indistDiskLabel: '重启进程在磁盘上看到的检查点（完全相同！）',
    ramHeading: '易失内存（RAM · SIGKILL 瞬间销毁 · pid 98319）',
    ramDestroyedChip: '已销毁',
    progressBarAria: '已提交输出进度',
    committedOutputLabel: '已落盘部分输出',
    progress6of10: '6/10 行已提交',
    progress10of10: '10/10 行已提交',
    progress0of10: '0/10 行',
    crashLinePrefix: '⚡ RAM / Disk 崩溃分界线 — ',
    durableHeading: '持久化存储与外部世界真相',
    storageIntactChip: 'SQLite / JSONL 完好',
    worldTruthLabel: '外部世界真实状态',
    diskTasksCheckpointLabel: '磁盘 `tasks` 检查点',
    liveProgressLabel: '`pi.live` 进度记录',
    formatRecoveryHeading: (replayCount) =>
      `新进程恢复判定（pid 98314${replayCount > 0 ? ` · 第 ${replayCount} 次模拟` : ''}）`,
    formatConclusionLabel: (stored, current) => `恢复结论（${stored} × ${current}）：`,
    buildZones: (isToolMode, storedPolicy, toolName) => {
      if (isToolMode) {
        return [
          {
            id: 0,
            short: '0: 意图提交前',
            label: '区域 0 · call 阶段（意图提交前崩溃）',
            ramText: '正在校验参数与运行 beforeTool 钩子；execute() 尚未开始。',
            worldBefore: '外部世界零变更：工具代码从未执行。',
            diskCheckpoint: '{ status: "running", checkpoint: { phase: "call" } }',
            diskLiveOutput: 'pi.live.tools[0].output = "" (0/10 行)',
          },
          {
            id: 1,
            short: '1: 意图后·副作用前',
            label: '区域 1 · 意图已落盘，但副作用尚未执行',
            ramText: 'seq 14/15 已提交 execute 意图；进程在进入外部命令前瞬间被 SIGKILL。',
            worldBefore: '真实世界：尚未触及生产环境（0 次副作用执行）。',
            diskCheckpoint: `{ status: "running", checkpoint: { phase: "execute", arguments: { target: "site" }, replay: "${storedPolicy}" } }`,
            diskLiveOutput: 'pi.live.tools[0].output = "step 1/10 … step 6/10"（或尚为空）',
          },
          {
            id: 2,
            short: '2: 副作用后·结果前',
            label: '区域 2 · 副作用已运行至 6/10，结果尚未提交',
            ramText: `pid 98319 正在执行 ${toolName}，第 7/10 步尚在内存中，+905 ms 时收到 SIGKILL。`,
            worldBefore: `真实世界：外部副作用已经发生！${toolName} 已执行 6/10 步并改变外部状态。`,
            diskCheckpoint: `{ status: "running", checkpoint: { phase: "execute", arguments: { target: "site" }, replay: "${storedPolicy}" } }`,
            diskLiveOutput: 'pi.live.tools[0].output 已持久化 6/10 行（seq 16…26）',
          },
          {
            id: 3,
            short: '3: 结果提交后',
            label: '区域 3 · pi.tool-result 与 terminal 已原子提交',
            ramText: '工具调用已完成，即将交还控制权给父 generation 任务。',
            worldBefore: '真实世界：全部 10/10 步完成，且磁盘已记录最终结果条目。',
            diskCheckpoint: '{ status: "terminal", outcome: { status: "completed", result: { entryId: 28 } } }',
            diskLiveOutput: 'pi.live.tools[0] 已标记完成（10/10 行）',
          },
        ]
      }
      return [
        {
          id: 0,
          short: '0: 意图提交前',
          label: '区域 0 · prepare 阶段（意图提交前崩溃）',
          ramText: 'prepare 正在生成幂等键，尚未提交 { phase: "charge", key: "charge-a" }。',
          worldBefore: '外部支付网关：未收到任何扣款请求（0 次扣款）。',
          diskCheckpoint: '{ status: "running", checkpoint: { phase: "prepare" } }',
          diskLiveOutput: '已提交进度：0/10 行（无外部句柄）',
        },
        {
          id: 1,
          short: '1: 意图后·副作用前',
          label: '区域 1 · 意图已提交，扣款/外部调用尚未发出',
          ramText: '意图 { phase: "charge", key: "charge-a" } 已落盘；发送 HTTP 扣款前被 SIGKILL。',
          worldBefore: '外部支付网关：尚未扣款（账户余额未变）。',
          diskCheckpoint: `{ status: "running", checkpoint: { phase: "charge", key: "charge-a", replay: "${storedPolicy}" } }`,
          diskLiveOutput: '重启进程在磁盘上看到完全相同的意图检查点',
        },
        {
          id: 2,
          short: '2: 副作用后·结果前',
          label: '区域 2 · 外部副作用已发生，但结果条目尚未提交',
          ramText: 'payments.charge("charge-a") 已返回回执（或工具已输出 6/10 行），写入终态提交前被 SIGKILL！',
          worldBefore: '外部支付网关：扣款已经成功发生！（客户已被扣费 / 6/10 步已落地）',
          diskCheckpoint: `{ status: "running", checkpoint: { phase: "charge", key: "charge-a", replay: "${storedPolicy}" } }`,
          diskLiveOutput: 'pi.live 已持久化 6/10 行进度；但 terminal 与回执条目尚未落盘',
        },
        {
          id: 3,
          short: '3: 结果提交后',
          label: '区域 3 · 终态与回执条目已同批落盘',
          ramText: '任务已结束，等待方即将读取结果。',
          worldBefore: '外部支付网关：已完成扣款，且回执与 terminal 同批保存在存储中。',
          diskCheckpoint: '{ status: "terminal", outcome: { status: "completed", result: { entryId: 25 } } }',
          diskLiveOutput: '任务已终态，所有任务文档已退役',
        },
      ]
    },
    zone0Badge: '安全从头运行',
    zone0HeadlineTool: '任务仍在 call 阶段：完整重跑验证与 beforeTool，再进入首次执行',
    zone0HeadlineSandwich: '任务仍在 prepare 阶段：重新生成并提交意图，尚未触及外部世界',
    zone0ReExecuteEffect: '首次执行（此前从未发生副作用）',
    zone0Explanation: '意图提交前的崩溃代价最小：副作用尚未发生，直接重跑准备阶段即可。',
    zone3Badge: '终态跳过（0 次重跑）',
    zone3Headline: '任务已是 terminal：open() + resume() 不执行任何代码',
    zone3Explanation: '终态记录与结果条目在同一原子批次落地，重开后绝不会重复触发副作用。',
    safeBadge: '双重 safe 通过 · 重新执行 1..10',
    safeHeadlineTool: '已存 safe ∧ 当前 safe：清空旧 6/10 行（seq 31），在新进程 pid 98314 重跑 1..10 步！',
    safeHeadlineSandwich: '满足安全重放条件：携带同一幂等键 "charge-a" 重试外部调用，由远端去重后提交终态！',
    safeExternalEffectZone2: '远端凭幂等键去重（或只读重查无害）',
    safeExternalEffectZone1: '首次实际执行外部调用',
    safeExplanation:
      '只有已存意图与当前注册代码双重声明 replay: "safe" 才允许重跑；安全工具清空旧进度并完整跑完 1..10，最终以 completed 结束。',
    blockReasonMissing: '当前注册表中工具已缺失（按 unsafe 处理）',
    blockReasonStoredUnsafe: '已存意图为 unsafe，即使代码后来改成 safe 也绝不重跑',
    blockReasonCurrentUnsafe: '代码已降级为 unsafe，即使旧意图为 safe 也不再重跑',
    blockReasonBothUnsafe: '双方均为默认 unsafe，禁止冒险二次执行副作用',
    blockedBadge: '拒绝重跑 · 写入 interrupted',
    formatBlockedHeadline: (blockReason) =>
      `未满足双重 safe（${blockReason}）：直接发射 pi.tool-result (interrupted) 并保留 6 行已提交输出！`,
    formatBlockedPartialOutput: (toolName) =>
      `${toolName} site: step 1/10 (pid 98319)\n… (保留全部 6/10 行已提交输出) …\n${toolName} site: step 6/10 (pid 98319)`,
    blockedZone1NoOutput: '(区域 1 崩溃前尚无进度输出)',
    blockedExplanation:
      'Pi Durable 绝不猜测区域 1 与区域 2：任意一侧非 safe 均停止重执行，以 isError: true + code: "interrupted" 保留已落盘输出并结束任务（failed），把决定权交给下一轮模型。',
  },
  ja: {
    sliderHeading: 'SIGKILL 4 ゾーン注入位置',
    sliderAria: 'SIGKILL クラッシュ注入ゾーン',
    sliderThumbAria: 'ドラッグして 4 つの SIGKILL クラッシュゾーンを選択',
    toolbarAria: 'クラッシュゾーンのクイック選択と代表ケース',
    presetDeploy: '事例：deploy (unsafe)',
    presetFetch: '事例：fetch_report (safe)',
    storedPolicyLabel: '保存済み意図の replay（ディスクチェックポイント）',
    storedPolicyAria: '保存済み意図の replay ポリシー',
    policyUnsafeDefault: 'unsafe（デフォルト）',
    currentPolicyLabel: '現在の登録コードの replay（新プロセス）',
    currentPolicyAria: '現在の登録コードの replay ポリシー',
    policyMissing: '欠落 / 削除済み',
    simulateReplayBtn: '↻ open() + resume() をシミュレート',
    indistTitleActive: '⚠️ ディスク上で区別不能な窓（ゾーン 1 vs ゾーン 2）が発動中',
    indistTitleIdle: 'ディスク上で区別不能な窓（ゾーン 1 vs ゾーン 2）の解説',
    formatIndistHit: (zone) => `現在ゾーン ${zone} に該当`,
    indistHintIdle: 'ゾーン 1 または 2 へドラッグして比較',
    indistWorldLabel: '外部世界の真の状態（新プロセスからは見えない）',
    indistZone1Label: 'ゾーン 1：',
    indistZone1Before: '副作用は',
    indistZone1Strong: '未発生',
    indistZone1After: '（課金 0 回 / 実行 0 ステップ）。',
    indistZone2Label: 'ゾーン 2：',
    indistZone2Before: '副作用は',
    indistZone2Strong: 'すでに発生',
    indistZone2After: '（課金済み / 6/10 行出力済み）。',
    indistDiskLabel: '再起動プロセスがディスク上で見るチェックポイント（完全に同一！）',
    ramHeading: '揮発性メモリ（RAM · SIGKILL で即時消滅 · pid 98319）',
    ramDestroyedChip: '消滅済み',
    progressBarAria: 'コミット済み出力の進捗',
    committedOutputLabel: '永続化済みの部分出力',
    progress6of10: '6/10 行コミット済み',
    progress10of10: '10/10 行コミット済み',
    progress0of10: '0/10 行',
    crashLinePrefix: '⚡ RAM / Disk クラッシュ境界 — ',
    durableHeading: '永続ストレージと外部世界の真実',
    storageIntactChip: 'SQLite / JSONL 無傷',
    worldTruthLabel: '外部世界の真の状態',
    diskTasksCheckpointLabel: 'ディスク `tasks` チェックポイント',
    liveProgressLabel: '`pi.live` 進捗レコード',
    formatRecoveryHeading: (replayCount) =>
      `新プロセスの復旧判定（pid 98314${replayCount > 0 ? ` · ${replayCount} 回目のシミュレーション` : ''}）`,
    formatConclusionLabel: (stored, current) => `復旧結論（${stored} × ${current}）：`,
    buildZones: (isToolMode, storedPolicy, toolName) => {
      if (isToolMode) {
        return [
          {
            id: 0,
            short: '0: 意図コミット前',
            label: 'ゾーン 0 · call フェーズ（意図コミット前にクラッシュ）',
            ramText: '引数の検証と beforeTool フックを実行中。execute() はまだ開始されていません。',
            worldBefore: '外部世界への変更ゼロ：ツールコードは一度も実行されていません。',
            diskCheckpoint: '{ status: "running", checkpoint: { phase: "call" } }',
            diskLiveOutput: 'pi.live.tools[0].output = "" (0/10 行)',
          },
          {
            id: 1,
            short: '1: 意図後・副作用前',
            label: 'ゾーン 1 · 意図は永続化済み、副作用は未実行',
            ramText: 'seq 14/15 で execute 意図をコミット済み。外部コマンドに入る直前に SIGKILL を受けました。',
            worldBefore: '実世界：本番環境にはまだ触れていません（副作用実行 0 回）。',
            diskCheckpoint: `{ status: "running", checkpoint: { phase: "execute", arguments: { target: "site" }, replay: "${storedPolicy}" } }`,
            diskLiveOutput: 'pi.live.tools[0].output = "step 1/10 … step 6/10"（またはまだ空）',
          },
          {
            id: 2,
            short: '2: 副作用後・結果前',
            label: 'ゾーン 2 · 副作用が 6/10 まで進行、結果は未コミット',
            ramText: `pid 98319 が ${toolName} を実行中で、7/10 ステップ目がメモリ上にある +905 ms 時点で SIGKILL を受信しました。`,
            worldBefore: `実世界：外部副作用はすでに発生しました！${toolName} は 6/10 ステップを実行し外部状態を変更済みです。`,
            diskCheckpoint: `{ status: "running", checkpoint: { phase: "execute", arguments: { target: "site" }, replay: "${storedPolicy}" } }`,
            diskLiveOutput: 'pi.live.tools[0].output に 6/10 行を永続化済み（seq 16…26）',
          },
          {
            id: 3,
            short: '3: 結果コミット後',
            label: 'ゾーン 3 · pi.tool-result と terminal が原子コミット済み',
            ramText: 'ツール呼び出しは完了し、親の generation タスクへ制御を返す直前です。',
            worldBefore: '実世界：全 10/10 ステップが完了し、ディスクにも最終結果エントリが記録されています。',
            diskCheckpoint: '{ status: "terminal", outcome: { status: "completed", result: { entryId: 28 } } }',
            diskLiveOutput: 'pi.live.tools[0] は完了マーク済み（10/10 行）',
          },
        ]
      }
      return [
        {
          id: 0,
          short: '0: 意図コミット前',
          label: 'ゾーン 0 · prepare フェーズ（意図コミット前にクラッシュ）',
          ramText: 'prepare が冪等キーを生成中で、{ phase: "charge", key: "charge-a" } はまだコミットされていません。',
          worldBefore: '外部決済ゲートウェイ：課金リクエスト未受信（課金 0 回）。',
          diskCheckpoint: '{ status: "running", checkpoint: { phase: "prepare" } }',
          diskLiveOutput: 'コミット済み進捗：0/10 行（外部ハンドルなし）',
        },
        {
          id: 1,
          short: '1: 意図後・副作用前',
          label: 'ゾーン 1 · 意図はコミット済み、課金 / 外部呼び出しは未送信',
          ramText: '意図 { phase: "charge", key: "charge-a" } はディスクに永続化済み。HTTP 課金を送信する直前に SIGKILL されました。',
          worldBefore: '外部決済ゲートウェイ：未課金（口座残高に変化なし）。',
          diskCheckpoint: `{ status: "running", checkpoint: { phase: "charge", key: "charge-a", replay: "${storedPolicy}" } }`,
          diskLiveOutput: '再起動プロセスはディスク上で完全に同一の意図チェックポイントを参照します',
        },
        {
          id: 2,
          short: '2: 副作用後・結果前',
          label: 'ゾーン 2 · 外部副作用は発生済み、結果エントリは未コミット',
          ramText: 'payments.charge("charge-a") は領収書を返却済み（またはツールが 6/10 行出力済み）だが、terminal コミット直前に SIGKILL されました！',
          worldBefore: '外部決済ゲートウェイ：課金はすでに成功しています！（顧客に請求済み / 6/10 ステップ反映済み）',
          diskCheckpoint: `{ status: "running", checkpoint: { phase: "charge", key: "charge-a", replay: "${storedPolicy}" } }`,
          diskLiveOutput: 'pi.live は 6/10 行の進捗を永続化済み。ただし terminal と領収エントリは未永続化',
        },
        {
          id: 3,
          short: '3: 結果コミット後',
          label: 'ゾーン 3 · terminal と領収エントリが同一バッチで永続化済み',
          ramText: 'タスクは終了しており、待機側が結果を読み取る直前です。',
          worldBefore: '外部決済ゲートウェイ：課金は完了し、領収書と terminal が同一原子バッチで保存済みです。',
          diskCheckpoint: '{ status: "terminal", outcome: { status: "completed", result: { entryId: 25 } } }',
          diskLiveOutput: 'タスクは terminal 到達済み、関連タスクドキュメントはすべて退役済み',
        },
      ]
    },
    zone0Badge: '最初から安全に再実行',
    zone0HeadlineTool: 'タスクはまだ call フェーズ：検証と beforeTool を最初からやり直し、初回実行へ進みます',
    zone0HeadlineSandwich: 'タスクはまだ prepare フェーズ：外部世界に触れていないため意図を再生成してコミットします',
    zone0ReExecuteEffect: '初回実行（これまで副作用は一度も未発生）',
    zone0Explanation: '意図コミット前のクラッシュは最小コストです。副作用がまだ発生していないため、準備フェーズをそのままやり直せます。',
    zone3Badge: 'terminal スキップ（再実行 0 回）',
    zone3Headline: 'タスクはすでに terminal：open() + resume() は一切のコードを実行しません',
    zone3Explanation: 'terminal 状態と結果エントリは同一の原子バッチで永続化されるため、再開時に副作用が重複発火することはありません。',
    safeBadge: '二重 safe 通過 · 1..10 を再実行',
    safeHeadlineTool: '保存済み safe ∧ 現在 safe：古い 6/10 行（seq 31）をクリアし、新プロセス pid 98314 で 1..10 ステップを再実行します！',
    safeHeadlineSandwich: '安全なリプレイ条件を満たしました：同一の冪等キー "charge-a" で外部呼び出しを再試行し、リモート側の重複排除後に terminal をコミットします！',
    safeExternalEffectZone2: 'リモート側が冪等キーで重複排除（または無害な読み取り専用再取得）',
    safeExternalEffectZone1: '初回の実外部呼び出しを実行',
    safeExplanation:
      '保存済み意図と現在の登録コードの両方が replay: "safe" を宣言した場合に限り再実行を許可します。安全なツールは古い進捗をクリアして 1..10 を完走し、completed で終了します。',
    blockReasonMissing: '現在のレジストリにツールが存在しない（unsafe 扱い）',
    blockReasonStoredUnsafe: '保存済み意図が unsafe のため、後からコードを safe に変えても絶対に再実行しない',
    blockReasonCurrentUnsafe: 'コードが unsafe へ降格されたため、古い意図が safe でも再実行しない',
    blockReasonBothUnsafe: '双方がデフォルトの unsafe のため、副作用を二重実行する危険を冒さない',
    blockedBadge: '再実行拒否 · interrupted を記録',
    formatBlockedHeadline: (blockReason) =>
      `二重 safe 未達成（${blockReason}）：確定済みの 6 行出力を保持したまま pi.tool-result (interrupted) を即座に発行します！`,
    formatBlockedPartialOutput: (toolName) =>
      `${toolName} site: step 1/10 (pid 98319)\n… (コミット済みの 6/10 行出力をすべて保持) …\n${toolName} site: step 6/10 (pid 98319)`,
    blockedZone1NoOutput: '(ゾーン 1 クラッシュ前の進捗出力はまだありません)',
    blockedExplanation:
      'Pi Durable はゾーン 1 とゾーン 2 を決して推測しません。どちらか一方でも safe でなければ再実行を停止し、isError: true + code: "interrupted" で永続化済み出力を保持してタスクを failed で終了し、次の判断を次ターンのモデルへ委ねます。',
  },
  ko: {
    sliderHeading: 'SIGKILL 4개 구간 주입 위치',
    sliderAria: 'SIGKILL 크래시 주입 구간',
    sliderThumbAria: '드래그하여 4개 SIGKILL 크래시 구간 중 선택',
    toolbarAria: '크래시 구간 빠른 선택 및 대표 사례',
    presetDeploy: '사례: deploy (unsafe)',
    presetFetch: '사례: fetch_report (safe)',
    storedPolicyLabel: '저장된 의도 replay (디스크 체크포인트)',
    storedPolicyAria: '저장된 의도 replay 정책',
    policyUnsafeDefault: 'unsafe (기본값)',
    currentPolicyLabel: '현재 등록 코드 replay (새 프로세스)',
    currentPolicyAria: '현재 등록 코드 replay 정책',
    policyMissing: '누락 / 제거됨',
    simulateReplayBtn: '↻ open() + resume() 시뮬레이션',
    indistTitleActive: '⚠️ 디스크 구분 불가 구간(구간 1 vs 구간 2) 활성화',
    indistTitleIdle: '디스크 구분 불가 구간(구간 1 vs 구간 2) 안내',
    formatIndistHit: (zone) => `현재 구간 ${zone} 적중`,
    indistHintIdle: '구간 1 또는 2로 드래그해 비교',
    indistWorldLabel: '외부 세계 실제 상태 (새 프로세스는 볼 수 없음)',
    indistZone1Label: '구간 1: ',
    indistZone1Before: '부수효과가 ',
    indistZone1Strong: '아직 발생하지 않음',
    indistZone1After: ' (결제 0회 / 실행 0단계).',
    indistZone2Label: '구간 2: ',
    indistZone2Before: '부수효과가 ',
    indistZone2Strong: '이미 발생함',
    indistZone2After: ' (결제 완료 / 6/10줄 출력됨).',
    indistDiskLabel: '재시작 프로세스가 디스크에서 보는 체크포인트 (완전히 동일!)',
    ramHeading: '휘발성 메모리 (RAM · SIGKILL 즉시 소멸 · pid 98319)',
    ramDestroyedChip: '소멸됨',
    progressBarAria: '커밋된 출력 진행률',
    committedOutputLabel: '디스크에 저장된 부분 출력',
    progress6of10: '6/10줄 커밋됨',
    progress10of10: '10/10줄 커밋됨',
    progress0of10: '0/10줄',
    crashLinePrefix: '⚡ RAM / Disk 크래시 경계선 — ',
    durableHeading: '영구 저장소와 외부 세계 실제 상태',
    storageIntactChip: 'SQLite / JSONL 정상',
    worldTruthLabel: '외부 세계 실제 상태',
    diskTasksCheckpointLabel: '디스크 `tasks` 체크포인트',
    liveProgressLabel: '`pi.live` 진행 기록',
    formatRecoveryHeading: (replayCount) =>
      `새 프로세스 복구 판정 (pid 98314${replayCount > 0 ? ` · ${replayCount}회차 시뮬레이션` : ''})`,
    formatConclusionLabel: (stored, current) => `복구 결론 (${stored} × ${current}): `,
    buildZones: (isToolMode, storedPolicy, toolName) => {
      if (isToolMode) {
        return [
          {
            id: 0,
            short: '0: 의도 커밋 전',
            label: '구간 0 · call 단계 (의도 커밋 전 크래시)',
            ramText: '인자 검증과 beforeTool 훅을 실행 중이며 execute()는 아직 시작되지 않았습니다.',
            worldBefore: '외부 세계 변경 없음: 도구 코드가 한 번도 실행되지 않았습니다.',
            diskCheckpoint: '{ status: "running", checkpoint: { phase: "call" } }',
            diskLiveOutput: 'pi.live.tools[0].output = "" (0/10줄)',
          },
          {
            id: 1,
            short: '1: 의도 후·부수효과 전',
            label: '구간 1 · 의도는 저장됐지만 부수효과는 아직 미실행',
            ramText: 'seq 14/15에서 execute 의도를 커밋했으며 외부 명령 진입 직전에 SIGKILL을 맞았습니다.',
            worldBefore: '실제 세계: 운영 환경에 아직 손대지 않았습니다 (부수효과 0회 실행).',
            diskCheckpoint: `{ status: "running", checkpoint: { phase: "execute", arguments: { target: "site" }, replay: "${storedPolicy}" } }`,
            diskLiveOutput: 'pi.live.tools[0].output = "step 1/10 … step 6/10" (또는 아직 비어 있음)',
          },
          {
            id: 2,
            short: '2: 부수효과 후·결과 전',
            label: '구간 2 · 부수효과가 6/10까지 실행됐으나 결과 미커밋',
            ramText: `pid 98319가 ${toolName}을(를) 실행 중이며 7/10단계가 메모리에 있는 +905 ms 시점에 SIGKILL을 수신했습니다.`,
            worldBefore: `실제 세계: 외부 부수효과가 이미 발생했습니다! ${toolName}이(가) 6/10단계를 실행해 외부 상태를 변경했습니다.`,
            diskCheckpoint: `{ status: "running", checkpoint: { phase: "execute", arguments: { target: "site" }, replay: "${storedPolicy}" } }`,
            diskLiveOutput: 'pi.live.tools[0].output에 6/10줄 영구 저장됨 (seq 16…26)',
          },
          {
            id: 3,
            short: '3: 결과 커밋 후',
            label: '구간 3 · pi.tool-result와 terminal이 원자 커밋됨',
            ramText: '도구 호출이 완료되어 상위 generation 태스크로 제어권을 넘기기 직전입니다.',
            worldBefore: '실제 세계: 전체 10/10단계가 완료되었고 디스크에도 최종 결과 엔트리가 기록되었습니다.',
            diskCheckpoint: '{ status: "terminal", outcome: { status: "completed", result: { entryId: 28 } } }',
            diskLiveOutput: 'pi.live.tools[0] 완료 표시됨 (10/10줄)',
          },
        ]
      }
      return [
        {
          id: 0,
          short: '0: 의도 커밋 전',
          label: '구간 0 · prepare 단계 (의도 커밋 전 크래시)',
          ramText: 'prepare가 멱등성 키를 생성 중이며 아직 { phase: "charge", key: "charge-a" }를 커밋하지 않았습니다.',
          worldBefore: '외부 결제 게이트웨이: 결제 요청을 전혀 받지 않았습니다 (결제 0회).',
          diskCheckpoint: '{ status: "running", checkpoint: { phase: "prepare" } }',
          diskLiveOutput: '커밋된 진행률: 0/10줄 (외부 핸들 없음)',
        },
        {
          id: 1,
          short: '1: 의도 후·부수효과 전',
          label: '구간 1 · 의도는 커밋됐으나 결제/외부 호출 미전송',
          ramText: '의도 { phase: "charge", key: "charge-a" }가 디스크에 저장됐고 HTTP 결제 요청을 보내기 직전에 SIGKILL을 맞았습니다.',
          worldBefore: '외부 결제 게이트웨이: 아직 결제되지 않았습니다 (계정 잔액 변동 없음).',
          diskCheckpoint: `{ status: "running", checkpoint: { phase: "charge", key: "charge-a", replay: "${storedPolicy}" } }`,
          diskLiveOutput: '재시작 프로세스는 디스크에서 완전히 동일한 의도 체크포인트를 보게 됩니다',
        },
        {
          id: 2,
          short: '2: 부수효과 후·결과 전',
          label: '구간 2 · 외부 부수효과는 발생했으나 결과 엔트리 미커밋',
          ramText: 'payments.charge("charge-a")가 이미 영수증을 반환했거나 도구가 6/10줄을 출력했지만, terminal 커밋 직전에 SIGKILL을 맞았습니다!',
          worldBefore: '외부 결제 게이트웨이: 결제가 이미 성공했습니다! (고객 청구 완료 / 6/10단계 반영 완료)',
          diskCheckpoint: `{ status: "running", checkpoint: { phase: "charge", key: "charge-a", replay: "${storedPolicy}" } }`,
          diskLiveOutput: 'pi.live가 6/10줄 진행을 저장했지만 terminal과 영수증 엔트리는 아직 디스크에 없습니다',
        },
        {
          id: 3,
          short: '3: 결과 커밋 후',
          label: '구간 3 · terminal과 영수증 엔트리가 같은 배치로 커밋됨',
          ramText: '태스크가 종료되었으며 대기 측이 결과를 읽기 직전입니다.',
          worldBefore: '외부 결제 게이트웨이: 결제가 완료되었고 영수증과 terminal이 한 원자 배치로 저장소에 보관되었습니다.',
          diskCheckpoint: '{ status: "terminal", outcome: { status: "completed", result: { entryId: 25 } } }',
          diskLiveOutput: '태스크가 terminal에 도달해 모든 태스크 문서가 정리되었습니다',
        },
      ]
    },
    zone0Badge: '처음부터 안전하게 재실행',
    zone0HeadlineTool: '태스크가 아직 call 단계: 검증과 beforeTool을 처음부터 다시 실행한 뒤 최초 실행에 진입합니다',
    zone0HeadlineSandwich: '태스크가 아직 prepare 단계: 외부 세계를 건드리지 않았으므로 의도를 다시 생성해 커밋합니다',
    zone0ReExecuteEffect: '최초 실행 (이전 부수효과 전혀 없음)',
    zone0Explanation: '의도 커밋 전 크래시는 비용이 가장 작습니다. 부수효과가 아직 발생하지 않았으므로 준비 단계만 다시 실행하면 됩니다.',
    zone3Badge: 'terminal 건너뜀 (재실행 0회)',
    zone3Headline: '태스크가 이미 terminal: open() + resume()은 어떤 코드도 실행하지 않습니다',
    zone3Explanation: 'terminal 기록과 결과 엔트리가 같은 원자 배치에 저장되므로 다시 열어도 부수효과가 중복 실행되지 않습니다.',
    safeBadge: '이중 safe 통과 · 1..10 재실행',
    safeHeadlineTool: '저장된 safe ∧ 현재 safe: 기존 6/10줄(seq 31)을 비우고 새 프로세스 pid 98314에서 1..10단계를 재실행합니다!',
    safeHeadlineSandwich: '안전 리플레이 조건 충족: 동일한 멱등성 키 "charge-a"로 외부 호출을 재시도하고 원격 중복 제거 후 terminal을 커밋합니다!',
    safeExternalEffectZone2: '원격이 멱등성 키로 중복 제거 (또는 무해한 읽기 전용 재조회)',
    safeExternalEffectZone1: '최초 실제 외부 호출 실행',
    safeExplanation:
      '저장된 의도와 현재 등록 코드 양쪽 모두 replay: "safe"를 선언한 경우에만 재실행을 허용합니다. 안전한 도구는 이전 진행 기록을 비우고 1..10단계를 끝까지 다시 실행해 completed로 종료합니다.',
    blockReasonMissing: '현재 레지스트리에 도구가 없음 (unsafe로 처리)',
    blockReasonStoredUnsafe: '저장된 의도가 unsafe이므로 나중에 코드를 safe로 바꿔도 절대 재실행하지 않음',
    blockReasonCurrentUnsafe: '코드가 unsafe로 하향되었으므로 이전 의도가 safe였더라도 더 이상 재실행하지 않음',
    blockReasonBothUnsafe: '양쪽 모두 기본값 unsafe이므로 부수효과 이중 실행 위험을 감수하지 않음',
    blockedBadge: '재실행 거부 · interrupted 기록',
    formatBlockedHeadline: (blockReason) =>
      `이중 safe 미충족 (${blockReason}): 커밋된 6줄 출력을 보존한 채 pi.tool-result (interrupted)를 즉시 발행합니다!`,
    formatBlockedPartialOutput: (toolName) =>
      `${toolName} site: step 1/10 (pid 98319)\n… (커밋된 6/10줄 출력 전체 보존) …\n${toolName} site: step 6/10 (pid 98319)`,
    blockedZone1NoOutput: '(구간 1 크래시 전 진행 출력 없음)',
    blockedExplanation:
      'Pi Durable은 구간 1과 구간 2를 절대 추측하지 않습니다. 어느 한쪽이라도 safe가 아니면 재실행을 중단하고 isError: true + code: "interrupted"로 저장된 출력을 보존한 채 태스크를 failed로 종료하여 다음 턴 모델에 판단을 넘깁니다.',
  },
}
