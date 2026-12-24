<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'

type InputKind = 'plain' | 'ext-cmd' | 'skill' | 'template' | 'input-handled'
type StreamingBehavior = 'none' | 'steer' | 'followUp'
type GateStatus = 'passed' | 'stopped' | 'error' | 'skipped' | 'deferred'

interface GateView {
  readonly index: number
  readonly title: string
  readonly detail: string
  readonly outcome: string
  readonly outcomeTone: 'indigo' | 'rose' | 'gray' | 'amber'
  readonly status: GateStatus
  readonly note?: string
}

const inputKind = ref<InputKind>('plain')
const isStreaming = ref(false)
const streamingBehavior = ref<StreamingBehavior>('none')
const manualCompactionInProgress = ref(false)
const inAgentSettled = ref(false)

const INPUT_SAMPLES: Record<InputKind, { raw: string; expanded: string; tag: string }> = {
  plain: {
    raw: '帮我检查 src/core/agent-session.ts',
    expanded: '帮我检查 src/core/agent-session.ts',
    tag: '普通用户提示',
  },
  'ext-cmd': {
    raw: '/ext-cmd status',
    expanded: '（未进入展开阶段，已由扩展命令处理器直接执行）',
    tag: '扩展斜杠命令',
  },
  skill: {
    raw: '/skill:foo 审查当前变更',
    expanded: '<skill name="foo">…技能正文…</skill>\n审查当前变更',
    tag: '技能调用',
  },
  template: {
    raw: '/template review-pr #104',
    expanded: '请按代码审查清单逐项核对 PR #104 的边界条件…',
    tag: '提示词模板',
  },
  'input-handled': {
    raw: '触发扩展快捷键指令',
    expanded: '（input 钩子返回 { action: "handled" }，短路退出）',
    tag: 'input 钩子截停',
  },
}

function setInputKind(v: string | null) {
  if (v) inputKind.value = v as InputKind
}

function setStreamingBehavior(v: string | null) {
  if (v) streamingBehavior.value = v as StreamingBehavior
}

function applyPreset(preset: 'ext-streaming' | 'compaction-first' | 'skill-order' | 'settled-defer') {
  if (preset === 'ext-streaming') {
    inputKind.value = 'ext-cmd'
    isStreaming.value = true
    streamingBehavior.value = 'none'
    manualCompactionInProgress.value = true
    inAgentSettled.value = false
  } else if (preset === 'compaction-first') {
    inputKind.value = 'plain'
    isStreaming.value = true
    streamingBehavior.value = 'steer'
    manualCompactionInProgress.value = true
    inAgentSettled.value = false
  } else if (preset === 'skill-order') {
    inputKind.value = 'skill'
    isStreaming.value = false
    streamingBehavior.value = 'none'
    manualCompactionInProgress.value = false
    inAgentSettled.value = false
  } else {
    inputKind.value = 'plain'
    isStreaming.value = true
    streamingBehavior.value = 'none'
    manualCompactionInProgress.value = false
    inAgentSettled.value = true
  }
}

