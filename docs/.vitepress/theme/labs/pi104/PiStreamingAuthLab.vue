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

type StreamScenarioId = 'success' | 'missing-key' | 'abort-mid' | 'partial-json'
type GrammarPhase = 'setup' | 'start' | 'blocks' | 'done' | 'error' | 'error-no-start'

interface StreamStep {
  readonly id: string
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

const SCENARIOS: Record<StreamScenarioId, StreamScenarioDef> = {
  success: {
    id: 'success',
    label: '正常: thinking + text + toolCall',
    defaultStep: 7,
    defaultPin: 2,
    invariant: '共享实时 partial 对象（ref#0x1A）：Anthropic 等适配器在每个事件中推入同一个 output 引用；若在事件 #3 仅保存引用而非深拷贝，到事件 #8 时它已被原地改写！',
    tone: 'amber',
    steps: [
      {
        id: 'ok-1',
        seq: 1,
        eventType: 'start',
        payload: 'stopReason: "pending"',
        phase: 'start',
        note: '厂商接受请求，创建空 output 对象（ref#0x1A）并推入 start。',
        partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [] }, null, 2),
        tone: 'plum',
      },
      {
        id: 'ok-2',
        seq: 2,
        eventType: 'thinking_start [0]',
        payload: 'contentIndex: 0',
        phase: 'blocks',
        note: '在 content[0] 追加空 thinking 块（遵循「start 时为空，仅靠 delta 增长」规则）。',
        partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [{ type: 'thinking', thinking: '' }] }, null, 2),
        tone: 'plum',
      },
      {
        id: 'ok-3',
        seq: 3,
        eventType: 'thinking_delta [0]',
        payload: 'delta: "The user wants t"',
        phase: 'blocks',
        note: '原地修改 ref#0x1A.content[0].thinking。适合在此处捕获引用 vs 深拷贝！',
        partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [{ type: 'thinking', thinking: 'The user wants t' }] }, null, 2),
        tone: 'plum',
      },
      {
        id: 'ok-4',
        seq: 4,
        eventType: 'thinking_delta [0] → thinking_end [0]',
        payload: 'content: "The user wants the file."',
        phase: 'blocks',
        note: 'thinking_end 给出该块权威文本，原对象 ref#0x1A 已被就地追加完整。',
        partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [{ type: 'thinking', thinking: 'The user wants the file.' }] }, null, 2),
        tone: 'plum',
      },
      {
        id: 'ok-5',
        seq: 5,
        eventType: 'text_start [1] → text_delta [1]',
        payload: 'delta: "Reading hello.tx"',
        phase: 'blocks',
        note: '同一 ref#0x1A 的 content 增长到 2 个块；早期保存的 savedRef 此时也「穿越」出了 text 块！',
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
        note: '文本块收敛，ref#0x1A.content[1].text 完成拼接。',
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
        note: '追加 toolCall 块并用 parseStreamingJson 即时解析半截 JSON，保证 arguments 始终是对象。',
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
        payload: 'reason: "toolUse" · message (无 partial)',
        phase: 'done',
        note: '清除临时字段并推入终止事件 done（携带完整 message，不再携带 partial）；此后任何推入都会被丢弃。',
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
    label: '缺 API Key: Models.stream() vs 直调适配器',
    defaultStep: 1,
    defaultPin: 0,
    invariant: '易踩的坑（图 2.4）：Models.stream() 经 lazyStream 同步返回流对象，后台 applyAuth 缺密钥只发 1 条无 start 的 error 事件；而直调适配器 streamSimple() 在建流前调用 assertRequestAuth，会同步抛出异常！',
    tone: 'rose',
    steps: [
      {
        id: 'mk-1',
        seq: 1,
        eventType: 'Models.stream() 同步返回流',
        payload: 'lazyStream(model, setup) → AssistantMessageEventStream',
        phase: 'setup',
        note: '在任何 await / applyAuth() 执行前，调用方已经拿到流对象，不会触发外层 try/catch。',
        partialJsonPreview: '// 尚未收到任何事件，后台开始执行 setup():\n// requireChatProvider → applyAuth → getAuth(model)',
        tone: 'amber',
      },
      {
        id: 'mk-2',
        seq: 2,
        eventType: 'error（无 start！）',
        payload: 'reason: "error" · "Provider is not configured: nokey"',
        phase: 'error-no-start',
        note: 'applyAuth 抛出 ModelsError("auth")，lazyStream 捕获后直接向流推入唯一终止事件 error（跳过 start）。',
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
    label: 'text_delta #1 后中止',
    defaultStep: 5,
    defaultPin: 2,
    invariant: '中止流式传输（$abort 采集）：消费方在事件 #3 触发 signal.abort() 后，队列中已排队的 3 个 delta 仍会继续送达；最终消息保留全部已收文本，且 stopReason 为 "aborted" 而非 "error"。',
    tone: 'rose',
    steps: [
      {
        id: 'ab-1',
        seq: 1,
        eventType: 'start',
        payload: 'stopReason: "pending"',
        phase: 'start',
        note: '请求已建立并初始化空 output 对象。',
        partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [] }, null, 2),
        tone: 'plum',
      },
      {
        id: 'ab-2',
        seq: 2,
        eventType: 'text_start [0]',
        payload: 'contentIndex: 0',
        phase: 'blocks',
        note: '在 content[0] 追加空文本块。',
        partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [{ type: 'text', text: '' }] }, null, 2),
        tone: 'teal',
      },
      {
        id: 'ab-3',
        seq: 3,
        eventType: 'text_delta [0]（消费方此刻 abort！）',
        payload: 'delta: "This answer is l"',
        phase: 'blocks',
        note: '消费方收到首块 delta 立刻调用 controller.abort()！但上游缓冲队列里已有后续分片。',
        partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [{ type: 'text', text: 'This answer is l' }] }, null, 2),
        tone: 'amber',
      },
      {
        id: 'ab-4',
        seq: 4,
        eventType: 'text_delta [0]（已排队仍送达）',
        payload: 'delta: "ong enough to be"',
        phase: 'blocks',
        note: '已在流缓冲中排队的分片不会被静默吞掉，继续叠加到共享 partial。',
        partialJsonPreview: JSON.stringify({ stopReason: 'pending', content: [{ type: 'text', text: 'This answer is long enough to be' }] }, null, 2),
        tone: 'amber',
      },
      {
        id: 'ab-5',
        seq: 5,
        eventType: 'text_delta [0] ×2（残余排空）',
        payload: 'delta: " cut off in the " + "middle of stream"',
        phase: 'blocks',
        note: '其余两个已排队 delta 全部送达后，适配器检测到 signal.aborted 进入 catch 清理路径。',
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
        note: 'catch 剥离临时字段，保留已生成的全部文本与 usage，但下次请求时 transformMessages Pass 2 会跳过此 aborted 轮。',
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
    label: '流式不完整 JSON 工具参数',
    defaultStep: 2,
    defaultPin: 1,
    invariant: '工具参数始终是合法对象（ai/utils/json-parse.ts:104）：每个 toolcall_delta 到来时适配器拼接临时 partialJson 并调用 parseStreamingJson（修复 JSON.parse → partial-json → 兜底 {}），绝不抛异常。',
    tone: 'teal',
    steps: [
      {
        id: 'pj-1',
        seq: 1,
        eventType: 'toolcall_start [0]',
        payload: 'id: "call_1", name: "read"',
        phase: 'blocks',
        note: '初始化工具调用块，挂上临时字段 partialJson: ""，arguments 初始为 {}。',
        rawDeltaBuffer: '',
        parserStage: '空串兜底 → {}',
        partialJsonPreview: JSON.stringify({ type: 'toolCall', id: 'call_1', name: 'read', arguments: {}, partialJson: '' }, null, 2),
        tone: 'plum',
      },
      {
        id: 'pj-2',
        seq: 2,
        eventType: 'toolcall_delta [0] #1',
        payload: 'delta: "{\\"path\\":\\"hello.t"',
        phase: 'blocks',
        note: 'JSON 字符串未闭合；JSON.parse 失败后由 partial-json 补全引号与括号，实时输出 { path: "hello.t" }。',
        rawDeltaBuffer: '{"path":"hello.t',
        parserStage: 'partial-json 自动补全未闭合字符串与对象',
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
        note: '对象键增长为 path 与 limit，UI 直接读 partial.content[i].arguments 渲染进度，无需自行拼接 delta。',
        rawDeltaBuffer: '{"path":"hello.txt","limit":1',
        parserStage: 'partial-json 解析半截数值键 → { path, limit: 1 }',
        partialJsonPreview: JSON.stringify(
          { type: 'toolCall', id: 'call_1', name: 'read', arguments: { path: 'hello.txt', limit: 1 }, partialJson: '{"path":"hello.txt","limit":1' },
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
        note: '块停止时删除临时字段 index / partialJson，输出最终干净的 ToolCall 对象。',
        rawDeltaBuffer: '{"path":"hello.txt","limit":12}',
        parserStage: 'JSON.parse 精确通过 · 剥离 partialJson 临时字段',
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

const SCENARIO_ITEMS: ReadonlyArray<{ value: StreamScenarioId; label: string }> = [
  { value: 'success', label: SCENARIOS.success.label },
  { value: 'missing-key', label: SCENARIOS['missing-key'].label },
  { value: 'abort-mid', label: SCENARIOS['abort-mid'].label },
  { value: 'partial-json', label: SCENARIOS['partial-json'].label },
]

const scenarioId = ref<StreamScenarioId>('success')
const stepIndex = ref(SCENARIOS.success.defaultStep)
const pinnedStepIndex = ref(SCENARIOS.success.defaultPin)

const scenario = computed(() => SCENARIOS[scenarioId.value])
const safeStepIndex = computed(() => Math.min(stepIndex.value, scenario.value.steps.length - 1))
const safePinIndex = computed(() => Math.min(pinnedStepIndex.value, safeStepIndex.value))
const currentStep = computed(() => scenario.value.steps[safeStepIndex.value] ?? scenario.value.steps[0])
const pinnedStep = computed(() => scenario.value.steps[safePinIndex.value] ?? scenario.value.steps[0])
const refMutated = computed(() => safeStepIndex.value > safePinIndex.value)

function isScenarioId(v: string | null): v is StreamScenarioId {
  return v !== null && Object.prototype.hasOwnProperty.call(SCENARIOS, v)
}

function selectScenario(id: StreamScenarioId) {
  scenarioId.value = id
  stepIndex.value = SCENARIOS[id].defaultStep
  pinnedStepIndex.value = SCENARIOS[id].defaultPin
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
    <div class="pi-lab-presets" role="group" aria-label="流式协议场景预设">
      <span class="pi-lab-label">如果……会怎样？</span>
      <Button @click="selectScenario('success')">完整三块流 + partial 覆盖</Button>
      <Button @click="selectScenario('missing-key')">缺 API Key 双路径对照</Button>
      <Button @click="selectScenario('abort-mid')">首块 delta 后中止</Button>
      <Button @click="selectScenario('partial-json')">半截 JSON 参数实时修复</Button>
    </div>

    <div class="pi-lab-controls stream-controls">
      <Select :value="scenarioId" :items="[...SCENARIO_ITEMS]" @value-change="onScenarioChange">
        <SelectLabel>流式协议场景</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in SCENARIO_ITEMS" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Toolbar aria-label="流式事件单步控制">
        <ToolbarButton :disabled="safeStepIndex === 0" @click="prevEvent">上一事件</ToolbarButton>
        <ToolbarButton
          data-variant="solid"
          :disabled="safeStepIndex >= scenario.steps.length - 1"
          @click="nextEvent"
        >
          下一事件
        </ToolbarButton>
        <ToolbarButton :disabled="safeStepIndex >= scenario.steps.length - 1" @click="jumpEnd">
          直达终态
        </ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton @click="resetStream">重置流式实验</ToolbarButton>
      </Toolbar>
    </div>

    <div class="grammar-strip" aria-label="事件语法状态位置">
      <span class="pi-chip" :class="currentStep.phase === 'setup' ? 'amber active-stage' : 'gray'">setup</span>
      <span aria-hidden="true">→</span>
      <span class="pi-chip" :class="currentStep.phase === 'start' ? 'plum active-stage' : 'gray'">start (once)</span>
      <span aria-hidden="true">→</span>
      <span class="pi-chip" :class="currentStep.phase === 'blocks' ? 'teal active-stage' : 'gray'">*_start/_delta*/_end</span>
      <span aria-hidden="true">→</span>
      <span class="pi-chip" :class="currentStep.phase === 'done' ? 'green active-stage' : 'gray'">done</span>
      <span class="pi-chip" :class="currentStep.phase === 'error' ? 'rose active-stage' : 'gray'">error</span>
      <span class="pi-chip" :class="currentStep.phase === 'error-no-start' ? 'rose active-stage' : 'gray'">
        setup 失败 → error（无 start）
      </span>
    </div>

    <div class="pi-lab-invariant" :class="`tone-${scenario.tone}`" aria-live="polite">
      {{ scenario.invariant }}
    </div>

    <Resizable aria-label="事件时间轴与 partial 引用对照面板">
      <ResizablePanel :default-size="45" :min-size="30">
        <div class="pane-head">
          <h4>EVENT STREAM（第 {{ safeStepIndex + 1 }} / {{ scenario.steps.length }} 步）</h4>
          <Button
            v-if="scenarioId !== 'missing-key'"
            @click="pinCurrentStep"
          >
            在此事件捕获引用
          </Button>
        </div>

        <ScrollArea class="stream-scroll">
          <ScrollAreaViewport role="region" aria-label="流式事件列表滚动区">
            <ScrollAreaContent>
              <Timeline aria-label="AssistantMessageEvent 事件序列">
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
                        已捕获点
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

      <ResizableHandle aria-label="拖动调整事件轴与对象快照面板比例" />

      <ResizablePanel :default-size="55" :min-size="32">
        <template v-if="scenarioId === 'missing-key'">
          <div class="compare-stack">
            <div class="compare-box tone-box-amber">
              <div class="box-head">
                <strong>路径 A：Models.stream()（异步鉴权）</strong>
                <span class="pi-chip rose">不抛同步异常 · 无 start</span>
              </div>
              <pre class="pi-code-mini">const stream = models.stream(model, ctx) // 同步返回流！
for await (const ev of stream) {
  // 直接收到第 1 条事件：
  // { type: "error", reason: "error",
  //   error: { stopReason: "error",
  //            errorMessage: "Provider is not configured: nokey" } }
}</pre>
            </div>

            <div class="compare-box tone-box-rose">
              <div class="box-head">
                <strong>路径 B：直调 adapter.streamSimple()</strong>
                <span class="pi-chip rose">同步抛出异常</span>
              </div>
              <pre class="pi-code-mini">// ai/api/anthropic-messages.ts:933
assertRequestAuth(options) // 建流之前同步校验！
// → throw Error("Missing API key")
// 调用方根本拿不到 AssistantMessageEventStream 实例</pre>
            </div>
          </div>
        </template>

        <template v-else>
          <div class="compare-stack">
            <div v-if="currentStep.rawDeltaBuffer !== undefined" class="compare-box tone-box-teal">
              <div class="box-head">
                <strong>parseStreamingJson() 实时解析</strong>
                <span class="pi-chip teal">{{ currentStep.parserStage }}</span>
              </div>
              <div class="raw-line">
                <span>累积 partialJson：</span>
                <code>{{ currentStep.rawDeltaBuffer || '""' }}</code>
              </div>
            </div>

            <div class="compare-box" :class="refMutated ? 'tone-box-rose' : 'tone-box-amber'">
              <div class="box-head">
                <strong>savedRef = event.partial（在 #{{ pinnedStep.seq }} 保存引用）</strong>
                <span class="pi-chip" :class="refMutated ? 'rose' : 'amber'">
                  {{ refMutated ? `ref#0x1A 已被 #${currentStep.seq} 原地覆盖！` : 'ref#0x1A 指向实时 output' }}
                </span>
              </div>
              <pre class="pi-code-mini">{{ currentStep.partialJsonPreview }}</pre>
            </div>

            <div class="compare-box tone-box-teal">
              <div class="box-head">
                <strong>snapshot = structuredClone(event.partial)（在 #{{ pinnedStep.seq }} 深拷贝）</strong>
                <span class="pi-chip teal">clone#{{ pinnedStep.seq }} 原貌冻结</span>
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
