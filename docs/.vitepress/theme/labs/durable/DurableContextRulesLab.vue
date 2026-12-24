<script setup lang="ts">
import { computed, ref } from 'vue'
import { LayoutGroup, MotionConfig, motion } from 'motion-v'
import { Resizable, ResizableHandle, ResizablePanel } from '@ui-sdk/vue/resizable'
import { ScrollArea, ScrollAreaContent, ScrollAreaViewport } from '@ui-sdk/vue/scroll-area'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@ui-sdk/vue/stepper'

type PresetId = 'capture' | 'fork-mid-tool' | 'edit-outside-head'
type RuleStepId = 'r1-3' | 'r4' | 'r5-6' | 'r7' | 'r8' | 'r9'
type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

interface StoredEntry {
  id: number
  kind: string
  role: 'user' | 'assistant' | 'system' | 'toolResult' | 'meta'
  text: string
  tone: Tone
  headTarget?: number
  editTarget?: number
  editReplacement?: string
  toolCalls?: string[]
  toolCallId?: string
  stopReason?: 'stop' | 'toolUse' | 'aborted' | 'error' | 'deferred'
  noModel?: boolean
}

interface DerivedMessage {
  key: string
  sourceEntryId: number | null
  role: string
  text: string
  tone: Tone
  badge?: string
  synthetic?: boolean
  hoisted?: boolean
  edited?: boolean
  droppedLater?: boolean
}

