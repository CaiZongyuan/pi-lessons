<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import { Resizable, ResizableHandle, ResizablePanel } from '@ui-sdk/vue/resizable'
import { ScrollArea, ScrollAreaContent, ScrollAreaViewport } from '@ui-sdk/vue/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/vue/select'
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTitle,
} from '@ui-sdk/vue/timeline'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  PI_STREAMING_AUTH_LAB_COPY,
  type StreamScenarioId,
  type StreamStepId,
} from './PiStreamingAuthLab.i18n'

type GrammarPhase = 'setup' | 'start' | 'blocks' | 'done' | 'error' | 'error-no-start'

interface StreamStep {
  readonly id: StreamStepId
  readonly seq: number
  readonly eventType: string
  readonly payload: string
  readonly phase: GrammarPhase
  readonly note: string
  readonly partialJsonPreview: string
  readonly rawDeltaBuffer?: string
  readonly parserStage?: string
  readonly tone?: 'plum' | 'teal' | 'amber' | 'rose' | 'green'
}

interface StreamScenarioDef {
  readonly id: StreamScenarioId
  readonly label: string
  readonly defaultStep: number
  readonly defaultPin: number
  readonly invariant: string
  readonly tone: 'teal' | 'amber' | 'rose'
  readonly steps: readonly StreamStep[]
}

const SCENARIO_DEFAULTS: Record<
  StreamScenarioId,
  { readonly defaultStep: number; readonly defaultPin: number }
> = {
  success: { defaultStep: 7, defaultPin: 2 },
  'missing-key': { defaultStep: 1, defaultPin: 0 },
  'abort-mid': { defaultStep: 5, defaultPin: 2 },
  'partial-json': { defaultStep: 2, defaultPin: 1 },
}

const copy = useLocalizedCopy(PI_STREAMING_AUTH_LAB_COPY)

