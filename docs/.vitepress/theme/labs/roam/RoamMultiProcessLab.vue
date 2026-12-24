<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/vue/tabs'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  ROAM_MULTI_PROCESS_LAB_COPY,
  type BoundaryTab,
  type ChordLogPayload,
  type ResizeOwner,
  type WidgetLogPayload,
} from './RoamMultiProcessLab.i18n'

type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

interface LogRow<TPayload> {
  readonly id: number
  readonly badge: string
  readonly tone: Tone
  readonly payload: TPayload
}

const copy = useLocalizedCopy(ROAM_MULTI_PROCESS_LAB_COPY)

const activeTab = ref<BoundaryTab>('chord')
let seqCounter = 10

const K_WINDOW = 2
const deltaRev = ref<number>(1)
const inFlightStates = ref<Array<{ id: number; label: string }>>([
  { id: 1, label: 'state#1 (token Δ1)' },
])
const pendingOps = ref<string[]>([])
const chordLog = ref<LogRow<ChordLogPayload>[]>([
  {
    id: 1,
    badge: 'INIT',
    tone: 'teal',
    payload: { kind: 'init' },
  },
])

function pushChordLog(badge: string, tone: Tone, payload: ChordLogPayload) {
  chordLog.value = [{ id: seqCounter++, badge, tone, payload }, ...chordLog.value].slice(0, 6)
}

function emitStateDelta() {
  deltaRev.value += 1
  const rev = deltaRev.value
  const label = `state#${rev} (token Δ${rev})`
  if (inFlightStates.value.length < K_WINDOW) {
    inFlightStates.value = [...inFlightStates.value, { id: rev, label }]
    pushChordLog('WIRE', 'blue', {
      kind: 'wire',
      label,
      inFlightCount: inFlightStates.value.length,
      windowSize: K_WINDOW,
    })
  } else {
    pendingOps.value = [...pendingOps.value, `Δ${rev}`]
    pushChordLog('FOLD', 'amber', {
      kind: 'fold',
      label,
      pendingCount: pendingOps.value.length,
    })
  }
}

function invokeRpcCall() {
  const callId = seqCounter++
  if (pendingOps.value.length > 0) {
    const flushed = pendingOps.value.join('+')
    pendingOps.value = []
    pushChordLog('BYPASS', 'indigo', {
      kind: 'bypass',
      callId,
      flushed,
    })
  } else {
    pushChordLog('RESULT', 'forest', {
      kind: 'result',
      callId,
    })
  }
}

function ackOldestState() {
  if (inFlightStates.value.length === 0) {
    pushChordLog('IDLE', 'gray', { kind: 'idle' })
    return
  }
  const [acked, ...rest] = inFlightStates.value
  inFlightStates.value = rest
  if (pendingOps.value.length > 0) {
    const merged = pendingOps.value.join('+')
    pendingOps.value = []
    const nextId = seqCounter++
    inFlightStates.value = [...inFlightStates.value, { id: nextId, label: `state(merged ${merged})` }]
    pushChordLog('ACK→FLUSH', 'teal', {
      kind: 'ack-flush',
      ackedLabel: acked.label,
      merged,
    })
  } else {
    pushChordLog('ACK', 'teal', {
      kind: 'ack',
      ackedLabel: acked.label,
      inFlightCount: inFlightStates.value.length,
      windowSize: K_WINDOW,
    })
  }
}

function resetChord() {
  deltaRev.value = 1
  inFlightStates.value = [{ id: 1, label: 'state#1 (token Δ1)' }]
  pendingOps.value = []
  chordLog.value = [
    {
      id: seqCounter++,
      badge: 'RESET',
      tone: 'teal',
      payload: { kind: 'reset' },
    },
  ]
}

const widgetFlightRev = ref<number>(1)
const widgetInFlight = ref<number>(0)
const widgetSentCount = ref<number>(0)
const widgetBlockedCount = ref<number>(0)
const widgetLog = ref<LogRow<WidgetLogPayload>[]>([
  {
    id: 2,
    badge: 'CSP',
    tone: 'violet',
    payload: { kind: 'csp' },
  },
])

