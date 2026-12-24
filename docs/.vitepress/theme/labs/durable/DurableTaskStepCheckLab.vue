<script setup lang="ts">
import { computed, ref } from 'vue'
import { Checkbox, CheckboxIndicator, type CheckedState } from '@ui-sdk/vue/checkbox'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'

type TaskStateName = 'pending' | 'running' | 'waiting' | 'completing' | 'terminal'
type CommitTargetKind = 'terminal' | 'waiting'

const checkpointChanged = ref(false)
const wroteSideData = ref(true)
const committedWaitOrTerminal = ref(false)
const commitTargetKind = ref<CommitTargetKind>('terminal')
const phaseThrew = ref(false)
const abortRequested = ref(false)
const harnessClosing = ref(false)
const hasLiveChildren = ref(false)

function setFlag(target: { value: boolean }, next: CheckedState) {
  target.value = next === true
}
function setCommitTarget(next: string | null) {
  if (next === 'terminal' || next === 'waiting') commitTargetKind.value = next
}

interface PresetSpec {
  id: string
  label: string
  apply: () => void
}

const PRESETS: readonly PresetSpec[] = [
  {
    id: 'doc-only',
    label: '只写文档未改 checkpoint → faulted',
    apply: () => {
      checkpointChanged.value = false
      wroteSideData.value = true
      committedWaitOrTerminal.value = false
      commitTargetKind.value = 'terminal'
      phaseThrew.value = false
      abortRequested.value = false
      harnessClosing.value = false
      hasLiveChildren.value = false
    },
  },
  {
    id: 'checkpoint-then-throw',
    label: '改完 checkpoint 后抛错 → 规则4胜出',
    apply: () => {
      checkpointChanged.value = true
      wroteSideData.value = false
      committedWaitOrTerminal.value = false
      commitTargetKind.value = 'terminal'
      phaseThrew.value = true
      abortRequested.value = false
      harnessClosing.value = false
      hasLiveChildren.value = false
    },
  },
  {
    id: 'terminal-then-throw',
    label: '提交 terminal 后抛错 → 规则1保留结果',
    apply: () => {
      checkpointChanged.value = false
      wroteSideData.value = true
      committedWaitOrTerminal.value = true
      commitTargetKind.value = 'terminal'
      phaseThrew.value = true
      abortRequested.value = false
      harnessClosing.value = false
      hasLiveChildren.value = false
    },
  },
  {
    id: 'close-no-outcome',
    label: 'close() 保留状态无 outcome',
    apply: () => {
      checkpointChanged.value = true
      wroteSideData.value = false
      committedWaitOrTerminal.value = false
      commitTargetKind.value = 'terminal'
      phaseThrew.value = true
      abortRequested.value = true
      harnessClosing.value = true
      hasLiveChildren.value = false
    },
  },
]

interface RuleRow {
  num: number
  title: string
  conditionText: string
  actionText: string
  matched: boolean
}

const ruleRows = computed<RuleRow[]>(() => [
  {
    num: 1,
    title: '已提交 terminal / completing / waiting',
    conditionText: '记录已不再是 running',
    actionText: '结束调用实例，不再写入任何内容（保留原结果或等待状态）',
    matched: committedWaitOrTerminal.value,
  },
  {
    num: 2,
    title: 'Harness 正在关闭（close() 生效）',
    conditionText: 'harnessClosing === true',
    actionText: '结束调用实例；保留检查点与中止标记给下一进程，绝不写 outcome',
    matched: harnessClosing.value,
  },
  {
    num: 3,
    title: '任务带有中止标记（abortRequested）',
    conditionText: 'abortRequested === true',
    actionText: '停止本次运行；待活跃子工作全部结束后，单独启动 abort 处理函数',
    matched: abortRequested.value,
  },
  {
    num: 4,
    title: '阶段抛出未捕获异常',
    conditionText: 'phaseThrew === true',
    actionText: hasLiveChildren.value
      ? '写入 faulted 结果，因存在活跃子任务暂存为 completing'
      : '写入 terminal · faulted（纯 JSON { message }）',
    matched: phaseThrew.value,
  },
  {
    num: 5,
    title: '检查点 JSON 发生变化（忽略键序）',
    conditionText: 'checkpointChanged === true',
    actionText: '保持 running，继续执行下一阶段（或交接给新加载的任务定义）',
    matched: checkpointChanged.value,
  },
  {
    num: 6,
    title: '检查点未变（无持久化进展）',
    conditionText: '默认兜底（写 entry / doc / memo 均不算进展）',
    actionText: hasLiveChildren.value
      ? '写入 faulted（no durable progress），因子任务存活暂存为 completing'
      : '写入 terminal · faulted（returned without durable progress）',
    matched: true,
  },
])

