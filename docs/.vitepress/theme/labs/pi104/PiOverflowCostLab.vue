<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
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
  PI_OVERFLOW_COST_LAB_COPY,
  type TriageActionId,
  type TriagePresetId,
} from './PiOverflowCostLab.i18n'

type TabId = 'triage' | 'cost'
type ModelId = 'gpt-5.5' | 'claude-opus-5-5'

interface TriagePreset {
  readonly id: TriagePresetId
  readonly stopReason: 'error' | 'stop' | 'length'
  readonly errorMessage: string
  readonly defaultInputTokens: number
  readonly outputTokens: number
}

const CONTEXT_WINDOW = 200_000
const CLIFF_THRESHOLD = 272_000

const TRIAGE_PRESETS: readonly TriagePreset[] = [
  {
    id: 'anthropic-overflow',
    stopReason: 'error',
    errorMessage: 'prompt is too long: 214500 tokens > 200000 maximum',
    defaultInputTokens: 214_500,
    outputTokens: 0,
  },
  {
    id: 'bedrock-formatted',
    stopReason: 'error',
    errorMessage: 'Throttling error: Too many tokens, please wait before trying again.',
    defaultInputTokens: 42_000,
    outputTokens: 0,
  },
  {
    id: 'bedrock-raw',
    stopReason: 'error',
    errorMessage: 'ThrottlingException: Too many tokens, please wait before trying again.',
    defaultInputTokens: 42_000,
    outputTokens: 0,
  },
  {
    id: 'overloaded-529',
    stopReason: 'error',
    errorMessage: '529 Overloaded: Anthropic API is temporarily overloaded',
    defaultInputTokens: 48_000,
    outputTokens: 0,
  },
  {
    id: 'quota',
    stopReason: 'error',
    errorMessage: '429 insufficient_quota: You exceeded your current quota, please check billing.',
    defaultInputTokens: 36_000,
    outputTokens: 0,
  },
  {
    id: 'silent-stop',
    stopReason: 'stop',
    errorMessage: '',
    defaultInputTokens: 205_000,
    outputTokens: 120,
  },
  {
    id: 'length-99',
    stopReason: 'length',
    errorMessage: '',
    defaultInputTokens: 198_000,
    outputTokens: 0,
  },
]

const copy = useLocalizedCopy(PI_OVERFLOW_COST_LAB_COPY)
const activeTab = ref<TabId>('triage')
const triagePresetId = ref<TriagePresetId>('bedrock-formatted')
const triageInputTokens = ref(42_000)

const currentPreset = computed(
  () => TRIAGE_PRESETS.find((p) => p.id === triagePresetId.value) ?? TRIAGE_PRESETS[0],
)

function selectTriagePreset(preset: TriagePreset) {
  triagePresetId.value = preset.id
  triageInputTokens.value = preset.defaultInputTokens
}

function onTriageSlider(v: number | number[]) {
  const n = Array.isArray(v) ? v[0] : v
  if (typeof n === 'number') triageInputTokens.value = n
}

function onTabChange(v: string | null) {
  if (v === 'triage' || v === 'cost') activeTab.value = v
}

