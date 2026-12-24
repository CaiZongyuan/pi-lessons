<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import { Button } from '@ui-sdk/vue/button'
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
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'

type StopReason = 'toolUse' | 'stop' | 'length' | 'error' | 'aborted'
type DeliveryMode = 'one-at-a-time' | 'all'
type FinishAction = 'default' | 'continue' | 'end'
type BranchKind = 'none' | 'inner' | 'outer' | 'exit-error' | 'exit-finish' | 'exit-idle'

interface QueueItem {
  readonly id: string
  readonly text: string
}

interface ContextEntry {
  readonly id: string
  readonly role: 'user' | 'assistant' | 'toolResult' | 'steering' | 'follow-up'
  readonly label: string
  readonly tone: 'blue' | 'plum' | 'green' | 'amber' | 'violet' | 'rose'
}

interface TraceFrame {
  readonly id: string
  readonly turn: number
  readonly nodeId: string
  readonly branch: BranchKind
  readonly steering: readonly QueueItem[]
  readonly followUp: readonly QueueItem[]
  readonly context: readonly ContextEntry[]
  readonly events: readonly string[]
  readonly invariant: string
  readonly tone: 'teal' | 'amber' | 'rose'
  readonly detail: string
}

const STOP_REASON_ITEMS: ReadonlyArray<{ value: StopReason; label: string }> = [
  { value: 'toolUse', label: 'toolUse（正常工具调用）' },
  { value: 'stop', label: 'stop（纯文本回答）' },
  { value: 'length', label: 'length（截断含工具调用）' },
  { value: 'error', label: 'error（厂商失败）' },
  { value: 'aborted', label: 'aborted（用户中止）' },
]

const LOOP_NODES = [
  { id: 'entry', line: ':102', title: 'runAgentLoop', sub: 'agent_start · turn_start · prompt' },
  { id: 'poll-start', line: ':176', title: 'poll steering', sub: '首轮前检查 Steering 队列' },
  { id: 'prepare-next', line: ':186', title: 'prepareNextTurn', sub: '首轮跳过；续轮重轮询 :204 · turn_start' },
  { id: 'inject', line: ':211', title: 'inject pending', sub: 'declareToolChanges · 注入待处理消息' },
  { id: 'prepare-req', line: ':219', title: 'prepareRequest', sub: '可替换上下文、模型与思考级别' },
  { id: 'stream', line: ':242', title: 'streamAssistantResponse', sub: 'transformContext → convertToLlm → streamFn' },
  { id: 'tools', line: ':263', title: 'tool calls', sub: 'toolUse 执行；length 全部判错 :493' },
  { id: 'finish', line: ':286', title: 'finishTurn → turn_end', sub: '返回 continue / end / 无决定' },
  { id: 'poll-inner', line: ':295', title: 'poll steering（内层）', sub: '每轮 turn_end 后检查内层回路' },
  { id: 'poll-outer', line: ':302', title: 'poll follow-ups（外层）', sub: '仅在内层即将退出时轮询' },
] as const

const STEERING_POOL = ['先只查 src/ 目录', '改用只读命令验证', '忽略测试夹具文件']
const FOLLOWUP_POOL = ['最后补充单元测试', '输出一份改动摘要', '检查类型导出边界']

const springTransition = { type: 'spring' as const, stiffness: 420, damping: 34 }

const stopReason = ref<StopReason>('toolUse')
const deliveryMode = ref<DeliveryMode>('one-at-a-time')
const finishAction = ref<FinishAction>('default')
const steeringSeed = ref<QueueItem[]>([{ id: 'st-1', text: STEERING_POOL[0] }])
const followUpSeed = ref<QueueItem[]>([{ id: 'fu-1', text: FOLLOWUP_POOL[0] }])
const stepIndex = ref(0)

function isStopReason(v: string | null): v is StopReason {
  return v === 'toolUse' || v === 'stop' || v === 'length' || v === 'error' || v === 'aborted'
}