const winningRuleNum = computed(() => ruleRows.value.find((r) => r.matched)?.num ?? 6)

const evaluation = computed<{
  nextState: TaskStateName
  reopenNote?: string
  outcomeJson: string
  tone: 'teal' | 'amber' | 'rose'
  summary: string
}>(() => {
  const win = winningRuleNum.value
  if (win === 1) {
    if (commitTargetKind.value === 'waiting') {
      return {
        nextState: 'waiting',
        outcomeJson: '无 outcome（等待子任务完成）',
        tone: 'teal',
        summary: `命中规则 1：阶段已提交 waiting，步检立即停止调用，不再写入任何内容${phaseThrew.value ? '（即便返回前随后抛错，也不会覆盖已提交状态）' : ''}。`,
      }
    }
    const held = hasLiveChildren.value
    return {
      nextState: held ? 'completing' : 'terminal',
      outcomeJson: '{ "status": "completed", "result": { "receipt": 500 } }',
      tone: held ? 'amber' : 'teal',
      summary: `命中规则 1：阶段已提交 terminal 结果，因此${phaseThrew.value ? '后续抛错被忽略，结果完整保留（任何后续提交均以 Task N is terminal 拒绝）' : '步检直接结束调用实例'}。${held ? '因仍有活跃子任务，结果暂存为 completing，待子工作结束后转为 terminal。' : ''}`,
    }
  }
  if (win === 2) {
    return {
      nextState: 'pending',
      reopenNote: 'close() 保留检查点，下次 open() 设为 pending',
      outcomeJson: '无 outcome（关闭绝不写入结果）',
      tone: 'amber',
      summary: '命中规则 2：Harness.close() 优先级高于中止标记、异常与进展检查！当前检查点与 abortRequested 标记原样保留，绝不写 outcome，供下一个进程 reopen 后以 pending 恢复。',
    }
  }
  if (win === 3) {
    return {
      nextState: 'pending',
      reopenNote: hasLiveChildren.value ? '先等子任务收尾，再启动 abort 运行' : '下一次启动直接进入 abort 处理函数',
      outcomeJson: '无 outcome（待 abort 处理函数提交 aborted）',
      tone: 'amber',
      summary: `命中规则 3：abortRequested 是存活记录上的持久化标志（而非第六种状态）。当前阶段返回后立即停止调用；${hasLiveChildren.value ? '等所有活跃子任务结束后，' : ''}由调度器另起一次运行执行 abort 处理函数（若无匹配代码则以 orphaned 结束）。`,
    }
  }
  if (win === 4) {
    const held = hasLiveChildren.value
    return {
      nextState: held ? 'completing' : 'terminal',
      outcomeJson: '{ "status": "faulted", "error": { "message": "Uncaught phase error" } }',
      tone: 'rose',
      summary: `命中规则 4：阶段抛错${checkpointChanged.value ? '——即便它先提交了新检查点，规则 4 仍在规则 5 之前胜出！' : '。'}Harness 写入 faulted${held ? '，但因存在活跃子任务，先暂存为 completing 等待子工作终止' : '并结束任务'}。`,
    }
  }
  if (win === 5) {
    return {
      nextState: 'running',
      outcomeJson: '无 outcome（继续执行下一阶段）',
      tone: 'teal',
      summary: '命中规则 5：检查点 JSON（忽略键序）已发生改变，满足持久化进展要求；同一调用实例立即继续执行下一阶段（或交接给已热重载的新定义）。',
    }
  }
  const held = hasLiveChildren.value
  return {
    nextState: held ? 'completing' : 'terminal',
    outcomeJson: '{ "status": "faulted", "error": { "message": "phase returned without durable progress" } }',
    tone: 'rose',
    summary: `命中规则 6：检查点 JSON 与阶段开始前完全相等！${wroteSideData.value ? '即使阶段写入了 entry / doc / memo，它们都不算任务进展，' : ''}为防止重启后无限重跑同一阶段，Harness 强制写入 faulted${held ? '（因有活跃子任务暂存为 completing）' : ''}。`,
  }
})