const evaluation = computed(() => {
  if (inAgentSettled.value) {
    return {
      stopGate: 0,
      disposition: '"deferred"' as const,
      dispositionChip: 'violet' as const,
      isThrow: false,
      summary:
        '在 agent_settled 监听器运行期间调用 prompt() 会立即推迟到所有监听器返回之后再执行预检（CA/src/core/agent-session.ts:1955），返回 PromptDisposition: "deferred"，不会因为当前流式或状态标记而直接抛错。',
      tone: 'teal' as const,
      detailLine: 'deferred · 等待 agent_settled 回调队列清空后再重入 10 闸门',
    }
  }

  if (inputKind.value === 'ext-cmd') {
    return {
      stopGate: 1,
      disposition: '"handled"' as const,
      dispositionChip: 'indigo' as const,
      isThrow: false,
      summary:
        '闸门 1 位于手动压缩（闸门 2）与流式检查（闸门 5）之前：即使智能体正在流式输出甚至正在手动压缩，匹配扩展命令的 /ext-cmd 仍立即运行并返回 "handled"。注意 steer()/followUp() 则不允许排队扩展命令。',
      tone: 'teal' as const,
      detailLine: '已执行扩展命令处理器 · 跳过流式与压缩闸门',
    }
  }

  if (manualCompactionInProgress.value) {
    return {
      stopGate: 2,
      disposition: 'throw Error' as const,
      dispositionChip: 'rose' as const,
      isThrow: true,
      summary:
        '闸门 2 在流式排队检查（闸门 5）之前运行：即便已传入 streamingBehavior: "steer" 或 "followUp"，手动压缩进行中仍会先抛出 Cannot submit a prompt while compaction is in progress…，不会排队。',
      tone: 'rose' as const,
      detailLine: 'throw: Cannot submit a prompt while compaction is in progress…',
    }
  }

  if (inputKind.value === 'input-handled') {
    return {
      stopGate: 3,
      disposition: '"handled"' as const,
      dispositionChip: 'indigo' as const,
      isThrow: false,
      summary:
        '闸门 3 的扩展 input 事件先于技能/模板展开运行（CA/src/core/agent-session.ts:1978）。处理器返回 { action: "handled" } 后立即结束并返回 "handled"，后续 7 道闸门全部跳过。',
      tone: 'teal' as const,
      detailLine: '扩展 input 钩子返回 handled · 短路退出',
    }
  }

  if (isStreaming.value) {
    if (streamingBehavior.value === 'steer') {
      return {
        stopGate: 5,
        disposition: '"queued"' as const,
        dispositionChip: 'blue' as const,
        isThrow: false,
        summary:
          '闸门 5 检测到智能体正在流式输出，且 streamingBehavior 为 "steer"：已完成 input 钩子与技能/模板展开的文本进入 agent.steer() 队列，返回 "queued"，等待当前工具批结束后插入下一轮。',
        tone: 'teal' as const,
        detailLine: 'agent.steer(expandedText) → PromptDisposition: "queued"',
      }
    }
    if (streamingBehavior.value === 'followUp') {
      return {
        stopGate: 5,
        disposition: '"queued"' as const,
        dispositionChip: 'blue' as const,
        isThrow: false,
        summary:
          '闸门 5 检测到智能体正在流式输出，且 streamingBehavior 为 "followUp"：展开后的文本进入 agent.followUp() 队列，返回 "queued"，等待当前运行完全空闲后再执行。',
        tone: 'teal' as const,
        detailLine: 'agent.followUp(expandedText) → PromptDisposition: "queued"',
      }
    }
    return {
      stopGate: 5,
      disposition: 'throw Error' as const,
      dispositionChip: 'rose' as const,
      isThrow: true,
      summary:
        '闸门 5 检测到智能体正在流式输出，但调用方未传入 streamingBehavior（none）：直接抛出异常。客户端对任何可能在中途到达的 prompt() 都必须显式指定 steer 或 followUp。',
      tone: 'rose' as const,
      detailLine: 'throw: Agent is already processing. Specify streamingBehavior ("steer" or "followUp").',
    }
  }

  const expansionNote =
    inputKind.value === 'skill'
      ? '关键顺序：闸门 3 的 input 钩子先看到原始文本 "/skill:foo 审查当前变更"，直到闸门 4 才展开为技能正文；'
      : inputKind.value === 'template'
        ? '关键顺序：闸门 3 的 input 钩子先看到原始文本 "/template review-pr #104"，直到闸门 4 才展开模板；'
        : ''

  return {
    stopGate: 10,
    disposition: '"started"' as const,
    dispositionChip: 'amber' as const,
    isThrow: false,
    summary: `${expansionNote}依次通过全部 10 道预检：闸门 9（before_agent_start）在闸门 10（图像规范化）之前运行，因此切换模型的处理器也能决定图像缩放配置；最终进入 _runAgentPrompt() 返回 "started"。`,
    tone: 'teal' as const,
    detailLine: '_runAgentPrompt([promptPatch?, user, nextTurn, extensionMsgs]) → "started"',
  }
})

