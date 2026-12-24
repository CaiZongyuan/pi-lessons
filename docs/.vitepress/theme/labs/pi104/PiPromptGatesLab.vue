<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  PI_PROMPT_GATES_COPY,
  type GateStatus,
  type InputKind,
  type PresetKey,
  type StreamingBehavior,
} from './PiPromptGatesLab.i18n'

interface GateView {
  readonly index: number
  readonly title: string
  readonly detail: string
  readonly outcome: string
  readonly outcomeTone: 'indigo' | 'rose' | 'gray' | 'amber'
  readonly status: GateStatus
  readonly note?: string
}

const copy = useLocalizedCopy(PI_PROMPT_GATES_COPY)

const inputKind = ref<InputKind>('plain')
const isStreaming = ref(false)
const streamingBehavior = ref<StreamingBehavior>('none')
const manualCompactionInProgress = ref(false)
const inAgentSettled = ref(false)

function setInputKind(v: string | null) {
  if (v) inputKind.value = v as InputKind
}

function setStreamingBehavior(v: string | null) {
  if (v) streamingBehavior.value = v as StreamingBehavior
}

function applyPreset(preset: PresetKey) {
  if (preset === 'ext-streaming') {
    inputKind.value = 'ext-cmd'
    isStreaming.value = true
    streamingBehavior.value = 'none'
    manualCompactionInProgress.value = true
    inAgentSettled.value = false
  } else if (preset === 'compaction-first') {
    inputKind.value = 'plain'
    isStreaming.value = true
    streamingBehavior.value = 'steer'
    manualCompactionInProgress.value = true
    inAgentSettled.value = false
  } else if (preset === 'skill-order') {
    inputKind.value = 'skill'
    isStreaming.value = false
    streamingBehavior.value = 'none'
    manualCompactionInProgress.value = false
    inAgentSettled.value = false
  } else {
    inputKind.value = 'plain'
    isStreaming.value = true
    streamingBehavior.value = 'none'
    manualCompactionInProgress.value = false
    inAgentSettled.value = true
  }
}

const evaluation = computed(() => {
  const c = copy.value

  if (inAgentSettled.value) {
    return {
      stopGate: 0,
      disposition: '"deferred"' as const,
      dispositionChip: 'violet' as const,
      isThrow: false,
      summary: c.evaluation.settledSummary,
      tone: 'teal' as const,
      detailLine: c.evaluation.settledDetailLine,
    }
  }

  if (inputKind.value === 'ext-cmd') {
    return {
      stopGate: 1,
      disposition: '"handled"' as const,
      dispositionChip: 'indigo' as const,
      isThrow: false,
      summary: c.evaluation.extCmdSummary,
      tone: 'teal' as const,
      detailLine: c.evaluation.extCmdDetailLine,
    }
  }

  if (manualCompactionInProgress.value) {
    return {
      stopGate: 2,
      disposition: 'throw Error' as const,
      dispositionChip: 'rose' as const,
      isThrow: true,
      summary: c.evaluation.compactionSummary,
      tone: 'rose' as const,
      detailLine: 'throw: Cannot submit a prompt while compaction is in progress…',
    }
  }

  if (inputKind.value === 'input-handled') {
    return {
      stopGate: 3,
      disposition: '"handled"' as const,
      dispositionChip: 'indigo' as const,
      isThrow: false,
      summary: c.evaluation.inputHandledSummary,
      tone: 'teal' as const,
      detailLine: c.evaluation.inputHandledDetailLine,
    }
  }

  if (isStreaming.value) {
    if (streamingBehavior.value === 'steer') {
      return {
        stopGate: 5,
        disposition: '"queued"' as const,
        dispositionChip: 'blue' as const,
        isThrow: false,
        summary: c.evaluation.streamingSteerSummary,
        tone: 'teal' as const,
        detailLine: 'agent.steer(expandedText) → PromptDisposition: "queued"',
      }
    }
    if (streamingBehavior.value === 'followUp') {
      return {
        stopGate: 5,
        disposition: '"queued"' as const,
        dispositionChip: 'blue' as const,
        isThrow: false,
        summary: c.evaluation.streamingFollowUpSummary,
        tone: 'teal' as const,
        detailLine: 'agent.followUp(expandedText) → PromptDisposition: "queued"',
      }
    }
    return {
      stopGate: 5,
      disposition: 'throw Error' as const,
      dispositionChip: 'rose' as const,
      isThrow: true,
      summary: c.evaluation.streamingNoneSummary,
      tone: 'rose' as const,
      detailLine: 'throw: Agent is already processing. Specify streamingBehavior ("steer" or "followUp").',
    }
  }

  const expansionNote =
    inputKind.value === 'skill'
      ? c.evaluation.expansionNoteSkill(c.samples.skill.raw)
      : inputKind.value === 'template'
        ? c.evaluation.expansionNoteTemplate(c.samples.template.raw)
        : ''

  return {
    stopGate: 10,
    disposition: '"started"' as const,
    dispositionChip: 'amber' as const,
    isThrow: false,
    summary: `${expansionNote}${c.evaluation.startedSummary}`,
    tone: 'teal' as const,
    detailLine: '_runAgentPrompt([promptPatch?, user, nextTurn, extensionMsgs]) → "started"',
  }
})