const STATES: ReadonlyArray<{ id: TaskStateName; zh: string; group: string }> = [
  { id: 'pending', zh: '排队待运行', group: '存活' },
  { id: 'running', zh: '正在执行', group: '存活' },
  { id: 'waiting', zh: '等待子任务', group: '存活' },
  { id: 'completing', zh: '结果暂存·等子项', group: '持有结果' },
  { id: 'terminal', zh: '终态回执', group: '持有结果' },
]
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <div class="control-row">
        <span class="pi-lab-label">经典陷阱</span>
        <Toolbar aria-label="任务步检经典陷阱预设栏">
          <ToolbarButton
            v-for="item in PRESETS"
            :key="item.id"
            @click="item.apply()"
          >
            {{ item.label }}
          </ToolbarButton>
        </Toolbar>
      </div>

      <div class="checkbox-grid">
        <label class="pi-field-inline">
          <Checkbox
            :checked="checkpointChanged"
            @checked-change="(v: CheckedState) => { checkpointChanged = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>修改了 checkpoint JSON</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="wroteSideData"
            @checked-change="(v: CheckedState) => { wroteSideData = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>写入了 entry/doc/memo</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="committedWaitOrTerminal"
            @checked-change="(v: CheckedState) => { committedWaitOrTerminal = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>提交了 waiting/terminal</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="phaseThrew"
            @checked-change="(v: CheckedState) => { phaseThrew = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>抛出异常</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="abortRequested"
            @checked-change="(v: CheckedState) => { abortRequested = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>已置 abortRequested</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="harnessClosing"
            @checked-change="(v: CheckedState) => { harnessClosing = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>Harness.close() 生效</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="hasLiveChildren"
            @checked-change="(v: CheckedState) => { hasLiveChildren = v === true }"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>仍有活跃子任务</span>
        </label>
      </div>

      <div v-if="committedWaitOrTerminal" class="control-row">
        <span class="pi-lab-label">规则 1 提交目标</span>
        <SegmentedControl
          :value="commitTargetKind"
          aria-label="阶段已提交的非运行状态类型"
          @value-change="setCommitTarget"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="terminal">提交 terminal (completed)</SegmentedControlItem>
          <SegmentedControlItem value="waiting">提交 waiting (等子任务)</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>

    <section class="pi-lab-card">
      <div class="card-head">
        <h4>五种任务状态（D.5.1 · RUNNING 阶段返回后落点）</h4>
        <div class="flag-group">
          <span v-if="abortRequested" class="pi-chip rose">标志位：abortRequested = true（非状态）</span>
          <span v-if="hasLiveChildren" class="pi-chip amber">活跃子任务 &gt; 0</span>
        </div>
      </div>

      <div class="state-machine-strip">
        <div
          v-for="st in STATES"
          :key="st.id"
          class="state-node"
          :class="{
            'is-active': evaluation.nextState === st.id,
            'is-rose': evaluation.nextState === st.id && evaluation.tone === 'rose',
            'is-amber': evaluation.nextState === st.id && evaluation.tone === 'amber',
            'is-teal': evaluation.nextState === st.id && evaluation.tone === 'teal',
          }"
        >
          <span class="state-group">{{ st.group }}</span>
          <strong class="state-id">{{ st.id }}</strong>
          <span class="state-zh">{{ st.zh }}</span>
          <span v-if="evaluation.nextState === st.id" class="pi-chip" :class="evaluation.tone">
            步检后落点
          </span>
        </div>
      </div>

      <div class="outcome-bar">
        <span class="pi-lab-label">持久结果</span>
        <code class="outcome-code">{{ evaluation.outcomeJson }}</code>
        <span v-if="evaluation.reopenNote" class="pi-chip amber">{{ evaluation.reopenNote }}</span>
      </div>
    </section>

    <section class="pi-lab-card">
      <h4>六条步检优先级表（D.5.2 · 自上而下首条命中生效）</h4>
      <div class="rule-table">
        <div
          v-for="row in ruleRows"
          :key="row.num"
          class="rule-row"
          :class="{
            'is-winner': row.num === winningRuleNum,
            'is-winner-rose': row.num === winningRuleNum && evaluation.tone === 'rose',
            'is-winner-amber': row.num === winningRuleNum && evaluation.tone === 'amber',
            'is-winner-teal': row.num === winningRuleNum && evaluation.tone === 'teal',
            'is-shadowed': row.num > winningRuleNum && row.matched,
          }"
        >
          <span class="rule-num">#{{ row.num }}</span>
          <div class="rule-main">
            <strong>{{ row.title }}</strong>
            <span class="rule-action">{{ row.actionText }}</span>
          </div>
          <span
            class="pi-chip"
            :class="
              row.num === winningRuleNum
                ? evaluation.tone
                : row.num > winningRuleNum && row.matched
                  ? 'amber'
                  : 'gray'
            "
          >
            {{
              row.num === winningRuleNum
                ? '★ 首条命中'
                : row.num > winningRuleNum && row.matched
                  ? '条件成立但已短路'
                  : '未命中'
            }}
          </span>
        </div>
      </div>
    </section>

    <div
      class="pi-lab-invariant"
      :class="{
        'tone-teal': evaluation.tone === 'teal',
        'tone-amber': evaluation.tone === 'amber',
        'tone-rose': evaluation.tone === 'rose',
      }"
    >
      {{ evaluation.summary }}
    </div>
  </div>
