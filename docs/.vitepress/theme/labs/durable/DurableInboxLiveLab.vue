<script setup lang="ts">
import { computed, ref } from 'vue'
import { AnimatePresence, motion } from 'motion-v'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'

type QueueMode = 'one-at-a-time' | 'all'
type InboxKind = 'steer' | 'followUp' | 'write' | 'reset' | 'staleWrite'
type SubmissionStatus = 'queued' | 'placed' | 'done' | 'unanswered'

interface InboxItem {
  id: number
  kind: InboxKind
  label: string
  detail: string
  targetHead?: number
}

interface TranscriptEntry {
  id: number
  kind: 'pi.user' | 'pi.system' | 'pi.assistant' | 'pi.tool-result' | 'app.note' | 'pi.reset'
  summary: string
  head?: number
}

interface SubmissionRecord {
  id: number
  type: 'input' | 'write'
  modeLabel: string
  status: SubmissionStatus
  entryId?: number
  answerId?: number
  reason?: string
}

interface LiveState {
  run?: { taskId: number; inputs: number[] }
  generation?: { attempt: number }
  tools?: Array<{ callId: string; name: string; taskId: number; status: 'running' | 'done'; output: string }>
}

const queueMode = ref<QueueMode>('one-at-a-time')
const nextId = ref(16)
const nextSeq = ref(15)
const contextHead = ref(7)
const stranded = ref(false)
const handoffTrail = ref<string[]>(['gen #9 (inputs [8])'])
const lastBoundaryNote = ref(
  '当前处于工具调用中（pi.live.run 持有锁 taskId 9），D.6.2 预置的 followUp #13、steer #14、write #15 正在 pi.inbox 排队。',
)
const lastBoundaryTone = ref<'default' | 'teal' | 'amber' | 'rose'>('default')

const inbox = ref<InboxItem[]>([])
const live = ref<LiveState>({})
const transcript = ref<TranscriptEntry[]>([])
const submissions = ref<SubmissionRecord[]>([])

function initDefaultState() {
  queueMode.value = 'one-at-a-time'
  nextId.value = 16
  nextSeq.value = 15
  contextHead.value = 7
  stranded.value = false
  handoffTrail.value = ['gen #9 (inputs [8])']
  inbox.value = [
    { id: 13, kind: 'followUp', label: 'followUp #13', detail: '"A follow-up"' },
    { id: 14, kind: 'steer', label: 'steer #14', detail: '"A steer"' },
    { id: 15, kind: 'write', label: 'write #15', detail: 'app.note (无 head)' },
  ]
  live.value = {
    run: { taskId: 9, inputs: [8] },
    tools: [
      {
        callId: 'call-1',
        name: 'count',
        taskId: 12,
        status: 'running',
        output: '1\\n2\\n3\\n',
      },
    ],
  }
  transcript.value = [
    { id: 7, kind: 'pi.user', summary: '"Count to 3."' },
    { id: 10, kind: 'pi.system', summary: 'preamble + count tool' },
    { id: 11, kind: 'pi.assistant', summary: 'toolUse: count { n: 3 }' },
  ]
  submissions.value = [
    { id: 8, type: 'input', modeLabel: 'initial', status: 'placed', entryId: 7 },
    { id: 13, type: 'input', modeLabel: 'followUp', status: 'queued' },
    { id: 14, type: 'input', modeLabel: 'steer', status: 'queued' },
    { id: 15, type: 'write', modeLabel: 'write', status: 'queued' },
  ]
  lastBoundaryNote.value =
    '当前处于工具调用中（pi.live.run 持有锁 taskId 9），预置了 D.6.2 的三条排队项：followUp #13、steer #14、write #15。点击「推进到 postTools 边界」观察排空顺序与无释放交接。'
  lastBoundaryTone.value = 'default'
}

initDefaultState()

function mintId() {
  const id = nextId.value
  nextId.value += 1
  return id
}

function updateSubmission(id: number, patch: Partial<SubmissionRecord>) {
  const found = submissions.value.find((s) => s.id === id)
  if (found) Object.assign(found, patch)
}

function isWriteKind(kind: InboxKind) {
  return kind === 'write' || kind === 'reset' || kind === 'staleWrite'
}

