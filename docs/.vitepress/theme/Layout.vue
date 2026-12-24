<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { MotionConfig } from 'motion-v'
import { mountWebMcpBridge } from './lib/webmcp'
import { PiOverflowCostLabAsync } from './labs/registry'
import LibraryCommandPalette from './components/LibraryCommandPalette.vue'
import AgentSnapshotDrawer from './components/AgentSnapshotDrawer.vue'
import SidebarToggle from './components/SidebarToggle.vue'
import GlossaryHoverBar from './components/GlossaryHoverBar.vue'

const { Layout } = DefaultTheme
const { page } = useData()

const isAuthCostPage = computed(
  () => page.value.relativePath === 'pi-104/ch02/auth-cost-retries.md',
)

onMounted(() => {
  mountWebMcpBridge()
})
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
          aria-label="互动补充实验室：请求失败分诊与分级计费悬崖"
        >
          <component :is="PiOverflowCostLabAsync" />
        </section>
        <GlossaryHoverBar />
      </template>
    </Layout>
  </MotionConfig>
</template>
