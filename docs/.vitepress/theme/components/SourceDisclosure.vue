<script setup lang="ts">
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible'
import { useI18n } from '../lib/i18n'

defineProps<{ label?: string }>()
const { t } = useI18n()
</script>

<template>
  <Collapsible class="pi-source-disclosure">
    <CollapsibleTrigger :aria-label="label ? `${label} · ${t.sourcesLabel}` : t.sourcesLabel">
      <span>{{ t.sourcesLabel }}</span>
      <span aria-hidden="true">▾</span>
    </CollapsibleTrigger>
    <CollapsiblePanel hidden-until-found>
      <div class="pi-source-body">
        <slot />
      </div>
    </CollapsiblePanel>
  </Collapsible>
</template>

<style scoped>
.pi-source-disclosure {
  margin: 22px 0;
  border-top: 1px solid #d8d0c4;
}
.pi-source-disclosure :deep([data-slot="collapsible-trigger"]) {
  font: 500 12px/1.6 var(--vp-font-family-mono);
  letter-spacing: 0.08em;
  color: #656f7c;
  min-height: 34px;
  padding: 6px 0;
}
.pi-source-body {
  padding: 6px 0 10px;
  color: #5d6774;
  font: 12px/1.85 var(--vp-font-family-mono);
}
.pi-source-body :deep(p),
.pi-source-body :deep(aside) {
  margin: 4px 0 !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  font: inherit !important;
  color: inherit !important;
}
.pi-source-body :deep(code) {
  color: inherit !important;
  background: #eeeae2 !important;
  font-size: inherit !important;
}
</style>
