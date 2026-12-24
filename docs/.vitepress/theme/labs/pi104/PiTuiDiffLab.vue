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
import { useLocalizedCopy } from '../../lib/i18n'
import { PI_TUI_DIFF_LAB_COPY } from './PiTuiDiffLab.i18n'

type RendererMode = 'fullscreen' | 'regular'
type MutationId = 'edit-viewport' | 'edit-scrollback' | 'resize-width' | 'overwidth' | 'shrink-clear'
type OverwidthFrame = 'frame1' | 'frame2'

const copy = useLocalizedCopy(PI_TUI_DIFF_LAB_COPY)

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
  const c = copy.value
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
      bytesHint = c.outcomes.editViewportRegular.bytesHint
      invariantTone = 'teal'
      invariantText = c.outcomes.editViewportRegular.invariantText
    } else {
      ansiOutput =
        '"\\u001b[?2026h\\u001b[2;1H\\u001b[2KBETA                \\u001b[0m\\u001b]8;;\\u0007\\u001b[?2026l"'
      bytesHint = c.outcomes.editViewportAlt.bytesHint
      invariantTone = 'teal'
      invariantText = c.outcomes.editViewportAlt.invariantText
    }
  } else if (m === 'edit-scrollback') {
    scrollbackRows = [
      { row: -2, text: 'user> list files*   ', changed: true },
      { row: -1, text: 'tool> 3 entries ok  ', changed: false },
    ]
    winningRow = 7
    if (isRegular) {
      scrollbackWiped = true
      ansiOutput = c.outcomes.editScrollbackRegular.ansiOutput
      bytesHint = c.outcomes.editScrollbackRegular.bytesHint
      invariantTone = 'rose'
      invariantText = c.outcomes.editScrollbackRegular.invariantText
    } else {
      ansiOutput = c.outcomes.editScrollbackAlt.ansiOutput
      bytesHint = c.outcomes.editScrollbackAlt.bytesHint
      invariantTone = 'teal'
      invariantText = c.outcomes.editScrollbackAlt.invariantText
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
      ansiOutput = c.outcomes.resizeWidthRegular.ansiOutput
      bytesHint = c.outcomes.resizeWidthRegular.bytesHint
      invariantTone = 'rose'
      invariantText = c.outcomes.resizeWidthRegular.invariantText
    } else {
      ansiOutput =
        '"\\u001b[?2026h\\u001b[1;1H\\u001b[2Kalpha           …\\u001b[6;1H\\u001b[2Kpi 1.0.4 · ready\\u001b[?2026l"'
      bytesHint = c.outcomes.resizeWidthAlt.bytesHint
      invariantTone = 'teal'
      invariantText = c.outcomes.resizeWidthAlt.invariantText
    }
  } else if (m === 'overwidth') {
    const raw25 = '12345678901234567890OVER!'
    if (isRegular) {
      if (overwidthFrame.value === 'frame1') {
        winningRow = 1
        lines[2] = { row: 3, text: raw25, state: 'overflow' }
        ansiOutput =
          '"\\u001b[?2026halpha               \\u001b[0m\\u001b]8;;\\u0007\\r\\nbeta                \\u001b[0m\\u001b]8;;\\u0007\\r\\n12345678901234567890OVER!\\u001b[0m\\u001b]8;;\\u0007…\\u001b[?2026l"'
        bytesHint = c.outcomes.overwidthRegularFrame1.bytesHint
        invariantTone = 'amber'
        invariantText = c.outcomes.overwidthRegularFrame1.invariantText
      } else {
        winningRow = 8
        crashed = true
        lines[2] = { row: 3, text: raw25, state: 'overflow' }
        ansiOutput = c.outcomes.overwidthRegularFrame2.ansiOutput
        bytesHint = c.outcomes.overwidthRegularFrame2.bytesHint
        invariantTone = 'rose'
        invariantText = c.outcomes.overwidthRegularFrame2.invariantText
      }
    } else {
      winningRow = overwidthFrame.value === 'frame1' ? 1 : 8
      lines[2] = { row: 3, text: raw25.slice(0, 20), state: 'clipped' }
      ansiOutput = c.outcomes.overwidthAlt.ansiOutput
      bytesHint = c.outcomes.overwidthAlt.bytesHint
      invariantTone = 'amber'
      invariantText = c.outcomes.overwidthAlt.invariantText
    }
  } else {
    lines = [
      { row: 1, text: 'alpha               ', state: 'normal' },
      { row: 2, text: 'beta                ', state: 'normal' },
      { row: 3, text: '────────────────────', state: 'normal' },
      { row: 4, text: 'pi 1.0.4 · ready    ', state: 'normal' },
      { row: 5, text: c.shrunkRow5, state: 'cleared' },
      { row: 6, text: c.shrunkRow6, state: 'cleared' },
    ]
    if (isRegular) {
      if (clearOnShrink.value) {
        winningRow = 4
        scrollbackWiped = true
        ansiOutput = c.outcomes.shrinkRegularClear.ansiOutput
        bytesHint = c.outcomes.shrinkRegularClear.bytesHint
        invariantTone = 'rose'
        invariantText = c.outcomes.shrinkRegularClear.invariantText
      } else {
        winningRow = 6
        ansiOutput =
          '"\\u001b[?2026h\\u001b[1B\\r\\u001b[2K\\u001b[1B\\r\\u001b[2K\\u001b[2A\\u001b[?2026l"'
        bytesHint = c.outcomes.shrinkRegularKeep.bytesHint
        invariantTone = 'teal'
        invariantText = c.outcomes.shrinkRegularKeep.invariantText
      }
    } else {
      winningRow = 6
      ansiOutput =
        '"\\u001b[?2026h\\u001b[5;1H\\u001b[2K\\u001b[6;1H\\u001b[2K\\u001b[?2026l"'
      bytesHint = c.outcomes.shrinkAlt.bytesHint
      invariantTone = 'teal'
      invariantText = c.outcomes.shrinkAlt.invariantText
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
        <span class="pi-lab-label">{{ copy.rendererModeLabel }}</span>
        <SegmentedControl
          :value="rendererMode"
          :aria-label="copy.rendererModeAria"
          @value-change="setRendererMode"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="fullscreen">fullscreen · TuiAltScreen</SegmentedControlItem>
          <SegmentedControlItem value="regular">regular · TuiMainScreen</SegmentedControlItem>
        </SegmentedControl>

        <SegmentedControl
          v-if="mutation === 'overwidth'"
          :value="overwidthFrame"
          :aria-label="copy.overwidthFrameAria"
          @value-change="setOverwidthFrame"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="frame1">{{ copy.overwidthFrame1 }}</SegmentedControlItem>
          <SegmentedControlItem value="frame2">{{ copy.overwidthFrame2 }}</SegmentedControlItem>
        </SegmentedControl>

        <label v-if="mutation === 'shrink-clear'" class="pi-field-inline">
          <Switch
            :checked="clearOnShrink"
            :aria-label="copy.clearOnShrinkAria"
            @checked-change="(v: boolean) => (clearOnShrink = v)"
          >
            <SwitchThumb />
          </Switch>
          <span>PI_CLEAR_ON_SHRINK=1</span>
        </label>
      </div>

      <div class="td-row">
        <span class="pi-lab-label">{{ copy.presetLabel }}</span>
        <Toolbar :aria-label="copy.presetToolbarAria">
          <ToolbarButton
            :data-variant="mutation === 'edit-viewport' ? 'solid' : undefined"
            :aria-pressed="mutation === 'edit-viewport'"
            @click="pickMutation('edit-viewport')"
          >
            {{ copy.presets['edit-viewport'] }}
          </ToolbarButton>
          <ToolbarButton
            :data-variant="mutation === 'edit-scrollback' ? 'solid' : undefined"
            :aria-pressed="mutation === 'edit-scrollback'"
            @click="pickMutation('edit-scrollback')"
          >
            {{ copy.presets['edit-scrollback'] }}
          </ToolbarButton>
          <ToolbarButton
            :data-variant="mutation === 'resize-width' ? 'solid' : undefined"
            :aria-pressed="mutation === 'resize-width'"
            @click="pickMutation('resize-width')"
          >
            {{ copy.presets['resize-width'] }}
          </ToolbarButton>
          <ToolbarButton
            :data-variant="mutation === 'overwidth' ? 'solid' : undefined"
            :aria-pressed="mutation === 'overwidth'"
            @click="pickMutation('overwidth')"
          >
            {{ copy.presets.overwidth }}
          </ToolbarButton>
          <ToolbarButton
            :data-variant="mutation === 'shrink-clear' ? 'solid' : undefined"
            :aria-pressed="mutation === 'shrink-clear'"
            @click="pickMutation('shrink-clear')"
          >
            {{ copy.presets['shrink-clear'] }}
          </ToolbarButton>
        </Toolbar>
      </div>
    </div>

    <div class="pi-lab-grid-2">
      <div class="pi-lab-card td-term-card">
        <h4>{{ copy.terminalTitle(sim.widthCols) }}</h4>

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
              {{ sim.scrollbackWiped ? copy.scrollbackWipedTag : copy.scrollbackNormalTag }}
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
              {{ sim.isRegular ? copy.viewportMainTag : copy.viewportAltTag }}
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
            {{ copy.crashBanner }}
          </div>
        </div>
      </div>

      <div class="pi-lab-card">
        <h4>
          {{ sim.isRegular ? copy.ladderTitleMain : copy.ladderTitleAlt }}
        </h4>
        <div v-if="!sim.isRegular" class="td-alt-banner">
          {{ copy.altBanner }}
        </div>
        <ol class="td-ladder" :class="{ 'is-alt': !sim.isRegular }">
          <li
            v-for="row in copy.decisionRows"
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
        <h4>{{ copy.ansiHeading }}</h4>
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
