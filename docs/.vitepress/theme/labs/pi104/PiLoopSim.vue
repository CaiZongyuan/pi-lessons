<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import { Button } from '@ui-sdk/vue/button'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/vue/select'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  PI_LOOP_SIM_COPY,
  type DeliveryMode,
  type FinishAction,
  type StopReason,
} from './PiLoopSim.i18n'

type BranchKind = 'none' | 'inner' | 'outer' | 'exit-error' | 'exit-finish' | 'exit-idle'

interface SeedItem {
  readonly id: string
  readonly poolIndex: number
}

interface QueueItem {
  readonly id: string
  readonly text: string
}

interface ContextEntry {
  readonly id: string
  readonly role: 'user' | 'assistant' | 'toolResult' | 'steering' | 'follow-up'
  readonly label: string
  readonly tone: 'blue' | 'plum' | 'green' | 'amber' | 'violet' | 'rose'
}

interface TraceFrame {
  readonly id: string
  readonly turn: number
  readonly nodeId: string
  readonly branch: BranchKind
  readonly steering: readonly QueueItem[]
  readonly followUp: readonly QueueItem[]
  readonly context: readonly ContextEntry[]
  readonly events: readonly string[]
  readonly invariant: string
  readonly tone: 'teal' | 'amber' | 'rose'
  readonly detail: string
}

const copy = useLocalizedCopy(PI_LOOP_SIM_COPY)

const springTransition = { type: 'spring' as const, stiffness: 420, damping: 34 }

const stopReason = ref<StopReason>('toolUse')
const deliveryMode = ref<DeliveryMode>('one-at-a-time')
const finishAction = ref<FinishAction>('default')
const steeringSeed = ref<SeedItem[]>([{ id: 'st-1', poolIndex: 0 }])
const followUpSeed = ref<SeedItem[]>([{ id: 'fu-1', poolIndex: 0 }])
const stepIndex = ref(0)

function isStopReason(v: string | null): v is StopReason {
  return v === 'toolUse' || v === 'stop' || v === 'length' || v === 'error' || v === 'aborted'
}

function isDeliveryMode(v: string | null): v is DeliveryMode {
  return v === 'one-at-a-time' || v === 'all'
}

function isFinishAction(v: string | null): v is FinishAction {
  return v === 'default' || v === 'continue' || v === 'end'
}

function onStopReasonChange(v: string | null) {
  if (isStopReason(v)) {
    stopReason.value = v
    stepIndex.value = 0
  }
}

function onDeliveryModeChange(v: string | null) {
  if (isDeliveryMode(v)) {
    deliveryMode.value = v
    stepIndex.value = 0
  }
}

function onFinishActionChange(v: string | null) {
  if (isFinishAction(v)) {
    finishAction.value = v
    stepIndex.value = 0
  }
}

function enqueueSteering() {
  if (steeringSeed.value.length >= 3) return
  const idx = steeringSeed.value.length
  steeringSeed.value = [...steeringSeed.value, { id: `st-${idx + 1}`, poolIndex: idx }]
}

function enqueueFollowUp() {
  if (followUpSeed.value.length >= 3) return
  const idx = followUpSeed.value.length
  followUpSeed.value = [...followUpSeed.value, { id: `fu-${idx + 1}`, poolIndex: idx }]
}

function clearQueues() {
  steeringSeed.value = []
  followUpSeed.value = []
  stepIndex.value = 0
}

function applyPreset(name: 'golden' | 'length' | 'error' | 'batch-all') {
  if (name === 'golden') {
    stopReason.value = 'toolUse'
    deliveryMode.value = 'one-at-a-time'
    finishAction.value = 'default'
    steeringSeed.value = [{ id: 'st-1', poolIndex: 0 }]
    followUpSeed.value = [{ id: 'fu-1', poolIndex: 0 }]
  } else if (name === 'length') {
    stopReason.value = 'length'
    deliveryMode.value = 'one-at-a-time'
    finishAction.value = 'default'
    steeringSeed.value = []
    followUpSeed.value = []
  } else if (name === 'error') {
    stopReason.value = 'error'
    deliveryMode.value = 'one-at-a-time'
    finishAction.value = 'continue'
    steeringSeed.value = [{ id: 'st-1', poolIndex: 0 }]
    followUpSeed.value = [{ id: 'fu-1', poolIndex: 0 }]
  } else {
    stopReason.value = 'stop'
    deliveryMode.value = 'all'
    finishAction.value = 'default'
    steeringSeed.value = [
      { id: 'st-1', poolIndex: 0 },
      { id: 'st-2', poolIndex: 1 },
    ]
    followUpSeed.value = [{ id: 'fu-1', poolIndex: 0 }]
  }
  stepIndex.value = 0
}

