<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import gsap from 'gsap'
import { Button } from '@ui-sdk/vue/button'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from '@ui-sdk/vue/slider'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import { DURABLE_CRASH_REPLAY_COPY, type ZoneSpec } from './DurableCrashReplayLab.i18n'

type LabMode = 'sandwich' | 'tool-replay'
type StoredPolicy = 'unsafe' | 'safe'
type CurrentPolicy = 'unsafe' | 'safe' | 'missing'

const props = withDefaults(defineProps<{ mode?: LabMode }>(), {
  mode: 'sandwich',
})

const copy = useLocalizedCopy(DURABLE_CRASH_REPLAY_COPY)

const zone = ref<number>(props.mode === 'tool-replay' ? 2 : 1)
const storedPolicy = ref<StoredPolicy>(props.mode === 'tool-replay' ? 'unsafe' : 'safe')
const currentPolicy = ref<CurrentPolicy>(props.mode === 'tool-replay' ? 'unsafe' : 'safe')
const replayCount = ref<number>(0)
const rootRef = ref<HTMLElement | null>(null)

const isToolMode = computed(() => props.mode === 'tool-replay')
const toolName = computed(() => (storedPolicy.value === 'safe' && isToolMode.value ? 'fetch_report' : 'deploy'))

const ZONES = computed<readonly ZoneSpec[]>(() =>
  copy.value.buildZones(isToolMode.value, storedPolicy.value, toolName.value),
)

const currentZone = computed(() => ZONES.value[zone.value] ?? ZONES.value[1])
const inIndistinguishableWindow = computed(() => zone.value === 1 || zone.value === 2)
const bothSafe = computed(() => storedPolicy.value === 'safe' && currentPolicy.value === 'safe')

const recoveryOutcome = computed(() => {
  const c = copy.value

  if (zone.value === 0) {
    return {
      reExecutes: true,
      badge: c.zone0Badge,
      tone: 'teal' as const,
      headline: isToolMode.value ? c.zone0HeadlineTool : c.zone0HeadlineSandwich,
      resultJson: JSON.stringify(
        {
          reopenAction: 'running → pending (phase: call / prepare)',
          reExecuteEffect: c.zone0ReExecuteEffect,
          outputLines: '1/10 → 10/10',
        },
        null,
        2,
      ),
      explanation: c.zone0Explanation,
    }
  }

  if (zone.value === 3) {
    return {
      reExecutes: false,
      badge: c.zone3Badge,
      tone: 'forest' as const,
      headline: c.zone3Headline,
      resultJson: JSON.stringify(
        {
          reopenAction: 'noop (status === "terminal")',
          receiptEntry: isToolMode.value ? 'entry #28 (completed)' : 'receipt entry committed',
          reExecuteEffect: false,
        },
        null,
        2,
      ),
      explanation: c.zone3Explanation,
    }
  }

  if (bothSafe.value) {
    return {
      reExecutes: true,
      badge: c.safeBadge,
      tone: 'forest' as const,
      headline: isToolMode.value ? c.safeHeadlineTool : c.safeHeadlineSandwich,
      resultJson: JSON.stringify(
        {
          gate: { storedReplay: 'safe', currentReplay: 'safe', allowReplay: true },
          reopenSequence: ['open(): running → pending (execute)', 'seq 31: clear stale 6/10 output', 'pid 98314: run steps 1/10 … 10/10', 'seq 48: entry #28 (completed)'],
          taskOutcome: { status: 'completed', entryId: 28 },
          externalEffect: zone.value === 2 ? c.safeExternalEffectZone2 : c.safeExternalEffectZone1,
        },
        null,
        2,
      ),
      explanation: c.safeExplanation,
    }
  }

  const blockReason =
    currentPolicy.value === 'missing'
      ? c.blockReasonMissing
      : storedPolicy.value === 'unsafe' && currentPolicy.value === 'safe'
        ? c.blockReasonStoredUnsafe
        : storedPolicy.value === 'safe' && currentPolicy.value === 'unsafe'
          ? c.blockReasonCurrentUnsafe
          : c.blockReasonBothUnsafe

  return {
    reExecutes: false,
    badge: c.blockedBadge,
    tone: 'rose' as const,
    headline: c.formatBlockedHeadline(blockReason),
    resultJson: JSON.stringify(
      {
        role: 'toolResult',
        toolCallId: `${toolName.value}-1`,
        toolName: toolName.value,
        content: [
          {
            type: 'text',
            text: zone.value === 2 ? c.formatBlockedPartialOutput(toolName.value) : c.blockedZone1NoOutput,
          },
          {
            type: 'text',
            text: `<harness>\n[error] Tool ${toolName.value} was interrupted and may have partially run\n</harness>`,
          },
        ],
        isError: true,
        diagnostics: [{ code: 'interrupted' }],
        taskOutcome: { status: 'failed' },
      },
      null,
      2,
    ),
    explanation: c.blockedExplanation,
  }
})

