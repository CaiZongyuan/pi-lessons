<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import gsap from 'gsap'
import { Button } from '@ui-sdk/vue/button'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import { DURABLE_JSONL_CRASH_COPY, type CrashPresetId } from './DurableJsonlCrashLab.i18n'

type LineState = 'durable' | 'torn' | 'unconfirmed' | 'reclaimable' | 'missing' | 'repaired-kept'

interface FileLine {
  id: string
  text: string
  state: LineState
  note?: string
}

interface DiskFileView {
  name: string
  deleted?: boolean
  lines: FileLine[]
}

const copy = useLocalizedCopy(DURABLE_JSONL_CRASH_COPY)

const PRESET_META: ReadonlyArray<{ id: CrashPresetId; stepReached: number }> = [
  { id: 'mid-sidecar', stepReached: 1 },
  { id: 'before-marker', stepReached: 2 },
  { id: 'torn-marker', stepReached: 3 },
  { id: 'before-gc', stepReached: 5 },
  { id: 'power-reorder', stepReached: 3 },
]

const presets = computed(() =>
  PRESET_META.map((item) => ({
    ...item,
    label: copy.value.presetLabels[item.id],
  })),
)

const rootRef = ref<HTMLElement | null>(null)
const fsyncEnabled = ref(false)
const preset = ref<CrashPresetId>('torn-marker')
const reopened = ref(false)

let gsapCtx: gsap.Context | null = null
let gsapMm: gsap.MatchMedia | null = null

const PUBLISH_STEP_META = [
  { num: 1, fsyncOnly: false },
  { num: 2, fsyncOnly: true },
  { num: 3, fsyncOnly: false },
  { num: 4, fsyncOnly: false },
  { num: 5, fsyncOnly: true },
  { num: 6, fsyncOnly: false },
  { num: 7, fsyncOnly: true },
  { num: 8, fsyncOnly: false },
] as const

const publishSteps = computed(() =>
  PUBLISH_STEP_META.map((step, index) => ({
    ...step,
    text: copy.value.publishStepTexts[index],
  })),
)

const activeStepReached = computed(
  () => PRESET_META.find((p) => p.id === preset.value)?.stepReached ?? 3,
)

const isCorruptedOnReopen = computed(
  () => reopened.value && preset.value === 'power-reorder' && !fsyncEnabled.value,
)

const ramSummary = computed(() => {
  const c = copy.value
  if (reopened.value) {
    return isCorruptedOnReopen.value ? c.ramSummaryReopenCorrupt : c.ramSummaryReopenOk
  }
  if (preset.value === 'before-gc') {
    return c.ramSummaryBeforeGc
  }
  if (preset.value === 'power-reorder' && !fsyncEnabled.value) {
    return c.ramSummaryPowerReorderNoFsync
  }
  if (preset.value === 'power-reorder' && fsyncEnabled.value) {
    return c.ramSummaryPowerReorderFsync
  }
  return c.ramSummaryDefault
})

