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

type TabId = 'triage' | 'cost'
type TriagePresetId =
  | 'anthropic-overflow'
  | 'bedrock-formatted'
  | 'bedrock-raw'
  | 'overloaded-529'
  | 'quota'
  | 'silent-stop'
  | 'length-99'
type ModelId = 'gpt-5.5' | 'claude-opus-5-5'

interface TriagePreset {
  readonly id: TriagePresetId
  readonly label: string
  readonly stopReason: 'error' | 'stop' | 'length'
  readonly errorMessage: string
  readonly defaultInputTokens: number
  readonly outputTokens: number
  readonly note: string
}

const CONTEXT_WINDOW = 200_000
const CLIFF_THRESHOLD = 272_000

const TRIAGE_PRESETS: readonly TriagePreset[] = [
  {
    id: 'anthropic-overflow',
    label: 'Anthropic 溢出报错',
    stopReason: 'error',
    errorMessage: 'prompt is too long: 214500 tokens > 200000 maximum',
    defaultInputTokens: 214_500,
    outputTokens: 0,
    note: '匹配 25 种厂商溢出正则中的 /prompt is too long/i，且不含限流前缀。',
  },
  {
    id: 'bedrock-formatted',
    label: 'Bedrock 格式化限流',
    stopReason: 'error',
    errorMessage: 'Throttling error: Too many tokens, please wait before trying again.',
    defaultInputTokens: 42_000,
    outputTokens: 0,
    note: 'Bedrock 适配器格式化为 "Throttling error: …"（bedrock-converse-stream.ts:375）：溢出检查排除了该前缀，但可重试列表没有 "throttling"，结果既不压缩也不重试！',
  },
  {
    id: 'bedrock-raw',
    label: 'Bedrock 原始 ThrottlingException',
    stopReason: 'error',
    errorMessage: 'ThrottlingException: Too many tokens, please wait before trying again.',
    defaultInputTokens: 42_000,
    outputTokens: 0,
    note: '若溢出检查直接遇到原始 SDK 文本 "ThrottlingException:"，排除前缀失效，/too many tokens/i 误判为上下文溢出并触发压缩！',
  },
  {
    id: 'overloaded-529',
    label: '529 Overloaded',
    stopReason: 'error',
    errorMessage: '529 Overloaded: Anthropic API is temporarily overloaded',
    defaultInputTokens: 48_000,
    outputTokens: 0,
    note: '不是溢出；不命中配额/计费排除词，命中可重试过载模式 → 触发 2s / 4s / 8s 指数退避重试。',
  },
  {
    id: 'quota',
    label: '额度耗尽',
    stopReason: 'error',
    errorMessage: '429 insufficient_quota: You exceeded your current quota, please check billing.',
    defaultInputTokens: 36_000,
    outputTokens: 0,
    note: 'isRetryableAssistantError 先检查不可重试列表（insufficient_quota / quota exceeded / billing），直接失败不浪费重试次数。',
  },
  {
    id: 'silent-stop',
    label: '静默 stop 溢出',
    stopReason: 'stop',
    errorMessage: '',
    defaultInputTokens: 205_000,
    outputTokens: 120,
    note: '即使 stopReason === "stop"（如 z.ai），只要 input + cacheRead 严格超过 200,000 窗口，isContextOverflow 仍返回 true。尝试拖动滑块降至 200,000 以下观察翻转。',
  },
  {
    id: 'length-99',
    label: '99% 窗口 length 零输出',
    stopReason: 'length',
    errorMessage: '',
    defaultInputTokens: 198_000,
    outputTokens: 0,
    note: '条件 3（如 Xiaomi MiMo）：stopReason === "length"、output === 0 且 input + cacheRead ≥ 99% 窗口（198,000）。滑块降到 197,000 即不再判定为溢出。',
  },
]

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
  const p = currentPreset.value
  const tokens = triageInputTokens.value
  const msg = p.errorMessage

  let overflow = false
  let overflowReason = '未命中 3 种上下文溢出条件'

  if (p.stopReason === 'error') {
    const isFormattedThrottle = /^throttling error:/i.test(msg)
    const matchesOverflowPattern = /prompt is too long|exceeds the context window|too many tokens/i.test(msg)
    if (matchesOverflowPattern && !isFormattedThrottle) {
      overflow = true
      overflowReason = msg.startsWith('ThrottlingException')
        ? '未命中 "Throttling error:" 排除前缀，被 /too many tokens/i 误匹配为溢出'
        : '命中厂商溢出模式（prompt is too long）'
    } else if (isFormattedThrottle) {
      overflowReason = '命中 "Throttling error:" 限流排除规则 → false'
    }
  } else if (p.stopReason === 'stop') {
    if (tokens > CONTEXT_WINDOW) {
      overflow = true
      overflowReason = `静默溢出：stopReason="stop" 且 ${tokens.toLocaleString()} > ${CONTEXT_WINDOW.toLocaleString()}`
    } else {
      overflowReason = `未超过窗口：${tokens.toLocaleString()} ≤ ${CONTEXT_WINDOW.toLocaleString()}`
    }
  } else if (p.stopReason === 'length') {
    const ratio = tokens / CONTEXT_WINDOW
    if (p.outputTokens === 0 && ratio >= 0.99) {
      overflow = true
      overflowReason = `长度溢出：output=0 且占用 ${(ratio * 100).toFixed(1)}% ≥ 99.0%`
    } else {
      overflowReason = `占用 ${(ratio * 100).toFixed(1)}% < 99.0%，按普通 maxTokens 截断处理`
    }
  }

  let retryable = false
  let retryReason = 'isRetryableAssistantError 仅检查 stopReason === "error"'
  if (p.stopReason === 'error') {
    if (/insufficient_quota|quota exceeded|billing/i.test(msg)) {
      retryable = false
      retryReason = '先命中不可重试规则（insufficient_quota / billing）→ false'
    } else if (/overloaded|529|rate limit|stream ended before message_stop/i.test(msg)) {
      retryable = true
      retryReason = '通过不可重试排除并命中可重试模式（529 Overloaded）→ true'
    } else if (/throttling/i.test(msg)) {
      retryable = false
      retryReason = '可重试正则表中不包含 "throttling" 关键词 → false'
    } else {
      retryable = false
      retryReason = '未命中可重试提供商模式 → false'
    }
  }

  let action: '压缩并重试' | '退避重试' | '直接失败' | '正常结束 / 常规截断'
  let actionTone: 'teal' | 'amber' | 'rose'
  let actionChip: 'teal' | 'amber' | 'rose' | 'blue'

  if (overflow) {
    action = '压缩并重试'
    actionTone = p.id === 'bedrock-raw' ? 'amber' : 'teal'
    actionChip = p.id === 'bedrock-raw' ? 'amber' : 'teal'
  } else if (retryable) {
    action = '退避重试'
    actionTone = 'teal'
    actionChip = 'blue'
  } else if (p.stopReason === 'error') {
    action = '直接失败'
    actionTone = 'rose'
    actionChip = 'rose'
  } else {
    action = '正常结束 / 常规截断'
    actionTone = 'teal'
    actionChip = 'teal'
  }

  return {
    overflow,
    overflowReason,
    retryable,
    retryReason,
    retrySkipped: overflow,
    action,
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
        <span class="pi-lab-label">CH 2.4 SUPPLEMENT</span>
        <strong>互动实验室 · 请求失败分诊与分级计费悬崖</strong>
      </div>
      <span class="pi-chip teal">calculateCost · isContextOverflow · isRetryableAssistantError</span>
    </header>

    <Tabs :value="activeTab" @value-change="onTabChange">
      <TabsList aria-label="请求失败与计费分析视图">
        <TabsTab value="triage">失败分诊顺序</TabsTab>
        <TabsTab value="cost">分级计费悬崖</TabsTab>
      </TabsList>

      <TabsPanel value="triage">
        <div class="pi-lab">
          <div class="pi-lab-controls">
            <span class="pi-lab-label">错误与边界预设</span>
            <Toolbar aria-label="错误响应预设场景">
              <ToolbarButton
                v-for="preset in TRIAGE_PRESETS"
                :key="preset.id"
                :data-variant="triagePresetId === preset.id ? 'solid' : undefined"
                :aria-pressed="triagePresetId === preset.id"
                @click="selectTriagePreset(preset)"
              >
                {{ preset.label }}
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
                <span class="pi-lab-label">input + cacheRead（对照 200,000 上下文窗口）</span>
                <SliderValue />
              </div>
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb aria-label="分诊输入与缓存读取总量" />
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
                <MeterLabel class="pi-lab-label">分诊上下文窗口占比</MeterLabel>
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
            <h4>模拟响应载荷</h4>
            <pre class="pi-code-mini">stopReason: "{{ currentPreset.stopReason }}" · output: {{ currentPreset.outputTokens }} · input+cacheRead: {{ triageInputTokens.toLocaleString() }}
errorMessage: {{ currentPreset.errorMessage ? `"${currentPreset.errorMessage}"` : '(无错误文本)' }}</pre>
          </div>

          <div class="pi-lab-grid-3">
            <div class="pi-lab-card" :class="{ 'oc-card-hit': triageResult.overflow }">
              <h4>① isContextOverflow（先执行）</h4>
              <span class="pi-chip" :class="triageResult.overflow ? 'amber' : 'gray'">
                overflow = {{ triageResult.overflow }}
              </span>
              <p class="oc-desc">{{ triageResult.overflowReason }}</p>
            </div>

            <div
              class="pi-lab-card"
              :class="{ 'oc-card-dim': triageResult.retrySkipped, 'oc-card-hit': !triageResult.retrySkipped && triageResult.retryable }"
            >
              <h4>② isRetryableAssistantError（后执行）</h4>
              <span
                class="pi-chip"
                :class="triageResult.retrySkipped ? 'gray' : triageResult.retryable ? 'blue' : 'rose'"
              >
                {{ triageResult.retrySkipped ? '已被溢出分诊短路' : `retryable = ${triageResult.retryable}` }}
              </span>
              <p class="oc-desc">{{ triageResult.retryReason }}</p>
            </div>

            <div class="pi-lab-card">
              <h4>③ Pi 最终处置动作</h4>
              <span class="pi-chip" :class="triageResult.actionChip">{{ triageResult.action }}</span>
              <p class="oc-desc">
                {{
                  triageResult.action === '压缩并重试'
                    ? '先执行上下文压缩，隐藏失败响应后调用 agent.continue()。'
                    : triageResult.action === '退避重试'
                      ? '按 baseDelayMs × 2^(attempt-1)（2s / 4s / 8s）等待后重试。'
                      : triageResult.action === '直接失败'
                        ? '终止本次运行并将错误向上游暴露，不再重试也不压缩。'
                        : '未触发溢出或错误恢复，正常结束本轮。'
                }}
              </p>
            </div>
          </div>

          <motion.div
            :key="`${triagePresetId}-${triageResult.action}`"
            :initial="{ opacity: 0.72, y: 3 }"
            :animate="{ opacity: 1, y: 0 }"
            :transition="{ duration: 0.16 }"
            class="pi-lab-invariant"
            :class="`tone-${triageResult.actionTone}`"
            aria-live="polite"
          >
            {{ currentPreset.note }}
          </motion.div>
        </div>
      </TabsPanel>

      <TabsPanel value="cost">
        <div class="pi-lab">
          <div class="pi-lab-controls oc-cost-bar">
            <div class="oc-inline">
              <span class="pi-lab-label">模型</span>
              <SegmentedControl
                :value="costModel"
                aria-label="计费模型目录选择"
                @value-change="setCostModel"
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="gpt-5.5">gpt-5.5</SegmentedControlItem>
                <SegmentedControlItem value="claude-opus-5-5">claude-opus-5-5</SegmentedControlItem>
              </SegmentedControl>
            </div>

            <Toolbar aria-label="计费悬崖快速定位">
              <ToolbarButton @click="jumpToCliff('272000')">停在 272,000 临界点</ToolbarButton>
              <ToolbarButton @click="jumpToCliff('272001')">加 1 Token 跨过 272,001</ToolbarButton>
              <ToolbarButton @click="jumpToCliff('opus-5m')">Opus 默认 5m 缓存</ToolbarButton>
              <ToolbarButton @click="jumpToCliff('opus-1h')">Opus 1h 缓存 (2× input)</ToolbarButton>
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
                  新输入 input（固定 cacheRead = {{ costBreakdown.cacheRead.toLocaleString() }}，output = 1,000）
                </span>
                <SliderValue />
              </div>
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb aria-label="计费新输入 Token 数量" />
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
                <span class="pi-lab-label">1 小时缓存写入 cacheWrite1h（按基础 input 费率 × 2 计费）</span>
                <SliderValue />
              </div>
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb aria-label="Anthropic 1 小时缓存写入量" />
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
                  <MeterLabel class="pi-lab-label">计费总输入相对 272,000 悬崖阈值</MeterLabel>
                  <MeterValue class="oc-mono-val">
                    {{ costBreakdown.totalInputTokens.toLocaleString() }} / 272,000
                    {{ costBreakdown.tierTriggered ? '（已跨过阶梯悬崖！）' : '' }}
                  </MeterValue>
                </div>
                <MeterTrack>
                  <MeterIndicator />
                </MeterTrack>
              </Meter>
              <div class="oc-cliff-axis">
                <span>0</span>
                <span class="oc-cliff-mark">▲ 272,000 阶梯阈值 (inputTokens &gt; 272,000)</span>
                <span>300k</span>
              </div>
            </div>
          </div>

          <div class="pi-lab-grid-2">
            <div class="pi-lab-card">
              <h4>单次请求逐项计费明细</h4>
              <table class="oc-table">
                <thead>
                  <tr>
                    <th>项</th>
                    <th>Token</th>
                    <th>费率 ($/1M)</th>
                    <th>金额</th>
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
                      <small v-if="costBreakdown.longWrite > 0">(含 1h {{ costBreakdown.longWrite.toLocaleString() }})</small>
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
              <h4>TOTAL COST · 阶梯重定价冲击</h4>
              <div class="oc-total-num" :class="{ 'is-cliff': costBreakdown.tierTriggered }">
                {{ fmtUsd(costBreakdown.totalCost) }}
              </div>
              <div class="oc-chip-row">
                <span class="pi-chip" :class="costBreakdown.tierTriggered ? 'rose' : 'teal'">
                  {{
                    costBreakdown.isGpt
                      ? costBreakdown.tierTriggered
                        ? '高阶梯生效（整单含 output 重定价）'
                        : '基础阶梯生效（≤ 272,000）'
                      : '无阶梯阈值（关注 1h 缓存 2× input）'
                  }}
                </span>
                <span v-if="costBreakdown.isGpt && costBreakdown.tierTriggered" class="pi-chip amber">
                  相对 $0.490000 ≈ {{ costBreakdown.ratioVsCliff.toFixed(2) }}×
                </span>
              </div>
              <pre class="pi-code-mini oc-mt">原书实测对照（ai/models.ts:1198）：
gpt-5.5 @ 272,000 → $0.490000
gpt-5.5 @ 272,001 → $0.965010（+1 token ≈ 2×）
opus-5-5 5m 缓存  → $0.148000
opus-5-5 1h 缓存  → $0.208000（cacheWrite $0.10→$0.16）</pre>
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
              已跨越 272,000 悬崖！calculateCost() 按 input + cacheRead + cacheWrite 的总和判定阶梯，一旦严格大于 272,000，新阶梯会为整次请求的每一部分重新定价——不仅 input 翻倍 ($5→$10)、cacheRead 翻倍 ($0.5→$1)，连 1,000 个 output token 也从 $30/M 涨到 $45/M。
            </template>
            <template v-else-if="costBreakdown.isGpt">
              当前总输入 {{ costBreakdown.totalInputTokens.toLocaleString() }} ≤ 272,000，命中基础费率。点击「加 1 Token 跨过 272,001」即可观察仅增加 1 个新输入 token 如何令总账单从 $0.490000 跃升至 $0.965010。
            </template>
            <template v-else>
              claude-opus-5-5 没有 272k 阶梯，但 1 小时缓存写入（cacheWrite1h）按基础 input 费率的 2 倍（$4 × 2 = $8/M）而非默认缓存写入费率（$5/M）计费：20,000 token 的写入费用从 $0.100000 升至 $0.160000。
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