function applyPreset(preset: 'deploy' | 'fetch') {
  zone.value = 2
  if (preset === 'deploy') {
    storedPolicy.value = 'unsafe'
    currentPolicy.value = 'unsafe'
  } else {
    storedPolicy.value = 'safe'
    currentPolicy.value = 'safe'
  }
  triggerReplay()
}

function triggerReplay() {
  replayCount.value += 1
}

let gsapCtx: gsap.Context | null = null
let mm: gsap.MatchMedia | null = null
let motionEnabled = false

onMounted(() => {
  if (!rootRef.value) return
  gsapCtx = gsap.context(() => {}, rootRef.value)
  mm = gsap.matchMedia()
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    motionEnabled = true
    return () => {
      motionEnabled = false
    }
  })
})

onBeforeUnmount(() => {
  mm?.revert()
  gsapCtx?.revert()
})

watch(
  [zone, storedPolicy, currentPolicy, replayCount],
  () => {
    if (!motionEnabled || !gsapCtx || !rootRef.value) return
    gsapCtx.add(() => {
      gsap.fromTo(
        '.replay-result-card',
        { opacity: 0.45, y: 6 },
        { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', overwrite: 'auto' },
      )
      if (inIndistinguishableWindow.value) {
        gsap.fromTo(
          '.indistinguishable-banner',
          { borderLeftWidth: 6 },
          { borderLeftWidth: 3, duration: 0.35, ease: 'power2.out', overwrite: 'auto' },
        )
      }
    })
  },
  { flush: 'post' },
)
</script>

<template>
  <div ref="rootRef" class="pi-lab durable-crash-lab">
    <div class="pi-lab-controls">
      <div class="crash-slider-block">
        <div class="crash-slider-head">
          <span class="pi-lab-label">{{ copy.sliderHeading }}</span>
          <span class="pi-chip" :class="inIndistinguishableWindow ? 'rose' : 'teal'">
            {{ currentZone.short }}
          </span>
        </div>
        <Slider
          v-model:value="zone"
          :min="0"
          :max="3"
          :step="1"
          :format="(v: number) => ZONES[v]?.short ?? String(v)"
          :aria-label="copy.sliderAria"
        >
          <div class="crash-slider-row">
            <SliderControl class="crash-slider-control">
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb :aria-label="copy.sliderThumbAria" />
              </SliderTrack>
            </SliderControl>
            <SliderValue />
          </div>
        </Slider>
      </div>
    </div>

    <Toolbar :aria-label="copy.toolbarAria" class="pi-lab-presets">
      <ToolbarButton
        v-for="z in ZONES"
        :key="z.id"
        :data-variant="zone === z.id ? 'solid' : undefined"
        @click="zone = z.id"
      >
        {{ z.short }}
      </ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton @click="applyPreset('deploy')">{{ copy.presetDeploy }}</ToolbarButton>
      <ToolbarButton @click="applyPreset('fetch')">{{ copy.presetFetch }}</ToolbarButton>
    </Toolbar>

    <div class="pi-lab-controls crash-policy-bar">
      <div class="policy-group">
        <span class="pi-lab-label">{{ copy.storedPolicyLabel }}</span>
        <SegmentedControl v-model:value="storedPolicy" :aria-label="copy.storedPolicyAria">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="unsafe">{{ copy.policyUnsafeDefault }}</SegmentedControlItem>
          <SegmentedControlItem value="safe">safe</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="policy-group">
        <span class="pi-lab-label">{{ copy.currentPolicyLabel }}</span>
        <SegmentedControl v-model:value="currentPolicy" :aria-label="copy.currentPolicyAria">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="unsafe">unsafe</SegmentedControlItem>
          <SegmentedControlItem value="safe">safe</SegmentedControlItem>
          <SegmentedControlItem value="missing">{{ copy.policyMissing }}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <Button data-variant="solid" @click="triggerReplay">
        {{ copy.simulateReplayBtn }}
      </Button>
    </div>

    <div
      class="pi-lab-invariant indistinguishable-banner"
      :class="inIndistinguishableWindow ? 'tone-amber' : 'tone-teal'"
    >
      <div class="indist-head">
        <strong>
          {{ inIndistinguishableWindow ? copy.indistTitleActive : copy.indistTitleIdle }}
        </strong>
        <span class="pi-chip" :class="inIndistinguishableWindow ? 'rose' : 'gray'">
          {{ inIndistinguishableWindow ? copy.formatIndistHit(zone) : copy.indistHintIdle }}
        </span>
      </div>
      <div class="pi-lab-grid-2 indist-grid">
        <div class="indist-col">
          <span class="pi-lab-label">{{ copy.indistWorldLabel }}</span>
          <p class="indist-text">
            <strong>{{ copy.indistZone1Label }}</strong>{{ copy.indistZone1Before }}<strong>{{ copy.indistZone1Strong }}</strong>{{ copy.indistZone1After }}<br />
            <strong>{{ copy.indistZone2Label }}</strong>{{ copy.indistZone2Before }}<strong>{{ copy.indistZone2Strong }}</strong>{{ copy.indistZone2After }}
          </p>
        </div>
        <div class="indist-col">
          <span class="pi-lab-label">{{ copy.indistDiskLabel }}</span>
          <pre class="pi-code-mini">{{ currentZone.diskCheckpoint }}</pre>
        </div>
      </div>
    </div>

    <div class="pi-lab-card crash-ram-card">
      <div class="crash-card-head">
        <h4>{{ copy.ramHeading }}</h4>
        <span class="pi-chip rose">{{ copy.ramDestroyedChip }}</span>
      </div>
      <p class="crash-ram-text">{{ currentZone.ramText }}</p>
      <div class="output-progress-bar" :aria-label="copy.progressBarAria">
        <span class="pi-lab-label">{{ copy.committedOutputLabel }}</span>
        <div class="step-pips" aria-hidden="true">
          <span
            v-for="n in 10"
            :key="n"
            class="step-pip"
            :class="{
              'is-committed': (zone === 2 && n <= 6) || zone === 3,
              'is-replayed': inIndistinguishableWindow && bothSafe && replayCount > 0,
              'is-lost': zone === 2 && n > 6 && !bothSafe,
            }"
          >{{ n }}</span>
        </div>
        <span class="pi-chip" :class="zone === 2 ? 'amber' : zone === 3 ? 'forest' : 'gray'">
          {{ zone === 2 ? copy.progress6of10 : zone === 3 ? copy.progress10of10 : copy.progress0of10 }}
        </span>
      </div>
    </div>

    <div class="pi-crash-line" role="status">
      {{ copy.crashLinePrefix }}{{ currentZone.label }}
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="crash-card-head">
          <h4>{{ copy.durableHeading }}</h4>
          <span class="pi-chip blue">{{ copy.storageIntactChip }}</span>
        </div>
        <p class="crash-sub-label">{{ copy.worldTruthLabel }}</p>
        <p class="crash-body">{{ currentZone.worldBefore }}</p>
        <p class="crash-sub-label">{{ copy.diskTasksCheckpointLabel }}</p>
        <pre class="pi-code-mini">{{ currentZone.diskCheckpoint }}</pre>
        <p class="crash-sub-label">{{ copy.liveProgressLabel }}</p>
        <pre class="pi-code-mini">{{ currentZone.diskLiveOutput }}</pre>
      </section>

      <section class="pi-lab-card replay-result-card" aria-live="polite">
        <div class="crash-card-head">
          <h4>{{ copy.formatRecoveryHeading(replayCount) }}</h4>
          <span class="pi-chip" :class="recoveryOutcome.tone">{{ recoveryOutcome.badge }}</span>
        </div>
        <p class="crash-headline">{{ recoveryOutcome.headline }}</p>
        <pre class="pi-code-mini">{{ recoveryOutcome.resultJson }}</pre>
      </section>
    </div>

    <div class="pi-lab-invariant" :class="`tone-${recoveryOutcome.tone}`">
      <strong>{{ copy.formatConclusionLabel(storedPolicy, currentPolicy) }}</strong>
      {{ recoveryOutcome.explanation }}
    </div>
  </div>
