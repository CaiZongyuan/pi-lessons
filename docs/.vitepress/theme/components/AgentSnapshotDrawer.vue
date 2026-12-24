<script setup lang="ts">
import { ref, watch } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from '@ui-sdk/vue/drawer'
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@ui-sdk/vue/scroll-area'
import { getWebMcpAgent } from '../lib/webmcp'
import { useI18n } from '../lib/i18n'

const { t } = useI18n()
const open = ref(false)
const snapshotJson = ref('[]')
const controlCount = ref(0)
const copied = ref(false)

function refreshSnapshot() {
  const agent = getWebMcpAgent()
  if (!agent) {
    snapshotJson.value = '[]'
    controlCount.value = 0
    return
  }
  const list = agent.snapshot().filter((e) => !e.offPage)
  controlCount.value = list.filter((e) => e.component !== 'more' && e.component !== 'closed').length
  snapshotJson.value = JSON.stringify(list, null, 2)
}

watch(open, (isOpen) => {
  if (isOpen) refreshSnapshot()
})

async function copySnapshot() {
  try {
    await navigator.clipboard.writeText(snapshotJson.value)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <Drawer v-model:open="open" side="right">
    <DrawerTrigger class="agent-trigger" :aria-label="t.agentAria">
      {{ t.agentTrigger }}
    </DrawerTrigger>
    <DrawerBackdrop />
    <DrawerContent initial-focus="content">
      <div class="drawer-head">
        <div>
          <DrawerTitle>{{ t.agentTitle }}</DrawerTitle>
          <DrawerDescription>
            {{ t.agentDescPrefix }}{{ controlCount }}{{ t.agentDescSuffix }}
          </DrawerDescription>
        </div>
        <DrawerClose>{{ t.close }}</DrawerClose>
      </div>

      <div class="drawer-actions">
        <Button @click="refreshSnapshot">{{ t.agentRefresh }}</Button>
        <Button @click="copySnapshot">{{ copied ? t.agentCopied : t.agentCopy }}</Button>
      </div>

      <ScrollArea class="drawer-scroll">
        <ScrollAreaViewport role="region" :aria-label="t.agentTitle">
          <ScrollAreaContent>
            <pre class="pi-code-mini">{{ snapshotJson }}</pre>
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar orientation="vertical">
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
      </ScrollArea>
    </DrawerContent>
  </Drawer>
</template>

<style scoped>
.agent-trigger {
  min-height: 30px;
  padding: 4px 9px;
  font-size: 12px;
}
.drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid var(--ui-border);
  padding-bottom: 10px;
}
.drawer-head > div {
  min-width: 0;
  flex: 1 1 auto;
}
.drawer-head :deep([data-slot="drawer-close"]) {
  flex-shrink: 0;
}
.drawer-actions {
  display: flex;
  gap: 8px;
}
.drawer-scroll {
  flex: 1 1 auto;
  min-height: 0;
}
@media (max-width: 959px) {
  .agent-trigger {
    display: none;
  }
}
</style>
