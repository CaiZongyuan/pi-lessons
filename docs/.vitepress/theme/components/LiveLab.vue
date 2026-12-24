<script setup lang="ts">
import { computed } from 'vue'
import { getLabComponent, getLabEntry } from '../labs/registry'
import InteractiveFigureShell from './InteractiveFigureShell.vue'

const props = defineProps<{
  id: string
  label?: string
  title?: string
  source?: string
  caption?: string
}>()

const entry = computed(() => getLabEntry(props.id))
const comp = computed(() => getLabComponent(props.id))
</script>

<template>
  <InteractiveFigureShell
    v-if="entry && comp"
    :id="entry.figureId"
    :label="label || `LAB ${entry.figureId}`"
    :title="title || entry.title"
    :source="source || entry.source"
    :caption="caption || entry.caption"
    :badge="entry.badge"
    :has-static-view="false"
  >
    <component :is="comp" v-bind="entry.props || {}" />
  </InteractiveFigureShell>
  <div v-else class="figure-missing" role="alert">交互实验室 {{ id }} 未注册。</div>
</template>