const gates = computed<readonly GateView[]>(() => {
  const c = copy.value
  const stop = evaluation.value.stopGate
  const isThrow = evaluation.value.isThrow

  const defs: Array<{
    index: number
    title: string
    detail: string
    outcome: string
    outcomeTone: 'indigo' | 'rose' | 'gray' | 'amber'
    note?: string
  }> = [
    {
      index: 1,
      title: c.gates.g1Title,
      detail: c.gates.g1Detail,
      outcome: '"handled"',
      outcomeTone: 'indigo',
      note: inputKind.value === 'ext-cmd' ? c.gates.g1NoteExtCmd : undefined,
    },
    {
      index: 2,
      title: c.gates.g2Title,
      detail: c.gates.g2Detail,
      outcome: 'throw · Cannot submit a prompt while compaction is in progress…',
      outcomeTone: 'rose',
      note: manualCompactionInProgress.value && stop === 2 ? c.gates.g2NoteStopped : undefined,
    },
    {
      index: 3,
      title: c.gates.g3Title,
      detail: c.gates.g3Detail,
      outcome: '"handled"',
      outcomeTone: 'indigo',
      note:
        inputKind.value === 'skill' || inputKind.value === 'template'
          ? c.gates.g3NoteRaw(c.samples[inputKind.value].raw)
          : inputKind.value === 'input-handled'
            ? c.gates.g3NoteHandled
            : undefined,
    },
    {
      index: 4,
      title: c.gates.g4Title,
      detail: c.gates.g4Detail,
      outcome: 'no exit',
      outcomeTone: 'gray',
      note:
        inputKind.value === 'skill'
          ? c.gates.g4NoteSkill
          : inputKind.value === 'template'
            ? c.gates.g4NoteTemplate
            : undefined,
    },
    {
      index: 5,
      title: c.gates.g5Title,
      detail: c.gates.g5Detail,
      outcome: c.gates.g5Outcome,
      outcomeTone: isStreaming.value && streamingBehavior.value === 'none' ? 'rose' : 'indigo',
      note:
        stop === 5
          ? streamingBehavior.value === 'none'
            ? c.gates.g5NoteNone
            : c.gates.g5NoteQueued(streamingBehavior.value)
          : undefined,
    },
    {
      index: 6,
      title: c.gates.g6Title,
      detail: c.gates.g6Detail,
      outcome: 'no exit',
      outcomeTone: 'gray',
    },
    {
      index: 7,
      title: c.gates.g7Title,
      detail: c.gates.g7Detail,
      outcome: 'throw · no model · no API key · OAuth expired',
      outcomeTone: 'rose',
    },
    {
      index: 8,
      title: c.gates.g8Title,
      detail: c.gates.g8Detail,
      outcome: 'no exit',
      outcomeTone: 'gray',
    },
    {
      index: 9,
      title: c.gates.g9Title,
      detail: c.gates.g9Detail,
      outcome: 'no exit',
      outcomeTone: 'gray',
      note: stop === 10 ? c.gates.g9NoteStarted : undefined,
    },
    {
      index: 10,
      title: c.gates.g10Title,
      detail: c.gates.g10Detail,
      outcome: '_runAgentPrompt → "started"',
      outcomeTone: 'amber',
      note: stop === 10 ? c.gates.g10NoteStarted : undefined,
    },
  ]

  return defs.map((g) => {
    let status: GateStatus
    if (stop === 0) {
      status = 'deferred'
    } else if (g.index < stop) {
      status = 'passed'
    } else if (g.index === stop) {
      status = isThrow ? 'error' : 'stopped'
    } else {
      status = 'skipped'
    }
    return { ...g, status }
  })
})