function pushWidgetLog(badge: string, tone: Tone, payload: WidgetLogPayload) {
  widgetLog.value = [{ id: seqCounter++, badge, tone, payload }, ...widgetLog.value].slice(0, 6)
}

function mutateWidgetState() {
  widgetFlightRev.value += 1
  widgetInFlight.value += 1
  const rev = widgetFlightRev.value
  pushWidgetLog('DELTA', 'blue', {
    kind: 'delta',
    rev,
    inFlight: widgetInFlight.value,
  })
}

function callPiSend() {
  widgetSentCount.value += 1
  pushWidgetLog('PI.SEND', 'forest', {
    kind: 'pi-send',
    count: widgetSentCount.value,
  })
}

function probeLocalStorage() {
  widgetBlockedCount.value += 1
  pushWidgetLog('BLOCKED', 'rose', { kind: 'blocked' })
}

function resetWidget() {
  widgetFlightRev.value = 1
  widgetInFlight.value = 0
  widgetSentCount.value = 0
  widgetBlockedCount.value = 0
  widgetLog.value = [
    {
      id: seqCounter++,
      badge: 'RESET',
      tone: 'violet',
      payload: { kind: 'reset' },
    },
  ]
}

const workerKilled = ref<boolean>(false)
const serverRestarting = ref<boolean>(false)
const downgradedToRead = ref<boolean>(false)
const resizeOwner = ref<ResizeOwner>('tab-a')

function onResizeOwnerChange(v: string | null) {
  if (v === 'tab-a' || v === 'tab-b') resizeOwner.value = v
}

function onTabChange(v: string | null) {
  if (v === 'chord' || v === 'widget' || v === 'terminal') activeTab.value = v
}

const terminalView = computed(() => {
  const c = copy.value
  const ptyColsRows = resizeOwner.value === 'tab-a' ? '120 × 36' : '80 × 24'
  const wsState = serverRestarting.value
    ? { label: c.wsStateRestarting, tone: 'amber' as Tone }
    : downgradedToRead.value
      ? { label: c.wsStateDowngraded, tone: 'rose' as Tone }
      : { label: c.wsStateConnected, tone: 'forest' as Tone }

  const ownerName = resizeOwner.value === 'tab-a' ? c.tabAName : c.tabBName
  const inputMode = downgradedToRead.value
    ? c.inputModeWatchOnly
    : c.inputModeInteractive(ownerName, ptyColsRows)

  return { ptyColsRows, wsState, inputMode }
})

const topologyNodes = computed(() => {
  const c = copy.value
  const tab = activeTab.value
  return [
    {
      id: 'browser',
      title: c.topoBrowserTitle,
      chip:
        tab === 'chord'
          ? c.topoBrowserChipChord(inFlightStates.value.length, K_WINDOW)
          : tab === 'widget'
            ? c.topoBrowserChipWidget
            : downgradedToRead.value
              ? c.topoBrowserChipTerminalWatch
              : c.topoBrowserChipTerminalUse,
      tone: (tab === 'widget' && widgetBlockedCount.value > 0
        ? 'violet'
        : downgradedToRead.value && tab === 'terminal'
          ? 'amber'
          : 'blue') as Tone,
      desc: c.topoBrowserDesc[tab],
    },
    {
      id: 'server',
      title: c.topoServerTitle,
      chip:
        tab === 'terminal' && serverRestarting.value
          ? c.topoServerChipRestarting
          : tab === 'chord'
            ? c.topoServerChipChord
            : tab === 'terminal'
              ? c.topoServerChipTerminal
              : c.topoServerChipWidget,
      tone: (tab === 'terminal' && serverRestarting.value ? 'rose' : 'teal') as Tone,
      desc: c.topoServerDesc[tab],
    },
    {
      id: 'worker',
      title: c.topoWorkerTitle,
      chip:
        tab === 'terminal' && workerKilled.value
          ? c.topoWorkerChipKilled
          : tab === 'chord'
            ? c.topoWorkerChipChord(pendingOps.value.length)
            : c.topoWorkerChipRunning,
      tone: (tab === 'terminal' && workerKilled.value ? 'rose' : 'indigo') as Tone,
      desc:
        tab === 'chord'
          ? c.topoWorkerDescChord
          : tab === 'terminal' && workerKilled.value
            ? c.topoWorkerDescKilled
            : c.topoWorkerDescDefault,
    },
    {
      id: 'pienv',
      title: c.topoPiEnvTitle,
      chip: c.topoPiEnvChip,
      tone: 'forest' as Tone,
      desc: c.topoPiEnvDesc,
    },
  ]
})

