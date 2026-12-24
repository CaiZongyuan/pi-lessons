<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import { Button } from '@ui-sdk/vue/button'
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@ui-sdk/vue/meter'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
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
import {
  ROAM_CHORD_RELOAD_COPY,
  type PhaseId,
  type PhaseMeta,
} from './RoamChordReloadLab.i18n'

type ScenarioId = 'normal' | 'staging-rollback' | 'drain-timeout' | 'base-src'
type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

const copy = useLocalizedCopy(ROAM_CHORD_RELOAD_COPY)
const PHASES = computed<readonly PhaseMeta[]>(() => copy.value.phases)

const DRAIN_LIMIT_MS = 5000

const scenario = ref<ScenarioId>('normal')
const phase = ref<PhaseId>('rollout')
const hasInFlightOld = ref<boolean>(true)

function isScenario(v: string | null): v is ScenarioId {
  return v === 'normal' || v === 'staging-rollback' || v === 'drain-timeout' || v === 'base-src'
}

function isPhase(v: string | null): v is PhaseId {
  return v === 'load' || v === 'staging' || v === 'commit' || v === 'rollout'
}

function onScenarioChange(v: string | null) {
  if (!isScenario(v)) return
  scenario.value = v
  if (v === 'drain-timeout') {
    hasInFlightOld.value = true
    phase.value = 'rollout'
  } else if (v === 'staging-rollback') {
    phase.value = 'staging'
  } else if (v === 'base-src') {
    phase.value = 'load'
  } else {
    phase.value = 'rollout'
  }
}

function onPhaseChange(v: string | null) {
  if (isPhase(v)) phase.value = v
}

function resetLab() {
  scenario.value = 'normal'
  phase.value = 'rollout'
  hasInFlightOld.value = true
}

const phaseNum = computed(() => PHASES.value.find((p) => p.id === phase.value)?.index ?? 1)