const triageResult = computed(() => {
  const c = copy.value
  const p = currentPreset.value
  const tokens = triageInputTokens.value
  const msg = p.errorMessage

  let overflow = false
  let overflowReason = c.overflowReasonNone

  if (p.stopReason === 'error') {
    const isFormattedThrottle = /^throttling error:/i.test(msg)
    const matchesOverflowPattern = /prompt is too long|exceeds the context window|too many tokens/i.test(msg)
    if (matchesOverflowPattern && !isFormattedThrottle) {
      overflow = true
      overflowReason = msg.startsWith('ThrottlingException')
        ? c.overflowReasonRawThrottleMisclassified
        : c.overflowReasonProviderPattern
    } else if (isFormattedThrottle) {
      overflowReason = c.overflowReasonFormattedThrottleExcluded
    }
  } else if (p.stopReason === 'stop') {
    if (tokens > CONTEXT_WINDOW) {
      overflow = true
      overflowReason = c.overflowReasonSilentStopOverflow(
        tokens.toLocaleString(),
        CONTEXT_WINDOW.toLocaleString(),
      )
    } else {
      overflowReason = c.overflowReasonWithinWindow(
        tokens.toLocaleString(),
        CONTEXT_WINDOW.toLocaleString(),
      )
    }
  } else if (p.stopReason === 'length') {
    const ratio = tokens / CONTEXT_WINDOW
    const pctStr = (ratio * 100).toFixed(1)
    if (p.outputTokens === 0 && ratio >= 0.99) {
      overflow = true
      overflowReason = c.overflowReasonLengthOverflow(pctStr)
    } else {
      overflowReason = c.overflowReasonLengthNormal(pctStr)
    }
  }

  let retryable = false
  let retryReason = c.retryReasonOnlyError
  if (p.stopReason === 'error') {
    if (/insufficient_quota|quota exceeded|billing/i.test(msg)) {
      retryable = false
      retryReason = c.retryReasonNonRetryable
    } else if (/overloaded|529|rate limit|stream ended before message_stop/i.test(msg)) {
      retryable = true
      retryReason = c.retryReasonOverloaded
    } else if (/throttling/i.test(msg)) {
      retryable = false
      retryReason = c.retryReasonThrottlingMissing
    } else {
      retryable = false
      retryReason = c.retryReasonNoMatch
    }
  }

  let actionId: TriageActionId
  let actionTone: 'teal' | 'amber' | 'rose'
  let actionChip: 'teal' | 'amber' | 'rose' | 'blue'

  if (overflow) {
    actionId = 'compact-retry'
    actionTone = p.id === 'bedrock-raw' ? 'amber' : 'teal'
    actionChip = p.id === 'bedrock-raw' ? 'amber' : 'teal'
  } else if (retryable) {
    actionId = 'backoff-retry'
    actionTone = 'teal'
    actionChip = 'blue'
  } else if (p.stopReason === 'error') {
    actionId = 'fail-fast'
    actionTone = 'rose'
    actionChip = 'rose'
  } else {
    actionId = 'normal-end'
    actionTone = 'teal'
    actionChip = 'teal'
  }

  const actionCopy = c.actions[actionId]

  return {
    overflow,
    overflowReason,
    retryable,
    retryReason,
    retrySkipped: overflow,
    actionId,
    actionLabel: actionCopy.label,
    actionDesc: actionCopy.desc,
    actionTone,
    actionChip,
    pct: Math.round((tokens / CONTEXT_WINDOW) * 1000) / 10,
  }
})

const costModel = ref<ModelId>('gpt-5.5')
const newInputTokens = ref(72_000)
const cacheWrite1hTokens = ref(0)

function setCostModel(v: string | null) {
  if (v !== 'gpt-5.5' && v !== 'claude-opus-5-5') return
  costModel.value = v
  if (v === 'gpt-5.5') {
    newInputTokens.value = 72_000
    cacheWrite1hTokens.value = 0
  } else {
    newInputTokens.value = 2_000
    cacheWrite1hTokens.value = 20_000
  }
}

function onNewInputSlider(v: number | number[]) {
  const n = Array.isArray(v) ? v[0] : v
  if (typeof n === 'number') newInputTokens.value = n
}

function onCache1hSlider(v: number | number[]) {
  const n = Array.isArray(v) ? v[0] : v
  if (typeof n === 'number') cacheWrite1hTokens.value = n
}

function jumpToCliff(target: '272000' | '272001' | 'opus-5m' | 'opus-1h') {
  if (target === '272000') {
    costModel.value = 'gpt-5.5'
    newInputTokens.value = 72_000
    cacheWrite1hTokens.value = 0
  } else if (target === '272001') {
    costModel.value = 'gpt-5.5'
    newInputTokens.value = 72_001
    cacheWrite1hTokens.value = 0
  } else if (target === 'opus-5m') {
    costModel.value = 'claude-opus-5-5'
    newInputTokens.value = 2_000
    cacheWrite1hTokens.value = 0
  } else {
    costModel.value = 'claude-opus-5-5'
    newInputTokens.value = 2_000
    cacheWrite1hTokens.value = 20_000
  }
}

