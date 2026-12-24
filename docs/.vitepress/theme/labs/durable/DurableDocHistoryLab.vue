<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from '@ui-sdk/vue/slider'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  DURABLE_DOC_HISTORY_COPY,
  type CheckpointPolicy,
  type ForkPolicy,
  type HistoryPolicy,
} from './DurableDocHistoryLab.i18n'

interface RevisionRow {
  seq: number
  entryLabel: string
  kind: 'base' | 'delta'
  version: 1 | 2
  content: string
  pruned: boolean
  isMigrationWrite?: boolean
  reason: string
}

const copy = useLocalizedCopy(DURABLE_DOC_HISTORY_COPY)

const history = ref<HistoryPolicy>('rewindable')
const fork = ref<ForkPolicy>('asOf')
const checkpoint = ref<CheckpointPolicy>('every2')
const migratedV2 = ref<boolean>(false)
const cursorSeq = ref<number>(4)
const showCompilerNotice = ref<boolean>(false)

watch(history, (next) => {
  if (next === 'latest' && fork.value === 'asOf') {
    fork.value = 'current'
    showCompilerNotice.value = true
  } else {
    showCompilerNotice.value = false
  }
})

const compilerNotice = computed(() => (showCompilerNotice.value ? copy.value.compilerNotice : ''))

function formatValue(items: readonly string[], asV2: boolean): string {
  if (asV2) {
    return JSON.stringify({ items: items.map((text) => ({ text, done: false })) })
  }
  return JSON.stringify({ items })
}

const revisions = computed<RevisionRow[]>(() => {
  const c = copy.value
  const rows: RevisionRow[] = []
  let deltasSinceBase = 0

  for (const pt of c.historyPoints) {
    if (pt.seq === 1) continue
    let kind: 'base' | 'delta' = 'delta'
    let reason = ''

    if (pt.seq === 2) {
      kind = 'base'
      deltasSinceBase = 0
      reason = c.reasonFirstBase
    } else if (checkpoint.value === 'every2' && deltasSinceBase >= 2) {
      kind = 'base'
      deltasSinceBase = 0
      reason = c.reasonCheckpointEvery2
    } else if (checkpoint.value === 'idle' && pt.seq === 6) {
      kind = 'base'
      deltasSinceBase = 0
      reason = c.reasonCheckpointIdle
    } else {
      kind = 'delta'
      deltasSinceBase += 1
      reason = c.formatReasonChordDelta(deltasSinceBase - 1)
    }

    rows.push({
      seq: pt.seq,
      entryLabel: pt.entryLabel,
      kind,
      version: 1,
      content: kind === 'base' ? formatValue(pt.items, false) : pt.deltaOp,
      pruned: false,
      reason,
    })
  }

  if (migratedV2.value) {
    const latestItems = c.historyPoints[5].items
    rows.push({
      seq: 8,
      entryLabel: c.v2FirstWriteLabel,
      kind: 'base',
      version: 2,
      content: formatValue(latestItems, true),
      pruned: false,
      isMigrationWrite: true,
      reason: c.reasonMigrationV2Base,
    })
  }

  if (history.value === 'latest') {
    let lastBaseIndex = -1
    rows.forEach((r, idx) => {
      if (r.kind === 'base') lastBaseIndex = idx
    })
    return rows.map((r, idx) => ({
      ...r,
      pruned: idx < lastBaseIndex,
    }))
  }

  return rows
})

const retainedCount = computed(() => revisions.value.filter((r) => !r.pruned).length)
const prunedCount = computed(() => revisions.value.filter((r) => r.pruned).length)
const currentPoint = computed(() => copy.value.historyPoints[cursorSeq.value - 1] ?? copy.value.historyPoints[3])

