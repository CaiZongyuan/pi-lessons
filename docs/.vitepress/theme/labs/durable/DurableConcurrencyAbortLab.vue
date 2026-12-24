<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import gsap from 'gsap'
import { Button } from '@ui-sdk/vue/button'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
  type TreeItemData,
} from '@ui-sdk/vue/tree'
import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallRow,
  WaterfallRowHeader,
  type WaterfallBarLabelDetails,
  type WaterfallData,
  type WaterfallDataItem,
} from '@ui-sdk/vue/waterfall'

type JoinPolicy = 'failFast' | 'allSettled'
type ScenarioId = 'idle' | 'sibling-fail' | 'parent-completing' | 'esc-abort' | 'orphan-abort'
type NodeId = 'conv-root' | 'gen-9' | 'tool-a' | 'tool-b' | 'sub-fg' | 'bg-anchor' | 'bg-worker' | 'bg-reporter'
type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

interface NodeState {
  status: string
  tone: Tone
  marked?: boolean
  blocked?: boolean
  firewall?: boolean
  detail: string
}

const treeItems: TreeItemData[] = [
  {
    value: 'conv-root',
    label: '根对话 conv 1 (无所有者)',
    children: [
      {
        value: 'gen-9',
        label: 'Generation #9 (pi.generation · owner: conv 1)',
        children: [
          { value: 'tool-a', label: 'Tool A #12 (pi.tool · owner: #9)' },
          { value: 'tool-b', label: 'Tool B #13 (pi.tool · owner: #9)' },
          { value: 'sub-fg', label: '前台 Subagent #14 → 子对话 #20 → 子生成 #21' },
        ],
      },
      {
        value: 'bg-anchor',
        label: 'background: true 锚点 #30 (app.subagent-anchor)',
        children: [
          { value: 'bg-worker', label: '后台任务 #33 (子对话 #32 · owner: #30)' },
          { value: 'bg-reporter', label: 'Reporter #34 (app.subagent-reporter)' },
        ],
      },
    ],
  },
]

const policy = ref<JoinPolicy>('failFast')
const scenario = ref<ScenarioId>('idle')
const selectedNode = ref<string | string[] | null>('gen-9')
const expandedNodes = ref<string[]>(['conv-root', 'gen-9', 'bg-anchor'])
const completingSpawnAttempted = ref<boolean>(false)
const rootRef = ref<HTMLElement | null>(null)

function triggerScenario(next: ScenarioId) {
  scenario.value = next
  if (next !== 'parent-completing') completingSpawnAttempted.value = false
  if (next === 'sibling-fail') selectedNode.value = 'tool-b'
  else if (next === 'parent-completing') selectedNode.value = 'gen-9'
  else if (next === 'esc-abort') selectedNode.value = 'bg-anchor'
  else if (next === 'orphan-abort') selectedNode.value = 'tool-a'
}

