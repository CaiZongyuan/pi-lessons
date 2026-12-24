<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallRow,
  WaterfallRowHeader,
  type WaterfallBarLabelDetails,
  type WaterfallDataItem,
} from '@ui-sdk/vue/waterfall'

type ExecMode = 'parallel' | 'sequential'
type TerminateMode = 'none' | 'only-a' | 'all'

interface BatchSpan {
  readonly value: string
  readonly label: string
  readonly start: number
  readonly duration: number
  readonly tag: string
  readonly color: string
}

interface ArrivalItem {
  readonly id: 'A' | 'B' | 'C'
  readonly tool: string
  readonly timeMs: number
  readonly reason: string
  readonly tone: 'green' | 'rose' | 'amber'
}

const CALLS = [
  { id: 'A' as const, tool: 'read_large', execMs: 40, prepMs: 2 },
  { id: 'B' as const, tool: 'stat_fast', execMs: 5, prepMs: 2 },
  { id: 'C' as const, tool: 'grep_mid', execMs: 20, prepMs: 2 },
]

const configMode = ref<ExecMode>('parallel')
const blockB = ref(false)
const bSequential = ref(false)
const terminateMode = ref<TerminateMode>('none')
const selectedSpan = ref<string>('exec-B')

const effectiveMode = computed<ExecMode>(() =>
  configMode.value === 'sequential' || bSequential.value ? 'sequential' : 'parallel',
)

function isExecMode(v: string | null): v is ExecMode {
  return v === 'parallel' || v === 'sequential'
}

function isTerminateMode(v: string | null): v is TerminateMode {
  return v === 'none' || v === 'only-a' || v === 'all'
}

function onExecModeChange(v: string | null) {
  if (isExecMode(v)) configMode.value = v
}

function onTerminateModeChange(v: string | null) {
  if (isTerminateMode(v)) terminateMode.value = v
}

function onBlockBChange(v: boolean) {
  blockB.value = v
}

function onBSequentialChange(v: boolean) {
  bSequential.value = v
}

function onSpanChange(v: string | null) {
  if (v) selectedSpan.value = v
}

function applyPreset(name: 'default' | 'block-b' | 'b-seq' | 'only-a-term' | 'all-term') {
  if (name === 'default') {
    configMode.value = 'parallel'
    blockB.value = false
    bSequential.value = false
    terminateMode.value = 'none'
    selectedSpan.value = 'exec-B'
  } else if (name === 'block-b') {
    configMode.value = 'parallel'
    blockB.value = true
    bSequential.value = false
    terminateMode.value = 'none'
    selectedSpan.value = 'prep-B'
  } else if (name === 'b-seq') {
    configMode.value = 'parallel'
    blockB.value = false
    bSequential.value = true
    terminateMode.value = 'none'
    selectedSpan.value = 'exec-A'
  } else if (name === 'only-a-term') {
    configMode.value = 'parallel'
    blockB.value = false
    bSequential.value = false
    terminateMode.value = 'only-a'
    selectedSpan.value = 'exec-A'
  } else {
    configMode.value = 'parallel'
    blockB.value = false
    bSequential.value = false
    terminateMode.value = 'all'
    selectedSpan.value = 'commit'
  }
}