function isDeliveryMode(v: string | null): v is DeliveryMode {
  return v === 'one-at-a-time' || v === 'all'
}

function isFinishAction(v: string | null): v is FinishAction {
  return v === 'default' || v === 'continue' || v === 'end'
}

function onStopReasonChange(v: string | null) {
  if (isStopReason(v)) {
    stopReason.value = v
    stepIndex.value = 0
  }
}

function onDeliveryModeChange(v: string | null) {
  if (isDeliveryMode(v)) {
    deliveryMode.value = v
    stepIndex.value = 0
  }
}

function onFinishActionChange(v: string | null) {
  if (isFinishAction(v)) {
    finishAction.value = v
    stepIndex.value = 0
  }
}

function enqueueSteering() {
  if (steeringSeed.value.length >= 3) return
  const idx = steeringSeed.value.length
  steeringSeed.value = [
    ...steeringSeed.value,
    { id: `st-${idx + 1}`, text: STEERING_POOL[idx] ?? `Steering #${idx + 1}` },
  ]
}

function enqueueFollowUp() {
  if (followUpSeed.value.length >= 3) return
  const idx = followUpSeed.value.length
  followUpSeed.value = [
    ...followUpSeed.value,
    { id: `fu-${idx + 1}`, text: FOLLOWUP_POOL[idx] ?? `Follow-up #${idx + 1}` },
  ]
}

function clearQueues() {
  steeringSeed.value = []
  followUpSeed.value = []
  stepIndex.value = 0
}

function applyPreset(name: 'golden' | 'length' | 'error' | 'batch-all') {
  if (name === 'golden') {
    stopReason.value = 'toolUse'
    deliveryMode.value = 'one-at-a-time'
    finishAction.value = 'default'
    steeringSeed.value = [{ id: 'st-1', text: STEERING_POOL[0] }]
    followUpSeed.value = [{ id: 'fu-1', text: FOLLOWUP_POOL[0] }]
  } else if (name === 'length') {
    stopReason.value = 'length'
    deliveryMode.value = 'one-at-a-time'
    finishAction.value = 'default'
    steeringSeed.value = []
    followUpSeed.value = []
  } else if (name === 'error') {
    stopReason.value = 'error'
    deliveryMode.value = 'one-at-a-time'
    finishAction.value = 'continue'
    steeringSeed.value = [{ id: 'st-1', text: STEERING_POOL[0] }]
    followUpSeed.value = [{ id: 'fu-1', text: FOLLOWUP_POOL[0] }]
  } else {
    stopReason.value = 'stop'
    deliveryMode.value = 'all'
    finishAction.value = 'default'
    steeringSeed.value = [
      { id: 'st-1', text: STEERING_POOL[0] },
      { id: 'st-2', text: STEERING_POOL[1] },
    ]
    followUpSeed.value = [{ id: 'fu-1', text: FOLLOWUP_POOL[0] }]
  }
  stepIndex.value = 0
}

function drainQueue(queue: QueueItem[], mode: DeliveryMode): { drained: QueueItem[]; rest: QueueItem[] } {
  if (queue.length === 0) return { drained: [], rest: [] }
  if (mode === 'all') return { drained: [...queue], rest: [] }
  return { drained: [queue[0]], rest: queue.slice(1) }
}

