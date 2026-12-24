<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import { Button } from '@ui-sdk/vue/button'
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@ui-sdk/vue/meter'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@ui-sdk/vue/stepper'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'

type ScenarioId = 'normal' | 'staging-rollback' | 'drain-timeout' | 'base-src'
type PhaseId = 'load' | 'staging' | 'commit' | 'rollout'
type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

interface PhaseMeta {
  readonly id: PhaseId
  readonly index: number
  readonly short: string
  readonly title: string
}

const PHASES: readonly PhaseMeta[] = [
  { id: 'load', index: 1, short: '1. 构建与加载', title: '1. 构建与加载 (Load)' },
  { id: 'staging', index: 2, short: '2. 同步暂存演练', title: '2. 同步暂存演练 (Staging)' },
  { id: 'commit', index: 3, short: '3. 原子提交切换', title: '3. 原子提交切换 (Commit)' },
  { id: 'rollout', index: 4, short: '4. 排干与跨端滚动', title: '4. 旧工作排干与跨端滚动 (Drain & Rollout)' },
]

const DRAIN_LIMIT_MS = 5000

const scenario = ref<ScenarioId>('normal')
const phase = ref<PhaseId>('rollout')
const hasInFlightOld = ref<boolean>(true)

function isScenario(v: string | null): v is ScenarioId {
  return v === 'normal' || v === 'staging-rollback' || v === 'drain-timeout' || v === 'base-src'
}

function isPhase(v: string | null): v is PhaseId {
  return v === 'load' || v === 'staging' || v === 'commit' || v === 'rollout'
}

function onScenarioChange(v: string | null) {
  if (!isScenario(v)) return
  scenario.value = v
  if (v === 'drain-timeout') {
    hasInFlightOld.value = true
    phase.value = 'rollout'
  } else if (v === 'staging-rollback') {
    phase.value = 'staging'
  } else if (v === 'base-src') {
    phase.value = 'load'
  } else {
    phase.value = 'rollout'
  }
}

function onPhaseChange(v: string | null) {
  if (isPhase(v)) phase.value = v
}

function resetLab() {
  scenario.value = 'normal'
  phase.value = 'rollout'
  hasInFlightOld.value = true
}

const phaseNum = computed(() => PHASES.find((p) => p.id === phase.value)?.index ?? 1)

