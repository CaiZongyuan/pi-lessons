<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible'
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from '@ui-sdk/vue/segmented-control'
import { Toggle } from '@ui-sdk/vue/toggle'
import { safeFigureId } from '../lib/figure-loader'
import { useReadingLayout } from '../lib/layout'
import { useI18n } from '../lib/i18n'

const props = defineProps<{
  id: string
  label: string
  title: string
  page?: string
  source?: string
  caption?: string
  showCaption?: boolean
  captionId?: string
  notes?: string[]
  sourceText?: string
  hasStaticView?: boolean
  badge?: string
}>()

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const titleId = `fig-title-${uid}`
const anchorId = computed(() => `fig-${safeFigureId(props.id)}`)
const viewMode = ref<'interactive' | 'static'>('interactive')
const { focusWide, setFocusWide } = useReadingLayout()
const { t } = useI18n()
</script>

<template>
  <figure
    :id="anchorId"
    class="book-figure interactive-figure-shell"
    :aria-labelledby="titleId"
    :aria-describedby="captionId"
    :data-figure-id="id"
  >
    <header class="shell-header">
      <div class="shell-title-row">
        <span class="book-figure-label">{{ label }}</span>
        <strong :id="titleId">{{ title }}</strong>
        <span v-if="badge" class="pi-chip teal">{{ badge }}</span>
      </div>
      <div class="shell-header-right">
        <SegmentedControl
          v-if="hasStaticView"
          v-model="viewMode"
          :aria-label="`${title} ${t.labModeInteractive}`"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="interactive">{{ t.labModeInteractive }}</SegmentedControlItem>
          <SegmentedControlItem value="static">{{ t.labModeStatic }}</SegmentedControlItem>
        </SegmentedControl>
        <Toggle
          :pressed="focusWide"
          class="shell-wide-toggle"
          :aria-label="`${title} ${t.fullWidthOff}`"
          @pressed-change="setFocusWide"
        >
          {{ focusWide ? t.fullWidthOn : t.fullWidthOff }}
        </Toggle>
        <span v-if="page" class="book-figure-page">P. {{ page }}</span>
      </div>
    </header>

    <div v-show="viewMode === 'interactive'" class="shell-body">
      <slot />
    </div>
    <div v-if="hasStaticView && viewMode === 'static'" class="shell-body">
      <slot name="static" />
    </div>

    <figcaption v-if="caption && showCaption !== false">{{ caption }}</figcaption>
    <ul v-if="notes?.length" class="figure-notes">
      <li v-for="(note, i) in notes" :key="i">{{ note }}</li>
    </ul>

    <Collapsible v-if="sourceText" class="shell-disclosure">
      <CollapsibleTrigger :aria-label="`${title} · ${t.readSourceText}`">
        <span>{{ t.readSourceText }}</span>
        <span aria-hidden="true">▾</span>
      </CollapsibleTrigger>
      <CollapsiblePanel hidden-until-found>
        <pre class="figure-transcript">{{ sourceText }}</pre>
      </CollapsiblePanel>
    </Collapsible>

    <Collapsible v-if="source" class="shell-disclosure">
      <CollapsibleTrigger :aria-label="`${title} · ${t.sourcesLabel}`">
        <span>{{ t.sourcesLabel }}</span>
        <span aria-hidden="true">▾</span>
      </CollapsibleTrigger>
      <CollapsiblePanel hidden-until-found>
        <p class="book-figure-source">
          {{ source }}<template v-if="page"> · P. {{ page }}</template>
        </p>
      </CollapsiblePanel>
    </Collapsible>
  </figure>
</template>

<style scoped>
.interactive-figure-shell {
  --panel: #f4f1ea;
  --line: #e1dcd1;
  --ink: #232a34;
  border: 1px solid var(--line);
  border-left: 3px solid #24405e;
  background: var(--panel);
  padding: 16px 18px 10px;
  margin: 28px 0;
  min-width: 0;
  max-width: 100%;
  color: var(--ink);
}
.shell-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--line);
}
.shell-title-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}
.shell-header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.shell-wide-toggle {
  min-height: 28px;
  padding: 3px 9px;
  font-size: 12px;
}
@media (max-width: 959px) {
  .shell-wide-toggle {
    display: none;
  }
}
.book-figure-label,
.book-figure-page {
  font: 600 12px/1.4 var(--vp-font-family-mono);
  letter-spacing: 0.1em;
}
.book-figure-page {
  color: #5f6975;
}
.shell-title-row strong {
  font-size: 16px;
  font-weight: 600;
  color: #1f445c;
}
.shell-body {
  min-width: 0;
}
.interactive-figure-shell figcaption {
  font-family: 'Source Serif 4', 'Noto Serif CJK SC', serif;
  font-size: 14px;
  line-height: 1.8;
  color: #505b68;
  margin: 14px 0 8px;
}
.book-figure-source {
  font: 12px/1.7 var(--vp-font-family-mono);
  color: #636e7a;
  overflow-wrap: anywhere;
  margin: 6px 0 10px;
}
.figure-notes {
  font-size: 13px;
  line-height: 1.7;
  padding-left: 18px;
  margin: 8px 0;
}
.shell-disclosure {
  border-top: 1px solid var(--line);
}
.figure-transcript {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font: 12px/1.7 var(--vp-font-family-mono);
  max-height: 320px;
  overflow: auto;
  padding: 10px;
  background: #faf7f2;
  border: 1px solid var(--line);
  margin: 6px 0 10px;
}
@media (max-width: 640px) {
  .interactive-figure-shell {
    padding: 14px 12px 10px;
  }
}
</style>