function drainQueue(queue: QueueItem[], mode: DeliveryMode): { drained: QueueItem[]; rest: QueueItem[] } {
  if (queue.length === 0) return { drained: [], rest: [] }
  if (mode === 'all') return { drained: [...queue], rest: [] }
  return { drained: [queue[0]], rest: queue.slice(1) }
}

const trace = computed<TraceFrame[]>(() => {
  const c = copy.value
  const t = c.trace
  const frames: TraceFrame[] = []
  let steering: QueueItem[] = steeringSeed.value.map((item) => ({
    id: item.id,
    text: c.steeringPool[item.poolIndex] ?? `Steering #${item.poolIndex + 1}`,
  }))
  let followUp: QueueItem[] = followUpSeed.value.map((item) => ({
    id: item.id,
    text: c.followUpPool[item.poolIndex] ?? `Follow-up #${item.poolIndex + 1}`,
  }))
  let context: ContextEntry[] = [
    { id: 'u-0', role: 'user', label: t.initialUserLabel, tone: 'blue' },
  ]
  let events: string[] = ['agent_start', 'turn_start(T1)', 'message_end(user)']
  let pendingToInject: Array<{ item: QueueItem; kind: 'steering' | 'follow-up' }> = []
  let seq = 0

  const pushFrame = (
    turn: number,
    nodeId: string,
    branch: BranchKind,
    invariant: string,
    tone: 'teal' | 'amber' | 'rose',
    detail: string,
  ) => {
    frames.push({
      id: `f-${seq++}`,
      turn,
      nodeId,
      branch,
      steering: [...steering],
      followUp: [...followUp],
      context: [...context],
      events: [...events],
      invariant,
      tone,
      detail,
    })
  }

  pushFrame(1, 'entry', 'none', t.entryInvariant, 'teal', t.entryDetail)

  const preStartPolled = stopReason.value === 'stop' && steering.length > 0
  if (preStartPolled) {
    const res = drainQueue(steering, deliveryMode.value)
    steering = res.rest
    pendingToInject = res.drained.map((item) => ({ item, kind: 'steering' }))
    pushFrame(
      1,
      'poll-start',
      'none',
      t.pollStartDrainedInvariant(deliveryMode.value, res.drained.length),
      'amber',
      t.pollStartDrainedDetail(res.drained.map((m) => m.text)),
    )
  } else {
    pushFrame(1, 'poll-start', 'none', t.pollStartIdleInvariant, 'teal', t.pollStartIdleDetail)
  }

  let turn = 1
  let continueUsed = false
  const maxTurns = 6

  while (turn <= maxTurns) {
    if (turn > 1) {
      events = [...events, `turn_start(T${turn})`]
      pushFrame(
        turn,
        'prepare-next',
        'none',
        t.prepareNextInvariant(turn),
        'teal',
        t.prepareNextDetail,
      )
    }

    if (pendingToInject.length > 0) {
      for (const p of pendingToInject) {
        context = [
          ...context,
          {
            id: `ctx-${p.item.id}`,
            role: p.kind,
            label: `${p.kind}: "${p.item.text}"`,
            tone: p.kind === 'steering' ? 'amber' : 'violet',
          },
        ]
        events = [...events, `message_end(${p.kind})`]
      }
      const injectedKinds = pendingToInject[0].kind
      pendingToInject = []
      pushFrame(turn, 'inject', 'none', t.injectInvariant(injectedKinds), 'amber', t.injectDetail)
    }

    const activeStopReason: StopReason = turn === 1 ? stopReason.value : 'stop'
    const activeFinish: FinishAction =
      turn === 1 ? finishAction.value : continueUsed ? 'default' : 'default'

    if (activeStopReason === 'error' || activeStopReason === 'aborted') {
      context = [
        ...context,
        {
          id: `a-${turn}`,
          role: 'assistant',
          label: `assistant(${activeStopReason})`,
          tone: 'rose',
        },
      ]
      events = [...events, `message_end(assistant:${activeStopReason})`, 'finishTurn(ignored)', `turn_end(T${turn})`, 'agent_end']
      pushFrame(
        turn,
        'stream',
        'exit-error',
        t.errorExitInvariant(activeStopReason),
        'rose',
        t.errorExitDetail(steering.length, followUp.length),
      )
      break
    }

    const assistantLabel =
      activeStopReason === 'toolUse'
        ? `assistant(toolUse: read)`
        : activeStopReason === 'length'
          ? t.assistantLengthLabel
          : t.assistantStopLabel

    context = [
      ...context,
      { id: `a-${turn}`, role: 'assistant', label: assistantLabel, tone: 'plum' },
    ]
    events = [...events, `message_end(assistant:${activeStopReason})`]

    pushFrame(
      turn,
      'stream',
      'none',
      t.streamInvariant(turn, activeStopReason),
      'teal',
      t.streamDetail,
    )

    let hasToolResults = false
    if (activeStopReason === 'toolUse') {
      hasToolResults = true
      context = [
        ...context,
        { id: `tr-${turn}`, role: 'toolResult', label: 'toolResult(read · ok)', tone: 'green' },
      ]
      events = [...events, 'tool_execution_start(read)', 'tool_execution_end(read)', 'message_end(toolResult)']
      pushFrame(
        turn,
        'tools',
        'none',
        t.toolUseInvariant(steering.length),
        'teal',
        t.toolUseDetail,
      )
    } else if (activeStopReason === 'length') {
      hasToolResults = true
      context = [
        ...context,
        {
          id: `tr-${turn}`,
          role: 'toolResult',
          label: t.toolLengthResultLabel,
          tone: 'rose',
        },
      ]
      events = [...events, 'failToolCallsFromTruncatedMessage(:493)', 'message_end(toolResult:isError)']
      pushFrame(turn, 'tools', 'none', t.toolLengthInvariant, 'amber', t.toolLengthDetail)
    }

    if (activeFinish === 'end') {
      events = [...events, `turn_end(T${turn})`, 'agent_end']
      pushFrame(
        turn,
        'finish',
        'exit-finish',
        t.finishEndInvariant,
        'amber',
        t.finishEndDetail(steering.length, followUp.length),
      )
      break
    }

    events = [...events, `turn_end(T${turn})`]
    pushFrame(
      turn,
      'finish',
      'none',
      t.finishNormalInvariant(turn, activeFinish === 'continue'),
      'teal',
      t.finishNormalDetail,
    )

    const polledSteering = drainQueue(steering, deliveryMode.value)
    if (hasToolResults || polledSteering.drained.length > 0) {
      steering = polledSteering.rest
      pendingToInject = polledSteering.drained.map((item) => ({ item, kind: 'steering' }))
      pushFrame(
        turn,
        'poll-inner',
        'inner',
        t.pollInnerInvariant(
          hasToolResults,
          polledSteering.drained.length,
          deliveryMode.value,
          followUp.length,
        ),
        'amber',
        polledSteering.drained.length > 0
          ? t.pollInnerDetailDrained(polledSteering.drained.map((s) => s.text))
          : t.pollInnerDetailToolsOnly,
      )
      turn += 1
      continue
    }

    const polledFollowUp = drainQueue(followUp, deliveryMode.value)
    const wantContinue = activeFinish === 'continue' && !continueUsed
    if (polledFollowUp.drained.length > 0 || wantContinue) {
      followUp = polledFollowUp.rest
      if (wantContinue) continueUsed = true
      pendingToInject = polledFollowUp.drained.map((item) => ({ item, kind: 'follow-up' }))
      pushFrame(
        turn,
        'poll-outer',
        'outer',
        t.pollOuterInvariant(polledFollowUp.drained.length, deliveryMode.value, turn + 1),
        'amber',
        t.pollOuterDetail,
      )
      turn += 1
      continue
    }

    events = [...events, 'agent_end']
    pushFrame(
      turn,
      'poll-outer',
      'exit-idle',
      t.exitIdleInvariant,
      'teal',
      t.exitIdleDetail(turn, context.length),
    )
    break
  }

  return frames
})