const PRESETS: Record<PresetId, { label: string; summary: string; entries: StoredEntry[] }> = {
  capture: {
    label: '捕获样本 #8–#20',
    summary: '原书 D.3.2 完整捕获：包含中止响应 #12、乱序工具结果 #14/#16 夹着用户插队 #15、缺失结果的 call-c (#17)、编辑 #19 与头指针摘要 #20。',
    entries: [
      { id: 8, kind: 'pi.user', role: 'user', text: 'What files are in docs/?', tone: 'blue' },
      { id: 9, kind: 'pi.assistant', role: 'assistant', text: 'a.md and b.md.', tone: 'violet', stopReason: 'stop' },
      { id: 10, kind: 'pi.system', role: 'system', text: 'sections: preamble · tools: read', tone: 'teal' },
      { id: 11, kind: 'pi.user', role: 'user', text: 'Fix the typo in a.md and b.md', tone: 'blue' },
      { id: 12, kind: 'pi.assistant', role: 'assistant', text: 'aborted: “I’ll st”', tone: 'rose', stopReason: 'aborted' },
      { id: 13, kind: 'pi.assistant', role: 'assistant', text: 'calls call-a, call-b', tone: 'violet', stopReason: 'toolUse', toolCalls: ['call-a', 'call-b'] },
      { id: 14, kind: 'pi.tool-result', role: 'toolResult', text: 'call-b: “# B teh end”', tone: 'green', toolCallId: 'call-b' },
      { id: 15, kind: 'pi.user', role: 'user', text: 'Also check c.md', tone: 'blue' },
      { id: 16, kind: 'pi.tool-result', role: 'toolResult', text: 'call-a: “# A ok”', tone: 'green', toolCallId: 'call-a' },
      { id: 17, kind: 'pi.assistant', role: 'assistant', text: 'calls call-c', tone: 'violet', stopReason: 'toolUse', toolCalls: ['call-c'] },
      { id: 18, kind: 'app.note', role: 'meta', text: 'data only, no model', tone: 'gray', noModel: true },
      { id: 19, kind: 'app.edit', role: 'meta', text: 'edits: replace #11', tone: 'amber', editTarget: 11, editReplacement: 'Fix the typos in a.md and b.md', noModel: true },
      { id: 20, kind: 'app.summary', role: 'user', text: 'Summary: the user asked what files are in docs/…', tone: 'indigo', headTarget: 10 },
    ],
  },
  'fork-mid-tool': {
    label: 'toolUse 与结果间分叉',
    summary: '示例 09 场景：在发出 call-a 与 call-b 的助手消息 #13 处创建分叉。子对话共享截至 #13 的历史，却没有 #14/#16 结果；Rule 8 在末尾自动合成两条 missing_result！',
    entries: [
      { id: 10, kind: 'pi.system', role: 'system', text: 'sections: preamble · tools: read', tone: 'teal' },
      { id: 11, kind: 'pi.user', role: 'user', text: 'Fix the typos in a.md and b.md', tone: 'blue' },
      { id: 12, kind: 'pi.assistant', role: 'assistant', text: 'error: provider 503', tone: 'rose', stopReason: 'error' },
      { id: 13, kind: 'pi.assistant', role: 'assistant', text: 'calls call-a, call-b（分叉截断点 parent.at = #13）', tone: 'violet', stopReason: 'toolUse', toolCalls: ['call-a', 'call-b'] },
    ],
  },
  'edit-outside-head': {
    label: 'head 之外的 edit',
    summary: '边界验证：#9 处的 edit 位于 head (#10) 范围之前，因此完全不生效；只有范围内的编辑 (#19) 才会替换目标消息！',
    entries: [
      { id: 8, kind: 'pi.user', role: 'user', text: 'Early question before compaction', tone: 'blue' },
      { id: 9, kind: 'app.edit', role: 'meta', text: 'edits: replace #11 → "IGNORED EDIT"（位于 head 之外）', tone: 'rose', editTarget: 11, editReplacement: 'IGNORED EDIT', noModel: true },
      { id: 10, kind: 'pi.system', role: 'system', text: 'sections: preamble · tools: read', tone: 'teal' },
      { id: 11, kind: 'pi.user', role: 'user', text: 'Fix the typo in a.md and b.md', tone: 'blue' },
      { id: 13, kind: 'pi.assistant', role: 'assistant', text: 'calls call-a, call-b', tone: 'violet', stopReason: 'toolUse', toolCalls: ['call-a', 'call-b'] },
      { id: 14, kind: 'pi.tool-result', role: 'toolResult', text: 'call-b: “# B teh end”', tone: 'green', toolCallId: 'call-b' },
      { id: 15, kind: 'pi.user', role: 'user', text: 'Also check c.md', tone: 'blue' },
      { id: 16, kind: 'pi.tool-result', role: 'toolResult', text: 'call-a: “# A ok”', tone: 'green', toolCallId: 'call-a' },
      { id: 19, kind: 'app.edit', role: 'meta', text: 'edits: replace #11（范围内有效）', tone: 'amber', editTarget: 11, editReplacement: 'Fix the typos in a.md and b.md', noModel: true },
      { id: 20, kind: 'app.summary', role: 'user', text: 'Summary: compacted at head #10', tone: 'indigo', headTarget: 10 },
    ],
  },
}

