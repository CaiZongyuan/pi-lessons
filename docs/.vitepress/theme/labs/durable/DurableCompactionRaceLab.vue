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

type TabKey = 'thresholds' | 'race'
type FinishOrder = 'a-first' | 'b-first'
type CutRelation = 'a-gt-b' | 'a-le-b'

interface StripMsg {
  id: number
  kind: 'user' | 'assistant' | 'toolResult'
  tag: string
  tokens: number
}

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

const zone = computed<'normal' | 'background' | 'blocking' | 'overflow'>(() => {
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
      <TabsList aria-label="压缩机制实验视图切换">
        <TabsTab value="thresholds">双阈值与切点对齐</TabsTab>
        <TabsTab value="race">并发压缩 stale 竞态</TabsTab>
      </TabsList>

      <TabsPanel value="thresholds">
        <div class="pi-lab">
          <div class="pi-lab-controls">
            <span class="pi-lab-label">快速场景</span>
            <Toolbar aria-label="压缩阈值参数预设栏">
              <ToolbarButton @click="applyExample25">示例 25 参数 (3000 窗口)</ToolbarButton>
              <ToolbarButton data-variant="danger" @click="applySmallWindowTrap">
                小窗口 keepRecent 溢出陷阱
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
                  <MeterLabel>估算请求长度与压缩区间</MeterLabel>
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
                      {{
                        zone === 'normal'
                          ? '正常（不压缩）'
                          : zone === 'background'
                            ? '后台压缩区间（发请求 + 后台 write）'
                            : zone === 'blocking'
                              ? '阻塞压缩区间（先压缩再重算）'
                              : '已超窗口（overflow · 最多补救 1 次）'
                      }}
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
                后台界线：{{ backgroundThreshold === null ? '已关闭 (backgroundTokens=0)' : `${backgroundThreshold} tok` }}
              </span>
              <span class="pi-chip rose">
                阻塞界线（window − reserve）：{{ blockingThreshold }} tok
              </span>
              <span class="pi-chip blue">
                keepRecentTokens：{{ keepRecentTokens }} tok
              </span>
            </div>
          </div>

          <div class="pi-lab-grid-2">
            <div class="pi-lab-card sliders-box">
              <h4>TOKEN 预算滑块（SETTINGS.COMPACTION）</h4>

              <div class="slider-field">
                <div class="slider-row-head">
                  <span class="pi-lab-label">contextWindow（上下文窗口）</span>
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
                      <SliderThumb aria-label="调整 contextWindow 上下文窗口" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </div>

              <div class="slider-field">
                <div class="slider-row-head">
                  <span class="pi-lab-label">reserveTokens（阻塞预留）</span>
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
                      <SliderThumb aria-label="调整 reserveTokens 阻塞预留" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </div>

              <div class="slider-field">
                <div class="slider-row-head">
                  <span class="pi-lab-label">backgroundTokens（后台提前量，0 关闭）</span>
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
                      <SliderThumb aria-label="调整 backgroundTokens 后台提前量" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </div>

              <div class="slider-field">
                <div class="slider-row-head">
                  <span class="pi-lab-label">keepRecentTokens（保留尾部预算）</span>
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
                      <SliderThumb aria-label="调整 keepRecentTokens 保留最近 token" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </div>

              <div class="slider-field">
                <div class="slider-row-head">
                  <span class="pi-lab-label">当前估算请求 Token 数</span>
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
                      <SliderThumb aria-label="调整当前估算请求 token 数" />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </div>
            </div>

            <div class="pi-lab-card">
              <div class="card-head">
                <h4>切点对齐条（总计 {{ totalStripTokens }} TOK）</h4>
                <span v-if="cutAnalysis.snappedOffTool" class="pi-chip amber">已从 toolResult 前移对齐</span>
                <span v-else-if="!cutAnalysis.compacts" class="pi-chip gray">免压缩（全量保留）</span>
                <span v-else class="pi-chip teal">切点落在合法消息</span>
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
                    禁落 toolResult
                  </span>
                  <span v-if="cutAnalysis.compacts && idx === cutAnalysis.snappedIndex" class="pi-chip plum">
                    head 起点
                  </span>
                </div>
              </div>

              <div class="cut-stats">
                <span class="pi-chip plum">
                  实际保留：{{ cutAnalysis.keptTokens }} tok（目标 {{ keepRecentTokens }} tok）
                </span>
                <span class="pi-chip blue">
                  摘要 head：{{ cutAnalysis.compacts ? `#${MESSAGES[cutAnalysis.snappedIndex].id}` : '无（不压缩）' }}
                </span>
              </div>

              <div v-if="smallWindowOverflowRisk" class="pi-lab-invariant tone-rose" style="margin-top: 10px">
                小窗口警告：keepRecentTokens ({{ keepRecentTokens }}) ≥ 阻塞界线 ({{ blockingThreshold }})！压缩几乎无法缩减前缀，极易在未缩容前或二次请求时直接触发 overflow → model_error。
              </div>
              <div v-else class="pi-lab-invariant tone-teal" style="margin-top: 10px">
                从最新条目向前累加至 {{ keepRecentTokens }} tok；若原始切点落在 toolResult 上，必向后（较新方向）移到下一条 user/assistant 消息，保证保留区不含孤立 toolResult（最终保留可少于 {{ keepRecentTokens }} tok）。
              </div>
            </div>
          </div>
        </div>
      </TabsPanel>

      <TabsPanel value="race">
        <div class="pi-lab">
          <div class="pi-lab-controls">
            <div class="control-row">
              <span class="pi-lab-label">完成顺序</span>
              <SegmentedControl
                :value="finishOrder"
                aria-label="并发压缩完成先后顺序"
                @value-change="setFinishOrder"
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="a-first">A 先完成，B 后完成</SegmentedControlItem>
                <SegmentedControlItem value="b-first">B 先完成，A 后完成</SegmentedControlItem>
              </SegmentedControl>
            </div>

            <div class="control-row">
              <span class="pi-lab-label">切点关系</span>
              <SegmentedControl
                :value="cutRelation"
                aria-label="并发压缩 A 与 B 的切点大小关系"
                @value-change="setCutRelation"
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="a-gt-b">A 切点 150 &gt; B 切点 70</SegmentedControlItem>
                <SegmentedControlItem value="a-le-b">A 切点 60 ≤ B 切点 70</SegmentedControlItem>
              </SegmentedControl>
            </div>
          </div>

          <div class="pi-lab-card">
            <h4>对话记录 ID 轴（#1 … #60 … #70 … #100 … #150）</h4>
            <div class="ruler-axis">
              <span class="pi-chip gray">#1</span>
              <span class="pi-chip" :class="headA === 60 ? 'plum' : 'gray'">#60</span>
              <span class="pi-chip amber">#70 (B 切点)</span>
              <span class="pi-chip gray">#100 (B 采样尾)</span>
              <span class="pi-chip" :class="headA === 150 ? 'plum' : 'gray'">#150 (A 切点)</span>
            </div>

            <div class="race-lanes">
              <div class="race-lane">
                <div class="lane-meta">
                  <strong>1. 先落地：{{ raceResult.first.name }}</strong>
                  <span class="pi-chip forest">{{ raceResult.firstStatus }} · head = #{{ raceResult.first.head }}</span>
                </div>
                <div class="lane-bar-track">
                  <div
                    class="lane-bar bar-first"
                    :style="{ width: `${Math.round((raceResult.first.head / 150) * 100)}%` }"
                  >
                    替换 #1..#{{ raceResult.first.head - 1 }} → 确立新起点 #{{ raceResult.first.head }}
                  </div>
                </div>
              </div>

              <div class="race-lane">
                <div class="lane-meta">
                  <strong>2. 后到达：{{ raceResult.second.name }}</strong>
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
                        ? `不回退起点 → 放入并推进 head 至 #${raceResult.second.head}`
                        : `早于当前起点 #${raceResult.first.head} → 判为 stale 丢弃`
                    }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="pi-lab-grid-2">
            <section class="pi-lab-card">
              <h4>最终生效上下文起点</h4>
              <div class="final-head-row">
                <span class="pi-chip teal">最终 head = #{{ raceResult.finalHead }}</span>
                <span class="pi-chip blue">
                  {{ raceResult.secondWins ? '两次摘要均成功写入，后者覆盖前者' : '后者以 unanswered (stale) 结算' }}
                </span>
              </div>
            </section>

            <section class="pi-lab-card">
              <h4>PI.USAGE 账单（两次均计费）</h4>
              <div class="billing-row">
                <span class="pi-chip plum">A 摘要调用：1,420 tok</span>
                <span class="pi-chip plum">B 摘要调用：1,180 tok</span>
                <span class="pi-chip rose">合计计入 pi.usage：{{ raceResult.totalBilled }} tok</span>
              </div>
            </section>
          </div>

          <div
            class="pi-lab-invariant"
            :class="raceResult.secondWins ? 'tone-teal' : 'tone-rose'"
          >
            压缩任务之间从不加锁协调；唯一裁决规则就是收件箱的单调 head 规则（新 head ≥ 当前 head 即 placed/done，否则 unanswered: stale）。无论谁成为 stale，两次摘要模型调用都已真实发生并全部计入 pi.usage。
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
