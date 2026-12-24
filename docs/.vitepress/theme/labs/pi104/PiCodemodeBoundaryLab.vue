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

type ExecMode = 'direct' | 'codemode'

const execMode = ref<ExecMode>('codemode')
const gateBlockSecond = ref(false)
const crashAfterWrite = ref(false)
const mcpOutputSchema = ref(true)

function setExecMode(v: string | null) {
  if (v === 'direct' || v === 'codemode') execMode.value = v
}

const sim = computed(() => {
  const isCodemode = execMode.value === 'codemode'
  const blocked = gateBlockSecond.value
  const crashed = isCodemode && crashAfterWrite.value

  const contextTokens = isCodemode ? (crashed ? 290 : 420) : 19_600
  const savedPct = Math.round(((19_600 - contextTokens) / 19_600) * 1000) / 10

  const vmReturnValue = mcpOutputSchema.value
    ? '{\n  isError: false,\n  structuredContent: { total: 50, items: [ /* 50 issues */ ] }\n}'
    : '"#101 [P0] OAuth refresh race\\n#102 [P2] docs typo\\n…(共 50 条纯文本)"'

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
        sideEffect: '只读拉取 50 条 Issue（约 18,400 tokens 留在 VM）',
      },
      {
        id: 'call_7/2',
        parent: 'call_7',
        tool: 'write({ path: "triage.md" })',
        status: blocked ? 'tool_call 权限门控阻断 (block: true)' : 'validate → tool_call → execute → tool_result',
        tone: blocked ? 'rose' : crashed ? 'amber' : 'teal',
        sideEffect: blocked
          ? '被权限门控拒绝，跳过 execute()，VM 内 reject(Error)'
          : crashed
            ? '已写入磁盘 triage.md —— 脚本随后崩溃，此写入绝不会回滚！'
            : '已写入磁盘 triage.md（3 条 P0 摘要）',
      },
    ]
  } else {
    hostCalls = [
      {
        id: 'call_1 … call_50',
        parent: null,
        tool: mcpOutputSchema.value ? 'mcp_github_list_issues ×50' : 'list_issues ×50',
        status: '50 轮直接模型工具调用',
        tone: 'amber',
        sideEffect: '全部 50 条原始 Issue 载荷直接写入对话记录',
      },
      {
        id: 'call_51',
        parent: null,
        tool: 'write({ path: "triage.md" })',
        status: blocked ? 'tool_call 权限门控阻断 (block: true)' : '执行写入',
        tone: blocked ? 'rose' : 'teal',
        sideEffect: blocked ? '权限门控阻断写入' : '已写入磁盘 triage.md',
      },
    ]
  }

  let llmTranscript: string
  if (!isCodemode) {
    llmTranscript = [
      'assistant: toolCall(call_1..call_50, list_issues)',
      'toolResult ×50: 50 条完整 Issue 正文、评论、标签（~18,400 tokens）',
      blocked
        ? 'toolResult(call_51): isError=true "write was not approved"'
        : 'toolResult(call_51): "Wrote triage.md (184 bytes)"',
      '— 总计进入上下文：~19,600 tokens',
    ].join('\n')
  } else if (blocked) {
    llmTranscript = [
      'Script failed',
      'Wall time 0.12 seconds',
      'Output:',
      'Fetched 50 issues, matched 3 P0 items.',
      'Script error: Error: write was not approved',
      '— 50 条原始 Issue 从未进入上下文（仅 ~420 tokens）',
    ].join('\n')
  } else if (crashed) {
    llmTranscript = [
      'Script failed',
      'Wall time 0.18 seconds',
      'Output:',
      'Wrote triage.md (call_7/2 succeeded).',
      'Script error: TypeError: Cannot read properties of undefined',
      '— codemode-store 未追加条目；但 triage.md 已留在磁盘！',
    ].join('\n')
  } else {
    llmTranscript = [
      'Script completed',
      'Wall time 0.14 seconds',
      'Output:',
      'P0 issues (3/50): #101, #118, #142 → saved to triage.md',
      '— 50 条原始 Issue 止于 QuickJS VM（仅 ~420 tokens 进入模型）',
    ].join('\n')
  }

  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'
  let invariantText = ''
  if (!isCodemode) {
    invariantTone = 'amber'
    invariantText =
      '直接多轮调用会把 50 条 Issue 的每一个字节都送进 LLM 上下文（约 19,600 tokens）。经验法则：仅当模型需要读取结果的每一个字节时才直接调用；计数、筛选、聚合应使用 Codemode。'
  } else if (crashed) {
    invariantTone = 'rose'
    invariantText =
      '双边界非对称语义：脚本在 call_7/2 写盘后抛异常，executeCodemode 不会追加 codemode-store 条目（仅 done.ok === true 时写入），但宿主机已执行的嵌套工具副作用（triage.md）不会撤销或回滚！'
  } else if (blocked) {
    invariantTone = 'rose'
    invariantText =
      '嵌套调用仍是完整的一等工具调用（图 6.4 步骤 3）：call_7/2 携带 parentToolCallId: "call_7"，照常经过 validate、tool_call 权限门控与 tool_result 钩子，被阻断后在 QuickJS 内以 Error reject。'
  } else {
    invariantTone = 'teal'
    invariantText = `双边界隔离生效：QuickJS WASI 沙箱（256 MiB 堆、无网络/计时器、冻结内置对象）吞下 50 条原始 Issue，仅将步骤 5 的 3 行摘要送回模型，节省 ${savedPct}% 上下文 Token。`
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
        <span class="pi-lab-label">执行模式</span>
        <SegmentedControl
          :value="execMode"
          aria-label="工具调用执行方式"
          @value-change="setExecMode"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="direct">直接多轮调用 (50 条 Issue)</SegmentedControlItem>
          <SegmentedControlItem value="codemode">Codemode 脚本 (VM 内过滤)</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="cb-row">
        <label class="pi-field-inline">
          <Switch
            :checked="gateBlockSecond"
            aria-label="注入权限门控拦截第 2 次嵌套调用"
            @checked-change="(v: boolean) => (gateBlockSecond = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>权限门控拦截第 2 次嵌套调用</span>
        </label>

        <label class="pi-field-inline">
          <Switch
            :checked="crashAfterWrite"
            :disabled="!sim.isCodemode"
            aria-label="注入第 1 次写文件后脚本抛异常"
            @checked-change="(v: boolean) => (crashAfterWrite = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>第 1 次写文件后脚本抛异常</span>
        </label>

        <label class="pi-field-inline">
          <Switch
            :checked="mcpOutputSchema"
            aria-label="启用 MCP 工具 outputSchema 结构化返回"
            @checked-change="(v: boolean) => (mcpOutputSchema = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>MCP 工具带 outputSchema</span>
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
          <MeterLabel class="pi-lab-label">进入 LLM 上下文的 Token 消耗</MeterLabel>
          <MeterValue class="cb-meter-val">
            {{ sim.contextTokens.toLocaleString() }} / 20,000 tokens
            {{ sim.isCodemode ? `（较直接调用节省 ${sim.savedPct}%）` : '（50 条原始载荷全部入上下文）' }}
          </MeterValue>
        </div>
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </Meter>
    </div>

    <Resizable :default-layout="[33, 34, 33]" aria-label="Codemode 三边界对照视图">
      <ResizablePanel :min-size="22" class="cb-pane">
        <h4 class="cb-pane-title">① QuickJS WASI VM 内存</h4>
        <template v-if="sim.isCodemode">
          <div class="cb-chips">
            <span class="pi-chip gray">worker_threads · quickjs-wasi</span>
            <span class="pi-chip blue">无 fetch / setTimeout / fs</span>
          </div>
          <p class="cb-sub">
            {{
              mcpOutputSchema
                ? 'toScriptValue：声明 outputSchema → resolve 为 structuredContent（含 isError）'
                : 'toScriptValue：无 outputSchema → resolve 为纯文本 string'
            }}
          </p>
          <pre class="pi-code-mini">{{ sim.vmReturnValue }}</pre>
          <div class="cb-store-box" :class="sim.storeCommitted ? 'is-ok' : 'is-drop'">
            <strong>store("p0_count", 3)</strong>
            <span>
              {{
                sim.storeCommitted
                  ? 'done.ok=true → appendEntry("codemode-store")'
                  : '脚本失败 → 不报告写入，store 变更已丢弃'
              }}
            </span>
          </div>
        </template>
        <template v-else>
          <span class="pi-chip gray">未使用 QuickJS 沙箱</span>
          <p class="cb-sub">
            直接模式下不存在 VM 私有堆内存：每条工具结果都必须经由模型上下文传递，才能在下一轮被模型筛选。
          </p>
        </template>
      </ResizablePanel>

      <ResizableHandle aria-label="调整 QuickJS 沙箱与宿主机流水线面板比例" />

      <ResizablePanel :min-size="22" class="cb-pane">
        <h4 class="cb-pane-title">② 宿主机钩子与持久副作用</h4>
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
          磁盘文件 triage.md：已持久化（不回滚）
        </div>
      </ResizablePanel>

      <ResizableHandle aria-label="调整宿主机流水线与模型上下文面板比例" />

      <ResizablePanel :min-size="22" class="cb-pane">
        <h4 class="cb-pane-title">③ LLM 对话上下文载荷</h4>
        <div class="cb-chips">
          <span class="pi-chip" :class="sim.isCodemode ? 'teal' : 'rose'">
            ~{{ sim.contextTokens.toLocaleString() }} tokens
          </span>
          <span class="pi-chip gray">
            {{ sim.isCodemode ? '仅步骤 5 输出入上下文' : '50 条全量入上下文' }}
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
