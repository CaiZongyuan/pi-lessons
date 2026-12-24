<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import gsap from 'gsap'
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from '@ui-sdk/vue/slider'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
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
  type WaterfallData,
  type WaterfallDataItem,
} from '@ui-sdk/vue/waterfall'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  DURABLE_TURN_SCRUBBER_COPY,
  type CommitSeq,
  type PhaseId,
} from './DurableTurnScrubberLab.i18n'

type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'
type TableName = 'entries' | 'tasks' | 'submissions' | 'pi.live' | 'pi.usage' | 'conversations'

interface BatchBase {
  readonly table: TableName
  readonly tone: Tone
}

interface BatchRow extends BatchBase {
  readonly detail: string
}

interface CommitBase {
  readonly seq: CommitSeq
  readonly phaseId: PhaseId | 'done'
  readonly writerTone: Tone
  readonly taskOnly: boolean
  readonly batch: readonly BatchBase[]
  readonly recoveryTone: 'teal' | 'amber' | 'rose'
}

interface CommitSpec {
  readonly seq: CommitSeq
  readonly phaseId: PhaseId | 'done'
  readonly phaseLabel: string
  readonly writer: string
  readonly writerTone: Tone
  readonly taskOnly: boolean
  readonly title: string
  readonly batch: readonly BatchRow[]
  readonly liveState: string
  readonly observerView: string
  readonly volatileRam: string
  readonly recoverySummary: string
  readonly recoverySteps: readonly string[]
  readonly recoveryTone: 'teal' | 'amber' | 'rose'
  readonly invariant: string
}

const COMMIT_BASES: readonly CommitBase[] = [
  {
    seq: 1,
    phaseId: 'bootstrap',
    writerTone: 'blue',
    taskOnly: false,
    batch: [
      { table: 'conversations', tone: 'blue' },
      { table: 'pi.live', tone: 'teal' },
      { table: 'pi.usage', tone: 'violet' },
    ],
    recoveryTone: 'teal',
  },
  {
    seq: 2,
    phaseId: 'submit',
    writerTone: 'blue',
    taskOnly: false,
    batch: [
      { table: 'entries', tone: 'blue' },
      { table: 'submissions', tone: 'indigo' },
      { table: 'tasks', tone: 'amber' },
      { table: 'pi.live', tone: 'teal' },
    ],
    recoveryTone: 'teal',
  },
  {
    seq: 3,
    phaseId: 'gen1',
    writerTone: 'amber',
    taskOnly: true,
    batch: [{ table: 'tasks', tone: 'amber' }],
    recoveryTone: 'teal',
  },
  {
    seq: 4,
    phaseId: 'gen1',
    writerTone: 'violet',
    taskOnly: false,
    batch: [
      { table: 'entries', tone: 'violet' },
      { table: 'tasks', tone: 'amber' },
    ],
    recoveryTone: 'teal',
  },
  {
    seq: 5,
    phaseId: 'gen1',
    writerTone: 'violet',
    taskOnly: false,
    batch: [{ table: 'pi.live', tone: 'teal' }],
    recoveryTone: 'amber',
  },
  {
    seq: 6,
    phaseId: 'gen1',
    writerTone: 'violet',
    taskOnly: false,
    batch: [
      { table: 'entries', tone: 'violet' },
      { table: 'tasks', tone: 'amber' },
      { table: 'tasks', tone: 'green' },
      { table: 'pi.live', tone: 'teal' },
      { table: 'pi.usage', tone: 'plum' },
    ],
    recoveryTone: 'teal',
  },
  {
    seq: 7,
    phaseId: 'tool',
    writerTone: 'amber',
    taskOnly: true,
    batch: [{ table: 'tasks', tone: 'green' }],
    recoveryTone: 'teal',
  },
  {
    seq: 8,
    phaseId: 'tool',
    writerTone: 'green',
    taskOnly: false,
    batch: [
      { table: 'tasks', tone: 'rose' },
      { table: 'pi.live', tone: 'teal' },
    ],
    recoveryTone: 'rose',
  },
  {
    seq: 9,
    phaseId: 'tool',
    writerTone: 'green',
    taskOnly: false,
    batch: [{ table: 'pi.live', tone: 'teal' }],
    recoveryTone: 'rose',
  },
  {
    seq: 10,
    phaseId: 'tool',
    writerTone: 'green',
    taskOnly: false,
    batch: [{ table: 'pi.live', tone: 'teal' }],
    recoveryTone: 'rose',
  },
  {
    seq: 11,
    phaseId: 'tool',
    writerTone: 'green',
    taskOnly: false,
    batch: [
      { table: 'entries', tone: 'green' },
      { table: 'tasks', tone: 'green' },
      { table: 'pi.live', tone: 'teal' },
    ],
    recoveryTone: 'teal',
  },
  {
    seq: 12,
    phaseId: 'handoff',
    writerTone: 'amber',
    taskOnly: true,
    batch: [{ table: 'tasks', tone: 'amber' }],
    recoveryTone: 'teal',
  },
  {
    seq: 13,
    phaseId: 'handoff',
    writerTone: 'violet',
    taskOnly: false,
    batch: [
      { table: 'tasks', tone: 'violet' },
      { table: 'tasks', tone: 'amber' },
      { table: 'pi.live', tone: 'teal' },
    ],
    recoveryTone: 'teal',
  },
  {
    seq: 14,
    phaseId: 'gen2',
    writerTone: 'amber',
    taskOnly: true,
    batch: [{ table: 'tasks', tone: 'amber' }],
    recoveryTone: 'teal',
  },
  {
    seq: 15,
    phaseId: 'gen2',
    writerTone: 'amber',
    taskOnly: true,
    batch: [{ table: 'tasks', tone: 'amber' }],
    recoveryTone: 'teal',
  },
  {
    seq: 16,
    phaseId: 'gen2',
    writerTone: 'violet',
    taskOnly: false,
    batch: [{ table: 'pi.live', tone: 'teal' }],
    recoveryTone: 'amber',
  },
  {
    seq: 17,
    phaseId: 'done',
    writerTone: 'forest',
    taskOnly: false,
    batch: [
      { table: 'entries', tone: 'forest' },
      { table: 'submissions', tone: 'indigo' },
      { table: 'tasks', tone: 'forest' },
      { table: 'pi.live', tone: 'teal' },
      { table: 'pi.usage', tone: 'plum' },
    ],
    recoveryTone: 'teal',
  },
]

