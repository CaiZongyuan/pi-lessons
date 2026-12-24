<script setup lang="ts">
import { computed, ref } from 'vue'
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@ui-sdk/vue/meter'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from '@ui-sdk/vue/slider'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/vue/tabs'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  DURABLE_COMPACTION_RACE_LAB_COPY,
  type CompactionZone,
} from './DurableCompactionRaceLab.i18n'

type TabKey = 'thresholds' | 'race'
type FinishOrder = 'a-first' | 'b-first'
type CutRelation = 'a-gt-b' | 'a-le-b'

interface StripMsg {
  id: number
  kind: 'user' | 'assistant' | 'toolResult'
  tag: string
  tokens: number
}

const copy = useLocalizedCopy(DURABLE_COMPACTION_RACE_LAB_COPY)
const activeTab = ref<TabKey>('thresholds')

const contextWindow = ref(3000)
const reserveTokens = ref(1000)
const backgroundTokens = ref(800)
const keepRecentTokens = ref(400)
const estimatedTokens = ref(1600)

const MESSAGES: readonly StripMsg[] = [
  { id: 1, kind: 'user', tag: 'u', tokens: 350 },
  { id: 2, kind: 'assistant', tag: 'a+toolUse', tokens: 350 },
  { id: 3, kind: 'toolResult', tag: 't', tokens: 300 },
  { id: 4, kind: 'user', tag: 'u', tokens: 300 },
  { id: 5, kind: 'assistant', tag: 'a+toolUse', tokens: 250 },
  { id: 6, kind: 'toolResult', tag: 't', tokens: 260 },
  { id: 7, kind: 'user', tag: 'u', tokens: 190 },
]
const totalStripTokens = MESSAGES.reduce((acc, m) => acc + m.tokens, 0)

function applyExample25() {
  contextWindow.value = 3000
  reserveTokens.value = 1000
  backgroundTokens.value = 800
  keepRecentTokens.value = 400
  estimatedTokens.value = 1600
}

function applySmallWindowTrap() {
  contextWindow.value = 2400
  reserveTokens.value = 1000
  backgroundTokens.value = 600
  keepRecentTokens.value = 1600
  estimatedTokens.value = 2200
}

const blockingThreshold = computed(() => Math.max(0, contextWindow.value - reserveTokens.value))
const backgroundThreshold = computed(() =>
  backgroundTokens.value > 0 ? Math.max(0, blockingThreshold.value - backgroundTokens.value) : null,
)

const zone = computed<CompactionZone>(() => {
  if (estimatedTokens.value > contextWindow.value) return 'overflow'
  if (estimatedTokens.value > blockingThreshold.value) return 'blocking'
  if (backgroundThreshold.value !== null && estimatedTokens.value > backgroundThreshold.value) {
    return 'background'
  }
  return 'normal'
})

const meterDataState = computed(() => {
  if (zone.value === 'blocking' || zone.value === 'overflow') return 'critical'
  if (zone.value === 'background') return 'suboptimal'
  return undefined
})

const smallWindowOverflowRisk = computed(
  () => keepRecentTokens.value >= blockingThreshold.value || blockingThreshold.value <= 200,
)

const cutAnalysis = computed(() => {
  if (totalStripTokens <= keepRecentTokens.value) {
    return {
      compacts: false,
      rawIndex: 0,
      snappedIndex: 0,
      snappedOffTool: false,
      keptTokens: totalStripTokens,
    }
  }
  let acc = 0
  let rawIndex = MESSAGES.length - 1
  for (let i = MESSAGES.length - 1; i >= 0; i -= 1) {
    acc += MESSAGES[i].tokens
    rawIndex = i
    if (acc >= keepRecentTokens.value) break
  }
  let snappedIndex = rawIndex
  let snappedOffTool = false
  while (snappedIndex < MESSAGES.length && MESSAGES[snappedIndex].kind === 'toolResult') {
    snappedIndex += 1
    snappedOffTool = true
  }
  const keptTokens = MESSAGES.slice(snappedIndex).reduce((sum, m) => sum + m.tokens, 0)
  return {
    compacts: snappedIndex > 0 && snappedIndex < MESSAGES.length,
    rawIndex,
    snappedIndex,
    snappedOffTool,
    keptTokens,
  }
})