const scenarios = computed<Record<StreamScenarioId, StreamScenarioDef>>(() => {
  const c = copy.value
  return {
    success: {
      id: 'success',
      label: c.scenarios.success.label,
      defaultStep: SCENARIO_DEFAULTS.success.defaultStep,
      defaultPin: SCENARIO_DEFAULTS.success.defaultPin,
      invariant: c.scenarios.success.invariant,
      tone: 'amber',
      steps: [
        {
          id: 'ok-1',
          seq: 1,
          eventType: 'start',
          payload: 'stopReason: "pending"',
          phase: 'start',
          note: c.stepNotes['ok-1'],
          partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [] }, null, 2),
          tone: 'plum',
        },
        {
          id: 'ok-2',
          seq: 2,
          eventType: 'thinking_start [0]',
          payload: 'contentIndex: 0',
          phase: 'blocks',
          note: c.stepNotes['ok-2'],
          partialJsonPreview: JSON.stringify(
            { stopReason: 'pending', content: [{ type: 'thinking', thinking: '' }] },
            null,
            2,
          ),
          tone: 'plum',
        },
        {
          id: 'ok-3',
          seq: 3,
          eventType: 'thinking_delta [0]',
          payload: 'delta: "The user wants t"',
          phase: 'blocks',
          note: c.stepNotes['ok-3'],
          partialJsonPreview: JSON.stringify(
            { stopReason: 'pending', content: [{ type: 'thinking', thinking: 'The user wants t' }] },
            null,
            2,
          ),
          tone: 'plum',
        },
        {
          id: 'ok-4',
          seq: 4,
          eventType: 'thinking_delta [0] → thinking_end [0]',
          payload: 'content: "The user wants the file."',
          phase: 'blocks',
          note: c.stepNotes['ok-4'],
          partialJsonPreview: JSON.stringify(
            { stopReason: 'pending', content: [{ type: 'thinking', thinking: 'The user wants the file.' }] },
            null,
            2,
          ),
          tone: 'plum',
        },
        {
          id: 'ok-5',
          seq: 5,
          eventType: 'text_start [1] → text_delta [1]',
          payload: 'delta: "Reading hello.tx"',
          phase: 'blocks',
          note: c.stepNotes['ok-5'],
          partialJsonPreview: JSON.stringify(
            {
              stopReason: 'pending',
              content: [
                { type: 'thinking', thinking: 'The user wants the file.' },
                { type: 'text', text: 'Reading hello.tx' },
              ],
            },
            null,
            2,
          ),
          tone: 'teal',
        },
        {
          id: 'ok-6',
          seq: 6,
          eventType: 'text_end [1]',
          payload: 'content: "Reading hello.txt."',
          phase: 'blocks',
          note: c.stepNotes['ok-6'],
          partialJsonPreview: JSON.stringify(
            {
              stopReason: 'pending',
              content: [
                { type: 'thinking', thinking: 'The user wants the file.' },
                { type: 'text', text: 'Reading hello.txt.' },
              ],
            },
            null,
            2,
          ),
          tone: 'teal',
        },
        {
          id: 'ok-7',
          seq: 7,
          eventType: 'toolcall_start [2] → toolcall_delta [2]',
          payload: 'delta: "{\\"path\\":\\"hello.t"',
          phase: 'blocks',
          note: c.stepNotes['ok-7'],
          partialJsonPreview: JSON.stringify(
            {
              stopReason: 'pending',
              content: [
                { type: 'thinking', thinking: 'The user wants the file.' },
                { type: 'text', text: 'Reading hello.txt.' },
                { type: 'toolCall', id: 'call_1', name: 'read', arguments: { path: 'hello.t' } },
              ],
            },
            null,
            2,
          ),
          tone: 'green',
        },
        {
          id: 'ok-8',
          seq: 8,
          eventType: 'toolcall_end [2] → done',
          payload: c.stepPayloads['ok-8'],
          phase: 'done',
          note: c.stepNotes['ok-8'],
          partialJsonPreview: JSON.stringify(
            {
              stopReason: 'toolUse',
              content: [
                { type: 'thinking', thinking: 'The user wants the file.' },
                { type: 'text', text: 'Reading hello.txt.' },
                { type: 'toolCall', id: 'call_1', name: 'read', arguments: { path: 'hello.txt' } },
              ],
            },
            null,
            2,
          ),
          tone: 'green',
        },
      ],
    },
    'missing-key': {
      id: 'missing-key',
      label: c.scenarios['missing-key'].label,
      defaultStep: SCENARIO_DEFAULTS['missing-key'].defaultStep,
      defaultPin: SCENARIO_DEFAULTS['missing-key'].defaultPin,
      invariant: c.scenarios['missing-key'].invariant,
      tone: 'rose',
      steps: [
        {
          id: 'mk-1',
          seq: 1,
          eventType: c.stepEventTypes['mk-1'],
          payload: 'lazyStream(model, setup) → AssistantMessageEventStream',
          phase: 'setup',
          note: c.stepNotes['mk-1'],
          partialJsonPreview: c.stepPreviews['mk-1'],
          tone: 'amber',
        },
        {
          id: 'mk-2',
          seq: 2,
          eventType: c.stepEventTypes['mk-2'],
          payload: 'reason: "error" · "Provider is not configured: nokey"',
          phase: 'error-no-start',
          note: c.stepNotes['mk-2'],
          partialJsonPreview: JSON.stringify(
            {
              type: 'error',
              reason: 'error',
              error: {
                stopReason: 'error',
                errorMessage: 'Provider is not configured: nokey',
                content: [],
              },
            },
            null,
            2,
          ),
          tone: 'rose',
        },
      ],
    },
    'abort-mid': {
      id: 'abort-mid',
      label: c.scenarios['abort-mid'].label,
      defaultStep: SCENARIO_DEFAULTS['abort-mid'].defaultStep,
      defaultPin: SCENARIO_DEFAULTS['abort-mid'].defaultPin,
      invariant: c.scenarios['abort-mid'].invariant,
      tone: 'rose',
      steps: [
        {
          id: 'ab-1',
          seq: 1,
          eventType: 'start',
          payload: 'stopReason: "pending"',
          phase: 'start',
          note: c.stepNotes['ab-1'],
          partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [] }, null, 2),
          tone: 'plum',
        },
        {
          id: 'ab-2',
          seq: 2,
          eventType: 'text_start [0]',
          payload: 'contentIndex: 0',
          phase: 'blocks',
          note: c.stepNotes['ab-2'],
          partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [{ type: 'text', text: '' }] }, null, 2),
          tone: 'teal',
        },
        {
          id: 'ab-3',
          seq: 3,
          eventType: c.stepEventTypes['ab-3'],
          payload: 'delta: "This answer is l"',
          phase: 'blocks',
          note: c.stepNotes['ab-3'],
          partialJsonPreview: JSON.stringify(
            { stopReason: 'pending', content: [{ type: 'text', text: 'This answer is l' }] },
            null,
            2,
          ),
          tone: 'amber',
        },
        {
          id: 'ab-4',
          seq: 4,
          eventType: c.stepEventTypes['ab-4'],
          payload: 'delta: "ong enough to be"',
          phase: 'blocks',
          note: c.stepNotes['ab-4'],
          partialJsonPreview: JSON.stringify(
            { stopReason: 'pending', content: [{ type: 'text', text: 'This answer is long enough to be' }] },
            null,
            2,
          ),
          tone: 'amber',
        },
        {
          id: 'ab-5',
          seq: 5,
          eventType: c.stepEventTypes['ab-5'],
          payload: 'delta: " cut off in the " + "middle of stream"',
          phase: 'blocks',
          note: c.stepNotes['ab-5'],
          partialJsonPreview: JSON.stringify(
            {
              stopReason: 'pending',
              content: [{ type: 'text', text: 'This answer is long enough to be cut off in the middle of stream' }],
            },
            null,
            2,
          ),
          tone: 'amber',
        },
        {
          id: 'ab-6',
          seq: 6,
          eventType: 'error (aborted)',
          payload: 'reason: "aborted" · stopReason: "aborted" · "Request was aborted"',
          phase: 'error',
          note: c.stepNotes['ab-6'],
          partialJsonPreview: JSON.stringify(
            {
              stopReason: 'aborted',
              errorMessage: 'Request was aborted',
              content: [{ type: 'text', text: 'This answer is long enough to be cut off in the middle of stream' }],
            },
            null,
            2,
          ),
          tone: 'rose',
        },
      ],
    },
    'partial-json': {
      id: 'partial-json',
      label: c.scenarios['partial-json'].label,
      defaultStep: SCENARIO_DEFAULTS['partial-json'].defaultStep,
      defaultPin: SCENARIO_DEFAULTS['partial-json'].defaultPin,
      invariant: c.scenarios['partial-json'].invariant,
      tone: 'teal',
      steps: [
        {
          id: 'pj-1',
          seq: 1,
          eventType: 'toolcall_start [0]',
          payload: 'id: "call_1", name: "read"',
          phase: 'blocks',
          note: c.stepNotes['pj-1'],
          rawDeltaBuffer: '',
          parserStage: c.parserStages['pj-1'],
          partialJsonPreview: JSON.stringify(
            { type: 'toolCall', id: 'call_1', name: 'read', arguments: {}, partialJson: '' },
            null,
            2,
          ),
          tone: 'plum',
        },
        {
          id: 'pj-2',
          seq: 2,
          eventType: 'toolcall_delta [0] #1',
          payload: 'delta: "{\\"path\\":\\"hello.t"',
          phase: 'blocks',
          note: c.stepNotes['pj-2'],
          rawDeltaBuffer: '{"path":"hello.t',
          parserStage: c.parserStages['pj-2'],
          partialJsonPreview: JSON.stringify(
            { type: 'toolCall', id: 'call_1', name: 'read', arguments: { path: 'hello.t' }, partialJson: '{"path":"hello.t' },
            null,
            2,
          ),
          tone: 'amber',
        },
        {
          id: 'pj-3',
          seq: 3,
          eventType: 'toolcall_delta [0] #2',
          payload: 'delta: "xt\\",\\"limit\\":1"',
          phase: 'blocks',
          note: c.stepNotes['pj-3'],
          rawDeltaBuffer: '{"path":"hello.txt","limit":1',
          parserStage: c.parserStages['pj-3'],
          partialJsonPreview: JSON.stringify(
            {
              type: 'toolCall',
              id: 'call_1',
              name: 'read',
              arguments: { path: 'hello.txt', limit: 1 },
              partialJson: '{"path":"hello.txt","limit":1',
            },
            null,
            2,
          ),
          tone: 'amber',
        },
        {
          id: 'pj-4',
          seq: 4,
          eventType: 'toolcall_end [0]',
          payload: 'toolCall: { path: "hello.txt", limit: 12 }',
          phase: 'done',
          note: c.stepNotes['pj-4'],
          rawDeltaBuffer: '{"path":"hello.txt","limit":12}',
          parserStage: c.parserStages['pj-4'],
          partialJsonPreview: JSON.stringify(
            { type: 'toolCall', id: 'call_1', name: 'read', arguments: { path: 'hello.txt', limit: 12 } },
            null,
            2,
          ),
          tone: 'green',
        },
      ],
    },
  }
})

