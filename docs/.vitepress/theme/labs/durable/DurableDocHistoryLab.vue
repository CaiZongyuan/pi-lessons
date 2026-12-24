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

type HistoryPolicy = 'latest' | 'rewindable'
type ForkPolicy = 'initial' | 'current' | 'asOf'
type CheckpointPolicy = 'off' | 'every2' | 'idle'

interface CommitPoint {
  seq: number
  entryLabel: string
  items: string[]
  deltaOp: string
  note: string
}

const HISTORY_POINTS: readonly CommitPoint[] = [
  { seq: 1, entryLabel: '—（对话初始化）', items: [], deltaOp: '尚未调用 tx.doc()', note: '文档尚未创建，读取返回 undefined' },
  { seq: 2, entryLabel: 'entry #3', items: ['write docs'], deltaOp: '首次 tx.doc() 创建', note: '创建即写入完整 base' },
  { seq: 3, entryLabel: 'entry #6', items: ['write docs', 'fix build'], deltaOp: '[["p",["items"],1,0,["fix build"]]]', note: '追加 "fix build"' },
  { seq: 4, entryLabel: 'entry #7 · 分叉点', items: ['write docs', 'fix build', 'ship'], deltaOp: '[["p",["items"],2,0,["ship"]]]', note: '追加 "ship"' },
  { seq: 5, entryLabel: 'entry #9', items: ['fix build', 'ship'], deltaOp: '[["p",["items"],0,1,[]]]', note: '移除 "write docs"' },
  { seq: 6, entryLabel: 'entry #10', items: ['fix build', 'ship', 'celebrate'], deltaOp: '[["p",["items"],2,0,["celebrate"]]]', note: '追加 "celebrate"（轮次空闲）' },
]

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

const history = ref<HistoryPolicy>('rewindable')
const fork = ref<ForkPolicy>('asOf')
const checkpoint = ref<CheckpointPolicy>('every2')
const migratedV2 = ref<boolean>(false)
const cursorSeq = ref<number>(4)
const compilerNotice = ref<string>('')

watch(history, (next) => {
  if (next === 'latest' && fork.value === 'asOf') {
    fork.value = 'current'
    compilerNotice.value = '编译器约束：fork: "asOf" 仅允许与 history: "rewindable" 组合，已自动切至 "current"。'
  } else {
    compilerNotice.value = ''
  }
})

function formatValue(items: string[], asV2: boolean): string {
  if (asV2) {
    return JSON.stringify({ items: items.map((text) => ({ text, done: false })) })
  }
  return JSON.stringify({ items })
}