const finishOrder = ref<FinishOrder>('a-first')
const cutRelation = ref<CutRelation>('a-gt-b')

function setActiveTab(next: string | null) {
  if (next === 'thresholds' || next === 'race') activeTab.value = next
}
function setFinishOrder(next: string | null) {
  if (next === 'a-first' || next === 'b-first') finishOrder.value = next
}
function setCutRelation(next: string | null) {
  if (next === 'a-gt-b' || next === 'a-le-b') cutRelation.value = next
}
function setNumeric(target: { value: number }, next: number | number[]) {
  if (typeof next === 'number') target.value = next
}

const headA = computed(() => (cutRelation.value === 'a-gt-b' ? 150 : 60))
const headB = 70

const raceResult = computed(() => {
  const first =
    finishOrder.value === 'a-first'
      ? { name: 'A (blocking)', head: headA.value, cost: 1420 }
      : { name: 'B (background)', head: headB, cost: 1180 }
  const second =
    finishOrder.value === 'a-first'
      ? { name: 'B (background)', head: headB, cost: 1180 }
      : { name: 'A (blocking)', head: headA.value, cost: 1420 }

  const secondWins = second.head >= first.head
  return {
    first,
    second,
    firstStatus: 'done' as const,
    secondStatus: secondWins ? ('done' as const) : ('unanswered: stale' as const),
    finalHead: secondWins ? second.head : first.head,
    secondWins,
    totalBilled: first.cost + second.cost,
  }
})
</script>

