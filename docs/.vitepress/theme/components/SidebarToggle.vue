<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useData } from 'vitepress'
import { Toggle } from '@ui-sdk/vue/toggle'
import { useReadingLayout } from '../lib/layout'

const { page } = useData()
const isBookPage = computed(() => page.value.relativePath.startsWith('pi-'))
const { sidebarHidden, asideHidden, initReadingLayout, setSidebarHidden, setAsideHidden } =
  useReadingLayout()

onMounted(() => {
  initReadingLayout()
})
</script>

<template>
  <div v-if="isBookPage" class="layout-fold-controls">
    <Toggle
      :pressed="sidebarHidden"
      class="desktop-sidebar-toggle"
      aria-label="切换左侧书籍目录"
      @pressed-change="setSidebarHidden"
    >
      {{ sidebarHidden ? '显示目录' : '收起目录' }}
    </Toggle>
    <Toggle
      :pressed="asideHidden"
      class="desktop-aside-toggle"
      aria-label="切换右侧本页大纲"
      @pressed-change="setAsideHidden"
    >
      {{ asideHidden ? '显示大纲' : '收起大纲' }}
    </Toggle>
  </div>
</template>

<style scoped>
.layout-fold-controls {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.desktop-sidebar-toggle,
.desktop-aside-toggle {
  min-height: 30px;
  padding: 4px 9px;
  font-size: 12px;
}
@media (max-width: 1279px) {
  .desktop-aside-toggle {
    display: none;
  }
}
@media (max-width: 959px) {
  .layout-fold-controls {
    display: none;
  }
}
</style>
