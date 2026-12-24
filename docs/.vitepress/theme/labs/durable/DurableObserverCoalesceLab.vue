<script setup lang="ts">
import { computed, ref } from 'vue'
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@ui-sdk/vue/meter'
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@ui-sdk/vue/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  type ListData,
} from '@ui-sdk/vue/select'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  ARCHETYPE_ORDER,
  DURABLE_OBSERVER_COALESCE_COPY,
  type ArchetypeKey,
  type DeliveryStatus,
} from './DurableObserverCoalesceLab.i18n'

interface EmittedFrame {
  seq: number
  archetype: ArchetypeKey
  coalescedDiscarded?: number
  delivery: DeliveryStatus
}

interface QueuedWatchFrame {
  seq: number
  replaced: boolean
  label: string
}

const copy = useLocalizedCopy(DURABLE_OBSERVER_COALESCE_COPY)

const selectItems = computed<ListData>(() =>
  ARCHETYPE_ORDER.map((key) => ({ value: key, label: copy.value.archetypes[key].label })),
)

const BUFFER_LIMIT = 100
const slowConsumer = ref(true)
const committedSeq = ref(1)
const inFlightSeq = ref<number | null>(1)
const waitingQueue = ref<QueuedWatchFrame[]>([])
const deliveredCount = ref(0)
const droppedCount = ref(0)
const coalesceCount = ref(0)
const selectedArchetype = ref<ArchetypeKey>('answer-handoff')

function setSelectedArchetype(next: string | null) {
  if (next && (ARCHETYPE_ORDER as readonly string[]).includes(next)) {
    selectedArchetype.value = next as ArchetypeKey
  }
}

const logEntries = ref<EmittedFrame[]>([
  {
    seq: 1,
    archetype: 'submit',
    delivery: 'in-flight',
  },
])

function resetLab() {
  committedSeq.value = 1
  inFlightSeq.value = slowConsumer.value ? 1 : null
  waitingQueue.value = []
  deliveredCount.value = slowConsumer.value ? 0 : 1
  droppedCount.value = 0
  coalesceCount.value = 0
  selectedArchetype.value = 'answer-handoff'
  logEntries.value = [
    {
      seq: 1,
      archetype: 'submit',
      delivery: slowConsumer.value ? 'in-flight' : 'delivered',
    },
  ]
}

function emitCommits(count: number) {
  let latestArchetype = selectedArchetype.value
  for (let i = 0; i < count; i += 1) {
    committedSeq.value += 1
    const seq = committedSeq.value
    const archKey = ARCHETYPE_ORDER[(seq - 1) % ARCHETYPE_ORDER.length]
    latestArchetype = archKey

    if (!slowConsumer.value) {
      deliveredCount.value += 1
      logEntries.value.push({
        seq,
        archetype: archKey,
        delivery: 'delivered',
      })
      continue
    }

    if (inFlightSeq.value === null) {
      inFlightSeq.value = seq
      logEntries.value.push({
        seq,
        archetype: archKey,
        delivery: 'in-flight',
      })
      continue
    }

    if (waitingQueue.value.length >= BUFFER_LIMIT) {
      const discarded = waitingQueue.value.length
      droppedCount.value += discarded
      coalesceCount.value += 1
      for (const entry of logEntries.value) {
        if (entry.delivery === 'buffered') entry.delivery = 'coalesced'
      }
      waitingQueue.value = [
        {
          seq,
          replaced: true,
          label: `seq ${seq}: [["r", V${seq}]]`,
        },
      ]
      logEntries.value.push({
        seq,
        archetype: archKey,
        coalescedDiscarded: discarded,
        delivery: 'buffered',
      })
    } else {
      waitingQueue.value.push({
        seq,
        replaced: false,
        label: `seq ${seq}`,
      })
      logEntries.value.push({
        seq,
        archetype: archKey,
        delivery: 'buffered',
      })
    }
  }

  if (logEntries.value.length > 60) {
    logEntries.value = logEntries.value.slice(-60)
  }
  selectedArchetype.value = latestArchetype
}

function consumeOneFrame() {
  if (inFlightSeq.value !== null) {
    const fin = logEntries.value.find((e) => e.seq === inFlightSeq.value)
    if (fin) fin.delivery = 'delivered'
    deliveredCount.value += 1
    inFlightSeq.value = null
  }
  const next = waitingQueue.value.shift()
  if (next) {
    inFlightSeq.value = next.seq
    const found = logEntries.value.find((e) => e.seq === next.seq)
    if (found) found.delivery = 'in-flight'
  }
}