const trace = computed<TraceFrame[]>(() => {
  const frames: TraceFrame[] = []
  let steering = [...steeringSeed.value]
  let followUp = [...followUpSeed.value]
  let context: ContextEntry[] = [
    { id: 'u-0', role: 'user', label: 'user: "排查 agent-loop.ts"', tone: 'blue' },
  ]
  let events: string[] = ['agent_start', 'turn_start(T1)', 'message_end(user)']
  let pendingToInject: Array<{ item: QueueItem; kind: 'steering' | 'follow-up' }> = []
  let seq = 0

  const pushFrame = (
    turn: number,
    nodeId: string,
    branch: BranchKind,
    invariant: string,
    tone: 'teal' | 'amber' | 'rose',
    detail: string,
  ) => {
    frames.push({
      id: `f-${seq++}`,
      turn,
      nodeId,
      branch,
      steering: [...steering],
      followUp: [...followUp],
      context: [...context],
      events: [...events],
      invariant,
      tone,
      detail,
    })
  }

  pushFrame(
    1,
    'entry',
    'none',
    'runAgentLoop (:102) 先发出 agent_start 与首次 turn_start，因此首轮会跳过 prepareNextTurn。',
    'teal',
    '初始提示已写入上下文；队列中的 Steering 与 Follow-up 处于待命状态。',
  )

  const preStartPolled = stopReason.value === 'stop' && steering.length > 0
  if (preStartPolled) {
    const res = drainQueue(steering, deliveryMode.value)
    steering = res.rest
    pendingToInject = res.drained.map((item) => ({ item, kind: 'steering' }))
    pushFrame(
      1,
      'poll-start',
      'none',
      `循环起点 (:176) 轮询 Steering，按 ${deliveryMode.value} 模式取出 ${res.drained.length} 条；首轮跳过 :186 直达注入阶段。`,
      'amber',
      `已从 Steering 队列取出 ${res.drained.map((m) => `“${m.text}”`).join('、')}，将随首轮上下文一起注入。`,
    )
  } else {
    pushFrame(
      1,
      'poll-start',
      'none',
      '循环起点 (:176) 轮询 Steering（此处模拟队列在首轮工具/生成期间才到达），首轮跳过 prepareNextTurn (:186)。',
      'teal',
      '真实运行中用户常在流式输出或工具执行期间按 Enter 投递 Steering，它要等本轮工具完成后才在 :295 取出。',
    )
  }

  let turn = 1
  let continueUsed = false
  const maxTurns = 6

  while (turn <= maxTurns) {
    if (turn > 1) {
      events = [...events, `turn_start(T${turn})`]
      pushFrame(
        turn,
        'prepare-next',
        'none',
        `第 ${turn} 轮进入 prepareNextTurn (:186) 并发出 turn_start；因上次已取出待处理消息，:204 不会二次取出，防止 one-at-a-time 同轮双投。`,
        'teal',
        '若前一次轮询为空且 prepareNextTurn 耗时数秒（例如压缩），:204 才会再次轮询 Steering。',
      )
    }

    if (pendingToInject.length > 0) {
      for (const p of pendingToInject) {
        context = [
          ...context,
          {
            id: `ctx-${p.item.id}`,
            role: p.kind,
            label: `${p.kind}: "${p.item.text}"`,
            tone: p.kind === 'steering' ? 'amber' : 'violet',
          },
        ]
        events = [...events, `message_end(${p.kind})`]
      }
      const injectedKinds = pendingToInject[0].kind
      pendingToInject = []
      pushFrame(
        turn,
        'inject',
        'none',
        `inject pending (:211) 通过 declareToolChanges 检查工具差异，并将已取出的 ${injectedKinds} 消息正式推入上下文。`,
        'amber',
        '消息已从队列移入 currentContext.messages，随后进入 prepareRequest (:219)。',
      )
    }

    const activeStopReason: StopReason = turn === 1 ? stopReason.value : 'stop'
    const activeFinish: FinishAction =
      turn === 1 ? finishAction.value : continueUsed ? 'default' : 'default'

    if (activeStopReason === 'error' || activeStopReason === 'aborted') {
      context = [
        ...context,
        {
          id: `a-${turn}`,
          role: 'assistant',
          label: `assistant(${activeStopReason})`,
          tone: 'rose',
        },
      ]
      events = [...events, `message_end(assistant:${activeStopReason})`, 'finishTurn(ignored)', `turn_end(T${turn})`, 'agent_end']
      pushFrame(
        turn,
        'stream',
        'exit-error',
        `玫瑰色出口 (:245)：stopReason="${activeStopReason}" 立即终止循环！finishTurn (:252) 虽仍运行但其决定被忽略，Steering 与 Follow-up 双队列全部跳过。`,
        'rose',
        `队列中剩余 Steering ${steering.length} 条、Follow-up ${followUp.length} 条均不会被消费，直接触发 agent_end。`,
      )
      break
    }

    const assistantLabel =
      activeStopReason === 'toolUse'
        ? `assistant(toolUse: read)`
        : activeStopReason === 'length'
          ? `assistant(length · 截断工具调用)`
          : `assistant(stop · 回答完成)`

    context = [
      ...context,
      { id: `a-${turn}`, role: 'assistant', label: assistantLabel, tone: 'plum' },
    ]
    events = [...events, `message_end(assistant:${activeStopReason})`]

    pushFrame(
      turn,
      'stream',
      'none',
      `第 ${turn} 轮 streamAssistantResponse (:242) 完成，返回 stopReason="${activeStopReason}"。`,
      'teal',
      '模型边界依次执行 transformContext → convertToLlm → normalizeContext → streamFn。',
    )

    let hasToolResults = false
    if (activeStopReason === 'toolUse') {
      hasToolResults = true
      context = [
        ...context,
        { id: `tr-${turn}`, role: 'toolResult', label: 'toolResult(read · ok)', tone: 'green' },
      ]
      events = [...events, 'tool_execution_start(read)', 'tool_execution_end(read)', 'message_end(toolResult)']
      pushFrame(
        turn,
        'tools',
        'none',
        `tool calls (:263) 执行 read 并把 toolResult 推入上下文；Steering（当前 ${steering.length} 条）绝不打断正在运行的工具！`,
        'teal',
        '工具结果写回 currentContext.messages (:274)，保证内层循环在下一次判定时继续。',
      )
    } else if (activeStopReason === 'length') {
      hasToolResults = true
      context = [
        ...context,
        {
          id: `tr-${turn}`,
          role: 'toolResult',
          label: 'toolResult(isError:true · length 截断未执行)',
          tone: 'rose',
        },
      ]
      events = [...events, 'failToolCallsFromTruncatedMessage(:493)', 'message_end(toolResult:isError)']
      pushFrame(
        turn,
        'tools',
        'none',
        '易踩的坑 (:493)：stopReason="length" 时循环不会执行任何截断的工具调用，而是全部判错并仍借内层循环再跑一轮！',
        'amber',
        '模型收到 isError:true 提示重新发出完整参数，不会用半截参数执行副作用。',
      )
    }

    if (activeFinish === 'end') {
      events = [...events, `turn_end(T${turn})`, 'agent_end']
      pushFrame(
        turn,
        'finish',
        'exit-finish',
        '出口 2 (:289)：finishTurn 返回 { action: "end" }，本轮 turn_end 后直接结束运行，不再轮询队列。',
        'amber',
        `即使仍有 ${steering.length} 条 Steering 或 ${followUp.length} 条 Follow-up，都会留待下次运行。`,
      )
      break
    }

    events = [...events, `turn_end(T${turn})`]
    pushFrame(
      turn,
      'finish',
      'none',
      `finishTurn (:286) 返回 ${activeFinish === 'continue' ? '{ action: "continue" }' : 'undefined（默认）'}，发出 turn_end(T${turn})。`,
      'teal',
      '一个轮次定义完毕（一次助手响应 + 其工具调用与结果），进入内层队列轮询点 :295。',
    )

    const polledSteering = drainQueue(steering, deliveryMode.value)
    if (hasToolResults || polledSteering.drained.length > 0) {
      steering = polledSteering.rest
      pendingToInject = polledSteering.drained.map((item) => ({ item, kind: 'steering' }))
      const reasonParts: string[] = []
      if (hasToolResults) reasonParts.push('存在未终止的 toolResult')
      if (polledSteering.drained.length > 0) {
        reasonParts.push(`取出 ${polledSteering.drained.length} 条 Steering (${deliveryMode.value})`)
      }
      pushFrame(
        turn,
        'poll-inner',
        'inner',
        `内层循环返回 (:295 → :186)：${reasonParts.join(' 且 ')}。Follow-up（${followUp.length} 条）必须继续等待内层排空！`,
        'amber',
        polledSteering.drained.length > 0
          ? `已出队 Steering：${polledSteering.drained.map((s) => `“${s.text}”`).join('、')}；Follow-up 队列未被触碰。`
          : '工具结果已写入上下文，内层循环直接回到 prepareNextTurn 开启下一轮。',
      )
      turn += 1
      continue
    }

    const polledFollowUp = drainQueue(followUp, deliveryMode.value)
    const wantContinue = activeFinish === 'continue' && !continueUsed
    if (polledFollowUp.drained.length > 0 || wantContinue) {
      followUp = polledFollowUp.rest
      if (wantContinue) continueUsed = true
      pendingToInject = polledFollowUp.drained.map((item) => ({ item, kind: 'follow-up' }))
      const outerReason =
        polledFollowUp.drained.length > 0
          ? `内层已排空，外层 (:302) 按 ${deliveryMode.value} 取出 ${polledFollowUp.drained.length} 条 Follow-up`
          : '内层已排空，但 finishTurn 要求 { action: "continue" }'
      pushFrame(
        turn,
        'poll-outer',
        'outer',
        `外层循环返回 (:302 → :186)：${outerReason}，驱动 runLoop 开启第 ${turn + 1} 轮。`,
        'amber',
        'runLoop 本身没有轮次上限；只要外层仍有 Follow-up 或显式 continue，就会继续运行。',
      )
      turn += 1
      continue
    }

    events = [...events, 'agent_end']
    pushFrame(
      turn,
      'poll-outer',
      'exit-idle',
      '出口 3 (:317)：无未终止工具结果、无 Steering、无 Follow-up、无显式 continue → 正常发出 agent_end 并返回 newMessages。',
      'teal',
      `整次运行共经历 ${turn} 个轮次，产生 ${context.length} 条上下文消息。`,
    )
    break
  }

  return frames
})