const scenarioItems = computed<ReadonlyArray<{ value: StreamScenarioId; label: string }>>(() => [
  { value: 'success', label: scenarios.value.success.label },
  { value: 'missing-key', label: scenarios.value['missing-key'].label },
  { value: 'abort-mid', label: scenarios.value['abort-mid'].label },
  { value: 'partial-json', label: scenarios.value['partial-json'].label },
])

const scenarioId = ref<StreamScenarioId>('success')
const stepIndex = ref(SCENARIO_DEFAULTS.success.defaultStep)
const pinnedStepIndex = ref(SCENARIO_DEFAULTS.success.defaultPin)

const scenario = computed(() => scenarios.value[scenarioId.value])
const safeStepIndex = computed(() => Math.min(stepIndex.value, scenario.value.steps.length - 1))
const safePinIndex = computed(() => Math.min(pinnedStepIndex.value, safeStepIndex.value))
const currentStep = computed(() => scenario.value.steps[safeStepIndex.value] ?? scenario.value.steps[0])
const pinnedStep = computed(() => scenario.value.steps[safePinIndex.value] ?? scenario.value.steps[0])
const refMutated = computed(() => safeStepIndex.value > safePinIndex.value)

function isScenarioId(v: string | null): v is StreamScenarioId {
  return v !== null && Object.prototype.hasOwnProperty.call(SCENARIO_DEFAULTS, v)
}

