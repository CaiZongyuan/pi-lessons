<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@ui-sdk/vue/stepper'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  DURABLE_MUTATION_QUEUE_COPY,
  FAULT_METAS,
  type DiskCertaintyState,
  type FaultId,
  type FaultSpec,
  type IdSlotState,
  type ProbeLogPayload,
  type QueueLockState,
} from './DurableMutationQueueLab.i18n'

interface IdSlot {
  readonly id: number
  readonly state: IdSlotState
}

interface LogEntry {
  readonly key: number
  readonly payload: ProbeLogPayload
  readonly tone: 'forest' | 'teal' | 'amber' | 'rose'
}

const copy = useLocalizedCopy(DURABLE_MUTATION_QUEUE_COPY)

const selectedFault = ref<FaultId | null>('normal')
const committedSeq = ref<number>(2)
const nextMintId = ref<number>(3)
const poisoned = ref<boolean>(false)
const poisonCause = ref<string>('')
const diskCertaintyState = ref<DiskCertaintyState>('synced')
const queueLockState = ref<QueueLockState>('idle')
const idLedger = ref<IdSlot[]>([
  { id: 1, state: 'committed' },
  { id: 2, state: 'committed' },
])
const probeLog = ref<LogEntry[]>([{ key: 1, payload: { kind: 'opened' }, tone: 'teal' }])
let logCounter = 2

const currentFault = computed(
  () => copy.value.faults.find((f) => f.id === selectedFault.value) ?? copy.value.faults[0],
)

function isFaultId(v: string | null): v is FaultId {
  return v !== null && FAULT_METAS.some((meta) => meta.id === v)
}

function pushLog(payload: ProbeLogPayload, tone: LogEntry['tone']) {
  probeLog.value = [{ key: logCounter++, payload, tone }, ...probeLog.value].slice(0, 6)
}

function executeFault(fault: FaultSpec) {
  if (poisoned.value) {
    pushLog({ kind: 'commit-rejected-poisoned', cause: poisonCause.value }, 'rose')
    return
  }

  const minted = nextMintId.value
  if (fault.consumesId) nextMintId.value += 1

  if (fault.outcome === 'committed') {
    committedSeq.value += 1
    queueLockState.value = 'idle'
    diskCertaintyState.value = 'synced'
    idLedger.value = [...idLedger.value, { id: minted, state: 'committed' }]
    pushLog({ kind: 'commit-ok', seq: committedSeq.value, minted }, 'forest')
    return
  }

  if (fault.outcome === 'rolled_back') {
    queueLockState.value = 'released-rollback'
    diskCertaintyState.value = 'unchanged'
    idLedger.value = [...idLedger.value, { id: minted, state: 'gap' }]
    pushLog({ kind: 'rolled-back', faultId: fault.id, minted }, 'amber')
    return
  }

  poisoned.value = true
  poisonCause.value = fault.id === 'storage-uncertain' ? 'Error: disk vanished' : 'Error: adopt revision failed'
  queueLockState.value = 'halted-poisoned'
  diskCertaintyState.value = fault.id === 'storage-uncertain' ? 'unknown' : 'diverged'
  idLedger.value = [...idLedger.value, { id: minted, state: 'uncertain' }]
  pushLog({ kind: 'poisoned', faultId: fault.id }, 'rose')
}

function onSelectFault(next: string | null) {
  if (!isFaultId(next)) return
  selectedFault.value = next
  const spec = copy.value.faults.find((f) => f.id === next)
  if (!spec) return
  if (poisoned.value && spec.outcome !== 'poisoned') {
    reopenSession(true)
  }
  executeFault(spec)
}

function tryNextCommit() {
  if (poisoned.value) {
    pushLog({ kind: 'next-commit-poisoned', cause: poisonCause.value }, 'rose')
    return
  }
  const minted = nextMintId.value
  nextMintId.value += 1
  committedSeq.value += 1
  queueLockState.value = 'idle'
  diskCertaintyState.value = 'synced'
  idLedger.value = [...idLedger.value, { id: minted, state: 'committed' }]
  pushLog({ kind: 'next-commit-ok', minted, seq: committedSeq.value }, 'forest')
}