const model = computed(() => {
  const c = copy.value
  const sc = scenario.value
  const step = phaseNum.value
  const oldCall = hasInFlightOld.value

  const isBase = sc === 'base-src'
  const isRollback = sc === 'staging-rollback'
  const isTimeout = sc === 'drain-timeout'

  const drainMs = !oldCall || isBase ? 0 : isTimeout ? 6500 : 1200
  const hitSealTimeout = !isBase && oldCall && isTimeout

  const providerVer = isBase || isRollback ? c.verV1Kept : step >= 3 ? c.verV2Switched : c.verV1ToV2Staging
  const consumerVer = isBase || isRollback ? c.verV1ClosureRollback : step >= 3 ? c.verV2Switched : c.verV1ToV2Staging
  const webUiVer = isBase
    ? c.verWebUiBlocked
    : step >= 4
      ? c.verWebUiRemounted
      : step >= 3
        ? c.verWebUiCommittedPending
        : c.verWebUiBuilding

  const pluginBadges: Array<{ name: string; version: string; tone: Tone }> = [
    {
      name: 'Provider (pi.docs)',
      version: isBase ? c.verV1PendingRestart : isRollback ? c.verV1StagingThrowRollback : providerVer,
      tone: isBase ? 'amber' : isRollback ? 'rose' : step >= 3 ? 'forest' : 'blue',
    },
    {
      name: 'Consumer (pi.agent)',
      version: isBase
        ? c.verV1PendingRestart
        : isRollback
          ? step >= 2
            ? c.verV1ClosureCascadeRollback
            : c.verV1ToV2Candidate
          : consumerVer,
      tone: isBase ? 'amber' : isRollback && step >= 2 ? 'amber' : step >= 3 ? 'forest' : 'blue',
    },
    {
      name: 'Web UI (pi.web.theme)',
      version: webUiVer,
      tone: isBase ? 'rose' : step >= 4 ? 'teal' : step >= 3 ? 'blue' : 'gray',
    },
    {
      name: 'Base (apps/roam/src/)',
      version: isBase ? c.verBaseSrcChanged : c.verBaseHashUnchanged,
      tone: isBase ? 'rose' : 'gray',
    },
  ]

  let serverStatus: { chip: string; tone: Tone; detail: string; extra: string } = {
    chip: c.standbyChip,
    tone: 'gray',
    detail: '',
    extra: '',
  }
  let workerStatus: { chip: string; tone: Tone; detail: string; extra: string } = {
    chip: c.standbyChip,
    tone: 'gray',
    detail: '',
    extra: '',
  }
  let browserStatus: { chip: string; tone: Tone; detail: string; extra: string } = {
    chip: c.standbyChip,
    tone: 'gray',
    detail: '',
    extra: '',
  }
  let invariant = ''
  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'

  if (isBase) {
    serverStatus = {
      chip: c.baseServerChip,
      tone: 'rose',
      detail: step === 1 ? c.baseServerDetailStep1 : c.baseServerDetailOther,
      extra: c.baseServerExtra,
    }
    workerStatus = { ...c.baseWorker, tone: 'amber' }
    browserStatus = { ...c.baseBrowser, tone: 'rose' }
    invariant = step === 1 ? c.baseInvariantStep1 : c.baseInvariantOther
    invariantTone = 'rose'
  } else if (step === 1) {
    serverStatus = { ...c.loadServer, tone: 'blue' }
    workerStatus = { ...c.loadWorker, tone: 'gray' }
    browserStatus = { ...c.loadBrowser, tone: 'gray' }
    invariant = c.loadInvariant
    invariantTone = 'teal'
  } else if (step === 2) {
    if (isRollback) {
      serverStatus = { ...c.stagingRollbackServer, tone: 'rose' }
      workerStatus = { ...c.stagingRollbackWorker, tone: 'amber' }
      browserStatus = { ...c.stagingRollbackBrowser, tone: 'teal' }
      invariant = c.stagingRollbackInvariant
      invariantTone = 'amber'
    } else {
      serverStatus = { ...c.stagingPassServer, tone: 'teal' }
      workerStatus = { ...c.stagingPassWorker, tone: 'teal' }
      browserStatus = { ...c.stagingPassBrowser, tone: 'gray' }
      invariant = c.stagingPassInvariant
      invariantTone = 'teal'
    }
  } else if (step === 3) {
    serverStatus = {
      chip: isRollback ? c.commitServerChipRollback : c.commitServerChipFull,
      tone: isRollback ? 'amber' : 'forest',
      detail: isRollback ? c.commitServerDetailRollback : c.commitServerDetailFull,
      extra: c.commitServerExtra,
    }
    workerStatus = {
      chip: isRollback ? c.commitWorkerChipRollback : c.commitWorkerChipFull,
      tone: isRollback ? 'teal' : 'blue',
      detail: isRollback ? c.commitWorkerDetailRollback : c.commitWorkerDetailFull,
      extra: oldCall && !isRollback ? c.commitWorkerExtraInFlight : c.commitWorkerExtraIdle,
    }
    browserStatus = { ...c.commitBrowser, tone: 'blue' }
    invariant = isRollback ? c.commitInvariantRollback : c.commitInvariantFull
    invariantTone = isRollback ? 'amber' : 'teal'
  } else {
    if (isRollback) {
      serverStatus = { ...c.rolloutRollbackServer, tone: 'amber' }
      workerStatus = { ...c.rolloutRollbackWorker, tone: 'teal' }
      browserStatus = { ...c.rolloutRollbackBrowser, tone: 'forest' }
      invariant = c.rolloutRollbackInvariant
      invariantTone = 'amber'
    } else if (!oldCall) {
      serverStatus = { ...c.rolloutImmediateServer, tone: 'forest' }
      workerStatus = { ...c.rolloutImmediateWorker, tone: 'forest' }
      browserStatus = { ...c.rolloutImmediateBrowser, tone: 'forest' }
      invariant = c.rolloutImmediateInvariant
      invariantTone = 'teal'
    } else if (hitSealTimeout) {
      serverStatus = { ...c.rolloutTimeoutServer, tone: 'rose' }
      workerStatus = { ...c.rolloutTimeoutWorker, tone: 'amber' }
      browserStatus = { ...c.rolloutTimeoutBrowser, tone: 'teal' }
      invariant = c.rolloutTimeoutInvariant
      invariantTone = 'rose'
    } else {
      serverStatus = { ...c.rolloutGracefulServer, tone: 'forest' }
      workerStatus = { ...c.rolloutGracefulWorker, tone: 'forest' }
      browserStatus = { ...c.rolloutGracefulBrowser, tone: 'forest' }
      invariant = c.rolloutGracefulInvariant
      invariantTone = 'teal'
    }
  }

  const report = {
    phase: phase.value,
    restartNeeded: isBase,
    webPublished: !isBase && step >= 4,
    upgraded: isBase
      ? []
      : isRollback
        ? step >= 3
          ? ['pi.web.theme@v2']
          : []
        : step >= 3
          ? ['pi.docs@v2', 'pi.agent@v2', 'pi.web.theme@v2']
          : [],
    keptOnV1: isBase
      ? ['pi.docs@v1', 'pi.agent@v1', 'pi.web.theme@v1']
      : isRollback && step >= 2
        ? ['pi.docs@v1 (staging throw)', 'pi.agent@v1 (closure rollback)']
        : [],
    oldWorkDrain: isBase
      ? 'skipped (restartNeeded)'
      : step < 4
        ? oldCall
          ? 'in-flight (old: true)'
          : 'idle'
        : isRollback
          ? 'none (v1 kept)'
          : !oldCall
            ? '0ms (immediate cutover)'
            : hitSealTimeout
              ? '6500ms > 5000ms -> seal fence forced close'
              : '1200ms < 5000ms -> drained cleanly',
    browserAction: isBase
      ? 'blocked -> run startCheck && pi-roam restart'
      : step >= 4
        ? 'RemountAtApplies (HeldStore + PageSlot kept, 2x React commit flush)'
        : 'waiting for server/worker commit',
  }

  return {
    isBase,
    isRollback,
    isTimeout,
    drainMs,
    hitSealTimeout,
    pluginBadges,
    serverStatus,
    workerStatus,
    browserStatus,
    invariant,
    invariantTone,
    reportJson: JSON.stringify(report, null, 2),
  }
})
</script>