const costBreakdown = computed(() => {
  const isGpt = costModel.value === 'gpt-5.5'
  const input = newInputTokens.value
  const output = 1_000
  const cacheRead = isGpt ? 200_000 : 100_000
  const cacheWrite = isGpt ? cacheWrite1hTokens.value : 20_000
  const longWrite = Math.min(cacheWrite1hTokens.value, cacheWrite)
  const shortWrite = cacheWrite - longWrite

  const totalInputTokens = input + cacheRead + cacheWrite
  const tierTriggered = isGpt && totalInputTokens > CLIFF_THRESHOLD

  const rates = isGpt
    ? tierTriggered
      ? { input: 10, output: 45, cacheRead: 1, cacheWrite: 0 }
      : { input: 5, output: 30, cacheRead: 0.5, cacheWrite: 0 }
    : { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 }

  const inputCost = (rates.input / 1_000_000) * input
  const outputCost = (rates.output / 1_000_000) * output
  const cacheReadCost = (rates.cacheRead / 1_000_000) * cacheRead
  const cacheWriteCost = (rates.cacheWrite * shortWrite + rates.input * 2 * longWrite) / 1_000_000
  const totalCost = inputCost + outputCost + cacheReadCost + cacheWriteCost

  const baseGptAtCliff = 0.49
  const ratioVsCliff = totalCost / baseGptAtCliff

  return {
    isGpt,
    input,
    output,
    cacheRead,
    cacheWrite,
    shortWrite,
    longWrite,
    totalInputTokens,
    tierTriggered,
    rates,
    inputCost,
    outputCost,
    cacheReadCost,
    cacheWriteCost,
    totalCost,
    ratioVsCliff,
  }
})

function fmtUsd(val: number): string {
  return `$${val.toFixed(6)}`
}
</script>

<template>
  <div class="pi-lab">
    <header class="oc-header">
      <div class="oc-title-row">
        <span class="pi-lab-label">{{ copy.eyebrow }}</span>
        <strong>{{ copy.title }}</strong>
      </div>
      <span class="pi-chip teal">calculateCost · isContextOverflow · isRetryableAssistantError</span>
    </header>

    <Tabs :value="activeTab" @value-change="onTabChange">
      <TabsList :aria-label="copy.tabsAria">
        <TabsTab value="triage">{{ copy.tabTriage }}</TabsTab>
        <TabsTab value="cost">{{ copy.tabCost }}</TabsTab>
      </TabsList>

      <TabsPanel value="triage">
        <div class="pi-lab">
          <div class="pi-lab-controls">
            <span class="pi-lab-label">{{ copy.presetsLabel }}</span>
            <Toolbar :aria-label="copy.presetsToolbarAria">
              <ToolbarButton
                v-for="preset in TRIAGE_PRESETS"
                :key="preset.id"
                :data-variant="triagePresetId === preset.id ? 'solid' : undefined"
                :aria-pressed="triagePresetId === preset.id"
                @click="selectTriagePreset(preset)"
              >
                {{ copy.presets[preset.id].label }}
              </ToolbarButton>
            </Toolbar>
          </div>

          <div class="pi-lab-controls oc-slider-box">
            <Slider
              :value="triageInputTokens"
              :min="20000"
              :max="240000"
              :step="1000"
              :format="(v: number) => `${v.toLocaleString()} tokens`"
              @value-change="onTriageSlider"
            >
              <div class="oc-slider-head">
                <span class="pi-lab-label">{{ copy.triageSliderLabel }}</span>
                <SliderValue />
              </div>
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb :aria-label="copy.triageSliderThumbAria" />
                </SliderTrack>
              </SliderControl>
            </Slider>

            <Meter
              :value="Math.min(triageInputTokens, CONTEXT_WINDOW)"
              :min="0"
              :max="CONTEXT_WINDOW"
              :data-state="
                triageInputTokens > CONTEXT_WINDOW
                  ? 'critical'
                  : triageInputTokens >= CONTEXT_WINDOW * 0.99
                    ? 'suboptimal'
                    : undefined
              "
            >
              <div class="oc-slider-head">
                <MeterLabel class="pi-lab-label">{{ copy.triageMeterLabel }}</MeterLabel>
                <MeterValue class="oc-mono-val">
                  {{ triageInputTokens.toLocaleString() }} / 200,000 ({{ triageResult.pct }}%)
                </MeterValue>
              </div>
              <MeterTrack>
                <MeterIndicator />
              </MeterTrack>
            </Meter>
          </div>

          <div class="pi-lab-card">
            <h4>{{ copy.payloadCardTitle }}</h4>
            <pre class="pi-code-mini">stopReason: "{{ currentPreset.stopReason }}" · output: {{ currentPreset.outputTokens }} · input+cacheRead: {{ triageInputTokens.toLocaleString() }}
