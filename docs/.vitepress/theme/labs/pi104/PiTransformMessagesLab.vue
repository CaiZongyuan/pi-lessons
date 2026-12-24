<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import { Button } from '@ui-sdk/vue/button'
import { Resizable, ResizableHandle, ResizablePanel } from '@ui-sdk/vue/resizable'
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
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPanel,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@ui-sdk/vue/stepper'

import { useLocalizedCopy } from '../../lib/i18n'
import {
  TRANSFORM_MESSAGES_LAB_COPY,
  type PassStep,
  type TargetModelId,
} from './PiTransformMessagesLab.i18n'

interface TargetModelSpec {
  readonly id: TargetModelId
  readonly provider: string
  readonly api: string
  readonly model: string
  readonly supportsImages: boolean
  readonly remapId: (raw: string, index: number) => string
}

interface RenderBlock {
  readonly id: string
  readonly label: string
  readonly tone: 'blue' | 'plum' | 'green' | 'amber' | 'rose' | 'teal' | 'gray'
  readonly strike?: boolean
}

interface RenderMessage {
  readonly id: string
  readonly orderTag: string
  readonly role: string
  readonly tone: 'blue' | 'plum' | 'green' | 'amber' | 'rose' | 'teal' | 'gray'
  readonly blocks: readonly RenderBlock[]
  readonly diffTag?: string
  readonly diffTone?: 'amber' | 'rose' | 'teal' | 'violet'
}

const SOURCE_MODEL = {
  provider: 'openai',
  api: 'openai-responses',
  model: 'gpt-5',
} as const

const TARGET_MODEL_ORDER: readonly TargetModelId[] = [
  'same-gpt5',
  'anthropic-text',
  'mistral-9',
  'openai-completions',
]

const STEP_ORDER: readonly PassStep[] = ['input', 'pass1', 'pass2']

const TARGET_MODEL_SPECS: Record<TargetModelId, TargetModelSpec> = {
  'same-gpt5': {
    id: 'same-gpt5',
    provider: 'openai',
    api: 'openai-responses',
    model: 'gpt-5',
    supportsImages: true,
    remapId: (raw) => raw,
  },
  'anthropic-text': {
    id: 'anthropic-text',
    provider: 'anthropic',
    api: 'anthropic-messages',
    model: 'claude-sonnet-4',
    supportsImages: false,
    remapId: (raw) => raw.replace(/[^a-zA-Z0-9_-]/g, '_'),
  },
  'mistral-9': {
    id: 'mistral-9',
    provider: 'mistral',
    api: 'mistral-conversations',
    model: 'mistral-large',
    supportsImages: false,
    remapId: (_raw, idx) => (idx === 0 ? 'callabc01' : 'calldef02'),
  },
  'openai-completions': {
    id: 'openai-completions',
    provider: 'openai',
    api: 'openai-completions',
    model: 'gpt-4o',
    supportsImages: true,
    remapId: (raw) => raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40),
  },
}

const springTransition = { type: 'spring' as const, stiffness: 400, damping: 32 }

const copy = useLocalizedCopy(TRANSFORM_MESSAGES_LAB_COPY)

const targetId = ref<TargetModelId>('anthropic-text')
const passStep = ref<PassStep>('pass2')

const targetItems = computed(() =>
  TARGET_MODEL_ORDER.map((id) => ({
    value: id,
    label: copy.value.targetModels[id].label,
  })),
)

const stepDefs = computed(() =>
  STEP_ORDER.map((value) => ({
    value,
    title: copy.value.steps[value].title,
    summary: copy.value.steps[value].summary,
  })),
)

const target = computed(() => ({
  ...TARGET_MODEL_SPECS[targetId.value],
  ...copy.value.targetModels[targetId.value],
}))

const isSameModel = computed(
  () =>
    target.value.provider === SOURCE_MODEL.provider &&
    target.value.api === SOURCE_MODEL.api &&
    target.value.model === SOURCE_MODEL.model,
)

