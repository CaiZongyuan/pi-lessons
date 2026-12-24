<script setup lang="ts">
import { computed, ref } from 'vue'
import { Checkbox, CheckboxIndicator, type CheckedState } from '@ui-sdk/vue/checkbox'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  DURABLE_TASK_STEP_CHECK_COPY,
  STATE_ORDER,
  type CommitTargetKind,
  type PresetId,
  type TaskStateName,
} from './DurableTaskStepCheckLab.i18n'

const copy = useLocalizedCopy(DURABLE_TASK_STEP_CHECK_COPY)

const checkpointChanged = ref(false)
const wroteSideData = ref(true)
const committedWaitOrTerminal = ref(false)
const commitTargetKind = ref<CommitTargetKind>('terminal')
const phaseThrew = ref(false)
const abortRequested = ref(false)
const harnessClosing = ref(false)
const hasLiveChildren = ref(false)

function setFlag(target: { value: boolean }, next: CheckedState) {
  target.value = next === true
}
function setCommitTarget(next: string | null) {
  if (next === 'terminal' || next === 'waiting') commitTargetKind.value = next
}

interface PresetSpec {
  id: PresetId
  apply: () => void
}

const PRESETS: readonly PresetSpec[] = [
  {
    id: 'doc-only',
    apply: () => {
      checkpointChanged.value = false
      wroteSideData.value = true
      committedWaitOrTerminal.value = false
      commitTargetKind.value = 'terminal'
      phaseThrew.value = false
      abortRequested.value = false
      harnessClosing.value = false
      hasLiveChildren.value = false
    },
  },
  {
    id: 'checkpoint-then-throw',
    apply: () => {
      checkpointChanged.value = true
      wroteSideData.value = false
      committedWaitOrTerminal.value = false
      commitTargetKind.value = 'terminal'
      phaseThrew.value = true
      abortRequested.value = false
      harnessClosing.value = false
      hasLiveChildren.value = false
    },
  },
  {
    id: 'terminal-then-throw',
    apply: () => {
      checkpointChanged.value = false
      wroteSideData.value = true
      committedWaitOrTerminal.value = true
      commitTargetKind.value = 'terminal'
      phaseThrew.value = true
      abortRequested.value = false
      harnessClosing.value = false
      hasLiveChildren.value = false
    },
  },
  {
    id: 'close-no-outcome',
    apply: () => {
      checkpointChanged.value = true
      wroteSideData.value = false
      committedWaitOrTerminal.value = false
      commitTargetKind.value = 'terminal'
      phaseThrew.value = true
      abortRequested.value = true
      harnessClosing.value = true
      hasLiveChildren.value = false
    },
  },
]

interface RuleRow {
  num: number
  title: string
  conditionText: string
  actionText: string
  matched: boolean
}

const ruleRows = computed<RuleRow[]>(() => {
  const r = copy.value.rules
  return [
    {
      num: 1,
      title: r.r1Title,
      conditionText: r.r1Condition,
      actionText: r.r1Action,
      matched: committedWaitOrTerminal.value,
    },
    {
      num: 2,
      title: r.r2Title,
      conditionText: 'harnessClosing === true',
      actionText: r.r2Action,
      matched: harnessClosing.value,
    },
    {
      num: 3,
      title: r.r3Title,
      conditionText: 'abortRequested === true',
      actionText: r.r3Action,
      matched: abortRequested.value,
    },
    {
      num: 4,
      title: r.r4Title,
      conditionText: 'phaseThrew === true',
      actionText: hasLiveChildren.value ? r.r4ActionWithChildren : r.r4ActionTerminal,
      matched: phaseThrew.value,
    },
    {
      num: 5,
      title: r.r5Title,
      conditionText: 'checkpointChanged === true',
      actionText: r.r5Action,
      matched: checkpointChanged.value,
    },
    {
      num: 6,
      title: r.r6Title,
      conditionText: r.r6Condition,
      actionText: hasLiveChildren.value ? r.r6ActionWithChildren : r.r6ActionTerminal,
      matched: true,
    },
  ]
})

const winningRuleNum = computed(() => ruleRows.value.find((r) => r.matched)?.num ?? 6)