errorMessage: {{ currentPreset.errorMessage ? `"${currentPreset.errorMessage}"` : copy.noErrorMessage }}</pre>
          </div>

          <div class="pi-lab-grid-3">
            <div class="pi-lab-card" :class="{ 'oc-card-hit': triageResult.overflow }">
              <h4>{{ copy.cardOverflowTitle }}</h4>
              <span class="pi-chip" :class="triageResult.overflow ? 'amber' : 'gray'">
                overflow = {{ triageResult.overflow }}
              </span>
              <p class="oc-desc">{{ triageResult.overflowReason }}</p>
            </div>

            <div
              class="pi-lab-card"
              :class="{ 'oc-card-dim': triageResult.retrySkipped, 'oc-card-hit': !triageResult.retrySkipped && triageResult.retryable }"
            >
              <h4>{{ copy.cardRetryTitle }}</h4>
              <span
                class="pi-chip"
                :class="triageResult.retrySkipped ? 'gray' : triageResult.retryable ? 'blue' : 'rose'"
              >
                {{ triageResult.retrySkipped ? copy.retryShortCircuited : `retryable = ${triageResult.retryable}` }}
              </span>
              <p class="oc-desc">{{ triageResult.retryReason }}</p>
            </div>

            <div class="pi-lab-card">
              <h4>{{ copy.cardActionTitle }}</h4>
              <span class="pi-chip" :class="triageResult.actionChip">{{ triageResult.actionLabel }}</span>
              <p class="oc-desc">{{ triageResult.actionDesc }}</p>
            </div>
          </div>

          <motion.div
            :key="`${triagePresetId}-${triageResult.actionId}`"
            :initial="{ opacity: 0.72, y: 3 }"
            :animate="{ opacity: 1, y: 0 }"
            :transition="{ duration: 0.16 }"
            class="pi-lab-invariant"
            :class="`tone-${triageResult.actionTone}`"
            aria-live="polite"
          >
            {{ copy.presets[triagePresetId].note }}
          </motion.div>
        </div>
      </TabsPanel>

      <TabsPanel value="cost">
        <div class="pi-lab">
          <div class="pi-lab-controls oc-cost-bar">
            <div class="oc-inline">
              <span class="pi-lab-label">{{ copy.modelLabel }}</span>
              <SegmentedControl
                :value="costModel"
                :aria-label="copy.modelControlAria"
                @value-change="setCostModel"
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="gpt-5.5">gpt-5.5</SegmentedControlItem>
                <SegmentedControlItem value="claude-opus-5-5">claude-opus-5-5</SegmentedControlItem>
              </SegmentedControl>
            </div>

            <Toolbar :aria-label="copy.cliffToolbarAria">
              <ToolbarButton @click="jumpToCliff('272000')">{{ copy.cliffBtn272000 }}</ToolbarButton>
              <ToolbarButton @click="jumpToCliff('272001')">{{ copy.cliffBtn272001 }}</ToolbarButton>
              <ToolbarButton @click="jumpToCliff('opus-5m')">{{ copy.cliffBtnOpus5m }}</ToolbarButton>
              <ToolbarButton @click="jumpToCliff('opus-1h')">{{ copy.cliffBtnOpus1h }}</ToolbarButton>
            </Toolbar>
          </div>

          <div class="pi-lab-controls oc-slider-box">
            <Slider
              :value="newInputTokens"
              :min="0"
              :max="100000"
              :step="1"
              :large-step="1000"
              :format="(v: number) => `${v.toLocaleString()} tokens`"
              @value-change="onNewInputSlider"
            >
              <div class="oc-slider-head">
                <span class="pi-lab-label">
                  {{ copy.newInputSliderLabel(costBreakdown.cacheRead.toLocaleString()) }}
                </span>
                <SliderValue />
              </div>
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb :aria-label="copy.newInputThumbAria" />
                </SliderTrack>
              </SliderControl>
            </Slider>

            <Slider
              :value="cacheWrite1hTokens"
              :min="0"
              :max="20000"
              :step="1000"
              :format="(v: number) => `${v.toLocaleString()} tokens`"
              @value-change="onCache1hSlider"
            >
              <div class="oc-slider-head">
                <span class="pi-lab-label">{{ copy.cache1hSliderLabel }}</span>
                <SliderValue />
              </div>
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb :aria-label="copy.cache1hThumbAria" />
                </SliderTrack>
              </SliderControl>
            </Slider>

            <div class="oc-cliff-meter">
              <Meter
                :value="Math.min(costBreakdown.totalInputTokens, 300000)"
                :min="0"
                :max="300000"
                :data-state="
                  costBreakdown.tierTriggered
                    ? 'critical'
                    : costBreakdown.totalInputTokens >= 260000
                      ? 'suboptimal'
                      : undefined
                "
              >
                <div class="oc-slider-head">
                  <MeterLabel class="pi-lab-label">{{ copy.cliffMeterLabel }}</MeterLabel>
                  <MeterValue class="oc-mono-val">
                    {{ costBreakdown.totalInputTokens.toLocaleString() }} / 272,000{{ costBreakdown.tierTriggered ? copy.cliffCrossedSuffix : '' }}
                  </MeterValue>
                </div>
                <MeterTrack>
                  <MeterIndicator />
                </MeterTrack>
              </Meter>
              <div class="oc-cliff-axis">
                <span>0</span>
                <span class="oc-cliff-mark">{{ copy.cliffAxisMark }}</span>
                <span>300k</span>
              </div>
            </div>
          </div>

          <div class="pi-lab-grid-2">
            <div class="pi-lab-card">
              <h4>{{ copy.breakdownTitle }}</h4>
              <table class="oc-table">
                <thead>
                  <tr>
                    <th>{{ copy.colItem }}</th>
                    <th>{{ copy.colTokens }}</th>
                    <th>{{ copy.colRate }}</th>
                    <th>{{ copy.colAmount }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>input</code></td>
                    <td>{{ costBreakdown.input.toLocaleString() }}</td>
                    <td>${{ costBreakdown.rates.input }}</td>
                    <td><code>{{ fmtUsd(costBreakdown.inputCost) }}</code></td>
                  </tr>
                  <tr>
                    <td><code>output</code></td>
                    <td>{{ costBreakdown.output.toLocaleString() }}</td>
                    <td>${{ costBreakdown.rates.output }}</td>
                    <td><code>{{ fmtUsd(costBreakdown.outputCost) }}</code></td>
                  </tr>
                  <tr>
                    <td><code>cacheRead</code></td>
                    <td>{{ costBreakdown.cacheRead.toLocaleString() }}</td>
                    <td>${{ costBreakdown.rates.cacheRead }}</td>
                    <td><code>{{ fmtUsd(costBreakdown.cacheReadCost) }}</code></td>
                  </tr>
                  <tr>
                    <td><code>cacheWrite</code></td>
                    <td>
                      {{ costBreakdown.cacheWrite.toLocaleString() }}
                      <small v-if="costBreakdown.longWrite > 0">{{ copy.cacheWrite1hNote(costBreakdown.longWrite.toLocaleString()) }}</small>
                    </td>
                    <td>
                      <template v-if="costBreakdown.longWrite > 0 && costBreakdown.shortWrite > 0">
                        ${{ costBreakdown.rates.cacheWrite }} / ${{ costBreakdown.rates.input * 2 }}
                      </template>
                      <template v-else-if="costBreakdown.longWrite > 0">
                        ${{ costBreakdown.rates.input * 2 }} (2×in)
                      </template>
                      <template v-else>${{ costBreakdown.rates.cacheWrite }}</template>
                    </td>
                    <td><code>{{ fmtUsd(costBreakdown.cacheWriteCost) }}</code></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="pi-lab-card oc-total-card">
              <h4>{{ copy.totalCardTitle }}</h4>
              <div class="oc-total-num" :class="{ 'is-cliff': costBreakdown.tierTriggered }">
                {{ fmtUsd(costBreakdown.totalCost) }}
              </div>
              <div class="oc-chip-row">
                <span class="pi-chip" :class="costBreakdown.tierTriggered ? 'rose' : 'teal'">
                  {{
                    costBreakdown.isGpt
                      ? costBreakdown.tierTriggered
                        ? copy.tierGptHigh
                        : copy.tierGptBase
                      : copy.tierOpusFlat
                  }}
                </span>
                <span v-if="costBreakdown.isGpt && costBreakdown.tierTriggered" class="pi-chip amber">
                  {{ copy.ratioVsBaseChip(costBreakdown.ratioVsCliff.toFixed(2)) }}
                </span>
              </div>
              <pre class="pi-code-mini oc-mt">{{ copy.referenceBenchmarks }}</pre>
            </div>
          </div>

          <motion.div
            :key="`${costModel}-${costBreakdown.tierTriggered}-${costBreakdown.longWrite > 0}`"
            :initial="{ opacity: 0.72, y: 3 }"
            :animate="{ opacity: 1, y: 0 }"
            :transition="{ duration: 0.16 }"
            class="pi-lab-invariant"
            :class="costBreakdown.tierTriggered ? 'tone-rose' : 'tone-teal'"
            aria-live="polite"
          >
            <template v-if="costBreakdown.isGpt && costBreakdown.tierTriggered">
              {{ copy.costInvariantGptCliff }}
            </template>
            <template v-else-if="costBreakdown.isGpt">
              {{ copy.costInvariantGptBase(costBreakdown.totalInputTokens.toLocaleString()) }}
            </template>
            <template v-else>
              {{ copy.costInvariantOpus }}
            </template>
          </motion.div>
        </div>
      </TabsPanel>
    </Tabs>
  </div>
</template>

<style scoped>
.oc-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--ui-border);
}