const revisions = computed<RevisionRow[]>(() => {
  const rows: RevisionRow[] = []
  let deltasSinceBase = 0

  for (const pt of HISTORY_POINTS) {
    if (pt.seq === 1) continue
    let kind: 'base' | 'delta' = 'delta'
    let reason = '普通增量'

    if (pt.seq === 2) {
      kind = 'base'
      deltasSinceBase = 0
      reason = '首次 tx.doc() 必写 base'
    } else if (checkpoint.value === 'every2' && deltasSinceBase >= 2) {
      kind = 'base'
      deltasSinceBase = 0
      reason = 'checkpointWhen(deltasSinceBase >= 2) → true'
    } else if (checkpoint.value === 'idle' && pt.seq === 6) {
      kind = 'base'
      deltasSinceBase = 0
      reason = 'checkpointWhen(空闲静止) → true'
    } else {
      kind = 'delta'
      deltasSinceBase += 1
      reason = `Chord 增量（deltasSinceBase: ${deltasSinceBase - 1}）`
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
    const latestItems = HISTORY_POINTS[5].items
    rows.push({
      seq: 8,
      entryLabel: 'v2 首次写入',
      kind: 'base',
      version: 2,
      content: formatValue(latestItems, true),
      pruned: false,
      isMigrationWrite: true,
      reason: 'version 1 → 2 首次写入强制落盘 v2 base',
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
const currentPoint = computed(() => HISTORY_POINTS[cursorSeq.value - 1] ?? HISTORY_POINTS[3])

const snapshotAsOfView = computed(() => {
  if (cursorSeq.value === 1) {
    return {
      ok: true,
      undefinedDoc: true,
      tone: 'gray' as const,
      pathLabel: '文档在 seq 1 尚未创建 → snapshotAsOf() 返回 undefined（读取绝不创建）',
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
      valueText: 'latest 策略只保留最新基值及其后的增量；写入新 base 时旧修订已被三类存储后端删除。',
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
      ? `重放链路：${pathText}（v1 记录经 v2 token 的 migrate() 即时迁移，不写库）`
      : `重放链路：${pathText}（共读取 ${hops.length} 行）`,
    hops,
    replaySeqs: new Set<number>(hops.map((h) => h.seq)),
    valueText: formatValue(currentPoint.value.items, migratedV2.value),
  }
})

const forkChildView = computed(() => {
  if (fork.value === 'initial') {
    return {
      tone: 'gray' as const,
      docId: '无文档（not copied）',
      versionNote: '不复制任何修订行',
      valueText: '子对话 conv 11 首次调用 tx.doc() 时才运行 initial() 创建全新文档实例世代。',
      ruleNote: '适用于每分支独立计数或沙箱状态（如 pi.live / pi.inbox / pi.usage / pi.provider）。',
    }
  }

  if (fork.value === 'current') {
    const latestItems = HISTORY_POINTS[5].items
    return {
      tone: 'blue' as const,
      docId: 'id 13 · 单个新 base @ seq 7',
      versionNote: migratedV2.value ? '保留已存 version 2' : '保留已存 version 1',
      valueText: formatValue(latestItems, migratedV2.value),
      ruleNote: '复制父对话当前最新值（seq 6）；执行分叉的同一次提交严禁同时修改父对话的 current 策略文档。',
    }
  }

  if (cursorSeq.value === 1) {
    return {
      tone: 'gray' as const,
      docId: '无文档（seq 1 时父文档尚不存在）',
      versionNote: '不复制任何修订行',
      valueText: '在 seq 1 分叉时父对话尚无此文档，子对话首次 tx.doc() 时运行 initial()。',
      ruleNote: 'asOf 按分叉条目时刻的历史状态复制。',
    }
  }

  return {
    tone: 'indigo' as const,
    docId: 'id 12 · 单个新 base @ seq 7',
    versionNote: '保留分叉时刻已存 version 1（子对话首次用 v2 读取时懒迁移）',
    valueText: formatValue(currentPoint.value.items, false),
    ruleNote: `复制父对话在 ${currentPoint.value.entryLabel} (seq ${cursorSeq.value}) 时的历史值，适合计划文档与内置 pi.agent。`,
  }
})

const semanticsBadge = computed(() => {
  if (history.value === 'latest' && fork.value === 'current') return '组合 #2 · conv / latest / current（草稿、审阅）'
  if (history.value === 'latest' && fork.value === 'initial') return '组合 #3 · conv / latest / initial（pi.live / pi.inbox / pi.usage / pi.provider）'
  if (history.value === 'rewindable' && fork.value === 'asOf') return '组合 #4 · conv / rewindable / asOf（pi.agent / app.plan）'
  if (history.value === 'rewindable' && fork.value === 'current') return '组合 #5 · conv / rewindable / current'
  return '组合 #6 · conv / rewindable / initial'
})
</script>

<template>
  <div class="pi-lab durable-doc-lab">
    <div class="pi-lab-controls doc-config-bar">
      <div class="doc-ctrl-group">
        <span class="pi-lab-label">历史策略 (history)</span>
        <SegmentedControl v-model:value="history" aria-label="文档历史策略 history">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="latest">latest（仅最新）</SegmentedControlItem>
          <SegmentedControlItem value="rewindable">rewindable（可回溯）</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="doc-ctrl-group">
        <span class="pi-lab-label">分叉策略 (fork)</span>
        <SegmentedControl v-model:value="fork" aria-label="分叉复制策略 fork">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="initial">initial</SegmentedControlItem>
          <SegmentedControlItem value="current">current</SegmentedControlItem>
          <SegmentedControlItem value="asOf" :disabled="history === 'latest'">asOf</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="doc-ctrl-group">
        <span class="pi-lab-label">检查点策略 (checkpointWhen)</span>
        <SegmentedControl v-model:value="checkpoint" aria-label="检查点判定策略 checkpointWhen">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="off">关闭</SegmentedControlItem>
          <SegmentedControlItem value="every2">每 2 个 delta</SegmentedControlItem>
          <SegmentedControlItem value="idle">空闲时</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <label class="pi-field-inline doc-migrate-switch">
        <Switch v-model:checked="migratedV2">
          <SwitchThumb />
        </Switch>
        <span>触发 v1→v2 懒迁移</span>
      </label>
    </div>

    <div class="pi-lab-controls doc-cursor-bar">
      <div class="doc-slider-wrap">
        <div class="doc-slider-head">
          <span class="pi-lab-label">Fork / snapshotAsOf(E) 时间游标（SEQ 1–6）</span>
          <span class="pi-chip indigo">{{ semanticsBadge }}</span>
        </div>
        <Slider
          v-model:value="cursorSeq"
          :min="1"
          :max="6"
          :step="1"
          :format="(v: number) => `seq ${v} · ${HISTORY_POINTS[v - 1]?.entryLabel ?? ''}`"
          aria-label="Fork 与 snapshotAsOf 游标 seq"
        >
          <div class="doc-slider-row">
            <SliderControl class="doc-slider-control">
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb aria-label="拖动移动 Fork 与 snapshotAsOf 游标 seq" />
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
      <strong>⚠️ 没有检查点，就没有上限：</strong>未提供 <code>checkpointWhen</code> 时，仅在创建（seq 2）写入一个 base，此后永远只写 delta。存储绝不会自动生成基值，读取重放链与占用空间将随文档寿命无限增长！
    </div>

    <section class="pi-lab-card">
      <div class="doc-card-head">
        <h4>document_revisions 存储表（{{ history === 'rewindable' ? 'ID 4 · app.todos' : 'ID 5 · latest 文档' }}）</h4>
        <div class="doc-stat-chips">
          <span class="pi-chip teal">保留 {{ retainedCount }} 行</span>
          <span v-if="prunedCount > 0" class="pi-chip rose">已裁剪 {{ prunedCount }} 行</span>
          <span v-if="migratedV2" class="pi-chip violet">v2 base 已写入 · 旧 v1 token 无法打开</span>
        </div>
      </div>

      <div class="rev-table-wrap">
        <div class="rev-grid" role="list" aria-label="document_revisions 存储记录列表">
          <div class="rev-row rev-head" aria-hidden="true">
            <span>seq</span>
            <span>kind</span>
            <span>ver</span>
            <span>存储内容（Chord 操作 / 完整 JSON）</span>
            <span>状态</span>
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
                {{ row.pruned ? '已裁剪删除' : '保留' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" aria-live="polite">
        <div class="doc-card-head">
          <h4>snapshotAsOf({{ currentPoint.entryLabel }}) 重放路径</h4>
          <span class="pi-chip" :class="snapshotAsOfView.tone">
            {{ snapshotAsOfView.ok ? (snapshotAsOfView.undefinedDoc ? 'undefined' : `${snapshotAsOfView.hops.length} 步重放`) : '抛出异常' }}
          </span>
        </div>
        <p class="doc-path-line" :class="{ 'is-error': !snapshotAsOfView.ok }">
          {{ snapshotAsOfView.pathLabel }}
        </p>
        <pre class="pi-code-mini">{{ snapshotAsOfView.valueText }}</pre>
      </section>

      <section class="pi-lab-card" aria-live="polite">
        <div class="doc-card-head">
          <h4>分叉子对话 conv 11 的新基值（fork @ seq {{ cursorSeq }}）</h4>
          <span class="pi-chip" :class="forkChildView.tone">{{ forkChildView.docId }}</span>
        </div>
        <p class="doc-sub-note">{{ forkChildView.versionNote }}</p>
        <pre class="pi-code-mini">{{ forkChildView.valueText }}</pre>
        <p class="doc-rule-note">{{ forkChildView.ruleNote }}</p>
      </section>
    </div>

    <div class="pi-lab-invariant tone-teal">
      <strong>语义永久性与懒迁移不变量：</strong>
      <code>kind</code>、<code>scope</code>、<code>history</code>、<code>fork</code> 一经存储即不可更改（篡改语义会抛 <code>does not match the supplied definition semantics</code>）；仅值结构可通过提升 <code>version</code> 与 <code>migrate()</code> 演进——<code>snapshot()</code> 按需迁移不写库，首次写入落盘新版本 <code>base</code> 后，旧版本 token 将因 <code>has newer version 2 than 1</code> 被拒绝。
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