const simulation = computed(() => {
  const spans: BatchSpan[] = []
  const arrivals: ArrivalItem[] = []
  let cursor = 0

  if (effectiveMode.value === 'parallel') {
    const prepEnds: Record<'A' | 'B' | 'C', number> = { A: 0, B: 0, C: 0 }
    for (const c of CALLS) {
      const start = cursor
      const dur = c.prepMs
      cursor += dur
      prepEnds[c.id] = cursor
      const isBlocked = c.id === 'B' && blockB.value
      spans.push({
        value: `prep-${c.id}`,
        label: `预检 ${c.id} (${c.tool})`,
        start,
        duration: dur,
        tag: isBlocked ? '被拦截' : '串行预检',
        color: isBlocked ? 'var(--pi-rose-border)' : 'var(--pi-amber-border)',
      })
      if (isBlocked) {
        arrivals.push({
          id: 'B',
          tool: c.tool,
          timeMs: cursor,
          reason: '预检期间被 beforeToolCall 阻断，立即发出 tool_execution_end',
          tone: 'rose',
        })
      }
    }

    const execStart = cursor
    const running = CALLS.filter((c) => !(c.id === 'B' && blockB.value))
    let maxEnd = execStart
    const completed: ArrivalItem[] = []

    for (const c of running) {
      const end = execStart + c.execMs
      if (end > maxEnd) maxEnd = end
      spans.push({
        value: `exec-${c.id}`,
        label: `执行 ${c.id} (${c.execMs}ms)`,
        start: execStart,
        duration: c.execMs,
        tag: `${c.execMs}ms`,
        color: 'var(--pi-green-border)',
      })
      completed.push({
        id: c.id,
        tool: c.tool,
        timeMs: end,
        reason: `Promise.all 并发完成（耗时 ${c.execMs}ms）`,
        tone: 'green',
      })
    }

    completed.sort((x, y) => x.timeMs - y.timeMs)
    arrivals.push(...completed)

    spans.push({
      value: 'commit',
      label: '写入 toolResult [A→B→C]',
      start: maxEnd,
      duration: 3,
      tag: '源码序',
      color: 'var(--pi-indigo-border)',
    })

    return { spans, arrivals, totalMs: maxEnd + 4 }
  }

  for (const c of CALLS) {
    const isBlocked = c.id === 'B' && blockB.value
    const prepStart = cursor
    cursor += c.prepMs
    spans.push({
      value: `prep-${c.id}`,
      label: `预检 ${c.id} (${c.tool})`,
      start: prepStart,
      duration: c.prepMs,
      tag: isBlocked ? '被拦截' : '预检',
      color: isBlocked ? 'var(--pi-rose-border)' : 'var(--pi-amber-border)',
    })

    if (isBlocked) {
      arrivals.push({
        id: 'B',
        tool: c.tool,
        timeMs: cursor,
        reason: '顺序模式预检拦截，跳过 execute() 立即发出',
        tone: 'rose',
      })
    } else {
      const execStart = cursor
      cursor += c.execMs
      spans.push({
        value: `exec-${c.id}`,
        label: `执行 ${c.id} (${c.execMs}ms)`,
        start: execStart,
        duration: c.execMs,
        tag: `${c.execMs}ms`,
        color: 'var(--pi-green-border)',
      })
      arrivals.push({
        id: c.id,
        tool: c.tool,
        timeMs: cursor,
        reason: `顺序模式逐个执行完成（t=${cursor}ms）`,
        tone: 'green',
      })
    }
  }

  spans.push({
    value: 'commit',
    label: 'turn_end toolResults=[A,B,C]',
    start: cursor,
    duration: 3,
    tag: '源码序',
    color: 'var(--pi-indigo-border)',
  })

  return { spans, arrivals, totalMs: cursor + 4 }
})

const waterfallItems = computed<WaterfallDataItem[]>(() =>
  simulation.value.spans.map((s) => ({
    value: s.value,
    label: s.label,
    start: s.start,
    duration: s.duration,
  })),
)

const terminateStatus = computed(() => {
  const aTerm = terminateMode.value === 'only-a' || terminateMode.value === 'all'
  const bTerm = terminateMode.value === 'all' && !blockB.value
  const cTerm = terminateMode.value === 'all'
  const batchTerminates = aTerm && bTerm && cTerm
  return {
    items: [
      { id: 'A', terminate: aTerm, note: aTerm ? 'terminate: true' : '未设置' },
      {
        id: 'B',
        terminate: bTerm,
        note: blockB.value ? '预检阻断错误结果（无 terminate）' : bTerm ? 'terminate: true' : '未设置',
      },
      { id: 'C', terminate: cTerm, note: cTerm ? 'terminate: true' : '未设置' },
    ],
    batchTerminates,
  }
})

