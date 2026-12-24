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
import { useLocalizedCopy } from '../../lib/i18n'
import {
  DURABLE_CONCURRENCY_ABORT_COPY,
  type JoinPolicy,
  type NodeId,
  type ScenarioId,
  type Tone,
} from './DurableConcurrencyAbortLab.i18n'

interface NodeState {
  status: string
  tone: Tone
  marked?: boolean
  blocked?: boolean
  firewall?: boolean
  detail: string
}

const copy = useLocalizedCopy(DURABLE_CONCURRENCY_ABORT_COPY)

const treeItems = computed<TreeItemData[]>(() => {
  const labels = copy.value.treeDataLabels
  return [
    {
      value: 'conv-root',
      label: labels['conv-root'],
      children: [
        {
          value: 'gen-9',
          label: labels['gen-9'],
          children: [
            { value: 'tool-a', label: labels['tool-a'] },
            { value: 'tool-b', label: labels['tool-b'] },
            { value: 'sub-fg', label: labels['sub-fg'] },
          ],
        },
        {
          value: 'bg-anchor',
          label: labels['bg-anchor'],
          children: [
            { value: 'bg-worker', label: labels['bg-worker'] },
            { value: 'bg-reporter', label: labels['bg-reporter'] },
          ],
        },
      ],
    },
  ]
})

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
    const text = copy.value.nodeStates.siblingFail(isFF)
    return {
      'conv-root': { ...text['conv-root'], tone: 'blue' },
      'gen-9': { ...text['gen-9'], tone: isFF ? 'amber' : 'teal' },
      'tool-a': { ...text['tool-a'], tone: isFF ? 'rose' : 'forest', marked: isFF },
      'tool-b': { ...text['tool-b'], tone: 'rose' },
      'sub-fg': { ...text['sub-fg'], tone: isFF ? 'rose' : 'forest', marked: isFF },
      'bg-anchor': { ...text['bg-anchor'], tone: 'plum', firewall: true },
      'bg-worker': { ...text['bg-worker'], tone: 'teal' },
      'bg-reporter': { ...text['bg-reporter'], tone: 'teal' },
    }
  }

  if (s === 'parent-completing') {
    const attempted = completingSpawnAttempted.value
    const text = copy.value.nodeStates.parentCompleting(attempted)
    return {
      'conv-root': { ...text['conv-root'], tone: 'amber' },
      'gen-9': { ...text['gen-9'], tone: attempted ? 'rose' : 'amber' },
      'tool-a': { ...text['tool-a'], tone: 'green' },
      'tool-b': { ...text['tool-b'], tone: 'forest' },
      'sub-fg': { ...text['sub-fg'], tone: 'green' },
      'bg-anchor': { ...text['bg-anchor'], tone: 'plum', firewall: true },
      'bg-worker': { ...text['bg-worker'], tone: 'teal' },
      'bg-reporter': { ...text['bg-reporter'], tone: 'teal' },
    }
  }

  if (s === 'esc-abort') {
    const text = copy.value.nodeStates.escAbort
    return {
      'conv-root': { ...text['conv-root'], tone: 'rose', marked: true },
      'gen-9': { ...text['gen-9'], tone: 'rose', marked: true },
      'tool-a': { ...text['tool-a'], tone: 'rose', marked: true },
      'tool-b': { ...text['tool-b'], tone: 'rose', marked: true },
      'sub-fg': { ...text['sub-fg'], tone: 'rose', marked: true },
      'bg-anchor': { ...text['bg-anchor'], tone: 'plum', firewall: true },
      'bg-worker': { ...text['bg-worker'], tone: 'forest' },
      'bg-reporter': { ...text['bg-reporter'], tone: 'forest' },
    }
  }

  if (s === 'orphan-abort') {
    const text = copy.value.nodeStates.orphanAbort
    return {
      'conv-root': { ...text['conv-root'], tone: 'amber' },
      'gen-9': { ...text['gen-9'], tone: 'violet' },
      'tool-a': { ...text['tool-a'], tone: 'rose', blocked: true },
      'tool-b': { ...text['tool-b'], tone: 'forest' },
      'sub-fg': { ...text['sub-fg'], tone: 'forest' },
      'bg-anchor': { ...text['bg-anchor'], tone: 'plum', firewall: true },
      'bg-worker': { ...text['bg-worker'], tone: 'teal' },
      'bg-reporter': { ...text['bg-reporter'], tone: 'teal' },
    }
  }

  const text = copy.value.nodeStates.idle(policy.value)
  return {
    'conv-root': { ...text['conv-root'], tone: 'blue' },
    'gen-9': { ...text['gen-9'], tone: 'violet' },
    'tool-a': { ...text['tool-a'], tone: 'green' },
    'tool-b': { ...text['tool-b'], tone: 'green' },
    'sub-fg': { ...text['sub-fg'], tone: 'teal' },
    'bg-anchor': { ...text['bg-anchor'], tone: 'plum', firewall: true },
    'bg-worker': { ...text['bg-worker'], tone: 'indigo' },
    'bg-reporter': { ...text['bg-reporter'], tone: 'indigo' },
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
    const text = copy.value.waterfallRows.siblingFail(isFF)
    const rows = [
      { value: 'wf-gen', ...text['wf-gen'], start: 0, duration: 920, color: 'var(--pi-violet-border)' },
      { value: 'wf-b', ...text['wf-b'], start: 80, duration: 280, color: 'var(--pi-rose-border)' },
      { value: 'wf-a', ...text['wf-a'], start: 80, duration: isFF ? 520 : 760, color: isFF ? 'var(--pi-amber-border)' : 'var(--pi-forest-border)' },
      { value: 'wf-fg', ...text['wf-fg'], start: 80, duration: isFF ? 620 : 800, color: isFF ? 'var(--pi-amber-border)' : 'var(--pi-teal-border)' },
      { value: 'wf-bg', ...text['wf-bg'], start: 0, duration: 1000, color: 'var(--pi-plum-border)' },
    ]
    return {
      items: rows.map(({ value, label, start, duration }) => ({ value, label, start, duration })),
      rows: rows.map(({ value, label, badge, color }) => ({ value, label, badge, color })),
    }
  }

  if (scenario.value === 'parent-completing') {
    const text = copy.value.waterfallRows.parentCompleting
    const rows = [
      { value: 'wf-gen', ...text['wf-gen'], start: 0, duration: 900, color: 'var(--pi-amber-border)' },
      { value: 'wf-a', ...text['wf-a'], start: 120, duration: 640, color: 'var(--pi-green-border)' },
      { value: 'wf-fg', ...text['wf-fg'], start: 120, duration: 680, color: 'var(--pi-teal-border)' },
      { value: 'wf-bg', ...text['wf-bg'], start: 0, duration: 1000, color: 'var(--pi-plum-border)' },
    ]
    return {
      items: rows.map(({ value, label, start, duration }) => ({ value, label, start, duration })),
      rows: rows.map(({ value, label, badge, color }) => ({ value, label, badge, color })),
    }
  }

  if (scenario.value === 'esc-abort') {
    const text = copy.value.waterfallRows.escAbort
    const rows = [
      { value: 'wf-p1', ...text['wf-p1'], start: 0, duration: 240, color: 'var(--pi-rose-border)' },
      { value: 'wf-fg', ...text['wf-fg'], start: 250, duration: 280, color: 'var(--pi-amber-border)' },
      { value: 'wf-ab', ...text['wf-ab'], start: 250, duration: 360, color: 'var(--pi-amber-border)' },
      { value: 'wf-gen', ...text['wf-gen'], start: 640, duration: 280, color: 'var(--pi-violet-border)' },
      { value: 'wf-bg', ...text['wf-bg'], start: 0, duration: 1000, color: 'var(--pi-forest-border)' },
    ]
    return {
      items: rows.map(({ value, label, start, duration }) => ({ value, label, start, duration })),
      rows: rows.map(({ value, label, badge, color }) => ({ value, label, badge, color })),
    }
  }

  if (scenario.value === 'orphan-abort') {
    const text = copy.value.waterfallRows.orphanAbort
    const rows = [
      { value: 'wf-blk', ...text['wf-blk'], start: 0, duration: 420, color: 'var(--pi-amber-border)' },
      { value: 'wf-orp', ...text['wf-orp'], start: 440, duration: 260, color: 'var(--pi-rose-border)' },
      { value: 'wf-gen', ...text['wf-gen'], start: 720, duration: 240, color: 'var(--pi-violet-border)' },
    ]
    return {
      items: rows.map(({ value, label, start, duration }) => ({ value, label, start, duration })),
      rows: rows.map(({ value, label, badge, color }) => ({ value, label, badge, color })),
    }
  }

  const text = copy.value.waterfallRows.idle(policy.value)
  const rows = [
    { value: 'wf-gen', ...text['wf-gen'], start: 0, duration: 850, color: 'var(--pi-violet-border)' },
    { value: 'wf-a', ...text['wf-a'], start: 100, duration: 600, color: 'var(--pi-green-border)' },
    { value: 'wf-b', ...text['wf-b'], start: 100, duration: 540, color: 'var(--pi-green-border)' },
    { value: 'wf-fg', ...text['wf-fg'], start: 100, duration: 700, color: 'var(--pi-teal-border)' },
    { value: 'wf-bg', ...text['wf-bg'], start: 0, duration: 1000, color: 'var(--pi-plum-border)' },
  ]
  return {
    items: rows.map(({ value, label, start, duration }) => ({ value, label, start, duration })),
    rows: rows.map(({ value, label, badge, color }) => ({ value, label, badge, color })),
  }
})

