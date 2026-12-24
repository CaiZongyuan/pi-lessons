<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import {
  createHoverCardController,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@ui-sdk/vue/hover-card'
import { GLOSSARY_ENTRIES, type GlossaryEntry } from '../lib/glossary'

const { page } = useData()
const card = createHoverCardController<GlossaryEntry>()
const TermContent = HoverCardContent<GlossaryEntry>

const terms = computed(() => {
  const rel = page.value.relativePath || ''
  if (rel.startsWith('pi-roam/')) {
    return GLOSSARY_ENTRIES.filter((t) => t.book === 'Pi Roam' || t.book === '通用')
  }
  if (rel.startsWith('pi-durable/')) {
    return GLOSSARY_ENTRIES.filter((t) => t.book === 'Pi Durable' || t.book === '通用')
  }
  if (rel.startsWith('pi-104/')) {
    return GLOSSARY_ENTRIES.filter((t) => t.book === 'Pi 1.04' || t.book === '通用')
  }
  return []
})
</script>

<template>
  <aside v-if="terms.length" class="glossary-hover-bar" aria-label="本册核心概念浮卡速查">
    <span class="pi-lab-label">核心概念速览（悬停或聚焦预览）</span>
    <div class="glossary-links">
      <HoverCardTrigger
        v-for="item in terms"
        :key="item.id"
        :controller="card"
        :payload="item"
        :href="withBase(item.link)"
        class="glossary-pill"
      >
        {{ item.term }}
      </HoverCardTrigger>
    </div>

    <HoverCard :controller="card" :delay="220" :close-delay="180">
      <TermContent v-slot="{ state }" side="top" align="start" :side-offset="8">
        <template v-if="state.payload">
          <div class="hc-top">
            <strong>{{ state.payload.term }}</strong>
            <span class="pi-chip blue">{{ state.payload.book }}</span>
          </div>
          <p class="hc-summary">{{ state.payload.summary }}</p>
          <p class="hc-detail">{{ state.payload.detail }}</p>
          <p v-if="state.payload.source" class="hc-src">源码位置：<code>{{ state.payload.source }}</code></p>
        </template>
      </TermContent>
    </HoverCard>
  </aside>
</template>

<style scoped>
.glossary-hover-bar {
  margin: 28px 0 12px;
  padding: 12px 14px;
  border: 1px solid var(--ui-border);
  background: var(--ui-surface);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.glossary-links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.glossary-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-background);
  color: var(--ui-primary) !important;
  font: 500 12.5px/1.4 var(--vp-font-family-base);
  text-decoration: none !important;
}
.glossary-pill:hover,
.glossary-pill[data-open] {
  background: var(--pi-blue-bg);
  border-color: var(--pi-blue-border);
}
.hc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.hc-summary {
  margin: 0 0 6px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ui-foreground);
}
.hc-detail {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: var(--ui-muted-foreground);
}
.hc-src {
  margin: 8px 0 0;
  font: 11.5px/1.4 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
</style>
