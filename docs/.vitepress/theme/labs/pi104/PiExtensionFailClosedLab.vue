<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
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
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  PI_EXTENSION_FAIL_CLOSED_LAB_COPY,
  type EventKind,
  type HandlerAction,
  type HandlerName,
  type RunMode,
} from './PiExtensionFailClosedLab.i18n'

const copy = useLocalizedCopy(PI_EXTENSION_FAIL_CLOSED_LAB_COPY)
const actionItems = computed(() => [...copy.value.actionItems])

const selectedEvent = ref<EventKind>('tool_call')
const runMode = ref<RunMode>('tui')
const extAAction = ref<HandlerAction>('mutate')
const extBAction = ref<HandlerAction>('block')
const userApprovesConfirm = ref(true)

function setEvent(v: string | null) {
  if (v) selectedEvent.value = v as EventKind
}

function setRunMode(v: string | null) {
  if (v) runMode.value = v as RunMode
}

function setExtA(v: string | null) {
  if (v) extAAction.value = v as HandlerAction
}

function setExtB(v: string | null) {
  if (v) extBAction.value = v as HandlerAction
}

function applyPreset(preset: 'fig59' | 'tool-throw' | 'msg-throw' | 'print-confirm') {
  if (preset === 'fig59') {
    selectedEvent.value = 'tool_call'
    runMode.value = 'tui'
    extAAction.value = 'mutate'
    extBAction.value = 'block'
    userApprovesConfirm.value = true
  } else if (preset === 'tool-throw') {
    selectedEvent.value = 'tool_call'
    runMode.value = 'tui'
    extAAction.value = 'throw'
    extBAction.value = 'allow'
  } else if (preset === 'msg-throw') {
    selectedEvent.value = 'message_end'
    runMode.value = 'tui'
    extAAction.value = 'throw'
    extBAction.value = 'allow'
  } else {
    selectedEvent.value = 'tool_call'
    runMode.value = 'print/json'
    extAAction.value = 'allow'
    extBAction.value = 'confirm'
    userApprovesConfirm.value = true
  }
}

const isFailClosed = computed(
  () => selectedEvent.value === 'tool_call' || selectedEvent.value === 'user_bash',
)
const hasUI = computed(() => runMode.value !== 'print/json')

interface StepOutcome {
  readonly ran: boolean
  readonly chip: string
  readonly chipTone: 'teal' | 'amber' | 'rose' | 'violet' | 'gray'
  readonly detail: string
  readonly mutatedInput: boolean
  readonly blocked: boolean
  readonly blockReason: string
  readonly threw: boolean
  readonly reportedToErrorListener: boolean
  readonly stoppedChain: boolean
}

