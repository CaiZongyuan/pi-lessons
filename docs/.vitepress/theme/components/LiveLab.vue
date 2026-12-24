<script setup lang="ts">
import { computed } from 'vue'
import { getLabComponent, getLabEntry } from '../labs/registry'
import { useI18n } from '../lib/i18n'
import InteractiveFigureShell from './InteractiveFigureShell.vue'

const props = defineProps<{
  id: string
  label?: string
  title?: string
  source?: string
  caption?: string
}>()

const { locale } = useI18n()
const entry = computed(() => getLabEntry(props.id))
const comp = computed(() => getLabComponent(props.id))
const resolvedTitle = computed(() => {
  if (props.title) return props.title
  if (!entry.value) return ''
  return locale.value === 'zh-CN' ? entry.value.title : entry.value.titleEn || entry.value.title
})
</script>

<template>
  <InteractiveFigureShell
    v-if="entry && comp"
    :id="entry.figureId"
    :label="label || `LAB ${entry.figureId}`"
    :title="resolvedTitle"
    :source="source || entry.source"
    :caption="caption || entry.caption"
    :badge="entry.badge"
    :has-static-view="false"
  >
    <component :is="comp" v-bind="entry.props || {}" />
  </InteractiveFigureShell>
  <div v-else class="figure-missing" role="alert">Interactive lab {{ id }} is not registered.</div>
</template>
