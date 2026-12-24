<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter, withBase } from 'vitepress'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  CommandSeparator,
} from '@ui-sdk/vue/command'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
} from '@ui-sdk/vue/dialog'
import { GLOSSARY_ENTRIES } from '../lib/glossary'
import { LAB_ENTRIES } from '../labs/registry'
import { useI18n } from '../lib/i18n'
import { withLocalePrefix } from '../lib/locale-routes'

interface SectionEntry {
  id: string
  locale: string
  book: string
  chapter: string
  title: string
  link: string
  keywords: string[]
}

interface FigureSearchEntry {
  id: string
  figureId: string
  book: string
  label: string
  title: string
  link: string
  keywords: string[]
}

interface SearchIndexData {
  sections: SectionEntry[]
  figures: FigureSearchEntry[]
}

let cachedIndex: SearchIndexData | null = null
let pendingFetch: Promise<SearchIndexData> | null = null

async function loadSearchIndex(): Promise<SearchIndexData> {
  if (cachedIndex) return cachedIndex
  if (typeof fetch === 'undefined') return { sections: [], figures: [] }
  if (!pendingFetch) {
    pendingFetch = fetch(withBase('/figure-data/_search-index.json'))
      .then((res) => (res.ok ? (res.json() as Promise<SearchIndexData>) : { sections: [], figures: [] }))
      .then((parsed) => {
        cachedIndex = parsed
        return parsed
      })
      .catch(() => ({ sections: [], figures: [] }))
  }
  return pendingFetch
}

const router = useRouter()
const { locale, t } = useI18n()
const open = ref(false)
const query = ref('')
const data = ref<SearchIndexData>(cachedIndex || { sections: [], figures: [] })

function ensureIndexLoaded() {
  if (cachedIndex) {
    data.value = cachedIndex
    return
  }
  void loadSearchIndex().then((loaded) => {
    data.value = loaded
  })
}

watch(open, (isOpen) => {
  if (isOpen) ensureIndexLoaded()
})

const localeSections = computed(() => {
  const matched = data.value.sections.filter((s) => s.locale === locale.value)
  return matched.length ? matched : data.value.sections
})

const labItems = computed(() =>
  LAB_ENTRIES.map((lab) => {
    const bareRoute = locale.value === 'zh-CN' ? lab.routeZh : lab.routeCanonical
    const localized = withLocalePrefix(locale.value, bareRoute)
    const hash = lab.figureId === 'Z.0' ? '' : `#fig-${lab.figureId.replace(/[^a-zA-Z0-9._-]/g, '_')}`
    return {
      value: `lab:${lab.figureId}`,
      label: `${lab.figureId} · ${lab.titles[locale.value] || lab.titles.en}`,
      meta: `${lab.book} · ${lab.badge}`,
      link: `${localized}${hash}`,
      keywords: [
        ...lab.keywords,
        lab.titles.en,
        lab.titles['zh-CN'],
        lab.titles.ja,
        lab.titles.ko,
        lab.book,
        'lab',
        'interactive',
      ].filter(Boolean),
    }
  }),
)

const glossaryItems = computed(() =>
  GLOSSARY_ENTRIES.map((g) => {
    const bareRoute = locale.value === 'zh-CN' ? g.link : g.linkEn || g.link
    return {
      value: `glossary:${g.id}`,
      label: g.term[locale.value],
      meta: g.book,
      link: withLocalePrefix(locale.value, bareRoute),
      keywords: [
        g.term.en,
        g.term['zh-CN'],
        g.term.ja,
        g.term.ko,
        g.book,
        g.summary[locale.value],
        g.source || '',
      ].filter(Boolean),
    }
  }),
)

const figureItems = computed(() =>
  data.value.figures.map((fig) => ({
    ...fig,
    localizedLink: fig.link.startsWith('/zh-CN/') ? fig.link : `/zh-CN${fig.link}`,
  })),
)

const linkByValue = computed(() => {
  const map = new Map<string, string>()
  for (const item of labItems.value) map.set(item.value, item.link)
  for (const sec of localeSections.value) map.set(sec.id, sec.link)
  for (const fig of figureItems.value) map.set(fig.id, fig.localizedLink)
  for (const g of glossaryItems.value) map.set(g.value, g.link)
  return map
})

function onAction(value: string) {
  const target = linkByValue.value.get(value)
  open.value = false
  query.value = ''
  if (!target) return
  void router.go(withBase(target))
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogTrigger
      class="cmd-trigger"
      shortcut="mod+k"
      :aria-label="t.searchAria"
      @pointerenter="ensureIndexLoaded"
      @focus="ensureIndexLoaded"
    >
      <span>{{ t.searchTrigger }}</span>
      <DialogShortcut />
    </DialogTrigger>
    <DialogBackdrop />
    <DialogContent class="cmd-dialog">
      <div class="cmd-head">
        <div>
          <DialogTitle>{{ t.searchTitle }}</DialogTitle>
          <DialogDescription>{{ t.searchDesc }}</DialogDescription>
        </div>
        <DialogClose>{{ t.close }}</DialogClose>
      </div>

      <Command v-model:query="query" @action="onAction">
        <CommandInput
          :aria-label="t.searchAria"
          :placeholder="t.searchPlaceholder"
        />
        <CommandEmpty>{{ t.searchEmpty }}</CommandEmpty>
        <CommandList>
          <CommandGroup>
            <CommandGroupLabel>{{ t.searchGroupLabs }} ({{ labItems.length }})</CommandGroupLabel>
            <CommandItem
              v-for="item in labItems"
              :key="item.value"
              :value="item.value"
              :keywords="item.keywords"
            >
              <CommandItemText>{{ item.label }}</CommandItemText>
              <span class="cmd-meta">{{ item.meta }}</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup>
            <CommandGroupLabel>{{ t.searchGroupGlossary }}</CommandGroupLabel>
            <CommandItem
              v-for="g in glossaryItems"
              :key="g.value"
              :value="g.value"
              :keywords="g.keywords"
            >
              <CommandItemText>{{ g.label }}</CommandItemText>
              <span class="cmd-meta">{{ g.meta }}</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator v-if="localeSections.length" />

          <CommandGroup v-if="localeSections.length">
            <CommandGroupLabel>{{ t.searchGroupSections }} ({{ localeSections.length }})</CommandGroupLabel>
            <CommandItem
              v-for="sec in localeSections"
              :key="sec.id"
              :value="sec.id"
              :keywords="sec.keywords"
            >
              <CommandItemText>{{ sec.title }}</CommandItemText>
              <span class="cmd-meta">{{ sec.book }} · {{ sec.chapter }}</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator v-if="figureItems.length" />

          <CommandGroup v-if="figureItems.length">
            <CommandGroupLabel>{{ t.searchGroupFigures }} ({{ figureItems.length }})</CommandGroupLabel>
            <CommandItem
              v-for="fig in figureItems"
              :key="fig.id"
              :value="fig.id"
              :keywords="fig.keywords"
            >
              <CommandItemText>{{ fig.label }} · {{ fig.title }}</CommandItemText>
              <span class="cmd-meta">{{ fig.book }}</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </DialogContent>
  </Dialog>
</template>

<style scoped>
.cmd-trigger {
  min-height: 30px;
  padding: 4px 9px;
  font-size: 12.5px;
}
.cmd-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.cmd-meta {
  font: 400 11px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
  white-space: nowrap;
  flex-shrink: 0;
}
@media (max-width: 640px) {
  .cmd-meta {
    display: none;
  }
}
</style>
