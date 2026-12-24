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
import { useLocalizedCopy } from '../../lib/i18n'
import { PI_PARALLEL_BATCH_LAB_COPY, type ExecMode } from './PiParallelBatchLab.i18n'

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

const copy = useLocalizedCopy(PI_PARALLEL_BATCH_LAB_COPY)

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
  const t = copy.value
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
        label: t.prepSpanLabel(c.id, c.tool),
        start,
        duration: dur,
        tag: isBlocked ? t.tagBlocked : t.tagSerialPrep,
        color: isBlocked ? 'var(--pi-rose-border)' : 'var(--pi-amber-border)',
      })
      if (isBlocked) {
        arrivals.push({
          id: 'B',
          tool: c.tool,
          timeMs: cursor,
          reason: t.reasonBlockedParallel,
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
        label: t.execSpanLabel(c.id, c.execMs),
        start: execStart,
        duration: c.execMs,
        tag: `${c.execMs}ms`,
        color: 'var(--pi-green-border)',
      })
      completed.push({
        id: c.id,
        tool: c.tool,
        timeMs: end,
        reason: t.reasonParallelDone(c.execMs),
        tone: 'green',
      })
    }

    completed.sort((x, y) => x.timeMs - y.timeMs)
    arrivals.push(...completed)

    spans.push({
      value: 'commit',
      label: t.commitLabelParallel,
      start: maxEnd,
      duration: 3,
      tag: t.tagSourceOrder,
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
      label: t.prepSpanLabel(c.id, c.tool),
      start: prepStart,
      duration: c.prepMs,
      tag: isBlocked ? t.tagBlocked : t.tagPrep,
      color: isBlocked ? 'var(--pi-rose-border)' : 'var(--pi-amber-border)',
    })

    if (isBlocked) {
      arrivals.push({
        id: 'B',
        tool: c.tool,
        timeMs: cursor,
        reason: t.reasonBlockedSequential,
        tone: 'rose',
      })
    } else {
      const execStart = cursor
      cursor += c.execMs
      spans.push({
        value: `exec-${c.id}`,
        label: t.execSpanLabel(c.id, c.execMs),
        start: execStart,
        duration: c.execMs,
        tag: `${c.execMs}ms`,
        color: 'var(--pi-green-border)',
      })
      arrivals.push({
        id: c.id,
        tool: c.tool,
        timeMs: cursor,
        reason: t.reasonSequentialDone(cursor),
        tone: 'green',
      })
    }
  }

  spans.push({
    value: 'commit',
    label: t.commitLabelSequential,
    start: cursor,
    duration: 3,
    tag: t.tagSourceOrder,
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
  const t = copy.value
  const aTerm = terminateMode.value === 'only-a' || terminateMode.value === 'all'
  const bTerm = terminateMode.value === 'all' && !blockB.value
  const cTerm = terminateMode.value === 'all'
  const batchTerminates = aTerm && bTerm && cTerm
  return {
    items: [
      { id: 'A', terminate: aTerm, note: aTerm ? t.termSet : t.termUnset },
      {
        id: 'B',
        terminate: bTerm,
        note: blockB.value ? t.termBlockedNoTerminate : bTerm ? t.termSet : t.termUnset,
      },
      { id: 'C', terminate: cTerm, note: cTerm ? t.termSet : t.termUnset },
    ],
    batchTerminates,
  }
})

const invariantBanner = computed<{ text: string; tone: 'teal' | 'amber' | 'rose' }>(() => {
  const t = copy.value
  if (bSequential.value && configMode.value === 'parallel') {
    return {
      text: t.bannerDowngraded(simulation.value.totalMs),
      tone: 'amber',
    }
  }
  if (blockB.value && effectiveMode.value === 'parallel') {
    return {
      text: t.bannerBlockedParallel,
      tone: 'rose',
    }
  }
  if (terminateMode.value === 'only-a') {
    return {
      text: t.bannerOnlyATerm,
      tone: 'amber',
    }
  }
  if (terminateStatus.value.batchTerminates) {
    return {
      text: t.bannerAllTerm,
      tone: 'teal',
    }
  }
  if (effectiveMode.value === 'sequential') {
    return {
      text: t.bannerSequential(simulation.value.totalMs),
      tone: 'teal',
    }
  }
  return {
    text: t.bannerDefaultParallel(simulation.value.totalMs),
    tone: 'teal',
  }
})