function evaluateHandler(
  action: HandlerAction,
  name: HandlerName,
  skipped: boolean,
  skipWhy: string,
): StepOutcome {
  const t = copy.value

  if (skipped) {
    return {
      ran: false,
      chip: t.skippedChip,
      chipTone: 'gray',
      detail: skipWhy,
      mutatedInput: false,
      blocked: false,
      blockReason: '',
      threw: false,
      reportedToErrorListener: false,
      stoppedChain: false,
    }
  }

  const ev = selectedEvent.value
  const uiAvailable = hasUI.value

  if (action === 'allow') {
    return {
      ran: true,
      chip: t.allowChip,
      chipTone: 'teal',
      detail: t.allowDetail(name),
      mutatedInput: false,
      blocked: false,
      blockReason: '',
      threw: false,
      reportedToErrorListener: false,
      stoppedChain: false,
    }
  }

  if (action === 'mutate') {
    if (ev === 'tool_call') {
      return {
        ran: true,
        chip: t.mutateToolChip,
        chipTone: 'amber',
        detail: t.mutateToolDetail(name),
        mutatedInput: true,
        blocked: false,
        blockReason: '',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: false,
      }
    }
    if (ev === 'user_bash') {
      return {
        ran: true,
        chip: t.mutateBashChip,
        chipTone: 'amber',
        detail: t.mutateBashDetail(name),
        mutatedInput: true,
        blocked: false,
        blockReason: '',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: true,
      }
    }
    if (ev === 'input') {
      return {
        ran: true,
        chip: t.mutateInputChip,
        chipTone: 'amber',
        detail: t.mutateInputDetail(name),
        mutatedInput: true,
        blocked: false,
        blockReason: '',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: false,
      }
    }
    return {
      ran: true,
      chip: t.mutateMessageChip,
      chipTone: 'amber',
      detail: t.mutateMessageDetail(name),
      mutatedInput: true,
      blocked: false,
      blockReason: '',
      threw: false,
      reportedToErrorListener: false,
      stoppedChain: false,
    }
  }

  if (action === 'confirm') {
    const confirmed = uiAvailable ? userApprovesConfirm.value : false
    if (!confirmed) {
      const reason =
        ev === 'tool_call'
          ? 'bash was not approved'
          : ev === 'user_bash'
            ? t.confirmDeniedReasonUserBash
            : t.confirmDeniedReasonOther
      return {
        ran: true,
        chip: uiAvailable ? t.confirmDeniedUserChip : t.confirmDeniedNoUiChip,
        chipTone: 'rose',
        detail: uiAvailable
          ? t.confirmDeniedUserDetail(name, runMode.value, reason)
          : t.confirmDeniedNoUiDetail(name),
        mutatedInput: false,
        blocked: ev !== 'message_end',
        blockReason: reason,
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: ev !== 'message_end',
      }
    }
    return {
      ran: true,
      chip: runMode.value === 'rpc' ? t.confirmApprovedRpcChip : t.confirmApprovedTuiChip,
      chipTone: 'teal',
      detail:
        runMode.value === 'rpc'
          ? t.confirmApprovedRpcDetail(name)
          : t.confirmApprovedTuiDetail(name),
      mutatedInput: false,
      blocked: false,
      blockReason: '',
      threw: false,
      reportedToErrorListener: false,
      stoppedChain: false,
    }
  }

  if (action === 'block') {
    if (ev === 'tool_call') {
      return {
        ran: true,
        chip: t.blockToolChip,
        chipTone: 'rose',
        detail: t.blockToolDetail(name),
        mutatedInput: false,
        blocked: true,
        blockReason: 'bash was not approved',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: true,
      }
    }
    if (ev === 'user_bash') {
      return {
        ran: true,
        chip: t.blockBashChip,
        chipTone: 'rose',
        detail: t.blockBashDetail(name),
        mutatedInput: false,
        blocked: true,
        blockReason: 'blocked by user_bash handler',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: true,
      }
    }
    if (ev === 'input') {
      return {
        ran: true,
        chip: t.blockInputChip,
        chipTone: 'violet',
        detail: t.blockInputDetail(name),
        mutatedInput: false,
        blocked: true,
        blockReason: 'input handled',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: true,
      }
    }
    return {
      ran: true,
      chip: t.blockMessageChip,
      chipTone: 'amber',
      detail: t.blockMessageDetail,
      mutatedInput: false,
      blocked: false,
      blockReason: '',
      threw: false,
      reportedToErrorListener: true,
      stoppedChain: false,
    }
  }

  if (ev === 'tool_call') {
    return {
      ran: true,
      chip: t.throwToolChip,
      chipTone: 'rose',
      detail: t.throwToolDetail(name),
      mutatedInput: false,
      blocked: true,
      blockReason: 'Error: policy crash',
      threw: true,
      reportedToErrorListener: false,
      stoppedChain: true,
    }
  }
  if (ev === 'user_bash') {
    return {
      ran: true,
      chip: t.throwBashChip,
      chipTone: 'rose',
      detail: t.throwBashDetail(name),
      mutatedInput: false,
      blocked: true,
      blockReason: 'Error: policy crash',
      threw: true,
      reportedToErrorListener: true,
      stoppedChain: true,
    }
  }
  return {
    ran: true,
    chip: t.throwOtherChip,
    chipTone: 'amber',
    detail: t.throwOtherDetail(name),
    mutatedInput: false,
    blocked: false,
    blockReason: '',
    threw: true,
    reportedToErrorListener: true,
    stoppedChain: false,
  }
}