function drainWrites(items: InboxItem[]): {
  remaining: InboxItem[]
  appended: string[]
  staleIds: number[]
  sawReset: boolean
} {
  const remaining: InboxItem[] = []
  const appended: string[] = []
  const staleIds: number[] = []
  let sawReset = false

  for (const item of items) {
    if (!isWriteKind(item.kind)) {
      remaining.push(item)
      continue
    }
    if (item.kind === 'staleWrite') {
      const target = item.targetHead ?? Math.max(1, contextHead.value - 2)
      if (target < contextHead.value) {
        updateSubmission(item.id, { status: 'unanswered', reason: 'stale' })
        staleIds.push(item.id)
        continue
      }
    }
    const entryId = mintId()
    if (item.kind === 'reset') {
      sawReset = true
      contextHead.value = entryId
      transcript.value.push({
        id: entryId,
        kind: 'pi.reset',
        summary: `head: "self" (#${entryId})`,
        head: entryId,
      })
      updateSubmission(item.id, { status: 'done', entryId })
      appended.push(`#${entryId} pi.reset (head→#${entryId})`)
    } else {
      transcript.value.push({
        id: entryId,
        kind: 'app.note',
        summary: item.detail,
      })
      updateSubmission(item.id, { status: 'done', entryId })
      appended.push(`#${entryId} app.note`)
    }
  }

  return { remaining, appended, staleIds, sawReset }
}

function drainInputs(
  items: InboxItem[],
  allowFollowUp: boolean,
): { remaining: InboxItem[]; placedIds: number[]; appended: string[] } {
  const takeAll = queueMode.value === 'all'
  const remaining: InboxItem[] = []
  const placedIds: number[] = []
  const appended: string[] = []
  let steerTaken = false
  let followTaken = false

  for (const item of items) {
    const canTakeSteer = item.kind === 'steer' && (takeAll || !steerTaken)
    const canTakeFollow = allowFollowUp && item.kind === 'followUp' && (takeAll || !followTaken)
    if (canTakeSteer || canTakeFollow) {
      if (item.kind === 'steer') steerTaken = true
      if (item.kind === 'followUp') followTaken = true
      const entryId = mintId()
      transcript.value.push({
        id: entryId,
        kind: 'pi.user',
        summary: `${item.detail} (${item.kind})`,
      })
      updateSubmission(item.id, { status: 'placed', entryId })
      placedIds.push(item.id)
      appended.push(`#${entryId} pi.user (sub ${item.id})`)
    } else {
      remaining.push(item)
    }
  }

  return { remaining, placedIds, appended }
}

function runFinalOnIdle(triggerLabel: string) {
  const seq = ++nextSeq.value
  const writeRes = drainWrites(inbox.value)
  const inputRes = drainInputs(writeRes.remaining, true)
  inbox.value = inputRes.remaining
  stranded.value = false

  if (inputRes.placedIds.length > 0) {
    const newGenId = mintId()
    live.value = {
      run: { taskId: newGenId, inputs: [...inputRes.placedIds] },
      generation: { attempt: 1 },
    }
    handoffTrail.value.push(`new run gen #${newGenId} (inputs [${inputRes.placedIds.join(', ')}])`)
    lastBoundaryNote.value = `seq ${seq}：向滞留队列的空闲对话提交「${triggerLabel}」，新项排在原滞留项之后并立即执行 final 边界，较早的队列项 [${inputRes.placedIds.join(', ')}] 先启动新运行 gen #${newGenId}。`
    lastBoundaryTone.value = 'teal'
  } else {
    live.value = {}
    lastBoundaryNote.value = `seq ${seq}：空闲对话立即执行 final 边界处理写入${writeRes.staleIds.length ? `（过时 head #${writeRes.staleIds.join(', #')} 结算为 unanswered: stale）` : ''}，对话保持空闲。`
    lastBoundaryTone.value = writeRes.staleIds.length ? 'rose' : 'teal'
  }
}