const snapshotAsOfView = computed(() => {
  const c = copy.value
  if (cursorSeq.value === 1) {
    return {
      ok: true,
      undefinedDoc: true,
      tone: 'gray' as const,
      pathLabel: c.snapshotNotCreatedPath,
      hops: [] as RevisionRow[],
      replaySeqs: new Set<number>(),
      valueText: 'undefined',
    }
  }

  if (history.value === 'latest') {
    return {
      ok: false,
      undefinedDoc: false,
      tone: 'rose' as const,
      pathLabel: 'Error: Document 5 does not retain historical content',
      hops: [] as RevisionRow[],
      replaySeqs: new Set<number>(),
      valueText: c.snapshotLatestErrorDetail,
    }
  }

  const upToCursor = revisions.value.filter((r) => !r.isMigrationWrite && r.seq <= cursorSeq.value)
  let baseIdx = 0
  upToCursor.forEach((r, idx) => {
    if (r.kind === 'base') baseIdx = idx
  })
  const hops = upToCursor.slice(baseIdx)
  const pathText = hops.map((h) => `${h.kind} ${h.seq}`).join(' + ')

  return {
    ok: true,
    undefinedDoc: false,
    tone: 'teal' as const,
    pathLabel: migratedV2.value
      ? c.formatReplayPathMigrated(pathText)
      : c.formatReplayPath(pathText, hops.length),
    hops,
    replaySeqs: new Set<number>(hops.map((h) => h.seq)),
    valueText: formatValue(currentPoint.value.items, migratedV2.value),
  }
})

const forkChildView = computed(() => {
  const c = copy.value
  if (fork.value === 'initial') {
    return {
      tone: 'gray' as const,
      docId: c.forkInitialDocId,
      versionNote: c.forkNoRowsCopied,
      valueText: c.forkInitialValueText,
      ruleNote: c.forkInitialRuleNote,
    }
  }

  if (fork.value === 'current') {
    const latestItems = c.historyPoints[5].items
    return {
      tone: 'blue' as const,
      docId: c.forkCurrentDocId,
      versionNote: c.formatKeepStoredVersion(migratedV2.value ? 2 : 1),
      valueText: formatValue(latestItems, migratedV2.value),
      ruleNote: c.forkCurrentRuleNote,
    }
  }

  if (cursorSeq.value === 1) {
    return {
      tone: 'gray' as const,
      docId: c.forkAsOfMissingDocId,
      versionNote: c.forkNoRowsCopied,
      valueText: c.forkAsOfMissingValueText,
      ruleNote: c.forkAsOfMissingRuleNote,
    }
  }

  return {
    tone: 'indigo' as const,
    docId: c.forkAsOfDocId,
    versionNote: c.forkAsOfVersionNote,
    valueText: formatValue(currentPoint.value.items, false),
    ruleNote: c.formatForkAsOfRuleNote(currentPoint.value.entryLabel, cursorSeq.value),
  }
})

const semanticsBadge = computed(() => {
  const badges = copy.value.semanticsBadges
  if (history.value === 'latest' && fork.value === 'current') return badges.latestCurrent
  if (history.value === 'latest' && fork.value === 'initial') return badges.latestInitial
  if (history.value === 'rewindable' && fork.value === 'asOf') return badges.rewindableAsOf
  if (history.value === 'rewindable' && fork.value === 'current') return badges.rewindableCurrent
  return badges.rewindableInitial
})
</script>

