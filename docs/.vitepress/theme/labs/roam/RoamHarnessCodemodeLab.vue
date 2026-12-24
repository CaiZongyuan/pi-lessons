<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import { Button } from '@ui-sdk/vue/button'
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@ui-sdk/vue/meter'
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
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { useLocalizedCopy } from '../../lib/i18n'
import { ROAM_HARNESS_CODEMODE_LAB_COPY, type StageId } from './RoamHarnessCodemodeLab.i18n'

type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

interface StageMeta {
  readonly id: StageId
  readonly index: number
  readonly short: string
  readonly title: string
}

const STAGE_ORDER: readonly { readonly id: StageId; readonly index: number }[] = [
  { id: 'sidebar', index: 1 },
  { id: 'wake', index: 2 },
  { id: 'codemode', index: 3 },
  { id: 'park', index: 4 },
  { id: 'resume', index: 5 },
]

const WORKER_BUDGET_MIB = 55
const QUICKJS_CAP_MIB = 64

const copy = useLocalizedCopy(ROAM_HARNESS_CODEMODE_LAB_COPY)

const stages = computed<readonly StageMeta[]>(() =>
  STAGE_ORDER.map((item) => ({
    id: item.id,
    index: item.index,
    short: copy.value.stages[item.id].short,
    title: copy.value.stages[item.id].title,
  })),
)

const stage = ref<StageId>('codemode')
const disableBash = ref<boolean>(false)
const approvalGate = ref<boolean>(true)

function isStage(v: string | null): v is StageId {
  return v === 'sidebar' || v === 'wake' || v === 'codemode' || v === 'park' || v === 'resume'
}

function onStageChange(v: string | null) {
  if (isStage(v)) stage.value = v
}

function resetLab() {
  stage.value = 'sidebar'
  disableBash.value = false
  approvalGate.value = true
}