const evaluation = computed<{
  nextState: TaskStateName
  reopenNote?: string
  outcomeJson: string
  tone: 'teal' | 'amber' | 'rose'
  summary: string
}>(() => {
  const ev = copy.value.evaluation
  const win = winningRuleNum.value
  if (win === 1) {
    if (commitTargetKind.value === 'waiting') {
      return {
        nextState: 'waiting',
        outcomeJson: ev.rule1WaitingOutcome,
        tone: 'teal',
        summary: ev.rule1WaitingSummary(phaseThrew.value),
      }
    }
    const held = hasLiveChildren.value
    return {
      nextState: held ? 'completing' : 'terminal',
      outcomeJson: '{ "status": "completed", "result": { "receipt": 500 } }',
      tone: held ? 'amber' : 'teal',
      summary: ev.rule1TerminalSummary(phaseThrew.value, held),
    }
  }
  if (win === 2) {
    return {
      nextState: 'pending',
      reopenNote: ev.rule2ReopenNote,
      outcomeJson: ev.rule2Outcome,
      tone: 'amber',
      summary: ev.rule2Summary,
    }
  }
  if (win === 3) {
    return {
      nextState: 'pending',
      reopenNote: hasLiveChildren.value ? ev.rule3ReopenNoteWithChildren : ev.rule3ReopenNoteDirect,
      outcomeJson: ev.rule3Outcome,
      tone: 'amber',
      summary: ev.rule3Summary(hasLiveChildren.value),
    }
  }
  if (win === 4) {
    const held = hasLiveChildren.value
    return {
      nextState: held ? 'completing' : 'terminal',
      outcomeJson: '{ "status": "faulted", "error": { "message": "Uncaught phase error" } }',
      tone: 'rose',
      summary: ev.rule4Summary(checkpointChanged.value, held),
    }
  }
  if (win === 5) {
    return {
      nextState: 'running',
      outcomeJson: ev.rule5Outcome,
      tone: 'teal',
      summary: ev.rule5Summary,
    }
  }
  const held = hasLiveChildren.value
  return {
    nextState: held ? 'completing' : 'terminal',
    outcomeJson: '{ "status": "faulted", "error": { "message": "phase returned without durable progress" } }',
    tone: 'rose',
    summary: ev.rule6Summary(wroteSideData.value, held),
  }
})

const states = computed(() =>
  STATE_ORDER.map((id) => ({
    id,
    label: copy.value.states[id].label,
    group: copy.value.states[id].group,
  })),
)
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <div class="control-row">
        <span class="pi-lab-label">{{ copy.presetsLabel }}</span>
        <Toolbar :aria-label="copy.presetsToolbarAria">
          <ToolbarButton
            v-for="item in PRESETS"
            :key="item.id"
            @click="item.apply()"
          >
            {{ copy.presets[item.id] }}
          </ToolbarButton>
        </Toolbar>
      </div>

      <div class="checkbox-grid">
        <label class="pi-field-inline">
          <Checkbox
            :checked="checkpointChanged"
            :aria-label="copy.checkboxes.checkpointChanged"
            @checked-change="(v: CheckedState) => { checkpointChanged = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>{{ copy.checkboxes.checkpointChanged }}</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="wroteSideData"
            :aria-label="copy.checkboxes.wroteSideData"
            @checked-change="(v: CheckedState) => { wroteSideData = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>{{ copy.checkboxes.wroteSideData }}</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="committedWaitOrTerminal"
            :aria-label="copy.checkboxes.committedWaitOrTerminal"
            @checked-change="(v: CheckedState) => { committedWaitOrTerminal = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>{{ copy.checkboxes.committedWaitOrTerminal }}</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="phaseThrew"
            :aria-label="copy.checkboxes.phaseThrew"
            @checked-change="(v: CheckedState) => { phaseThrew = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>{{ copy.checkboxes.phaseThrew }}</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="abortRequested"
            :aria-label="copy.checkboxes.abortRequested"
            @checked-change="(v: CheckedState) => { abortRequested = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>{{ copy.checkboxes.abortRequested }}</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="harnessClosing"
            :aria-label="copy.checkboxes.harnessClosing"
            @checked-change="(v: CheckedState) => { harnessClosing = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>{{ copy.checkboxes.harnessClosing }}</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="hasLiveChildren"
            :aria-label="copy.checkboxes.hasLiveChildren"
            @checked-change="(v: CheckedState) => { hasLiveChildren = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>{{ copy.checkboxes.hasLiveChildren }}</span>
        </label>
      </div>

      <div v-if="committedWaitOrTerminal" class="control-row">
        <span class="pi-lab-label">{{ copy.commitTargetLabel }}</span>
        <SegmentedControl
          :value="commitTargetKind"
          :aria-label="copy.commitTargetAria"
          @value-change="setCommitTarget"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="terminal">{{ copy.commitTargetOptions.terminal }}</SegmentedControlItem>
          <SegmentedControlItem value="waiting">{{ copy.commitTargetOptions.waiting }}</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>

    <section class="pi-lab-card">
      <div class="card-head">
        <h4>{{ copy.statesCardHeading }}</h4>
        <div class="flag-group">
          <span v-if="abortRequested" class="pi-chip rose">{{ copy.abortFlagChip }}</span>
          <span v-if="hasLiveChildren" class="pi-chip amber">{{ copy.liveChildrenChip }}</span>
        </div>
      </div>

      <div class="state-machine-strip">
        <div
          v-for="st in states"
          :key="st.id"
          class="state-node"
          :class="{
            'is-active': evaluation.nextState === st.id,
            'is-rose': evaluation.nextState === st.id && evaluation.tone === 'rose',
            'is-amber': evaluation.nextState === st.id && evaluation.tone === 'amber',
            'is-teal': evaluation.nextState === st.id && evaluation.tone === 'teal',
          }"
        >
          <span class="state-group">{{ st.group }}</span>
          <strong class="state-id">{{ st.id }}</strong>
          <span class="state-zh">{{ st.label }}</span>
          <span v-if="evaluation.nextState === st.id" class="pi-chip" :class="evaluation.tone">
            {{ copy.landingBadge }}
          </span>
        </div>
      </div>

      <div class="outcome-bar">
        <span class="pi-lab-label">{{ copy.persistedOutcomeLabel }}</span>
        <code class="outcome-code">{{ evaluation.outcomeJson }}</code>
        <span v-if="evaluation.reopenNote" class="pi-chip amber">{{ evaluation.reopenNote }}</span>
      </div>
    </section>

    <section class="pi-lab-card">
      <h4>{{ copy.rulesCardHeading }}</h4>
      <div class="rule-table">
        <div
          v-for="row in ruleRows"
          :key="row.num"
          class="rule-row"
          :class="{
            'is-winner': row.num === winningRuleNum,
            'is-winner-rose': row.num === winningRuleNum && evaluation.tone === 'rose',
            'is-winner-amber': row.num === winningRuleNum && evaluation.tone === 'amber',
            'is-winner-teal': row.num === winningRuleNum && evaluation.tone === 'teal',
            'is-shadowed': row.num > winningRuleNum && row.matched,
          }"
        >
          <span class="rule-num">#{{ row.num }}</span>
          <div class="rule-main">
            <strong>{{ row.title }}</strong>
            <span class="rule-action">{{ row.actionText }}</span>
          </div>
          <span
            class="pi-chip"
            :class="
              row.num === winningRuleNum
                ? evaluation.tone
                : row.num > winningRuleNum && row.matched
                  ? 'amber'
                  : 'gray'
            "
          >
            {{
              row.num === winningRuleNum
                ? copy.ruleStatus.winner
                : row.num > winningRuleNum && row.matched
                  ? copy.ruleStatus.shadowed
                  : copy.ruleStatus.unmatched
            }}
          </span>
        </div>
      </div>
    </section>

    <div
      class="pi-lab-invariant"
      :class="{
        'tone-teal': evaluation.tone === 'teal',
        'tone-amber': evaluation.tone === 'amber',
        'tone-rose': evaluation.tone === 'rose',
      }"
    >
      {{ evaluation.summary }}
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
.checkbox-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
  gap: 8px 12px;
  width: 100%;
  padding-top: 4px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
