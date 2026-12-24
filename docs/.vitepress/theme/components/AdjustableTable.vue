<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useRoute } from 'vitepress'
import { Button } from '@ui-sdk/vue/button'
import { Toggle } from '@ui-sdk/vue/toggle'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'
import { useI18n } from '../lib/i18n'

const { t } = useI18n()

const props = defineProps<{ id?: string; title?: string }>()
const root = ref<HTMLElement>()
const scrollEl = ref<HTMLElement>()
const rowCount = ref(0)
const expanded = ref(false)
const wide = ref(false)
const announcement = ref('')
const uid = useId()
const route = useRoute()
const tableId = `table-${uid.replace(/[^\w-]/g, '')}`
const label = computed(() => props.title || t.value.tableDefaultTitle)

let table: HTMLTableElement | null = null
let weights: number[] = []
let widths: number[] = []
let defaults: number[] = []
let cols: HTMLTableColElement[] = []
let handles: HTMLElement[] = []
let columnNames: string[] = []
let userCustomized = false
let cleanup: (() => void) | undefined
let activeStop: (() => void) | undefined
let resizeObserver: ResizeObserver | undefined

const key = computed(() => `pi-docs:table-widths:${route.path}:${props.id || tableId}`)

function computeFitWidths(available: number, colWeights: number[]) {
  const count = colWeights.length
  if (count === 0) return []
  const minFloor = count <= 4 ? 96 : count <= 6 ? 84 : 78
  const targetTotal = Math.max(available, count * minFloor)
  const remaining = Math.max(0, targetTotal - count * minFloor)
  const weightSum = colWeights.reduce((a, b) => a + b, 0) || count
  const result = colWeights.map((w) => minFloor + Math.floor((remaining * w) / weightSum))
  const diff = targetTotal - result.reduce((a, b) => a + b, 0)
  if (diff !== 0) {
    let widestIndex = 0
    for (let i = 1; i < colWeights.length; i++) {
      if (colWeights[i] > colWeights[widestIndex]) widestIndex = i
    }
    result[widestIndex] += diff
  }
  return result
}

function save() {
  try {
    localStorage.setItem(key.value, JSON.stringify(widths))
  } catch {}
}

function apply() {
  if (!table || widths.length === 0) return
  const total = widths.reduce((a, b) => a + b, 0)
  const available = scrollEl.value?.clientWidth || root.value?.clientWidth || total
  table.style.tableLayout = 'fixed'
  // Use 100% when columns match container width to prevent subpixel horizontal scrollbars.
  table.style.width = !userCustomized && total <= available ? '100%' : `${total}px`
  cols.forEach((c, i) => {
    c.style.width = `${widths[i]}px`
  })
  handles.forEach((h, i) => {
    h.setAttribute('aria-valuenow', String(Math.round(widths[i])))
  })
}

function syncHandleLabels() {
  if (table) table.setAttribute('aria-label', label.value)
  handles.forEach((handle, i) => {
    const name = columnNames[i] || `${t.value.tableColumnPrefix}${i + 1}${t.value.tableColumnSuffix}`
    handle.setAttribute(
      'aria-label',
      `${t.value.tableResizeAriaPrefix}${name}${t.value.tableResizeAriaSuffix}`,
    )
    handle.title = t.value.tableResizeHint
  })
}

function refitToContainer() {
  if (!table || weights.length === 0) return
  const available = Math.floor(scrollEl.value?.clientWidth || root.value?.clientWidth || 720)
  if (available <= 0) return
  defaults = computeFitWidths(available, weights)
  if (!userCustomized) {
    widths = [...defaults]
    apply()
  }
}

function setWidth(i: number, value: number, persist = true) {
  userCustomized = true
  widths[i] = Math.max(88, Math.min(1200, Math.round(value)))
  apply()
  announcement.value = `${t.value.tableAnnounceWidthPrefix}${i + 1}${t.value.tableAnnounceWidthMid}${widths[i]}${t.value.tableAnnounceWidthSuffix}`
  if (persist) save()
}

function reset() {
  userCustomized = false
  try {
    localStorage.removeItem(key.value)
  } catch {}
  refitToContainer()
  announcement.value = t.value.tableAnnounceReset
}

function onWideChange(next: boolean) {
  wide.value = next
  announcement.value = next ? t.value.tableAnnounceExpanded : t.value.tableAnnounceRestored
  void nextTick(() => refitToContainer())
}