const RULE_STEPS: readonly { id: RuleStepId; short: string; title: string; explanation: string }[] = [
  {
    id: 'r1-3',
    short: 'Rules 1–3 · head 切片',
    title: 'Rules 1–3：查找最新 head 标记并切片活动范围',
    explanation: '找到最新携带 head 的条目（如 #20，head: #10），只读取从该起点到末尾的条目；早于起点的条目（#8、#9）仍在磁盘上，但不再送给模型。',
  },
  {
    id: 'r4',
    short: 'Rule 4 · edits 覆盖',
    title: 'Rule 4：应用活动范围内的编辑（最新优先）',
    explanation: '只有位于 head 范围内的编辑条目才会生效；对同一目标的最新编辑覆盖文本（#19 替换 #11）或隐藏它（omit），且绝不改写原始存储行。',
  },
  {
    id: 'r5-6',
    short: 'Rules 5–6 · head 提升与原地 system',
    title: 'Rules 5–6：head 标记条目前置，pi.system 保留在原写入位置',
    explanation: '带 head 的摘要条目 #20 移至消息队列第 1 位；所有 pi.system 条目（#10）保持原地不搬家，保护前缀缓存与增量语义。',
  },
  {
    id: 'r7',
    short: 'Rule 7 · 工具结果提至 steer 前',
    title: 'Rule 7：按调用顺序将工具结果提前至助手消息后、插队用户消息前',
    explanation: '提供商要求 toolResult 紧贴发出调用的 assistant 消息：#16 (call-a) 与 #14 (call-b) 按调用顺序跃迁至 #13 后方，整体排在用户插队消息 #15 之前！',
  },
  {
    id: 'r8',
    short: 'Rule 8 · 合成 missing_result',
    title: 'Rule 8：为悬挂调用合成错误结果，丢弃孤立结果',
    explanation: '若助手调用（如 #17 的 call-c 或分叉截断的 call-a/b）缺少已存结果，系统合成 isError: true、details.reason="missing_result" 的错误结果，时间戳复制自助手消息。',
  },
  {
    id: 'r9',
    short: 'Rule 9 · 剔除 aborted/error/deferred',
    title: 'Rule 9：排除无 model 条目与中止/报错/延迟助手消息',
    explanation: '最终过滤掉无 model 的条目（#18 app.note、#19 app.edit）及停止原因为 aborted / error / deferred 的助手条目（#12），输出提供商可直接接受的干净请求。',
  },
]

const STEP_RANK: Record<RuleStepId, number> = {
  'r1-3': 1,
  r4: 2,
  'r5-6': 3,
  r7: 4,
  r8: 5,
  r9: 6,
}

const preset = ref<PresetId>('capture')
const activeStep = ref<RuleStepId | null>('r1-3')
const hoveredEntryId = ref<number | null>(null)

const currentPreset = computed(() => PRESETS[preset.value])
const currentStepMeta = computed(
  () => RULE_STEPS.find((s) => s.id === activeStep.value) ?? RULE_STEPS[0],
)
const rank = computed(() => STEP_RANK[currentStepMeta.value.id])

const headInfo = computed(() => {
  const list = currentPreset.value.entries
  const marker = [...list].reverse().find((e) => e.headTarget !== undefined)
  const startId = marker?.headTarget ?? list[0]?.id ?? 0
  return { marker, startId }
})

const activeRangeEntries = computed(() =>
  currentPreset.value.entries.filter((e) => e.id >= headInfo.value.startId),
)

const appliedEdits = computed(() => {
  const map = new Map<number, StoredEntry>()
  if (rank.value < 2) return map
  for (const e of activeRangeEntries.value) {
    if (e.editTarget !== undefined && e.editReplacement !== undefined) {
      map.set(e.editTarget, e)
    }
  }
  return map
})