const safeStepIndex = computed(() => Math.min(stepIndex.value, Math.max(0, trace.value.length - 1)))
const currentFrame = computed(() => trace.value[safeStepIndex.value] ?? trace.value[0])

function stepBack() {
  if (safeStepIndex.value > 0) stepIndex.value = safeStepIndex.value - 1
}

function stepForward() {
  if (safeStepIndex.value < trace.value.length - 1) stepIndex.value = safeStepIndex.value + 1
}

function jumpEnd() {
  stepIndex.value = Math.max(0, trace.value.length - 1)
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-presets" role="group" aria-label="runLoop 场景预设">
      <span class="pi-lab-label">如果……会怎样？</span>
      <Button @click="applyPreset('golden')">双队列标准路径</Button>
      <Button @click="applyPreset('length')">输出截断 length 含工具</Button>
      <Button @click="applyPreset('error')">厂商 error 跳过双队列</Button>
      <Button @click="applyPreset('batch-all')">all 模式批量出队</Button>
    </div>

    <div class="pi-lab-controls">
      <Select :value="stopReason" :items="[...STOP_REASON_ITEMS]" @value-change="onStopReasonChange">
        <SelectLabel>首轮 stopReason</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in STOP_REASON_ITEMS" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <div class="control-group">
        <span class="pi-lab-label">队列投递模式</span>
        <SegmentedControl
          :value="deliveryMode"
          aria-label="选择队列投递模式"
          @value-change="onDeliveryModeChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="one-at-a-time">one-at-a-time</SegmentedControlItem>
          <SegmentedControlItem value="all">all</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="control-group">
        <span class="pi-lab-label">finishTurn 钩子</span>
        <SegmentedControl
          :value="finishAction"
          aria-label="选择 finishTurn 钩子返回值"
          @value-change="onFinishActionChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="default">default</SegmentedControlItem>
          <SegmentedControlItem value="continue">continue</SegmentedControlItem>
          <SegmentedControlItem value="end">end</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>

    <div class="pi-lab-controls loop-toolbar-row">
      <Toolbar aria-label="runLoop 单步执行控制">
        <ToolbarButton :disabled="safeStepIndex === 0" @click="stepBack">后退一步</ToolbarButton>
        <ToolbarButton
          data-variant="solid"
          :disabled="safeStepIndex >= trace.length - 1"
          @click="stepForward"
        >
          前进一步
        </ToolbarButton>
        <ToolbarButton :disabled="safeStepIndex >= trace.length - 1" @click="jumpEnd">跳至终点</ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton @click="applyPreset('golden')">重置循环模拟</ToolbarButton>
      </Toolbar>

      <div class="queue-inject-bar">
        <Button :disabled="steeringSeed.length >= 3" @click="enqueueSteering">入队 Steering</Button>
        <Button :disabled="followUpSeed.length >= 3" @click="enqueueFollowUp">入队 Follow-up</Button>
        <Button :disabled="steeringSeed.length === 0 && followUpSeed.length === 0" @click="clearQueues">
          清空双队列
        </Button>
      </div>

      <span class="pi-chip blue">
        步骤 {{ safeStepIndex + 1 }} / {{ trace.length }} · 第 {{ currentFrame.turn }} 轮
      </span>
    </div>

    <div class="pi-lab-invariant" :class="`tone-${currentFrame.tone}`" aria-live="polite">
      {{ currentFrame.invariant }}
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" aria-label="runLoop 节点与停止出口状态">
        <h4>RUNLOOP 路径与分支（agent/agent-loop.ts）</h4>

        <div class="branch-badges">
          <span class="pi-chip" :class="currentFrame.branch === 'inner' ? 'amber active-pill' : 'gray'">
            内层回路 (:295 → :186)
          </span>
          <span class="pi-chip" :class="currentFrame.branch === 'outer' ? 'amber active-pill' : 'gray'">
            外层回路 (:302 → :186)
          </span>
        </div>

        <ol class="loop-node-list">
          <li
            v-for="node in LOOP_NODES"
            :key="node.id"
            class="loop-node"
            :class="{
              'is-current': currentFrame.nodeId === node.id,
              'is-rose-exit': currentFrame.branch === 'exit-error' && node.id === 'stream',
              'is-inner-return': currentFrame.branch === 'inner' && node.id === 'poll-inner',
              'is-outer-return': currentFrame.branch === 'outer' && node.id === 'poll-outer',
            }"
          >
            <code class="node-line">{{ node.line }}</code>
            <div class="node-body">
              <strong>{{ node.title }}</strong>
              <span>{{ node.sub }}</span>
            </div>
          </li>
        </ol>

        <div class="exits-box">
          <span class="pi-lab-label">3 个精确停止出口</span>
          <div class="exit-row" :class="{ 'exit-hit-rose': currentFrame.branch === 'exit-error' }">
            <span class="pi-chip rose">:245 出口 1</span>
            <span>error / aborted（忽略 finishTurn，跳过双队列）</span>
          </div>
          <div class="exit-row" :class="{ 'exit-hit-amber': currentFrame.branch === 'exit-finish' }">
            <span class="pi-chip amber">:289 出口 2</span>
            <span>finishTurn 返回 { action: "end" }</span>
          </div>
          <div class="exit-row" :class="{ 'exit-hit-teal': currentFrame.branch === 'exit-idle' }">
            <span class="pi-chip teal">:317 出口 3</span>
            <span>无工具结果 · 无 Steering · 无 Follow-up · 无 continue</span>
          </div>
        </div>
      </section>

      <div class="right-stack">
        <section class="pi-lab-card" aria-label="Steering 与 Follow-up 双队列状态">
          <h4>待处理双队列（模式：{{ deliveryMode }}）</h4>
          <div class="queue-block">
            <div class="queue-head">
              <span class="pi-chip amber">Steering（内层 :295）</span>
              <span class="queue-count">待投递 {{ currentFrame.steering.length }} 条</span>
            </div>
            <div class="queue-items">
              <motion.div
                v-for="item in currentFrame.steering"
                :key="item.id"
                layout
                :transition="springTransition"
                class="pi-chip amber"
              >
                {{ item.text }}
              </motion.div>
              <span v-if="currentFrame.steering.length === 0" class="empty-hint">队列已空</span>
            </div>
          </div>

          <div class="queue-block">
            <div class="queue-head">
              <span class="pi-chip violet">Follow-up（外层 :302）</span>
              <span class="queue-count">待投递 {{ currentFrame.followUp.length }} 条</span>
            </div>
            <div class="queue-items">
              <motion.div
                v-for="item in currentFrame.followUp"
                :key="item.id"
                layout
                :transition="springTransition"
                class="pi-chip violet"
              >
                {{ item.text }}
              </motion.div>
              <span v-if="currentFrame.followUp.length === 0" class="empty-hint">队列已空</span>
            </div>
          </div>
        </section>

        <section class="pi-lab-card" aria-label="上下文消息与已发出事件">
          <h4>CURRENTCONTEXT.MESSAGES（{{ currentFrame.context.length }} 条）</h4>
          <div class="context-list">
            <motion.div
              v-for="entry in currentFrame.context"
              :key="entry.id"
              layout
              :transition="springTransition"
              class="pi-chip context-chip"
              :class="entry.tone"
            >
              {{ entry.label }}
            </motion.div>
          </div>
          <p class="step-detail-note">{{ currentFrame.detail }}</p>
          <div class="events-strip">
            <span class="pi-lab-label">事件轨迹</span>
            <div class="events-chips">
              <span v-for="(ev, idx) in currentFrame.events" :key="`${idx}-${ev}`" class="pi-chip gray">
                {{ ev }}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.control-group {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.loop-toolbar-row {
  justify-content: space-between;
}
.queue-inject-bar {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
}
.branch-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}
.active-pill {
  font-weight: 700;
  box-shadow: 0 0 0 1px currentColor;
}
.loop-node-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.loop-node {
  display: grid;
  grid-template-columns: 42px 1fr;
  align-items: baseline;
  gap: 8px;
  padding: 5px 8px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 12px;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}