const filesBeforeCrash = computed<DiskFileView[]>(() => {
  const { notes, lostLines } = copy.value
  const baseMain: FileLine[] = [
    { id: 'm1', text: '{"seq":1,"writes":[{"type":"conversation","id":1}]}', state: 'durable' },
    { id: 'm2', text: '{"seq":2,"writes":[{"type":"document.create","id":2,"ord":0},{"type":"task.sidecar","id":12,"ord":1}]}', state: 'durable' },
    { id: 'm5', text: '{"seq":5,"writes":[{"type":"document.change","id":2,"ord":0},{"type":"task.sidecar","id":12,"ord":1}]}', state: 'durable' },
  ]
  const baseDoc: FileLine[] = [
    { id: 'd2', text: '{"seq":2,"ord":0,"kind":"base","v":1,"content":{"n":1}}', state: 'durable' },
    { id: 'd5', text: '{"seq":5,"ord":0,"kind":"delta","v":1,"ops":[["s",["n"],2]]}', state: 'durable' },
  ]
  const baseTask: FileLine[] = [
    { id: 't2', text: '{"seq":2,"ord":1,"status":"pending","checkpoint":{"phase":"intent"}}', state: 'durable' },
    { id: 't5', text: '{"seq":5,"ord":1,"status":"running","checkpoint":{"phase":"intent"}}', state: 'durable' },
  ]

  switch (preset.value) {
    case 'mid-sidecar':
      return [
        { name: 'main.jsonl', lines: baseMain },
        {
          name: 'doc-2.jsonl',
          lines: [
            ...baseDoc,
            {
              id: 'd6-torn',
              text: '{"seq":6,"ord":0,"kind":"delta","ops":[["s",["n"]',
              state: 'torn',
              note: notes.tornNoNewline,
            },
          ],
        },
        { name: 'task-12.jsonl', lines: baseTask },
      ]

    case 'before-marker':
      return [
        { name: 'main.jsonl', lines: baseMain },
        {
          name: 'doc-2.jsonl',
          lines: [
            ...baseDoc,
            {
              id: 'd6-un',
              text: '{"seq":6,"ord":0,"kind":"delta","v":1,"ops":[["s",["n"],3]]}',
              state: 'unconfirmed',
              note: notes.unconfirmedNoMarker,
            },
          ],
        },
        {
          name: 'task-12.jsonl',
          lines: [
            ...baseTask,
            {
              id: 't6-un',
              text: '{"seq":6,"ord":1,"status":"running","checkpoint":{"phase":"effect"}}',
              state: 'unconfirmed',
              note: notes.unconfirmedNoMarker,
            },
          ],
        },
      ]

    case 'torn-marker':
      return [
        {
          name: 'main.jsonl',
          lines: [
            ...baseMain,
            {
              id: 'm6-torn',
              text: '{"format":1,"type":"commit","seq":6,"writes":[{"type":"document.chan',
              state: 'torn',
              note: notes.tornMarkerNoNewline,
            },
          ],
        },
        {
          name: 'doc-2.jsonl',
          lines: [
            ...baseDoc,
            {
              id: 'd6-un',
              text: '{"seq":6,"ord":0,"kind":"delta","v":1,"ops":[["s",["n"],3]]}',
              state: 'unconfirmed',
              note: notes.tornMarkerUnconfirmed,
            },
          ],
        },
        {
          name: 'task-12.jsonl',
          lines: [
            ...baseTask,
            {
              id: 't6-un',
              text: '{"seq":6,"ord":1,"status":"running","checkpoint":{"phase":"effect"}}',
              state: 'unconfirmed',
              note: notes.tornMarkerUnconfirmed,
            },
          ],
        },
      ]

    case 'before-gc':
      return [
        {
          name: 'main.jsonl',
          lines: [
            ...baseMain,
            {
              id: 'm6-gc',
              text: '{"seq":6,"writes":[{"type":"document.change","id":2,"ord":0},{"type":"task","id":12,"status":"terminal"}]}',
              state: 'durable',
              note: notes.committedDurable,
            },
          ],
        },
        {
          name: 'doc-2.jsonl',
          lines: [
            { ...baseDoc[0], state: 'reclaimable', note: notes.supersededByBase },
            { ...baseDoc[1], state: 'reclaimable', note: notes.supersededByBase },
            {
              id: 'd6-base',
              text: '{"seq":6,"ord":0,"kind":"base","v":1,"content":{"n":3}}',
              state: 'durable',
              note: notes.latestBase,
            },
          ],
        },
        {
          name: 'task-12.jsonl',
          lines: [
            { ...baseTask[0], state: 'reclaimable', note: notes.taskTerminalPendingDelete },
            { ...baseTask[1], state: 'reclaimable', note: notes.taskTerminalPendingDelete },
          ],
        },
      ]

    case 'power-reorder':
      if (!fsyncEnabled.value) {
        return [
          {
            name: 'main.jsonl',
            lines: [
              ...baseMain,
              {
                id: 'm6-ahead',
                text: '{"seq":6,"writes":[{"type":"document.change","id":2,"ord":0},{"type":"task.sidecar","id":12,"ord":1}]}',
                state: 'missing',
                note: notes.markerReorderedAhead,
              },
            ],
          },
          {
            name: 'doc-2.jsonl',
            lines: [
              ...baseDoc,
              {
                id: 'd6-lost',
                text: lostLines.docLost,
                state: 'missing',
                note: notes.danglingPointer,
              },
            ],
          },
          {
            name: 'task-12.jsonl',
            lines: [
              ...baseTask,
              {
                id: 't6-lost',
                text: lostLines.taskLost,
                state: 'missing',
                note: notes.danglingPointer,
              },
            ],
          },
        ]
      }
      return [
        { name: 'main.jsonl', lines: baseMain },
        {
          name: 'doc-2.jsonl',
          lines: [
            ...baseDoc,
            {
              id: 'd6-flushed',
              text: '{"seq":6,"ord":0,"kind":"delta","v":1,"ops":[["s",["n"],3]]}',
              state: 'unconfirmed',
              note: notes.flushedNoMarker,
            },
          ],
        },
        {
          name: 'task-12.jsonl',
          lines: [
            ...baseTask,
            {
              id: 't6-flushed',
              text: '{"seq":6,"ord":1,"status":"running","checkpoint":{"phase":"effect"}}',
              state: 'unconfirmed',
              note: notes.flushedNoMarker,
            },
          ],
        },
      ]
  }
})