const invariantBanner = computed<{ text: string; tone: 'teal' | 'amber' | 'rose' }>(() => {
  if (bSequential.value && configMode.value === 'parallel') {
    return {
      text: `只要批内任一工具（此处 B）声明 executionMode: "sequential"，executeToolCalls (:508) 会将整批降级为顺序执行（总耗时升至 ${simulation.value.totalMs}ms），到达序与源码序同为 A → B → C。`,
      tone: 'amber',
    }
  }
  if (blockB.value && effectiveMode.value === 'parallel') {
    return {
      text: '预检按源码序串行执行：B 被 tool_call 拦截后在 Promise.all 之前就立即发出 tool_execution_end，到达序为 B(预检拦截) → C → A，但写入 transcript 的 toolResult 仍严格为 A → B → C！',
      tone: 'rose',
    }
  }
  if (terminateMode.value === 'only-a') {
    return {
      text: 'shouldTerminateToolBatch (:689) 要求批内「每一个」已最终确定的结果都设 terminate: true；仅 A 设置时，整批不会提前终止，循环仍继续请求下一轮模型！',
      tone: 'amber',
    }
  }
  if (terminateStatus.value.batchTerminates) {
    return {
      text: 'A、B、C 三个最终结果全部携带 terminate: true → shouldTerminateToolBatch 返回 true，写入 toolResult [A→B→C] 后直接结束运行，不再发起下一轮模型调用。',
      tone: 'teal',
    }
  }
  if (effectiveMode.value === 'sequential') {
    return {
      text: `顺序模式下每次调用跑完 start → prepare → execute → finalize → tool_execution_end → toolResult 后才开始下一个，总耗时 ${simulation.value.totalMs}ms，到达序与源码序一致。`,
      tone: 'teal',
    }
  }
  return {
    text: `默认并发批量（总耗时 ${simulation.value.totalMs}ms）：串行预检后由 Promise.all 并发执行，tool_execution_end 按完成序 B(5ms) → C(20ms) → A(40ms) 到达，写入 transcript 的 toolResult 严格保持源码序 A → B → C。`,
    tone: 'teal',
  }
})

