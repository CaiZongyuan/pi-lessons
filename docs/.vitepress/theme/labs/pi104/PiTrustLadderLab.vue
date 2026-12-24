<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import { Checkbox, CheckboxIndicator, type CheckedState } from '@ui-sdk/vue/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/vue/select'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  PI_TRUST_LADDER_LAB_COPY,
  type CliFlag,
  type DefaultTrust,
  type HookVerdict,
  type RunMode,
  type StoredTrust,
  type TrustDecision,
} from './PiTrustLadderLab.i18n'

interface LadderRung {
  readonly step: number
  readonly id: string
  readonly title: string
  readonly rule: string
  readonly status: 'passed' | 'winner' | 'skipped'
  readonly outcome: string
}

const copy = useLocalizedCopy(PI_TRUST_LADDER_LAB_COPY)

const cliItems = computed(() => [...copy.value.cliItems])
const defaultTrustItems = computed(() => [...copy.value.defaultTrustItems])
const modeItems = computed(() => [...copy.value.modeItems])
const hookItems = computed(() => [...copy.value.hookItems])
const storeItems = computed(() => [...copy.value.storeItems])

const hasEmptyPiDir = ref(false)
const hasSettingsSessionDir = ref(true)
const hasExtensionsDir = ref(true)
const hasAgentsMd = ref(true)
const hasOuterSkills = ref(false)

const cliFlag = ref<CliFlag>('none')
const defaultProjectTrust = ref<DefaultTrust>('ask')
const runMode = ref<RunMode>('headless')
const preTrustHook = ref<HookVerdict>('undecided')
const storedTrust = ref<StoredTrust>('none')

function applyPreset(name: 'untrusted-clone' | 'empty-pi-agents' | 'outer-skills' | 'cli-no-approve') {
  if (name === 'untrusted-clone') {
    hasEmptyPiDir.value = false
    hasSettingsSessionDir.value = true
    hasExtensionsDir.value = true
    hasAgentsMd.value = true
    hasOuterSkills.value = false
    cliFlag.value = 'none'
    defaultProjectTrust.value = 'ask'
    runMode.value = 'headless'
    preTrustHook.value = 'undecided'
    storedTrust.value = 'none'
  } else if (name === 'empty-pi-agents') {
    hasEmptyPiDir.value = true
    hasSettingsSessionDir.value = false
    hasExtensionsDir.value = false
    hasAgentsMd.value = true
    hasOuterSkills.value = false
    cliFlag.value = 'none'
    defaultProjectTrust.value = 'ask'
    runMode.value = 'interactive'
    preTrustHook.value = 'undecided'
    storedTrust.value = 'none'
  } else if (name === 'outer-skills') {
    hasEmptyPiDir.value = false
    hasSettingsSessionDir.value = false
    hasExtensionsDir.value = false
    hasAgentsMd.value = false
    hasOuterSkills.value = true
    cliFlag.value = 'none'
    defaultProjectTrust.value = 'ask'
    runMode.value = 'interactive'
    preTrustHook.value = 'undecided'
    storedTrust.value = 'none'
  } else {
    hasEmptyPiDir.value = true
    hasSettingsSessionDir.value = false
    hasExtensionsDir.value = false
    hasAgentsMd.value = true
    hasOuterSkills.value = false
    cliFlag.value = 'no-approve'
    defaultProjectTrust.value = 'always'
    runMode.value = 'interactive'
    preTrustHook.value = 'yes'
    storedTrust.value = 'parent-true'
  }
}

const hasTrustRequiringResources = computed(
  () => hasSettingsSessionDir.value || hasExtensionsDir.value || hasOuterSkills.value,
)

