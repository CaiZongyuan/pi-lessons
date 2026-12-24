<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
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
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'

type EventKind = 'tool_call' | 'user_bash' | 'input' | 'message_end'
type RunMode = 'tui' | 'rpc' | 'print/json'
type HandlerAction = 'allow' | 'mutate' | 'confirm' | 'block' | 'throw'

const ACTION_ITEMS = [
  { value: 'allow', label: '放行 (undefined)' },
  { value: 'mutate', label: '修改 event.input / 载荷' },
  { value: 'confirm', label: '调用 ctx.ui.confirm()' },
  { value: 'block', label: '返回 block / 拦截' },
  { value: 'throw', label: '抛出异常 Error' },
] as const

const selectedEvent = ref<EventKind>('tool_call')
const runMode = ref<RunMode>('tui')
const extAAction = ref<HandlerAction>('mutate')
const extBAction = ref<HandlerAction>('block')
const userApprovesConfirm = ref(true)

function setEvent(v: string | null) {
  if (v) selectedEvent.value = v as EventKind
}

function setRunMode(v: string | null) {
  if (v) runMode.value = v as RunMode
}

function setExtA(v: string | null) {
  if (v) extAAction.value = v as HandlerAction
}

function setExtB(v: string | null) {
  if (v) extBAction.value = v as HandlerAction
}

function applyPreset(preset: 'fig59' | 'tool-throw' | 'msg-throw' | 'print-confirm') {
  if (preset === 'fig59') {
    selectedEvent.value = 'tool_call'
    runMode.value = 'tui'
    extAAction.value = 'mutate'
    extBAction.value = 'block'
    userApprovesConfirm.value = true
  } else if (preset === 'tool-throw') {
    selectedEvent.value = 'tool_call'
    runMode.value = 'tui'
    extAAction.value = 'throw'
    extBAction.value = 'allow'
  } else if (preset === 'msg-throw') {
    selectedEvent.value = 'message_end'
    runMode.value = 'tui'
    extAAction.value = 'throw'
    extBAction.value = 'allow'
  } else {
    selectedEvent.value = 'tool_call'
    runMode.value = 'print/json'
    extAAction.value = 'allow'
    extBAction.value = 'confirm'
    userApprovesConfirm.value = true
  }
}

const isFailClosed = computed(
  () => selectedEvent.value === 'tool_call' || selectedEvent.value === 'user_bash',
)
const hasUI = computed(() => runMode.value !== 'print/json')

interface StepOutcome {
  readonly ran: boolean
  readonly chip: string
  readonly chipTone: 'teal' | 'amber' | 'rose' | 'violet' | 'gray'
  readonly detail: string
  readonly mutatedInput: boolean
  readonly blocked: boolean
  readonly blockReason: string
  readonly threw: boolean
  readonly reportedToErrorListener: boolean
  readonly stoppedChain: boolean
}