const nodeStates = computed<Record<NodeId, NodeState>>(() => {
  const s = scenario.value
  const isFF = policy.value === 'failFast'

  if (s === 'sibling-fail') {
    return {
      'conv-root': { status: '忙碌 · 等前景结束', tone: 'blue', detail: '根对话等待前台任务 #9 结算。' },
      'gen-9': {
        status: isFF ? 'waiting → decide → failed' : 'waiting (allSettled) → decide',
        tone: isFF ? 'amber' : 'teal',
        detail: isFF
          ? 'failFast 绝不标记等待方自身！在所有子任务到达终态后恢复 decide 阶段并自主提交 failed。'
          : 'allSettled 下兄弟任务不被中止；#9 静待 Tool A 与前台 Subagent 自然完成，再统一读取全部 outcomes。',
      },
      'tool-a': {
        status: isFF ? 'marked → terminal(aborted)' : 'running → terminal(completed)',
        tone: isFF ? 'rose' : 'forest',
        marked: isFF,
        detail: isFF
          ? '因 Tool B 失败，调度器在下次协调提交为其写入 abortRequested，运行补偿退款后以 aborted 结束。'
          : 'allSettled 策略不取消存活兄弟，Tool A 正常执行完毕。',
      },
      'tool-b': {
        status: 'terminal (failed)',
        tone: 'rose',
        detail: 'seq 6 率先失败（例如 expired-2 扣款被拒），触发父任务 #9 的等待策略判断。',
      },
      'sub-fg': {
        status: isFF ? 'marked → 子对话中止 → aborted' : 'running → terminal(completed)',
        tone: isFF ? 'rose' : 'forest',
        marked: isFF,
        detail: isFF
          ? 'failFast 标记 #14 并沿所有权边级联中止子对话 #20 与子生成 #21，自底向上完成清理。'
          : 'allSettled 下前台子智能体继续完成回答。',
      },
      'bg-anchor': {
        status: 'completed · 防火墙隔离',
        tone: 'plum',
        firewall: true,
        detail: 'background: true 锚点不在 #9 的所有权子树内，完全不受兄弟失败影响。',
      },
      'bg-worker': {
        status: 'running（不受影响）',
        tone: 'teal',
        detail: '后台子智能体继续独立运行。',
      },
      'bg-reporter': {
        status: 'running（不受影响）',
        tone: 'teal',
        detail: 'Reporter 持续等待后台子对话并将结果投递回父对话。',
      },
    }
  }

  if (s === 'parent-completing') {
    return {
      'conv-root': { status: '忙碌 · waitForIdle 等待中', tone: 'amber', detail: 'completing 任务仍被视作存活，对话不会提前变空闲。' },
      'gen-9': {
        status: completingSpawnAttempted.value ? 'completing · 拒绝新子任务!' : 'completing (outcome 已固定)',
        tone: completingSpawnAttempted.value ? 'rose' : 'amber',
        detail: completingSpawnAttempted.value
          ? '非法操作被事务 prepare 拦截：Error: Task owner 9 is completing！若未捕获，任务将以 faulted 结束且提交回滚。'
          : '父任务 #9 提交了 completed，但所属 Tool A / 前台 Subagent 仍在运行，因此暂留 completing；阶段与中止处理器不再运行，待子工作清零后由调度器提交最终 terminal。',
      },
      'tool-a': { status: 'running（阻塞父任务终态）', tone: 'green', detail: '归 #9 所有的前台子任务；完成前 #9 无法离开 completing，任务文档也不会退役。' },
      'tool-b': { status: 'terminal (completed)', tone: 'forest', detail: '已提前完成。' },
      'sub-fg': { status: 'running（阻塞父任务终态）', tone: 'green', detail: '前台子智能体仍在进行，延长父任务 #9 的 completing 暂留。' },
      'bg-anchor': { status: 'completed · 不阻塞空闲', tone: 'plum', firewall: true, detail: 'background: true 任务绝不会把父任务或对话拖入 completing。' },
      'bg-worker': { status: 'running（后台独立）', tone: 'teal', detail: '不受父任务 completing 约束。' },
      'bg-reporter': { status: 'running（后台独立）', tone: 'teal', detail: '后台投递回答。' },
    }
  }

  if (s === 'esc-abort') {
    return {
      'conv-root': { status: 'Esc 中止前台 · 排队输入→aborted', tone: 'rose', marked: true, detail: 'Conversation.abort() 标记所有前台工作，将排队输入结算为 unanswered(aborted)，保留排队写入；默认止步于后台边界。' },
      'gen-9': { status: '阶段① marked → 阶段② 最后清理 aborted', tone: 'rose', marked: true, detail: '先在 seq 17 写入 abortRequested；必须等所有所属前台子任务都进入终态后，#9 自己的中止处理器才能在 seq 23–24 最后运行！' },
      'tool-a': { status: '阶段① marked → 阶段② 叶节点先清理', tone: 'rose', marked: true, detail: 'seq 18 被级联标记；作为叶节点率先运行中止补偿并提交 terminal(aborted)。' },
      'tool-b': { status: '阶段① marked → 阶段② 叶节点先清理', tone: 'rose', marked: true, detail: 'seq 18 被级联标记；率先执行补偿并提交 terminal(aborted)。' },
      'sub-fg': { status: '阶段① 穿透子对话 → 阶段② 自底向上清理', tone: 'rose', marked: true, detail: '中止穿透前台子对话 #20：先终止子生成 #21，再结束 #14 自身。' },
      'bg-anchor': { status: '🛡️ 防火墙拦截 Esc！', tone: 'plum', firewall: true, detail: 'background: true 防火墙截断普通 Esc 级联！如需越过此墙，必须显式调用 abort(ctx, { background: true }) 或直接中止子对话。' },
      'bg-worker': { status: 'running（防火墙保护下继续）', tone: 'forest', detail: '未被 Esc 触及，继续完成后台任务。' },
      'bg-reporter': { status: 'running（防火墙保护下继续）', tone: 'forest', detail: '完成后仍会把回答作为 follow-up 投递给父对话。' },
    }
  }

  if (s === 'orphan-abort') {
    return {
      'conv-root': { status: '部分任务被阻塞 / 孤立', tone: 'amber', detail: '重启后未加载某任务定义时，它仅进入 blocked；绝不会自动孤立。' },
      'gen-9': { status: 'waiting on [12, 13, 14]', tone: 'violet', detail: '等待子任务集合；收到 #12 的 orphaned 结果后可感知其未做清理。' },
      'tool-a': {
        status: 'blocked(missing_task) → terminal(orphaned)',
        tone: 'rose',
        blocked: true,
        detail: '代码已卸载导致无法接手执行或运行中止处理器；只有显式中止它才会提交 { status: "orphaned", reason: "missing_task" } 并退役任务文档——外部副作用可能仍未清理！',
      },
      'tool-b': { status: 'terminal (completed)', tone: 'forest', detail: '代码存在，已正常完成。' },
      'sub-fg': { status: 'terminal (completed)', tone: 'forest', detail: '代码存在，已正常完成。' },
      'bg-anchor': { status: 'completed · 防火墙', tone: 'plum', firewall: true, detail: '独立后台锚点。' },
      'bg-worker': { status: 'running', tone: 'teal', detail: '后台正常运行。' },
      'bg-reporter': { status: 'running', tone: 'teal', detail: '后台正常运行。' },
    }
  }

  return {
    'conv-root': { status: 'running（活跃对话）', tone: 'blue', detail: '顶层无所有者对话，持有当前前台生成与后台锚点。' },
    'gen-9': { status: `waiting (${policy.value}) on [12, 13, 14]`, tone: 'violet', detail: '生成任务拥有本轮全部工具任务；所有子任务结束前不可直接终结。' },
    'tool-a': { status: 'running', tone: 'green', detail: '由 #9 拥有的前台工具任务。' },
    'tool-b': { status: 'running', tone: 'green', detail: '由 #9 拥有的前台工具任务。' },
    'sub-fg': { status: 'running (前台子对话 #20)', tone: 'teal', detail: '前台子智能体对话由工具任务 #14 拥有：中止 #14 会直接中止子对话。' },
    'bg-anchor': { status: 'background: true 防火墙', tone: 'plum', firewall: true, detail: '由对话拥有的后台锚点：Esc 与 waitForIdle() 均止步于此。' },
    'bg-worker': { status: 'running (后台子对话 #32)', tone: 'indigo', detail: '挂在后台锚点下，生命周期跨越父对话各个轮次。' },
    'bg-reporter': { status: 'running (后台 Reporter)', tone: 'indigo', detail: '将消息投递给后台子对话并把回答发回父对话。' },
  }
})