<template>
  <div class="pi-lab roam-reload-lab">
    <div class="pi-lab-controls reload-top-controls">
      <div class="control-block">
        <span class="pi-lab-label">{{ copy.scenarioLabel }}</span>
        <SegmentedControl
          :value="scenario"
          :aria-label="copy.scenarioAria"
          @value-change="onScenarioChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="normal">{{ copy.scenarioNormal }}</SegmentedControlItem>
          <SegmentedControlItem value="staging-rollback">{{ copy.scenarioStagingRollback }}</SegmentedControlItem>
          <SegmentedControlItem value="drain-timeout">{{ copy.scenarioDrainTimeout }}</SegmentedControlItem>
          <SegmentedControlItem value="base-src">{{ copy.scenarioBaseSrc }}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <label class="pi-field-inline">
        <Switch
          :checked="hasInFlightOld"
          :disabled="model.isBase"
          :aria-label="copy.inFlightSwitchAria"
          @checked-change="(v: boolean) => (hasInFlightOld = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>{{ copy.inFlightSwitchPrefix }}<code>old: true</code>{{ copy.inFlightSwitchSuffix }}</span>
      </label>
    </div>

    <Stepper
      :value="phase"
      :linear="false"
      :aria-label="copy.stepperAria"
      @value-change="onPhaseChange"
    >
      <StepperList>
        <StepperItem v-for="item in PHASES" :key="item.id" :value="item.id">
          <StepperTrigger>
            <StepperIndicator aria-hidden="true">{{ item.index }}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{{ item.short }}</StepperTitle>
          <StepperSeparator v-if="item.index < PHASES.length" />
        </StepperItem>
      </StepperList>

      <div class="reload-stepper-nav">
        <StepperPrevious>{{ copy.prevPhaseBtn }}</StepperPrevious>
        <StepperNext data-variant="solid">{{ copy.nextPhaseBtn }}</StepperNext>
        <Button @click="resetLab">{{ copy.resetBtn }}</Button>
        <span class="pi-chip" :class="model.isBase ? 'rose' : 'teal'">
          restartNeeded: {{ model.isBase }}
        </span>
        <span class="pi-chip" :class="model.isBase ? 'rose' : phaseNum >= 4 ? 'forest' : 'gray'">
          webPublished: {{ !model.isBase && phaseNum >= 4 }}
        </span>
      </div>
    </Stepper>

    <div class="pi-lab-card">
      <div class="card-head">
        <h4>{{ copy.ledgerHeading }}</h4>
        <span class="pi-chip blue">{{ copy.formatCurrentPhase(PHASES[phaseNum - 1]?.title ?? '') }}</span>
      </div>
      <div class="plugin-ledger">
        <div v-for="p in model.pluginBadges" :key="p.name" class="plugin-pill">
          <span class="plugin-name">{{ p.name }}</span>
          <span class="pi-chip" :class="p.tone">{{ p.version }}</span>
        </div>
      </div>
    </div>

    <div class="pi-lab-grid-3">
      <section class="pi-lab-card lane-card">
        <div class="card-head">
          <h4>① Server Host</h4>
          <span class="pi-chip" :class="model.serverStatus.tone">{{ model.serverStatus.chip }}</span>
        </div>
        <p class="lane-detail">{{ model.serverStatus.detail }}</p>
        <p class="lane-extra">{{ model.serverStatus.extra }}</p>
      </section>

      <section class="pi-lab-card lane-card">
        <div class="card-head">
          <h4>② Session Worker</h4>
          <span class="pi-chip" :class="model.workerStatus.tone">{{ model.workerStatus.chip }}</span>
        </div>
        <p class="lane-detail">{{ model.workerStatus.detail }}</p>
        <p class="lane-extra">{{ model.workerStatus.extra }}</p>
      </section>

      <section class="pi-lab-card lane-card">
        <div class="card-head">
          <h4>③ Browser (RemountAtApplies)</h4>
          <span class="pi-chip" :class="model.browserStatus.tone">{{ model.browserStatus.chip }}</span>
        </div>
        <p class="lane-detail">{{ model.browserStatus.detail }}</p>
        <p class="lane-extra">{{ model.browserStatus.extra }}</p>
      </section>
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="card-head">
          <h4>{{ copy.drainFenceHeading }}</h4>
          <span
            class="pi-chip"
            :class="model.hitSealTimeout ? 'rose' : model.drainMs > 0 ? 'teal' : 'gray'"
          >
            {{
              model.isBase
                ? copy.drainChipBase
                : model.drainMs === 0
                  ? copy.drainChipImmediate
                  : model.hitSealTimeout
                    ? copy.drainChipTimeout
                    : copy.drainChipGraceful
            }}
          </span>
        </div>

        <Meter
          :value="Math.min(model.drainMs, DRAIN_LIMIT_MS)"
          :min="0"
          :max="DRAIN_LIMIT_MS"
          :data-state="model.hitSealTimeout ? 'critical' : undefined"
        >
          <div class="meter-head">
            <MeterLabel class="pi-lab-label">{{ copy.meterLabel }}</MeterLabel>
            <MeterValue class="mono-val">
              {{ model.drainMs.toLocaleString('en-US') }} ms / {{ DRAIN_LIMIT_MS.toLocaleString('en-US') }} ms
            </MeterValue>
          </div>
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>

        <div class="fence-notes">
          <div class="fence-row">
            <span class="pi-chip forest">{{ copy.fenceBeforeChip }}</span>
            <span>{{ copy.fenceBeforeDesc }}</span>
          </div>
          <div class="fence-row">
            <span class="pi-chip" :class="model.hitSealTimeout ? 'rose' : 'gray'">{{ copy.fenceAfterChip }}</span>
            <span>
              {{ model.hitSealTimeout ? copy.fenceAfterTimeoutDesc : copy.fenceAfterCleanDesc }}
            </span>
          </div>
        </div>
      </section>

      <section class="pi-lab-card">
        <div class="card-head">
          <h4>{{ copy.reportHeading }}</h4>
          <span class="pi-chip indigo">host.reload()</span>
        </div>
        <pre class="pi-code-mini">{{ model.reportJson }}</pre>
      </section>
    </div>

    <motion.div
      :key="`${scenario}-${phase}-${hasInFlightOld}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${model.invariantTone}`"
      aria-live="polite"
    >
      <strong>{{ copy.invariantLabel }}</strong>{{ model.invariant }}
    </motion.div>
  </div>
</template>

<style scoped>
.reload-top-controls {
  justify-content: space-between;
}

.control-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.reload-stepper-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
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

.plugin-ledger {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 8px;
}

.plugin-pill {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 7px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.plugin-name {
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}

.lane-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.lane-detail {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ui-foreground);
}

.lane-extra {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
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

.fence-notes {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
}

.fence-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}
</style>