const gates = computed<readonly GateView[]>(() => {
  const stop = evaluation.value.stopGate
  const isThrow = evaluation.value.isThrow

  const defs: Array<{
    index: number
    title: string
    detail: string
    outcome: string
    outcomeTone: 'indigo' | 'rose' | 'gray' | 'amber'
    note?: string
  }> = [
    {
      index: 1,
      title: '1 · text 以 / 开头且匹配扩展命令',
      detail: '执行扩展命令处理器（早于压缩与流式检查）',
      outcome: '"handled"',
      outcomeTone: 'indigo',
      note: inputKind.value === 'ext-cmd' ? '命中 /ext-cmd，即使正在流式或压缩也立即运行' : undefined,
    },
    {
      index: 2,
      title: '2 · manualCompactionInProgress 手动压缩进行中',
      detail: '拒绝在手动压缩期间提交普通提示',
      outcome: 'throw · Cannot submit a prompt while compaction is in progress…',
      outcomeTone: 'rose',
      note: manualCompactionInProgress.value && stop === 2 ? '早于闸门 5 抛错，不进入 steer/followUp 队列' : undefined,
    },
    {
      index: 3,
      title: '3 · 扩展 input 事件 (:1978)',
      detail: 'continue · transform text/images · handled',
      outcome: '"handled"',
      outcomeTone: 'indigo',
      note:
        inputKind.value === 'skill' || inputKind.value === 'template'
          ? `收到原始文本 "${INPUT_SAMPLES[inputKind.value].raw}"（尚未展开）`
          : inputKind.value === 'input-handled'
            ? '扩展处理器返回 handled，短路返回'
            : undefined,
    },
    {
      index: 4,
      title: '4 · 展开 /skill:name，再展开提示词模板',
      detail: '就地改写提示文本，不产生提前退出',
      outcome: 'no exit',
      outcomeTone: 'gray',
      note:
        inputKind.value === 'skill'
          ? '已将 /skill:foo 展开为技能指令正文'
          : inputKind.value === 'template'
            ? '已将 /template 展开为完整模板提示词'
            : undefined,
    },
    {
      index: 5,
      title: '5 · 智能体正在流式输出 (isStreaming)',
      detail: 'steer → agent.steer；followUp → agent.followUp',
      outcome: '"queued" 或缺少 streamingBehavior 时 throw',
      outcomeTone: isStreaming.value && streamingBehavior.value === 'none' ? 'rose' : 'indigo',
      note:
        stop === 5
          ? streamingBehavior.value === 'none'
            ? '未提供 streamingBehavior，抛出异常'
            : `已入队至 ${streamingBehavior.value}`
          : undefined,
    },
    {
      index: 6,
      title: '6 · 冲刷延迟的 bash 与自定义消息',
      detail: '防止 !cmd 记录落入工具调用与工具结果之间',
      outcome: 'no exit',
      outcomeTone: 'gray',
    },
    {
      index: 7,
      title: '7 · 模型已选择且凭据已配置',
      detail: '校验当前 model 与提供商 auth/OAuth 状态',
      outcome: 'throw · no model · no API key · OAuth expired',
      outcomeTone: 'rose',
    },
    {
      index: 8,
      title: '8 · _checkCompaction(last assistant, false)',
      detail: '发送提示前按阈值判断是否先执行自动压缩',
      outcome: 'no exit',
      outcomeTone: 'gray',
    },
    {
      index: 9,
      title: '9 · 扩展 before_agent_start (:2045)',
      detail: '修改 systemPromptOptions · 注入消息 · 强制系统提示词',
      outcome: 'no exit',
      outcomeTone: 'gray',
      note: stop === 10 ? '先于图像规范化运行，切模型会同步影响缩放参数' : undefined,
    },
    {
      index: 10,
      title: '10 · 规范化图像 · 构造消息数组',
      detail: '[prompt patch?, user, nextTurn messages, extension messages]',
      outcome: '_runAgentPrompt → "started"',
      outcomeTone: 'amber',
      note: stop === 10 ? '仅当系统提示词分节变更时，首条才含 prompt patch' : undefined,
    },
  ]

  return defs.map((g) => {
    let status: GateStatus
    if (stop === 0) {
      status = 'deferred'
    } else if (g.index < stop) {
      status = 'passed'
    } else if (g.index === stop) {
      status = isThrow ? 'error' : 'stopped'
    } else {
      status = 'skipped'
    }
    return { ...g, status }
  })
})

