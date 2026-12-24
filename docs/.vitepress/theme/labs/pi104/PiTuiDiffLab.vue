<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'

type RendererMode = 'fullscreen' | 'regular'
type MutationId = 'edit-viewport' | 'edit-scrollback' | 'resize-width' | 'overwidth' | 'shrink-clear'
type OverwidthFrame = 'frame1' | 'frame2'

interface DecisionRow {
  readonly index: number
  readonly condition: string
  readonly action: string
  readonly wipesScrollback: boolean
}

const DECISION_ROWS: readonly DecisionRow[] = [
  { index: 1, condition: '1 · first frame', action: 'write every line, no clear (CSI ?2026h … l)', wipesScrollback: false },
  { index: 2, condition: '2 · width changed', action: 'full redraw: clear screen & scrollback (CSI 2J H 3J)', wipesScrollback: true },
  { index: 3, condition: '3 · height changed, not Termux', action: 'full redraw (Termux 键盘弹出除外)', wipesScrollback: true },
  { index: 4, condition: '4 · clearOnShrink, fewer lines, no overlay', action: 'full redraw (PI_CLEAR_ON_SHRINK=1)', wipesScrollback: true },
  { index: 5, condition: '5 · diff finds no changed line', action: 'move the hardware cursor only', wipesScrollback: false },
  { index: 6, condition: '6 · only deleted lines changed', action: 'move to new end · \\r\\x1b[2K each surplus row', wipesScrollback: false },
  { index: 7, condition: '7 · first change above the viewport', action: 'full redraw（光标无法触及回滚区）', wipesScrollback: true },
  { index: 8, condition: '8 · otherwise', action: 'move with CSI n A/B · rewrite changed rows', wipesScrollback: false },
]

const rendererMode = ref<RendererMode>('regular')
const mutation = ref<MutationId>('edit-viewport')
const overwidthFrame = ref<OverwidthFrame>('frame2')
const clearOnShrink = ref(true)

function setRendererMode(v: string | null) {
  if (v === 'fullscreen' || v === 'regular') rendererMode.value = v
}

function setOverwidthFrame(v: string | null) {
  if (v === 'frame1' || v === 'frame2') overwidthFrame.value = v
}

function pickMutation(next: MutationId) {
  mutation.value = next
  if (next === 'shrink-clear') clearOnShrink.value = true
}

interface TermLine {
  readonly row: number
  readonly text: string
  readonly state: 'normal' | 'changed' | 'cleared' | 'overflow' | 'clipped'
}