const model = computed(() => {
  const sc = scenario.value
  const step = phaseNum.value
  const oldCall = hasInFlightOld.value

  const isBase = sc === 'base-src'
  const isRollback = sc === 'staging-rollback'
  const isTimeout = sc === 'drain-timeout'

  const drainMs = !oldCall || isBase ? 0 : isTimeout ? 6500 : 1200
  const hitSealTimeout = !isBase && oldCall && isTimeout

  const providerVer = isBase || isRollback ? 'v1 (保留)' : step >= 3 ? 'v2 (已切换)' : 'v1 → v2 暂存中'
  const consumerVer = isBase || isRollback ? 'v1 (闭包回退)' : step >= 3 ? 'v2 (已切换)' : 'v1 → v2 暂存中'
  const webUiVer = isBase ? 'v1 (发布已阻断)' : step >= 4 ? 'v2 (RemountAtApplies)' : step >= 3 ? 'v2 (已提交待下发)' : 'v1 → v2 构建中'

  const pluginBadges: Array<{ name: string; version: string; tone: Tone }> = [
    {
      name: 'Provider (pi.docs)',
      version: isBase ? 'v1 (待重启)' : isRollback ? 'v1 (暂存抛错回退)' : providerVer,
      tone: isBase ? 'amber' : isRollback ? 'rose' : step >= 3 ? 'forest' : 'blue',
    },
    {
      name: 'Consumer (pi.agent)',
      version: isBase ? 'v1 (待重启)' : isRollback ? (step >= 2 ? 'v1 (闭包联动回退)' : 'v1 → v2 候选') : consumerVer,
      tone: isBase ? 'amber' : isRollback && step >= 2 ? 'amber' : step >= 3 ? 'forest' : 'blue',
    },
    {
      name: 'Web UI (pi.web.theme)',
      version: webUiVer,
      tone: isBase ? 'rose' : step >= 4 ? 'teal' : step >= 3 ? 'blue' : 'gray',
    },
    {
      name: 'Base (apps/roam/src/)',
      version: isBase ? '检测到源码改动 · restartNeeded' : '哈希未变更',
      tone: isBase ? 'rose' : 'gray',
    },
  ]

  let serverStatus = { chip: '待命', tone: 'gray' as Tone, detail: '', extra: '' }
  let workerStatus = { chip: '待命', tone: 'gray' as Tone, detail: '', extra: '' }
  let browserStatus = { chip: '待命', tone: 'gray' as Tone, detail: '', extra: '' }
  let invariant = ''
  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'

  if (isBase) {
    serverStatus = {
      chip: 'restartNeeded = true',
      tone: 'rose',
      detail:
        step === 1
          ? 'BaseRecords 扫描发现 apps/roam/src/ 发生改动，立即标记 restartNeeded = true。'
          : '热重载拒绝替换底座核心逻辑，要求先执行 startCheck 再运行 pi-roam restart。',
      extra: 'ObservedPlugins 暂停发布新 Web 产物，避免前后端契约漂移。',
    }
    workerStatus = {
      chip: '维持旧版运行',
      tone: 'amber',
      detail: 'Session Worker 保持当前进程与已加载版本，不触发插件重启排干。',
      extra: '现有进行中对话不受影响，待 pi-roam restart 统一平滑重启。',
    }
    browserStatus = {
      chip: '脚本发布已阻断',
      tone: 'rose',
      detail: 'Server 阻断新 Web 脚本发布（webPublished: false），客户端停留在兼容的 v1 界面。',
      extra: '顶部状态条提示运维人员：验证 startCheck 通过后执行 pi-roam restart。',
    }
    invariant =
      step === 1
        ? 'BaseRecords 在阶段 1 即识别底座 apps/roam/src/ 变更并置位 restartNeeded = true：底座代码无法通过插件热重载原地替换。'
        : '安全阻断不变量：当 restartNeeded = true 时，Chord 绝不向浏览器发布新版 Web 脚本，必须先通过 startCheck 检查并执行 pi-roam restart 整机切换。'
    invariantTone = 'rose'
  } else if (step === 1) {
    serverStatus = {
      chip: 'esbuild + CodeCache',
      tone: 'blue',
      detail: 'ObservedPlugins 编译变更插件为新 Facet，并复用 V8 CodeCache 加速求值。',
      extra: '若单插件语法或顶层求值报错，仅隔离该插件并保留其 v1。',
    }
    workerStatus = {
      chip: '等待构建产物',
      tone: 'gray',
      detail: 'Worker 侧使用 createPluginRuntime 直接执行已构建产物，无需启动 esbuild。',
      extra: '此时旧版 v1 Attempt 仍全速处理线上 RPC。',
    }
    browserStatus = {
      chip: '继续运行 v1',
      tone: 'gray',
      detail: '浏览器尚未收到新脚本通知，HeldStore 与 PageSlot 保持当前视图。',
      extra: '只有 Server 与 Worker 提交完成后才会下发浏览器脚本。',
    }
    invariant =
      '阶段 1（Load）只做隔离编译与模块求值：esbuild 仅运行在 Server（空闲自动停机），Worker 通过 createPluginRuntime 直接消费产物以守住内存预算。'
    invariantTone = 'teal'
  } else if (step === 2) {
    if (isRollback) {
      serverStatus = {
        chip: '闭包回退触发',
        tone: 'rose',
        detail: 'Provider v2 在同步 setup 演练抛错 → 退回 v1；Consumer v2 录制请求依赖 Provider v2 → 经 Closure Rule 联动回退到 v1！',
        extra: '无依赖关系的 Web UI (pi.web.theme) 通过暂存演练，继续保留在升级集合中。',
      }
      workerStatus = {
        chip: '同步演练录制 self',
        tone: 'amber',
        detail: '录制型 self 以零副作用方式校验对象工厂，提前暴露契约缺口而不污染真实文档。',
        extra: '受影响的 Provider 与 Consumer 均不进入旧工作重启名单。',
      }
      browserStatus = {
        chip: 'Web UI 候选就绪',
        tone: 'teal',
        detail: '独立的 Web UI 插件未落入回退闭包，等待阶段 3 原子提交后照常升级。',
        extra: '已失败的服务插件绝不会泄漏半成品契约到浏览器。',
      }
      invariant =
        '阶段 2（Staging Closure Rule）：同步暂存演练在无副作用的录制型 self 上运行。Provider v2 抛错后，所有录制依赖指向它的已变更 Consumer 必须随闭包一并退回 v1，而无关插件不受牵连。'
      invariantTone = 'amber'
    } else {
      serverStatus = {
        chip: '全量暂存通过',
        tone: 'teal',
        detail: 'Provider v2、Consumer v2 与 Web UI v2 均在录制型 self 上同步演练通过，无契约冲突。',
        extra: '记录每个继任对象的启动依赖，供阶段 4 激活栅栏使用。',
      }
      workerStatus = {
        chip: '依赖图已录制',
        tone: 'teal',
        detail: '新工厂未写入任何持久化文档或表，但已校验全部句柄与契约签名。',
        extra: '旧版 v1 对象在演练期间零中断。',
      }
      browserStatus = {
        chip: '待原子提交',
        tone: 'gray',
        detail: '客户端仍运行 v1，等待阶段 3 切换注册表后再接收新包。',
        extra: '遵循严格的 Server → Workers → Clients 滚动顺序。',
      }
      invariant =
        '阶段 2（Synchronous Staging）通过录制型 self 提前验证全部工厂与依赖闭包：只有通过演练的插件集合才能进入阶段 3 的原子提交。'
      invariantTone = 'teal'
    }
  } else if (step === 3) {
    serverStatus = {
      chip: isRollback ? '部分原子提交' : '全量原子提交',
      tone: isRollback ? 'amber' : 'forest',
      detail: isRollback
        ? '单批次原子提交仅切换无冲突的 Web UI v2；Provider 与 Consumer 契约表稳固停留在 v1。'
        : '单批次原子切换服务契约表、注册表与 Facet 贡献，并唤醒等待未绑定契约的挂起请求。',
      extra: '不会出现“契约已更新但注册表未切换”的中间态。',
    }
    workerStatus = {
      chip: isRollback ? '无需重启服务对象' : '标记对象 restarted',
      tone: isRollback ? 'teal' : 'blue',
      detail: isRollback
        ? 'Provider / Consumer 均保留 v1，现有 live Attempt 原地继续服务。'
        : '受影响的 live 对象标记为 restarted，准备进入阶段 4：旧 Attempt 接管 old: true 排干，新请求停泊在继任者入口。',
      extra: oldCall && !isRollback ? '提交瞬间已有 1 个进行中调用标记为 old: true。' : '当前无在途旧调用，阶段 4 可直接切换。',
    }
    browserStatus = {
      chip: '准备脚本下发',
      tone: 'blue',
      detail: 'Server 将通过验证的 Web UI v2 产物写入发布清单，准备通知标签页刷新挂载。',
      extra: 'HeldStore 持有的远端对象句柄保持不断链。',
    }
    invariant = isRollback
      ? '阶段 3（Atomic Commit）：回退闭包内的 Provider/Consumer 保持 v1 契约不变，唯有无关的 Web UI v2 原子提交，整个集群保持强一致。'
      : '阶段 3（Atomic Commit）：宿主在一个原子批次内切换契约表与注册表；任何在提交瞬间已在运行的调用自动归类为 old: true，新调用则路由给继任版本。'
    invariantTone = isRollback ? 'amber' : 'teal'
  } else {
    if (isRollback) {
      serverStatus = {
        chip: '仅滚动 Web UI',
        tone: 'amber',
        detail: 'ReloadReport 汇报 Provider 暂存错误及 Consumer 闭包回退；仅发布 Web UI v2。',
        extra: '零服务端中断，开发者修复 Provider 后再次 Apply 即可。',
      }
      workerStatus = {
        chip: 'v1 零重启继续',
        tone: 'teal',
        detail: 'Provider 与 Consumer 留在 v1，无需触发封口栅栏或重启 Attempt。',
        extra: '进行中的业务调用完全不受故障变更影响。',
      }
      browserStatus = {
        chip: 'RemountAtApplies 完成',
        tone: 'forest',
        detail: '浏览器原地重挂 Web UI v2，保留 HeldStore 与 PageSlot，并多刷两次 React 提交释放旧闭包。',
        extra: '无关界面升级照常落地。',
      }
      invariant =
        '阶段 4 滚动结果：失败变更已被闭包规则隔离在阶段 2，服务端 v1 稳定运行，无依赖的 Web UI v2 依然顺利完成 RemountAtApplies 升级。'
      invariantTone = 'amber'
    } else if (!oldCall) {
      serverStatus = {
        chip: 'Server v2 就绪',
        tone: 'forest',
        detail: 'Server 已完成向 Worker 与 Browser 的三段式滚动（Server → Worker → Client）。',
        extra: '无在途 old: true 调用，排干耗时 0 ms。',
      }
      workerStatus = {
        chip: '零等待激活 v2',
        tone: 'forest',
        detail: '无在途旧调用，旧 Attempt 立即关闭原生句柄，继任者 v2 在原文档与表上激活。',
        extra: '封口栅栏零阻塞通过。',
      }
      browserStatus = {
        chip: 'RemountAtApplies 完成',
        tone: 'forest',
        detail: '客户端应用新脚本并执行 RemountAtApplies：HeldStore 状态与 PageSlot 完整保留，额外提交两次以释放 alternate fiber 旧引用。',
        extra: '用户滚动位置、输入框草稿与会话订阅全部保留。',
      }
      invariant =
        '阶段 4（无旧工作排干）：当没有在途 old: true 调用时，旧 Attempt 立即封口释放句柄，继任者 v2 毫秒级接管，浏览器 RemountAtApplies 保持 HeldStore 与 PageSlot 不丢状态。'
      invariantTone = 'teal'
    } else if (hitSealTimeout) {
      serverStatus = {
        chip: '已越过 5s 封口上限',
        tone: 'rose',
        detail: 'old: true 调用耗时 6.5s 超过 reloadDrainTimeout = 5000ms，封口栅栏强制触发！',
        extra: '报告记录强制封口事件，确保单条慢调用永不永久卡死热重载。',
      }
      workerStatus = {
        chip: '封口强关 → v2 激活',
        tone: 'amber',
        detail: '封口栅栏强制关闭旧 Attempt 的原生句柄并激活继任者 v2；封口前已提交的写入完整保留，封口后的尾写入被拒绝。',
        extra: '避免旧/新 Attempt 同时持有同一原生资源或并发写撕裂文档。',
      }
      browserStatus = {
        chip: 'RemountAtApplies 完成',
        tone: 'teal',
        detail: '继任者 v2 接管后，浏览器完成 RemountAtApplies，HeldStore 自动重绑至 v2 而不丢 PageSlot。',
        extra: '额外两次 React 提交清除了指向退役插件包的闭包。',
      }
      invariant =
        '阶段 4 封口栅栏不变量（6.5s > 5000ms）：慢旧调用超过 reloadDrainTimeout 时，封口栅栏强制关闭旧原生句柄并放行继任者；封口前已提交的写入安全保留，封口后禁止旧代码继续落盘。'
      invariantTone = 'rose'
    } else {
      serverStatus = {
        chip: '三端滚动完成',
        tone: 'forest',
        detail: 'Server → Worker → Browser 按序生效，ReloadReport 全绿且 restartNeeded = false。',
        extra: 'old: true 在 1.2s 内自然排干，远低于 5.0s 上限。',
      }
      workerStatus = {
        chip: '1.2s 优雅排干 → v2',
        tone: 'forest',
        detail: '旧 Attempt 沿着 old: true（含经 CallNode 传播的受信任下游调用）在 1.2s 完成收尾，随后封口移交，继任者 v2 在原文档上激活。',
        extra: '排干期间到达的新请求自动停泊在新版本入口，零丢单。',
      }
      browserStatus = {
        chip: 'RemountAtApplies 完成',
        tone: 'forest',
        detail: '浏览器在 Worker 切换后执行 RemountAtApplies：HeldStore 订阅与 PageSlot 完好保留，React 多刷两次提交释放 alternate fiber。',
        extra: '无整页刷新、无热重载内存泄漏。',
      }
      invariant =
        '阶段 4 优雅排干不变量：旧 Attempt 继续完成提交瞬间已在跑的 old: true 调用（1.2s < 5000ms），排干并封口后继任者立即在现有文档与表之上激活；浏览器 RemountAtApplies 保留 HeldStore 与 PageSlot。'
      invariantTone = 'teal'
    }
  }

  const report = {
    phase: phase.value,
    restartNeeded: isBase,
    webPublished: !isBase && step >= 4,
    upgraded: isBase
      ? []
      : isRollback
        ? step >= 3
          ? ['pi.web.theme@v2']
          : []
        : step >= 3
          ? ['pi.docs@v2', 'pi.agent@v2', 'pi.web.theme@v2']
          : [],
    keptOnV1: isBase
      ? ['pi.docs@v1', 'pi.agent@v1', 'pi.web.theme@v1']
      : isRollback && step >= 2
        ? ['pi.docs@v1 (staging throw)', 'pi.agent@v1 (closure rollback)']
        : [],
    oldWorkDrain: isBase
      ? 'skipped (restartNeeded)'
      : step < 4
        ? oldCall
          ? 'in-flight (old: true)'
          : 'idle'
        : isRollback
          ? 'none (v1 kept)'
          : !oldCall
            ? '0ms (immediate cutover)'
            : hitSealTimeout
              ? '6500ms > 5000ms -> seal fence forced close'
              : '1200ms < 5000ms -> drained cleanly',
    browserAction: isBase
      ? 'blocked -> run startCheck && pi-roam restart'
      : step >= 4
        ? 'RemountAtApplies (HeldStore + PageSlot kept, 2x React commit flush)'
        : 'waiting for server/worker commit',
  }

  return {
    isBase,
    isRollback,
    isTimeout,
    drainMs,
    hitSealTimeout,
    pluginBadges,
    serverStatus,
    workerStatus,
    browserStatus,
    invariant,
    invariantTone,
    reportJson: JSON.stringify(report, null, 2),
  }
})
</script>