interface PhaseBase {
  readonly id: PhaseId
  readonly seqRange: string
  readonly jumpSeq: CommitSeq
  readonly start: number
  readonly duration: number
  readonly colorVar: string
}

interface PhaseMeta extends PhaseBase {
  readonly label: string
}

const PHASE_BASES: readonly PhaseBase[] = [
  { id: 'bootstrap', seqRange: 'seq 1', jumpSeq: 1, start: 0, duration: 100, colorVar: 'var(--pi-blue-border)' },
  { id: 'submit', seqRange: 'seq 2', jumpSeq: 2, start: 100, duration: 100, colorVar: 'var(--pi-indigo-border)' },
  { id: 'gen1', seqRange: 'seq 3–6', jumpSeq: 6, start: 200, duration: 400, colorVar: 'var(--pi-violet-border)' },
  { id: 'tool', seqRange: 'seq 7–11', jumpSeq: 8, start: 600, duration: 500, colorVar: 'var(--pi-green-border)' },
  { id: 'handoff', seqRange: 'seq 12–13', jumpSeq: 13, start: 1100, duration: 200, colorVar: 'var(--pi-amber-border)' },
  { id: 'gen2', seqRange: 'seq 14–17', jumpSeq: 17, start: 1300, duration: 400, colorVar: 'var(--pi-forest-border)' },
]

const copy = useLocalizedCopy(DURABLE_TURN_SCRUBBER_COPY)