const sim = computed(() => {
  const isRegular = rendererMode.value === 'regular'
  const m = mutation.value

  let winningRow = 8
  let scrollbackWiped = false
  let crashed = false
  let ansiOutput = ''
  let bytesHint = ''
  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'
  let invariantText = ''
  let widthCols = 20

  let scrollbackRows = [
    { row: -2, text: 'user> list files    ', changed: false },
    { row: -1, text: 'tool> 3 entries ok  ', changed: false },
  ]

  let lines: TermLine[] = [
    { row: 1, text: 'alpha               ', state: 'normal' },
    { row: 2, text: 'beta                ', state: 'normal' },
    { row: 3, text: 'gamma               ', state: 'normal' },
    { row: 4, text: '────────────────────', state: 'normal' },
    { row: 5, text: '> prompt            ', state: 'normal' },
    { row: 6, text: 'pi 1.0.4 · ready    ', state: 'normal' },
  ]

  if (m === 'edit-viewport') {
    lines[1] = { row: 2, text: 'BETA                ', state: 'changed' }
    winningRow = 8
    if (isRegular) {
      ansiOutput =
        '"\\u001b[?2026h\\u001b[1A\\r\\u001b[2KBETA                \\u001b[0m\\u001b]8;;\\u0007\\u001b[?2026l"'
      bytesHint = '55 字节 · 仅重绘第 2 行（保留回滚历史）'
      invariantTone = 'teal'
      invariantText =
        'TuiMainScreen 命中规则 8（otherwise）：在同步输出块 CSI ? 2026 h/l 内用相对上移 CSI 1A + 清行 CSI 2K 仅重写变更行并追加 SEGMENT_RESET（\\x1b[0m\\x1b]8;;\\x07），原书实测仅 55 字节。'
    } else {
      ansiOutput =
        '"\\u001b[?2026h\\u001b[2;1H\\u001b[2KBETA                \\u001b[0m\\u001b]8;;\\u0007\\u001b[?2026l"'
      bytesHint = '绝对定位 CSI 2;1H + CSI 2K（备用屏幕）'
      invariantTone = 'teal'
      invariantText =
        'TuiAltScreen 在备用屏幕（\\x1b[?1049h）内逐行 diff，直接以绝对坐标 CSI 2;1H 加 CSI 2K 覆写第 2 行，同样包裹在 CSI ? 2026 h/l 同步输出块中。'
    }
  } else if (m === 'edit-scrollback') {
    scrollbackRows = [
      { row: -2, text: 'user> list files*   ', changed: true },
      { row: -1, text: 'tool> 3 entries ok  ', changed: false },
    ]
    winningRow = 7
    if (isRegular) {
      scrollbackWiped = true
      ansiOutput =
        '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Juser> list files*   \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(全量重写全部 8 行)…\\u001b[?2026l"'
      bytesHint = '全量重绘 · 执行 CSI 3J 清空回滚历史'
      invariantTone = 'rose'
      invariantText =
        'TuiMainScreen 命中玫瑰色规则 7（first change above the viewport）：终端硬件光标无法移回已经滚入回滚缓冲区的历史行，只能发出 CSI 2J CSI H CSI 3J 全量清屏并擦除回滚历史！'
    } else {
      ansiOutput =
        '"(视口外 ScrollView 缓冲区已更新；当前可见 6 行无变化，本次输出 0 字节)"'
      bytesHint = '0 字节可见写入 · 主屏幕回滚未受影响'
      invariantTone = 'teal'
      invariantText =
        'TuiAltScreen 由内存中的 ScrollView 管理对话历史：修改视口上方历史行只需更新离屏缓冲区，不会触发全量清屏，更不会抹除主屏幕回滚历史。'
    }
  } else if (m === 'resize-width') {
    widthCols = 16
    winningRow = 2
    lines = [
      { row: 1, text: 'alpha           ', state: 'changed' },
      { row: 2, text: 'beta            ', state: 'changed' },
      { row: 3, text: 'gamma           ', state: 'changed' },
      { row: 4, text: '────────────────', state: 'changed' },
      { row: 5, text: '> prompt        ', state: 'changed' },
      { row: 6, text: 'pi 1.0.4 · ready', state: 'changed' },
    ]
    if (isRegular) {
      scrollbackWiped = true
      ansiOutput =
        '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Jalpha           \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(按 16 列全量重绘)…\\u001b[?2026l"'
      bytesHint = '宽度 20→16 · 触发规则 2 全量重绘 + CSI 3J'
      invariantTone = 'rose'
      invariantText =
        'TuiMainScreen 命中玫瑰色规则 2（width changed）：终端列宽改变会使既有换行全部错位，因此立即发出 CSI 2J CSI H CSI 3J 清除屏幕与回滚历史，并按新宽度重绘全部组件。'
    } else {
      ansiOutput =
        '"\\u001b[?2026h\\u001b[1;1H\\u001b[2Kalpha           …\\u001b[6;1H\\u001b[2Kpi 1.0.4 · ready\\u001b[?2026l"'
      bytesHint = '备用屏幕按 16 列重排 6 行 · 不清主屏回滚'
      invariantTone = 'teal'
      invariantText =
        'TuiAltScreen 以新宽度 16 重新调用 Component.render(16)，在备用屏幕内逐行绝对定位覆写；退出 Pi 时主屏幕原有历史完好无损。'
    }
  } else if (m === 'overwidth') {
    const raw25 = '12345678901234567890OVER!'
    if (isRegular) {
      if (overwidthFrame.value === 'frame1') {
        winningRow = 1
        lines[2] = { row: 3, text: raw25, state: 'overflow' }
        ansiOutput =
          '"\\u001b[?2026halpha               \\u001b[0m\\u001b]8;;\\u0007\\r\\nbeta                \\u001b[0m\\u001b]8;;\\u0007\\r\\n12345678901234567890OVER!\\u001b[0m\\u001b]8;;\\u0007…\\u001b[?2026l"'
        bytesHint = 'DOC ≠ CODE #15：第 1 帧不做宽度校验，直接写出 25 列！'
        invariantTone = 'amber'
        invariantText =
          'DOC ≠ CODE #15（第 1 帧）：TuiMainScreen 的宽度断言只存在于差分路径（tui-main-screen.ts:517），首次全量帧（规则 1）和全量重绘不会检查宽度，导致 25 列超宽行在第 1 帧静默逃逸！'
      } else {
        winningRow = 8
        crashed = true
        lines[2] = { row: 3, text: raw25, state: 'overflow' }
        ansiOutput =
          'CRASH → 写入 pi-tui-crash.log 并调用 stop()\nError: 渲染行 3 超过终端宽度（25 > 20）。\n  at TuiMainScreen.doRender (tui/tui-main-screen.ts:517)'
        bytesHint = 'DOC ≠ CODE #15：第 2 帧差分路径触发崩溃！'
        invariantTone = 'rose'
        invariantText =
          'DOC ≠ CODE #15（第 2 帧）：一旦进入差分路径（规则 8），TuiMainScreen 立刻校验每行 visibleWidth：发现 25 > 20，写入 pi-tui-crash.log、停止 TUI 并抛错！务必用 truncateToWidth() 并在 regular 模式下测试。'
      }
    } else {
      winningRow = overwidthFrame.value === 'frame1' ? 1 : 8
      lines[2] = { row: 3, text: raw25.slice(0, 20), state: 'clipped' }
      ansiOutput =
        '"\\u001b[?2026h\\u001b[3;1H\\u001b[2K12345678901234567890\\u001b[0m\\u001b]8;;\\u0007\\u001b[?2026l"  // 后 5 列 "OVER!" 已被 sliceByColumn 静默裁切'
      bytesHint = 'DOC ≠ CODE #15：TuiAltScreen 静默裁切，两帧均不报错'
      invariantTone = 'amber'
      invariantText =
        'DOC ≠ CODE #15（fullscreen 默认模式）：Pi 默认启用 TuiAltScreen，它通过 sliceByColumn 将 25 列超宽行静默裁切至 20 列（tui-alt-screen.ts:1692），因此会掩盖组件超宽缺陷，直到用户切到 tuiMode: "regular" 才崩溃！'
    }
  } else {
    lines = [
      { row: 1, text: 'alpha               ', state: 'normal' },
      { row: 2, text: 'beta                ', state: 'normal' },
      { row: 3, text: '────────────────────', state: 'normal' },
      { row: 4, text: 'pi 1.0.4 · ready    ', state: 'normal' },
      { row: 5, text: '(原第 5 行已收缩)   ', state: 'cleared' },
      { row: 6, text: '(原第 6 行已收缩)   ', state: 'cleared' },
    ]
    if (isRegular) {
      if (clearOnShrink.value) {
        winningRow = 4
        scrollbackWiped = true
        ansiOutput =
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Jalpha               \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(重写剩余 4 行)…\\u001b[?2026l"'
        bytesHint = 'PI_CLEAR_ON_SHRINK=1 且无浮层 → 规则 4 全量重绘 + CSI 3J'
        invariantTone = 'rose'
        invariantText =
          '开启 PI_CLEAR_ON_SHRINK=1（或 terminal.clearOnShrink）且当前无浮层时，内容行数减少命中玫瑰色规则 4，触发全量重绘并清除回滚历史；关闭它即可对比规则 6 的温和清行。'
      } else {
        winningRow = 6
        ansiOutput =
          '"\\u001b[?2026h\\u001b[1B\\r\\u001b[2K\\u001b[1B\\r\\u001b[2K\\u001b[2A\\u001b[?2026l"'
        bytesHint = 'PI_CLEAR_ON_SHRINK=0 → 规则 6 仅清除多余 2 行（保留回滚）'
        invariantTone = 'teal'
        invariantText =
          '未开启 clearOnShrink 时，内容收缩落入规则 6（only deleted lines changed）：只移动光标到新末尾，用 \\r\\x1b[2K 逐行擦除多余的第 5、6 行，完好保留终端回滚历史。'
      }
    } else {
      winningRow = 6
      ansiOutput =
        '"\\u001b[?2026h\\u001b[5;1H\\u001b[2K\\u001b[6;1H\\u001b[2K\\u001b[?2026l"'
      bytesHint = '备用屏幕仅擦除第 5、6 行'
      invariantTone = 'teal'
      invariantText =
        'TuiAltScreen 在备用屏幕直接用绝对坐标擦除不再占用的第 5、6 行，不涉及回滚缓冲区清理。'
    }
  }

  return {
    isRegular,
    winningRow,
    scrollbackWiped,
    crashed,
    ansiOutput,
    bytesHint,
    invariantTone,
    invariantText,
    widthCols,
    scrollbackRows,
    lines,
  }
})
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls td-controls">
      <div class="td-row">
        <span class="pi-lab-label">渲染器模式</span>
        <SegmentedControl
          :value="rendererMode"
          aria-label="TUI 渲染器模式"
          @value-change="setRendererMode"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="fullscreen">fullscreen · TuiAltScreen</SegmentedControlItem>
          <SegmentedControlItem value="regular">regular · TuiMainScreen</SegmentedControlItem>
        </SegmentedControl>

        <SegmentedControl
          v-if="mutation === 'overwidth'"
          :value="overwidthFrame"
          aria-label="超宽行渲染帧次"
          @value-change="setOverwidthFrame"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="frame1">第 1 帧（全量首次）</SegmentedControlItem>
          <SegmentedControlItem value="frame2">第 2 帧（差分更新）</SegmentedControlItem>
        </SegmentedControl>

        <label v-if="mutation === 'shrink-clear'" class="pi-field-inline">
          <Switch
            :checked="clearOnShrink"
            aria-label="启用 PI_CLEAR_ON_SHRINK 清除回滚"
            @checked-change="(v: boolean) => (clearOnShrink = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>PI_CLEAR_ON_SHRINK=1</span>
        </label>
      </div>

      <div class="td-row">
        <span class="pi-lab-label">帧变更预设</span>
        <Toolbar aria-label="终端帧变更操作">
          <ToolbarButton
            :data-variant="mutation === 'edit-viewport' ? 'solid' : undefined"
            :aria-pressed="mutation === 'edit-viewport'"
            @click="pickMutation('edit-viewport')"
          >
            修改视口内 1 行
          </ToolbarButton>
          <ToolbarButton
            :data-variant="mutation === 'edit-scrollback' ? 'solid' : undefined"
            :aria-pressed="mutation === 'edit-scrollback'"
            @click="pickMutation('edit-scrollback')"
          >
            修改视口上方历史行
          </ToolbarButton>
          <ToolbarButton
            :data-variant="mutation === 'resize-width' ? 'solid' : undefined"
            :aria-pressed="mutation === 'resize-width'"
            @click="pickMutation('resize-width')"
          >
            缩放终端宽度
          </ToolbarButton>
          <ToolbarButton
            :data-variant="mutation === 'overwidth' ? 'solid' : undefined"
            :aria-pressed="mutation === 'overwidth'"
            @click="pickMutation('overwidth')"
          >
            输出 25 列超宽行 (第1帧 vs 第2帧)
          </ToolbarButton>
          <ToolbarButton
            :data-variant="mutation === 'shrink-clear' ? 'solid' : undefined"
            :aria-pressed="mutation === 'shrink-clear'"
            @click="pickMutation('shrink-clear')"
          >
            内容收缩 + PI_CLEAR_ON_SHRINK
          </ToolbarButton>
        </Toolbar>
      </div>
    </div>

    <div class="pi-lab-grid-2">
      <div class="pi-lab-card td-term-card">
        <h4>虚拟终端 {{ sim.widthCols }} × 6 视口</h4>

        <div class="td-terminal" :class="{ 'is-crashed': sim.crashed }">
          <div class="td-ruler">
            <span>{{ sim.widthCols === 20 ? '1····5····10···15···20' : '1····5····10···16' }}</span>
            <span v-if="mutation === 'overwidth' && sim.isRegular" class="td-ruler-over">+5</span>
          </div>

          <div
            v-if="sim.isRegular"
            class="td-scrollback"
            :class="{ 'is-wiped': sim.scrollbackWiped }"
          >
            <div class="td-zone-tag">
              {{ sim.scrollbackWiped ? 'SCROLLBACK · 已执行 CSI 3J 擦除' : 'SCROLLBACK · 历史区（光标不可达）' }}
            </div>
            <div
              v-for="srow in sim.scrollbackRows"
              :key="srow.row"
              class="td-line"
              :class="{ 'line-changed': srow.changed }"
            >
              <span class="td-ln">H</span>
              <span class="td-txt">{{ srow.text }}</span>
            </div>
          </div>

          <div class="td-viewport">
            <div class="td-zone-tag">
              {{ sim.isRegular ? 'VIEWPORT · 主屏幕 6 行' : 'ALT SCREEN (\\x1b[?1049h) · 6 行' }}
            </div>
            <div
              v-for="line in sim.lines"
              :key="line.row"
              class="td-line"
              :class="`line-${line.state}`"
            >
              <span class="td-ln">{{ line.row }}</span>
              <span class="td-txt">
                <template v-if="line.state === 'overflow'">
                  <span>{{ line.text.slice(0, 20) }}</span><mark class="td-over-chars">{{ line.text.slice(20) }}</mark>
                </template>
                <template v-else>{{ line.text }}</template>
              </span>
              <span v-if="line.state === 'clipped'" class="td-clip-badge">✂20</span>
            </div>
          </div>

          <div v-if="sim.crashed" class="td-crash-banner">
            TUI 已停止 · 渲染行 3 超过终端宽度（25 &gt; 20）
          </div>
        </div>
      </div>

      <div class="pi-lab-card">
        <h4>
          {{
            sim.isRegular
              ? 'TuiMainScreen 8 规则决策阶梯（首匹配生效）'
              : 'TuiAltScreen 备用屏幕路径（对照主屏幕 8 规则）'
          }}
        </h4>
        <div v-if="!sim.isRegular" class="td-alt-banner">
          TuiAltScreen 不走主屏幕回滚清屏阶梯：始终在 \x1b[?1049h 内用 sliceByColumn 裁切超宽行，并以 CSI &lt;row&gt;;1H + CSI 2K 更新差异行。
        </div>
        <ol class="td-ladder" :class="{ 'is-alt': !sim.isRegular }">
          <li
            v-for="row in DECISION_ROWS"
            :key="row.index"
            class="td-decision"
            :class="{
              'is-winner': sim.isRegular && sim.winningRow === row.index,
              'is-rose': row.wipesScrollback,
              'is-dim': sim.isRegular && sim.winningRow !== row.index,
            }"
          >
            <strong>{{ row.condition }}</strong>
            <span>{{ row.action }}</span>
          </li>
        </ol>
      </div>
    </div>

    <div class="pi-lab-card">
      <div class="td-ansi-head">
        <h4>实际写出 ANSI 序列 / 异常结果</h4>
        <span class="pi-chip" :class="sim.crashed || sim.scrollbackWiped ? 'rose' : 'indigo'">
          {{ sim.bytesHint }}
        </span>
      </div>
      <pre class="pi-code-mini">{{ sim.ansiOutput }}</pre>
    </div>

    <motion.div
      :key="`${rendererMode}-${mutation}-${overwidthFrame}-${clearOnShrink}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${sim.invariantTone}`"
      aria-live="polite"
    >
      {{ sim.invariantText }}
    </motion.div>
  </div>
</template>

<style scoped>
.td-controls {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.td-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.td-term-card {
  display: flex;
  flex-direction: column;
}

.td-terminal {
  padding: 10px;
  border: 1px solid #2b3442;
  border-radius: 3px;
  background: #1b222c;
  color: #e9edf2;
  font: 400 12px/1.5 var(--vp-font-family-mono);
  overflow-x: auto;
}

.td-terminal.is-crashed {
  border-color: #d45b7a;
  box-shadow: inset 0 0 0 1px #d45b7a;
}

.td-ruler {
  display: flex;
  gap: 2px;
  padding-left: 20px;
  margin-bottom: 6px;
  color: #8b9bb0;
  font-size: 11px;
  white-space: pre;
}

.td-ruler-over {
  color: #ff9ab2;
  font-weight: 700;
}

.td-scrollback {
  padding-bottom: 6px;
  margin-bottom: 6px;
  border-bottom: 1px dashed #475569;
  opacity: 0.78;
}

.td-scrollback.is-wiped {
  background: rgba(156, 51, 79, 0.22);
  border-bottom-color: #e07a95;
}

.td-zone-tag {
  margin-bottom: 3px;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: #93a4ba;
}

.td-scrollback.is-wiped .td-zone-tag {
  color: #ffb3c6;
  font-weight: 600;
}

.td-line {
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: pre;
  padding: 1px 2px;
  border-radius: 2px;
}

.td-ln {
  width: 14px;
  color: #7c8da3;
  text-align: right;
  flex-shrink: 0;
}

.td-txt {
  white-space: pre;
}

.td-line.line-changed {
  background: rgba(95, 154, 154, 0.28);
  color: #d7f5f5;
}

.td-line.line-cleared {
  color: #94a3b8;
  text-decoration: line-through;
  background: rgba(197, 118, 142, 0.16);
}

.td-line.line-overflow {
  background: rgba(197, 118, 142, 0.25);
}

.td-over-chars {
  background: #c53b60;
  color: #fff;
  padding: 0 2px;
}

.td-line.line-clipped {
  background: rgba(190, 148, 66, 0.24);
  color: #fde9be;
}

.td-clip-badge {
  margin-left: 4px;
  padding: 0 4px;
  border-radius: 2px;
  background: #be9442;
  color: #1b222c;
  font-size: 10px;
  font-weight: 700;
}

.td-crash-banner {
  margin-top: 8px;
  padding: 6px 8px;
  border-radius: 2px;
  background: #9c334f;
  color: #fff;
  font-weight: 600;
  font-size: 11.5px;
}

.td-alt-banner {
  margin-bottom: 8px;
  padding: 7px 9px;
  border: 1px solid var(--pi-teal-border);
  border-radius: 2px;
  background: var(--pi-teal-bg);
  color: var(--pi-teal-ink);
  font-size: 12px;
  line-height: 1.45;
}

.td-ladder {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.td-ladder.is-alt {
  opacity: 0.55;
}

.td-decision {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 5px 8px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 11.5px;
  line-height: 1.35;
}

.td-decision strong {
  font: 600 11.5px/1.3 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}

.td-decision span {
  color: var(--ui-muted-foreground);
}

.td-decision.is-dim {
  opacity: 0.48;
}

.td-decision.is-winner {
  border-color: var(--pi-indigo-border);
  border-left: 3px solid var(--pi-indigo-ink);
  background: var(--pi-indigo-bg);
}

.td-decision.is-winner strong,
.td-decision.is-winner span {
  color: var(--pi-indigo-ink);
}

.td-decision.is-winner.is-rose {
  border-color: var(--pi-rose-border);
  border-left: 3px solid var(--pi-rose-ink);
  background: var(--pi-rose-bg);
}

.td-decision.is-winner.is-rose strong,
.td-decision.is-winner.is-rose span {
  color: var(--pi-rose-ink);
}

.td-ansi-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.td-ansi-head h4 {
  margin: 0;
}
</style>
