<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useData } from 'vitepress'
import { Toggle } from '@ui-sdk/vue/toggle'
import { useReadingLayout } from '../lib/layout'
import { useI18n } from '../lib/i18n'

const { page } = useData()
const { t } = useI18n()
const isBookPage = computed(() => /(?:^|\/)(?:pi-agent|pi-durable|pi-roam)\//.test(page.value.relativePath))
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
      :aria-label="t.toggleSidebarAria"
      @pressed-change="setSidebarHidden"
    >
      {{ sidebarHidden ? t.showSidebar : t.hideSidebar }}
    </Toggle>
    <Toggle
      :pressed="asideHidden"
      class="desktop-aside-toggle"
      :aria-label="t.toggleOutlineAria"
      @pressed-change="setAsideHidden"
    >
      {{ asideHidden ? t.showOutline : t.hideOutline }}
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