const filesAfterReopen = computed<DiskFileView[]>(() => {
  const before = filesBeforeCrash.value
  if (preset.value === 'power-reorder' && !fsyncEnabled.value) {
    return before
  }
  if (preset.value === 'before-gc') {
    return [
      before[0],
      {
        name: 'doc-2.jsonl',
        lines: [
          {
            id: 'd6-base',
            text: '{"seq":6,"ord":0,"kind":"base","v":1,"content":{"n":3}}',
            state: 'repaired-kept',
            note: copy.value.notes.gcRewrittenBaseOnly,
          },
        ],
      },
      {
        name: 'task-12.jsonl',
        deleted: true,
        lines: [],
      },
    ]
  }
  return before.map((file) => ({
    name: file.name,
    lines: file.lines.filter((l) => l.state === 'durable'),
  }))
})

const activeFiles = computed(() => (reopened.value ? filesAfterReopen.value : filesBeforeCrash.value))

const outcomeSummary = computed(() => {
  const { outcomes } = copy.value
  if (!reopened.value) {
    if (preset.value === 'power-reorder' && !fsyncEnabled.value) {
      return { tone: 'rose' as const, text: outcomes.beforePowerReorderNoFsync }
    }
    if (preset.value === 'power-reorder' && fsyncEnabled.value) {
      return { tone: 'teal' as const, text: outcomes.beforePowerReorderFsync }
    }
    if (preset.value === 'before-gc') {
      return { tone: 'amber' as const, text: outcomes.beforeGc }
    }
    return { tone: 'amber' as const, text: outcomes.beforeDefault }
  }

  if (isCorruptedOnReopen.value) {
    return { tone: 'rose' as const, text: outcomes.afterCorrupt }
  }
  if (preset.value === 'before-gc') {
    return { tone: 'teal' as const, text: outcomes.afterBeforeGc }
  }
  return { tone: 'teal' as const, text: outcomes.afterClean }
})