function handleSlowToggle(next: boolean) {
  slowConsumer.value = next
  if (!next) {
    if (inFlightSeq.value !== null) {
      const fin = logEntries.value.find((e) => e.seq === inFlightSeq.value)
      if (fin) fin.delivery = 'delivered'
      deliveredCount.value += 1
      inFlightSeq.value = null
    }
    while (waitingQueue.value.length > 0) {
      const item = waitingQueue.value.shift()!
      const found = logEntries.value.find((e) => e.seq === item.seq)
      if (found) found.delivery = 'delivered'
      deliveredCount.value += 1
    }
  }
}

const currentArchetype = computed(() => copy.value.archetypes[selectedArchetype.value])

const hasReplacementFrame = computed(() => waitingQueue.value.some((f) => f.replaced))

const bufferMeterState = computed(() => {
  if (hasReplacementFrame.value || waitingQueue.value.length >= 90) return 'critical'
  if (waitingQueue.value.length >= 50) return 'suboptimal'
  return undefined
})

const formatBufferMeter = computed(
  () => (value: number) => copy.value.formatBufferUsage(value, BUFFER_LIMIT),
)

const previewBufferItems = computed(() => {
  const q = waitingQueue.value
  if (q.length <= 8) return q
  return [
    ...q.slice(0, 3),
    { seq: -1, replaced: false, label: copy.value.formatOmittedFrames(q.length - 6) },
    ...q.slice(-3),
  ]
})