function enqueue(kind: InboxKind) {
  const subId = mintId()
  const isBusy = Boolean(live.value.run)
  const hasQueued = inbox.value.length > 0

  const meta: Record<InboxKind, { type: 'input' | 'write'; label: string; detail: string; modeLabel: string }> = {
    steer: { type: 'input', label: `steer #${subId}`, detail: `"补充纠偏 #${subId}"`, modeLabel: 'steer' },
    followUp: { type: 'input', label: `followUp #${subId}`, detail: `"下一轮追问 #${subId}"`, modeLabel: 'followUp' },
    write: { type: 'write', label: `write #${subId}`, detail: `app.note #${subId}`, modeLabel: 'write' },
    reset: { type: 'write', label: `reset #${subId}`, detail: 'pi.reset (head: "self")', modeLabel: 'reset' },
    staleWrite: {
      type: 'write',
      label: `过时 write #${subId}`,
      detail: `head: ${Math.max(1, contextHead.value - 2)} (< 当前 head #${contextHead.value})`,
      modeLabel: 'stale write',
    },
  }

  const info = meta[kind]
  submissions.value.push({
    id: subId,
    type: info.type,
    modeLabel: info.modeLabel,
    status: 'queued',
  })

  if (!isBusy && !hasQueued) {
    if (kind === 'staleWrite') {
      updateSubmission(subId, { status: 'unanswered', reason: 'stale' })
      lastBoundaryNote.value = `对话空闲时提交过时 head write #${subId}（head ${Math.max(1, contextHead.value - 2)} < 当前起点 #${contextHead.value}），直接以 unanswered (stale) 结算，未写入对话记录。`
      lastBoundaryTone.value = 'rose'
      return
    }
    if (kind === 'write' || kind === 'reset') {
      const entryId = mintId()
      if (kind === 'reset') {
        contextHead.value = entryId
        transcript.value.push({ id: entryId, kind: 'pi.reset', summary: `head: "self" (#${entryId})`, head: entryId })
      } else {
        transcript.value.push({ id: entryId, kind: 'app.note', summary: info.detail })
      }
      updateSubmission(subId, { status: 'done', entryId })
      lastBoundaryNote.value = `对话空闲且收件箱为空：${info.label} 直接追加条目 #${entryId} 并结算为 done，不启动运行。`
      lastBoundaryTone.value = 'teal'
      return
    }
    const entryId = mintId()
    const genId = mintId()
    transcript.value.push({ id: entryId, kind: 'pi.user', summary: info.detail })
    updateSubmission(subId, { status: 'placed', entryId })
    live.value = {
      run: { taskId: genId, inputs: [subId] },
      tools: [{ callId: `call-${genId}`, name: 'count', taskId: mintId(), status: 'running', output: '1\\n2\\n' }],
    }
    handoffTrail.value.push(`new run gen #${genId} (inputs [${subId}])`)
    lastBoundaryNote.value = `对话空闲且收件箱为空：输入 #${subId} 立即放入 (#${entryId}) 并加锁启动新运行 gen #${genId}。`
    lastBoundaryTone.value = 'teal'
    return
  }

  inbox.value.push({
    id: subId,
    kind,
    label: info.label,
    detail: info.detail,
    targetHead: kind === 'staleWrite' ? Math.max(1, contextHead.value - 2) : undefined,
  })

  if (!isBusy && hasQueued) {
    runFinalOnIdle(info.label)
  } else {
    lastBoundaryNote.value = `对话忙碌（pi.live.run.taskId = ${live.value.run?.taskId}）：${info.label} 原子写入并进入 pi.inbox 排队（queued）。`
    lastBoundaryTone.value = 'default'
  }
}