watch(t, () => {
  syncHandleLabels()
})

onMounted(() => {
  table = root.value?.querySelector('table') || null
  if (!table) return
  const head = table.tHead?.rows[0] || table.rows[0]
  if (!head) return
  rowCount.value = table.tBodies[0]?.rows.length || 0
  table.setAttribute('aria-label', label.value)
  table.id = tableId
  const count = head.cells.length
  weights = Array.from(head.cells).map((c, i) => {
    const samples = Array.from(table!.tBodies[0]?.rows || [])
      .slice(0, 16)
      .map((r) => r.cells[i]?.textContent?.length || 0)
    return Math.max(1, Math.min(3.2, Math.sqrt(Math.max(c.textContent?.length || 1, ...samples)) / 3.8))
  })
  const available = Math.floor(scrollEl.value?.clientWidth || root.value?.clientWidth || 720)
  defaults = computeFitWidths(available, weights)
  widths = [...defaults]
  try {
    const saved = JSON.parse(localStorage.getItem(key.value) || 'null')
    if (
      Array.isArray(saved) &&
      saved.length === count &&
      saved.every((v) => typeof v === 'number' && v >= 88 && v <= 1200)
    ) {
      widths = saved
      userCustomized = true
    }
  } catch {}
  const group = document.createElement('colgroup')
  cols = widths.map(() => document.createElement('col'))
  group.append(...cols)
  table.prepend(group)
  const controller = new AbortController()
  cleanup = () => controller.abort()
  columnNames = []
  Array.from(head.cells).forEach((cell, i) => {
    cell.setAttribute('scope', 'col')
    cell.classList.add('resizable-heading')
    const name = (cell.textContent || '').trim()
    columnNames.push(name)
    const fallbackName = name || `${t.value.tableColumnPrefix}${i + 1}${t.value.tableColumnSuffix}`
    const handle = document.createElement('button')
    handle.type = 'button'
    handle.className = 'column-resizer'
    handle.setAttribute('role', 'separator')
    handle.setAttribute('aria-orientation', 'vertical')
    handle.setAttribute(
      'aria-label',
      `${t.value.tableResizeAriaPrefix}${fallbackName}${t.value.tableResizeAriaSuffix}`,
    )
    handle.setAttribute('aria-valuemin', '88')
    handle.setAttribute('aria-valuemax', '1200')
    handle.setAttribute('aria-controls', tableId)
    handle.title = t.value.tableResizeHint
    cell.append(handle)
    handles.push(handle)
    handle.addEventListener(
      'keydown',
      (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
        e.preventDefault()
        setWidth(
          i,
          e.key === 'Home'
            ? 88
            : e.key === 'End'
              ? 1200
              : widths[i] + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 5 : 20),
        )
      },
      { signal: controller.signal },
    )
    handle.addEventListener(
      'pointerdown',
      (e) => {
        e.preventDefault()
        activeStop?.()
        const start = e.clientX
        const initial = widths[i]
        handle.focus()
        handle.setPointerCapture(e.pointerId)
        const move = (event: PointerEvent) => setWidth(i, initial + event.clientX - start, false)
        const stop = () => {
          handle.removeEventListener('pointermove', move)
          handle.removeEventListener('pointerup', stop)
          handle.removeEventListener('pointercancel', stop)
          save()
          activeStop = undefined
        }
        activeStop = stop
        handle.addEventListener('pointermove', move)
        handle.addEventListener('pointerup', stop)
        handle.addEventListener('pointercancel', stop)
      },
      { signal: controller.signal },
    )
  })
  apply()

  if (typeof ResizeObserver !== 'undefined' && root.value) {
    resizeObserver = new ResizeObserver(() => {
      refitToContainer()
    })
    resizeObserver.observe(root.value)
  }
})

onBeforeUnmount(() => {
  activeStop?.()
  cleanup?.()
  resizeObserver?.disconnect()
})
</script>