const derivedMessages = computed<DerivedMessage[]>(() => {
  const range = activeRangeEntries.value
  const edits = appliedEdits.value
  const r = rank.value

  const working: StoredEntry[] = range.slice()
  const marker = headInfo.value.marker

  if (r >= 3 && marker) {
    const idx = working.findIndex((e) => e.id === marker.id)
    if (idx > 0) {
      const [m] = working.splice(idx, 1)
      working.unshift(m)
    }
  }

  let items: DerivedMessage[] = working.map((e) => {
    const edit = edits.get(e.id)
    const isExcludedByR9 =
      Boolean(e.noModel) ||
      e.stopReason === 'aborted' ||
      e.stopReason === 'error' ||
      e.stopReason === 'deferred'

    let badge: string | undefined
    if (r >= 3 && marker && e.id === marker.id) badge = 'rule 5 · head 前置'
    else if (r >= 3 && e.role === 'system') badge = 'rule 6 · 原位保留'
    else if (edit) badge = `rule 4 · 由 #${edit.id} 替换`
    else if (isExcludedByR9) badge = '待 rule 9 剔除'

    return {
      key: `entry-${e.id}`,
      sourceEntryId: e.id,
      role: e.role === 'meta' ? e.kind : e.role,
      text: edit ? edit.editReplacement! : e.text,
      tone: edit ? 'amber' : e.tone,
      badge,
      edited: Boolean(edit),
      droppedLater: isExcludedByR9,
    }
  })

  if (r >= 4) {
    const entryById = new Map(range.map((e) => [e.id, e]))
    const resultMsgByCallId = new Map<string, DerivedMessage>()
    const movedCallIds = new Set<string>()
    for (const msg of items) {
      const src = msg.sourceEntryId !== null ? entryById.get(msg.sourceEntryId) : undefined
      if (src?.toolCallId) resultMsgByCallId.set(src.toolCallId, msg)
    }

    const reordered: DerivedMessage[] = []
    for (const msg of items) {
      const src = msg.sourceEntryId !== null ? entryById.get(msg.sourceEntryId) : undefined
      if (src?.toolCallId && movedCallIds.has(src.toolCallId)) continue
      if (src?.toolCallId) {
        const hasOwnerCall = range.some((c) => c.toolCalls?.includes(src.toolCallId!))
        if (hasOwnerCall) continue
      }

      reordered.push(msg)

      if (src?.toolCalls?.length) {
        for (const callId of src.toolCalls) {
          const found = resultMsgByCallId.get(callId)
          if (found) {
            movedCallIds.add(callId)
            reordered.push({
              ...found,
              hoisted: true,
              badge: callId === 'call-a' ? 'rule 7 · 提至 #15 前' : 'rule 7 · 按调用序对齐',
            })
          } else if (r >= 5) {
            reordered.push({
              key: `synth-${callId}`,
              sourceEntryId: null,
              role: 'toolResult',
              text: `${callId}: Tool result unavailable: history ends before this call completed. (reason: "missing_result")`,
              tone: 'rose',
              badge: 'rule 8 · 合成 isError',
              synthetic: true,
            })
          }
        }
      }
    }
    items = reordered
  }

  if (r >= 6) {
    items = items.filter((m) => !m.droppedLater)
  }

  return items
})

function entryStatus(entry: StoredEntry): { label: string; kind: 'before-head' | 'excluded' | 'head' | 'edited' | 'active' } {
  if (entry.id < headInfo.value.startId) {
    return { label: 'head 之前 · 不发送', kind: 'before-head' }
  }
  if (headInfo.value.marker?.id === entry.id) {
    return { label: `H · head #${entry.headTarget}`, kind: 'head' }
  }
  if (entry.noModel || entry.stopReason === 'aborted' || entry.stopReason === 'error' || entry.stopReason === 'deferred') {
    return {
      label: rank.value >= 6 ? 'rule 9 已剔除' : entry.editTarget ? `edits #${entry.editTarget}` : '不贡献消息',
      kind: 'excluded',
    }
  }
  if (appliedEdits.value.has(entry.id)) {
    return { label: '已被 edit 替换', kind: 'edited' }
  }
  return { label: '在活动范围内', kind: 'active' }
}
</script>