const commits = computed<readonly CommitSpec[]>(() =>
  COMMIT_BASES.map((base) => {
    const text = copy.value.commits[base.seq]
    return {
      seq: base.seq,
      phaseId: base.phaseId,
      phaseLabel: text.phaseLabel,
      writer: text.writer,
      writerTone: base.writerTone,
      taskOnly: base.taskOnly,
      title: text.title,
      batch: base.batch.map((row, idx) => ({
        table: row.table,
        tone: row.tone,
        detail: text.batchDetails[idx] ?? '',
      })),
      liveState: text.liveState,
      observerView: text.observerView,
      volatileRam: text.volatileRam,
      recoverySummary: text.recoverySummary,
      recoverySteps: text.recoverySteps,
      recoveryTone: base.recoveryTone,
      invariant: text.invariant,
    }
  }),
)

const phases = computed<readonly PhaseMeta[]>(() =>
  PHASE_BASES.map((base) => ({
    ...base,
    label: copy.value.phaseLabels[base.id],
  })),
)

const waterfallItems = computed<WaterfallData>(() =>
  phases.value.map((p) => ({
    value: p.id,
    label: p.label,
    start: p.start,
    duration: p.duration,
  })),
)

const phaseColorMap = Object.fromEntries(PHASE_BASES.map((p) => [p.id, p.colorVar]))
const phaseSeqRangeMap = Object.fromEntries(PHASE_BASES.map((p) => [p.id, p.seqRange]))

const seq = ref<number>(8)
const sigkill = ref<boolean>(false)
const rootRef = ref<HTMLElement | null>(null)

const currentCommit = computed(() => commits.value[seq.value - 1] ?? commits.value[0])

const activeWaterfallValue = computed<string | null>({
  get: () => (currentCommit.value.phaseId === 'done' ? 'gen2' : currentCommit.value.phaseId),
  set: (val) => {
    const phase = PHASE_BASES.find((p) => p.id === val)
    if (phase) seq.value = phase.jumpSeq
  },
})

const getBarLabel = (item: WaterfallDataItem, _details: WaterfallBarLabelDetails) =>
  copy.value.formatBarLabel(item.label, phaseSeqRangeMap[item.value] ?? '')

let gsapCtx: gsap.Context | null = null
let mm: gsap.MatchMedia | null = null
let motionEnabled = false

onMounted(() => {
  if (!rootRef.value) return
  gsapCtx = gsap.context(() => {}, rootRef.value)
  mm = gsap.matchMedia()
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    motionEnabled = true
    return () => {
      motionEnabled = false
    }
  })
})

onBeforeUnmount(() => {
  mm?.revert()
  gsapCtx?.revert()
})