function animateCrashTransition(kind: 'crash' | 'reopen') {
  if (!rootRef.value) return
  gsapMm?.revert()
  gsapCtx?.revert()
  gsapMm = gsap.matchMedia()
  gsapMm.add('(prefers-reduced-motion: no-preference)', () => {
    gsapCtx = gsap.context(() => {
      if (kind === 'crash') {
        gsap.fromTo(
          '.crash-line-flash',
          { opacity: 0.3, scaleX: 0.94 },
          { opacity: 1, scaleX: 1, duration: 0.28, ease: 'power2.out' },
        )
      } else if (isCorruptedOnReopen.value) {
        gsap.fromTo(
          '.file-card',
          { x: -4 },
          { x: 0, duration: 0.32, ease: 'elastic.out(1, 0.35)', stagger: 0.04 },
        )
      } else {
        gsap.fromTo(
          '.file-card',
          { opacity: 0.55, y: 4 },
          { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out', stagger: 0.05 },
        )
      }
    }, rootRef.value ?? undefined)
  })
}

async function selectPreset(next: CrashPresetId) {
  preset.value = next
  reopened.value = false
  await nextTick()
  animateCrashTransition('crash')
}

async function triggerReopen() {
  reopened.value = true
  await nextTick()
  animateCrashTransition('reopen')
}

async function toggleFsync(next: boolean) {
  fsyncEnabled.value = next
  reopened.value = false
  await nextTick()
  animateCrashTransition('crash')
}

onMounted(() => {
  animateCrashTransition('crash')
})

onUnmounted(() => {
  gsapCtx?.revert()
  gsapMm?.revert()
})

function lineChipClass(state: LineState) {
  if (state === 'durable') return 'teal'
  if (state === 'repaired-kept') return 'forest'
  if (state === 'reclaimable') return 'amber'
  if (state === 'unconfirmed') return 'violet'
  return 'rose'
}
</script>

<template>
  <div ref="rootRef" class="pi-lab">
    <div class="pi-lab-controls">
      <div class="control-row">
        <span class="pi-lab-label">{{ copy.crashPointLabel }}</span>
        <Toolbar :aria-label="copy.presetToolbarAria">
          <ToolbarButton
            v-for="item in presets"
            :key="item.id"
            :data-variant="preset === item.id ? 'solid' : undefined"
            @click="selectPreset(item.id)"
          >
            {{ item.label }}
          </ToolbarButton>
        </Toolbar>
      </div>

      <div class="control-row split-row">
        <div class="fsync-group">
          <label class="pi-field-inline">
            <Switch
              :checked="fsyncEnabled"
              :aria-label="copy.fsyncToggleAria"
              @checked-change="toggleFsync"
            >
              <SwitchThumb />
            </Switch>
            <span>{{ copy.fsyncToggleLabel }}</span>
          </label>
          <span class="pi-chip" :class="fsyncEnabled ? 'teal' : 'amber'">
            fsync: {{ fsyncEnabled ? 'true' : 'false' }}
          </span>
        </div>

        <div class="action-pair">
          <Button data-variant="solid" @click="triggerReopen">
            {{ copy.reopenButton }}
          </Button>
          <Button v-if="reopened" @click="selectPreset(preset)">
            {{ copy.backToCrashButton }}
          </Button>
        </div>
      </div>
    </div>

    <div class="pi-lab-card ram-card">
      <div class="card-head">
        <h4>{{ copy.ramCardHeading }}</h4>
        <span class="pi-chip" :class="reopened ? (isCorruptedOnReopen ? 'rose' : 'forest') : 'amber'">
          {{
            reopened
              ? isCorruptedOnReopen
                ? copy.statusOpenFailed
                : copy.statusOpenRecovered
              : copy.statusBeforeCrash
          }}
        </span>
      </div>
      <div class="ram-text">{{ ramSummary }}</div>

      <div class="publish-strip">
        <span
          v-for="step in publishSteps"
          :key="step.num"
          class="pi-chip"
          :class="
            step.fsyncOnly && !fsyncEnabled
              ? 'gray'
              : step.num <= activeStepReached
                ? 'teal'
                : 'amber'
          "
        >
          {{ step.num }}. {{ step.text }}
        </span>
      </div>
    </div>

    <div class="pi-crash-line crash-line-flash">
      {{ fsyncEnabled ? copy.crashBoundaryFsyncOn : copy.crashBoundaryFsyncOff }}
    </div>

    <div class="pi-lab-grid-3">
      <section
        v-for="file in activeFiles"
        :key="file.name"
        class="pi-lab-card file-card"
        :class="{
          'is-corrupt': isCorruptedOnReopen,
          'is-deleted': file.deleted,
        }"
      >
        <div class="card-head">
          <h4>{{ file.name }}</h4>
          <span v-if="file.deleted" class="pi-chip gray">{{ copy.gcDeletedBadge }}</span>
          <span v-else class="pi-chip blue">{{ copy.formatLineCount(file.lines.length) }}</span>
        </div>

        <div v-if="file.deleted" class="deleted-box">
          {{ copy.deletedBoxText }}
        </div>
        <div v-else class="line-list">
          <div
            v-for="line in file.lines"
            :key="line.id"
            class="jsonl-line"
            :class="`line-${line.state}`"
          >
            <code class="line-text">{{ line.text }}</code>
            <span v-if="line.note" class="pi-chip" :class="lineChipClass(line.state)">
              {{ line.note }}
            </span>
          </div>
        </div>
      </section>
    </div>

    <div
      class="pi-lab-invariant"
      :class="{
        'tone-teal': outcomeSummary.tone === 'teal',
        'tone-amber': outcomeSummary.tone === 'amber',
        'tone-rose': outcomeSummary.tone === 'rose',
      }"
    >
      {{ outcomeSummary.text }}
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
.split-row {
  justify-content: space-between;
}
.fsync-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.action-pair {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.card-head h4 {
  margin: 0;
}
.ram-text {
  font-size: 13px;
  line-height: 1.55;
  color: var(--ui-foreground);
  margin-bottom: 8px;
}
.publish-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.file-card.is-corrupt {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}
.file-card.is-deleted {
  border-style: dashed;
  background: var(--ui-surface);
}
.line-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.jsonl-line {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 6px 7px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}
.jsonl-line.line-torn,
.jsonl-line.line-missing {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}
.jsonl-line.line-unconfirmed {
  border-color: var(--pi-violet-border);
  background: var(--pi-violet-bg);
}
.jsonl-line.line-reclaimable {
  border-color: var(--pi-amber-border);
  background: var(--pi-amber-bg);
}
.jsonl-line.line-repaired-kept {
  border-color: var(--pi-forest-border);
  background: var(--pi-forest-bg);
}
.line-text {
  font: 400 11px/1.45 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
  word-break: break-all;
}
.deleted-box {
  padding: 16px 8px;
  text-align: center;
  font-size: 12px;
  color: var(--ui-muted-foreground);
}
</style>