.card-head h4 {
  margin: 0;
}
.flag-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.state-machine-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(112px, 1fr));
  gap: 8px;
}
.state-node {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: 8px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 3px;
  background: var(--ui-surface);
}
.state-node.is-teal {
  border: 2px solid var(--pi-teal-border);
  background: var(--pi-teal-bg);
}
.state-node.is-amber {
  border: 2px solid var(--pi-amber-border);
  background: var(--pi-amber-bg);
}
.state-node.is-rose {
  border: 2px solid var(--pi-rose-border);
  background: var(--pi-rose-bg);
}
.state-group {
  font: 500 10.5px/1.2 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
.state-id {
  font: 600 13px/1.3 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}
.state-zh {
  font-size: 11.5px;
  color: var(--ui-muted-foreground);
}
.outcome-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
}
.outcome-code {
  font: 400 12px/1.4 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}
.rule-table {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.rule-row {
  display: grid;
  grid-template-columns: 32px 1fr auto;
  align-items: center;
  gap: 8px;
  padding: 7px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 12.5px;
}
.rule-row.is-winner-teal {
  border-color: var(--pi-teal-border);
  background: var(--pi-teal-bg);
}
.rule-row.is-winner-amber {
  border-color: var(--pi-amber-border);
  background: var(--pi-amber-bg);
}
.rule-row.is-winner-rose {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}
.rule-row.is-shadowed {
  border-style: dashed;
  opacity: 0.78;
}
.rule-num {
  font: 700 12px/1.2 var(--vp-font-family-mono);
  color: var(--ui-primary);
}
.rule-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.rule-action {
  font-size: 12px;
  color: var(--ui-muted-foreground);
}
@media (max-width: 600px) {
  .rule-row {
    grid-template-columns: 28px 1fr;
  }
}
</style>