const safeStepIndex = computed(() => Math.min(stepIndex.value, Math.max(0, trace.value.length - 1)))
const currentFrame = computed(() => trace.value[safeStepIndex.value] ?? trace.value[0])

function stepBack() {
  if (safeStepIndex.value > 0) stepIndex.value = safeStepIndex.value - 1
}

function stepForward() {
  if (safeStepIndex.value < trace.value.length - 1) stepIndex.value = safeStepIndex.value + 1
}

function jumpEnd() {
  stepIndex.value = Math.max(0, trace.value.length - 1)
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-presets" role="group" :aria-label="copy.presetsAria">
      <span class="pi-lab-label">{{ copy.whatIfLabel }}</span>
      <Button @click="applyPreset('golden')">{{ copy.presets.golden }}</Button>
      <Button @click="applyPreset('length')">{{ copy.presets.length }}</Button>
      <Button @click="applyPreset('error')">{{ copy.presets.error }}</Button>
      <Button @click="applyPreset('batch-all')">{{ copy.presets.batchAll }}</Button>
    </div>

    <div class="pi-lab-controls">
      <Select :value="stopReason" :items="[...copy.stopReasonItems]" @value-change="onStopReasonChange">
        <SelectLabel>{{ copy.stopReasonLabel }}</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in copy.stopReasonItems" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <div class="control-group">
        <span class="pi-lab-label">{{ copy.deliveryModeLabel }}</span>
        <SegmentedControl
          :value="deliveryMode"
          :aria-label="copy.deliveryModeAria"
          @value-change="onDeliveryModeChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="one-at-a-time">one-at-a-time</SegmentedControlItem>
          <SegmentedControlItem value="all">all</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="control-group">
        <span class="pi-lab-label">{{ copy.finishActionLabel }}</span>
        <SegmentedControl
          :value="finishAction"
          :aria-label="copy.finishActionAria"
          @value-change="onFinishActionChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="default">default</SegmentedControlItem>
          <SegmentedControlItem value="continue">continue</SegmentedControlItem>
          <SegmentedControlItem value="end">end</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>

    <div class="pi-lab-controls loop-toolbar-row">
      <Toolbar :aria-label="copy.toolbarAria">
        <ToolbarButton :disabled="safeStepIndex === 0" @click="stepBack">{{ copy.stepBack }}</ToolbarButton>
        <ToolbarButton
          data-variant="solid"
          :disabled="safeStepIndex >= trace.length - 1"
          @click="stepForward"
        >
          {{ copy.stepForward }}
        </ToolbarButton>
        <ToolbarButton :disabled="safeStepIndex >= trace.length - 1" @click="jumpEnd">{{ copy.jumpEnd }}</ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton @click="applyPreset('golden')">{{ copy.resetSim }}</ToolbarButton>
      </Toolbar>

      <div class="queue-inject-bar">
        <Button :disabled="steeringSeed.length >= 3" @click="enqueueSteering">{{ copy.enqueueSteering }}</Button>
        <Button :disabled="followUpSeed.length >= 3" @click="enqueueFollowUp">{{ copy.enqueueFollowUp }}</Button>
        <Button :disabled="steeringSeed.length === 0 && followUpSeed.length === 0" @click="clearQueues">
          {{ copy.clearQueues }}
        </Button>
      </div>

      <span class="pi-chip blue">
        {{ copy.stepBadge(safeStepIndex + 1, trace.length, currentFrame.turn) }}
      </span>
    </div>

    <div class="pi-lab-invariant" :class="`tone-${currentFrame.tone}`" aria-live="polite">
      {{ currentFrame.invariant }}
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" :aria-label="copy.pathSectionAria">
        <h4>{{ copy.pathHeading }}</h4>

        <div class="branch-badges">
          <span class="pi-chip" :class="currentFrame.branch === 'inner' ? 'amber active-pill' : 'gray'">
            {{ copy.innerLoopPill }}
          </span>
          <span class="pi-chip" :class="currentFrame.branch === 'outer' ? 'amber active-pill' : 'gray'">
            {{ copy.outerLoopPill }}
          </span>
        </div>

        <ol class="loop-node-list">
          <li
            v-for="node in copy.loopNodes"
            :key="node.id"
            class="loop-node"
            :class="{
              'is-current': currentFrame.nodeId === node.id,
              'is-rose-exit': currentFrame.branch === 'exit-error' && node.id === 'stream',
              'is-inner-return': currentFrame.branch === 'inner' && node.id === 'poll-inner',
              'is-outer-return': currentFrame.branch === 'outer' && node.id === 'poll-outer',
            }"
          >
            <code class="node-line">{{ node.line }}</code>
            <div class="node-body">
              <strong>{{ node.title }}</strong>
              <span>{{ node.sub }}</span>
            </div>
          </li>
        </ol>

        <div class="exits-box">
          <span class="pi-lab-label">{{ copy.exitsLabel }}</span>
          <div class="exit-row" :class="{ 'exit-hit-rose': currentFrame.branch === 'exit-error' }">
            <span class="pi-chip rose">{{ copy.exit1Badge }}</span>
            <span>{{ copy.exit1Desc }}</span>
          </div>
          <div class="exit-row" :class="{ 'exit-hit-amber': currentFrame.branch === 'exit-finish' }">
            <span class="pi-chip amber">{{ copy.exit2Badge }}</span>
            <span>{{ copy.exit2Desc }}</span>
          </div>
          <div class="exit-row" :class="{ 'exit-hit-teal': currentFrame.branch === 'exit-idle' }">
            <span class="pi-chip teal">{{ copy.exit3Badge }}</span>
            <span>{{ copy.exit3Desc }}</span>
          </div>
        </div>
      </section>

      <div class="right-stack">
        <section class="pi-lab-card" :aria-label="copy.queuesSectionAria">
          <h4>{{ copy.queuesHeading(deliveryMode) }}</h4>
          <div class="queue-block">
            <div class="queue-head">
              <span class="pi-chip amber">{{ copy.steeringQueueBadge }}</span>
              <span class="queue-count">{{ copy.pendingCount(currentFrame.steering.length) }}</span>
            </div>
            <div class="queue-items">
              <motion.div
                v-for="item in currentFrame.steering"
                :key="item.id"
                layout
                :transition="springTransition"
                class="pi-chip amber"
              >
                {{ item.text }}
              </motion.div>
              <span v-if="currentFrame.steering.length === 0" class="empty-hint">{{ copy.queueEmpty }}</span>
            </div>
          </div>

          <div class="queue-block">
            <div class="queue-head">
              <span class="pi-chip violet">{{ copy.followUpQueueBadge }}</span>
              <span class="queue-count">{{ copy.pendingCount(currentFrame.followUp.length) }}</span>
            </div>
            <div class="queue-items">
              <motion.div
                v-for="item in currentFrame.followUp"
                :key="item.id"
                layout
                :transition="springTransition"
                class="pi-chip violet"
              >
                {{ item.text }}
              </motion.div>
              <span v-if="currentFrame.followUp.length === 0" class="empty-hint">{{ copy.queueEmpty }}</span>
            </div>
          </div>
        </section>

        <section class="pi-lab-card" :aria-label="copy.contextSectionAria">
          <h4>{{ copy.contextHeading(currentFrame.context.length) }}</h4>
          <div class="context-list">
            <motion.div
              v-for="entry in currentFrame.context"
              :key="entry.id"
              layout
              :transition="springTransition"
              class="pi-chip context-chip"
              :class="entry.tone"
            >
              {{ entry.label }}
            </motion.div>
          </div>
          <p class="step-detail-note">{{ currentFrame.detail }}</p>
          <div class="events-strip">
            <span class="pi-lab-label">{{ copy.eventTraceLabel }}</span>
            <div class="events-chips">
              <span v-for="(ev, idx) in currentFrame.events" :key="`${idx}-${ev}`" class="pi-chip gray">
                {{ ev }}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.control-group {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.loop-toolbar-row {
  justify-content: space-between;
}
.queue-inject-bar {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
}
.branch-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}
.active-pill {
  font-weight: 700;
  box-shadow: 0 0 0 1px currentColor;
}
.loop-node-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.loop-node {
  display: grid;
  grid-template-columns: 42px 1fr;
  align-items: baseline;
  gap: 8px;
  padding: 5px 8px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 12px;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}