</template>

<style scoped>
.crash-slider-block {
  width: 100%;
}

.crash-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.crash-slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.crash-slider-control {
  flex: 1 1 auto;
}

.crash-policy-bar {
  justify-content: space-between;
  align-items: flex-end;
}

.policy-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.indist-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.indist-grid {
  margin-top: 4px;
}

.indist-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.indist-text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
}

.crash-ram-card {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.crash-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.crash-card-head h4 {
  margin: 0;
}

.crash-ram-text {
  margin: 0 0 8px;
  font-size: 13px;
  color: var(--pi-rose-ink);
}

.output-progress-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.step-pips {
  display: inline-flex;
  gap: 3px;
}

.step-pip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 21px;
  height: 20px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-background);
  font: 600 11px/1 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}

.step-pip.is-committed {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
}

.step-pip.is-replayed {
  background: var(--pi-forest-bg);
  border-color: var(--pi-forest-border);
  color: var(--pi-forest-ink);
}

.step-pip.is-lost {
  background: var(--pi-rose-bg);
  border-color: var(--pi-rose-border);
  color: var(--pi-rose-ink);
  text-decoration: line-through;
}

.crash-sub-label {
  margin: 8px 0 3px;
  font: 600 11px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}

.crash-sub-label:first-of-type {
  margin-top: 0;
}

.crash-body,
.crash-headline {
  margin: 0 0 8px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ui-foreground);
}

.crash-headline {
  font-weight: 600;
}
</style>