const currentSelectedId = computed<NodeId>(() => {
  const val = Array.isArray(selectedNode.value) ? selectedNode.value[0] : selectedNode.value
  return (val as NodeId) || 'gen-9'
})

const waterfallSpec = computed<{
  items: WaterfallData
  rows: { value: string; label: string; badge: string; color: string }[]
}>(() => {
  if (scenario.value === 'sibling-fail') {
    const isFF = policy.value === 'failFast'
    const rows = [
      { value: 'wf-gen', label: 'Generation #9', badge: isFF ? 'seq 11 decide → failed' : 'allSettled 等待', start: 0, duration: 920, color: 'var(--pi-violet-border)' },
      { value: 'wf-b', label: 'Tool B #13 (失败)', badge: 'seq 6 failed', start: 80, duration: 280, color: 'var(--pi-rose-border)' },
      { value: 'wf-a', label: 'Tool A #12', badge: isFF ? 'seq 7 marked → aborted' : '继续完成', start: 80, duration: isFF ? 520 : 760, color: isFF ? 'var(--pi-amber-border)' : 'var(--pi-forest-border)' },
      { value: 'wf-fg', label: '前台 Subagent #14', badge: isFF ? 'seq 7 marked → aborted' : '继续完成', start: 80, duration: isFF ? 620 : 800, color: isFF ? 'var(--pi-amber-border)' : 'var(--pi-teal-border)' },
      { value: 'wf-bg', label: '后台子树 #30/#33', badge: '防火墙隔离', start: 0, duration: 1000, color: 'var(--pi-plum-border)' },
    ]
    return {
      items: rows.map(({ value, label, start, duration }) => ({ value, label, start, duration })),
      rows: rows.map(({ value, label, badge, color }) => ({ value, label, badge, color })),
    }
  }

  if (scenario.value === 'parent-completing') {
    const rows = [
      { value: 'wf-gen', label: 'Generation #9', badge: 'seq 15 completing → seq 17 terminal', start: 0, duration: 900, color: 'var(--pi-amber-border)' },
      { value: 'wf-a', label: 'Tool A #12', badge: 'seq 16 terminal(completed)', start: 120, duration: 640, color: 'var(--pi-green-border)' },
      { value: 'wf-fg', label: '前台 Subagent #14', badge: 'seq 16 释放父任务', start: 120, duration: 680, color: 'var(--pi-teal-border)' },
      { value: 'wf-bg', label: '后台子树 #30/#33', badge: '不阻塞 completing', start: 0, duration: 1000, color: 'var(--pi-plum-border)' },
    ]
    return {
      items: rows.map(({ value, label, start, duration }) => ({ value, label, start, duration })),
      rows: rows.map(({ value, label, badge, color }) => ({ value, label, badge, color })),
    }
  }

  if (scenario.value === 'esc-abort') {
    const rows = [
      { value: 'wf-p1', label: '阶段① 自顶向下标记', badge: 'seq 17→18 abortRequested', start: 0, duration: 240, color: 'var(--pi-rose-border)' },
      { value: 'wf-fg', label: '叶节点：子生成 #21→#14', badge: 'seq 19–20 先清理 aborted', start: 250, duration: 280, color: 'var(--pi-amber-border)' },
      { value: 'wf-ab', label: '叶节点：Tool A/B', badge: 'seq 21–22 补偿 aborted', start: 250, duration: 360, color: 'var(--pi-amber-border)' },
      { value: 'wf-gen', label: '阶段② 父任务 #9 清理', badge: 'seq 23–24 最后运行 aborted', start: 640, duration: 280, color: 'var(--pi-violet-border)' },
      { value: 'wf-bg', label: '后台锚点 #30 防火墙', badge: '未标记 · 继续运行', start: 0, duration: 1000, color: 'var(--pi-forest-border)' },
    ]
    return {
      items: rows.map(({ value, label, start, duration }) => ({ value, label, start, duration })),
      rows: rows.map(({ value, label, badge, color }) => ({ value, label, badge, color })),
    }
  }

  if (scenario.value === 'orphan-abort') {
    const rows = [
      { value: 'wf-blk', label: 'Tool A #12 (缺代码)', badge: 'blocked: missing_task', start: 0, duration: 420, color: 'var(--pi-amber-border)' },
      { value: 'wf-orp', label: 'abortTask(12) 孤立终结', badge: 'orphaned · 0 清理代码', start: 440, duration: 260, color: 'var(--pi-rose-border)' },
      { value: 'wf-gen', label: 'Generation #9 感知', badge: '读取 orphaned + 退役文档', start: 720, duration: 240, color: 'var(--pi-violet-border)' },
    ]
    return {
      items: rows.map(({ value, label, start, duration }) => ({ value, label, start, duration })),
      rows: rows.map(({ value, label, badge, color }) => ({ value, label, badge, color })),
    }
  }

  const rows = [
    { value: 'wf-gen', label: 'Generation #9', badge: `waiting (${policy.value})`, start: 0, duration: 850, color: 'var(--pi-violet-border)' },
    { value: 'wf-a', label: 'Tool A #12', badge: 'running', start: 100, duration: 600, color: 'var(--pi-green-border)' },
    { value: 'wf-b', label: 'Tool B #13', badge: 'running', start: 100, duration: 540, color: 'var(--pi-green-border)' },
    { value: 'wf-fg', label: '前台 Subagent #14', badge: 'owned conv #20', start: 100, duration: 700, color: 'var(--pi-teal-border)' },
    { value: 'wf-bg', label: '后台锚点 #30 + Reporter', badge: 'background: true', start: 0, duration: 1000, color: 'var(--pi-plum-border)' },
  ]
  return {
    items: rows.map(({ value, label, start, duration }) => ({ value, label, start, duration })),
    rows: rows.map(({ value, label, badge, color }) => ({ value, label, badge, color })),
  }
})