const evaluation = computed(() => {
  const c = copy.value
  let winnerStep = 6
  let decision: TrustDecision = 'untrusted'
  let reason = ''

  if (cliFlag.value === 'approve') {
    winnerStep = 1
    decision = 'trusted'
    reason = c.reasons.cliApprove
  } else if (cliFlag.value === 'no-approve') {
    winnerStep = 1
    decision = 'untrusted'
    reason = c.reasons.cliNoApprove
  } else if (!hasTrustRequiringResources.value) {
    winnerStep = 2
    decision = 'trusted'
    reason = c.reasons.noTrustResources
  } else if (preTrustHook.value === 'yes') {
    winnerStep = 3
    decision = 'trusted'
    reason = c.reasons.hookYes
  } else if (preTrustHook.value === 'no') {
    winnerStep = 3
    decision = 'untrusted'
    reason = c.reasons.hookNo
  } else if (storedTrust.value === 'parent-true') {
    winnerStep = 4
    decision = 'trusted'
    reason = c.reasons.storeParentTrue
  } else if (storedTrust.value === 'cwd-false') {
    winnerStep = 4
    decision = 'untrusted'
    reason = c.reasons.storeCwdFalse
  } else if (defaultProjectTrust.value === 'always') {
    winnerStep = 5
    decision = 'trusted'
    reason = c.reasons.defaultAlways
  } else if (defaultProjectTrust.value === 'never') {
    winnerStep = 5
    decision = 'untrusted'
    reason = c.reasons.defaultNever
  } else if (runMode.value === 'headless') {
    winnerStep = 6
    decision = 'untrusted'
    reason = c.reasons.headless
  } else {
    winnerStep = 6
    decision = 'prompt'
    reason = c.reasons.prompt
  }

  const rawRungs: ReadonlyArray<{ step: number; id: string; title: string; rule: string; outcome: string }> = [
    {
      step: 1,
      id: 'cli',
      title: c.rungs.cli.title,
      rule: c.rungs.cli.rule,
      outcome:
        cliFlag.value === 'approve'
          ? c.rungs.cli.outcomeApprove
          : cliFlag.value === 'no-approve'
            ? c.rungs.cli.outcomeNoApprove
            : c.rungs.cli.outcomeNone,
    },
    {
      step: 2,
      id: 'resources',
      title: c.rungs.resources.title,
      rule: c.rungs.resources.rule,
      outcome: hasTrustRequiringResources.value
        ? c.rungs.resources.outcomeDetected
        : c.rungs.resources.outcomeNone,
    },
    {
      step: 3,
      id: 'hook',
      title: c.rungs.hook.title,
      rule: c.rungs.hook.rule,
      outcome:
        preTrustHook.value === 'yes'
          ? c.rungs.hook.outcomeYes
          : preTrustHook.value === 'no'
            ? c.rungs.hook.outcomeNo
            : c.rungs.hook.outcomeUndecided,
    },
    {
      step: 4,
      id: 'store',
      title: c.rungs.store.title,
      rule: c.rungs.store.rule,
      outcome:
        storedTrust.value === 'parent-true'
          ? c.rungs.store.outcomeParentTrue
          : storedTrust.value === 'cwd-false'
            ? c.rungs.store.outcomeCwdFalse
            : c.rungs.store.outcomeNone,
    },
    {
      step: 5,
      id: 'default',
      title: c.rungs.default.title,
      rule: c.rungs.default.rule,
      outcome:
        defaultProjectTrust.value === 'always'
          ? c.rungs.default.outcomeAlways
          : defaultProjectTrust.value === 'never'
            ? c.rungs.default.outcomeNever
            : c.rungs.default.outcomeAsk,
    },
    {
      step: 6,
      id: 'prompt',
      title: c.rungs.prompt.title,
      rule: c.rungs.prompt.rule,
      outcome:
        runMode.value === 'headless'
          ? c.rungs.prompt.outcomeHeadless
          : c.rungs.prompt.outcomeInteractive,
    },
  ]

  const rungs: LadderRung[] = rawRungs.map((r) => ({
    ...r,
    status: r.step < winnerStep ? 'passed' : r.step === winnerStep ? 'winner' : 'skipped',
  }))

  return { winnerStep, decision, reason, rungs }
})

const isEffectivelyTrusted = computed(() => evaluation.value.decision === 'trusted')

const bypassAuditItems = computed(() => {
  const c = copy.value.audit
  const items: Array<{ id: string; title: string; detail: string }> = []
  if (hasAgentsMd.value) {
    items.push({
      id: 'agents-md',
      title: c.agentsMdTitle,
      detail: c.agentsMdDetail,
    })
  }
  if (hasSettingsSessionDir.value) {
    items.push({
      id: 'session-dir',
      title: c.sessionDirTitle,
      detail: c.sessionDirDetail,
    })
  }
  return items
})

function onEmptyPiDirChange(v: CheckedState) {
  hasEmptyPiDir.value = v === true
}

function onSettingsSessionDirChange(v: CheckedState) {
  hasSettingsSessionDir.value = v === true
}

function onExtensionsDirChange(v: CheckedState) {
  hasExtensionsDir.value = v === true
}

function onAgentsMdChange(v: CheckedState) {
  hasAgentsMd.value = v === true
}

function onOuterSkillsChange(v: CheckedState) {
  hasOuterSkills.value = v === true
}

function onCliChange(v: string | null) {
  if (v === 'none' || v === 'approve' || v === 'no-approve') cliFlag.value = v
}

function onDefaultTrustChange(v: string | null) {
  if (v === 'ask' || v === 'always' || v === 'never') defaultProjectTrust.value = v
}

function onModeChange(v: string | null) {
  if (v === 'interactive' || v === 'headless') runMode.value = v
}