function evaluateHandler(
  action: HandlerAction,
  name: 'Ext A' | 'Ext B',
  skipped: boolean,
  skipWhy: string,
): StepOutcome {
  if (skipped) {
    return {
      ran: false,
      chip: '未运行（已短路）',
      chipTone: 'gray',
      detail: skipWhy,
      mutatedInput: false,
      blocked: false,
      blockReason: '',
      threw: false,
      reportedToErrorListener: false,
      stoppedChain: false,
    }
  }

  const ev = selectedEvent.value
  const uiAvailable = hasUI.value

  if (action === 'allow') {
    return {
      ran: true,
      chip: '返回 undefined',
      chipTone: 'teal',
      detail: `${name} 未拦截，继续分发。`,
      mutatedInput: false,
      blocked: false,
      blockReason: '',
      threw: false,
      reportedToErrorListener: false,
      stoppedChain: false,
    }
  }

  if (action === 'mutate') {
    if (ev === 'tool_call') {
      return {
        ran: true,
        chip: '原地改写 event.input',
        chipTone: 'amber',
        detail: `${name} 修改了 event.input（例如注入额外字段或改写 command）并返回 undefined。注意：不会再次执行 TypeBox Schema 校验（types.ts:1211）！`,
        mutatedInput: true,
        blocked: false,
        blockReason: '',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: false,
      }
    }
    if (ev === 'user_bash') {
      return {
        ran: true,
        chip: '返回 { operations }',
        chipTone: 'amber',
        detail: `${name} 返回替代执行后端 { operations }（如 SSH / 沙箱 VM）；user_bash 取首个返回结果并停止后续处理器。`,
        mutatedInput: true,
        blocked: false,
        blockReason: '',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: true,
      }
    }
    if (ev === 'input') {
      return {
        ran: true,
        chip: 'transform 串联改写',
        chipTone: 'amber',
        detail: `${name} 返回 { action: "transform", text }，改写后的文本传递给下一处理器。`,
        mutatedInput: true,
        blocked: false,
        blockReason: '',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: false,
      }
    }
    return {
      ran: true,
      chip: '串联替换 message',
      chipTone: 'amber',
      detail: `${name} 返回同角色 { message } 替换内容；若改了 role 会被拒绝并报错。`,
      mutatedInput: true,
      blocked: false,
      blockReason: '',
      threw: false,
      reportedToErrorListener: false,
      stoppedChain: false,
    }
  }

  if (action === 'confirm') {
    const confirmed = uiAvailable ? userApprovesConfirm.value : false
    if (!confirmed) {
      const reason =
        ev === 'tool_call'
          ? 'bash was not approved'
          : ev === 'user_bash'
            ? '用户命令未获批准'
            : '确认返回 false，处理器主动拦截'
      return {
        ran: true,
        chip: uiAvailable ? 'confirm() → false（用户拒绝）' : 'confirm() → false（无 UI 静默）',
        chipTone: 'rose',
        detail: uiAvailable
          ? `${name} 在 ${runMode.value} 模式弹出确认框被拒绝，返回阻断结果（${reason}）。`
          : `${name} 未先检查 ctx.hasUI：在 print/json 模式下 noOpUIContext 让 ctx.ui.confirm() 立即静默返回 false，直接阻断调用！`,
        mutatedInput: false,
        blocked: ev !== 'message_end',
        blockReason: reason,
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: ev !== 'message_end',
      }
    }
    return {
      ran: true,
      chip: runMode.value === 'rpc' ? 'RPC confirm() → true' : 'TUI confirm() → true',
      chipTone: 'teal',
      detail:
        runMode.value === 'rpc'
          ? `${name} 发送 extension_ui_request 等待客户端回复 true，放行。`
          : `${name} 在交互终端获得用户批准 true，放行。`,
      mutatedInput: false,
      blocked: false,
      blockReason: '',
      threw: false,
      reportedToErrorListener: false,
      stoppedChain: false,
    }
  }

  if (action === 'block') {
    if (ev === 'tool_call') {
      return {
        ran: true,
        chip: '{ block: true }',
        chipTone: 'rose',
        detail: `${name} 返回 { block: true, reason: "bash was not approved" }；首遇 block 立即停止后续处理器。`,
        mutatedInput: false,
        blocked: true,
        blockReason: 'bash was not approved',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: true,
      }
    }
    if (ev === 'user_bash') {
      return {
        ran: true,
        chip: '返回替代 { result }',
        chipTone: 'rose',
        detail: `${name} 返回完整 { result } 拦截本地 shell 执行；首个返回结果生效，后续处理器不运行。`,
        mutatedInput: false,
        blocked: true,
        blockReason: 'blocked by user_bash handler',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: true,
      }
    }
    if (ev === 'input') {
      return {
        ran: true,
        chip: '{ action: "handled" }',
        chipTone: 'violet',
        detail: `${name} 返回 handled，停止向后续处理器和模型循环传递。`,
        mutatedInput: false,
        blocked: true,
        blockReason: 'input handled',
        threw: false,
        reportedToErrorListener: false,
        stoppedChain: true,
      }
    }
    return {
      ran: true,
      chip: '角色变更被拒（不可阻断）',
      chipTone: 'amber',
      detail: 'message_end 仅支持同角色替换，不支持 block；若尝试改变 role 会记录错误并继续。',
      mutatedInput: false,
      blocked: false,
      blockReason: '',
      threw: false,
      reportedToErrorListener: true,
      stoppedChain: false,
    }
  }

  if (ev === 'tool_call') {
    return {
      ran: true,
      chip: 'throw Error（Fail-Closed）',
      chipTone: 'rose',
      detail: `${name} 抛出异常：emitToolCall 没有 try（runner.ts:1242），异常未经错误监听器报告直接穿透到 _beforeToolCall → agent-loop.ts:769！`,
      mutatedInput: false,
      blocked: true,
      blockReason: 'Error: policy crash',
      threw: true,
      reportedToErrorListener: false,
      stoppedChain: true,
    }
  }
  if (ev === 'user_bash') {
    return {
      ran: true,
      chip: '报告后重抛（Fail-Closed）',
      chipTone: 'rose',
      detail: `${name} 抛出异常：emitUserBash 先报告错误监听器，随后再次抛出（runner.ts:1285），绝不回退到本地执行！`,
      mutatedInput: false,
      blocked: true,
      blockReason: 'Error: policy crash',
      threw: true,
      reportedToErrorListener: true,
      stoppedChain: true,
    }
  }
  return {
    ran: true,
    chip: '记录并跳过（Fail-Open）',
    chipTone: 'amber',
    detail: `${name} 抛出异常：运行器向错误监听器报告 { extensionPath, event, error, stack }，随后继续执行下一个处理器（runner.ts:1104）。`,
    mutatedInput: false,
    blocked: false,
    blockReason: '',
    threw: true,
    reportedToErrorListener: true,
    stoppedChain: false,
  }
}