function statusLabel(status: GateStatus): string {
  return copy.value.statusLabels[status]
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <span class="pi-lab-label">{{ copy.presetsLabel }}</span>
      <Toolbar :aria-label="copy.presetsToolbarAria">
        <ToolbarButton @click="applyPreset('ext-streaming')">{{ copy.presets['ext-streaming'] }}</ToolbarButton>
        <ToolbarButton @click="applyPreset('compaction-first')">{{ copy.presets['compaction-first'] }}</ToolbarButton>
        <ToolbarButton @click="applyPreset('skill-order')">{{ copy.presets['skill-order'] }}</ToolbarButton>
        <ToolbarButton @click="applyPreset('settled-defer')">{{ copy.presets['settled-defer'] }}</ToolbarButton>
      </Toolbar>
    </div>

    <div class="pi-lab-controls pg-controls-stack">
      <div class="pg-control-row">
        <span class="pi-lab-label">{{ copy.inputKindLabel }}</span>
        <SegmentedControl
          :value="inputKind"
          :aria-label="copy.inputKindAria"
          @value-change="setInputKind"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="plain">{{ copy.inputKindOptions.plain }}</SegmentedControlItem>
          <SegmentedControlItem value="ext-cmd">{{ copy.inputKindOptions['ext-cmd'] }}</SegmentedControlItem>
          <SegmentedControlItem value="skill">{{ copy.inputKindOptions.skill }}</SegmentedControlItem>
          <SegmentedControlItem value="template">{{ copy.inputKindOptions.template }}</SegmentedControlItem>
          <SegmentedControlItem value="input-handled">{{ copy.inputKindOptions['input-handled'] }}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="pg-control-row">
        <label class="pi-field-inline">
          <Switch
            :checked="isStreaming"
            :aria-label="copy.switches.isStreamingAria"
            @checked-change="(v: boolean) => (isStreaming = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>isStreaming</span>
        </label>

        <div class="pg-inline-group">
          <span class="pi-lab-label">streamingBehavior</span>
          <SegmentedControl
            :value="streamingBehavior"
            :aria-label="copy.switches.streamingBehaviorAria"
            @value-change="setStreamingBehavior"
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="none">none</SegmentedControlItem>
            <SegmentedControlItem value="steer">steer</SegmentedControlItem>
            <SegmentedControlItem value="followUp">followUp</SegmentedControlItem>
          </SegmentedControl>
        </div>

        <label class="pi-field-inline">
          <Switch
            :checked="manualCompactionInProgress"
            :aria-label="copy.switches.manualCompactionAria"
            @checked-change="(v: boolean) => (manualCompactionInProgress = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>manualCompactionInProgress</span>
        </label>

        <label class="pi-field-inline">
          <Switch
            :checked="inAgentSettled"
            :aria-label="copy.switches.inAgentSettledAria"
            @checked-change="(v: boolean) => (inAgentSettled = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>{{ copy.switches.inAgentSettledLabel }}</span>
        </label>
      </div>
    </div>

    <div class="pi-lab-grid-2">
      <div class="pi-lab-card">
        <h4>{{ copy.cards.dispositionTitle }}</h4>
        <div class="pg-result-head">
          <span class="pi-chip" :class="evaluation.dispositionChip">{{ evaluation.disposition }}</span>
          <span class="pi-chip gray">
            {{ evaluation.stopGate === 0 ? copy.cards.deferredAtEntry : copy.cards.stoppedAtGate(evaluation.stopGate) }}
          </span>
        </div>
        <pre class="pi-code-mini pg-mt">{{ evaluation.detailLine }}</pre>
      </div>

      <div class="pi-lab-card">
        <h4>{{ copy.cards.diffTitle }}</h4>
        <div class="pg-text-diff">
          <div>
            <span class="pi-lab-label">{{ copy.cards.gate3SeenLabel }}</span>
            <pre class="pi-code-mini">{{ copy.samples[inputKind].raw }}</pre>
          </div>
          <div>
            <span class="pi-lab-label">{{ copy.cards.gate4ExpandedLabel }}</span>
            <pre class="pi-code-mini">{{ copy.samples[inputKind].expanded }}</pre>
          </div>
        </div>
      </div>
    </div>

    <motion.div
      :key="`${evaluation.stopGate}-${evaluation.disposition}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${evaluation.tone}`"
      aria-live="polite"
    >
      {{ evaluation.summary }}
    </motion.div>

    <div class="pg-entry-guard" :class="{ 'is-active': inAgentSettled }">
      <div class="pg-gate-main">
        <span class="pi-chip" :class="inAgentSettled ? 'violet' : 'gray'">
          {{ inAgentSettled ? copy.entryGuard.activeChip : copy.entryGuard.inactiveChip }}
        </span>
        <div>
          <strong>{{ copy.entryGuard.title }}</strong>
          <p>{{ copy.entryGuard.description }}</p>
        </div>
      </div>
      <span class="pi-chip" :class="inAgentSettled ? 'violet' : 'gray'">"deferred"</span>
    </div>

    <ol class="pg-ladder" :aria-label="copy.ladderAria">
      <li
        v-for="gate in gates"
        :key="gate.index"
        class="pg-gate"
        :class="`status-${gate.status}`"
      >
        <div class="pg-gate-left">
          <div class="pg-gate-head">
            <strong>{{ gate.title }}</strong>
            <span
              class="pi-chip"
              :class="
                gate.status === 'passed'
                  ? 'teal'
                  : gate.status === 'stopped'
                    ? 'indigo'
                    : gate.status === 'error'
                      ? 'rose'
                      : gate.status === 'deferred'
                        ? 'violet'
                        : 'gray'
              "
            >
              {{ statusLabel(gate.status) }}
            </span>
          </div>
          <p class="pg-gate-detail">{{ gate.detail }}</p>
          <p v-if="gate.note && gate.status !== 'skipped' && gate.status !== 'deferred'" class="pg-gate-note">
            {{ gate.note }}
          </p>
        </div>
        <div class="pg-gate-arrow" aria-hidden="true">→</div>
        <div class="pg-gate-outcome" :class="`tone-${gate.outcomeTone}`">
          <code>{{ gate.outcome }}</code>
        </div>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.pg-controls-stack {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.pg-control-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
}

.pg-inline-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.pg-result-head {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pg-mt {
  margin-top: 8px;
}

.pg-text-diff {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pg-entry-guard {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border: 1px dashed var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
}

.pg-entry-guard.is-active {
  border-style: solid;
  border-color: var(--pi-violet-border);
  background: var(--pi-violet-bg);
  color: var(--pi-violet-ink);
}

.pg-gate-main {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.pg-gate-main strong {
  display: block;
  font: 600 12.5px/1.35 var(--vp-font-family-mono);
}

.pg-gate-main p {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ui-muted-foreground);
}

.pg-ladder {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pg-gate {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) 18px minmax(0, 0.95fr);
  align-items: stretch;
  gap: 6px;
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
  transition: opacity 0.16s ease, border-color 0.16s ease, background-color 0.16s ease;
}

.pg-gate.status-passed {
  border-left: 3px solid var(--pi-teal-border);
}

.pg-gate.status-stopped {
  border-color: var(--pi-indigo-border);
  border-left: 3px solid var(--pi-indigo-ink);
  background: var(--pi-indigo-bg);
}

.pg-gate.status-error {
  border-color: var(--pi-rose-border);
  border-left: 3px solid var(--pi-rose-ink);
  background: var(--pi-rose-bg);
}

.pg-gate.status-skipped,
.pg-gate.status-deferred {
  opacity: 0.45;
}

.pg-gate-left {
  min-width: 0;
}

.pg-gate-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.pg-gate-head strong {
  font: 600 12.5px/1.35 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}

.pg-gate-detail {
  margin: 3px 0 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ui-muted-foreground);
}

.pg-gate-note {
  margin: 4px 0 0;
  font: 500 11.5px/1.4 var(--vp-font-family-mono);
  color: var(--pi-blue-ink);
}

.pg-gate-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ui-muted-foreground);
  font-size: 13px;
}

.pg-gate-outcome {
  display: flex;
  align-items: center;
  padding: 6px 8px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font: 500 11.5px/1.4 var(--vp-font-family-mono);
  overflow-wrap: anywhere;
}

.pg-gate-outcome.tone-indigo {
  border-color: var(--pi-indigo-border);
  background: var(--pi-indigo-bg);
  color: var(--pi-indigo-ink);
}

.pg-gate-outcome.tone-rose {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
}

.pg-gate-outcome.tone-amber {
  border-color: var(--pi-amber-border);
  background: var(--pi-amber-bg);
  color: var(--pi-amber-ink);
}

.pg-gate-outcome.tone-gray {
  border-color: var(--pi-gray-border);
  background: var(--pi-gray-bg);
  color: var(--pi-gray-ink);
}

@media (max-width: 640px) {
  .pg-gate {
    grid-template-columns: 1fr;
  }

  .pg-gate-arrow {
    display: none;
  }

  .pg-entry-guard {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