function onHookChange(v: string | null) {
  if (v === 'undecided' || v === 'yes' || v === 'no') preTrustHook.value = v
}

function onStoreChange(v: string | null) {
  if (v === 'none' || v === 'parent-true' || v === 'cwd-false') storedTrust.value = v
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-presets" role="group" :aria-label="copy.presets.groupAria">
      <span class="pi-lab-label">{{ copy.presets.label }}</span>
      <Button @click="applyPreset('untrusted-clone')">{{ copy.presets.untrustedClone }}</Button>
      <Button @click="applyPreset('empty-pi-agents')">{{ copy.presets.emptyPiAgents }}</Button>
      <Button @click="applyPreset('outer-skills')">{{ copy.presets.outerSkills }}</Button>
      <Button @click="applyPreset('cli-no-approve')">{{ copy.presets.cliNoApprove }}</Button>
      <Button @click="applyPreset('untrusted-clone')">{{ copy.presets.reset }}</Button>
    </div>

    <div class="pi-lab-card">
      <h4>{{ copy.repoSection.heading }}</h4>
      <div class="checkbox-grid">
        <label class="pi-field-inline">
          <Checkbox
            :checked="hasEmptyPiDir"
            :aria-label="copy.repoSection.emptyPiDirAria"
            @checked-change="onEmptyPiDirChange"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>{{ copy.repoSection.emptyPiDirLabel }}</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="hasSettingsSessionDir"
            :aria-label="copy.repoSection.settingsSessionDirAria"
            @checked-change="onSettingsSessionDirChange"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>{{ copy.repoSection.settingsSessionDirLabel }}</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="hasExtensionsDir"
            :aria-label="copy.repoSection.extensionsDirAria"
            @checked-change="onExtensionsDirChange"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>.pi/extensions/</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="hasAgentsMd"
            :aria-label="copy.repoSection.agentsMdAria"
            @checked-change="onAgentsMdChange"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>AGENTS.md</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="hasOuterSkills"
            :aria-label="copy.repoSection.outerSkillsAria"
            @checked-change="onOuterSkillsChange"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>{{ copy.repoSection.outerSkillsLabel }}</span>
        </label>
      </div>
    </div>

    <div class="pi-lab-controls select-grid">
      <Select :value="cliFlag" :items="cliItems" @value-change="onCliChange">
        <SelectLabel>{{ copy.selectLabels.cliFlag }}</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in cliItems" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Select :value="preTrustHook" :items="hookItems" @value-change="onHookChange">
        <SelectLabel>{{ copy.selectLabels.preTrustHook }}</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in hookItems" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Select :value="storedTrust" :items="storeItems" @value-change="onStoreChange">
        <SelectLabel>{{ copy.selectLabels.storedTrust }}</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in storeItems" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Select :value="defaultProjectTrust" :items="defaultTrustItems" @value-change="onDefaultTrustChange">
        <SelectLabel>{{ copy.selectLabels.defaultProjectTrust }}</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in defaultTrustItems" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Select :value="runMode" :items="modeItems" @value-change="onModeChange">
        <SelectLabel>{{ copy.selectLabels.runMode }}</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in modeItems" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <div
      class="pi-lab-invariant"
      :class="
        evaluation.decision === 'trusted'
          ? 'tone-teal'
          : evaluation.decision === 'prompt'
            ? 'tone-amber'
            : 'tone-rose'
      "
      aria-live="polite"
    >
      <strong>{{ copy.invariant.winnerHeading(evaluation.winnerStep) }}</strong>
      {{
        evaluation.decision === 'trusted'
          ? copy.invariant.decisionTrusted
          : evaluation.decision === 'prompt'
            ? copy.invariant.decisionPrompt
            : copy.invariant.decisionUntrusted
      }}
      — {{ evaluation.reason }}
    </div>

    <section class="pi-lab-card" :aria-label="copy.ladder.sectionAria">
      <div class="ladder-head">
        <h4>{{ copy.ladder.heading }}</h4>
        <span
          class="pi-chip"
          :class="
            evaluation.decision === 'trusted'
              ? 'teal'
              : evaluation.decision === 'prompt'
                ? 'amber'
                : 'rose'
          "
        >
          {{
            evaluation.decision === 'trusted'
              ? copy.ladder.finalTrusted
              : evaluation.decision === 'prompt'
                ? copy.ladder.finalPrompt
                : copy.ladder.finalUntrusted
          }}
        </span>
      </div>

      <ol class="ladder-list">
        <li
          v-for="rung in evaluation.rungs"
          :key="rung.id"
          class="ladder-rung"
          :class="[
            `is-${rung.status}`,
            rung.status === 'winner'
              ? evaluation.decision === 'trusted'
                ? 'win-teal'
                : evaluation.decision === 'prompt'
                  ? 'win-amber'
                  : 'win-rose'
              : '',
          ]"
        >
          <div class="rung-main">
            <strong>{{ rung.title }}</strong>
            <span>{{ rung.rule }}</span>
          </div>
          <span
            class="pi-chip"
            :class="
              rung.status === 'winner'
                ? evaluation.decision === 'trusted'
                  ? 'teal'
                  : evaluation.decision === 'prompt'
                    ? 'amber'
                    : 'rose'
                : 'gray'
            "
          >
            {{ rung.status === 'skipped' ? copy.ladder.skippedOutcome : rung.outcome }}
          </span>
        </li>
      </ol>
    </section>

    <section
      v-if="bypassAuditItems.length > 0"
      class="audit-strip"
      role="region"
      :aria-label="copy.audit.sectionAria"
    >
      <div class="audit-head">
        <span class="pi-chip rose">{{ copy.audit.chip }}</span>
        <strong>
          {{ isEffectivelyTrusted ? copy.audit.headingTrusted : copy.audit.headingUntrusted }}
        </strong>
      </div>
      <ul class="audit-list">
        <li v-for="item in bypassAuditItems" :key="item.id">
          <code>{{ item.title }}</code> — {{ item.detail }}
        </li>
      </ul>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" :aria-label="copy.gates.sectionAria">
        <h4>{{ copy.gates.heading }}</h4>
        <ul class="gate-list">
          <li>
            <span class="pi-chip" :class="hasExtensionsDir && isEffectivelyTrusted ? 'teal' : 'gray'">
              .pi/extensions/
            </span>
            <span>
              {{
                !hasExtensionsDir
                  ? copy.gates.extensionsAbsent
                  : isEffectivelyTrusted
                    ? copy.gates.extensionsLoaded
                    : copy.gates.extensionsBlocked
              }}
            </span>
          </li>
          <li>
            <span class="pi-chip" :class="hasSettingsSessionDir && isEffectivelyTrusted ? 'teal' : 'gray'">
              {{ copy.gates.settingsChip }}
            </span>
            <span>
              {{
                !hasSettingsSessionDir
                  ? copy.gates.settingsAbsent
                  : isEffectivelyTrusted
                    ? copy.gates.settingsMerged
                    : copy.gates.settingsCleared
              }}
            </span>
          </li>
        </ul>
      </section>

      <section class="pi-lab-card" :aria-label="copy.boundary.sectionAria">
        <h4>{{ copy.boundary.heading }}</h4>
        <p class="boundary-note">
          <template v-if="hasOuterSkills">
            <span class="pi-chip amber">{{ copy.boundary.triggeredChip }}</span>
            <code>hasTrustRequiringProjectResources()</code>{{ copy.boundary.triggeredDetail }}
          </template>
          <template v-else>
            {{ copy.boundary.untriggeredPrefix }}<code>../.agents/skills</code>{{ copy.boundary.untriggeredSuffix }}
          </template>
        </p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.checkbox-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
}
.select-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 10px 12px;
}
.select-grid :deep([data-slot="select"]) {
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
}
.select-grid :deep([data-slot="select-trigger"]) {
  width: 100%;
  min-width: 0;
}
.ladder-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.ladder-head h4 {
  margin: 0;
}
.ladder-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ladder-rung {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 7px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 12.5px;
  transition: opacity 0.14s ease, border-color 0.14s ease;
}
.ladder-rung.is-skipped {
  opacity: 0.48;
}
.ladder-rung.win-teal {
  border-color: var(--pi-teal-border);
  border-left: 3px solid var(--pi-teal-border);
  background: var(--pi-teal-bg);
  color: var(--pi-teal-ink);
}
.ladder-rung.win-amber {
  border-color: var(--pi-amber-border);
  border-left: 3px solid var(--pi-amber-border);
  background: var(--pi-amber-bg);
  color: var(--pi-amber-ink);
}
.ladder-rung.win-rose {
  border-color: var(--pi-rose-border);
  border-left: 3px solid var(--pi-rose-border);
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
}
.rung-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.rung-main strong {
  font: 600 12.5px/1.35 var(--vp-font-family-mono);
}
.rung-main span {
  font-size: 12px;
  color: var(--ui-muted-foreground);
}
.audit-strip {
  padding: 10px 12px;
  border: 1.5px solid var(--pi-rose-border);
  border-left: 4px solid var(--pi-rose-border);
  border-radius: var(--ui-radius);
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.audit-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
}
.audit-list {
  margin: 0;
  padding-left: 18px;
  font-size: 12.5px;
  line-height: 1.55;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.gate-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 12.5px;
}
.gate-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.boundary-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ui-muted-foreground);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}
</style>