function getBarLabel(item: WaterfallDataItem, { start, duration }: WaterfallBarLabelDetails) {
  return `${item.label}，起始 ${start} 毫秒，耗时 ${duration} 毫秒`
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-presets" role="group" aria-label="并发批量工具场景预设">
      <span class="pi-lab-label">如果……会怎样？</span>
      <Button @click="applyPreset('default')">默认并发 B→C→A</Button>
      <Button @click="applyPreset('block-b')">B 在预检被拦截</Button>
      <Button @click="applyPreset('b-seq')">B 声明 sequential 降级整批</Button>
      <Button @click="applyPreset('only-a-term')">仅 A 设 terminate</Button>
      <Button @click="applyPreset('all-term')">全批设 terminate 提前结束</Button>
      <Button @click="applyPreset('default')">重置批量状态</Button>
    </div>

    <div class="pi-lab-controls">
      <div class="control-group">
        <span class="pi-lab-label">toolExecution 配置</span>
        <SegmentedControl
          :value="configMode"
          aria-label="选择批量工具执行模式"
          @value-change="onExecModeChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="parallel">parallel（默认）</SegmentedControlItem>
          <SegmentedControlItem value="sequential">sequential</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <label class="pi-field-inline">
        <Switch
          :checked="blockB"
          aria-label="B 被 tool_call 拦截"
          @checked-change="onBlockBChange"
        >
          <SwitchThumb />
        </Switch>
        <span>B 被 tool_call 拦截</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="bSequential"
          aria-label="B 声明 executionMode sequential"
          @checked-change="onBSequentialChange"
        >
          <SwitchThumb />
        </Switch>
        <span>B 声明 executionMode: sequential</span>
      </label>

      <div class="control-group">
        <span class="pi-lab-label">terminate 标记</span>
        <SegmentedControl
          :value="terminateMode"
          aria-label="选择工具结果 terminate 标记"
          @value-change="onTerminateModeChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="none">无终止标记</SegmentedControlItem>
          <SegmentedControlItem value="only-a">仅 A 设终止</SegmentedControlItem>
          <SegmentedControlItem value="all">全部设终止</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>

    <div class="pi-lab-invariant" :class="`tone-${invariantBanner.tone}`" aria-live="polite">
      {{ invariantBanner.text }}
    </div>

    <section class="pi-lab-card" aria-label="批量工具执行瀑布时间轴">
      <div class="card-head-row">
        <h4>三工具时序瀑布（A: 40ms · B: 5ms · C: 20ms）</h4>
        <div class="head-chips">
          <span class="pi-chip" :class="effectiveMode === 'parallel' ? 'teal' : 'amber'">
            实际模式：{{ effectiveMode }}
          </span>
          <span class="pi-chip blue">总墙钟耗时：{{ simulation.totalMs }}ms</span>
        </div>
      </div>

      <Waterfall
        aria-label="A B C 三工具预检与并发执行时间轴"
        :items="waterfallItems"
        :range="[0, simulation.totalMs]"
        :value="selectedSpan"
        :format="{ style: 'unit', unit: 'millisecond', unitDisplay: 'narrow' }"
        :get-bar-label="getBarLabel"
        @value-change="onSpanChange"
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>阶段 / 工具</WaterfallColumnHeader>
          <WaterfallColumnHeader>属性</WaterfallColumnHeader>
          <WaterfallColumnHeader aria-label="时间轴">
            <WaterfallAxis :max-ticks="5" />
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        <WaterfallRow v-for="span in simulation.spans" :key="span.value" :value="span.value">
          <WaterfallRowHeader>{{ span.label }}</WaterfallRowHeader>
          <WaterfallCell>{{ span.tag }}</WaterfallCell>
          <WaterfallBar :style="{ '--wf-color': span.color }" />
        </WaterfallRow>
      </Waterfall>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" aria-label="tool_execution_end 事件到达顺序">
        <h4>TOOL_EXECUTION_END 到达序（监听器视角）</h4>
        <ol class="order-list">
          <li v-for="(item, idx) in simulation.arrivals" :key="item.id" class="order-row">
            <span class="pi-chip" :class="item.tone">{{ idx + 1 }}. {{ item.id }} ({{ item.tool }})</span>
            <span class="order-time">t={{ item.timeMs }}ms</span>
            <span class="order-desc">{{ item.reason }}</span>
          </li>
        </ol>
      </section>

      <section class="pi-lab-card" aria-label="写入 transcript 的 toolResult 顺序">
        <h4>写入 TRANSCRIPT 的 TOOLRESULT 序（始终源码序）</h4>
        <ol class="order-list">
          <li v-for="(c, idx) in CALLS" :key="c.id" class="order-row">
            <span class="pi-chip" :class="c.id === 'B' && blockB ? 'rose' : 'indigo'">
              {{ idx + 1 }}. toolResult {{ c.id }} ({{ c.tool }})
            </span>
            <span class="order-desc">
              {{
                c.id === 'B' && blockB
                  ? 'isError: true · "Tool execution was blocked"（仍排在第 2 位）'
                  : `按助手消息中原始调用顺序第 ${idx + 1} 位写入`
              }}
            </span>
          </li>
        </ol>
      </section>
    </div>

    <section class="pi-lab-card terminate-card" aria-label="批量提前终止判定">
      <div class="card-head-row">
        <h4>SHOULDTERMINATETOOLBATCH 判定（agent-loop.ts:689）</h4>
        <span class="pi-chip" :class="terminateStatus.batchTerminates ? 'rose' : 'teal'">
          {{ terminateStatus.batchTerminates ? '提前结束运行 → agent_end' : '未全部设 terminate → 继续下一轮' }}
        </span>
      </div>
      <div class="term-grid">
        <div v-for="t in terminateStatus.items" :key="t.id" class="term-item">
          <span class="pi-chip" :class="t.terminate ? 'amber' : 'gray'">工具 {{ t.id }}</span>
          <span>{{ t.note }}</span>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.control-group {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.card-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.card-head-row h4 {
  margin: 0;
}
.head-chips {
  display: inline-flex;
  gap: 6px;
  flex-wrap: wrap;
}
.order-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.order-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: 7px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}
.order-time {
  font: 600 11px/1.3 var(--vp-font-family-mono);
  color: var(--ui-primary);
}
.order-desc {
  font-size: 12px;
  line-height: 1.45;
  color: var(--ui-muted-foreground);
}
.term-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.term-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 7px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 12px;
  color: var(--ui-muted-foreground);
}
@media (max-width: 640px) {
  .term-grid {
    grid-template-columns: 1fr;
  }
}
</style>