const diskMessages = computed<RenderMessage[]>(() => {
  const m = copy.value.messages
  return [
    {
      id: 'msg-1',
      orderTag: '#1',
      role: 'user',
      tone: 'blue',
      blocks: [
        { id: 'b1-t', label: 'text: "Look at this."', tone: 'blue' },
        { id: 'b1-i', label: '<image>', tone: 'teal' },
      ],
    },
    {
      id: 'msg-2',
      orderTag: '#2',
      role: 'assistant (toolUse)',
      tone: 'plum',
      blocks: [
        { id: 'b2-th', label: 'thinking: "Need to read two files." · sig:true', tone: 'plum' },
        { id: 'b2-rd', label: 'thinking(redacted): "[Reasoning redacted]" · sig:true', tone: 'gray' },
        { id: 'b2-tx', label: 'text: "Reading." · textSig:true', tone: 'blue' },
        { id: 'b2-c1', label: 'toolCall: call_abc|fc_0123456789', tone: 'green' },
        { id: 'b2-c2', label: m.noResultToolCall, tone: 'amber' },
      ],
    },
    {
      id: 'msg-3',
      orderTag: '#3',
      role: m.systemMidPatchRole,
      tone: 'teal',
      blocks: [{ id: 'b3-s', label: m.systemMidPatchBlock, tone: 'teal' }],
    },
    {
      id: 'msg-4',
      orderTag: '#4',
      role: 'toolResult',
      tone: 'green',
      blocks: [{ id: 'b4-r', label: 'call_abc|fc_0123456789 · isError:false · ["A"]', tone: 'green' }],
    },
    {
      id: 'msg-5',
      orderTag: '#5',
      role: 'assistant (aborted)',
      tone: 'rose',
      blocks: [{ id: 'b5-a', label: 'text: "Half an ans" · stopReason:"aborted"', tone: 'rose' }],
    },
  ]
})

const transformedMessages = computed<RenderMessage[]>(() => {
  if (passStep.value === 'input') return [...diskMessages.value]

  const same = isSameModel.value
  const t = target.value
  const m = copy.value.messages
  const id1 = same ? 'call_abc|fc_0123456789' : t.remapId('call_abc|fc_0123456789', 0)
  const id2 = same ? 'call_def|fc_9876543210' : t.remapId('call_def|fc_9876543210', 1)

  const m1: RenderMessage = {
    id: 'msg-1',
    orderTag: '#1',
    role: 'user',
    tone: 'blue',
    diffTag: !t.supportsImages ? m.diffImageDowngraded : m.diffImageKept,
    diffTone: !t.supportsImages ? 'amber' : 'teal',
    blocks: [
      { id: 'o1-t', label: 'text: "Look at this."', tone: 'blue' },
      t.supportsImages
        ? { id: 'o1-i', label: '<image>', tone: 'teal' }
        : { id: 'o1-i', label: 'text: "(image omitted: model does not support images)"', tone: 'amber' },
    ],
  }

  const m2Blocks: RenderBlock[] = same
    ? [
        { id: 'o2-th', label: 'thinking: "Need to read two files." · sig:true', tone: 'plum' },
        { id: 'o2-rd', label: 'thinking(redacted): "[Reasoning redacted]" · sig:true', tone: 'gray' },
        { id: 'o2-tx', label: 'text: "Reading." · textSig:true', tone: 'blue' },
        { id: 'o2-c1', label: `toolCall: ${id1}`, tone: 'green' },
        { id: 'o2-c2', label: `toolCall: ${id2}`, tone: 'amber' },
      ]
    : [
        { id: 'o2-th', label: m.thinkingPlainText, tone: 'amber' },
        { id: 'o2-rd', label: m.redactedDropped, tone: 'rose', strike: true },
        { id: 'o2-tx', label: m.textSigStripped, tone: 'blue' },
        { id: 'o2-c1', label: `toolCall: ${id1}`, tone: 'green' },
        { id: 'o2-c2', label: `toolCall: ${id2}`, tone: 'amber' },
      ]

  const m2: RenderMessage = {
    id: 'msg-2',
    orderTag: '#2',
    role: 'assistant (toolUse)',
    tone: 'plum',
    diffTag: same ? m.diffSameModelKept : m.diffCrossModelRewritten,
    diffTone: same ? 'teal' : 'amber',
    blocks: m2Blocks,
  }

  const m3: RenderMessage = {
    id: 'msg-3',
    orderTag: passStep.value === 'pass2' ? m.orderHeldDeferred : '#3',
    role: m.systemMidPatchRole,
    tone: 'teal',
    diffTag: passStep.value === 'pass2' ? m.diffPass2Held : m.diffPass1NotReordered,
    diffTone: passStep.value === 'pass2' ? 'violet' : undefined,
    blocks: [{ id: 'o3-s', label: 'toolsAdded: ["grep"]', tone: 'teal' }],
  }

  const m4: RenderMessage = {
    id: 'msg-4',
    orderTag: passStep.value === 'pass2' ? '#3' : '#4',
    role: 'toolResult',
    tone: 'green',
    diffTag: !same ? m.diffToolCallIdRemapped(id1) : undefined,
    diffTone: !same ? 'amber' : undefined,
    blocks: [{ id: 'o4-r', label: `${id1} · isError:false · ["A"]`, tone: 'green' }],
  }

  if (passStep.value === 'pass1') {
    return [m1, m2, m3, m4, diskMessages.value[4]]
  }

  const syntheticOrphan: RenderMessage = {
    id: 'msg-orphan',
    orderTag: m.orderSynthetic,
    role: m.orphanRole,
    tone: 'rose',
    diffTag: m.diffOrphanSynthesized,
    diffTone: 'rose',
    blocks: [{ id: 'o-or', label: `${id2} · isError:true · ["No result provided"]`, tone: 'rose' }],
  }

  return [m1, m2, m4, syntheticOrphan, m3]
})