const view = computed(() => {
  const c = copy.value
  const s = stage.value
  const noBash = disableBash.value
  const gate = approvalGate.value

  const workerUssMib =
    s === 'sidebar'
      ? 0
      : s === 'wake'
        ? 38
        : s === 'codemode'
          ? 41
          : s === 'park'
            ? gate
              ? 0
              : 42
            : 39

  const quickJsMib =
    s === 'sidebar' || s === 'wake'
      ? 0
      : s === 'codemode'
        ? 18
        : s === 'park'
          ? gate
            ? 0
            : 22
          : 16

  const actingTools = noBash
    ? ['read', 'write', 'edit', 'pi.html_widgets.widget.make']
    : ['read', 'write', 'edit', 'bash', 'pi.html_widgets.widget.make']

  const shapingBindings = noBash
    ? ['tools.read', 'tools.write', 'tools.edit', 'tools.pi__html_widgets__widget__make']
    : ['tools.read', 'tools.write', 'tools.edit', 'tools.bash', 'tools.pi__html_widgets__widget__make']

  const desiredJson = JSON.stringify(
    {
      agentKind: 'pi.sessions.agent',
      desiredState: s === 'sidebar' ? 'idle' : s === 'park' && gate ? 'awaiting_approval' : 'active',
      shapingPolicy: {
        bashEnabled: !noBash,
        beforeToolApprovalGate: gate,
      },
      pendingRequest:
        s === 'park' && gate
          ? { id: 'req-42', tool: 'write', notice: false, waitFor: 'RequestSettled' }
          : s === 'resume' && gate
            ? { id: 'req-42', settled: 'approved' }
            : null,
    },
    null,
    2,
  )

  const observedJson = JSON.stringify(
    {
      ownAgent:
        s === 'sidebar'
          ? { status: 'not_spawned', incarnation: 0, seq: 0 }
          : s === 'park' && gate
            ? { status: 'hibernated (RequestSettled)', incarnation: 1, seq: 11 }
            : s === 'resume'
              ? { status: 'running → completed', incarnation: gate ? 2 : 1, seq: 14 }
              : { status: 'running', incarnation: 1, seq: s === 'wake' ? 7 : 10 },
      workerFlags: s === 'sidebar' || (s === 'park' && gate) ? 'process absent (0 MiB)' : 'WORKER_V8_FLAGS',
      quickJsThread:
        quickJsMib === 0
          ? 'not running (0 MiB)'
          : `WASI worker_thread (${quickJsMib} / ${QUICKJS_CAP_MIB} MiB)`,
    },
    null,
    2,
  )

  const scriptCalls: Array<{
    id: string
    call: string
    badge: string
    tone: Tone
    note: string
  }> = [
    {
      id: 'read',
      call: 'await tools.read({ path: "src/app.ts" })',
      badge:
        s === 'sidebar' || s === 'wake'
          ? c.readCall.badgeIdle
          : s === 'codemode'
            ? c.readCall.badgeCodemode
            : s === 'park'
              ? gate
                ? c.readCall.badgeParkGated
                : c.readCall.badgeParkUngated
              : gate
                ? c.readCall.badgeResumeGated
                : c.readCall.badgeResumeUngated,
      tone:
        s === 'sidebar' || s === 'wake'
          ? 'gray'
          : s === 'resume' && gate
            ? 'indigo'
            : 'teal',
      note:
        s === 'resume' && gate
          ? c.readCall.noteResumeGated
          : c.readCall.noteDefault,
    },
    {
      id: 'write',
      call: 'await tools.write({ path: "src/app.ts", content })',
      badge:
        s === 'sidebar' || s === 'wake'
          ? c.writeCall.badgeIdle
          : s === 'codemode'
            ? gate
              ? c.writeCall.badgeCodemodeGated
              : c.writeCall.badgeCodemodeUngated
            : s === 'park'
              ? gate
                ? c.writeCall.badgeParkGated
                : c.writeCall.badgeParkUngated
              : c.writeCall.badgeResume,
      tone:
        s === 'sidebar' || s === 'wake'
          ? 'gray'
          : (s === 'codemode' || s === 'park') && gate
            ? 'amber'
            : 'forest',
      note:
        gate && (s === 'codemode' || s === 'park')
          ? c.writeCall.noteGated
          : c.writeCall.noteDefault,
    },
    {
      id: 'widget',
      call: `await tools.pi__html_widgets__widget__make({ title: "${c.widgetCallTitle}" })`,
      badge:
        s === 'resume'
          ? c.widgetCall.badgeResume
          : s === 'park' && !gate
            ? c.widgetCall.badgeParkUngated
            : c.widgetCall.badgeWaiting,
      tone: s === 'resume' || (s === 'park' && !gate) ? 'forest' : 'gray',
      note: c.widgetCall.note,
    },
  ]

  let invariant = ''
  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'

  if (s === 'sidebar') {
    invariant = c.invariants.sidebar
  } else if (s === 'wake') {
    invariant = c.invariants.wake
  } else if (s === 'codemode') {
    invariant = c.invariants.codemode
  } else if (s === 'park') {
    if (gate) {
      invariantTone = 'amber'
      invariant = c.invariants.parkGated
    } else {
      invariantTone = 'teal'
      invariant = c.invariants.parkUngated
    }
  } else {
    invariant = gate ? c.invariants.resumeGated : c.invariants.resumeUngated
  }

  return {
    workerUssMib,
    quickJsMib,
    actingTools,
    shapingBindings,
    desiredJson,
    observedJson,
    scriptCalls,
    invariant,
    invariantTone,
  }
})
</script>

