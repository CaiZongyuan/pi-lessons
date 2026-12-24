<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/vue/select'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/vue/tabs'
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTitle,
} from '@ui-sdk/vue/timeline'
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
  type WaterfallDataItem,
} from '@ui-sdk/vue/waterfall'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  PI_AGENT_SETTLED_COPY,
  SCENARIO_ORDER,
  type ScenarioId,
  type SessionEventSpec,
} from './PiAgentSettledLab.i18n'

const copy = useLocalizedCopy(PI_AGENT_SETTLED_COPY)

const scenarioId = ref<ScenarioId>('retry-529')
const selectedSpan = ref<string>('recovery')
const storageTab = ref<'disk' | 'projection'>('disk')

const scenarioItems = computed<Array<{ value: ScenarioId; label: string }>>(() =>
  SCENARIO_ORDER.map((id) => ({ value: id, label: copy.value.scenarios[id].label })),
)

const scenario = computed(() => copy.value.scenarios[scenarioId.value])

const waterfallItems = computed<WaterfallDataItem[]>(() =>
  scenario.value.spans.map((s) => ({
    value: s.value,
    label: s.label,
    start: s.start,
    duration: s.duration,
  })),
)

const activeSpanIndex = computed(() => {
  const idx = scenario.value.spans.findIndex((s) => s.value === selectedSpan.value)
  return idx >= 0 ? idx : 0
})

const activeSpan = computed(() => scenario.value.spans[activeSpanIndex.value] ?? scenario.value.spans[0])

function isScenarioId(v: string | null): v is ScenarioId {
  return v !== null && Object.prototype.hasOwnProperty.call(copy.value.scenarios, v)
}

function selectScenario(id: ScenarioId) {
  scenarioId.value = id
  selectedSpan.value = copy.value.scenarios[id].spans[0].value
}

function onScenarioChange(v: string | null) {
  if (isScenarioId(v)) selectScenario(v)
}

function onSpanChange(v: string | null) {
  if (v) selectedSpan.value = v
}

function onTabChange(v: string | null) {
  if (v === 'disk' || v === 'projection') storageTab.value = v
}

function prevSpan() {
  if (activeSpanIndex.value > 0) {
    selectedSpan.value = scenario.value.spans[activeSpanIndex.value - 1].value
  }
}

function nextSpan() {
  if (activeSpanIndex.value < scenario.value.spans.length - 1) {
    selectedSpan.value = scenario.value.spans[activeSpanIndex.value + 1].value
  }
}

function resetLab() {
  scenarioId.value = 'retry-529'
  selectedSpan.value = 'recovery'
  storageTab.value = 'disk'
}

function getBarLabel(item: WaterfallDataItem, { start, duration }: WaterfallBarLabelDetails) {
  return copy.value.formatBarLabel(item.label, start, duration)
}