const getBarLabel = (item: WaterfallDataItem, _details: WaterfallBarLabelDetails) =>
  `${item.label}，时序窗口 ${item.start}–${item.start + item.duration}`

let gsapCtx: gsap.Context | null = null
let mm: gsap.MatchMedia | null = null
let motionEnabled = false

onMounted(() => {
  if (!rootRef.value) return
  gsapCtx = gsap.context(() => {}, rootRef.value)
  mm = gsap.matchMedia()
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    motionEnabled = true
    return () => {
      motionEnabled = false
    }
  })
})

onBeforeUnmount(() => {
  mm?.revert()
  gsapCtx?.revert()
})

watch(
  [scenario, policy, completingSpawnAttempted],
  () => {
    if (!motionEnabled || !gsapCtx || !rootRef.value) return
    gsapCtx.add(() => {
      gsap.fromTo(
        '.abort-wave-card',
        { opacity: 0.5, y: 5 },
        { opacity: 1, y: 0, duration: 0.25, stagger: 0.05, ease: 'power2.out', overwrite: 'auto' },
      )
      if (scenario.value === 'esc-abort') {
        gsap.fromTo(
          '.is-marked-node',
          { x: -4 },
          { x: 0, duration: 0.26, stagger: 0.05, ease: 'power2.out', overwrite: 'auto' },
        )
      }
    })
  },
  { flush: 'post' },
)
</script>

