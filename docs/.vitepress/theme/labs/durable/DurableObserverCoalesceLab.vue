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

type ArchetypeKey = 'submit' | 'stream' | 'tool-out' | 'tool-done' | 'answer-handoff'

interface CommitArchetype {
  key: ArchetypeKey
  label: string
  storageWrites: string[]
  chordOps: string[]
  agentEvents: Array<{ stage: string; text: string; tone: string }>
}

interface EmittedFrame {
  seq: number
  archetype: ArchetypeKey
  title: string
  delivery: 'delivered' | 'in-flight' | 'buffered' | 'coalesced'
}

interface QueuedWatchFrame {
  seq: number
  replaced: boolean
  label: string
}

const ARCHETYPES: readonly CommitArchetype[] = [
  {
    key: 'submit',
    label: '帧 #1 · 用户输入并启动运行',
    storageWrites: [
      'entry: pi.user #7 ("Count to 3.")',
      'submission: #8 status="placed"',
      'doc.change: pi.live.run = { taskId: 9, inputs: [8] }',
    ],
    chordOps: [
      '["s", ["docs","pi.live","run"], {"taskId":9,"inputs":[8]}]',
      '["p", ["entries"], 0, 0, [{"kind":"pi.user","id":7}]]',
    ],
    agentEvents: [
      { stage: '2. entries', text: 'message_start → message_end (pi.user #7)', tone: 'blue' },
      { stage: '5. submissions', text: 'submission (#8 placed)', tone: 'violet' },
      { stage: '7. beginnings', text: 'run_start → turn_start', tone: 'forest' },
    ],
  },
  {
    key: 'stream',
    label: '帧 #6 · 流式部分内容增量',
    storageWrites: [
      'doc.change: pi.live.generation.message += thinking_delta + text_start',
    ],
    chordOps: [
      '["a", ["docs","pi.live","generation","message","content",0,"thinking"], "use the tool."]',
      '["p", ["docs","pi.live","generation","message","content"], 1, 0, [{"type":"text","text":""}]]',
    ],
    agentEvents: [
      { stage: '1. progress', text: 'message_update (changes: text_start, thinking_delta)', tone: 'indigo' },
    ],
  },
  {
    key: 'tool-out',
    label: '帧 #10 · 工具输出进度提交',
    storageWrites: [
      'doc.change: pi.live.tools[0].output += "2\\n"',
    ],
    chordOps: [
      '["a", ["docs","pi.live","tools",0,"output"], "2\\n"]',
    ],
    agentEvents: [
      { stage: '1. progress', text: 'tool_execution_update ({ output: { append: "2\\n" } })', tone: 'indigo' },
    ],
  },
  {
    key: 'tool-done',
    label: '帧 #14 · 工具完成与结果条目（D.8.3）',
    storageWrites: [
      'doc.change: pi.live.tools[0] status="done", entry=13, delete output/details',
      'entry: pi.tool-result #13',
      'task: #12 terminal · completed',
    ],
    chordOps: [
      '["s", ["docs","pi.live","tools",0,"status"], "done"]',
      '["s", ["docs","pi.live","tools",0,"entry"], 13]',
      '["d", ["docs","pi.live","tools",0,"output"]]',
      '["d", ["docs","pi.live","tools",0,"details"]]',
      '["p", ["entries"], 3, 0, [{"kind":"pi.tool-result","id":13}]]',
    ],
    agentEvents: [
      { stage: '2. entries', text: 'tool_execution_end → message_start → message_end (#13)', tone: 'teal' },
    ],
  },
  {
    key: 'answer-handoff',
    label: '帧 #20 · 回答结束并衔接 followUp 新运行（D.8.5）',
    storageWrites: [
      'entry: pi.assistant #21 (回答) + pi.user #22 (followUp)',
      'submission: #8 done, #13 placed',
      'doc.change: pi.inbox 排空, pi.usage 更新, pi.live.run → taskId 23',
    ],
    chordOps: [
      '["s", ["docs","pi.live","run"], {"taskId":23,"inputs":[13]}]',
      '["s", ["docs","pi.inbox","items"], []]',
      '["s", ["docs","pi.usage","models","faux/faux-1"], 218]',
      '["p", ["entries"], 4, 0, [entry21, entry22]]',
    ],
    agentEvents: [
      { stage: '2. entries', text: 'message_start/end (#21 回答) + message_start/end (#22 followUp)', tone: 'blue' },
      { stage: '4. ends', text: 'turn_end → run_end（先结束旧运行）', tone: 'amber' },
      { stage: '5. submissions', text: 'submission ×2（#8 done, #13 placed）', tone: 'violet' },
      { stage: '6. documents', text: 'inbox_update → usage_changed', tone: 'teal' },
      { stage: '7. beginnings', text: 'run_start → turn_start（再启动新运行）', tone: 'forest' },
    ],
  },
]