.oc-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 10px;
}

.oc-title-row strong {
  font-size: 16px;
  font-weight: 600;
  color: var(--ui-primary);
}

.oc-slider-box {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.oc-slider-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.oc-mono-val {
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-primary);
}

.oc-desc {
  margin: 6px 0 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}

.oc-card-hit {
  border-color: var(--pi-amber-border);
  background: var(--pi-amber-bg);
}

.oc-card-dim {
  opacity: 0.56;
}

.oc-cost-bar {
  justify-content: space-between;
}

.oc-inline {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.oc-cliff-meter {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.oc-cliff-axis {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font: 500 11px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}

.oc-cliff-mark {
  color: var(--pi-rose-ink);
  font-weight: 600;
}

.oc-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.oc-table th,
.oc-table td {
  padding: 5px 4px;
  border-bottom: 1px solid var(--ui-border);
  text-align: left;
  vertical-align: top;
}

.oc-table th {
  font: 600 11px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}

.oc-table td small {
  display: block;
  font-size: 11px;
  color: var(--ui-muted-foreground);
}

.oc-total-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.oc-total-num {
  font: 700 24px/1.2 var(--vp-font-family-mono);
  color: var(--ui-primary);
}

.oc-total-num.is-cliff {
  color: var(--pi-rose-ink);
}

.oc-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.oc-mt {
  margin-top: 2px;
}
</style>