<template>
  <div class="pi-lab">
    <Tabs
      :value="activeTab"
      @value-change="setActiveTab"
    >
      <TabsList :aria-label="copy.tabsAria">
        <TabsTab value="thresholds">{{ copy.tabThresholds }}</TabsTab>
        <TabsTab value="race">{{ copy.tabRace }}</TabsTab>
      </TabsList>

      <TabsPanel value="thresholds">
        <div class="pi-lab">
          <div class="pi-lab-controls">
            <span class="pi-lab-label">{{ copy.presetsLabel }}</span>
            <Toolbar :aria-label="copy.presetsToolbarAria">
              <ToolbarButton @click="applyExample25">{{ copy.presetExample25 }}</ToolbarButton>
              <ToolbarButton data-variant="danger" @click="applySmallWindowTrap">
                {{ copy.presetSmallWindowTrap }}
              </ToolbarButton>
            </Toolbar>
          </div>

          <div class="pi-lab-card">
            <div class="meter-head">
              <Meter
                :value="Math.min(estimatedTokens, contextWindow)"
                :min="0"
                :max="contextWindow"
                :data-state="meterDataState"
                :format="() => `${estimatedTokens} / ${contextWindow} tokens`"
              >
                <div class="meter-label-row">
                  <MeterLabel>{{ copy.meterLabel }}</MeterLabel>
                  <div class="meter-right">
                    <span
                      class="pi-chip"
                      :class="
                        zone === 'normal'
                          ? 'teal'
                          : zone === 'background'
                            ? 'amber'
                            : 'rose'
                      "
                    >
                      {{ copy.zones[zone] }}
                    </span>
                    <MeterValue />
                  </div>
                </div>
                <MeterTrack>
                  <MeterIndicator />
                </MeterTrack>
              </Meter>
            </div>

            <div class="threshold-legend">
              <span class="pi-chip amber">
                {{ copy.backgroundThresholdChip(backgroundThreshold) }}
              </span>
              <span class="pi-chip rose">
                {{ copy.blockingThresholdChip(blockingThreshold) }}
              </span>
              <span class="pi-chip blue">
                {{ copy.keepRecentChip(keepRecentTokens) }}
              </span>
            </div>
          </div>

          <div class="pi-lab-grid-2">
            <div class="pi-lab-card sliders-box">
              <h4>{{ copy.slidersHeading }}</h4>

              <div class="slider-field">
                <div class="slider-row-head">
                  <span class="pi-lab-label">{{ copy.sliderContextWindowLabel }}</span>
                </div>
                <Slider
                  :value="contextWindow"
                  :min="1000"
                  :max="8000"
                  :step="200"
                  :format="(n: number) => `${n} tok`"
                  @value-change="(v: number | number[]) => { contextWindow = Array.isArray(v) ? v[0] : v }"
                >
                  <SliderValue />
                  <SliderControl>
                    <SliderTrack>
                      <SliderIndicator />
                      <SliderThumb :aria-label="copy.sliderContextWindowAria" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </div>

              <div class="slider-field">
                <div class="slider-row-head">
                  <span class="pi-lab-label">{{ copy.sliderReserveTokensLabel }}</span>
                </div>
                <Slider
                  :value="reserveTokens"
                  :min="200"
                  :max="2400"
                  :step="100"
                  :format="(n: number) => `${n} tok`"
                  @value-change="(v: number | number[]) => { reserveTokens = Array.isArray(v) ? v[0] : v }"
                >
                  <SliderValue />
                  <SliderControl>
                    <SliderTrack>
                      <SliderIndicator />
                      <SliderThumb :aria-label="copy.sliderReserveTokensAria" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </div>

              <div class="slider-field">
                <div class="slider-row-head">
                  <span class="pi-lab-label">{{ copy.sliderBackgroundTokensLabel }}</span>
                </div>
                <Slider
                  :value="backgroundTokens"
                  :min="0"
                  :max="2000"
                  :step="100"
                  :format="(n: number) => `${n} tok`"
                  @value-change="(v: number | number[]) => { backgroundTokens = Array.isArray(v) ? v[0] : v }"
                >
                  <SliderValue />
                  <SliderControl>
                    <SliderTrack>
                      <SliderIndicator />
                      <SliderThumb :aria-label="copy.sliderBackgroundTokensAria" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </div>

              <div class="slider-field">
                <div class="slider-row-head">
                  <span class="pi-lab-label">{{ copy.sliderKeepRecentTokensLabel }}</span>
                </div>
                <Slider
                  :value="keepRecentTokens"
                  :min="100"
                  :max="2200"
                  :step="50"
                  :format="(n: number) => `${n} tok`"
                  @value-change="(v: number | number[]) => { keepRecentTokens = Array.isArray(v) ? v[0] : v }"
                >
                  <SliderValue />
                  <SliderControl>
                    <SliderTrack>
                      <SliderIndicator />
                      <SliderThumb :aria-label="copy.sliderKeepRecentTokensAria" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </div>

              <div class="slider-field">
                <div class="slider-row-head">
                  <span class="pi-lab-label">{{ copy.sliderEstimatedTokensLabel }}</span>
                </div>
                <Slider
                  :value="estimatedTokens"
                  :min="200"
                  :max="3600"
                  :step="50"
                  :format="(n: number) => `${n} tok`"
                  @value-change="(v: number | number[]) => { estimatedTokens = Array.isArray(v) ? v[0] : v }"
                >
                  <SliderValue />
                  <SliderControl>
                    <SliderTrack>
                      <SliderIndicator />
                      <SliderThumb :aria-label="copy.sliderEstimatedTokensAria" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </div>
            </div>

            <div class="pi-lab-card">
              <div class="card-head">
                <h4>{{ copy.cutStripHeading(totalStripTokens) }}</h4>
                <span v-if="cutAnalysis.snappedOffTool" class="pi-chip amber">{{ copy.cutStatusSnapped }}</span>
                <span v-else-if="!cutAnalysis.compacts" class="pi-chip gray">{{ copy.cutStatusSkipped }}</span>
                <span v-else class="pi-chip teal">{{ copy.cutStatusValid }}</span>
              </div>

              <div class="msg-strip">
                <div
                  v-for="(msg, idx) in MESSAGES"
                  :key="msg.id"
                  class="msg-block"
                  :class="{
                    'is-summarized': cutAnalysis.compacts && idx < cutAnalysis.snappedIndex,
                    'is-kept': !cutAnalysis.compacts || idx >= cutAnalysis.snappedIndex,
                    'is-raw-tool': cutAnalysis.snappedOffTool && idx === cutAnalysis.rawIndex,
                    'is-cut-head': cutAnalysis.compacts && idx === cutAnalysis.snappedIndex,
                  }"
                >
                  <span class="msg-id">#{{ msg.id }}</span>
                  <strong class="msg-tag">{{ msg.tag }}</strong>
                  <span class="msg-tok">{{ msg.tokens }}t</span>
                  <span v-if="cutAnalysis.snappedOffTool && idx === cutAnalysis.rawIndex" class="pi-chip rose">
                    {{ copy.chipForbidToolResult }}
                  </span>
                  <span v-if="cutAnalysis.compacts && idx === cutAnalysis.snappedIndex" class="pi-chip plum">
                    {{ copy.chipHeadStart }}
                  </span>
                </div>
              </div>

              <div class="cut-stats">
                <span class="pi-chip plum">
                  {{ copy.actualKeptChip(cutAnalysis.keptTokens, keepRecentTokens) }}
                </span>
                <span class="pi-chip blue">
                  {{ copy.summaryHeadChip(cutAnalysis.compacts ? MESSAGES[cutAnalysis.snappedIndex].id : null) }}
                </span>
              </div>

              <div v-if="smallWindowOverflowRisk" class="pi-lab-invariant tone-rose" style="margin-top: 10px">
                {{ copy.smallWindowWarning(keepRecentTokens, blockingThreshold) }}
              </div>
              <div v-else class="pi-lab-invariant tone-teal" style="margin-top: 10px">
                {{ copy.cutAlignmentInvariant(keepRecentTokens) }}
              </div>
            </div>
          </div>
        </div>
      </TabsPanel>

      <TabsPanel value="race">
        <div class="pi-lab">
          <div class="pi-lab-controls">
            <div class="control-row">
              <span class="pi-lab-label">{{ copy.finishOrderLabel }}</span>
              <SegmentedControl
                :value="finishOrder"
                :aria-label="copy.finishOrderAria"
                @value-change="setFinishOrder"
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="a-first">{{ copy.finishOrderAFirst }}</SegmentedControlItem>
                <SegmentedControlItem value="b-first">{{ copy.finishOrderBFirst }}</SegmentedControlItem>
              </SegmentedControl>
            </div>

            <div class="control-row">
              <span class="pi-lab-label">{{ copy.cutRelationLabel }}</span>
              <SegmentedControl
                :value="cutRelation"
                :aria-label="copy.cutRelationAria"
                @value-change="setCutRelation"
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="a-gt-b">{{ copy.cutRelationAGtB }}</SegmentedControlItem>
                <SegmentedControlItem value="a-le-b">{{ copy.cutRelationALeB }}</SegmentedControlItem>
              </SegmentedControl>
            </div>
          </div>

          <div class="pi-lab-card">
            <h4>{{ copy.axisHeading }}</h4>
            <div class="ruler-axis">
              <span class="pi-chip gray">#1</span>
              <span class="pi-chip" :class="headA === 60 ? 'plum' : 'gray'">#60</span>
              <span class="pi-chip amber">{{ copy.rulerBCut }}</span>
              <span class="pi-chip gray">{{ copy.rulerBSampleTail }}</span>
              <span class="pi-chip" :class="headA === 150 ? 'plum' : 'gray'">{{ copy.rulerACut }}</span>
            </div>

            <div class="race-lanes">
              <div class="race-lane">
                <div class="lane-meta">
                  <strong>{{ copy.laneFirstCommitted(raceResult.first.name) }}</strong>
                  <span class="pi-chip forest">{{ raceResult.firstStatus }} · head = #{{ raceResult.first.head }}</span>
                </div>
                <div class="lane-bar-track">
                  <div
                    class="lane-bar bar-first"
                    :style="{ width: `${Math.round((raceResult.first.head / 150) * 100)}%` }"
                  >
                    {{ copy.laneFirstBar(raceResult.first.head - 1, raceResult.first.head) }}
                  </div>
                </div>
              </div>

              <div class="race-lane">
                <div class="lane-meta">
                  <strong>{{ copy.laneSecondArrived(raceResult.second.name) }}</strong>
                  <span class="pi-chip" :class="raceResult.secondWins ? 'forest' : 'rose'">
                    {{ raceResult.secondStatus }} · head = #{{ raceResult.second.head }}
                    ({{ raceResult.second.head }} {{ raceResult.secondWins ? '≥' : '<' }} {{ raceResult.first.head }})
                  </span>
                </div>
                <div class="lane-bar-track">
                  <div
                    class="lane-bar"
                    :class="raceResult.secondWins ? 'bar-win' : 'bar-stale'"
                    :style="{ width: `${Math.round((raceResult.second.head / 150) * 100)}%` }"
                  >
                    {{
                      raceResult.secondWins
                        ? copy.laneSecondWinBar(raceResult.second.head)
                        : copy.laneSecondStaleBar(raceResult.first.head)
                    }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="pi-lab-grid-2">
            <section class="pi-lab-card">
              <h4>{{ copy.finalHeadHeading }}</h4>
              <div class="final-head-row">
                <span class="pi-chip teal">{{ copy.finalHeadChip(raceResult.finalHead) }}</span>
                <span class="pi-chip blue">
                  {{ raceResult.secondWins ? copy.finalHeadBothWritten : copy.finalHeadSecondStale }}
                </span>
              </div>
            </section>

            <section class="pi-lab-card">
              <h4>{{ copy.billingHeading }}</h4>
              <div class="billing-row">
                <span class="pi-chip plum">{{ copy.billingCallA }}</span>
                <span class="pi-chip plum">{{ copy.billingCallB }}</span>
                <span class="pi-chip rose">{{ copy.billingTotalChip(raceResult.totalBilled) }}</span>
              </div>
            </section>
          </div>

          <div
            class="pi-lab-invariant"
            :class="raceResult.secondWins ? 'tone-teal' : 'tone-rose'"
          >
            {{ copy.raceInvariant }}
          </div>
        </div>
      </TabsPanel>
    </Tabs>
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
.meter-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}
.meter-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.threshold-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.sliders-box {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.slider-row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  color: var(--ui-foreground);
}
.msg-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(76px, 1fr));
  gap: 6px;
  margin-bottom: 10px;
}
.msg-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: 6px 7px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 11.5px;
}
.msg-block.is-summarized {
  background: repeating-linear-gradient(
    -45deg,
    var(--ui-surface),
    var(--ui-surface) 5px,
    var(--ui-muted) 5px,
    var(--ui-muted) 10px
  );
  opacity: 0.82;
}
.msg-block.is-kept {
  border-color: var(--pi-teal-border);
  background: var(--pi-teal-bg);
}
.msg-block.is-raw-tool {
  border-color: var(--pi-rose-border);
  border-style: dashed;
}
.msg-block.is-cut-head {
  border: 2px solid var(--pi-plum-border);
}
.msg-id,
.msg-tok {
  font: 500 11px/1.2 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
.msg-tag {
  font: 600 12px/1.2 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}
.cut-stats,
.final-head-row,
.billing-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ruler-axis {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px dashed var(--ui-border);
}
.race-lanes {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.race-lane {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.lane-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12.5px;
}
.lane-bar-track {
  width: 100%;
  background: var(--ui-surface-strong);
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  overflow: hidden;
}
.lane-bar {
  padding: 5px 8px;
  font: 500 11.5px/1.35 var(--vp-font-family-mono);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bar-first {
  background: var(--pi-teal-bg);
  color: var(--pi-teal-ink);
  border-right: 2px solid var(--pi-teal-border);
}
.bar-win {
  background: var(--pi-forest-bg);
  color: var(--pi-forest-ink);
  border-right: 2px solid var(--pi-forest-border);
}
.bar-stale {
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
  border-right: 2px dashed var(--pi-rose-border);
}
</style>