function advancePostTools() {
  if (!live.value.run) {
    lastBoundaryNote.value = '当前无活跃运行（pi.live 为空），无法执行 postTools 边界。可先入队输入启动新运行。'
    lastBoundaryTone.value = 'amber'
    return
  }
  const seq = ++nextSeq.value
  const currentRun = live.value.run
  const toolResEntryId = mintId()
  transcript.value.push({
    id: toolResEntryId,
    kind: 'pi.tool-result',
    summary: `count 结果已提交（工具轮结束）`,
  })

  const writeRes = drainWrites(inbox.value)

  if (writeRes.sawReset) {
    for (const inputId of currentRun.inputs) {
      updateSubmission(inputId, { status: 'unanswered', reason: 'reset' })
    }
    const inputRes = drainInputs(writeRes.remaining, true)
    inbox.value = inputRes.remaining
    if (inputRes.placedIds.length > 0) {
      const nextGenId = mintId()
      live.value = {
        run: { taskId: nextGenId, inputs: [...inputRes.placedIds] },
        generation: { attempt: 1 },
      }
      handoffTrail.value.push(`reset→final 新运行 gen #${nextGenId} (inputs [${inputRes.placedIds.join(', ')}])`)
      lastBoundaryNote.value = `seq ${seq}：postTools 边界收到排队 reset，自动转为 final 边界！原输入 [${currentRun.inputs.join(', ')}] 结算为 unanswered (reset)，并在新上下文启动 gen #${nextGenId} 回答 [${inputRes.placedIds.join(', ')}]。`
    } else {
      live.value = {}
      handoffTrail.value.push('reset→final 锁释放（空闲）')
      lastBoundaryNote.value = `seq ${seq}：postTools 边界收到排队 reset，自动转为 final 边界！原输入 [${currentRun.inputs.join(', ')}] 结算为 unanswered (reset)，无待处理输入，释放 pi.live.run。`
    }
    lastBoundaryTone.value = 'amber'
    return
  }

  const steerRes = drainInputs(writeRes.remaining, false)
  inbox.value = steerRes.remaining
  const nextGenId = mintId()
  const mergedInputs = [...currentRun.inputs, ...steerRes.placedIds]

  live.value = {
    run: { taskId: nextGenId, inputs: mergedInputs },
    generation: { attempt: 1 },
  }
  handoffTrail.value.push(`交接 gen #${currentRun.taskId} → #${nextGenId} (inputs [${mergedInputs.join(', ')}])`)

  const parts: string[] = []
  if (writeRes.appended.length) parts.push(`先写入 ${writeRes.appended.join('、')}`)
  if (writeRes.staleIds.length) parts.push(`过时 write #${writeRes.staleIds.join(', #')} 结算为 stale`)
  if (steerRes.appended.length) parts.push(`再接入 steer：${steerRes.appended.join('、')}`)
  if (!parts.length) parts.push('收件箱无 write/steer 可排空')
  const keptFollows = inbox.value.filter((i) => i.kind === 'followUp').length

  lastBoundaryNote.value = `seq ${seq}（postTools 边界，模式 ${queueMode.value}）：${parts.join('；')}。pi.live.run 锁直接交接给 gen #${nextGenId}（绝不释放），inputs 合并为 [${mergedInputs.join(', ')}]。${keptFollows ? `仍有 ${keptFollows} 条 followUp 留在收件箱等待 final。` : ''}`
  lastBoundaryTone.value = 'teal'
}

function advanceFinal() {
  if (!live.value.run) {
    lastBoundaryNote.value = '当前无活跃运行（pi.live 为空），无法执行 final 边界。'
    lastBoundaryTone.value = 'amber'
    return
  }
  const seq = ++nextSeq.value
  const currentRun = live.value.run
  const answerId = mintId()
  transcript.value.push({
    id: answerId,
    kind: 'pi.assistant',
    summary: `最终回答 #${answerId}（结算 inputs [${currentRun.inputs.join(', ')}]）`,
  })
  for (const inputId of currentRun.inputs) {
    updateSubmission(inputId, { status: 'done', answerId })
  }

  const writeRes = drainWrites(inbox.value)
  const inputRes = drainInputs(writeRes.remaining, true)
  inbox.value = inputRes.remaining
  stranded.value = false

  if (inputRes.placedIds.length > 0) {
    const nextGenId = mintId()
    live.value = {
      run: { taskId: nextGenId, inputs: [...inputRes.placedIds] },
      tools: [
        {
          callId: `call-${nextGenId}`,
          name: 'read',
          taskId: mintId(),
          status: 'running',
          output: 'reading...',
        },
      ],
    }
    handoffTrail.value.push(`回答 #${answerId} → 新运行 gen #${nextGenId} (inputs [${inputRes.placedIds.join(', ')}])`)
    lastBoundaryNote.value = `seq ${seq}（final 边界，模式 ${queueMode.value}）：回答 #${answerId} 结算旧输入 [${currentRun.inputs.join(', ')}] 为 done；同一次提交排空 write 与排队的 [${inputRes.placedIds.join(', ')}]，直接启动新运行 gen #${nextGenId}。`
    lastBoundaryTone.value = 'teal'
  } else {
    live.value = {}
    handoffTrail.value.push(`回答 #${answerId} → 清除 pi.live（空闲）`)
    lastBoundaryNote.value = `seq ${seq}（final 边界）：回答 #${answerId} 结算 [${currentRun.inputs.join(', ')}] 为 done；无排队用户消息，清除 run / generation / tools，pi.live 回到 {}。`
    lastBoundaryTone.value = 'teal'
  }
}