<template>
  <div class="pi-lab roam-reload-lab">
    <div class="pi-lab-controls reload-top-controls">
      <div class="control-block">
        <span class="pi-lab-label">热重载场景预设</span>
        <SegmentedControl
          :value="scenario"
          aria-label="选择热重载场景预设"
          @value-change="onScenarioChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="normal">正常热重载</SegmentedControlItem>
          <SegmentedControlItem value="staging-rollback">暂存阶段抛错（闭包回退）</SegmentedControlItem>
          <SegmentedControlItem value="drain-timeout">慢调用超过 5s 排干超时</SegmentedControlItem>
          <SegmentedControlItem value="base-src">改动底座 src/ 文件</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <label class="pi-field-inline">
        <Switch
          :checked="hasInFlightOld"
          :disabled="model.isBase"
          aria-label="切换是否存在进行中的旧调用 old: true"
          @checked-change="(v: boolean) => (hasInFlightOld = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>存在进行中的旧调用 (<code>old: true</code>)</span>
      </label>
    </div>

    <Stepper
      :value="phase"
      :linear="false"
      aria-label="Chord 四阶段热重载步骤"
      @value-change="onPhaseChange"
    >
      <StepperList>
        <StepperItem v-for="item in PHASES" :key="item.id" :value="item.id">
          <StepperTrigger>
            <StepperIndicator aria-hidden="true">{{ item.index }}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{{ item.short }}</StepperTitle>
          <StepperSeparator v-if="item.index < PHASES.length" />
        </StepperItem>
      </StepperList>

      <div class="reload-stepper-nav">
        <StepperPrevious>上一阶段</StepperPrevious>
        <StepperNext data-variant="solid">下一阶段</StepperNext>
        <Button @click="resetLab">重置热重载模拟</Button>
        <span class="pi-chip" :class="model.isBase ? 'rose' : 'teal'">
          restartNeeded: {{ model.isBase }}
        </span>
        <span class="pi-chip" :class="model.isBase ? 'rose' : phaseNum >= 4 ? 'forest' : 'gray'">
          webPublished: {{ !model.isBase && phaseNum >= 4 }}
        </span>
      </div>
    </Stepper>

    <div class="pi-lab-card">
      <div class="card-head">
        <h4>插件与底座版本账本（Server → Worker → Browser）</h4>
        <span class="pi-chip blue">当前：{{ PHASES[phaseNum - 1]?.title }}</span>
      </div>
      <div class="plugin-ledger">
        <div v-for="p in model.pluginBadges" :key="p.name" class="plugin-pill">
          <span class="plugin-name">{{ p.name }}</span>
          <span class="pi-chip" :class="p.tone">{{ p.version }}</span>
        </div>
      </div>
    </div>

    <div class="pi-lab-grid-3">
      <section class="pi-lab-card lane-card">
        <div class="card-head">
          <h4>① Server Host</h4>
          <span class="pi-chip" :class="model.serverStatus.tone">{{ model.serverStatus.chip }}</span>
        </div>
        <p class="lane-detail">{{ model.serverStatus.detail }}</p>
        <p class="lane-extra">{{ model.serverStatus.extra }}</p>
      </section>

      <section class="pi-lab-card lane-card">
        <div class="card-head">
          <h4>② Session Worker</h4>
          <span class="pi-chip" :class="model.workerStatus.tone">{{ model.workerStatus.chip }}</span>
        </div>
        <p class="lane-detail">{{ model.workerStatus.detail }}</p>
        <p class="lane-extra">{{ model.workerStatus.extra }}</p>
      </section>

      <section class="pi-lab-card lane-card">
        <div class="card-head">
          <h4>③ Browser (RemountAtApplies)</h4>
          <span class="pi-chip" :class="model.browserStatus.tone">{{ model.browserStatus.chip }}</span>
        </div>
        <p class="lane-detail">{{ model.browserStatus.detail }}</p>
        <p class="lane-extra">{{ model.browserStatus.extra }}</p>
      </section>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>旧工作排干与封口栅栏（SEAL FENCE）</h4>
          <span
            class="pi-chip"
            :class="model.hitSealTimeout ? 'rose' : model.drainMs > 0 ? 'teal' : 'gray'"
          >
            {{
              model.isBase
                ? '底座改动 · 未进入排干'
                : model.drainMs === 0
                  ? '0 ms · 直接切换'
                  : model.hitSealTimeout
                    ? '6,500 ms > 5,000 ms 强制封口'
                    : '1,200 ms < 5,000 ms 优雅排干'
            }}
          </span>
        </div>

        <Meter
          :value="Math.min(model.drainMs, DRAIN_LIMIT_MS)"
          :min="0"
          :max="DRAIN_LIMIT_MS"
          :data-state="model.hitSealTimeout ? 'critical' : undefined"
        >
          <div class="meter-head">
            <MeterLabel class="pi-lab-label">旧工作排干耗时相对 5000ms 封口上限</MeterLabel>
            <MeterValue class="mono-val">
              {{ model.drainMs.toLocaleString() }} ms / {{ DRAIN_LIMIT_MS.toLocaleString() }} ms
            </MeterValue>
          </div>
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>

        <div class="fence-notes">
          <div class="fence-row">
            <span class="pi-chip forest">封口前已提交写入</span>
            <span>完整保留，继任者 v2 直接在最新文档与表修订上激活。</span>
          </div>
          <div class="fence-row">
            <span class="pi-chip" :class="model.hitSealTimeout ? 'rose' : 'gray'">封口后滞后写入</span>
            <span>
              {{
                model.hitSealTimeout
                  ? '旧原生句柄已被强关，尾写入被封口栅栏拒绝，杜绝双版本并发写撕裂。'
                  : '旧调用在封口前已自然结束，无滞后写入冲突。'
              }}
            </span>
          </div>
        </div>
      </section>

      <section class="pi-lab-card">
        <div class="card-head">
          <h4>RELOADREPORT 结构化回执</h4>
          <span class="pi-chip indigo">host.reload()</span>
        </div>
        <pre class="pi-code-mini">{{ model.reportJson }}</pre>
      </section>
    </div>

    <motion.div
      :key="`${scenario}-${phase}-${hasInFlightOld}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${model.invariantTone}`"
      aria-live="polite"
    >
      <strong>Chord 热重载不变量：</strong>{{ model.invariant }}
    </motion.div>
  </div>
