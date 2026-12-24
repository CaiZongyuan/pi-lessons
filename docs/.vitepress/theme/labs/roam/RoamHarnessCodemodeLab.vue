<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import { Button } from '@ui-sdk/vue/button'
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@ui-sdk/vue/meter'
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

type StageId = 'sidebar' | 'wake' | 'codemode' | 'park' | 'resume'
type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

interface StageMeta {
  readonly id: StageId
  readonly index: number
  readonly short: string
  readonly title: string
}

const STAGES: readonly StageMeta[] = [
  { id: 'sidebar', index: 1, short: '1. 侧边栏浏览', title: '1. 侧边栏浏览（仅读 Server）' },
  { id: 'wake', index: 2, short: '2. 唤醒 Worker', title: '2. 用户发消息 → 唤醒 Worker' },
  { id: 'codemode', index: 3, short: '3. Code Mode 脚本', title: '3. Code Mode 执行脚本' },
  { id: 'park', index: 4, short: '4. 审批挂起与休眠', title: '4. beforeTool 审批挂起与休眠' },
  { id: 'resume', index: 5, short: '5. 重放续跑提交', title: '5. 审批通过 → 重放续跑' },
]

const WORKER_BUDGET_MIB = 55
const QUICKJS_CAP_MIB = 64

const stage = ref<StageId>('codemode')
const disableBash = ref<boolean>(false)
const approvalGate = ref<boolean>(true)

function isStage(v: string | null): v is StageId {
  return v === 'sidebar' || v === 'wake' || v === 'codemode' || v === 'park' || v === 'resume'
}

function onStageChange(v: string | null) {
  if (isStage(v)) stage.value = v
}

function resetLab() {
  stage.value = 'sidebar'
  disableBash.value = false
  approvalGate.value = true
}