.loop-node.is-current {
  border-color: var(--ui-primary);
  background: var(--pi-blue-bg);
  color: var(--pi-blue-ink);
}
.loop-node.is-rose-exit {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
}
.loop-node.is-inner-return,
.loop-node.is-outer-return {
  border-color: var(--pi-amber-border);
  background: var(--pi-amber-bg);
  color: var(--pi-amber-ink);
}
.node-line {
  font: 600 11px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
.node-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.node-body strong {
  font: 600 12px/1.3 var(--vp-font-family-mono);
}
.node-body span {
  font-size: 11.5px;
  color: var(--ui-muted-foreground);
}
.exits-box {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.exit-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 4px 6px;
  border-radius: 2px;
  font-size: 12px;
  border: 1px solid transparent;
}
.exit-hit-rose {
  background: var(--pi-rose-bg);
  border-color: var(--pi-rose-border);
  color: var(--pi-rose-ink);
  font-weight: 600;
}
.exit-hit-amber {
  background: var(--pi-amber-bg);
  border-color: var(--pi-amber-border);
  color: var(--pi-amber-ink);
  font-weight: 600;
}
.exit-hit-teal {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
  font-weight: 600;
}
.right-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.queue-block + .queue-block {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--ui-border);
}
.queue-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.queue-count,
.empty-hint {
  font-size: 12px;
  color: var(--ui-muted-foreground);
}
.queue-items,
.context-list,
.events-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.context-chip {
  max-width: 100%;
  white-space: normal;
}
.step-detail-note {
  margin: 10px 0 8px;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ui-muted-foreground);
}
.events-strip {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
}
</style>