</template>

<style scoped>
.control-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  width: 100%;
}
.checkbox-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
  gap: 8px 12px;
  width: 100%;
  padding-top: 4px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
.card-head h4 {
  margin: 0;
}
.flag-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.state-machine-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(112px, 1fr));
  gap: 8px;
}
.state-node {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: 8px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 3px;
  background: var(--ui-surface);
}
.state-node.is-teal {
  border: 2px solid var(--pi-teal-border);
  background: var(--pi-teal-bg);
}
.state-node.is-amber {
  border: 2px solid var(--pi-amber-border);
  background: var(--pi-amber-bg);
}
.state-node.is-rose {
  border: 2px solid var(--pi-rose-border);
  background: var(--pi-rose-bg);
}
.state-group {
  font: 500 10.5px/1.2 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
.state-id {
  font: 600 13px/1.3 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}
.state-zh {
  font-size: 11.5px;
  color: var(--ui-muted-foreground);
}
.outcome-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
}
.outcome-code {
  font: 400 12px/1.4 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}
.rule-table {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.rule-row {
  display: grid;
  grid-template-columns: 32px 1fr auto;
  align-items: center;
  gap: 8px;
  padding: 7px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 12.5px;
}
.rule-row.is-winner-teal {
  border-color: var(--pi-teal-border);
  background: var(--pi-teal-bg);
}
.rule-row.is-winner-amber {
  border-color: var(--pi-amber-border);
  background: var(--pi-amber-bg);
}
.rule-row.is-winner-rose {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}
.rule-row.is-shadowed {
  border-style: dashed;
  opacity: 0.78;
}
.rule-num {
  font: 700 12px/1.2 var(--vp-font-family-mono);
  color: var(--ui-primary);
}
.rule-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.rule-action {
  font-size: 12px;
  color: var(--ui-muted-foreground);
}
@media (max-width: 600px) {
  .rule-row {
    grid-template-columns: 28px 1fr;
  }
}
</style>
