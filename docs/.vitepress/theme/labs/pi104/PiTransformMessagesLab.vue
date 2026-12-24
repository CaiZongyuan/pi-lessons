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

type TargetModelId = 'same-gpt5' | 'anthropic-text' | 'mistral-9' | 'openai-completions'
type PassStep = 'input' | 'pass1' | 'pass2'

interface TargetModelSpec {
  readonly id: TargetModelId
  readonly label: string
  readonly provider: string
  readonly api: string
  readonly model: string
  readonly supportsImages: boolean
  readonly idRule: string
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

const TARGET_MODELS: Record<TargetModelId, TargetModelSpec> = {
  'same-gpt5': {
    id: 'same-gpt5',
    label: '同模型 openai/gpt-5',
    provider: 'openai',
    api: 'openai-responses',
    model: 'gpt-5',
    supportsImages: true,
    idRule: '保留原 call_id|item_id',
    remapId: (raw) => raw,
  },
  'anthropic-text': {
    id: 'anthropic-text',
    label: 'anthropic/claude (纯文本)',
    provider: 'anthropic',
    api: 'anthropic-messages',
    model: 'claude-sonnet-4',
    supportsImages: false,
    idRule: '[a-zA-Z0-9_-] ≤64 字符（| → _）',
    remapId: (raw) => raw.replace(/[^a-zA-Z0-9_-]/g, '_'),
  },
  'mistral-9': {
    id: 'mistral-9',
    label: 'mistral (9位ID)',
    provider: 'mistral',
    api: 'mistral-conversations',
    model: 'mistral-large',
    supportsImages: false,
    idRule: '严格 9 位字母数字 [a-zA-Z0-9]{9}',
    remapId: (_raw, idx) => (idx === 0 ? 'callabc01' : 'calldef02'),
  },
  'openai-completions': {
    id: 'openai-completions',
    label: 'openai-completions (异模型)',
    provider: 'openai',
    api: 'openai-completions',
    model: 'gpt-4o',
    supportsImages: true,
    idRule: '截断/规范化 ≤40 字符（| → _）',
    remapId: (raw) => raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40),
  },
}

const TARGET_ITEMS: ReadonlyArray<{ value: TargetModelId; label: string }> = [
  { value: 'same-gpt5', label: TARGET_MODELS['same-gpt5'].label },
  { value: 'anthropic-text', label: TARGET_MODELS['anthropic-text'].label },
  { value: 'mistral-9', label: TARGET_MODELS['mistral-9'].label },
  { value: 'openai-completions', label: TARGET_MODELS['openai-completions'].label },
]

const STEP_DEFS: ReadonlyArray<{ value: PassStep; title: string; summary: string }> = [
  {
    value: 'input',
    title: '原始输入 (5 条)',
    summary: '源自 openai/gpt-5 (openai-responses) 的 5 条原始记录：含图像、可见思考+签名、加密隐藏思考、2 个工具调用（1 已响应、1 孤儿）、夹在中间的 system 补丁与 1 个 aborted 助手轮。',
  },
  {
    value: 'pass1',
    title: 'Pass 1 · 步骤 0–3',
    summary: '逐条按目标模型改写：步骤 0 降级不支持的图像；步骤 1 跨模型将可见 thinking 转为纯文本（绝无 <thinking> 标签！）并丢弃 redacted；步骤 2 剥离签名；步骤 3 规范化工具 ID 并重映射已有 toolResult。',
  },
  {
    value: 'pass2',
    title: 'Pass 2 · 步骤 4–5',
    summary: '对所有目标模型（含同模型！）无条件执行：步骤 4 跳过 stopReason 为 error/aborted 的助手轮；步骤 5 为孤儿调用补齐 isError:true 的合成 toolResult，并把夹在中间的 system 补丁暂存到所有 toolResult 之后再放出。',
  },
]

const springTransition = { type: 'spring' as const, stiffness: 400, damping: 32 }

const targetId = ref<TargetModelId>('anthropic-text')
const passStep = ref<PassStep>('pass2')

const target = computed(() => TARGET_MODELS[targetId.value])

const isSameModel = computed(
  () =>
    target.value.provider === SOURCE_MODEL.provider &&
    target.value.api === SOURCE_MODEL.api &&
    target.value.model === SOURCE_MODEL.model,
)