<template>
  <div ref="rootRef" class="pi-lab durable-abort-lab">
    <div class="pi-lab-controls abort-top-controls">
      <div class="abort-policy-wrap">
        <span class="pi-lab-label">等待聚合策略（JoinPolicy）</span>
        <SegmentedControl v-model:value="policy" aria-label="等待聚合策略 failFast 或 allSettled">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="failFast">failFast（一败全撤）</SegmentedControlItem>
          <SegmentedControlItem value="allSettled">allSettled（静待全结）</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <span class="pi-chip" :class="scenario === 'idle' ? 'teal' : scenario === 'esc-abort' || scenario === 'orphan-abort' ? 'rose' : 'amber'">
        当前演练：{{
          scenario === 'idle'
            ? '运行中（待触发）'
            : scenario === 'sibling-fail'
              ? `兄弟失败 (${policy})`
              : scenario === 'parent-completing'
                ? '父任务 completing 暂留'
                : scenario === 'esc-abort'
                  ? 'Esc 两阶段取消'
                  : 'blocked → orphaned'
        }}
      </span>
    </div>

    <Toolbar aria-label="并发与中止场景触发器" class="pi-lab-presets">
      <ToolbarButton :data-variant="scenario === 'sibling-fail' ? 'solid' : undefined" @click="triggerScenario('sibling-fail')">
        兄弟任务失败
      </ToolbarButton>
      <ToolbarButton :data-variant="scenario === 'parent-completing' ? 'solid' : undefined" @click="triggerScenario('parent-completing')">
        父任务先结束 (completing)
      </ToolbarButton>
      <ToolbarButton :data-variant="scenario === 'esc-abort' ? 'danger' : undefined" @click="triggerScenario('esc-abort')">
        Esc 取消对话 (两阶段)
      </ToolbarButton>
      <ToolbarButton :data-variant="scenario === 'orphan-abort' ? 'danger' : undefined" @click="triggerScenario('orphan-abort')">
        取消已卸载代码的 blocked 任务 (orphaned)
      </ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton @click="triggerScenario('idle')">重置所有权树</ToolbarButton>
    </Toolbar>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <h4>所有权树（选择节点查看边与状态）</h4>
        <Tree
          v-model:value="selectedNode"
          v-model:expanded="expandedNodes"
          :items="treeItems"
          :expand-on-press="false"
          aria-label="任务与对话所有权树"
        >
          <TreeItem value="conv-root">
            <TreeItemLabel :class="{ 'is-marked-node': nodeStates['conv-root'].marked }">
              <TreeItemIndicator>▸</TreeItemIndicator>
              <span>根对话 conv 1</span>
              <span class="pi-chip" :class="nodeStates['conv-root'].tone">{{ nodeStates['conv-root'].status }}</span>
            </TreeItemLabel>
            <TreeGroup>
              <TreeItem value="gen-9">
                <TreeItemLabel :class="{ 'is-marked-node': nodeStates['gen-9'].marked }">
                  <TreeItemIndicator>▸</TreeItemIndicator>
                  <span>Generation #9</span>
                  <span class="pi-chip" :class="nodeStates['gen-9'].tone">{{ nodeStates['gen-9'].status }}</span>
                </TreeItemLabel>
                <TreeGroup>
                  <TreeItem value="tool-a">
                    <TreeItemLabel :class="{ 'is-marked-node': nodeStates['tool-a'].marked }">
                      <span>Tool A #12</span>
                      <span class="pi-chip" :class="nodeStates['tool-a'].tone">{{ nodeStates['tool-a'].status }}</span>
                    </TreeItemLabel>
                  </TreeItem>
                  <TreeItem value="tool-b">
                    <TreeItemLabel :class="{ 'is-marked-node': nodeStates['tool-b'].marked }">
                      <span>Tool B #13</span>
                      <span class="pi-chip" :class="nodeStates['tool-b'].tone">{{ nodeStates['tool-b'].status }}</span>
                    </TreeItemLabel>
                  </TreeItem>
                  <TreeItem value="sub-fg">
                    <TreeItemLabel :class="{ 'is-marked-node': nodeStates['sub-fg'].marked }">
                      <span>前台 Subagent #14 → conv #20</span>
                      <span class="pi-chip" :class="nodeStates['sub-fg'].tone">{{ nodeStates['sub-fg'].status }}</span>
                    </TreeItemLabel>
                  </TreeItem>
                </TreeGroup>
              </TreeItem>

              <TreeItem value="bg-anchor" class="bg-firewall-item">
                <TreeItemLabel>
                  <TreeItemIndicator>▸</TreeItemIndicator>
                  <span>🚧 background: true 锚点 #30</span>
                  <span class="pi-chip" :class="nodeStates['bg-anchor'].tone">{{ nodeStates['bg-anchor'].status }}</span>
                </TreeItemLabel>
                <TreeGroup>
                  <TreeItem value="bg-worker">
                    <TreeItemLabel>
                      <span>后台任务 #33 (conv #32)</span>
                      <span class="pi-chip" :class="nodeStates['bg-worker'].tone">{{ nodeStates['bg-worker'].status }}</span>
                    </TreeItemLabel>
                  </TreeItem>
                  <TreeItem value="bg-reporter">
                    <TreeItemLabel>
                      <span>Reporter #34</span>
                      <span class="pi-chip" :class="nodeStates['bg-reporter'].tone">{{ nodeStates['bg-reporter'].status }}</span>
                    </TreeItemLabel>
                  </TreeItem>
                </TreeGroup>
              </TreeItem>
            </TreeGroup>
          </TreeItem>
        </Tree>
      </section>

      <section class="pi-lab-card abort-wave-card" aria-live="polite">
        <h4>两阶段传播与节点详情</h4>
        <div class="phase-steps">
          <div class="phase-box" :class="{ 'is-lit': scenario === 'esc-abort' || (scenario === 'sibling-fail' && policy === 'failFast') }">
            <span class="pi-chip rose">① 自顶向下标记 abortRequested</span>
            <p>调度器在独立提交中向下级联写入持久中止标记，遇到 <code>background: true</code> 锚点立即止步。</p>
          </div>
          <div class="phase-box" :class="{ 'is-lit': scenario === 'esc-abort' }">
            <span class="pi-chip amber">② 自底向上执行清理处理器</span>
            <p>叶节点（工具/子对话）先补偿并进入 <code>terminal</code>，所有者最后运行自身中止处理器，保证看到的下级结果全是终态。</p>
          </div>
        </div>

        <div class="selected-node-inspector">
          <span class="pi-lab-label">选中节点：{{ currentSelectedId }}</span>
          <p class="inspector-text">{{ nodeStates[currentSelectedId].detail }}</p>
        </div>

        <div v-if="scenario === 'parent-completing'" class="completing-probe-box">
          <Button
            data-variant="danger"
            @click="completingSpawnAttempted = !completingSpawnAttempted"
          >
            {{ completingSpawnAttempted ? '撤销非法派生尝试' : '⚠️ 在 completing 中尝试再派生子任务' }}
          </Button>
          <p v-if="completingSpawnAttempted" class="completing-error-text">
            <strong>事务被 prepare 拒绝：</strong><code>Error: Task owner 9 is completing</code><br />
            所有者处于 <code>completing</code>、<code>terminal</code> 或已有中止标记时严禁派生子任务（包括结束自身的同一次提交）；必须先提交创建子任务，再在后续提交中结束父任务！
          </p>
        </div>
      </section>
    </div>

    <div class="pi-lab-card abort-wave-card">
      <h4>并发与中止时序瀑布</h4>
      <Waterfall
        aria-label="并发等待与两阶段中止时序瀑布"
        :items="waterfallSpec.items"
        :range="[0, 1000]"
        :get-bar-label="getBarLabel"
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>任务 / 阶段</WaterfallColumnHeader>
          <WaterfallColumnHeader>状态跃迁</WaterfallColumnHeader>
          <WaterfallColumnHeader aria-label="时间轴">
            <WaterfallAxis :max-ticks="4" />
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        <WaterfallRow v-for="row in waterfallSpec.rows" :key="row.value" :value="row.value">
          <WaterfallRowHeader>{{ row.label }}</WaterfallRowHeader>
          <WaterfallCell>{{ row.badge }}</WaterfallCell>
          <WaterfallBar :style="{ '--wf-color': row.color }" />
        </WaterfallRow>
      </Waterfall>
    </div>

    <div
      class="pi-lab-invariant"
      :class="
        scenario === 'esc-abort' || scenario === 'orphan-abort' || completingSpawnAttempted
          ? 'tone-rose'
          : scenario === 'parent-completing' || scenario === 'sibling-fail'
            ? 'tone-amber'
            : 'tone-teal'
      "
    >
      <template v-if="scenario === 'orphan-abort'">
        <strong>orphaned 不变量：</strong>单纯缺少代码只会让任务保持 <code>blocked</code>，绝不会自动孤立；只有中止被阻塞任务才会以 <code>{ status: "orphaned", reason: "missing_task" }</code> 结束并退役文档，且<strong>未运行任何清理代码</strong>。
      </template>
      <template v-else-if="scenario === 'esc-abort'">
        <strong>两阶段取消与后台防火墙：</strong>中止标记自顶向下写入、清理处理器自底向上执行；<code>background: true</code> 锚点拦住普通 Esc 与 <code>waitForIdle()</code>，越墙须显式调用 <code>abort(ctx, { background: true })</code>。
      </template>
      <template v-else-if="scenario === 'parent-completing'">
        <strong>completing 五条规则：</strong>结果已锁定、阶段/中止处理器永不再跑、仍被视作存活、终态与任务文档退役延后至子工作清空，且绝不可在 <code>completing</code> 中继续派生子任务。
      </template>
      <template v-else-if="scenario === 'sibling-fail'">
        <strong>{{ policy }} 语义：</strong>{{
          policy === 'failFast'
            ? '首个非 completed 兄弟会在下次协调提交为其余存活兄弟写入 abortRequested，但等待方自身绝不被标记，待子任务全结后自行在 decide 阶段决定结果。'
            : 'allSettled 绝不取消兄弟任务，等待列表全部结束后一次读取所有 outcomes。'
        }}
      </template>
      <template v-else>
        <strong>结构化并发不变量：</strong>任务启动的前台工作归其所有——子工作未结束前所有者不能进入 <code>terminal</code>，中止所有者也会沿所有权边级联中止所有前台子树。
      </template>
    </div>
  </div>
</template>

<style scoped>
.abort-top-controls {
  justify-content: space-between;
  align-items: flex-end;
}

.abort-policy-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.bg-firewall-item {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 2px dashed var(--pi-rose-border);
}

:deep([data-slot="tree-item-label"]) {
  flex-wrap: wrap;
}

.phase-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 10px;
}

.phase-box {
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 12.5px;
  line-height: 1.5;
}

.phase-box.is-lit {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.phase-box p {
  margin: 5px 0 0;
  color: var(--ui-foreground);
}

.selected-node-inspector {
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-left: 3px solid var(--ui-primary);
  border-radius: 2px;
  background: var(--ui-background);
}

.inspector-text {
  margin: 4px 0 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ui-foreground);
}

.completing-probe-box {
  margin-top: 10px;
  padding: 9px 10px;
  border: 1px solid var(--pi-rose-border);
  border-radius: 2px;
  background: var(--pi-rose-bg);
}

.completing-error-text {
  margin: 8px 0 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--pi-rose-ink);
}
</style>