.loop-node.is-current {
  border-color: var(--ui-primary);
  background: var(--pi-blue-bg);
  color: var(--pi-blue-ink);
}
.loop-node.is-rose-exit {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
}
.loop-node.is-inner-return,
.loop-node.is-outer-return {
  border-color: var(--pi-amber-border);
  background: var(--pi-amber-bg);
  color: var(--pi-amber-ink);
}
.node-line {
  font: 600 11px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
.node-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.node-body strong {
  font: 600 12px/1.3 var(--vp-font-family-mono);
}
.node-body span {
  font-size: 11.5px;
  color: var(--ui-muted-foreground);
}
.exits-box {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.exit-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 4px 6px;
  border-radius: 2px;
  font-size: 12px;
  border: 1px solid transparent;
}
.exit-hit-rose {
  background: var(--pi-rose-bg);
  border-color: var(--pi-rose-border);
  color: var(--pi-rose-ink);
  font-weight: 600;
}
.exit-hit-amber {
  background: var(--pi-amber-bg);
  border-color: var(--pi-amber-border);
  color: var(--pi-amber-ink);
  font-weight: 600;
}
.exit-hit-teal {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
  font-weight: 600;
}
.right-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.queue-block + .queue-block {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--ui-border);
}
.queue-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.queue-count,
.empty-hint {
  font-size: 12px;
  color: var(--ui-muted-foreground);
}
.queue-items,
.context-list,
.events-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.context-chip {
  max-width: 100%;
  white-space: normal;
}
.step-detail-note {
  margin: 10px 0 8px;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ui-muted-foreground);
}
.events-strip {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
}
</style>