const currentInvariant = computed(() => {
  const c = copy.value
  if (activeTab.value === 'chord') {
    if (pendingOps.value.length > 0) {
      return {
        tone: 'amber' as const,
        text: c.invariantChordFolded(pendingOps.value.length),
      }
    }
    return {
      tone: 'teal' as const,
      text: c.invariantChordDefault,
    }
  }
  if (activeTab.value === 'widget') {
    if (widgetBlockedCount.value > 0) {
      return {
        tone: 'rose' as const,
        text: c.invariantWidgetBlocked,
      }
    }
    return {
      tone: 'teal' as const,
      text: c.invariantWidgetDefault,
    }
  }
  if (downgradedToRead.value) {
    return {
      tone: 'rose' as const,
      text: c.invariantTerminalDowngraded,
    }
  }
  if (workerKilled.value || serverRestarting.value) {
    return {
      tone: 'amber' as const,
      text: c.invariantTerminalFaultSurvived,
    }
  }
  return {
    tone: 'teal' as const,
    text: c.invariantTerminalDefault,
  }
})
</script>

<template>
  <div class="pi-lab roam-mp-lab">
    <section class="pi-lab-card" :aria-label="copy.topologyAria">
      <div class="card-head">
        <h4>{{ copy.topologyHeading }}</h4>
        <span class="pi-chip blue">
          {{ copy.channelChip[activeTab] }}
        </span>
      </div>

      <div class="topo-grid">
        <div
          v-for="node in topologyNodes"
          :key="node.id"
          class="topo-node"
          :class="{ 'is-down': node.tone === 'rose' }"
        >
          <strong>{{ node.title }}</strong>
          <span class="pi-chip" :class="node.tone">{{ node.chip }}</span>
          <p>{{ node.desc }}</p>
        </div>
      </div>
    </section>

    <Tabs :value="activeTab" @value-change="onTabChange">
      <TabsList :aria-label="copy.tabsAria">
        <TabsTab value="chord">{{ copy.tabChord }}</TabsTab>
        <TabsTab value="widget">{{ copy.tabWidget }}</TabsTab>
        <TabsTab value="terminal">{{ copy.tabTerminal }}</TabsTab>
      </TabsList>

      <TabsPanel value="chord">
        <div class="pi-lab">
          <Toolbar :aria-label="copy.chordToolbarAria" class="pi-lab-controls">
            <ToolbarButton data-variant="solid" @click="emitStateDelta">
              {{ copy.btnEmitDelta }}
            </ToolbarButton>
            <ToolbarButton @click="invokeRpcCall">{{ copy.btnInvokeRpc }}</ToolbarButton>
            <ToolbarButton :disabled="inFlightStates.length === 0" @click="ackOldestState">
              {{ copy.btnAckOldest }}
            </ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton @click="resetChord">{{ copy.btnResetChord }}</ToolbarButton>
          </Toolbar>

          <div class="pi-lab-grid-2">
            <section class="pi-lab-card">
              <div class="card-head">
                <h4>{{ copy.chordWindowHeading(K_WINDOW) }}</h4>
                <span class="pi-chip" :class="inFlightStates.length >= K_WINDOW ? 'amber' : 'teal'">
                  {{ copy.chordInFlightChip(inFlightStates.length, K_WINDOW) }}
                </span>
              </div>
              <div class="slot-row">
                <div
                  v-for="slotIdx in K_WINDOW"
                  :key="slotIdx"
                  class="window-slot"
                  :class="{ 'is-filled': Boolean(inFlightStates[slotIdx - 1]) }"
                >
                  <span class="pi-lab-label">{{ copy.chordSlotLabel(slotIdx) }}</span>
                  <span
                    class="pi-chip"
                    :class="inFlightStates[slotIdx - 1] ? 'blue' : 'gray'"
                  >
                    {{ inFlightStates[slotIdx - 1]?.label ?? copy.chordSlotEmpty }}
                  </span>
                </div>
              </div>
              <div class="pending-box">
                <span class="pi-lab-label">{{ copy.pendingOpsLabel }}</span>
                <div class="chip-wrap">
                  <span v-for="op in pendingOps" :key="op" class="pi-chip amber">{{ op }}</span>
                  <span v-if="pendingOps.length === 0" class="muted-hint">{{ copy.pendingOpsEmpty }}</span>
                </div>
              </div>
            </section>

            <section class="pi-lab-card" aria-live="polite">
              <h4>{{ copy.chordLogHeading }}</h4>
              <ul class="event-log">
                <li v-for="row in chordLog" :key="row.id" class="event-row">
                  <span class="pi-chip" :class="row.tone">{{ row.badge }}</span>
                  <span>{{ copy.formatChordLog(row.payload) }}</span>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </TabsPanel>

      <TabsPanel value="widget">
        <div class="pi-lab">
          <Toolbar :aria-label="copy.widgetToolbarAria" class="pi-lab-controls">
            <ToolbarButton data-variant="solid" @click="mutateWidgetState">
              {{ copy.btnMutateWidgetState }}
            </ToolbarButton>
            <ToolbarButton @click="callPiSend">{{ copy.btnCallPiSend }}</ToolbarButton>
            <ToolbarButton data-variant="danger" @click="probeLocalStorage">
              {{ copy.btnProbeLocalStorage }}
            </ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton @click="resetWidget">{{ copy.btnResetWidget }}</ToolbarButton>
          </Toolbar>

          <div class="pi-lab-grid-2">
            <section class="pi-lab-card">
              <div class="card-head">
                <h4>{{ copy.widgetCardHeading }}</h4>
                <span class="pi-chip violet">origin: "null"</span>
              </div>
              <pre class="pi-code-mini">{{ copy.widgetIframeSnippet }}</pre>
              <div class="widget-stats">
                <span class="pi-chip blue">{{ copy.widgetStatFlightRev(widgetFlightRev) }}</span>
                <span class="pi-chip forest">{{ copy.widgetStatPiSend(widgetSentCount) }}</span>
                <span class="pi-chip" :class="widgetBlockedCount > 0 ? 'rose' : 'gray'">
                  {{ copy.widgetStatBlocked(widgetBlockedCount) }}
                </span>
              </div>
            </section>

            <section class="pi-lab-card" aria-live="polite">
              <h4>{{ copy.widgetLogHeading }}</h4>
              <ul class="event-log">
                <li v-for="row in widgetLog" :key="row.id" class="event-row">
                  <span class="pi-chip" :class="row.tone">{{ row.badge }}</span>
                  <span>{{ copy.formatWidgetLog(row.payload) }}</span>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </TabsPanel>

      <TabsPanel value="terminal">
        <div class="pi-lab">
          <div class="pi-lab-controls term-controls">
            <label class="pi-field-inline">
              <Switch
                :checked="workerKilled"
                :aria-label="copy.switchKillWorkerAria"
                @checked-change="(v: boolean) => (workerKilled = v)"
              >
                <SwitchThumb />
              </Switch>
              <span>{{ copy.switchKillWorkerLabel }}</span>
            </label>

            <label class="pi-field-inline">
              <Switch
                :checked="serverRestarting"
                :aria-label="copy.switchRestartServerAria"
                @checked-change="(v: boolean) => (serverRestarting = v)"
              >
                <SwitchThumb />
              </Switch>
              <span>{{ copy.switchRestartServerLabel }}</span>
            </label>

            <label class="pi-field-inline">
              <Switch
                :checked="downgradedToRead"
                :aria-label="copy.switchDowngradeAria"
                @checked-change="(v: boolean) => (downgradedToRead = v)"
              >
                <SwitchThumb />
              </Switch>
              <span>{{ copy.switchDowngradeBefore }}<code>Use</code>{{ copy.switchDowngradeMiddle }}<code>Read</code>{{ copy.switchDowngradeAfter }}</span>
            </label>

            <div class="resize-owner-wrap">
              <span class="pi-lab-label">{{ copy.resizeOwnerLabel }}</span>
              <SegmentedControl
                :value="resizeOwner"
                :aria-label="copy.resizeOwnerAria"
                @value-change="onResizeOwnerChange"
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="tab-a">{{ copy.resizeOwnerTabA }}</SegmentedControlItem>
                <SegmentedControlItem value="tab-b">{{ copy.resizeOwnerTabB }}</SegmentedControlItem>
              </SegmentedControl>
            </div>
          </div>

          <div class="pi-lab-grid-2">
            <section class="pi-lab-card">
              <div class="card-head">
                <h4>{{ copy.ptyCardHeading }}</h4>
                <span class="pi-chip forest">{{ copy.ptyAliveChip }}</span>
              </div>
              <pre class="pi-code-mini">$ cargo test --workspace