function selectScenario(id: StreamScenarioId) {
  scenarioId.value = id
  stepIndex.value = SCENARIO_DEFAULTS[id].defaultStep
  pinnedStepIndex.value = SCENARIO_DEFAULTS[id].defaultPin
}

function onScenarioChange(v: string | null) {
  if (isScenarioId(v)) selectScenario(v)
}

function prevEvent() {
  if (safeStepIndex.value > 0) stepIndex.value = safeStepIndex.value - 1
}

function nextEvent() {
  if (safeStepIndex.value < scenario.value.steps.length - 1) stepIndex.value = safeStepIndex.value + 1
}

function jumpEnd() {
  stepIndex.value = scenario.value.steps.length - 1
}

function pinCurrentStep() {
  pinnedStepIndex.value = safeStepIndex.value
}

function resetStream() {
  selectScenario('success')
}

function itemStatus(idx: number): 'complete' | 'current' | 'upcoming' {
  if (idx < safeStepIndex.value) return 'complete'
  if (idx === safeStepIndex.value) return 'current'
  return 'upcoming'
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-presets" role="group" :aria-label="copy.presetsGroupAria">
      <span class="pi-lab-label">{{ copy.presetsLabel }}</span>
      <Button @click="selectScenario('success')">{{ copy.presets.success }}</Button>
      <Button @click="selectScenario('missing-key')">{{ copy.presets['missing-key'] }}</Button>
      <Button @click="selectScenario('abort-mid')">{{ copy.presets['abort-mid'] }}</Button>
      <Button @click="selectScenario('partial-json')">{{ copy.presets['partial-json'] }}</Button>
    </div>

    <div class="pi-lab-controls stream-controls">
      <Select :value="scenarioId" :items="[...scenarioItems]" @value-change="onScenarioChange">
        <SelectLabel>{{ copy.scenarioSelectLabel }}</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in scenarioItems" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Toolbar :aria-label="copy.stepToolbarAria">
        <ToolbarButton :disabled="safeStepIndex === 0" @click="prevEvent">{{ copy.prevEvent }}</ToolbarButton>
        <ToolbarButton
          data-variant="solid"
          :disabled="safeStepIndex >= scenario.steps.length - 1"
          @click="nextEvent"
        >
          {{ copy.nextEvent }}
        </ToolbarButton>
        <ToolbarButton :disabled="safeStepIndex >= scenario.steps.length - 1" @click="jumpEnd">
          {{ copy.jumpEnd }}
        </ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton @click="resetStream">{{ copy.resetStream }}</ToolbarButton>
      </Toolbar>
    </div>

    <div class="grammar-strip" :aria-label="copy.grammarStripAria">
      <span class="pi-chip" :class="currentStep.phase === 'setup' ? 'amber active-stage' : 'gray'">setup</span>
      <span aria-hidden="true">→</span>
      <span class="pi-chip" :class="currentStep.phase === 'start' ? 'plum active-stage' : 'gray'">start (once)</span>
      <span aria-hidden="true">→</span>
      <span class="pi-chip" :class="currentStep.phase === 'blocks' ? 'teal active-stage' : 'gray'">*_start/_delta*/_end</span>
      <span aria-hidden="true">→</span>
      <span class="pi-chip" :class="currentStep.phase === 'done' ? 'green active-stage' : 'gray'">done</span>
      <span class="pi-chip" :class="currentStep.phase === 'error' ? 'rose active-stage' : 'gray'">error</span>
      <span class="pi-chip" :class="currentStep.phase === 'error-no-start' ? 'rose active-stage' : 'gray'">
        {{ copy.grammarErrorNoStart }}
      </span>
    </div>

    <div class="pi-lab-invariant" :class="`tone-${scenario.tone}`" aria-live="polite">
      {{ scenario.invariant }}
    </div>

    <Resizable :aria-label="copy.resizableAria">
      <ResizablePanel :default-size="45" :min-size="30">
        <div class="pane-head">
          <h4>{{ copy.eventStreamHeading(safeStepIndex + 1, scenario.steps.length) }}</h4>
          <Button
            v-if="scenarioId !== 'missing-key'"
            @click="pinCurrentStep"
          >
            {{ copy.pinRefButton }}
          </Button>
        </div>

        <ScrollArea class="stream-scroll">
          <ScrollAreaViewport role="region" :aria-label="copy.streamScrollAria">
            <ScrollAreaContent>
              <Timeline :aria-label="copy.timelineAria">
                <TimelineItem
                  v-for="(st, idx) in scenario.steps"
                  :key="st.id"
                  :value="st.id"
                  :status="itemStatus(idx)"
                  @click="stepIndex = idx"
                >
                  <TimelineMarker />
                  <TimelineConnector />
                  <TimelineTitle>
                    <span class="ev-row">
                      <code>#{{ st.seq }} {{ st.eventType }}</code>
                      <span
                        v-if="scenarioId !== 'missing-key' && idx === safePinIndex"
                        class="pi-chip amber"
                      >
                        {{ copy.pinnedBadge }}
                      </span>
                    </span>
                  </TimelineTitle>
                  <TimelineDescription>
                    <div class="ev-payload">{{ st.payload }}</div>
                    <div>{{ st.note }}</div>
                  </TimelineDescription>
                </TimelineItem>
              </Timeline>
            </ScrollAreaContent>
          </ScrollAreaViewport>
        </ScrollArea>
      </ResizablePanel>

      <ResizableHandle :aria-label="copy.resizeHandleAria" />

      <ResizablePanel :default-size="55" :min-size="32">
        <template v-if="scenarioId === 'missing-key'">
          <div class="compare-stack">
            <div class="compare-box tone-box-amber">
              <div class="box-head">
                <strong>{{ copy.pathATitle }}</strong>
                <span class="pi-chip rose">{{ copy.pathABadge }}</span>
              </div>
              <pre class="pi-code-mini">{{ copy.pathACode }}</pre>
            </div>

            <div class="compare-box tone-box-rose">
              <div class="box-head">
                <strong>{{ copy.pathBTitle }}</strong>
                <span class="pi-chip rose">{{ copy.pathBBadge }}</span>
              </div>
              <pre class="pi-code-mini">{{ copy.pathBCode }}</pre>
            </div>
          </div>
        </template>

        <template v-else>
          <div class="compare-stack">
            <div v-if="currentStep.rawDeltaBuffer !== undefined" class="compare-box tone-box-teal">
              <div class="box-head">
                <strong>{{ copy.parserBoxTitle }}</strong>
                <span class="pi-chip teal">{{ currentStep.parserStage }}</span>
              </div>
              <div class="raw-line">
                <span>{{ copy.accumulatedPartialJsonLabel }}</span>
                <code>{{ currentStep.rawDeltaBuffer || '""' }}</code>
              </div>
            </div>

            <div class="compare-box" :class="refMutated ? 'tone-box-rose' : 'tone-box-amber'">
              <div class="box-head">
                <strong>{{ copy.savedRefTitle(pinnedStep.seq) }}</strong>
                <span class="pi-chip" :class="refMutated ? 'rose' : 'amber'">
                  {{ refMutated ? copy.refMutatedBadge(currentStep.seq) : copy.refLiveBadge }}
                </span>
              </div>
              <pre class="pi-code-mini">{{ currentStep.partialJsonPreview }}</pre>
            </div>

            <div class="compare-box tone-box-teal">
              <div class="box-head">
                <strong>{{ copy.snapshotTitle(pinnedStep.seq) }}</strong>
                <span class="pi-chip teal">{{ copy.snapshotFrozenBadge(pinnedStep.seq) }}</span>
              </div>
              <pre class="pi-code-mini">{{ pinnedStep.partialJsonPreview }}</pre>
            </div>
          </div>
        </template>
      </ResizablePanel>
    </Resizable>
  </div>
</template>

<style scoped>
.stream-controls {
  justify-content: space-between;
}
.grammar-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
  font-size: 12px;
}
.active-stage {
  font-weight: 700;
  box-shadow: 0 0 0 1px currentColor;
}
.pane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.pane-head h4 {
  margin: 0;
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
.stream-scroll {
  max-height: 360px;
}
.ev-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ev-payload {
  font: 500 11.5px/1.4 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}
:deep([data-slot="timeline-item"][data-current]) {
  background: var(--pi-blue-bg);
}
:deep([data-slot="timeline-item"][data-complete] [data-slot="timeline-marker"]) {
  background: var(--pi-teal-border);
  border-color: var(--pi-teal-ink);
}
:deep([data-slot="timeline-item"][data-current] [data-slot="timeline-marker"]) {
  background: var(--ui-primary);
}
.compare-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.compare-box {
  padding: 9px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tone-box-rose {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}
.tone-box-amber {
  border-color: var(--pi-amber-border);
  background: var(--pi-amber-bg);
}
.tone-box-teal {
  border-color: var(--pi-teal-border);
  background: var(--pi-teal-bg);
}
.box-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 12px;
}
.raw-line {
  font-size: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: baseline;
}
</style>