const view = computed(() => {
  const s = stage.value
  const noBash = disableBash.value
  const gate = approvalGate.value

  const workerUssMib =
    s === 'sidebar'
      ? 0
      : s === 'wake'
        ? 38
        : s === 'codemode'
          ? 41
          : s === 'park'
            ? gate
              ? 0
              : 42
            : 39

  const quickJsMib =
    s === 'sidebar' || s === 'wake'
      ? 0
      : s === 'codemode'
        ? 18
        : s === 'park'
          ? gate
            ? 0
            : 22
          : 16

  const actingTools = noBash
    ? ['pi.files.read', 'pi.tools.coding.write', 'pi.html_widgets.widget.make']
    : ['pi.files.read', 'pi.tools.coding.write', 'pi.tools.coding.bash', 'pi.html_widgets.widget.make']

  const shapingBindings = noBash
    ? ['tools.pi__files__read', 'tools.pi__tools__coding__write', 'tools.pi__html_widgets__widget__make']
    : [
        'tools.pi__files__read',
        'tools.pi__tools__coding__write',
        'tools.pi__tools__coding__bash',
        'tools.pi__html_widgets__widget__make',
      ]

  const desiredJson = JSON.stringify(
    {
      agentKind: 'pi.coding.agent',
      desiredState: s === 'sidebar' ? 'idle' : s === 'park' && gate ? 'awaiting_approval' : 'active',
      shapingPolicy: {
        bashEnabled: !noBash,
        beforeToolApprovalGate: gate,
      },
      pendingRequest:
        s === 'park' && gate
          ? { id: 'req-42', tool: 'pi.tools.coding.write', notice: false, waitFor: 'RequestSettled' }
          : s === 'resume' && gate
            ? { id: 'req-42', settled: 'approved' }
            : null,
    },
    null,
    2,
  )

  const observedJson = JSON.stringify(
    {
      ownAgent:
        s === 'sidebar'
          ? { status: 'not_spawned', incarnation: 0, seq: 0 }
          : s === 'park' && gate
            ? { status: 'hibernated (RequestSettled)', incarnation: 1, seq: 11 }
            : s === 'resume'
              ? { status: 'running → completed', incarnation: gate ? 2 : 1, seq: 14 }
              : { status: 'running', incarnation: 1, seq: s === 'wake' ? 7 : 10 },
      workerFlags: s === 'sidebar' || (s === 'park' && gate) ? 'process absent (0 MiB)' : 'WORKER_V8_FLAGS',
      quickJsThread:
        quickJsMib === 0
          ? 'not running (0 MiB)'
          : `WASI worker_thread (${quickJsMib} / ${QUICKJS_CAP_MIB} MiB)`,
    },
    null,
    2,
  )

  const scriptCalls: Array<{
    id: string
    call: string
    badge: string
    tone: Tone
    note: string
  }> = [
    {
      id: 'read',
      call: 'await tools.pi__files__read({ path: "src/app.ts" })',
      badge:
        s === 'sidebar' || s === 'wake'
          ? '尚未运行'
          : s === 'codemode'
            ? '已执行 · 结果写入 Durable 缓存'
            : s === 'park'
              ? gate
                ? '结果已持久化（休眠保留）'
                : '已执行并缓存'
              : gate
                ? 'Durable 缓存重放 · 0 次重复 I/O'
                : '已完成',
      tone:
        s === 'sidebar' || s === 'wake'
          ? 'gray'
          : s === 'resume' && gate
            ? 'indigo'
            : 'teal',
      note:
        s === 'resume' && gate
          ? '重新执行脚本时直接命中 Durable 历史记录，绝不重复读取磁盘。'
          : '只读调用产生确定性回执并随 Durable 检查点落盘。',
    },
    {
      id: 'write',
      call: 'await tools.pi__tools__coding__write({ path: "src/app.ts", patch })',
      badge:
        s === 'sidebar' || s === 'wake'
          ? '尚未运行'
          : s === 'codemode'
            ? gate
              ? '命中 beforeTool 审批钩子'
              : '直接执行写入'
            : s === 'park'
              ? gate
                ? '已挂起等待 RequestSettled'
                : '无闸门 · 直接写入完成'
              : '审批通过 · 执行写入完成',
      tone:
        s === 'sidebar' || s === 'wake'
          ? 'gray'
          : (s === 'codemode' || s === 'park') && gate
            ? 'amber'
            : 'forest',
      note:
        gate && (s === 'codemode' || s === 'park')
          ? 'beforeTool 签发人工 Request (notice: false)，任务停泊于 RequestSettled，零内存等待人工决定。'
          : '写入工具执行并把结果条目提交到持久会话日志。',
    },
    {
      id: 'widget',
      call: 'await tools.pi__html_widgets__widget__make({ title: "改动预览" })',
      badge:
        s === 'resume'
          ? '已执行 · 渲染不透明沙箱组件'
          : s === 'park' && !gate
            ? '无闸门 · 连续执行完成'
            : '等待 write 完成后继续',
      tone: s === 'resume' || (s === 'park' && !gate) ? 'forest' : 'gray',
      note: '脚本续跑后在同一 Code Mode 任务内生成交互式 HTML Widget，并通过 OwnAgent(incarnation, seq) 回报 Observed 状态。',
    },
  ]

  let invariant = ''
  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'

  if (s === 'sidebar') {
    invariant =
      '按需拉起与 Desired/Observed 分离：仅浏览侧边栏时，Server 直接提供 AgentKind 摘要而不启动任何 Session Worker（Worker USS = 0 MiB），确保数百个历史会话几乎零内存驻留。'
  } else if (s === 'wake') {
    invariant =
      'LocalRunner 仅在用户真正发言时以 WORKER_V8_FLAGS 拉起 Worker（~38 MiB < 55 MiB 预算）；同时把 Acting（thingTools 工具执行）与 Shaping（thingHarness 提示词与绑定裁剪）严格分层。'
  } else if (s === 'codemode') {
    invariant =
      'Code Mode 延迟启动 64 MiB 堆上限的 QuickJS WASI worker_thread（仅在实际跑脚本时分配）；每次工具调用都会经宿主 Durable 账本留痕，为后续断点续跑提供缓存基础。'
  } else if (s === 'park') {
    if (gate) {
      invariantTone = 'amber'
      invariant =
        '审批挂起零内存驻留：beforeTool 抛出人工 Request（notice: false）并将 Durable 任务停泊在 RequestSettled；QuickJS 线程立即退出、空闲 Worker 可整进程休眠（0 MiB），等几小时后审批通过再精确恢复。'
    } else {
      invariantTone = 'teal'
      invariant =
        '已关闭 beforeTool 人工审批闸门：脚本不进入 RequestSettled 停泊，QuickJS 线程（22 MiB）与 Worker（42 MiB）持续驻留内存并直接贯穿执行 write 与 widget__make。'
    }
  } else {
    invariant = gate
      ? 'Durable 重放续跑不变量：审批通过唤醒新代次 Worker（incarnation: 2），QuickJS 重跑脚本时直接重放已缓存的 pi__files__read 结果而不重复触发副作用，再执行获批的 write 与 widget__make 并通过 OwnAgent 提交 Observed 状态。'
      : '执行收尾不变量：所有工具结果与 Observed 状态通过 OwnAgent(incarnation, seq) 原子汇报回 Server，侧边栏无需轮询 Worker 即可看到最终摘要。'
  }

  return {
    workerUssMib,
    quickJsMib,
    actingTools,
    shapingBindings,
    desiredJson,
    observedJson,
    scriptCalls,
    invariant,
    invariantTone,
  }
})
</script>