const trace = computed(() => {
  const stepA = evaluateHandler(extAAction.value, 'Ext A', false, '')
  const skipB = stepA.stoppedChain
  const skipWhy = stepA.threw
    ? `${selectedEvent.value} 采取 Fail-Closed，Ext A 异常中止分发链。`
    : 'Ext A 已短路返回，后续处理器不会运行。'
  const stepB = evaluateHandler(extBAction.value, 'Ext B', skipB, skipWhy)

  const blocked = stepA.blocked || stepB.blocked
  const mutated = stepA.mutatedInput || stepB.mutatedInput
  const blockReason = stepA.blocked ? stepA.blockReason : stepB.blockReason
  const anyThrowFailClosed = (stepA.threw || stepB.threw) && isFailClosed.value
  const anyThrowFailOpen = (stepA.threw || stepB.threw) && !isFailClosed.value
  const silentPrintConfirm =
    !hasUI.value && ((stepA.ran && extAAction.value === 'confirm') || (stepB.ran && extBAction.value === 'confirm'))

  const executeRuns = !blocked
  let finalVerdict = ''
  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'

  if (silentPrintConfirm) {
    invariantTone = 'rose'
    finalVerdict =
      '无 UI 静默阻断陷阱：print / json 模式下 ctx.hasUI === false，noOpUIContext 会让 ctx.ui.confirm() 立即解析为 false！若权限扩展未先检查 ctx.hasUI，所有受保护工具都会在无提示状态下被拒绝。'
  } else if (anyThrowFailClosed) {
    invariantTone = 'rose'
    finalVerdict =
      selectedEvent.value === 'tool_call'
        ? 'Fail-Closed 例外 #1（tool_call）：runner.ts:1242 不包含 try，异常未经错误监听器直接传出并由 agent-loop.ts:769 转为 isError: true 工具结果，跳过 execute()！'
        : 'Fail-Closed 例外 #2（user_bash）：runner.ts:1285 先向错误监听器报告，再重新抛出，TUI/RPC 绝不回退到本地 shell 执行！'
  } else if (anyThrowFailOpen) {
    invariantTone = 'amber'
    finalVerdict = `Fail-Open 默认规则（其余 39 个事件）：${selectedEvent.value} 处理器抛错时，ExtensionRunner 报告 { extensionPath, event, error, stack } 后跳过它并继续执行后续处理器与主流程（runner.ts:1104）。`
  } else if (blocked && selectedEvent.value === 'tool_call') {
    invariantTone = 'rose'
    finalVerdict = `已阻断 execute()：智能体循环将 { block: true, reason: "${blockReason}" } 转为普通失败工具结果（isError: true），模型会读到该 reason（若省略则默认 "Tool execution was blocked"）。`
  } else if (mutated && selectedEvent.value === 'tool_call') {
    invariantTone = 'amber'
    finalVerdict =
      'Schema 复验跳过警告：validateToolArguments() 在 tool_call 分发之前已完成，处理器原地修改 event.input 后不会再次触发 TypeBox 校验（types.ts:1211），改写后的参数将直接送入 execute()！'
  } else {
    invariantTone = 'teal'
    finalVerdict = `Ext A → Ext B 顺序等待执行完毕，无阻断信号；目标操作正常继续执行。`
  }

  return {
    stepA,
    stepB,
    blocked,
    mutated,
    blockReason,
    executeRuns,
    finalVerdict,
    invariantTone,
  }
})
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <span class="pi-lab-label">典型场景</span>
      <Toolbar aria-label="扩展分发经典案例">
        <ToolbarButton @click="applyPreset('fig59')">原图 5.9：A 改入参 B 拒绝</ToolbarButton>
        <ToolbarButton @click="applyPreset('tool-throw')">Fail-Closed：tool_call 抛异常</ToolbarButton>
        <ToolbarButton @click="applyPreset('msg-throw')">Fail-Open：message_end 抛异常</ToolbarButton>
        <ToolbarButton @click="applyPreset('print-confirm')">print 模式 confirm 静默拒绝</ToolbarButton>
      </Toolbar>
    </div>

    <div class="pi-lab-controls ef-controls-col">
      <div class="ef-row">
        <div class="ef-group">
          <span class="pi-lab-label">事件</span>
          <SegmentedControl
            :value="selectedEvent"
            aria-label="分发事件类型"
            @value-change="setEvent"
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="tool_call">tool_call</SegmentedControlItem>
            <SegmentedControlItem value="user_bash">user_bash</SegmentedControlItem>
            <SegmentedControlItem value="input">input</SegmentedControlItem>
            <SegmentedControlItem value="message_end">message_end</SegmentedControlItem>
          </SegmentedControl>
        </div>

        <div class="ef-group">
          <span class="pi-lab-label">运行模式</span>
          <SegmentedControl
            :value="runMode"
            aria-label="会话运行模式"
            @value-change="setRunMode"
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="tui">tui</SegmentedControlItem>
            <SegmentedControlItem value="rpc">rpc</SegmentedControlItem>
            <SegmentedControlItem value="print/json">print/json</SegmentedControlItem>
          </SegmentedControl>
        </div>
      </div>

      <div class="ef-row">
        <Select
          :items="[...ACTION_ITEMS]"
          :value="extAAction"
          @value-change="setExtA"
        >
          <SelectLabel>扩展 A 行为</SelectLabel>
          <SelectTrigger>
            <SelectValue />
            <span aria-hidden="true">▾</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="item in ACTION_ITEMS" :key="item.value" :value="item.value">
              {{ item.label }}
              <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          :items="[...ACTION_ITEMS]"
          :value="extBAction"
          @value-change="setExtB"
        >
          <SelectLabel>扩展 B 行为</SelectLabel>
          <SelectTrigger>
            <SelectValue />
            <span aria-hidden="true">▾</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="item in ACTION_ITEMS" :key="item.value" :value="item.value">
              {{ item.label }}
              <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
            </SelectItem>
          </SelectContent>
        </Select>

        <label class="pi-field-inline">
          <Switch
            :checked="userApprovesConfirm"
            :disabled="!hasUI"
            aria-label="交互模式下用户批准确认框"
            @checked-change="(v: boolean) => (userApprovesConfirm = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>{{ hasUI ? '弹窗点批准 (true)' : '无 UI：confirm 恒为 false' }}</span>
        </label>
      </div>
    </div>

    <div class="ef-meta-strip">
      <span class="pi-chip" :class="isFailClosed ? 'rose' : 'teal'">
        {{ isFailClosed ? '异常策略：Fail-Closed（2/41 例外）' : '异常策略：Fail-Open（39/41 默认）' }}
      </span>
      <span class="pi-chip" :class="hasUI ? 'blue' : 'amber'">
        ctx.mode = "{{ runMode }}" · ctx.hasUI = {{ hasUI }}
      </span>
      <span class="pi-chip" :class="trace.executeRuns ? 'green' : 'rose'">
        {{
          selectedEvent === 'tool_call'
            ? trace.executeRuns
              ? 'execute() 将执行'
              : '跳过 execute() · isError: true'
            : selectedEvent === 'user_bash'
              ? trace.executeRuns
                ? '执行本地/替换 shell'
                : '不执行本地 shell'
              : trace.executeRuns
                ? '继续主流程'
                : '链路短路结束'
        }}
      </span>
    </div>

    <div class="ef-chain">
      <div class="pi-lab-card ef-stage">
        <h4>阶段 1 · 前置入口</h4>
        <span class="pi-chip gray">
          {{ selectedEvent === 'tool_call' ? 'validateToolArguments() 已通过' : `emit("${selectedEvent}")` }}
        </span>
        <p class="ef-p">
          {{
            selectedEvent === 'tool_call'
              ? 'TypeBox Schema 检查先于扩展链运行，之后永不复验。'
              : '按扩展加载顺序依次 await 每个处理器。'
          }}
        </p>
      </div>

      <div class="pi-lab-card ef-stage" :class="`border-${trace.stepA.chipTone}`">
        <h4>阶段 2 · Ext A（先加载）</h4>
        <span class="pi-chip" :class="trace.stepA.chipTone">{{ trace.stepA.chip }}</span>
        <p class="ef-p">{{ trace.stepA.detail }}</p>
      </div>

      <div class="pi-lab-card ef-stage" :class="[`border-${trace.stepB.chipTone}`, { 'is-skipped': !trace.stepB.ran }]">
        <h4>阶段 3 · Ext B（后加载）</h4>
        <span class="pi-chip" :class="trace.stepB.chipTone">{{ trace.stepB.chip }}</span>
        <p class="ef-p">{{ trace.stepB.detail }}</p>
      </div>
    </div>

    <div class="pi-lab-card">
      <h4>阶段 4 · AgentSession / agent-loop 最终产物</h4>
      <pre class="pi-code-mini">{{
        selectedEvent === 'tool_call'
          ? trace.executeRuns
            ? `beforeToolCall → 放行 → execute(toolCallId, ${trace.mutated ? 'mutatedInput /* 未经 TypeBox 复验! */' : 'validatedArgs'})\n结果：正常返回 ToolResult`
            : `createErrorToolResult("${trace.blockReason}")\nisError: true · 跳过 execute() · 错误监听器${
                trace.stepA.reportedToErrorListener || trace.stepB.reportedToErrorListener ? '已记录' : '未触发（runner.ts:1242 无 try）'
              }`
          : selectedEvent === 'user_bash'
            ? trace.executeRuns
              ? `emitUserBash → ${trace.mutated ? '使用处理器返回的 { operations } 执行' : '运行本地 executeBash()'}`
              : `emitUserBash → 拦截 / 异常重抛（${trace.blockReason}）· 绝不回退本地 bash`
            : `emit("${selectedEvent}") → ${
                trace.executeRuns ? '主流程继续（抛错处理器已通过 errorListener 报告并跳过）' : `提前终止（${trace.blockReason}）`
              }`
      }}</pre>
    </div>

    <motion.div
      :key="`${selectedEvent}-${runMode}-${extAAction}-${extBAction}-${userApprovesConfirm}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${trace.invariantTone}`"
      aria-live="polite"
    >
      {{ trace.finalVerdict }}
    </motion.div>
  </div>
</template>

<style scoped>
.ef-controls-col {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.ef-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
}

.ef-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.ef-meta-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ef-chain {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.ef-stage {
  border-top: 3px solid var(--ui-border);
}

.ef-stage.border-teal {
  border-top-color: var(--pi-teal-border);
}

.ef-stage.border-amber {
  border-top-color: var(--pi-amber-border);
}

.ef-stage.border-rose {
  border-top-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.ef-stage.border-violet {
  border-top-color: var(--pi-violet-border);
  background: var(--pi-violet-bg);
}

.ef-stage.is-skipped {
  opacity: 0.5;
  border-style: dashed;
}

.ef-p {
  margin: 6px 0 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}

@media (max-width: 720px) {
  .ef-chain {
    grid-template-columns: 1fr;
  }
}
</style>