const trace = computed(() => {
  const t = copy.value
  const stepA = evaluateHandler(extAAction.value, 'Ext A', false, '')
  const skipB = stepA.stoppedChain
  const skipWhy = stepA.threw ? t.skipWhyThrew(selectedEvent.value) : t.skipWhyShortCircuit
  const stepB = evaluateHandler(extBAction.value, 'Ext B', skipB, skipWhy)

  const blocked = stepA.blocked || stepB.blocked
  const mutated = stepA.mutatedInput || stepB.mutatedInput
  const blockReason = stepA.blocked ? stepA.blockReason : stepB.blockReason
  const anyThrowFailClosed = (stepA.threw || stepB.threw) && isFailClosed.value
  const anyThrowFailOpen = (stepA.threw || stepB.threw) && !isFailClosed.value
  const silentPrintConfirm =
    !hasUI.value && ((stepA.ran && extAAction.value === 'confirm') || (stepB.ran && extBAction.value === 'confirm'))

  const executeRuns = !blocked
  let finalVerdict = ''
  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'

  if (silentPrintConfirm) {
    invariantTone = 'rose'
    finalVerdict = t.verdictSilentPrintConfirm
  } else if (anyThrowFailClosed) {
    invariantTone = 'rose'
    finalVerdict =
      selectedEvent.value === 'tool_call'
        ? t.verdictFailClosedToolCall
        : t.verdictFailClosedUserBash
  } else if (anyThrowFailOpen) {
    invariantTone = 'amber'
    finalVerdict = t.verdictFailOpen(selectedEvent.value)
  } else if (blocked && selectedEvent.value === 'tool_call') {
    invariantTone = 'rose'
    finalVerdict = t.verdictBlockedToolCall(blockReason)
  } else if (mutated && selectedEvent.value === 'tool_call') {
    invariantTone = 'amber'
    finalVerdict = t.verdictMutatedToolCall
  } else {
    invariantTone = 'teal'
    finalVerdict = t.verdictAllowed
  }

  return {
    stepA,
    stepB,
    blocked,
    mutated,
    blockReason,
    executeRuns,
    finalVerdict,
    invariantTone,
  }
})