const getBarLabel = (item: WaterfallDataItem, _details: WaterfallBarLabelDetails) =>
  copy.value.formatBarLabel(item.label, item.start, item.start + item.duration)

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
        <span class="pi-lab-label">{{ copy.policyLabel }}</span>
        <SegmentedControl v-model:value="policy" :aria-label="copy.policyAria">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="failFast">{{ copy.policyFailFast }}</SegmentedControlItem>
          <SegmentedControlItem value="allSettled">{{ copy.policyAllSettled }}</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <span class="pi-chip" :class="scenario === 'idle' ? 'teal' : scenario === 'esc-abort' || scenario === 'orphan-abort' ? 'rose' : 'amber'">
        {{ copy.formatCurrentDrill(scenario, policy) }}
      </span>
    </div>

    <Toolbar :aria-label="copy.scenariosToolbarAria" class="pi-lab-presets">
      <ToolbarButton :data-variant="scenario === 'sibling-fail' ? 'solid' : undefined" @click="triggerScenario('sibling-fail')">
        {{ copy.btnSiblingFail }}
      </ToolbarButton>
      <ToolbarButton :data-variant="scenario === 'parent-completing' ? 'solid' : undefined" @click="triggerScenario('parent-completing')">
        {{ copy.btnParentCompleting }}
      </ToolbarButton>
      <ToolbarButton :data-variant="scenario === 'esc-abort' ? 'danger' : undefined" @click="triggerScenario('esc-abort')">
        {{ copy.btnEscAbort }}
      </ToolbarButton>
      <ToolbarButton :data-variant="scenario === 'orphan-abort' ? 'danger' : undefined" @click="triggerScenario('orphan-abort')">
        {{ copy.btnOrphanAbort }}
      </ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton @click="triggerScenario('idle')">{{ copy.btnResetTree }}</ToolbarButton>
    </Toolbar>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <h4>{{ copy.treeHeading }}</h4>
        <Tree
          v-model:value="selectedNode"
          v-model:expanded="expandedNodes"
          :items="treeItems"
          :expand-on-press="false"
          :aria-label="copy.treeAria"
        >
          <TreeItem value="conv-root">
            <TreeItemLabel :class="{ 'is-marked-node': nodeStates['conv-root'].marked }">
              <TreeItemIndicator>▸</TreeItemIndicator>
              <span>{{ copy.treeRowTitles['conv-root'] }}</span>
              <span class="pi-chip" :class="nodeStates['conv-root'].tone">{{ nodeStates['conv-root'].status }}</span>
            </TreeItemLabel>
            <TreeGroup>
              <TreeItem value="gen-9">
                <TreeItemLabel :class="{ 'is-marked-node': nodeStates['gen-9'].marked }">
                  <TreeItemIndicator>▸</TreeItemIndicator>
                  <span>{{ copy.treeRowTitles['gen-9'] }}</span>
                  <span class="pi-chip" :class="nodeStates['gen-9'].tone">{{ nodeStates['gen-9'].status }}</span>
                </TreeItemLabel>
                <TreeGroup>
                  <TreeItem value="tool-a">
                    <TreeItemLabel :class="{ 'is-marked-node': nodeStates['tool-a'].marked }">
                      <span>{{ copy.treeRowTitles['tool-a'] }}</span>
                      <span class="pi-chip" :class="nodeStates['tool-a'].tone">{{ nodeStates['tool-a'].status }}</span>
                    </TreeItemLabel>
                  </TreeItem>
                  <TreeItem value="tool-b">
                    <TreeItemLabel :class="{ 'is-marked-node': nodeStates['tool-b'].marked }">
                      <span>{{ copy.treeRowTitles['tool-b'] }}</span>
                      <span class="pi-chip" :class="nodeStates['tool-b'].tone">{{ nodeStates['tool-b'].status }}</span>
                    </TreeItemLabel>
                  </TreeItem>
                  <TreeItem value="sub-fg">
                    <TreeItemLabel :class="{ 'is-marked-node': nodeStates['sub-fg'].marked }">
                      <span>{{ copy.treeRowTitles['sub-fg'] }}</span>
                      <span class="pi-chip" :class="nodeStates['sub-fg'].tone">{{ nodeStates['sub-fg'].status }}</span>
                    </TreeItemLabel>
                  </TreeItem>
                </TreeGroup>
              </TreeItem>

              <TreeItem value="bg-anchor" class="bg-firewall-item">
                <TreeItemLabel>
                  <TreeItemIndicator>▸</TreeItemIndicator>
                  <span>{{ copy.treeRowTitles['bg-anchor'] }}</span>
                  <span class="pi-chip" :class="nodeStates['bg-anchor'].tone">{{ nodeStates['bg-anchor'].status }}</span>
                </TreeItemLabel>
                <TreeGroup>
                  <TreeItem value="bg-worker">
                    <TreeItemLabel>
                      <span>{{ copy.treeRowTitles['bg-worker'] }}</span>
                      <span class="pi-chip" :class="nodeStates['bg-worker'].tone">{{ nodeStates['bg-worker'].status }}</span>
                    </TreeItemLabel>
                  </TreeItem>
                  <TreeItem value="bg-reporter">
                    <TreeItemLabel>
                      <span>{{ copy.treeRowTitles['bg-reporter'] }}</span>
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
        <h4>{{ copy.detailsHeading }}</h4>
        <div class="phase-steps">
          <div class="phase-box" :class="{ 'is-lit': scenario === 'esc-abort' || (scenario === 'sibling-fail' && policy === 'failFast') }">
            <span class="pi-chip rose">{{ copy.phase1Chip }}</span>
            <p>{{ copy.phase1BeforeCode }}<code>background: true</code>{{ copy.phase1AfterCode }}</p>
          </div>
          <div class="phase-box" :class="{ 'is-lit': scenario === 'esc-abort' }">
            <span class="pi-chip amber">{{ copy.phase2Chip }}</span>
            <p>{{ copy.phase2BeforeCode }}<code>terminal</code>{{ copy.phase2AfterCode }}</p>
          </div>
        </div>

        <div class="selected-node-inspector">
          <span class="pi-lab-label">{{ copy.formatSelectedNode(currentSelectedId) }}</span>
          <p class="inspector-text">{{ nodeStates[currentSelectedId].detail }}</p>
        </div>

        <div v-if="scenario === 'parent-completing'" class="completing-probe-box">
          <Button
            data-variant="danger"
            @click="completingSpawnAttempted = !completingSpawnAttempted"
          >
            {{ completingSpawnAttempted ? copy.btnUndoSpawnAttempt : copy.btnTryCompletingSpawn }}
          </Button>
          <p v-if="completingSpawnAttempted" class="completing-error-text">
            <strong>{{ copy.completingErrorLead }}</strong><code>Error: Task owner 9 is completing</code><br />
            {{ copy.completingErrorBeforeCompleting }}<code>completing</code>{{ copy.completingErrorBetweenCodes }}<code>terminal</code>{{ copy.completingErrorAfterTerminal }}
          </p>
        </div>
      </section>
    </div>

    <div class="pi-lab-card abort-wave-card">
      <h4>{{ copy.waterfallHeading }}</h4>
      <Waterfall
        :aria-label="copy.waterfallAria"
        :items="waterfallSpec.items"
        :range="[0, 1000]"
        :get-bar-label="getBarLabel"
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>{{ copy.colTaskStage }}</WaterfallColumnHeader>
          <WaterfallColumnHeader>{{ copy.colTransition }}</WaterfallColumnHeader>
          <WaterfallColumnHeader :aria-label="copy.colTimelineAria">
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
        <strong>{{ copy.invariantOrphan.title }}</strong>{{ copy.invariantOrphan.beforeBlocked }}<code>blocked</code>{{ copy.invariantOrphan.betweenBlockedAndJson }}<code>{ status: "orphaned", reason: "missing_task" }</code>{{ copy.invariantOrphan.betweenJsonAndStrong }}<strong>{{ copy.invariantOrphan.strongNoCleanup }}</strong>{{ copy.invariantOrphan.afterStrong }}
      </template>
      <template v-else-if="scenario === 'esc-abort'">
        <strong>{{ copy.invariantEsc.title }}</strong>{{ copy.invariantEsc.beforeBgCode }}<code>background: true</code>{{ copy.invariantEsc.betweenBgAndWait }}<code>waitForIdle()</code>{{ copy.invariantEsc.betweenWaitAndAbort }}<code>abort(ctx, { background: true })</code>{{ copy.invariantEsc.afterAbort }}
      </template>
      <template v-else-if="scenario === 'parent-completing'">
        <strong>{{ copy.invariantCompleting.title }}</strong>{{ copy.invariantCompleting.beforeCode }}<code>completing</code>{{ copy.invariantCompleting.afterCode }}
      </template>
      <template v-else-if="scenario === 'sibling-fail'">
        <strong>{{ copy.formatSiblingInvariantTitle(policy) }}</strong>{{
          policy === 'failFast'
            ? copy.invariantSiblingFailFast
            : copy.invariantSiblingAllSettled
        }}
      </template>
      <template v-else>
        <strong>{{ copy.invariantIdle.title }}</strong>{{ copy.invariantIdle.beforeCode }}<code>terminal</code>{{ copy.invariantIdle.afterCode }}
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