function trySnapshot() {
  if (poisoned.value) {
    pushLog({ kind: 'snapshot-poisoned', cause: poisonCause.value }, 'rose')
    return
  }
  pushLog(
    {
      kind: 'snapshot-ok',
      seq: committedSeq.value,
      committedCount: idLedger.value.filter((x) => x.state === 'committed').length,
    },
    'teal',
  )
}

function reopenSession(silent = false) {
  poisoned.value = false
  poisonCause.value = ''
  queueLockState.value = 'idle'
  diskCertaintyState.value = 'synced'
  idLedger.value = idLedger.value.map((slot) =>
    slot.state === 'uncertain' ? { ...slot, state: 'gap' } : slot,
  )
  if (!silent) {
    pushLog({ kind: 'reopened' }, 'forest')
  }
}

function resetLab() {
  selectedFault.value = 'normal'
  committedSeq.value = 2
  nextMintId.value = 3
  poisoned.value = false
  poisonCause.value = ''
  diskCertaintyState.value = 'synced'
  queueLockState.value = 'idle'
  idLedger.value = [
    { id: 1, state: 'committed' },
    { id: 2, state: 'committed' },
  ]
  probeLog.value = [{ key: logCounter++, payload: { kind: 'reset' }, tone: 'teal' }]
}

function stepChipState(index: number): 'done' | 'fail' | 'skipped' {
  const failIdx = currentFault.value.failStepIndex
  if (failIdx === -1) return 'done'
  if (index < failIdx) return 'done'
  if (index === failIdx) return 'fail'
  return 'skipped'
}
</script>

<template>
  <div class="pi-lab durable-queue-lab">
    <Stepper
      :value="selectedFault"
      :linear="false"
      :aria-label="copy.stepperAria"
      @value-change="onSelectFault"
    >
      <StepperList>
        <StepperItem v-for="(fault, idx) in copy.faults" :key="fault.id" :value="fault.id">
          <StepperTrigger>
            <StepperIndicator aria-hidden="true">{{ idx + 1 }}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{{ fault.short }}</StepperTitle>
          <StepperSeparator v-if="idx < copy.faults.length - 1" />
        </StepperItem>
      </StepperList>

      <div class="queue-stepper-nav">
        <StepperPrevious>{{ copy.prevScenario }}</StepperPrevious>
        <StepperNext data-variant="solid">{{ copy.nextScenario }}</StepperNext>
        <Button @click="executeFault(currentFault)">{{ copy.reinjectScenario }}</Button>
      </div>
    </Stepper>

    <div class="pi-lab-card">
      <div class="queue-head">
        <h4>{{ copy.pipelineHeading }}</h4>
        <span
          class="pi-chip"
          :class="currentFault.outcome === 'committed' ? 'forest' : currentFault.outcome === 'rolled_back' ? 'amber' : 'rose'"
        >
          {{ copy.outcomes[currentFault.outcome] }}
        </span>
      </div>
      <div class="pipeline-strip" role="list" :aria-label="copy.pipelineListAria">
        <span
          v-for="(step, idx) in copy.pipelineSteps"
          :key="step.id"
          role="listitem"
          class="pi-chip pipeline-node"
          :class="
            stepChipState(idx) === 'done'
              ? 'teal'
              : stepChipState(idx) === 'fail'
                ? currentFault.outcome === 'poisoned'
                  ? 'rose'
                  : 'amber'
                : 'gray'
          "
        >
          {{ stepChipState(idx) === 'fail' ? '✕ ' : stepChipState(idx) === 'done' ? '✓ ' : '' }}{{ step.label }}
        </span>
      </div>
      <pre class="pi-code-mini queue-error-box">{{ currentFault.errorText }}</pre>
    </div>

    <div class="pi-lab-grid-2">
      <div class="pi-lab-card">
        <h4>{{ copy.queueLockHeading }}</h4>
        <span
          class="pi-chip"
          :class="queueLockState === 'halted-poisoned' ? 'rose' : queueLockState === 'released-rollback' ? 'amber' : 'teal'"
        >
          {{ copy.queueLockStates[queueLockState] }}
        </span>
        <p class="card-desc">{{ copy.queueLockDesc }}</p>
      </div>

      <div class="pi-lab-card">
        <h4>{{ copy.mintIdHeading(nextMintId) }}</h4>
        <div class="id-ledger">
          <span
            v-for="slot in idLedger.slice(-8)"
            :key="slot.id"
            class="pi-chip"
            :class="slot.state === 'committed' ? 'blue' : slot.state === 'gap' ? 'amber' : 'rose'"
          >
            #{{ slot.id }} {{ copy.idSlotStates[slot.state] }}
          </span>
        </div>
        <p class="card-desc">{{ copy.mintIdDesc }}</p>
      </div>

      <div class="pi-lab-card">
        <h4>{{ copy.diskCertaintyHeading }}</h4>
        <span
          class="pi-chip"
          :class="
            diskCertaintyState === 'synced'
              ? 'forest'
              : diskCertaintyState === 'unchanged'
                ? 'teal'
                : 'rose'
          "
        >
          {{
            diskCertaintyState === 'synced'
              ? copy.diskCertaintySynced(committedSeq)
              : copy.diskCertaintyStates[diskCertaintyState]
          }}
        </span>
        <p class="card-desc">{{ currentFault.diskCertainty }}</p>
      </div>

      <div class="pi-lab-card">
        <h4>{{ copy.sessionStatusHeading }}</h4>
        <span class="pi-chip" :class="poisoned ? 'rose' : 'forest'">
          {{ poisoned ? copy.sessionPoisonedChip : copy.sessionUsableChip }}
        </span>
        <p class="card-desc">
          {{ poisoned ? copy.sessionPoisonedDesc : copy.sessionUsableDesc }}
        </p>
      </div>
    </div>

    <Toolbar :aria-label="copy.toolbarAria" class="pi-lab-controls">
      <ToolbarButton data-variant="solid" @click="tryNextCommit">{{ copy.tryNextCommit }}</ToolbarButton>
      <ToolbarButton @click="trySnapshot">{{ copy.trySnapshot }}</ToolbarButton>
      <ToolbarButton :data-variant="poisoned ? 'danger' : undefined" @click="reopenSession(false)">
        {{ copy.reopenSession }}
      </ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton @click="resetLab">{{ copy.resetLab }}</ToolbarButton>
    </Toolbar>

    <div class="pi-lab-card" aria-live="polite">
      <h4>{{ copy.probeLogHeading }}</h4>
      <ul class="probe-log">
        <li v-for="item in probeLog" :key="item.key" class="probe-log-item">
          <span class="pi-chip" :class="item.tone">{{ item.tone === 'rose' ? 'ERR' : item.tone === 'amber' ? 'ROLLBACK' : 'OK' }}</span>
          <span class="probe-log-text">{{ copy.formatLog(item.payload) }}</span>
        </li>
      </ul>
    </div>

    <div
      class="pi-lab-invariant"
      :class="poisoned ? 'tone-rose' : currentFault.outcome === 'rolled_back' ? 'tone-amber' : 'tone-teal'"
    >
      <strong>{{ copy.invariantLabel(currentFault.title) }}</strong>{{ currentFault.explanation }}
    </div>
  </div>
