<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import gsap from 'gsap'
import { Button } from '@ui-sdk/vue/button'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'

type CrashPresetId = 'mid-sidecar' | 'before-marker' | 'torn-marker' | 'before-gc' | 'power-reorder'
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

const PRESETS: ReadonlyArray<{ id: CrashPresetId; label: string; stepReached: number }> = [
  { id: 'mid-sidecar', label: '1. 边车写入中途', stepReached: 1 },
  { id: 'before-marker', label: '2. 边车写完·marker 前', stepReached: 2 },
  { id: 'torn-marker', label: '3. marker 半行无换行', stepReached: 3 },
  { id: 'before-gc', label: '4. marker 后·GC 删边车前', stepReached: 5 },
  { id: 'power-reorder', label: '5. 断电乱序刷盘', stepReached: 3 },
]

const rootRef = ref<HTMLElement | null>(null)
const fsyncEnabled = ref(false)
const preset = ref<CrashPresetId>('torn-marker')
const reopened = ref(false)

let gsapCtx: gsap.Context | null = null
let gsapMm: gsap.MatchMedia | null = null

const PUBLISH_STEPS = [
  { num: 1, text: 'appendFile 旁文件', fsyncOnly: false },
  { num: 2, text: 'flushFile 旁文件', fsyncOnly: true },
  { num: 3, text: 'appendFile main 标记', fsyncOnly: false },
  { num: 4, text: 'prepared.apply() 发布', fsyncOnly: false },
  { num: 5, text: 'flushFile main 标记', fsyncOnly: true },
  { num: 6, text: '写 .reclaim / 删任务旁文件', fsyncOnly: false },
  { num: 7, text: 'flushFile .reclaim', fsyncOnly: true },
  { num: 8, text: 'renameFile 替换旁文件', fsyncOnly: false },
] as const

const activeStepReached = computed(() => PRESETS.find((p) => p.id === preset.value)?.stepReached ?? 3)

const isCorruptedOnReopen = computed(
  () => reopened.value && preset.value === 'power-reorder' && !fsyncEnabled.value,
)

const ramSummary = computed(() => {
  if (reopened.value) {
    return isCorruptedOnReopen.value
      ? '新进程启动中：JsonlStorage.open() 检测到已确认指针缺失，中止打开并抛出 JsonlCorruptionError。'
      : '新进程已重建内存索引：仅加载磁盘上通过 marker 校验的记录。'
  }
  if (preset.value === 'before-gc') {
    return '进程内存已发布 seq 6（doc 2 新基值 {"n":3}，task 12 terminal）；正准备执行发布后 GC 时遭遇崩溃。'
  }
  if (preset.value === 'power-reorder' && !fsyncEnabled.value) {
    return 'OS 页缓存（fsync: false）中同时挂着旁文件与 main 标记；断电时磁盘控制器将 main 标记乱序先刷盘，旁文件页丢失！'
  }
  if (preset.value === 'power-reorder' && fsyncEnabled.value) {
    return 'fsync: true 强制第 2 步先将旁文件 flush 到介质，再追加 main 标记；断电最多丢失未落盘的 main 标记，绝不会乱序。'
  }
  return '进程内存待发布提交 seq 6：将 doc-2 更新为 {"n":3}、将 task-12 推进至 effect 阶段（崩溃后 RAM 归零）。'
})