running 142 tests ... ok ({{ copy.ptyRunningUninterrupted }})
geometry: {{ terminalView.ptyColsRows }} (owner: {{ downgradedToRead ? copy.ptyOwnerReadOnlyFrozen : resizeOwner }})</pre>
              <p class="term-note">
                {{ copy.termNoteBefore }}<code>pi-env</code>{{ copy.termNoteAfter }}
              </p>
            </section>

            <section class="pi-lab-card" aria-live="polite">
              <div class="card-head">
                <h4>{{ copy.attachCardHeading }}</h4>
                <span class="pi-chip" :class="terminalView.wsState.tone">
                  {{ downgradedToRead ? 'CLOSE_ACCESS → watch-only' : serverRestarting ? 'RECONNECTING' : 'ATTACHED' }}
                </span>
              </div>
              <div class="term-kv">
                <div>
                  <span class="pi-lab-label">{{ copy.wsRouteLabel }}</span>
                  <p>{{ terminalView.wsState.label }}</p>
                </div>
                <div>
                  <span class="pi-lab-label">{{ copy.inputResizeLabel }}</span>
                  <p>{{ terminalView.inputMode }}</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </TabsPanel>
    </Tabs>

    <motion.div
      :key="`${activeTab}-${pendingOps.length}-${widgetBlockedCount}-${workerKilled}-${serverRestarting}-${downgradedToRead}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${currentInvariant.tone}`"
      aria-live="polite"
    >
      <strong>{{ copy.invariantPrefix }}</strong>{{ currentInvariant.text }}
    </motion.div>
  </div>
</template>

<style scoped>
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.card-head h4 {
  margin: 0;
}

.topo-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.topo-node {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.topo-node.is-down {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.topo-node strong {
  font: 600 12.5px/1.3 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}

.topo-node p {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ui-muted-foreground);
}

.slot-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 10px;
}

.window-slot {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 7px 9px;
  border: 1px dashed var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.window-slot.is-filled {
  border-style: solid;
  border-color: var(--pi-blue-border);
  background: var(--pi-blue-bg);
}

.pending-box {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
}

.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}

.muted-hint {
  font-size: 12px;
  color: var(--ui-muted-foreground);
}

.event-log {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.event-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ui-foreground);
}

.widget-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.term-controls {
  justify-content: space-between;
}

.resize-owner-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.term-note {
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}

.term-kv {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.term-kv p {
  margin: 2px 0 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--ui-foreground);
}

@media (max-width: 880px) {
  .topo-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .topo-grid,
  .slot-row {
    grid-template-columns: 1fr;
  }
}
</style>