<template>
  <div class="pi-lab durable-doc-lab">
    <div class="pi-lab-controls doc-config-bar">
      <div class="doc-ctrl-group">
        <span class="pi-lab-label">{{ copy.historyPolicyLabel }}</span>
        <SegmentedControl v-model:value="history" :aria-label="copy.historyPolicyAria">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="latest">{{ copy.historyLatest }}</SegmentedControlItem>
          <SegmentedControlItem value="rewindable">{{ copy.historyRewindable }}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="doc-ctrl-group">
        <span class="pi-lab-label">{{ copy.forkPolicyLabel }}</span>
        <SegmentedControl v-model:value="fork" :aria-label="copy.forkPolicyAria">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="initial">initial</SegmentedControlItem>
          <SegmentedControlItem value="current">current</SegmentedControlItem>
          <SegmentedControlItem value="asOf" :disabled="history === 'latest'">asOf</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="doc-ctrl-group">
        <span class="pi-lab-label">{{ copy.checkpointPolicyLabel }}</span>
        <SegmentedControl v-model:value="checkpoint" :aria-label="copy.checkpointPolicyAria">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="off">{{ copy.checkpointOff }}</SegmentedControlItem>
          <SegmentedControlItem value="every2">{{ copy.checkpointEvery2 }}</SegmentedControlItem>
          <SegmentedControlItem value="idle">{{ copy.checkpointIdle }}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <label class="pi-field-inline doc-migrate-switch">
        <Switch v-model:checked="migratedV2" :aria-label="copy.migrateSwitchLabel">
          <SwitchThumb />
        </Switch>
        <span>{{ copy.migrateSwitchLabel }}</span>
      </label>
    </div>

    <div class="pi-lab-controls doc-cursor-bar">
      <div class="doc-slider-wrap">
        <div class="doc-slider-head">
          <span class="pi-lab-label">{{ copy.cursorLabel }}</span>
          <span class="pi-chip indigo">{{ semanticsBadge }}</span>
        </div>
        <Slider
          v-model:value="cursorSeq"
          :min="1"
          :max="6"
          :step="1"
          :format="copy.formatCursorSeq"
          :aria-label="copy.cursorSliderAria"
        >
          <div class="doc-slider-row">
            <SliderControl class="doc-slider-control">
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb :aria-label="copy.cursorThumbAria" />
              </SliderTrack>
            </SliderControl>
            <SliderValue />
          </div>
        </Slider>
      </div>
    </div>

    <div v-if="compilerNotice" class="pi-lab-invariant tone-amber">
      {{ compilerNotice }}
    </div>

    <div v-if="checkpoint === 'off'" class="pi-lab-invariant tone-amber">
      <strong>{{ copy.noCheckpointTitle }}</strong>{{ copy.noCheckpointBeforeCode }}<code>checkpointWhen</code>{{ copy.noCheckpointAfterCode }}
    </div>

    <section class="pi-lab-card">
      <div class="doc-card-head">
        <h4>{{ copy.formatRevisionsTableHeading(history === 'rewindable') }}</h4>
        <div class="doc-stat-chips">
          <span class="pi-chip teal">{{ copy.formatRetainedChip(retainedCount) }}</span>
          <span v-if="prunedCount > 0" class="pi-chip rose">{{ copy.formatPrunedChip(prunedCount) }}</span>
          <span v-if="migratedV2" class="pi-chip violet">{{ copy.v2WrittenChip }}</span>
        </div>
      </div>

      <div class="rev-table-wrap">
        <div class="rev-grid" role="list" :aria-label="copy.revisionsListAria">
          <div class="rev-row rev-head" aria-hidden="true">
            <span>seq</span>
            <span>kind</span>
            <span>ver</span>
            <span>{{ copy.colContent }}</span>
            <span>{{ copy.colStatus }}</span>
          </div>
          <div
            v-for="row in revisions"
            :key="`${row.seq}-${row.version}`"
            class="rev-row"
            role="listitem"
            :class="{
              'is-pruned': row.pruned,
              'is-cursor': row.seq === cursorSeq,
              'is-replay-hop': snapshotAsOfView.replaySeqs.has(row.seq),
            }"
          >
            <div>
              <strong>{{ row.seq }}</strong>
              <div class="rev-sub">{{ row.entryLabel }}</div>
            </div>
            <div>
              <span class="pi-chip" :class="row.kind === 'base' ? 'blue' : 'amber'">{{ row.kind }}</span>
            </div>
            <div>
              <span class="pi-chip" :class="row.version === 2 ? 'violet' : 'gray'">v{{ row.version }}</span>
            </div>
            <div>
              <code class="rev-json">{{ row.content }}</code>
              <div class="rev-sub">{{ row.reason }}</div>
            </div>
            <div>
              <span class="pi-chip" :class="row.pruned ? 'rose' : 'forest'">
                {{ row.pruned ? copy.statusPruned : copy.statusRetained }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" aria-live="polite">
        <div class="doc-card-head">
          <h4>{{ copy.formatSnapshotHeading(currentPoint.entryLabel) }}</h4>
          <span class="pi-chip" :class="snapshotAsOfView.tone">
            {{
              snapshotAsOfView.ok
                ? snapshotAsOfView.undefinedDoc
                  ? 'undefined'
                  : copy.formatHopsBadge(snapshotAsOfView.hops.length)
                : copy.throwsErrorBadge
            }}
          </span>
        </div>
        <p class="doc-path-line" :class="{ 'is-error': !snapshotAsOfView.ok }">
          {{ snapshotAsOfView.pathLabel }}
        </p>
        <pre class="pi-code-mini">{{ snapshotAsOfView.valueText }}</pre>
      </section>

      <section class="pi-lab-card" aria-live="polite">
        <div class="doc-card-head">
          <h4>{{ copy.formatForkChildHeading(cursorSeq) }}</h4>
          <span class="pi-chip" :class="forkChildView.tone">{{ forkChildView.docId }}</span>
        </div>
        <p class="doc-sub-note">{{ forkChildView.versionNote }}</p>
        <pre class="pi-code-mini">{{ forkChildView.valueText }}</pre>
        <p class="doc-rule-note">{{ forkChildView.ruleNote }}</p>
      </section>
    </div>

    <div class="pi-lab-invariant tone-teal">
      <strong>{{ copy.invariant.title }}</strong><code>kind</code>{{ copy.invariant.sep }}<code>scope</code>{{ copy.invariant.sep }}<code>history</code>{{ copy.invariant.sepLast }}<code>fork</code>{{ copy.invariant.part1 }}<code>does not match the supplied definition semantics</code>{{ copy.invariant.part2 }}<code>version</code>{{ copy.invariant.part3 }}<code>migrate()</code>{{ copy.invariant.part4 }}<code>snapshot()</code>{{ copy.invariant.part5 }}<code>base</code>{{ copy.invariant.part6 }}<code>has newer version 2 than 1</code>{{ copy.invariant.part7 }}
    </div>
  </div>
</template>

<style scoped>
.doc-config-bar {
  align-items: flex-end;
  gap: 10px 14px;
}

.doc-ctrl-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.doc-migrate-switch {
  padding: 5px 10px;
  border: 1px solid var(--pi-violet-border);
  border-radius: var(--ui-radius);
  background: var(--pi-violet-bg);
  color: var(--pi-violet-ink);
  font-weight: 600;
}

.doc-cursor-bar {
  display: block;
}

.doc-slider-wrap {
  width: 100%;
}

.doc-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.doc-slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.doc-slider-control {
  flex: 1 1 auto;
}

.doc-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.doc-card-head h4 {
  margin: 0;
}

.doc-stat-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.rev-table-wrap {
  overflow-x: auto;
}

.rev-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.rev-table th,
.rev-table td {
  padding: 6px 8px;
  border-bottom: 1px solid var(--ui-border);
  text-align: left;
  vertical-align: top;
}

.rev-grid {
  display: flex;
  flex-direction: column;
  min-width: 560px;
  font-size: 12px;
}

.rev-row {
  display: grid;
  grid-template-columns: 64px 66px 52px minmax(0, 1fr) 86px;
  gap: 8px;
  align-items: start;
  padding: 7px 8px;
  border-bottom: 1px solid var(--ui-border);
}

.rev-row.rev-head {
  font: 600 11px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
  background: var(--ui-surface);
}

.rev-row.is-pruned {
  opacity: 0.5;
  background: var(--ui-muted);
}

.rev-row.is-pruned .rev-json {
  text-decoration: line-through;
}

.rev-row.is-replay-hop {
  background: var(--pi-teal-bg);
}

.rev-row.is-cursor {
  outline: 1.5px solid var(--ui-primary);
  outline-offset: -1px;
}

.rev-json {
  display: inline-block;
  font: 400 11.5px/1.4 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}

.rev-sub {
  margin-top: 2px;
  font-size: 11px;
  color: var(--ui-muted-foreground);
}

.doc-path-line {
  margin: 0 0 8px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--pi-teal-ink);
}

.doc-path-line.is-error {
  color: var(--pi-rose-ink);
  font-family: var(--vp-font-family-mono);
}

.doc-sub-note {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ui-muted-foreground);
}

.doc-rule-note {
  margin: 8px 0 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}
</style>
