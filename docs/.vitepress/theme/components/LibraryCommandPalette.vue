<script setup lang="ts">
import { computed, ref } from 'vue'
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
import searchIndex from '../generated/search-index.json'
import { GLOSSARY_ENTRIES } from '../lib/glossary'
import { LAB_ENTRIES } from '../labs/registry'

interface SectionEntry {
  id: string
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

const router = useRouter()
const open = ref(false)
const query = ref('')

const data = searchIndex as { sections: SectionEntry[]; figures: FigureSearchEntry[] }

const labItems = computed(() =>
  LAB_ENTRIES.map((lab) => ({
    value: `lab:${lab.figureId}`,
    label: `${lab.figureId} · ${lab.title}`,
    meta: `${lab.book} · ${lab.badge}`,
    link: `${lab.route}#fig-${lab.figureId.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
    keywords: [...lab.keywords, lab.book, '交互', '实验室'],
  })),
)

const linkByValue = computed(() => {
  const map = new Map<string, string>()
  for (const item of labItems.value) map.set(item.value, item.link)
  for (const sec of data.sections) map.set(sec.id, sec.link)
  for (const fig of data.figures) map.set(fig.id, fig.link)
  for (const g of GLOSSARY_ENTRIES) map.set(`glossary:${g.id}`, g.link)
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
    <DialogTrigger class="cmd-trigger" shortcut="mod+k" aria-label="检索全站章节、图解与交互实验室">
      <span>检索文库</span>
      <DialogShortcut />
    </DialogTrigger>
    <DialogBackdrop />
    <DialogContent class="cmd-dialog">
      <div class="cmd-head">
        <div>
          <DialogTitle>Pi 技术文库全局检索</DialogTitle>
          <DialogDescription>跨三本书（Pi 1.04 / Pi Durable / Pi Roam）快速定位章节、交互实验室、原书图解编号与核心术语</DialogDescription>
        </div>
        <DialogClose>关闭</DialogClose>
      </div>

      <Command v-model:query="query" @action="onAction">
        <CommandInput
          aria-label="输入章节名、图解编号或术语"
          placeholder="搜索章节、图解（如 3.1 / D.5.3 / R.1）、Chord、Pi Roam、pi-env、pi-schema…"
        />
        <CommandEmpty>未找到匹配的章节、图解或术语。</CommandEmpty>
        <CommandList>
          <CommandGroup>
            <CommandGroupLabel>交互实验室（{{ labItems.length }}）</CommandGroupLabel>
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
            <CommandGroupLabel>核心术语速查</CommandGroupLabel>
            <CommandItem
              v-for="g in GLOSSARY_ENTRIES"
              :key="`glossary:${g.id}`"
              :value="`glossary:${g.id}`"
              :keywords="[g.term, g.book, g.summary, g.source || '']"
            >
              <CommandItemText>{{ g.term }}</CommandItemText>
              <span class="cmd-meta">{{ g.book }}</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup>
            <CommandGroupLabel>全书章节（{{ data.sections.length }}）</CommandGroupLabel>
            <CommandItem
              v-for="sec in data.sections"
              :key="sec.id"
              :value="sec.id"
              :keywords="sec.keywords"
            >
              <CommandItemText>{{ sec.title }}</CommandItemText>
              <span class="cmd-meta">{{ sec.book }} · {{ sec.chapter }}</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup>
            <CommandGroupLabel>原书图解索引（{{ data.figures.length }}）</CommandGroupLabel>
            <CommandItem
              v-for="fig in data.figures"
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