function failCurrentRun() {
  if (!live.value.run) {
    lastBoundaryNote.value = '当前没有正在进行的运行可供失败/中止。'
    lastBoundaryTone.value = 'amber'
    return
  }
  const seq = ++nextSeq.value
  const currentRun = live.value.run
  for (const inputId of currentRun.inputs) {
    updateSubmission(inputId, { status: 'unanswered', reason: 'model_error' })
  }
  live.value = {}
  const hasRemainingFollowUp = inbox.value.some((i) => i.kind === 'followUp')
  stranded.value = inbox.value.length > 0
  handoffTrail.value.push(`运行 #${currentRun.taskId} 失败/中止 → 释放锁（不执行 final）`)
  lastBoundaryNote.value = `seq ${seq}：运行失败/中止！当前输入 [${currentRun.inputs.join(', ')}] 结算为 unanswered (model_error) 并清空 pi.live；因不执行 final 边界，${hasRemainingFollowUp ? '排队的 followUp 滞留（stranded）在 pi.inbox 中，其 wait() 永不完成，直到另有提交或显式撤回！' : '收件箱保持原样。'}`
  lastBoundaryTone.value = 'rose'
}

function chipToneForKind(kind: InboxKind) {
  if (kind === 'write') return 'teal'
  if (kind === 'steer') return 'amber'
  if (kind === 'followUp') return 'violet'
  if (kind === 'reset') return 'plum'
  return 'rose'
}

function statusChipTone(status: SubmissionStatus) {
  if (status === 'done') return 'forest'
  if (status === 'placed') return 'blue'
  if (status === 'queued') return 'violet'
  return 'rose'
}

function setQueueMode(next: string | null) {
  if (next === 'one-at-a-time' || next === 'all') queueMode.value = next
}

