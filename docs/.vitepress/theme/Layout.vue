<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { MotionConfig } from 'motion-v'
import { mountWebMcpBridge } from './lib/webmcp'
import { useI18n } from './lib/i18n'
import { PiOverflowCostLabAsync } from './labs/registry'
import LibraryCommandPalette from './components/LibraryCommandPalette.vue'
import AgentSnapshotDrawer from './components/AgentSnapshotDrawer.vue'
import SidebarToggle from './components/SidebarToggle.vue'
import GlossaryHoverBar from './components/GlossaryHoverBar.vue'

const { Layout } = DefaultTheme
const { page } = useData()
const { t } = useI18n()

const isAuthCostPage = computed(() =>
  /(?:^|\/)pi-agent\/ch02\/auth-cost-retries\.md$/.test(page.value.relativePath),
)

if (typeof window !== 'undefined') {
  queueMicrotask(() => mountWebMcpBridge())
}
</script>

<template>
  <MotionConfig reduced-motion="user">
    <Layout>
      <template #nav-bar-content-after>
        <div class="pi-nav-tools">
          <LibraryCommandPalette />
          <AgentSnapshotDrawer />
          <SidebarToggle />
        </div>
      </template>

      <template #doc-footer-before>
        <section
          v-if="isAuthCostPage"
          class="pi-supplement-section"
          :aria-label="t.supplementOverflowAria"
        >
          <component :is="PiOverflowCostLabAsync" />
        </section>
        <GlossaryHoverBar />
      </template>
    </Layout>
  </MotionConfig>
</template>