<template>
  <section
    ref="root"
    class="adjustable-table"
    :class="{ 'is-collapsed': rowCount > 12 && !expanded, 'is-expanded': wide }"
    :aria-label="label"
  >
    <div class="table-toolbar">
      <span>
        {{ label }}<small v-if="rowCount"> · {{ rowCount }} {{ t.tableRowsUnit }}</small>
      </span>
      <Toolbar class="table-actions" :aria-label="`${label} ${t.tableControlsAria}`">
        <ToolbarButton @click="reset">{{ t.tableReset }}</ToolbarButton>
        <Toggle
          :pressed="wide"
          :aria-label="`${label} ${t.tableExpand}`"
          @pressed-change="onWideChange"
        >
          {{ wide ? t.tableRestore : t.tableExpand }}
        </Toggle>
      </Toolbar>
    </div>
    <p class="table-instruction">{{ t.tableInstruction }}</p>
    <div ref="scrollEl" class="table-scroll" tabindex="0" :aria-label="label">
      <slot />
    </div>
    <Button
      v-if="rowCount > 12"
      class="show-rows"
      :aria-expanded="expanded"
      :aria-controls="tableId"
      @click="expanded = !expanded"
    >
      {{ expanded ? t.tableCollapse : `${t.tableShowAllPrefix}${rowCount}${t.tableShowAllSuffix}` }}
    </Button>
    <span class="sr-only" role="status" aria-live="polite">{{ announcement }}</span>
  </section>
</template>

<style scoped>
.adjustable-table { border-top: 1px solid #d8d2c7; border-bottom: 1px solid #d8d2c7; max-width: 100%; min-width: 0; margin: 26px 0; background: #faf7f2; }
.table-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 0; font-size: 14px; color: #435366; }
.table-toolbar > span { font-weight: 600; }
.table-toolbar small { font-size: 12px; font-weight: 400; color: #636e7a; }
.table-actions { flex-shrink: 0; }
.table-instruction { font-size: 12px !important; color: #636e7a; margin: 0 0 10px !important; line-height: 1.6 !important; }
.table-scroll { overflow-x: auto; overflow-y: visible; max-width: 100%; overscroll-behavior-x: contain; }
.is-expanded { position: relative; z-index: 1; background: #faf7f2; padding: 4px 16px 8px; margin-left: -16px; margin-right: -16px; max-width: calc(100% + 32px); box-shadow: 0 0 0 1px #c2ccd1; }
.show-rows { display: block; margin: 12px auto; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
.table-scroll:focus-visible { outline: 2px solid #1f5c7a; outline-offset: 2px; }
.table-scroll :deep(table) { display: table !important; border-collapse: collapse; margin: 0 !important; max-width: none !important; font-size: 14px; line-height: 1.78; }
.table-scroll :deep(th) { position: relative; background: #faf7f2; color: #41505d; font: 12px/1.6 var(--vp-font-family-mono); letter-spacing: 0.06em; border-top: 0 !important; border-left: 0 !important; border-right: 0 !important; border-bottom: 2px solid #232a34 !important; padding: 10px 20px 10px 10px !important; vertical-align: top; min-width: 0 !important; }
.table-scroll :deep(td) { border-left: 0 !important; border-right: 0 !important; border-color: #ddd5c9 !important; padding: 11px 10px !important; vertical-align: top; overflow-wrap: anywhere; word-break: normal; min-width: 0 !important; }
.table-scroll :deep(tr) { border: 0 !important; background: transparent !important; }
.table-scroll :deep(code) { white-space: normal; overflow-wrap: anywhere; }
.table-scroll :deep(.resizable-heading) { position: relative; }
.table-scroll :deep(.column-resizer) { position: absolute; top: 0; right: -1px; width: 18px; height: 100%; min-height: 36px; padding: 0; background: transparent; border: 0; cursor: col-resize; touch-action: none; z-index: 3; }
.table-scroll :deep(.column-resizer::after) { content: ''; position: absolute; top: 20%; bottom: 20%; left: 8px; border-left: 2px solid #9bb0ba; }
.table-scroll :deep(.column-resizer:hover::after), .table-scroll :deep(.column-resizer:focus-visible::after) { border-color: #245b75; border-left-width: 3px; }
.table-scroll :deep(.column-resizer:focus-visible) { outline: 2px solid #1f5c7a; outline-offset: -2px; }
.is-collapsed :deep(tbody tr:nth-child(n + 13)) { display: none; }
@media (max-width: 640px) {
  .table-toolbar { align-items: flex-start; flex-direction: column; gap: 6px; }
  .is-expanded { padding: 0 6px; margin-left: -6px; margin-right: -6px; max-width: calc(100% + 12px); }
}
</style>