<template>
  <div class="pi-lab durable-context-lab">
    <div class="pi-lab-controls ctx-top-bar">
      <div class="ctx-preset-group">
        <span class="pi-lab-label">对话记录样本预设</span>
        <SegmentedControl v-model:value="preset" aria-label="对话记录样本预设">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="capture">捕获样本 #8–#20</SegmentedControlItem>
          <SegmentedControlItem value="fork-mid-tool">toolUse 与结果间分叉</SegmentedControlItem>
          <SegmentedControlItem value="edit-outside-head">head 之外的 edit</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <span class="pi-chip indigo">
        当前输出 {{ derivedMessages.length }} 条消息
      </span>
    </div>

    <Stepper
      v-model="activeStep"
      :linear="false"
      aria-label="9 条上下文推导规则步骤"
    >
      <StepperList>
        <StepperItem v-for="(step, idx) in RULE_STEPS" :key="step.id" :value="step.id">
          <StepperTrigger>
            <StepperIndicator aria-hidden="true">{{ idx + 1 }}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{{ step.short }}</StepperTitle>
          <StepperSeparator v-if="idx < RULE_STEPS.length - 1" />
        </StepperItem>
      </StepperList>

      <div class="ctx-stepper-actions">
        <StepperPrevious>← 上一步规则</StepperPrevious>
        <StepperNext data-variant="solid">下一步规则 →</StepperNext>
        <span class="ctx-step-hint">{{ currentStepMeta.title }}</span>
      </div>
    </Stepper>

    <Resizable class="ctx-resizable" :default-layout="[48, 52]">
      <ResizablePanel id="ctx-entries" :default-size="48" :min-size="32">
        <div class="pane-head">
          <h4>不可变存储 entries（磁盘只追加）</h4>
          <span class="pi-chip gray">{{ currentPreset.entries.length }} 条</span>
        </div>
        <ScrollArea class="ctx-scroll">
          <ScrollAreaViewport role="region" aria-label="不可变存储 entries 列表">
            <ScrollAreaContent>
              <div class="entry-list">
                <div
                  v-for="entry in currentPreset.entries"
                  :key="entry.id"
                  class="entry-row"
                  :class="[
                    `status-${entryStatus(entry).kind}`,
                    { 'is-linked': hoveredEntryId === entry.id },
                  ]"
                  @mouseenter="hoveredEntryId = entry.id"
                  @mouseleave="hoveredEntryId = null"
                >
                  <div class="entry-row-top">
                    <span class="pi-chip" :class="entry.tone">#{{ entry.id }} {{ entry.kind }}</span>
                    <span class="entry-meta-tag">{{ entryStatus(entry).label }}</span>
                  </div>
                  <p class="entry-text">{{ entry.text }}</p>
                </div>
              </div>
            </ScrollAreaContent>
          </ScrollAreaViewport>
        </ScrollArea>
      </ResizablePanel>

      <ResizableHandle aria-label="调整存储 entries 与派生 messages 面板宽度" />

      <ResizablePanel id="ctx-messages" :default-size="52" :min-size="32">
        <div class="pane-head">
          <h4>派生 context().messages（按规则实时重算）</h4>
          <span class="pi-chip" :class="rank === 6 ? 'forest' : 'teal'">
            {{ rank === 6 ? '提供商就绪 · ' : '中间态 · ' }}{{ derivedMessages.length }} 条
          </span>
        </div>
        <ScrollArea class="ctx-scroll">
          <ScrollAreaViewport role="region" aria-label="派生模型上下文 messages 列表">
            <ScrollAreaContent>
              <MotionConfig reduced-motion="user">
                <LayoutGroup>
                  <div class="msg-list">
                    <motion.div
                      v-for="(msg, idx) in derivedMessages"
                      :key="msg.key"
                      layout
                      :transition="{ type: 'spring', stiffness: 420, damping: 32 }"
                      class="msg-row"
                      :class="{
                        'is-synthetic': msg.synthetic,
                        'is-hoisted': msg.hoisted,
                        'is-dropped': msg.droppedLater,
                        'is-linked': msg.sourceEntryId !== null && hoveredEntryId === msg.sourceEntryId,
                      }"
                      @mouseenter="hoveredEntryId = msg.sourceEntryId"
                      @mouseleave="hoveredEntryId = null"
                    >
                      <div class="msg-row-top">
                        <span class="msg-index">{{ idx + 1 }}</span>
                        <span class="pi-chip" :class="msg.tone">{{ msg.role }}</span>
                        <span v-if="msg.sourceEntryId !== null" class="msg-origin">来自 #{{ msg.sourceEntryId }}</span>
                        <span v-else class="msg-origin synth-origin">无对应条目（合成）</span>
                        <span v-if="msg.badge" class="pi-chip" :class="msg.synthetic ? 'rose' : msg.hoisted ? 'forest' : 'amber'">
                          {{ msg.badge }}
                        </span>
                      </div>
                      <p class="msg-text">{{ msg.text }}</p>
                    </motion.div>
                  </div>
                </LayoutGroup>
              </MotionConfig>
            </ScrollAreaContent>
          </ScrollAreaViewport>
        </ScrollArea>
      </ResizablePanel>
    </Resizable>

    <div
      class="pi-lab-invariant"
      :class="rank === 4 ? 'tone-teal' : rank === 5 ? 'tone-amber' : 'tone-teal'"
    >
      <strong>{{ currentStepMeta.short }}：</strong>{{ currentStepMeta.explanation }}
      <div class="preset-sub-note">{{ currentPreset.summary }}</div>
    </div>
  </div>