function statusLabel(status: GateStatus): string {
  if (status === 'passed') return '通过'
  if (status === 'stopped') return '命中返回'
  if (status === 'error') return '抛错中止'
  if (status === 'deferred') return '已推迟'
  return '未执行'
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <span class="pi-lab-label">快速验证</span>
      <Toolbar aria-label="预检闸门快捷验证场景">
        <ToolbarButton @click="applyPreset('ext-streaming')">演示：流式期运行扩展命令</ToolbarButton>
        <ToolbarButton @click="applyPreset('compaction-first')">演示：压缩期早于流式抛错</ToolbarButton>
        <ToolbarButton @click="applyPreset('skill-order')">演示：input 早于技能展开</ToolbarButton>
        <ToolbarButton @click="applyPreset('settled-defer')">演示：settled 回调内推迟</ToolbarButton>
      </Toolbar>
    </div>

    <div class="pi-lab-controls pg-controls-stack">
      <div class="pg-control-row">
        <span class="pi-lab-label">输入类型</span>
        <SegmentedControl
          :value="inputKind"
          aria-label="输入类型选择"
          @value-change="setInputKind"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="plain">普通文本</SegmentedControlItem>
          <SegmentedControlItem value="ext-cmd">/ext-cmd 扩展命令</SegmentedControlItem>
          <SegmentedControlItem value="skill">/skill:foo</SegmentedControlItem>
          <SegmentedControlItem value="template">/template 模板</SegmentedControlItem>
          <SegmentedControlItem value="input-handled">input 钩子返回 handled</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="pg-control-row">
        <label class="pi-field-inline">
          <Switch
            :checked="isStreaming"
            aria-label="启用流式输出状态 isStreaming"
            @checked-change="(v: boolean) => (isStreaming = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>isStreaming</span>
        </label>

        <div class="pg-inline-group">
          <span class="pi-lab-label">streamingBehavior</span>
          <SegmentedControl
            :value="streamingBehavior"
            aria-label="流式排队策略 streamingBehavior"
            @value-change="setStreamingBehavior"
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="none">none</SegmentedControlItem>
            <SegmentedControlItem value="steer">steer</SegmentedControlItem>
            <SegmentedControlItem value="followUp">followUp</SegmentedControlItem>
          </SegmentedControl>
        </div>

        <label class="pi-field-inline">
          <Switch
            :checked="manualCompactionInProgress"
            aria-label="启用手动压缩状态 manualCompactionInProgress"
            @checked-change="(v: boolean) => (manualCompactionInProgress = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>manualCompactionInProgress</span>
        </label>

        <label class="pi-field-inline">
          <Switch
            :checked="inAgentSettled"
            aria-label="模拟在 agent_settled 回调内调用"
            @checked-change="(v: boolean) => (inAgentSettled = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>在 agent_settled 回调内</span>
        </label>
      </div>
    </div>

    <div class="pi-lab-grid-2">
      <div class="pi-lab-card">
        <h4>PROMPT DISPOSITION 调度结果</h4>
        <div class="pg-result-head">
          <span class="pi-chip" :class="evaluation.dispositionChip">{{ evaluation.disposition }}</span>
          <span class="pi-chip gray">
            {{ evaluation.stopGate === 0 ? '入口推迟 (:1955)' : `停在闸门 ${evaluation.stopGate}` }}
          </span>
        </div>
        <pre class="pi-code-mini pg-mt">{{ evaluation.detailLine }}</pre>
      </div>

      <div class="pi-lab-card">
        <h4>输入文本在闸门 3 vs 闸门 4 的形态</h4>
        <div class="pg-text-diff">
          <div>
            <span class="pi-lab-label">闸门 3 input 钩子所见</span>
            <pre class="pi-code-mini">{{ INPUT_SAMPLES[inputKind].raw }}</pre>
          </div>
          <div>
            <span class="pi-lab-label">闸门 4 展开后</span>
            <pre class="pi-code-mini">{{ INPUT_SAMPLES[inputKind].expanded }}</pre>
          </div>
        </div>
      </div>
    </div>

    <motion.div
      :key="`${evaluation.stopGate}-${evaluation.disposition}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${evaluation.tone}`"
      aria-live="polite"
    >
      {{ evaluation.summary }}
    </motion.div>

    <div class="pg-entry-guard" :class="{ 'is-active': inAgentSettled }">
      <div class="pg-gate-main">
        <span class="pi-chip" :class="inAgentSettled ? 'violet' : 'gray'">
          {{ inAgentSettled ? '命中推迟' : '直接进入' }}
        </span>
        <div>
          <strong>入口守卫 · 是否正在触发 agent_settled 监听器 (:1955)</strong>
          <p>若为 true，将本次调用入队延迟并在监听器返回后重新运行，不抛出流式异常。</p>
        </div>
      </div>
      <span class="pi-chip" :class="inAgentSettled ? 'violet' : 'gray'">"deferred"</span>
    </div>

    <ol class="pg-ladder" aria-label="prompt() 十闸门预检阶梯">
      <li
        v-for="gate in gates"
        :key="gate.index"
        class="pg-gate"
        :class="`status-${gate.status}`"
      >
        <div class="pg-gate-left">
          <div class="pg-gate-head">
            <strong>{{ gate.title }}</strong>
            <span
              class="pi-chip"
              :class="
                gate.status === 'passed'
                  ? 'teal'
                  : gate.status === 'stopped'
                    ? 'indigo'
                    : gate.status === 'error'
                      ? 'rose'
                      : gate.status === 'deferred'
                        ? 'violet'
                        : 'gray'
              "
            >
              {{ statusLabel(gate.status) }}
            </span>
          </div>
          <p class="pg-gate-detail">{{ gate.detail }}</p>
          <p v-if="gate.note && gate.status !== 'skipped' && gate.status !== 'deferred'" class="pg-gate-note">
            {{ gate.note }}
          </p>
        </div>
        <div class="pg-gate-arrow" aria-hidden="true">→</div>
        <div class="pg-gate-outcome" :class="`tone-${gate.outcomeTone}`">
          <code>{{ gate.outcome }}</code>
        </div>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.pg-controls-stack {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.pg-control-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
}

.pg-inline-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.pg-result-head {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pg-mt {
  margin-top: 8px;
}

.pg-text-diff {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pg-entry-guard {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border: 1px dashed var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
}

.pg-entry-guard.is-active {
  border-style: solid;
  border-color: var(--pi-violet-border);
  background: var(--pi-violet-bg);
  color: var(--pi-violet-ink);
}

.pg-gate-main {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.pg-gate-main strong {
  display: block;
  font: 600 12.5px/1.35 var(--vp-font-family-mono);
}

.pg-gate-main p {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ui-muted-foreground);
}

.pg-ladder {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pg-gate {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) 18px minmax(0, 0.95fr);
  align-items: stretch;
  gap: 6px;
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
  transition: opacity 0.16s ease, border-color 0.16s ease, background-color 0.16s ease;
}

.pg-gate.status-passed {
  border-left: 3px solid var(--pi-teal-border);
}

.pg-gate.status-stopped {
  border-color: var(--pi-indigo-border);
  border-left: 3px solid var(--pi-indigo-ink);
  background: var(--pi-indigo-bg);
}

.pg-gate.status-error {
  border-color: var(--pi-rose-border);
  border-left: 3px solid var(--pi-rose-ink);
  background: var(--pi-rose-bg);
}

.pg-gate.status-skipped,
.pg-gate.status-deferred {
  opacity: 0.45;
}

.pg-gate-left {
  min-width: 0;
}

.pg-gate-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.pg-gate-head strong {
  font: 600 12.5px/1.35 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}

.pg-gate-detail {
  margin: 3px 0 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ui-muted-foreground);
}

.pg-gate-note {
  margin: 4px 0 0;
  font: 500 11.5px/1.4 var(--vp-font-family-mono);
  color: var(--pi-blue-ink);
}

.pg-gate-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ui-muted-foreground);
  font-size: 13px;
}

.pg-gate-outcome {
  display: flex;
  align-items: center;
  padding: 6px 8px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font: 500 11.5px/1.4 var(--vp-font-family-mono);
  overflow-wrap: anywhere;
}

.pg-gate-outcome.tone-indigo {
  border-color: var(--pi-indigo-border);
  background: var(--pi-indigo-bg);
  color: var(--pi-indigo-ink);
}

.pg-gate-outcome.tone-rose {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
}

.pg-gate-outcome.tone-amber {
  border-color: var(--pi-amber-border);
  background: var(--pi-amber-bg);
  color: var(--pi-amber-ink);
}

.pg-gate-outcome.tone-gray {
  border-color: var(--pi-gray-border);
  background: var(--pi-gray-bg);
  color: var(--pi-gray-ink);
}

@media (max-width: 640px) {
  .pg-gate {
    grid-template-columns: 1fr;
  }

  .pg-gate-arrow {
    display: none;
  }

  .pg-entry-guard {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