function getLogRowTitle(row: EmittedFrame): string {
  if (row.coalescedDiscarded !== undefined) {
    return copy.value.formatCoalescedTitle(row.seq, row.coalescedDiscarded)
  }
  return copy.value.archetypes[row.archetype].label
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <div class="control-row">
        <span class="pi-lab-label">{{ copy.emitSectionLabel }}</span>
        <Toolbar :aria-label="copy.emitToolbarAria">
          <ToolbarButton data-variant="solid" @click="emitCommits(1)">{{ copy.emitOne }}</ToolbarButton>
          <ToolbarButton @click="emitCommits(50)">{{ copy.emitFifty }}</ToolbarButton>
          <ToolbarButton data-variant="danger" @click="emitCommits(101)">{{ copy.emitHundredOne }}</ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton :disabled="inFlightSeq === null && waitingQueue.length === 0" @click="consumeOneFrame">
            {{ copy.consumeOne }}
          </ToolbarButton>
          <ToolbarButton @click="resetLab">{{ copy.resetLab }}</ToolbarButton>
        </Toolbar>
      </div>

      <div class="control-row split-row">
        <label class="pi-field-inline">
          <Switch :checked="slowConsumer" @checked-change="handleSlowToggle">
            <SwitchThumb />
          </Switch>
          <span>{{ copy.slowConsumerLabel }}</span>
        </label>

        <Select
          :items="selectItems"
          :value="selectedArchetype"
          @value-change="setSelectedArchetype"
        >
          <SelectLabel>{{ copy.inspectSelectLabel }}</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="key in ARCHETYPE_ORDER" :key="key" :value="key">
              {{ copy.archetypes[key].label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>{{ copy.commitLaneHeading }}</h4>
          <span class="pi-chip forest">{{ copy.commitLaneChip }}</span>
        </div>
        <div class="lane-metrics">
          <span class="pi-chip teal">{{ copy.formatCommittedSeq(committedSeq) }}</span>
          <span class="pi-chip blue">{{ copy.formatDeliveredCount(deliveredCount) }}</span>
          <span class="pi-chip" :class="droppedCount > 0 ? 'rose' : 'gray'">
            {{ copy.formatCoalescedStats(droppedCount, coalesceCount) }}
          </span>
        </div>
      </section>

      <section class="pi-lab-card">
        <Meter
          :value="waitingQueue.length"
          :min="0"
          :max="BUFFER_LIMIT"
          :data-state="bufferMeterState"
          :format="formatBufferMeter"
        >
          <div class="meter-head">
            <MeterLabel>{{ copy.bufferMeterLabel }}</MeterLabel>
            <MeterValue />
          </div>
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>

        <div class="buffer-strip">
          <span v-if="inFlightSeq !== null" class="pi-chip indigo">
            {{ copy.formatInFlightChip(inFlightSeq) }}
          </span>
          <span v-else class="pi-chip gray">{{ copy.noInFlightChip }}</span>

          <span
            v-for="(item, idx) in previewBufferItems"
            :key="`${item.seq}-${idx}`"
            class="pi-chip"
            :class="item.replaced ? 'rose' : item.seq === -1 ? 'gray' : 'violet'"
          >
            {{ item.label }}
          </span>
        </div>
      </section>
    </div>

    <section class="pi-lab-card">
      <div class="card-head">
        <h4>{{ copy.formatThreeViewsHeading(currentArchetype.label) }}</h4>
        <span class="pi-chip indigo">{{ copy.fixedBatchOrderChip }}</span>
      </div>

      <div class="pi-lab-grid-3">
        <div class="col-pane">
          <span class="pi-lab-label">{{ copy.colStorageWrites }}</span>
          <ul class="mini-list">
            <li v-for="w in currentArchetype.storageWrites" :key="w" class="mono-item">{{ w }}</li>
          </ul>
        </div>

        <div class="col-pane">
          <span class="pi-lab-label">{{ copy.colChordOps }}</span>
          <ul class="mini-list">
            <li v-for="op in currentArchetype.chordOps" :key="op" class="mono-item">{{ op }}</li>
          </ul>
        </div>

        <div class="col-pane">
          <span class="pi-lab-label">{{ copy.colWatchEvents }}</span>
          <div class="event-stack">
            <div v-for="ev in currentArchetype.agentEvents" :key="`${ev.stage}-${ev.text}`" class="ev-row">
              <span class="pi-chip" :class="ev.tone">{{ ev.stage }}</span>
              <span class="ev-text">{{ ev.text }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="pi-lab-card">
      <div class="card-head">
        <h4>{{ copy.formatLogHeading(logEntries.length) }}</h4>
        <span class="pi-chip gray">{{ copy.logCollapseChip }}</span>
      </div>

      <ScrollArea class="log-scroll" stick-to-end type="auto">
        <ScrollAreaViewport role="region" :aria-label="copy.logRegionAria">
          <ScrollAreaContent>
            <div class="log-list">
              <div
                v-for="row in logEntries"
                :key="row.seq"
                class="log-row"
                :class="`delivery-${row.delivery}`"
              >
                <span class="mono-seq">seq {{ row.seq }}</span>
                <span class="log-title">{{ getLogRowTitle(row) }}</span>
                <span
                  class="pi-chip"
                  :class="
                    row.delivery === 'delivered'
                      ? 'forest'
                      : row.delivery === 'in-flight'
                        ? 'indigo'
                        : row.delivery === 'buffered'
                          ? 'violet'
                          : 'rose'
                  "
                >
                  {{ copy.deliveryStatus[row.delivery] }}
                </span>
              </div>
            </div>
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar orientation="vertical">
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
      </ScrollArea>
    </section>

    <div
      class="pi-lab-invariant"
      :class="coalesceCount > 0 ? 'tone-rose' : 'tone-teal'"
    >
      <template v-if="coalesceCount > 0">
        {{ copy.formatInvariantCoalesced(droppedCount, committedSeq) }}
      </template>
      <template v-else>
        {{ copy.invariantIdle }}
      </template>
    </div>
  </div>
</template>

<style scoped>
.control-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  width: 100%;
}
.split-row {
  justify-content: space-between;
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
.lane-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.meter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  margin-bottom: 4px;
}
.buffer-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 8px;
}
.col-pane {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  min-width: 0;
}
.mini-list {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mono-item {
  font: 400 11.5px/1.45 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}
.event-stack {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ev-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}
.ev-text {
  font: 400 11.5px/1.4 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}
.log-scroll {
  height: 170px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}
.log-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 6px;
}
.log-row {
  display: grid;
  grid-template-columns: 64px 1fr auto;
  align-items: center;
  gap: 8px;
  padding: 4px 7px;
  border-radius: 2px;
  background: var(--ui-background);
  font-size: 12px;
}
.log-row.delivery-coalesced {
  opacity: 0.72;
  background: var(--pi-rose-bg);
}
.mono-seq {
  font: 600 11.5px/1.3 var(--vp-font-family-mono);
  color: var(--ui-primary);
}
.log-title {
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}
@media (max-width: 600px) {
  .log-row {
    grid-template-columns: 56px 1fr;
  }
}
</style>