function getBarLabel(item: WaterfallDataItem, { start, duration }: WaterfallBarLabelDetails) {
  return copy.value.formatBarLabel(item.label, start, duration)
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-presets" role="group" :aria-label="copy.presetsGroupAria">
      <span class="pi-lab-label">{{ copy.whatIfLabel }}</span>
      <Button @click="applyPreset('default')">{{ copy.presetDefault }}</Button>
      <Button @click="applyPreset('block-b')">{{ copy.presetBlockB }}</Button>
      <Button @click="applyPreset('b-seq')">{{ copy.presetBSeq }}</Button>
      <Button @click="applyPreset('only-a-term')">{{ copy.presetOnlyATerm }}</Button>
      <Button @click="applyPreset('all-term')">{{ copy.presetAllTerm }}</Button>
      <Button @click="applyPreset('default')">{{ copy.presetReset }}</Button>
    </div>

    <div class="pi-lab-controls">
      <div class="control-group">
        <span class="pi-lab-label">{{ copy.toolExecutionLabel }}</span>
        <SegmentedControl
          :value="configMode"
          :aria-label="copy.execModeAria"
          @value-change="onExecModeChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="parallel">{{ copy.execModeParallel }}</SegmentedControlItem>
          <SegmentedControlItem value="sequential">{{ copy.execModeSequential }}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <label class="pi-field-inline">
        <Switch
          :checked="blockB"
          :aria-label="copy.blockBLabel"
          @checked-change="onBlockBChange"
        >
          <SwitchThumb />
        </Switch>
        <span>{{ copy.blockBLabel }}</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="bSequential"
          :aria-label="copy.bSequentialAria"
          @checked-change="onBSequentialChange"
        >
          <SwitchThumb />
        </Switch>
        <span>{{ copy.bSequentialLabel }}</span>
      </label>

      <div class="control-group">
        <span class="pi-lab-label">{{ copy.terminateFlagLabel }}</span>
        <SegmentedControl
          :value="terminateMode"
          :aria-label="copy.terminateModeAria"
          @value-change="onTerminateModeChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="none">{{ copy.termNone }}</SegmentedControlItem>
          <SegmentedControlItem value="only-a">{{ copy.termOnlyA }}</SegmentedControlItem>
          <SegmentedControlItem value="all">{{ copy.termAll }}</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>

    <div class="pi-lab-invariant" :class="`tone-${invariantBanner.tone}`" aria-live="polite">
      {{ invariantBanner.text }}
    </div>

    <section class="pi-lab-card" :aria-label="copy.waterfallCardAria">
      <div class="card-head-row">
        <h4>{{ copy.waterfallHeading }}</h4>
        <div class="head-chips">
          <span class="pi-chip" :class="effectiveMode === 'parallel' ? 'teal' : 'amber'">
            {{ copy.effectiveModeChip(effectiveMode) }}
          </span>
          <span class="pi-chip blue">{{ copy.totalWallTimeChip(simulation.totalMs) }}</span>
        </div>
      </div>

      <Waterfall
        :aria-label="copy.waterfallAria"
        :items="waterfallItems"
        :range="[0, simulation.totalMs]"
        :value="selectedSpan"
        :format="{ style: 'unit', unit: 'millisecond', unitDisplay: 'narrow' }"
        :get-bar-label="getBarLabel"
        @value-change="onSpanChange"
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>{{ copy.colPhaseTool }}</WaterfallColumnHeader>
          <WaterfallColumnHeader>{{ copy.colAttr }}</WaterfallColumnHeader>
          <WaterfallColumnHeader :aria-label="copy.colTimelineAria">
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
      <section class="pi-lab-card" :aria-label="copy.arrivalCardAria">
        <h4>{{ copy.arrivalHeading }}</h4>
        <ol class="order-list">
          <li v-for="(item, idx) in simulation.arrivals" :key="item.id" class="order-row">
            <span class="pi-chip" :class="item.tone">{{ idx + 1 }}. {{ item.id }} ({{ item.tool }})</span>
            <span class="order-time">t={{ item.timeMs }}ms</span>
            <span class="order-desc">{{ item.reason }}</span>
          </li>
        </ol>
      </section>

      <section class="pi-lab-card" :aria-label="copy.transcriptCardAria">
        <h4>{{ copy.transcriptHeading }}</h4>
        <ol class="order-list">
          <li v-for="(c, idx) in CALLS" :key="c.id" class="order-row">
            <span class="pi-chip" :class="c.id === 'B' && blockB ? 'rose' : 'indigo'">
              {{ idx + 1 }}. toolResult {{ c.id }} ({{ c.tool }})
            </span>
            <span class="order-desc">
              {{
                c.id === 'B' && blockB
                  ? copy.transcriptBlockedDesc
                  : copy.transcriptNormalDesc(idx + 1)
              }}
            </span>
          </li>
        </ol>
      </section>
    </div>

    <section class="pi-lab-card terminate-card" :aria-label="copy.terminateCardAria">
      <div class="card-head-row">
        <h4>{{ copy.terminateHeading }}</h4>
        <span class="pi-chip" :class="terminateStatus.batchTerminates ? 'rose' : 'teal'">
          {{ terminateStatus.batchTerminates ? copy.terminateChipEarlyEnd : copy.terminateChipContinue }}
        </span>
      </div>
      <div class="term-grid">
        <div v-for="t in terminateStatus.items" :key="t.id" class="term-item">
          <span class="pi-chip" :class="t.terminate ? 'amber' : 'gray'">{{ copy.toolChip(t.id) }}</span>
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