const stage4Code = computed(() =>
  copy.value.formatStage4Code({
    event: selectedEvent.value,
    executeRuns: trace.value.executeRuns,
    mutated: trace.value.mutated,
    blockReason: trace.value.blockReason,
    reportedToErrorListener:
      trace.value.stepA.reportedToErrorListener || trace.value.stepB.reportedToErrorListener,
  }),
)
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <span class="pi-lab-label">{{ copy.presetsLabel }}</span>
      <Toolbar :aria-label="copy.presetsToolbarAria">
        <ToolbarButton @click="applyPreset('fig59')">{{ copy.presets.fig59 }}</ToolbarButton>
        <ToolbarButton @click="applyPreset('tool-throw')">{{ copy.presets.toolThrow }}</ToolbarButton>
        <ToolbarButton @click="applyPreset('msg-throw')">{{ copy.presets.msgThrow }}</ToolbarButton>
        <ToolbarButton @click="applyPreset('print-confirm')">{{ copy.presets.printConfirm }}</ToolbarButton>
      </Toolbar>
    </div>

    <div class="pi-lab-controls ef-controls-col">
      <div class="ef-row">
        <div class="ef-group">
          <span class="pi-lab-label">{{ copy.eventLabel }}</span>
          <SegmentedControl
            :value="selectedEvent"
            :aria-label="copy.eventAria"
            @value-change="setEvent"
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="tool_call">tool_call</SegmentedControlItem>
            <SegmentedControlItem value="user_bash">user_bash</SegmentedControlItem>
            <SegmentedControlItem value="input">input</SegmentedControlItem>
            <SegmentedControlItem value="message_end">message_end</SegmentedControlItem>
          </SegmentedControl>
        </div>

        <div class="ef-group">
          <span class="pi-lab-label">{{ copy.runModeLabel }}</span>
          <SegmentedControl
            :value="runMode"
            :aria-label="copy.runModeAria"
            @value-change="setRunMode"
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="tui">tui</SegmentedControlItem>
            <SegmentedControlItem value="rpc">rpc</SegmentedControlItem>
            <SegmentedControlItem value="print/json">print/json</SegmentedControlItem>
          </SegmentedControl>
        </div>
      </div>

      <div class="ef-row">
        <Select
          :items="actionItems"
          :value="extAAction"
          @value-change="setExtA"
        >
          <SelectLabel>{{ copy.extALabel }}</SelectLabel>
          <SelectTrigger>
            <SelectValue />
            <span aria-hidden="true">▾</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="item in actionItems" :key="item.value" :value="item.value">
              {{ item.label }}
              <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          :items="actionItems"
          :value="extBAction"
          @value-change="setExtB"
        >
          <SelectLabel>{{ copy.extBLabel }}</SelectLabel>
          <SelectTrigger>
            <SelectValue />
            <span aria-hidden="true">▾</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="item in actionItems" :key="item.value" :value="item.value">
              {{ item.label }}
              <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
            </SelectItem>
          </SelectContent>
        </Select>

        <label class="pi-field-inline">
          <Switch
            :checked="userApprovesConfirm"
            :disabled="!hasUI"
            :aria-label="copy.confirmSwitchAria"
            @checked-change="(v: boolean) => (userApprovesConfirm = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>{{ hasUI ? copy.confirmApproveLabel : copy.confirmNoUiLabel }}</span>
        </label>
      </div>
    </div>

    <div class="ef-meta-strip">
      <span class="pi-chip" :class="isFailClosed ? 'rose' : 'teal'">
        {{ isFailClosed ? copy.policyFailClosed : copy.policyFailOpen }}
      </span>
      <span class="pi-chip" :class="hasUI ? 'blue' : 'amber'">
        ctx.mode = "{{ runMode }}" · ctx.hasUI = {{ hasUI }}
      </span>
      <span class="pi-chip" :class="trace.executeRuns ? 'green' : 'rose'">
        {{
          selectedEvent === 'tool_call'
            ? trace.executeRuns
              ? copy.outcomeToolRuns
              : copy.outcomeToolSkipped
            : selectedEvent === 'user_bash'
              ? trace.executeRuns
                ? copy.outcomeBashRuns
                : copy.outcomeBashSkipped
              : trace.executeRuns
                ? copy.outcomeFlowContinues
                : copy.outcomeFlowShortCircuit
        }}
      </span>
    </div>

    <div class="ef-chain">
      <div class="pi-lab-card ef-stage">
        <h4>{{ copy.stage1Title }}</h4>
        <span class="pi-chip gray">
          {{ selectedEvent === 'tool_call' ? copy.stage1ToolChip : `emit("${selectedEvent}")` }}
        </span>
        <p class="ef-p">
          {{ selectedEvent === 'tool_call' ? copy.stage1ToolDesc : copy.stage1OtherDesc }}
        </p>
      </div>

      <div class="pi-lab-card ef-stage" :class="`border-${trace.stepA.chipTone}`">
        <h4>{{ copy.stage2Title }}</h4>
        <span class="pi-chip" :class="trace.stepA.chipTone">{{ trace.stepA.chip }}</span>
        <p class="ef-p">{{ trace.stepA.detail }}</p>
      </div>

      <div class="pi-lab-card ef-stage" :class="[`border-${trace.stepB.chipTone}`, { 'is-skipped': !trace.stepB.ran }]">
        <h4>{{ copy.stage3Title }}</h4>
        <span class="pi-chip" :class="trace.stepB.chipTone">{{ trace.stepB.chip }}</span>
        <p class="ef-p">{{ trace.stepB.detail }}</p>
      </div>
    </div>

    <div class="pi-lab-card">
      <h4>{{ copy.stage4Title }}</h4>
      <pre class="pi-code-mini">{{ stage4Code }}</pre>
    </div>

    <motion.div
      :key="`${selectedEvent}-${runMode}-${extAAction}-${extBAction}-${userApprovesConfirm}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${trace.invariantTone}`"
      aria-live="polite"
    >
      {{ trace.finalVerdict }}
    </motion.div>
  </div>
</template>

<style scoped>
.ef-controls-col {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.ef-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
}

.ef-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.ef-meta-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ef-chain {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.ef-stage {
  border-top: 3px solid var(--ui-border);
}

.ef-stage.border-teal {
  border-top-color: var(--pi-teal-border);
}

.ef-stage.border-amber {
  border-top-color: var(--pi-amber-border);
}

.ef-stage.border-rose {
  border-top-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.ef-stage.border-violet {
  border-top-color: var(--pi-violet-border);
  background: var(--pi-violet-bg);
}

.ef-stage.is-skipped {
  opacity: 0.5;
  border-style: dashed;
}

.ef-p {
  margin: 6px 0 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}

@media (max-width: 720px) {
  .ef-chain {
    grid-template-columns: 1fr;
  }
}
</style>
