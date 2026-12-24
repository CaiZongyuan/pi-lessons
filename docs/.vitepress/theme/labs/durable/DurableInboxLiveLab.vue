<script setup lang="ts">
import { computed, ref } from 'vue'
import { AnimatePresence, motion } from 'motion-v'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  DURABLE_INBOX_LIVE_LAB_COPY,
  type BoundaryNoteSpec,
  type HandoffStepSpec,
  type InboxDetailSpec,
  type InboxKind,
  type QueueMode,
  type SubmissionStatus,
  type TranscriptSummarySpec,
} from './DurableInboxLiveLab.i18n'

interface InboxItem {
  id: number
  kind: InboxKind
  detail: InboxDetailSpec
  targetHead?: number
}

interface TranscriptEntry {
  id: number
  kind: 'pi.user' | 'pi.system' | 'pi.assistant' | 'pi.tool-result' | 'app.note' | 'pi.reset'
  summary: TranscriptSummarySpec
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

interface HandoffTrailItem {
  id: number
  spec: HandoffStepSpec
}

interface LiveState {
  run?: { taskId: number; inputs: number[] }
  generation?: { attempt: number }
  tools?: Array<{ callId: string; name: string; taskId: number; status: 'running' | 'done'; output: string }>
}

const copy = useLocalizedCopy(DURABLE_INBOX_LIVE_LAB_COPY)

const queueMode = ref<QueueMode>('one-at-a-time')
const nextId = ref(16)
const nextSeq = ref(15)
const contextHead = ref(7)
const stranded = ref(false)
let nextTrailId = 1
const handoffTrail = ref<HandoffTrailItem[]>([])
const lastBoundarySpec = ref<BoundaryNoteSpec>({ kind: 'initial' })
const lastBoundaryTone = ref<'default' | 'teal' | 'amber' | 'rose'>('default')

const inbox = ref<InboxItem[]>([])
const live = ref<LiveState>({})
const transcript = ref<TranscriptEntry[]>([])
const submissions = ref<SubmissionRecord[]>([])

function pushTrail(spec: HandoffStepSpec) {
  handoffTrail.value.push({ id: nextTrailId++, spec })
}

function initDefaultState() {
  queueMode.value = 'one-at-a-time'
  nextId.value = 16
  nextSeq.value = 15
  contextHead.value = 7
  stranded.value = false
  nextTrailId = 1
  handoffTrail.value = [{ id: nextTrailId++, spec: { kind: 'initial', taskId: 9, inputs: [8] } }]
  inbox.value = [
    { id: 13, kind: 'followUp', detail: { kind: 'initialFollowUp' } },
    { id: 14, kind: 'steer', detail: { kind: 'initialSteer' } },
    { id: 15, kind: 'write', detail: { kind: 'initialWriteNoHead' } },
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
    { id: 7, kind: 'pi.user', summary: { kind: 'literal', text: '"Count to 3."' } },
    { id: 10, kind: 'pi.system', summary: { kind: 'literal', text: 'preamble + count tool' } },
    { id: 11, kind: 'pi.assistant', summary: { kind: 'literal', text: 'toolUse: count { n: 3 }' } },
  ]
  submissions.value = [
    { id: 8, type: 'input', modeLabel: 'initial', status: 'placed', entryId: 7 },
    { id: 13, type: 'input', modeLabel: 'followUp', status: 'queued' },
    { id: 14, type: 'input', modeLabel: 'steer', status: 'queued' },
    { id: 15, type: 'write', modeLabel: 'write', status: 'queued' },
  ]
  lastBoundarySpec.value = { kind: 'initial' }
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
        summary: { kind: 'resetSelf', entryId },
        head: entryId,
      })
      updateSubmission(item.id, { status: 'done', entryId })
      appended.push(`#${entryId} pi.reset (head→#${entryId})`)
    } else {
      transcript.value.push({
        id: entryId,
        kind: 'app.note',
        summary: { kind: 'inboxDetail', detail: item.detail },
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
        summary: { kind: 'inboxDetail', detail: item.detail, suffixKind: item.kind },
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

function runFinalOnIdle(triggerKind: InboxKind, triggerSubId: number) {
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
    pushTrail({ kind: 'newRun', genId: newGenId, inputs: [...inputRes.placedIds] })
    lastBoundarySpec.value = {
      kind: 'idleFinalNewRun',
      seq,
      triggerKind,
      triggerSubId,
      placedIds: [...inputRes.placedIds],
      newGenId,
    }
    lastBoundaryTone.value = 'teal'
  } else {
    live.value = {}
    lastBoundarySpec.value = {
      kind: 'idleFinalWritesOnly',
      seq,
      staleIds: [...writeRes.staleIds],
    }
    lastBoundaryTone.value = writeRes.staleIds.length ? 'rose' : 'teal'
  }
}

function enqueue(kind: InboxKind) {
  const subId = mintId()
  const isBusy = Boolean(live.value.run)
  const hasQueued = inbox.value.length > 0
  const targetHead = Math.max(1, contextHead.value - 2)
  const currentHead = contextHead.value

  const meta: Record<InboxKind, { type: 'input' | 'write'; detail: InboxDetailSpec; modeLabel: string }> = {
    steer: { type: 'input', detail: { kind: 'enqueuedSteer', subId }, modeLabel: 'steer' },
    followUp: { type: 'input', detail: { kind: 'enqueuedFollowUp', subId }, modeLabel: 'followUp' },
    write: { type: 'write', detail: { kind: 'enqueuedWrite', subId }, modeLabel: 'write' },
    reset: { type: 'write', detail: { kind: 'enqueuedReset' }, modeLabel: 'reset' },
    staleWrite: {
      type: 'write',
      detail: { kind: 'enqueuedStaleWrite', targetHead, currentHead },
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
      lastBoundarySpec.value = { kind: 'idleStaleWrite', subId, targetHead, currentHead }
      lastBoundaryTone.value = 'rose'
      return
    }
    if (kind === 'write' || kind === 'reset') {
      const entryId = mintId()
      if (kind === 'reset') {
        contextHead.value = entryId
        transcript.value.push({
          id: entryId,
          kind: 'pi.reset',
          summary: { kind: 'resetSelf', entryId },
          head: entryId,
        })
      } else {
        transcript.value.push({
          id: entryId,
          kind: 'app.note',
          summary: { kind: 'inboxDetail', detail: info.detail },
        })
      }
      updateSubmission(subId, { status: 'done', entryId })
      lastBoundarySpec.value = { kind: 'idleDirectWrite', subKind: kind, subId, entryId }
      lastBoundaryTone.value = 'teal'
      return
    }
    const entryId = mintId()
    const genId = mintId()
    transcript.value.push({
      id: entryId,
      kind: 'pi.user',
      summary: { kind: 'inboxDetail', detail: info.detail },
    })
    updateSubmission(subId, { status: 'placed', entryId })
    live.value = {
      run: { taskId: genId, inputs: [subId] },
      tools: [{ callId: `call-${genId}`, name: 'count', taskId: mintId(), status: 'running', output: '1\\n2\\n' }],
    }
    pushTrail({ kind: 'newRun', genId, inputs: [subId] })
    lastBoundarySpec.value = { kind: 'idleDirectInput', subId, entryId, genId }
    lastBoundaryTone.value = 'teal'
    return
  }

  inbox.value.push({
    id: subId,
    kind,
    detail: info.detail,
    targetHead: kind === 'staleWrite' ? targetHead : undefined,
  })

  if (!isBusy && hasQueued) {
    runFinalOnIdle(kind, subId)
  } else {
    lastBoundarySpec.value = { kind: 'busyQueued', taskId: live.value.run?.taskId, subKind: kind, subId }
    lastBoundaryTone.value = 'default'
  }
}

function advancePostTools() {
  if (!live.value.run) {
    lastBoundarySpec.value = { kind: 'noActiveRunPostTools' }
    lastBoundaryTone.value = 'amber'
    return
  }
  const seq = ++nextSeq.value
  const currentRun = live.value.run
  const toolResEntryId = mintId()
  transcript.value.push({
    id: toolResEntryId,
    kind: 'pi.tool-result',
    summary: { kind: 'toolResultCommitted' },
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
      pushTrail({ kind: 'resetFinalNewRun', genId: nextGenId, inputs: [...inputRes.placedIds] })
      lastBoundarySpec.value = {
        kind: 'postToolsResetNewRun',
        seq,
        oldInputs: [...currentRun.inputs],
        nextGenId,
        placedIds: [...inputRes.placedIds],
      }
    } else {
      live.value = {}
      pushTrail({ kind: 'resetFinalIdle' })
      lastBoundarySpec.value = {
        kind: 'postToolsResetIdle',
        seq,
        oldInputs: [...currentRun.inputs],
      }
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
  pushTrail({ kind: 'handoff', fromTaskId: currentRun.taskId, toGenId: nextGenId, inputs: mergedInputs })

  const keptFollows = inbox.value.filter((i) => i.kind === 'followUp').length
  lastBoundarySpec.value = {
    kind: 'postToolsHandoff',
    seq,
    queueMode: queueMode.value,
    appendedWrites: [...writeRes.appended],
    staleIds: [...writeRes.staleIds],
    appendedSteers: [...steerRes.appended],
    nextGenId,
    mergedInputs,
    keptFollows,
  }
  lastBoundaryTone.value = 'teal'
}

function advanceFinal() {
  if (!live.value.run) {
    lastBoundarySpec.value = { kind: 'noActiveRunFinal' }
    lastBoundaryTone.value = 'amber'
    return
  }
  const seq = ++nextSeq.value
  const currentRun = live.value.run
  const answerId = mintId()
  transcript.value.push({
    id: answerId,
    kind: 'pi.assistant',
    summary: { kind: 'finalAnswer', answerId, inputs: [...currentRun.inputs] },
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
    pushTrail({ kind: 'finalNewRun', answerId, genId: nextGenId, inputs: [...inputRes.placedIds] })
    lastBoundarySpec.value = {
      kind: 'finalNewRun',
      seq,
      queueMode: queueMode.value,
      answerId,
      oldInputs: [...currentRun.inputs],
      placedIds: [...inputRes.placedIds],
      nextGenId,
    }
    lastBoundaryTone.value = 'teal'
  } else {
    live.value = {}
    pushTrail({ kind: 'finalIdle', answerId })
    lastBoundarySpec.value = {
      kind: 'finalIdle',
      seq,
      answerId,
      oldInputs: [...currentRun.inputs],
    }
    lastBoundaryTone.value = 'teal'
  }
}

function failCurrentRun() {
  if (!live.value.run) {
    lastBoundarySpec.value = { kind: 'noActiveRunFail' }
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
  pushTrail({ kind: 'runFailed', taskId: currentRun.taskId })
  lastBoundarySpec.value = {
    kind: 'runFailed',
    seq,
    oldInputs: [...currentRun.inputs],
    hasRemainingFollowUp,
  }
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
const lastBoundaryNote = computed(() => copy.value.formatBoundaryNote(lastBoundarySpec.value))
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <div class="control-row">
        <span class="pi-lab-label">{{ copy.enqueueRowLabel }}</span>
        <Toolbar :aria-label="copy.enqueueToolbarAria">
          <ToolbarButton @click="enqueue('steer')">{{ copy.enqueueSteer }}</ToolbarButton>
          <ToolbarButton @click="enqueue('followUp')">{{ copy.enqueueFollowUp }}</ToolbarButton>
          <ToolbarButton @click="enqueue('write')">{{ copy.enqueueWrite }}</ToolbarButton>
          <ToolbarButton @click="enqueue('reset')">{{ copy.enqueueReset }}</ToolbarButton>
          <ToolbarButton @click="enqueue('staleWrite')">{{ copy.enqueueStaleWrite }}</ToolbarButton>
        </Toolbar>
      </div>

      <div class="control-row">
        <span class="pi-lab-label">{{ copy.queueModeLabel }}</span>
        <SegmentedControl
          :value="queueMode"
          :aria-label="copy.queueModeAria"
          @value-change="setQueueMode"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="one-at-a-time">{{ copy.queueModeOneAtATime }}</SegmentedControlItem>
          <SegmentedControlItem value="all">{{ copy.queueModeAll }}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="control-row">
        <span class="pi-lab-label">{{ copy.boundaryRowLabel }}</span>
        <Toolbar :aria-label="copy.boundaryToolbarAria">
          <ToolbarButton data-variant="solid" :disabled="!isBusy" @click="advancePostTools">
            {{ copy.advancePostTools }}
          </ToolbarButton>
          <ToolbarButton :disabled="!isBusy" @click="advanceFinal">
            {{ copy.advanceFinal }}
          </ToolbarButton>
          <ToolbarButton data-variant="danger" :disabled="!isBusy" @click="failCurrentRun">
            {{ copy.failCurrentRun }}
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton @click="initDefaultState">{{ copy.resetLab }}</ToolbarButton>
        </Toolbar>
      </div>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>{{ copy.inboxHeading(inbox.length) }}</h4>
          <span v-if="stranded" class="pi-chip rose">{{ copy.inboxStrandedBadge }}</span>
          <span v-else class="pi-chip violet">{{ copy.inboxOrderedBadge }}</span>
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
                <span v-if="stranded && item.kind === 'followUp'" class="pi-chip rose">{{ copy.itemStrandedTag }}</span>
              </div>
              <div class="inbox-item-detail">{{ copy.formatInboxDetail(item.detail) }}</div>
            </motion.div>
          </AnimatePresence>
          <div v-if="inbox.length === 0" class="empty-hint">
            {{ copy.inboxEmptyHint }}
          </div>
        </div>

        <div class="boundary-rules-mini">
          <span class="pi-chip teal">{{ copy.ruleWriteChip }}</span>
          <span class="pi-chip amber">{{ copy.ruleSteerChip }}</span>
          <span class="pi-chip violet">{{ copy.ruleFollowUpChip }}</span>
        </div>
      </section>

      <section class="pi-lab-card">
        <div class="card-head">
          <h4>{{ copy.liveHeading }}</h4>
          <span class="pi-chip" :class="isBusy ? 'amber' : 'forest'">
            {{ isBusy ? `BUSY · run.taskId = ${live.run?.taskId}` : 'IDLE · pi.live = {}' }}
          </span>
        </div>

        <pre class="pi-code-mini">{{ liveJson }}</pre>

        <div class="trail-box">
          <span class="pi-lab-label">{{ copy.handoffTrailLabel }}</span>
          <div class="trail-chips">
            <span v-for="step in handoffTrail.slice(-4)" :key="step.id" class="pi-chip blue">
              {{ copy.formatHandoffStep(step.spec) }}
            </span>
          </div>
        </div>
      </section>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>{{ copy.transcriptHeading(contextHead) }}</h4>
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
            <span class="entry-summary">{{ copy.formatTranscriptSummary(entry.summary) }}</span>
          </div>
        </div>
      </section>

      <section class="pi-lab-card">
        <h4>{{ copy.submissionsHeading }}</h4>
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
