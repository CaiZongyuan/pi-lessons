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

const { locale, t } = useI18n()
const entry = computed(() => getLabEntry(props.id))
const comp = computed(() => getLabComponent(props.id))
const resolvedTitle = computed(() => {
  if (props.title) return props.title
  if (!entry.value) return ''
  return entry.value.titles[locale.value] || entry.value.titles.en
})
const resolvedCaption = computed(() => {
  if (props.caption) return props.caption
  if (!entry.value?.captions) return undefined
  return entry.value.captions[locale.value] || entry.value.captions.en
})
</script>

<template>
  <InteractiveFigureShell
    v-if="entry && comp"
    :id="entry.figureId"
    :label="label || `LAB ${entry.figureId}`"
    :title="resolvedTitle"
    :source="source || entry.source"
    :caption="resolvedCaption"
    :badge="entry.badge"
    :has-static-view="false"
  >
    <component :is="comp" v-bind="entry.props || {}" />
  </InteractiveFigureShell>
  <div v-else class="figure-missing" role="alert">
    {{ t.labMissingPrefix }}{{ id }}{{ t.labMissingSuffix }}
  </div>
</template>