const filesBeforeCrash = computed<DiskFileView[]>(() => {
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
            { id: 'd6-torn', text: '{"seq":6,"ord":0,"kind":"delta","ops":[["s",["n"]', state: 'torn', note: '无 \\n 半行' },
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
            { id: 'd6-un', text: '{"seq":6,"ord":0,"kind":"delta","v":1,"ops":[["s",["n"],3]]}', state: 'unconfirmed', note: '无 marker 确认' },
          ],
        },
        {
          name: 'task-12.jsonl',
          lines: [
            ...baseTask,
            { id: 't6-un', text: '{"seq":6,"ord":1,"status":"running","checkpoint":{"phase":"effect"}}', state: 'unconfirmed', note: '无 marker 确认' },
          ],
        },
      ]

    case 'torn-marker':
      return [
        {
          name: 'main.jsonl',
          lines: [
            ...baseMain,
            { id: 'm6-torn', text: '{"format":1,"type":"commit","seq":6,"writes":[{"type":"document.chan', state: 'torn', note: '半行无 \\n' },
          ],
        },
        {
          name: 'doc-2.jsonl',
          lines: [
            ...baseDoc,
            { id: 'd6-un', text: '{"seq":6,"ord":0,"kind":"delta","v":1,"ops":[["s",["n"],3]]}', state: 'unconfirmed', note: 'marker 残缺 → 未确认' },
          ],
        },
        {
          name: 'task-12.jsonl',
          lines: [
            ...baseTask,
            { id: 't6-un', text: '{"seq":6,"ord":1,"status":"running","checkpoint":{"phase":"effect"}}', state: 'unconfirmed', note: 'marker 残缺 → 未确认' },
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
              note: '已完整落盘发布',
            },
          ],
        },
        {
          name: 'doc-2.jsonl',
          lines: [
            { ...baseDoc[0], state: 'reclaimable', note: '已被新基值取代 · 待 GC' },
            { ...baseDoc[1], state: 'reclaimable', note: '已被新基值取代 · 待 GC' },
            { id: 'd6-base', text: '{"seq":6,"ord":0,"kind":"base","v":1,"content":{"n":3}}', state: 'durable', note: '最新基值' },
          ],
        },
        {
          name: 'task-12.jsonl',
          lines: [
            { ...baseTask[0], state: 'reclaimable', note: '任务已 terminal · 整文件待删' },
            { ...baseTask[1], state: 'reclaimable', note: '任务已 terminal · 整文件待删' },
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
                note: 'marker 乱序先落盘！',
              },
            ],
          },
          {
            name: 'doc-2.jsonl',
            lines: [
              ...baseDoc,
              { id: 'd6-lost', text: '⛔ [期望 seq 6 · ord 0，断电丢失在页缓存]', state: 'missing', note: '指针悬空' },
            ],
          },
          {
            name: 'task-12.jsonl',
            lines: [
              ...baseTask,
              { id: 't6-lost', text: '⛔ [期望 seq 6 · ord 1，断电丢失在页缓存]', state: 'missing', note: '指针悬空' },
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
            { id: 'd6-flushed', text: '{"seq":6,"ord":0,"kind":"delta","v":1,"ops":[["s",["n"],3]]}', state: 'unconfirmed', note: '已 flush 但无 marker' },
          ],
        },
        {
          name: 'task-12.jsonl',
          lines: [
            ...baseTask,
            { id: 't6-flushed', text: '{"seq":6,"ord":1,"status":"running","checkpoint":{"phase":"effect"}}', state: 'unconfirmed', note: '已 flush 但无 marker' },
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
          { id: 'd6-base', text: '{"seq":6,"ord":0,"kind":"base","v":1,"content":{"n":3}}', state: 'repaired-kept', note: 'GC 重写完成 · 仅留基值' },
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
  if (!reopened.value) {
    if (preset.value === 'power-reorder' && !fsyncEnabled.value) {
      return {
        tone: 'rose' as const,
        text: '断电现场（fsync: false）：main.jsonl 的 seq 6 marker 乱序先落盘，但对应旁文件行丢失。点击「↻ 重新打开目录」查看恢复结果。',
      }
    }
    if (preset.value === 'power-reorder' && fsyncEnabled.value) {
      return {
        tone: 'teal' as const,
        text: '断电现场（fsync: true）：第 2 步先刷盘旁文件，marker 尚未落盘便断电，绝不会出现“有 marker 无旁文件”的损坏。点击「↻ 重新打开目录」截去未确认尾部。',
      }
    }
    if (preset.value === 'before-gc') {
      return {
        tone: 'amber' as const,
        text: '崩溃现场（marker 后、GC 删边车前）：seq 6 已完整发布；仅回收未完成，残留旧基值行与已完成任务的 task-12.jsonl。',
      }
    }
    return {
      tone: 'amber' as const,
      text: '崩溃现场：seq 6 尚未在 main.jsonl 形成完整标记行。点击「↻ 重新打开目录」执行截断恢复。',
    }
  }

  if (isCorruptedOnReopen.value) {
    return {
      tone: 'rose' as const,
      text: '抛出 JsonlCorruptionError：main.jsonl 确认了 (seq 6, ord 0/1)，但旁文件对应记录缺失！spec §13 规定无自动修复机制，必须启用 fsync: true 防止断电乱序或从备份恢复。',
    }
  }
  if (preset.value === 'before-gc') {
    return {
      tone: 'teal' as const,
      text: 'JsonlStorage.open() 恢复完成：seq 6 保留（doc 2 → {"n":3}，task 12 → terminal completed）；自动补完中断的 GC：重写 doc-2.jsonl 仅留新基值并删除残留 task-12.jsonl。',
    }
  }
  return {
    tone: 'teal' as const,
    text: 'JsonlStorage.open() 干净恢复：截去无换行半行与全部未确认旁文件尾部。存储回退到 seq 5（doc 2 → {"n":2}，task 12 → running · intent，Harness 重开后置为 pending）；下一次提交将复用 seq 6！',
  }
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
        <span class="pi-lab-label">崩溃位点</span>
        <Toolbar aria-label="JSONL 崩溃注入位点选择栏">
          <ToolbarButton
            v-for="item in PRESETS"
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
            <Switch :checked="fsyncEnabled" @checked-change="toggleFsync">
              <SwitchThumb />
            </Switch>
            <span>启用 fsync 刷盘保障</span>
          </label>
          <span class="pi-chip" :class="fsyncEnabled ? 'teal' : 'amber'">
            fsync: {{ fsyncEnabled ? 'true' : 'false' }}
          </span>
        </div>

        <div class="action-pair">
          <Button data-variant="solid" @click="triggerReopen">
            ↻ 重新打开目录
          </Button>
          <Button v-if="reopened" @click="selectPreset(preset)">
            返回崩溃瞬间
          </Button>
        </div>
      </div>
    </div>

    <div class="pi-lab-card ram-card">
      <div class="card-head">
        <h4>易失内存 / OS 页缓存（RAM · 崩溃瞬间归零）</h4>
        <span class="pi-chip" :class="reopened ? (isCorruptedOnReopen ? 'rose' : 'forest') : 'amber'">
          {{ reopened ? (isCorruptedOnReopen ? 'OPEN 失败：JsonlCorruptionError' : 'OPEN 已恢复') : '崩溃前现场' }}
        </span>
      </div>
      <div class="ram-text">{{ ramSummary }}</div>

      <div class="publish-strip">
        <span
          v-for="step in PUBLISH_STEPS"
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
      ⚡ 崩溃 / 断电边界（fsync: {{ fsyncEnabled ? 'true · 旁文件先落盘' : 'false · 允许页缓存乱序' }}）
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
          <span v-if="file.deleted" class="pi-chip gray">GC 已删除</span>
          <span v-else class="pi-chip blue">{{ file.lines.length }} 行</span>
        </div>

        <div v-if="file.deleted" class="deleted-box">
          任务已 terminal，reopen 补完 GC 并删除残余旁文件。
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