const diskMessages: readonly RenderMessage[] = [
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
      { id: 'b2-c2', label: 'toolCall: call_def|fc_9876543210（无结果）', tone: 'amber' },
    ],
  },
  {
    id: 'msg-3',
    orderTag: '#3',
    role: 'system (中途补丁)',
    tone: 'teal',
    blocks: [{ id: 'b3-s', label: 'toolsAdded: ["grep"]（夹在调用与结果间）', tone: 'teal' }],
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

const transformedMessages = computed<RenderMessage[]>(() => {
  if (passStep.value === 'input') return [...diskMessages]

  const same = isSameModel.value
  const t = target.value
  const id1 = same ? 'call_abc|fc_0123456789' : t.remapId('call_abc|fc_0123456789', 0)
  const id2 = same ? 'call_def|fc_9876543210' : t.remapId('call_def|fc_9876543210', 1)

  const m1: RenderMessage = {
    id: 'msg-1',
    orderTag: '#1',
    role: 'user',
    tone: 'blue',
    diffTag: !t.supportsImages ? '步骤 0：图像降级占位文本' : '图像原样保留',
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
        { id: 'o2-th', label: 'text: "Need to read two files."（纯文本，无 <thinking> 标签）', tone: 'amber' },
        { id: 'o2-rd', label: 'redacted thinking 已丢弃', tone: 'rose', strike: true },
        { id: 'o2-tx', label: 'text: "Reading." · sig:false（签名已剥离）', tone: 'blue' },
        { id: 'o2-c1', label: `toolCall: ${id1}`, tone: 'green' },
        { id: 'o2-c2', label: `toolCall: ${id2}`, tone: 'amber' },
      ]

  const m2: RenderMessage = {
    id: 'msg-2',
    orderTag: '#2',
    role: 'assistant (toolUse)',
    tone: 'plum',
    diffTag: same ? '同模型三元组一致：保留思考与签名' : '步骤 1–3：思考转纯文本 · 删 redacted · 去签名 · 改 ID',
    diffTone: same ? 'teal' : 'amber',
    blocks: m2Blocks,
  }

  const m3: RenderMessage = {
    id: 'msg-3',
    orderTag: passStep.value === 'pass2' ? '#5（暂存后移）' : '#3',
    role: 'system (中途补丁)',
    tone: 'teal',
    diffTag: passStep.value === 'pass2' ? 'Pass 2 暂存：等工具结果全部输出后再放出' : 'Pass 1 暂未重排',
    diffTone: passStep.value === 'pass2' ? 'violet' : undefined,
    blocks: [{ id: 'o3-s', label: 'toolsAdded: ["grep"]', tone: 'teal' }],
  }

  const m4: RenderMessage = {
    id: 'msg-4',
    orderTag: passStep.value === 'pass2' ? '#3' : '#4',
    role: 'toolResult',
    tone: 'green',
    diffTag: !same ? `步骤 3：toolCallId 重映射为 ${id1}` : undefined,
    diffTone: !same ? 'amber' : undefined,
    blocks: [{ id: 'o4-r', label: `${id1} · isError:false · ["A"]`, tone: 'green' }],
  }

  if (passStep.value === 'pass1') {
    return [m1, m2, m3, m4, diskMessages[4]]
  }

  const syntheticOrphan: RenderMessage = {
    id: 'msg-orphan',
    orderTag: '#4（合成）',
    role: 'toolResult (孤儿补全)',
    tone: 'rose',
    diffTag: '步骤 5：为未响应调用合成错误结果',
    diffTone: 'rose',
    blocks: [{ id: 'o-or', label: `${id2} · isError:true · ["No result provided"]`, tone: 'rose' }],
  }

  return [m1, m2, m4, syntheticOrphan, m3]
})

const invariantBanner = computed<{ text: string; tone: 'teal' | 'amber' | 'rose' }>(() => {
  if (passStep.value === 'input') {
    return {
      text: '原始 5 条历史保留在磁盘 JSONL 中；transformMessages() 仅在每次发往适配器前按目标模型重写副本，永不修改磁盘。',
      tone: 'teal',
    }
  }
  if (passStep.value === 'pass1') {
    if (isSameModel.value) {
      return {
        text: 'Pass 1：provider、api、model 三字段完全一致，思考块、redacted 块、签名和原 ID 全部保留；但 Pass 2 仍将无条件运行！',
        tone: 'teal',
      }
    }
    return {
      text: `Pass 1 跨模型改写（${target.value.label}）：可见思考转为普通文本（代码实际不加 <thinking> 标签！），redacted 丢弃，签名剥离，ID 按 ${target.value.idRule} 重映射。`,
      tone: 'amber',
    }
  }
  return {
    text: isSameModel.value
      ? 'Pass 2 无条件运行（即使同模型！）：删除 #5 aborted 轮，为 call_def 合成 isError:true 结果，并将夹在中间的 system 补丁延后到工具结果之后；磁盘 5 条原样不动。'
      : `Pass 2 完成（${target.value.label}）：在 Pass 1 改写基础上删除 aborted 轮、按新 ID 合成孤儿 toolResult、将 system 补丁后移；磁盘 JSONL 保持 5 条未改动。`,
    tone: 'rose',
  }
})

function isTargetId(v: string | null): v is TargetModelId {
  return v !== null && Object.prototype.hasOwnProperty.call(TARGET_MODELS, v)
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
    <div class="pi-lab-presets" role="group" aria-label="跨模型改写预设实验">
      <span class="pi-lab-label">如果……会怎样？</span>
      <Button @click="applyPreset('anthropic-text', 'pass2')">跨切纯文本 Anthropic</Button>
      <Button @click="applyPreset('same-gpt5', 'pass2')">同模型仍跑 Pass 2</Button>
      <Button @click="applyPreset('mistral-9', 'pass2')">切 Mistral 9 位 ID</Button>
      <Button @click="applyPreset('openai-completions', 'pass1')">同厂商但换 API</Button>
      <Button @click="applyPreset('anthropic-text', 'input')">重置回原始输入</Button>
    </div>

    <div class="pi-lab-controls transform-controls">
      <Select :value="targetId" :items="[...TARGET_ITEMS]" @value-change="onTargetChange">
        <SelectLabel>目标模型</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in TARGET_ITEMS" :key="item.value" :value="item.value">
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
      aria-label="transformMessages 两阶段步进器"
      @value-change="onStepChange"
    >
      <StepperList>
        <StepperItem v-for="(step, idx) in STEP_DEFS" :key="step.value" :value="step.value">
          <StepperTrigger>
            <StepperIndicator>{{ idx }}</StepperIndicator>
            <StepperTitle>{{ step.title }}</StepperTitle>
          </StepperTrigger>
          <StepperSeparator v-if="idx < STEP_DEFS.length - 1" />
        </StepperItem>
      </StepperList>

      <StepperPanel v-for="step in STEP_DEFS" :key="step.value" :value="step.value" class="step-summary">
        {{ step.summary }}
      </StepperPanel>

      <div class="stepper-nav">
        <StepperPrevious>上一遍</StepperPrevious>
        <StepperNext data-variant="solid">下一遍</StepperNext>
        <span class="pi-chip gray">源模型：openai / openai-responses / gpt-5</span>
        <span v-if="!isSameModel && passStep !== 'input'" class="pi-chip amber">
          文档 ≠ 代码：纯文本无 &lt;thinking&gt; 标签
        </span>
      </div>
    </Stepper>

    <div class="pi-lab-invariant" :class="`tone-${invariantBanner.tone}`" aria-live="polite">
      {{ invariantBanner.text }}
    </div>

    <Resizable aria-label="磁盘原貌与改写结果分栏对照">
      <ResizablePanel :default-size="47" :min-size="32">
        <div class="pane-head">
          <h4>磁盘 JSONL 原貌（始终 5 条 · 只读未改）</h4>
          <span class="pi-chip teal">永不覆写</span>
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
                发送时跳过，磁盘保留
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

      <ResizableHandle aria-label="拖动调整磁盘与改写视图比例" />

      <ResizablePanel :default-size="53" :min-size="32">
        <div class="pane-head">
          <h4>发往 {{ target.api }} 的结果（{{ transformedMessages.length }} 条）</h4>
          <span class="pi-chip" :class="isSameModel ? 'teal' : 'amber'">
            {{ isSameModel ? '同模型' : '跨模型改写' }}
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