</template>

<style scoped>
:deep([data-slot="stepper-item"]) {
  position: relative;
  padding: 4px 10px 4px 6px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
}

:deep([data-slot="stepper-item"][data-current]) {
  background: var(--ui-primary);
  border-color: var(--ui-primary);
  color: var(--ui-primary-foreground);
  font-weight: 600;
}

:deep([data-slot="stepper-item"][data-complete]) {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
}

:deep([data-slot="stepper-trigger"]) {
  min-height: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
}

:deep([data-slot="stepper-trigger"]::after) {
  content: "";
  position: absolute;
  inset: 0;
}

:deep([data-slot="stepper-title"]) {
  font: 500 12.5px/1.3 var(--vp-font-family-base);
  color: inherit;
  pointer-events: none;
}

:deep([data-slot="stepper-item"][data-current] [data-slot="stepper-indicator"]) {
  background: rgba(255, 255, 255, 0.22);
}

:deep([data-slot="stepper-separator"]) {
  display: none;
}

.ctx-top-bar {
  justify-content: space-between;
  align-items: flex-end;
}

.ctx-preset-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ctx-stepper-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.ctx-step-hint {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ui-primary);
}

.ctx-resizable {
  min-height: 360px;
}

.ctx-scroll {
  max-height: 380px;
}

.pane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.pane-head h4 {
  margin: 0;
  font: 600 12px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}

.entry-list,
.msg-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.entry-row,
.msg-row {
  padding: 7px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-background);
  transition: border-color 0.14s ease, background-color 0.14s ease;
}

.entry-row.status-before-head {
  background: repeating-linear-gradient(
    -45deg,
    var(--ui-surface),
    var(--ui-surface) 5px,
    var(--ui-muted) 5px,
    var(--ui-muted) 10px
  );
  opacity: 0.62;
}

.entry-row.status-excluded,
.msg-row.is-dropped {
  border-style: dashed;
  opacity: 0.68;
}

.entry-row.status-head {
  border-left: 3px solid var(--pi-indigo-border);
  background: var(--pi-indigo-bg);
}

.entry-row.status-edited {
  border-left: 3px solid var(--pi-amber-border);
}

.msg-row.is-hoisted {
  border-left: 3px solid var(--pi-forest-border);
  background: var(--pi-forest-bg);
}

.msg-row.is-synthetic {
  border: 1.5px solid var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.entry-row.is-linked,
.msg-row.is-linked {
  border-color: var(--ui-primary);
  box-shadow: 0 0 0 1px var(--ui-primary);
}

.entry-row-top,
.msg-row-top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 3px;
}

.entry-meta-tag,
.msg-origin {
  font: 500 11px/1.2 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}

.synth-origin {
  color: var(--pi-rose-ink);
  font-weight: 600;
}

.msg-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  border-radius: 999px;
  background: var(--ui-primary);
  color: var(--ui-primary-foreground);
  font: 700 11px/1 var(--vp-font-family-mono);
}

.entry-text,
.msg-text {
  margin: 0;
  font: 400 12px/1.45 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}

.preset-sub-note {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--ui-muted-foreground);
}
</style>