</template>

<style scoped>
.reload-top-controls {
  justify-content: space-between;
}

.control-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.reload-stepper-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

:deep([data-slot="stepper-item"]) {
  position: relative;
  padding: 4px 10px 4px 6px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
}

:deep([data-slot="stepper-item"][data-current]) {
  background: var(--ui-primary);
  border-color: var(--ui-primary);
  color: var(--ui-primary-foreground);
  font-weight: 600;
}

:deep([data-slot="stepper-item"][data-complete]) {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
}

:deep([data-slot="stepper-trigger"]) {
  min-height: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
}

:deep([data-slot="stepper-trigger"]::after) {
  content: "";
  position: absolute;
  inset: 0;
}

:deep([data-slot="stepper-title"]) {
  font: 500 12.5px/1.3 var(--vp-font-family-base);
  color: inherit;
  pointer-events: none;
}

:deep([data-slot="stepper-item"][data-current] [data-slot="stepper-indicator"]) {
  background: rgba(255, 255, 255, 0.22);
}

:deep([data-slot="stepper-separator"]) {
  display: none;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.card-head h4 {
  margin: 0;
}

.plugin-ledger {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 8px;
}

.plugin-pill {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 7px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.plugin-name {
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}

.lane-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.lane-detail {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ui-foreground);
}

.lane-extra {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}

.meter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.mono-val {
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-primary);
}

.fence-notes {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
}

.fence-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}
</style>
