<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { withBase } from 'vitepress'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@ui-sdk/vue/dialog'
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from '@ui-sdk/vue/segmented-control'
import { Toggle } from '@ui-sdk/vue/toggle'
import { safeFigureId } from '../lib/figure-loader'
import { useReadingLayout } from '../lib/layout'

const props = defineProps<{
  id: string
  label: string
  title: string
  page?: string
  source?: string
  caption?: string
  showCaption?: boolean
  captionId?: string
  image?: string
  notes?: string[]
  sourceText?: string
  hasStaticView?: boolean
  badge?: string
}>()

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const titleId = `fig-title-${uid}`
const anchorId = computed(() => `fig-${safeFigureId(props.id)}`)
const imageUrl = computed(() => (props.image ? withBase(props.image) : ''))
const viewMode = ref<'interactive' | 'static'>('interactive')
const { focusWide, setFocusWide } = useReadingLayout()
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
          :aria-label="`${title} 视图模式`"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="interactive">交互实验室</SegmentedControlItem>
          <SegmentedControlItem value="static">静态原图结构</SegmentedControlItem>
        </SegmentedControl>
        <Toggle
          :pressed="focusWide"
          class="shell-wide-toggle"
          :aria-label="`${title} 切换全宽阅读视图`"
          @pressed-change="setFocusWide"
        >
          {{ focusWide ? '恢复侧栏' : '全宽阅读' }}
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
      <CollapsibleTrigger>
        <span>读取图中文字</span>
        <span aria-hidden="true">▾</span>
      </CollapsibleTrigger>
      <CollapsiblePanel hidden-until-found>
        <pre class="figure-transcript">{{ sourceText }}</pre>
      </CollapsiblePanel>
    </Collapsible>

    <p v-if="source" class="book-figure-source">
      {{ source }}<template v-if="page"> · 原书第 {{ page }} 页</template>
    </p>

    <div v-if="imageUrl" class="shell-footer-actions">
      <Collapsible class="shell-disclosure shell-compare">
        <CollapsibleTrigger>
          <span>对照原书图片</span>
          <span aria-hidden="true">▾</span>
        </CollapsibleTrigger>
        <CollapsiblePanel hidden-until-found>
          <div class="compare-body">
            <img :src="imageUrl" :alt="`${title}，原书图片`" loading="lazy" />
          </div>
        </CollapsiblePanel>
      </Collapsible>

      <Dialog>
        <DialogTrigger class="lightbox-trigger">全屏原图灯箱</DialogTrigger>
        <DialogBackdrop />
        <DialogContent class="pi-lightbox-dialog" initial-focus="content">
          <div class="lightbox-head">
            <div>
              <DialogTitle>{{ label }} · {{ title }}</DialogTitle>
              <DialogDescription v-if="source">{{ source }}</DialogDescription>
            </div>
            <div class="lightbox-actions">
              <a :href="imageUrl" target="_blank" rel="noopener" class="lightbox-link">新标签页打开 ↗</a>
              <DialogClose>关闭</DialogClose>
            </div>
          </div>
          <div class="lightbox-stage">
            <img :src="imageUrl" :alt="`${title}，全尺寸原图`" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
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
  padding: 16px 18px 12px;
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
  margin: 10px 0 6px;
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
.shell-footer-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  border-top: 1px solid var(--line);
  padding-top: 6px;
}
.shell-compare {
  flex: 1 1 240px;
  border-top: 0;
}
.compare-body img {
  display: block;
  width: 100%;
  height: auto;
  margin: 8px 0 12px;
  border: 1px solid var(--line);
}
.lightbox-trigger {
  margin-top: 3px;
  flex-shrink: 0;
}
.lightbox-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--line);
  padding-bottom: 10px;
}
.lightbox-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.lightbox-link {
  font-size: 13px;
  color: #24405e;
  text-decoration: underline;
}
.lightbox-stage {
  flex: 1 1 auto;
  overflow: auto;
  background: #f4f1ea;
  border: 1px solid var(--line);
  padding: 12px;
}
.lightbox-stage img {
  display: block;
  max-width: none;
  margin: 0 auto;
}
@media (max-width: 640px) {
  .interactive-figure-shell {
    padding: 14px 12px 10px;
  }
}
</style>