function eventStatus(ev: SessionEventSpec): 'complete' | 'current' | 'upcoming' {
  const evSpanIdx = scenario.value.spans.findIndex((s) => s.value === ev.spanId)
  if (evSpanIdx < activeSpanIndex.value) return 'complete'
  if (evSpanIdx === activeSpanIndex.value) return 'current'
  return 'upcoming'
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-presets" role="group" :aria-label="copy.presetsAria">
      <span class="pi-lab-label">{{ copy.whatIfLabel }}</span>
      <Button @click="selectScenario('retry-529')">{{ copy.presetRetry529 }}</Button>
      <Button @click="selectScenario('overflow-compact')">{{ copy.presetOverflowCompact }}</Button>
      <Button @click="selectScenario('retry-abort')">{{ copy.presetRetryAbort }}</Button>
      <Button @click="resetLab">{{ copy.presetReset }}</Button>
    </div>

    <div class="pi-lab-controls settled-controls">
      <Select :value="scenarioId" :items="scenarioItems" @value-change="onScenarioChange">
        <SelectLabel>{{ copy.selectScenarioLabel }}</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in scenarioItems" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Toolbar :aria-label="copy.stageControlsAria">
        <ToolbarButton :disabled="activeSpanIndex === 0" @click="prevSpan">{{ copy.prevStage }}</ToolbarButton>
        <ToolbarButton
          data-variant="solid"
          :disabled="activeSpanIndex >= scenario.spans.length - 1"
          @click="nextSpan"
        >
          {{ copy.nextStage }}
        </ToolbarButton>
        <ToolbarSeparator />
        <span class="pi-chip indigo">agent_end ×{{ scenario.agentEndCount }}</span>
        <span class="pi-chip teal">agent_settled ×1</span>
      </Toolbar>
    </div>

    <div class="pi-lab-invariant" :class="`tone-${scenario.tone}`" aria-live="polite">
      {{ scenario.invariant }}
    </div>

    <section class="pi-lab-card" :aria-label="copy.waterfallCardAria">
      <h4>{{ copy.waterfallHeading }}</h4>
      <Waterfall
        :aria-label="copy.waterfallAria"
        :items="waterfallItems"
        :range="[0, scenario.totalMs]"
        :value="selectedSpan"
        :format="{ style: 'unit', unit: 'millisecond', unitDisplay: 'narrow' }"
        :get-bar-label="getBarLabel"
        @value-change="onSpanChange"
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>{{ copy.colStage }}</WaterfallColumnHeader>
          <WaterfallColumnHeader>{{ copy.colStatus }}</WaterfallColumnHeader>
          <WaterfallColumnHeader :aria-label="copy.colTimelineAria">
            <WaterfallAxis :max-ticks="5" />
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        <WaterfallRow v-for="span in scenario.spans" :key="span.value" :value="span.value">
          <WaterfallRowHeader>{{ span.label }}</WaterfallRowHeader>
          <WaterfallCell>{{ span.statusText }}</WaterfallCell>
          <WaterfallBar :style="{ '--wf-color': span.color }" />
        </WaterfallRow>
      </Waterfall>
      <p class="span-note" aria-live="polite">
        <strong>{{ copy.currentStagePrefix }}{{ activeSpan.label }}</strong> — {{ activeSpan.summary }}
      </p>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" :aria-label="copy.timelineCardAria">
        <h4>{{ copy.timelineHeading }}</h4>
        <Timeline :aria-label="copy.timelineAria">
          <TimelineItem
            v-for="ev in scenario.events"
            :key="ev.id"
            :value="ev.id"
            :status="eventStatus(ev)"
            @click="selectedSpan = ev.spanId"
          >
            <TimelineMarker />
            <TimelineConnector />
            <TimelineTitle>
              <span class="ev-title-row">
                <code>{{ ev.name }}</code>
                <span v-if="ev.badge" class="pi-chip" :class="ev.badge.tone">{{ ev.badge.text }}</span>
              </span>
            </TimelineTitle>
            <TimelineDescription>
              <div class="ev-payload">{{ ev.payload }}</div>
              <div>{{ ev.detail }}</div>
            </TimelineDescription>
          </TimelineItem>
        </Timeline>
      </section>

      <section class="pi-lab-card" :aria-label="copy.storageCardAria">
        <h4>{{ copy.storageHeading }}</h4>
        <Tabs :value="storageTab" @value-change="onTabChange">
          <TabsList :aria-label="copy.storageTabsAria">
            <TabsTab value="disk">{{ copy.tabDisk }}</TabsTab>
            <TabsTab value="projection">{{ copy.tabProjection }}</TabsTab>
          </TabsList>

          <TabsPanel value="disk">
            <ul class="entry-list">
              <li v-for="row in scenario.diskEntries" :key="row.id" class="entry-item">
                <span class="pi-chip" :class="row.tone">{{ row.kind }}</span>
                <span class="entry-text">{{ row.text }}</span>
                <small v-if="row.note" class="entry-note">{{ row.note }}</small>
              </li>
            </ul>
          </TabsPanel>

          <TabsPanel value="projection">
            <ul class="entry-list">
              <li v-for="row in scenario.modelProjection" :key="row.id" class="entry-item">
                <span class="pi-chip" :class="row.tone">{{ row.kind }}</span>
                <span class="entry-text">{{ row.text }}</span>
                <small v-if="row.note" class="entry-note">{{ row.note }}</small>
              </li>
            </ul>
          </TabsPanel>
        </Tabs>
      </section>
    </div>
  </div>
</template>

<style scoped>
.settled-controls {
  justify-content: space-between;
}
.span-note {
  margin: 10px 0 0;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ui-muted-foreground);
}
.span-note strong {
  color: var(--ui-foreground);
}
.ev-title-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ev-payload {
  font: 500 11.5px/1.4 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  margin-bottom: 2px;
}
:deep([data-slot="timeline-item"][data-current]) {
  background: var(--pi-blue-bg);
}
:deep([data-slot="timeline-item"][data-complete] [data-slot="timeline-marker"]) {
  background: var(--pi-teal-border);
  border-color: var(--pi-teal-ink);
}
:deep([data-slot="timeline-item"][data-current] [data-slot="timeline-marker"]) {
  background: var(--ui-primary);
}
.entry-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.entry-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}
.entry-text {
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--ui-foreground);
}
.entry-note {
  font-size: 11.5px;
  color: var(--pi-rose-ink);
}
</style>