const selectItems: ListData = ARCHETYPES.map((a) => ({ value: a.key, label: a.label }))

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
  if (next && ARCHETYPES.some((a) => a.key === next)) {
    selectedArchetype.value = next as ArchetypeKey
  }
}

const logEntries = ref<EmittedFrame[]>([
  {
    seq: 1,
    archetype: 'submit',
    title: ARCHETYPES[0].label,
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
      title: ARCHETYPES[0].label,
      delivery: slowConsumer.value ? 'in-flight' : 'delivered',
    },
  ]
}

function emitCommits(count: number) {
  let latestArchetype = selectedArchetype.value
  for (let i = 0; i < count; i += 1) {
    committedSeq.value += 1
    const seq = committedSeq.value
    const arch = ARCHETYPES[(seq - 1) % ARCHETYPES.length]
    latestArchetype = arch.key

    if (!slowConsumer.value) {
      deliveredCount.value += 1
      logEntries.value.push({
        seq,
        archetype: arch.key,
        title: arch.label,
        delivery: 'delivered',
      })
      continue
    }

    if (inFlightSeq.value === null) {
      inFlightSeq.value = seq
      logEntries.value.push({
        seq,
        archetype: arch.key,
        title: arch.label,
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
        archetype: arch.key,
        title: `触发 >100 折叠 → [["r", V${seq}]]（覆盖前 ${discarded} 帧）`,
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
        archetype: arch.key,
        title: arch.label,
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

const currentArchetype = computed(
  () => ARCHETYPES.find((a) => a.key === selectedArchetype.value) ?? ARCHETYPES[4],
)

const hasReplacementFrame = computed(() => waitingQueue.value.some((f) => f.replaced))

const bufferMeterState = computed(() => {
  if (hasReplacementFrame.value || waitingQueue.value.length >= 90) return 'critical'
  if (waitingQueue.value.length >= 50) return 'suboptimal'
  return undefined
})

const previewBufferItems = computed(() => {
  const q = waitingQueue.value
  if (q.length <= 8) return q
  return [
    ...q.slice(0, 3),
    { seq: -1, replaced: false, label: `… 省略 ${q.length - 6} 帧 …` },
    ...q.slice(-3),
  ]
})
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <div class="control-row">
        <span class="pi-lab-label">提交发射</span>
        <Toolbar aria-label="观察器提交发射操作栏">
          <ToolbarButton data-variant="solid" @click="emitCommits(1)">+1 次提交</ToolbarButton>
          <ToolbarButton @click="emitCommits(50)">+50 突发提交</ToolbarButton>
          <ToolbarButton data-variant="danger" @click="emitCommits(101)">+101 突发提交</ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton :disabled="inFlightSeq === null && waitingQueue.length === 0" @click="consumeOneFrame">
            消费者完成当前 1 帧
          </ToolbarButton>
          <ToolbarButton @click="resetLab">清空观察器实验</ToolbarButton>
        </Toolbar>
      </div>

      <div class="control-row split-row">
        <label class="pi-field-inline">
          <Switch :checked="slowConsumer" @checked-change="handleSlowToggle">
            <SwitchThumb />
          </Switch>
          <span>慢消费者阻塞回调（模拟 listener Promise 未落定）</span>
        </label>

        <Select
          :items="selectItems"
          :value="selectedArchetype"
          @value-change="setSelectedArchetype"
        >
          <SelectLabel>检视提交切面</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="a in ARCHETYPES" :key="a.key" :value="a.key">
              {{ a.label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>提交串行队列（COMMIT LANE）</h4>
          <span class="pi-chip forest">● 始终畅通 · 永不等待监听</span>
        </div>
        <div class="lane-metrics">
          <span class="pi-chip teal">已落盘提交：seq {{ committedSeq }}</span>
          <span class="pi-chip blue">消费者已交付：{{ deliveredCount }} 帧</span>
          <span class="pi-chip" :class="droppedCount > 0 ? 'rose' : 'gray'">
            折叠跳过中间帧：{{ droppedCount }} 帧（折叠 {{ coalesceCount }} 次）
          </span>
        </div>
      </section>

      <section class="pi-lab-card">
        <Meter
          :value="waitingQueue.length"
          :min="0"
          :max="BUFFER_LIMIT"
          :data-state="bufferMeterState"
          :format="() => `${waitingQueue.length} / ${BUFFER_LIMIT} 帧`"
        >
          <div class="meter-head">
            <MeterLabel>watch() 未交付帧缓冲（上限 100 帧）</MeterLabel>
            <MeterValue />
          </div>
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>

        <div class="buffer-strip">
          <span v-if="inFlightSeq !== null" class="pi-chip indigo">
            在途交付 seq {{ inFlightSeq }}（永不替换）
          </span>
          <span v-else class="pi-chip gray">无在途回调</span>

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
        <h4>单次提交三视角对照（D.8.3 / D.8.5 · {{ currentArchetype.label }}）</h4>
        <span class="pi-chip indigo">固定批序：progress → entries → ends → submissions → docs → beginnings</span>
      </div>

      <div class="pi-lab-grid-3">
        <div class="col-pane">
          <span class="pi-lab-label">1. 存储写入 StorageWrite[]</span>
          <ul class="mini-list">
            <li v-for="w in currentArchetype.storageWrites" :key="w" class="mono-item">{{ w }}</li>
          </ul>
        </div>

        <div class="col-pane">
          <span class="pi-lab-label">2. Chord 视图操作（先文档，后条目）</span>
          <ul class="mini-list">
            <li v-for="op in currentArchetype.chordOps" :key="op" class="mono-item">{{ op }}</li>
          </ul>
        </div>

        <div class="col-pane">
          <span class="pi-lab-label">3. watchEvents() 固定批序</span>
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
        <h4>提交与帧交付实时流水（最近 {{ logEntries.length }} 条 · 自动贴底）</h4>
        <span class="pi-chip gray">超过 100 帧后缓冲坍缩为 [["r", newest]]</span>
      </div>

      <ScrollArea class="log-scroll" stick-to-end type="auto">
        <ScrollAreaViewport role="region" aria-label="观察器提交与折叠流水日志">
          <ScrollAreaContent>
            <div class="log-list">
              <div
                v-for="row in logEntries"
                :key="row.seq"
                class="log-row"
                :class="`delivery-${row.delivery}`"
              >
                <span class="mono-seq">seq {{ row.seq }}</span>
                <span class="log-title">{{ row.title }}</span>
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
                  {{
                    row.delivery === 'delivered'
                      ? '已交付'
                      : row.delivery === 'in-flight'
                        ? '在途回调中'
                        : row.delivery === 'buffered'
                          ? '缓冲排队'
                          : '已折叠跳过'
                  }}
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
        缓冲区已溢过 100 帧并触发折叠（共跳过 {{ droppedCount }} 个中间帧）：等待队列坍缩为单帧 [["r", V{{ committedSeq }}]]，但提交串行队列全程未受任何阻塞。这证明 watch() 是最终状态镜像，绝不是逐次落盘的审计日志！
      </template>
      <template v-else>
        watch() 最多缓存 100 个未交付帧且永不阻塞提交；正在交付的在途帧永不被替换。尝试开启慢消费者并点击「+101 突发提交」，观察缓冲区坍缩为 [["r", newest]]。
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