</template>

<style scoped>
:deep([data-slot="stepper-item"]) {
  position: relative;
  padding: 4px 10px 4px 6px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
}

:deep([data-slot="stepper-item"][data-current]) {
  background: var(--ui-primary);
  border-color: var(--ui-primary);
  color: var(--ui-primary-foreground);
  font-weight: 600;
}

:deep([data-slot="stepper-item"][data-complete]) {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
}

:deep([data-slot="stepper-trigger"]) {
  min-height: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
}

:deep([data-slot="stepper-trigger"]::after) {
  content: "";
  position: absolute;
  inset: 0;
}

:deep([data-slot="stepper-title"]) {
  font: 500 12.5px/1.3 var(--vp-font-family-base);
  color: inherit;
  pointer-events: none;
}

:deep([data-slot="stepper-item"][data-current] [data-slot="stepper-indicator"]) {
  background: rgba(255, 255, 255, 0.22);
}

:deep([data-slot="stepper-separator"]) {
  display: none;
}

.queue-stepper-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.queue-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.queue-head h4 {
  margin: 0;
}

.pipeline-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 8px;
}

.pipeline-node {
  font-size: 11px;
}

.queue-error-box {
  margin-top: 4px;
}

.id-ledger {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 6px;
}

.card-desc {
  margin: 6px 0 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}

.probe-log {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.probe-log-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12px;
  line-height: 1.5;
}

.probe-log-text {
  font-family: var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}
</style>
