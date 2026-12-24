<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@ui-sdk/vue/meter'
import { Resizable, ResizableHandle, ResizablePanel } from '@ui-sdk/vue/resizable'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { useLocalizedCopy } from '../../lib/i18n'
import { PI_CODEMODE_BOUNDARY_COPY } from './PiCodemodeBoundaryLab.i18n'

type ExecMode = 'direct' | 'codemode'

const copy = useLocalizedCopy(PI_CODEMODE_BOUNDARY_COPY)
const execMode = ref<ExecMode>('codemode')
const gateBlockSecond = ref(false)
const crashAfterWrite = ref(false)
const mcpOutputSchema = ref(true)

function setExecMode(v: string | null) {
  if (v === 'direct' || v === 'codemode') execMode.value = v
}

const sim = computed(() => {
  const c = copy.value
  const isCodemode = execMode.value === 'codemode'
  const blocked = gateBlockSecond.value
  const crashed = isCodemode && crashAfterWrite.value

  const contextTokens = isCodemode ? (crashed ? 290 : 420) : 19_600
  const savedPct = Math.round(((19_600 - contextTokens) / 19_600) * 1000) / 10

  const vmReturnValue = mcpOutputSchema.value
    ? '{\n  isError: false,\n  structuredContent: { total: 50, items: [ /* 50 issues */ ] }\n}'
    : c.vmReturnPlainText

  const storeCommitted = isCodemode && !crashed && !blocked
  const write1Persisted = true

  let hostCalls: Array<{
    id: string
    parent: string | null
    tool: string
    status: string
    tone: 'green' | 'rose' | 'amber' | 'teal'
    sideEffect: string
  }>

  if (isCodemode) {
    hostCalls = [
      {
        id: 'call_7/1',
        parent: 'call_7',
        tool: mcpOutputSchema.value ? 'mcp_github_list_issues' : 'list_issues',
        status: 'validate → tool_call → execute → tool_result',
        tone: 'green',
        sideEffect: c.hostCallReadSideEffect,
      },
      {
        id: 'call_7/2',
        parent: 'call_7',
        tool: 'write({ path: "triage.md" })',
        status: blocked ? c.hostCallBlockedStatus : 'validate → tool_call → execute → tool_result',
        tone: blocked ? 'rose' : crashed ? 'amber' : 'teal',
        sideEffect: blocked
          ? c.hostCallWriteBlockedSideEffect
          : crashed
            ? c.hostCallWriteCrashedSideEffect
            : c.hostCallWriteOkSideEffect,
      },
    ]
  } else {
    hostCalls = [
      {
        id: 'call_1 … call_50',
        parent: null,
        tool: mcpOutputSchema.value ? 'mcp_github_list_issues ×50' : 'list_issues ×50',
        status: c.directReadStatus,
        tone: 'amber',
        sideEffect: c.directReadSideEffect,
      },
      {
        id: 'call_51',
        parent: null,
        tool: 'write({ path: "triage.md" })',
        status: blocked ? c.hostCallBlockedStatus : c.directWriteStatus,
        tone: blocked ? 'rose' : 'teal',
        sideEffect: blocked ? c.directWriteBlockedSideEffect : c.directWriteOkSideEffect,
      },
    ]
  }

  let llmTranscript: string
  if (!isCodemode) {
    llmTranscript = [
      'assistant: toolCall(call_1..call_50, list_issues)',
      c.transcriptDirectResult50,
      blocked
        ? 'toolResult(call_51): isError=true "write was not approved"'
        : 'toolResult(call_51): "Wrote triage.md (184 bytes)"',
      c.transcriptDirectTotal,
    ].join('\n')
  } else if (blocked) {
    llmTranscript = [
      'Script failed',
      'Wall time 0.12 seconds',
      'Output:',
      'Fetched 50 issues, matched 3 P0 items.',
      'Script error: Error: write was not approved',
      c.transcriptCodemodeBlockedNote,
    ].join('\n')
  } else if (crashed) {
    llmTranscript = [
      'Script failed',
      'Wall time 0.18 seconds',
      'Output:',
      'Wrote triage.md (call_7/2 succeeded).',
      'Script error: TypeError: Cannot read properties of undefined',
      c.transcriptCodemodeCrashedNote,
    ].join('\n')
  } else {
    llmTranscript = [
      'Script completed',
      'Wall time 0.14 seconds',
      'Output:',
      'P0 issues (3/50): #101, #118, #142 → saved to triage.md',
      c.transcriptCodemodeOkNote,
    ].join('\n')
  }

  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'
  let invariantText = ''
  if (!isCodemode) {
    invariantTone = 'amber'
    invariantText = c.invariantDirect
  } else if (crashed) {
    invariantTone = 'rose'
    invariantText = c.invariantCrashed
  } else if (blocked) {
    invariantTone = 'rose'
    invariantText = c.invariantBlocked
  } else {
    invariantTone = 'teal'
    invariantText = c.invariantCodemodeOk(savedPct)
  }

  return {
    isCodemode,
    blocked,
    crashed,
    contextTokens,
    savedPct,
    vmReturnValue,
    storeCommitted,
    write1Persisted,
    hostCalls,
    llmTranscript,
    invariantTone,
    invariantText,
  }
})
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls cb-controls">
      <div class="cb-row">
        <span class="pi-lab-label">{{ copy.execModeLabel }}</span>
        <SegmentedControl
          :value="execMode"
          :aria-label="copy.execModeAria"
          @value-change="setExecMode"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="direct">{{ copy.modeDirect }}</SegmentedControlItem>
          <SegmentedControlItem value="codemode">{{ copy.modeCodemode }}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="cb-row">
        <label class="pi-field-inline">
          <Switch
            :checked="gateBlockSecond"
            :aria-label="copy.gateBlockAria"
            @checked-change="(v: boolean) => (gateBlockSecond = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>{{ copy.gateBlockLabel }}</span>
        </label>

        <label class="pi-field-inline">
          <Switch
            :checked="crashAfterWrite"
            :disabled="!sim.isCodemode"
            :aria-label="copy.crashAfterWriteAria"
            @checked-change="(v: boolean) => (crashAfterWrite = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>{{ copy.crashAfterWriteLabel }}</span>
        </label>

        <label class="pi-field-inline">
          <Switch
            :checked="mcpOutputSchema"
            :aria-label="copy.mcpOutputSchemaAria"
            @checked-change="(v: boolean) => (mcpOutputSchema = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>{{ copy.mcpOutputSchemaLabel }}</span>
        </label>
      </div>
    </div>

    <div class="pi-lab-card">
      <Meter
        :value="sim.contextTokens"
        :min="0"
        :max="20000"
        :data-state="sim.isCodemode ? undefined : 'critical'"
      >
        <div class="cb-meter-head">
          <MeterLabel class="pi-lab-label">{{ copy.meterLabel }}</MeterLabel>
          <MeterValue class="cb-meter-val">
            {{ sim.contextTokens.toLocaleString('en-US') }} / 20,000 tokens
            {{ sim.isCodemode ? copy.meterSavedSuffix(sim.savedPct) : copy.meterDirectSuffix }}
          </MeterValue>
        </div>
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </Meter>
    </div>

    <Resizable :default-layout="[33, 34, 33]" :aria-label="copy.resizableAria">
      <ResizablePanel :min-size="22" class="cb-pane">
        <h4 class="cb-pane-title">{{ copy.paneVmTitle }}</h4>
        <template v-if="sim.isCodemode">
          <div class="cb-chips">
            <span class="pi-chip gray">worker_threads · quickjs-wasi</span>
            <span class="pi-chip blue">{{ copy.vmNoApisChip }}</span>
          </div>
          <p class="cb-sub">
            {{ mcpOutputSchema ? copy.toScriptValueStructured : copy.toScriptValuePlain }}
          </p>
          <pre class="pi-code-mini">{{ sim.vmReturnValue }}</pre>
          <div class="cb-store-box" :class="sim.storeCommitted ? 'is-ok' : 'is-drop'">
            <strong>store("p0_count", 3)</strong>
            <span>
              {{
                sim.storeCommitted
                  ? 'done.ok=true → appendEntry("codemode-store")'
                  : copy.storeDropped
              }}
            </span>
          </div>
        </template>
        <template v-else>
          <span class="pi-chip gray">{{ copy.vmUnusedChip }}</span>
          <p class="cb-sub">{{ copy.vmUnusedDesc }}</p>
        </template>
      </ResizablePanel>

      <ResizableHandle :aria-label="copy.handleVmHostAria" />

      <ResizablePanel :min-size="22" class="cb-pane">
        <h4 class="cb-pane-title">{{ copy.paneHostTitle }}</h4>
        <div class="cb-call-list">
          <div v-for="c in sim.hostCalls" :key="c.id" class="cb-call-item">
            <div class="cb-call-head">
              <code>{{ c.id }}</code>
              <span v-if="c.parent" class="pi-chip violet">parent: {{ c.parent }}</span>
            </div>
            <div class="cb-call-tool"><code>{{ c.tool }}</code></div>
            <span class="pi-chip" :class="c.tone">{{ c.status }}</span>
            <p class="cb-sub">{{ c.sideEffect }}</p>
          </div>
        </div>
        <div v-if="sim.crashed && !sim.blocked" class="cb-crash-alert">
          {{ copy.crashAlertDiskPersisted }}
        </div>
      </ResizablePanel>

      <ResizableHandle :aria-label="copy.handleHostLlmAria" />

      <ResizablePanel :min-size="22" class="cb-pane">
        <h4 class="cb-pane-title">{{ copy.paneLlmTitle }}</h4>
        <div class="cb-chips">
          <span class="pi-chip" :class="sim.isCodemode ? 'teal' : 'rose'">
            ~{{ sim.contextTokens.toLocaleString('en-US') }} tokens
          </span>
          <span class="pi-chip gray">
            {{ sim.isCodemode ? copy.llmOnlyStep5Chip : copy.llmAll50Chip }}
          </span>
        </div>
        <pre class="pi-code-mini cb-mt">{{ sim.llmTranscript }}</pre>
      </ResizablePanel>
    </Resizable>

    <motion.div
      :key="`${execMode}-${gateBlockSecond}-${crashAfterWrite}-${mcpOutputSchema}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${sim.invariantTone}`"
      aria-live="polite"
    >
      {{ sim.invariantText }}
    </motion.div>
  </div>
</template>

<style scoped>
.cb-controls {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.cb-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
}

.cb-meter-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cb-meter-val {
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-primary);
}

.cb-pane {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cb-pane-title {
  margin: 0;
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-primary);
}

.cb-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.cb-sub {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ui-muted-foreground);
}

.cb-store-box {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 8px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  font-size: 11.5px;
}

.cb-store-box.is-ok {
  border-color: var(--pi-teal-border);
  background: var(--pi-teal-bg);
  color: var(--pi-teal-ink);
}

.cb-store-box.is-drop {
  border-color: var(--pi-amber-border);
  background: var(--pi-amber-bg);
  color: var(--pi-amber-ink);
}

.cb-call-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cb-call-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 7px 8px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.cb-call-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font: 600 12px/1.3 var(--vp-font-family-mono);
}

.cb-call-tool {
  font: 500 11.5px/1.3 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}

.cb-crash-alert {
  padding: 6px 8px;
  border: 1px solid var(--pi-rose-border);
  border-radius: 2px;
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
  font: 600 11.5px/1.4 var(--vp-font-family-mono);
}

.cb-mt {
  margin-top: 2px;
}
</style>