watch(
  [seq, sigkill],
  ([, killed]) => {
    if (!motionEnabled || !gsapCtx || !rootRef.value) return
    gsapCtx.add(() => {
      gsap.fromTo(
        '.turn-commit-card',
        { opacity: 0.55, y: 5 },
        { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out', overwrite: 'auto' },
      )
      if (killed) {
        gsap.fromTo(
          '.ram-wiped-box',
          { x: -4, opacity: 0.45 },
          { x: 0, opacity: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' },
        )
        gsap.fromTo(
          '.recovery-panel',
          { opacity: 0.4, y: 6 },
          { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', overwrite: 'auto' },
        )
      }
    })
  },
  { flush: 'post' },
)
</script>

<template>
  <div ref="rootRef" class="pi-lab durable-turn-lab">
    <div class="pi-lab-controls turn-top-controls">
      <div class="turn-slider-wrap">
        <div class="turn-slider-head">
          <span class="pi-lab-label">{{ copy.timelineLabel }}</span>
          <span class="pi-chip" :class="currentCommit.taskOnly ? 'amber' : currentCommit.writerTone">
            seq {{ seq }} · {{ currentCommit.writer }}
          </span>
        </div>
        <Slider
          v-model:value="seq"
          :min="1"
          :max="17"
          :step="1"
          :format="(v: number) => `seq ${v} / 17`"
          :aria-label="copy.sliderAria"
        >
          <div class="turn-slider-row">
            <SliderControl class="turn-slider-control">
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb :aria-label="copy.sliderThumbAria" />
              </SliderTrack>
            </SliderControl>
            <SliderValue />
          </div>
        </Slider>
      </div>

      <label class="pi-field-inline turn-sigkill-toggle">
        <Switch v-model:checked="sigkill">
          <SwitchThumb />
        </Switch>
        <span>{{ copy.sigkillToggleLabel }}</span>
      </label>
    </div>

    <Toolbar :aria-label="copy.toolbarAria" class="pi-lab-presets">
      <ToolbarButton :disabled="seq <= 1" @click="seq = Math.max(1, seq - 1)">
        {{ copy.prevCommit }}
      </ToolbarButton>
      <ToolbarButton :disabled="seq >= 17" @click="seq = Math.min(17, seq + 1)">
        {{ copy.nextCommit }}
      </ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton :data-variant="seq === 5 ? 'solid' : undefined" @click="seq = 5">
        {{ copy.presetSeq5 }}
      </ToolbarButton>
      <ToolbarButton :data-variant="seq === 8 ? 'solid' : undefined" @click="seq = 8">
        {{ copy.presetSeq8 }}
      </ToolbarButton>
      <ToolbarButton :data-variant="seq === 10 ? 'solid' : undefined" @click="seq = 10">
        {{ copy.presetSeq10 }}
      </ToolbarButton>
      <ToolbarButton :data-variant="seq === 17 ? 'solid' : undefined" @click="seq = 17">
        {{ copy.presetSeq17 }}
      </ToolbarButton>
    </Toolbar>

    <div class="pi-lab-card">
      <div class="turn-card-head">
        <h4>{{ copy.waterfallHeading }}</h4>
        <div class="turn-seq-dots" aria-hidden="true">
          <span
            v-for="c in commits"
            :key="c.seq"
            class="seq-pip"
            :class="{
              'is-past': c.seq < seq,
              'is-current': c.seq === seq,
              'is-task-only': c.taskOnly,
            }"
          >{{ c.seq }}</span>
        </div>
      </div>
      <Waterfall
        v-model:value="activeWaterfallValue"
        :aria-label="copy.waterfallAria"
        :items="waterfallItems"
        :range="[0, 1700]"
        :get-bar-label="getBarLabel"
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>{{ copy.colPhase }}</WaterfallColumnHeader>
          <WaterfallColumnHeader>{{ copy.colSeqRange }}</WaterfallColumnHeader>
          <WaterfallColumnHeader :aria-label="copy.colTimelineAria">
            <WaterfallAxis :max-ticks="4" />
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        <WaterfallRow
          v-for="phase in phases"
          :key="phase.id"
          :value="phase.id"
        >
          <WaterfallRowHeader>{{ phase.label }}</WaterfallRowHeader>
          <WaterfallCell>{{ phase.seqRange }}</WaterfallCell>
          <WaterfallBar :style="{ '--wf-color': phaseColorMap[phase.id] }" />
        </WaterfallRow>
      </Waterfall>
    </div>

    <div v-if="sigkill" class="pi-lab-card ram-wiped-box">
      <div class="turn-card-head">
        <h4>{{ copy.ramWipedHeading }}</h4>
        <span class="pi-chip rose">{{ copy.ramLostChip }}</span>
      </div>
      <p class="ram-lost-text">{{ currentCommit.volatileRam }}</p>
    </div>

    <div v-if="sigkill" class="pi-crash-line" role="status">
      {{ copy.crashLine(seq) }}
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card turn-commit-card" aria-live="polite">
        <div class="turn-card-head">
          <h4>{{ copy.batchHeading(seq) }}</h4>
          <span class="pi-chip" :class="currentCommit.taskOnly ? 'amber' : 'forest'">
            {{ currentCommit.taskOnly ? copy.chipTaskOnly : copy.chipMultiTable }}
          </span>
        </div>
        <p class="turn-commit-title">{{ currentCommit.title }}</p>
        <ul class="turn-batch-list">
          <li v-for="row in currentCommit.batch" :key="`${seq}-${row.table}-${row.detail}`" class="turn-batch-item">
            <span class="pi-chip" :class="row.tone">{{ row.table }}</span>
            <span class="turn-batch-detail">{{ row.detail }}</span>
          </li>
        </ul>
      </section>

      <section v-if="!sigkill" class="pi-lab-card turn-commit-card" aria-live="polite">
        <div class="turn-card-head">
          <h4>{{ copy.observerHeading }}</h4>
          <span class="pi-chip teal">{{ copy.liveVisibleChip }}</span>
        </div>
        <div class="turn-kv">
          <span class="pi-lab-label">{{ copy.liveSnapshotLabel }}</span>
          <pre class="pi-code-mini">{{ currentCommit.liveState }}</pre>
        </div>
        <div class="turn-kv">
          <span class="pi-lab-label">{{ copy.observerViewLabel }}</span>
          <p class="turn-observer-text">{{ currentCommit.observerView }}</p>
        </div>
        <div class="turn-kv">
          <span class="pi-lab-label">{{ copy.volatileRamLabel }}</span>
          <p class="turn-ram-note">{{ currentCommit.volatileRam }}</p>
        </div>
      </section>

      <section v-else class="pi-lab-card recovery-panel" aria-live="polite">
        <div class="turn-card-head">
          <h4>{{ copy.recoveryHeading }}</h4>
          <span class="pi-chip" :class="currentCommit.recoveryTone">{{ copy.newProcessChip }}</span>
        </div>
        <p class="turn-recovery-summary">{{ currentCommit.recoverySummary }}</p>
        <ol class="turn-recovery-steps">
          <li v-for="step in currentCommit.recoverySteps" :key="step">{{ step }}</li>
        </ol>
      </section>
    </div>

    <div
      class="pi-lab-invariant"
      :class="sigkill ? `tone-${currentCommit.recoveryTone}` : 'tone-teal'"
    >
      <strong>{{ copy.invariantPrefix(seq) }}</strong>{{ currentCommit.invariant }}
    </div>
  </div>
</template>

<style scoped>
.turn-top-controls {
  justify-content: space-between;
  align-items: flex-end;
}

.turn-slider-wrap {
  flex: 1 1 320px;
  min-width: 220px;
}

.turn-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.turn-slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.turn-slider-control {
  flex: 1 1 auto;
}

.turn-sigkill-toggle {
  padding: 5px 10px;
  border: 1px solid var(--pi-rose-border);
  border-radius: var(--ui-radius);
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
  font-weight: 600;
}

.turn-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.turn-card-head h4 {
  margin: 0;
}

.turn-seq-dots {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
}

.seq-pip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 18px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  font: 500 10.5px/1 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
  background: var(--ui-surface);
}

.seq-pip.is-past {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
}

.seq-pip.is-task-only.is-past {
  background: var(--pi-amber-bg);
  border-color: var(--pi-amber-border);
  color: var(--pi-amber-ink);
}

.seq-pip.is-current {
  background: var(--ui-primary);
  border-color: var(--ui-primary);
  color: var(--ui-primary-foreground);
  font-weight: 700;
}

.turn-commit-title {
  margin: 0 0 8px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ui-foreground);
}

.turn-batch-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.turn-batch-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12.5px;
  line-height: 1.5;
}

.turn-batch-detail {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}

.turn-kv {
  margin-bottom: 8px;
}

.turn-kv:last-child {
  margin-bottom: 0;
}

.turn-observer-text,
.turn-ram-note,
.ram-lost-text,
.turn-recovery-summary {
  margin: 4px 0 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ui-foreground);
}

.turn-ram-note {
  color: var(--ui-muted-foreground);
}

.ram-wiped-box {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.ram-lost-text {
  color: var(--pi-rose-ink);
  text-decoration: line-through;
}

.recovery-panel {
  border-color: var(--pi-teal-border);
}

.turn-recovery-summary {
  font-weight: 600;
  margin-bottom: 6px;
}

.turn-recovery-steps {
  margin: 0;
  padding-left: 18px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--ui-foreground);
}
</style>