<template>
  <div class="pi-lab roam-harness-lab">
    <Stepper
      :value="stage"
      :linear="false"
      aria-label="Session Worker 与 Code Mode 五阶段生命周期"
      @value-change="onStageChange"
    >
      <StepperList>
        <StepperItem v-for="item in STAGES" :key="item.id" :value="item.id">
          <StepperTrigger>
            <StepperIndicator aria-hidden="true">{{ item.index }}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{{ item.short }}</StepperTitle>
          <StepperSeparator v-if="item.index < STAGES.length" />
        </StepperItem>
      </StepperList>

      <div class="harness-nav-row">
        <StepperPrevious>上一步</StepperPrevious>
        <StepperNext data-variant="solid">下一步</StepperNext>
        <Button @click="resetLab">重置生命周期</Button>
      </div>
    </Stepper>

    <div class="pi-lab-controls harness-switches">
      <label class="pi-field-inline">
        <Switch
          :checked="disableBash"
          aria-label="工具开关：关闭 bash (pi.tools.coding)"
          @checked-change="(v: boolean) => (disableBash = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>工具开关：关闭 <code>bash</code> (<code>pi.tools.coding</code>)</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="approvalGate"
          aria-label="注入 beforeTool 人工审批闸门"
          @checked-change="(v: boolean) => (approvalGate = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>注入 <code>beforeTool</code> 人工审批闸门</span>
      </label>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>SESSION WORKER USS 内存预算</h4>
          <span class="pi-chip" :class="view.workerUssMib === 0 ? 'teal' : 'blue'">
            {{ view.workerUssMib === 0 ? '休眠 / 未启动' : '运行中 (WORKER_V8_FLAGS)' }}
          </span>
        </div>
        <Meter
          :value="view.workerUssMib"
          :min="0"
          :max="WORKER_BUDGET_MIB"
          :data-state="view.workerUssMib >= 48 ? 'suboptimal' : undefined"
        >
          <div class="meter-head">
            <MeterLabel class="pi-lab-label">Worker USS 相对 55 MiB 预算</MeterLabel>
            <MeterValue class="mono-val">{{ view.workerUssMib }} / {{ WORKER_BUDGET_MIB }} MiB</MeterValue>
          </div>
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
      </section>

      <section class="pi-lab-card">
        <div class="card-head">
          <h4>CODE MODE QUICKJS WASI 堆上限</h4>
          <span class="pi-chip" :class="view.quickJsMib === 0 ? 'gray' : 'indigo'">
            {{ view.quickJsMib === 0 ? 'worker_thread 未驻留' : '懒加载运行中' }}
          </span>
        </div>
        <Meter
          :value="view.quickJsMib"
          :min="0"
          :max="QUICKJS_CAP_MIB"
          :data-state="view.quickJsMib >= 52 ? 'suboptimal' : undefined"
        >
          <div class="meter-head">
            <MeterLabel class="pi-lab-label">QuickJS WASI 堆相对 64 MiB 上限</MeterLabel>
            <MeterValue class="mono-val">{{ view.quickJsMib }} / {{ QUICKJS_CAP_MIB }} MiB</MeterValue>
          </div>
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
      </section>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>DESIRED 状态（SERVER 权威意图）</h4>
          <span class="pi-chip blue">AgentKind · Server</span>
        </div>
        <pre class="pi-code-mini">{{ view.desiredJson }}</pre>
      </section>

      <section class="pi-lab-card">
        <div class="card-head">
          <h4>OBSERVED 状态（WORKER · OWNAGENT）</h4>
          <span class="pi-chip teal">OwnAgent (incarnation, seq)</span>
        </div>
        <pre class="pi-code-mini">{{ view.observedJson }}</pre>
      </section>
    </div>

    <section class="pi-lab-card" aria-label="Acting 与 Shaping 分层及 Code Mode 重放轨迹">
      <div class="card-head">
        <h4>ACTING (THINGTOOLS) vs SHAPING (THINGHARNESS) 实时投影</h4>
        <span class="pi-chip" :class="disableBash ? 'amber' : 'forest'">
          {{ disableBash ? 'thingHarness 已重算：bash 已从提示词与绑定移除' : '全量编码工具可用（含 bash）' }}
        </span>
      </div>

      <div class="shaping-split">
        <div class="shaping-col">
          <span class="pi-lab-label">Acting · thingTools 注册工具</span>
          <div class="chip-wrap">
            <span v-for="t in view.actingTools" :key="t" class="pi-chip blue">{{ t }}</span>
            <span v-if="disableBash" class="pi-chip rose strike-chip">pi.tools.coding.bash (已关闭)</span>
          </div>
        </div>
        <div class="shaping-col">
          <span class="pi-lab-label">Shaping · thingHarness 注入 Code Mode 绑定</span>
          <div class="chip-wrap">
            <span v-for="b in view.shapingBindings" :key="b" class="pi-chip violet">{{ b }}</span>
            <span v-if="disableBash" class="pi-chip rose strike-chip">tools.pi__tools__coding__bash (已裁剪)</span>
          </div>
        </div>
      </div>

      <div class="trace-section">
        <span class="pi-lab-label">Code Mode 脚本调用与 Durable 重放轨迹</span>
        <ol class="call-trace">
          <li v-for="item in view.scriptCalls" :key="item.id" class="trace-item">
            <div class="trace-top">
              <code class="trace-code">{{ item.call }}</code>
              <span class="pi-chip" :class="item.tone">{{ item.badge }}</span>
            </div>
            <p class="trace-note">{{ item.note }}</p>
          </li>
        </ol>
      </div>
    </section>

    <motion.div
      :key="`${stage}-${disableBash}-${approvalGate}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${view.invariantTone}`"
      aria-live="polite"
    >
      <strong>Worker 与 Code Mode 不变量：</strong>{{ view.invariant }}
    </motion.div>
  </div>
</template>

<style scoped>
.harness-nav-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.harness-switches {
  justify-content: space-between;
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

.shaping-split {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--ui-border);
}

.shaping-col {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.strike-chip {
  text-decoration: line-through;
}

.trace-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}

.call-trace {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.trace-item {
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.trace-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.trace-code {
  font: 600 12px/1.4 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}

.trace-note {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}

@media (max-width: 720px) {
  .shaping-split {
    grid-template-columns: 1fr;
  }
}
</style>