<template>
  <div class="pi-lab roam-harness-lab">
    <Stepper
      :value="stage"
      :linear="false"
      :aria-label="copy.stepperAria"
      @value-change="onStageChange"
    >
      <StepperList>
        <StepperItem v-for="item in stages" :key="item.id" :value="item.id">
          <StepperTrigger>
            <StepperIndicator aria-hidden="true">{{ item.index }}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{{ item.short }}</StepperTitle>
          <StepperSeparator v-if="item.index < stages.length" />
        </StepperItem>
      </StepperList>

      <div class="harness-nav-row">
        <StepperPrevious>{{ copy.prevStep }}</StepperPrevious>
        <StepperNext data-variant="solid">{{ copy.nextStep }}</StepperNext>
        <Button @click="resetLab">{{ copy.resetBtn }}</Button>
      </div>
    </Stepper>

    <div class="pi-lab-controls harness-switches">
      <label class="pi-field-inline">
        <Switch
          :checked="disableBash"
          :aria-label="copy.disableBashAria"
          @checked-change="(v: boolean) => (disableBash = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>
          {{ copy.disableBashLabel.prefix }}<code>bash</code>{{ copy.disableBashLabel.mid }}<code>pi.tools.coding</code>{{ copy.disableBashLabel.suffix }}
        </span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="approvalGate"
          :aria-label="copy.approvalGateAria"
          @checked-change="(v: boolean) => (approvalGate = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>{{ copy.approvalGateLabel.prefix }}<code>beforeTool</code>{{ copy.approvalGateLabel.suffix }}</span>
      </label>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>{{ copy.workerCardHeading }}</h4>
          <span class="pi-chip" :class="view.workerUssMib === 0 ? 'teal' : 'blue'">
            {{ view.workerUssMib === 0 ? copy.workerIdleChip : copy.workerRunningChip }}
          </span>
        </div>
        <Meter
          :value="view.workerUssMib"
          :min="0"
          :max="WORKER_BUDGET_MIB"
          :data-state="view.workerUssMib >= 48 ? 'suboptimal' : undefined"
        >
          <div class="meter-head">
            <MeterLabel class="pi-lab-label">{{ copy.workerMeterLabel }}</MeterLabel>
            <MeterValue class="mono-val">{{ view.workerUssMib }} / {{ WORKER_BUDGET_MIB }} MiB</MeterValue>
          </div>
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
      </section>

      <section class="pi-lab-card">
        <div class="card-head">
          <h4>{{ copy.quickJsCardHeading }}</h4>
          <span class="pi-chip" :class="view.quickJsMib === 0 ? 'gray' : 'indigo'">
            {{ view.quickJsMib === 0 ? copy.quickJsIdleChip : copy.quickJsRunningChip }}
          </span>
        </div>
        <Meter
          :value="view.quickJsMib"
          :min="0"
          :max="QUICKJS_CAP_MIB"
          :data-state="view.quickJsMib >= 52 ? 'suboptimal' : undefined"
        >
          <div class="meter-head">
            <MeterLabel class="pi-lab-label">{{ copy.quickJsMeterLabel }}</MeterLabel>
            <MeterValue class="mono-val">{{ view.quickJsMib }} / {{ QUICKJS_CAP_MIB }} MiB</MeterValue>
          </div>
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
      </section>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>{{ copy.desiredCardHeading }}</h4>
          <span class="pi-chip blue">AgentKind · Server</span>
        </div>
        <pre class="pi-code-mini">{{ view.desiredJson }}</pre>
      </section>

      <section class="pi-lab-card">
        <div class="card-head">
          <h4>{{ copy.observedCardHeading }}</h4>
          <span class="pi-chip teal">OwnAgent (incarnation, seq)</span>
        </div>
        <pre class="pi-code-mini">{{ view.observedJson }}</pre>
      </section>
    </div>

    <section class="pi-lab-card" :aria-label="copy.shapingSectionAria">
      <div class="card-head">
        <h4>{{ copy.shapingCardHeading }}</h4>
        <span class="pi-chip" :class="disableBash ? 'amber' : 'forest'">
          {{ disableBash ? copy.shapingChipDisabled : copy.shapingChipFull }}
        </span>
      </div>

      <div class="shaping-split">
        <div class="shaping-col">
          <span class="pi-lab-label">{{ copy.actingColLabel }}</span>
          <div class="chip-wrap">
            <span v-for="t in view.actingTools" :key="t" class="pi-chip blue">{{ t }}</span>
            <span v-if="disableBash" class="pi-chip rose strike-chip">{{ copy.bashDisabledChip }}</span>
          </div>
        </div>
        <div class="shaping-col">
          <span class="pi-lab-label">{{ copy.shapingColLabel }}</span>
          <div class="chip-wrap">
            <span v-for="b in view.shapingBindings" :key="b" class="pi-chip violet">{{ b }}</span>
            <span v-if="disableBash" class="pi-chip rose strike-chip">{{ copy.toolsBashPrunedChip }}</span>
          </div>
        </div>
      </div>

      <div class="trace-section">
        <span class="pi-lab-label">{{ copy.traceSectionLabel }}</span>
        <ol class="call-trace">
          <li v-for="item in view.scriptCalls" :key="item.id" class="trace-item">
            <div class="trace-top">
              <code class="trace-code">{{ item.call }}</code>
              <span class="pi-chip" :class="item.tone">{{ item.badge }}</span>
            </div>
            <p class="trace-note">{{ item.note }}</p>
          </li>
        </ol>
      </div>
    </section>

    <motion.div
      :key="`${stage}-${disableBash}-${approvalGate}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${view.invariantTone}`"
      aria-live="polite"
    >
      <strong>{{ copy.invariantLead }}</strong>{{ view.invariant }}
    </motion.div>
  </div>
</template>

<style scoped>
.harness-nav-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.harness-switches {
  justify-content: space-between;
}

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

.meter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.mono-val {
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-primary);
}

.shaping-split {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--ui-border);
}

.shaping-col {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.strike-chip {
  text-decoration: line-through;
}

.trace-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}

.call-trace {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.trace-item {
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.trace-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.trace-code {
  font: 600 12px/1.4 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}

.trace-note {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}

@media (max-width: 720px) {
  .shaping-split {
    grid-template-columns: 1fr;
  }
}
</style>