const invariantBanner = computed<{ text: string; tone: 'teal' | 'amber' | 'rose' }>(() => {
  const inv = copy.value.invariants
  if (passStep.value === 'input') {
    return {
      text: inv.input,
      tone: 'teal',
    }
  }
  if (passStep.value === 'pass1') {
    if (isSameModel.value) {
      return {
        text: inv.pass1SameModel,
        tone: 'teal',
      }
    }
    return {
      text: inv.pass1CrossModel(target.value.label, target.value.idRule),
      tone: 'amber',
    }
  }
  return {
    text: isSameModel.value ? inv.pass2SameModel : inv.pass2CrossModel(target.value.label),
    tone: 'rose',
  }
})

function isTargetId(v: string | null): v is TargetModelId {
  return v !== null && Object.prototype.hasOwnProperty.call(TARGET_MODEL_SPECS, v)
}

function isPassStep(v: string | null): v is PassStep {
  return v === 'input' || v === 'pass1' || v === 'pass2'
}

function onTargetChange(v: string | null) {
  if (isTargetId(v)) targetId.value = v
}

function onStepChange(v: string | null) {
  if (isPassStep(v)) passStep.value = v
}

function applyPreset(targetChoice: TargetModelId, stepChoice: PassStep) {
  targetId.value = targetChoice
  passStep.value = stepChoice
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-presets" role="group" :aria-label="copy.presetsAria">
      <span class="pi-lab-label">{{ copy.whatIfLabel }}</span>
      <Button @click="applyPreset('anthropic-text', 'pass2')">{{ copy.presets.anthropicText }}</Button>
      <Button @click="applyPreset('same-gpt5', 'pass2')">{{ copy.presets.sameModelPass2 }}</Button>
      <Button @click="applyPreset('mistral-9', 'pass2')">{{ copy.presets.mistral9 }}</Button>
      <Button @click="applyPreset('openai-completions', 'pass1')">{{ copy.presets.sameProviderNewApi }}</Button>
      <Button @click="applyPreset('anthropic-text', 'input')">{{ copy.presets.resetInput }}</Button>
    </div>

    <div class="pi-lab-controls transform-controls">
      <Select :value="targetId" :items="[...targetItems]" @value-change="onTargetChange">
        <SelectLabel>{{ copy.targetModelLabel }}</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in targetItems" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <div class="triple-check">
        <span class="pi-chip" :class="target.provider === SOURCE_MODEL.provider ? 'teal' : 'rose'">
          provider: {{ target.provider }} {{ target.provider === SOURCE_MODEL.provider ? '✓' : '≠' }}
        </span>
        <span class="pi-chip" :class="target.api === SOURCE_MODEL.api ? 'teal' : 'rose'">
          api: {{ target.api }} {{ target.api === SOURCE_MODEL.api ? '✓' : '≠' }}
        </span>
        <span class="pi-chip" :class="target.model === SOURCE_MODEL.model ? 'teal' : 'rose'">
          model: {{ target.model }} {{ target.model === SOURCE_MODEL.model ? '✓' : '≠' }}
        </span>
      </div>
    </div>

    <Stepper
      :value="passStep"
      :linear="false"
      :aria-label="copy.stepperAria"
      @value-change="onStepChange"
    >
      <StepperList>
        <StepperItem v-for="(step, idx) in stepDefs" :key="step.value" :value="step.value">
          <StepperTrigger>
            <StepperIndicator>{{ idx }}</StepperIndicator>
            <StepperTitle>{{ step.title }}</StepperTitle>
          </StepperTrigger>
          <StepperSeparator v-if="idx < stepDefs.length - 1" />
        </StepperItem>
      </StepperList>

      <StepperPanel v-for="step in stepDefs" :key="step.value" :value="step.value" class="step-summary">
        {{ step.summary }}
      </StepperPanel>

      <div class="stepper-nav">
        <StepperPrevious>{{ copy.prevPass }}</StepperPrevious>
        <StepperNext data-variant="solid">{{ copy.nextPass }}</StepperNext>
        <span class="pi-chip gray">{{ copy.sourceModelChip }}</span>
        <span v-if="!isSameModel && passStep !== 'input'" class="pi-chip amber">
          {{ copy.docVsCodeChip }}
        </span>
      </div>
    </Stepper>

    <div class="pi-lab-invariant" :class="`tone-${invariantBanner.tone}`" aria-live="polite">
      {{ invariantBanner.text }}
    </div>

    <Resizable :aria-label="copy.splitCompareAria">
      <ResizablePanel :default-size="47" :min-size="32">
        <div class="pane-head">
          <h4>{{ copy.diskPaneTitle }}</h4>
          <span class="pi-chip teal">{{ copy.neverOverwrittenChip }}</span>
        </div>
        <div class="msg-stack">
          <article
            v-for="msg in diskMessages"
            :key="msg.id"
            class="msg-card"
            :class="{ 'is-stripped-source': passStep === 'pass2' && msg.id === 'msg-5' }"
          >
            <div class="msg-head">
              <span class="pi-chip" :class="msg.tone">{{ msg.orderTag }} {{ msg.role }}</span>
              <span v-if="passStep === 'pass2' && msg.id === 'msg-5'" class="pi-chip rose">
                {{ copy.skippedOnSendChip }}
              </span>
            </div>
            <div class="block-list">
              <span v-for="b in msg.blocks" :key="b.id" class="pi-chip block-chip" :class="b.tone">
                {{ b.label }}
              </span>
            </div>
          </article>
        </div>
      </ResizablePanel>

      <ResizableHandle :aria-label="copy.resizeHandleAria" />

      <ResizablePanel :default-size="53" :min-size="32">
        <div class="pane-head">
          <h4>{{ copy.targetPaneTitle(target.api, transformedMessages.length) }}</h4>
          <span class="pi-chip" :class="isSameModel ? 'teal' : 'amber'">
            {{ isSameModel ? copy.sameModelChip : copy.crossModelChip }}
          </span>
        </div>
        <div class="msg-stack">
          <motion.article
            v-for="msg in transformedMessages"
            :key="msg.id"
            layout
            :transition="springTransition"
            class="msg-card"
          >
            <div class="msg-head">
              <span class="pi-chip" :class="msg.tone">{{ msg.orderTag }} {{ msg.role }}</span>
              <span v-if="msg.diffTag" class="pi-chip" :class="msg.diffTone ?? 'gray'">
                {{ msg.diffTag }}
              </span>
            </div>
            <div class="block-list">
              <span
                v-for="b in msg.blocks"
                :key="b.id"
                class="pi-chip block-chip"
                :class="[b.tone, { 'is-strike': b.strike }]"
              >
                {{ b.label }}
              </span>
            </div>
          </motion.article>
        </div>
      </ResizablePanel>
    </Resizable>
  </div>
</template>

<style scoped>
.transform-controls {
  justify-content: space-between;
}
.triple-check {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
:deep([data-slot="stepper-item"][data-current] [data-slot="stepper-trigger"]) {
  background: var(--ui-primary);
  border-color: var(--ui-primary);
  color: var(--ui-primary-foreground);
  font-weight: 600;
}
:deep([data-slot="stepper-item"][data-complete] [data-slot="stepper-trigger"]) {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
}
:deep([data-slot="stepper-item"][data-current] [data-slot="stepper-indicator"]) {
  background: rgba(255, 255, 255, 0.22);
}
.step-summary {
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ui-muted-foreground);
  margin-bottom: 8px;
}
.stepper-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.pane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.pane-head h4 {
  margin: 0;
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
.msg-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.msg-card {
  padding: 8px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.msg-card.is-stripped-source {
  border-style: dashed;
  border-color: var(--pi-rose-border);
}
.msg-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.block-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.block-chip {
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
}
.is-strike {
  text-decoration: line-through;
  opacity: 0.78;
}
</style>