const isBusy = computed(() => Boolean(live.value.run))
const liveJson = computed(() => JSON.stringify(live.value, null, 2))
const recentEntries = computed(() => transcript.value.slice(-6))
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <div class="control-row">
        <span class="pi-lab-label">入队提交</span>
        <Toolbar aria-label="收件箱提交入队操作栏">
          <ToolbarButton @click="enqueue('steer')">入队 steer</ToolbarButton>
          <ToolbarButton @click="enqueue('followUp')">入队 followUp</ToolbarButton>
          <ToolbarButton @click="enqueue('write')">入队 write</ToolbarButton>
          <ToolbarButton @click="enqueue('reset')">入队 reset</ToolbarButton>
          <ToolbarButton @click="enqueue('staleWrite')">入队过时 head write</ToolbarButton>
        </Toolbar>
      </div>

      <div class="control-row">
        <span class="pi-lab-label">队列模式</span>
        <SegmentedControl
          :value="queueMode"
          aria-label="引导与后续消息排空模式"
          @value-change="setQueueMode"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="one-at-a-time">逐条排空 (one-at-a-time)</SegmentedControlItem>
          <SegmentedControlItem value="all">全部排空 (all)</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="control-row">
        <span class="pi-lab-label">边界推进</span>
        <Toolbar aria-label="运行边界与故障推进操作栏">
          <ToolbarButton data-variant="solid" :disabled="!isBusy" @click="advancePostTools">
            推进到 postTools 边界
          </ToolbarButton>
          <ToolbarButton :disabled="!isBusy" @click="advanceFinal">
            推进到 final 边界
          </ToolbarButton>
          <ToolbarButton data-variant="danger" :disabled="!isBusy" @click="failCurrentRun">
            模拟运行失败/中止
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton @click="initDefaultState">重置收件箱实验</ToolbarButton>
        </Toolbar>
      </div>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>PI.INBOX 持久化队列（{{ inbox.length }} 项）</h4>
          <span v-if="stranded" class="pi-chip rose">滞留 stranded · wait() 挂起</span>
          <span v-else class="pi-chip violet">按提交序排队</span>
        </div>

        <div class="inbox-list">
          <AnimatePresence mode="popLayout">
            <motion.div
              v-for="item in inbox"
              :key="item.id"
              layout
              :initial="{ opacity: 0, y: -6 }"
              :animate="{ opacity: 1, y: 0 }"
              :exit="{ opacity: 0, x: 18 }"
              :transition="{ duration: 0.2 }"
              class="inbox-item"
              :class="{ 'is-stranded': stranded && item.kind === 'followUp' }"
            >
              <div class="inbox-item-top">
                <span class="pi-chip" :class="chipToneForKind(item.kind)">{{ item.kind }}</span>
                <strong class="mono-id">sub #{{ item.id }}</strong>
                <span v-if="stranded && item.kind === 'followUp'" class="pi-chip rose">滞留</span>
              </div>
              <div class="inbox-item-detail">{{ item.detail }}</div>
            </motion.div>
          </AnimatePresence>
          <div v-if="inbox.length === 0" class="empty-hint">
            pi.inbox.items = []（当前无排队提交）
          </div>
        </div>

        <div class="boundary-rules-mini">
          <span class="pi-chip teal">write：两边界均最先全量排空</span>
          <span class="pi-chip amber">steer：postTools & final 接入</span>
          <span class="pi-chip violet">followUp：仅 final 接入</span>
        </div>
      </section>

      <section class="pi-lab-card">
        <div class="card-head">
          <h4>PI.LIVE 实时文档（忙碌锁判据）</h4>
          <span class="pi-chip" :class="isBusy ? 'amber' : 'forest'">
            {{ isBusy ? `BUSY · run.taskId = ${live.run?.taskId}` : 'IDLE · pi.live = {}' }}
          </span>
        </div>

        <pre class="pi-code-mini">{{ liveJson }}</pre>

        <div class="trail-box">
          <span class="pi-lab-label">锁交接轨迹（不释放）</span>
          <div class="trail-chips">
            <span v-for="(step, idx) in handoffTrail.slice(-4)" :key="`${idx}-${step}`" class="pi-chip blue">
              {{ step }}
            </span>
          </div>
        </div>
      </section>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>对话记录尾部（当前 head = #{{ contextHead }}）</h4>
          <span class="pi-chip gray">seq {{ nextSeq }}</span>
        </div>
        <div class="entry-strip">
          <div
            v-for="entry in recentEntries"
            :key="entry.id"
            class="entry-row"
            :class="{ 'is-head': entry.id === contextHead }"
          >
            <span class="pi-chip" :class="entry.kind === 'pi.reset' ? 'plum' : entry.kind === 'app.note' ? 'teal' : 'blue'">
              #{{ entry.id }} {{ entry.kind }}
            </span>
            <span class="entry-summary">{{ entry.summary }}</span>
          </div>
        </div>
      </section>

      <section class="pi-lab-card">
        <h4>SUBMISSION 结算表</h4>
        <div class="sub-list">
          <div v-for="sub in submissions.slice(-6)" :key="sub.id" class="sub-row">
            <span class="mono-id">#{{ sub.id }}</span>
            <span class="sub-mode">{{ sub.modeLabel }}</span>
            <span class="pi-chip" :class="statusChipTone(sub.status)">
              {{ sub.status }}{{ sub.reason ? `: ${sub.reason}` : '' }}
            </span>
            <span class="sub-ref">
              <template v-if="sub.entryId">entry #{{ sub.entryId }}</template>
              <template v-if="sub.answerId"> · ans #{{ sub.answerId }}</template>
            </span>
          </div>
        </div>
      </section>
    </div>

    <div
      class="pi-lab-invariant"
      :class="{
        'tone-teal': lastBoundaryTone === 'teal',
        'tone-amber': lastBoundaryTone === 'amber',
        'tone-rose': lastBoundaryTone === 'rose',
      }"
    >
      {{ lastBoundaryNote }}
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
.inbox-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 112px;
}
.inbox-item {
  padding: 7px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}
.inbox-item.is-stranded {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}
.inbox-item-top {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.inbox-item-detail {
  margin-top: 4px;
  font: 400 12px/1.45 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
.mono-id {
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}
.empty-hint {
  padding: 18px 10px;
  text-align: center;
  border: 1px dashed var(--ui-border);
  font: 400 12px/1.4 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
.boundary-rules-mini {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
}
.trail-box {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.trail-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.entry-strip,
.sub-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.entry-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 6px;
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 12px;
}
.entry-row.is-head {
  border-left: 3px solid var(--pi-plum-border);
}
.entry-summary {
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}
.sub-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 4px 6px;
  border-bottom: 1px solid var(--ui-muted);
  font-size: 12px;
}
.sub-mode {
  font: 500 11.5px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
  min-width: 62px;
}
.sub-ref {
  font: 400 11.5px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
</style>
