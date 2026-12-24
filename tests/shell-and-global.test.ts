import { mount } from '@vue/test-utils'
import { createAgent, registerTools } from '@ui-sdk/vue/agent'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

const currentLang = ref('en-US')
const currentRelPath = ref('pi-agent/ch03/agent-loop.md')

vi.mock('vitepress', () => ({
  withBase: (p: string) => p,
  useRoute: () => ({ path: '/pi-agent/ch03/agent-loop' }),
  useRouter: () => ({ go: vi.fn() }),
  useData: () => ({
    lang: currentLang,
    page: ref({ relativePath: currentRelPath.value }),
  }),
}))

import AdjustableTable from '../docs/.vitepress/theme/components/AdjustableTable.vue'
import GlossaryHoverBar from '../docs/.vitepress/theme/components/GlossaryHoverBar.vue'
import InteractiveFigureShell from '../docs/.vitepress/theme/components/InteractiveFigureShell.vue'
import LibraryCommandPalette from '../docs/.vitepress/theme/components/LibraryCommandPalette.vue'
import ManualFigure from '../docs/.vitepress/theme/components/ManualFigure.vue'
import SidebarToggle from '../docs/.vitepress/theme/components/SidebarToggle.vue'
import SourceDisclosure from '../docs/.vitepress/theme/components/SourceDisclosure.vue'
import { mapRouteToLocale } from '../docs/.vitepress/theme/lib/locale-routes'

const wrappers: Array<{ unmount: () => void }> = []
const agent = createAgent()
const HANZI_RE = /[\u4e00-\u9fff]/

afterEach(() => {
  while (wrappers.length) wrappers.pop()?.unmount()
  currentLang.value = 'en-US'
})

function activeSnapshot() {
  return agent
    .snapshot()
    .filter((entry) => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed')
}

describe('Global ui-sdk reading infrastructure & WebMCP compliance', () => {
  it('registers WebMCP tools via document.modelContext', async () => {
    const tools = new Map<string, { execute: (input: object) => unknown }>()
    Object.assign(document, {
      modelContext: {
        registerTool: async (tool: { name: string; execute: (input: object) => unknown }) => {
          tools.set(tool.name, tool)
        },
      },
    })
    const unregister = registerTools(agent, { allow: () => true })
    expect(tools.has('snapshot')).toBe(true)
    expect(tools.has('query')).toBe(true)
    expect(tools.has('act')).toBe(true)
    const snap = await tools.get('snapshot')!.execute({})
    expect(Array.isArray(snap)).toBe(true)
    unregister()
  })

  it('maps routes cleanly across all 4 locales without 404 targets', () => {
    expect(mapRouteToLocale('/pi-durable/ch05/tasks-sleeping-signals', 'ja')).toBe('/ja/pi-durable/ch05/tasks-sleeping-signals')
    expect(mapRouteToLocale('/pi-durable/ch05/tasks-sleeping-signals', 'ko')).toBe('/ko/pi-durable/ch05/tasks-sleeping-signals')
    expect(mapRouteToLocale('/pi-durable/ch05/tasks-sleeping-signals', 'zh-CN')).toBe('/zh-CN/pi-durable/ch05/section-01')
    expect(mapRouteToLocale('/zh-CN/pi-durable/ch05/section-03', 'en')).toBe('/pi-durable/ch05/tasks-sleeping-signals')
    expect(mapRouteToLocale('/zh-CN/pi-durable/ch05/section-03', 'ja')).toBe('/ja/pi-durable/ch05/tasks-sleeping-signals')
    expect(mapRouteToLocale('/zh-CN/pi-durable/ch05/section-03', 'ko')).toBe('/ko/pi-durable/ch05/tasks-sleeping-signals')
    expect(mapRouteToLocale('/zh-CN/pi-agent/system-prompt', 'en')).toBe('/pi-agent/ch04/coding-agent-core')
    expect(mapRouteToLocale('/pi-agent/ch04/coding-agent-core', 'zh-CN')).toBe('/zh-CN/pi-agent/system-prompt')
    expect(mapRouteToLocale('/zh-CN/pi-roam/ch03/roles-world-engine', 'ko')).toBe('/ko/pi-roam/ch03/things-and-world')
    expect(mapRouteToLocale('/ja/pi-roam/ch06/apps-widgets-terminals', 'zh-CN')).toBe('/zh-CN/pi-roam/ch06/page-apps-extensions')
    expect(mapRouteToLocale('/zh-CN/', 'en')).toBe('/')
    expect(mapRouteToLocale('/', 'zh-CN')).toBe('/zh-CN/')
  })

  it('InteractiveFigureShell exposes view switcher and default-collapsed source disclosure without raster lightbox', async () => {
    const wrapper = mount(InteractiveFigureShell, {
      attachTo: document.body,
      props: {
        id: '3.1',
        label: 'FIG. 3.1',
        title: 'Nested Loop Test',
        source: 'packages/agent/src/agent-loop.ts',
        hasStaticView: true,
        badge: 'Interactive · P1',
      },
      slots: {
        default: '<div class="demo-slot">Interactive Body</div>',
        static: '<div class="static-slot">Static Body</div>',
      },
    })
    wrappers.push(wrapper)
    await nextTick()

    expect(wrapper.find('img').exists()).toBe(false)
    const comps = activeSnapshot()
    for (const c of comps) {
      expect(c.label, `${c.component} ${c.ref} has no accessible name`).toBeTruthy()
    }
    const labels = comps.map((c) => c.label)
    expect(labels).toContain('Nested Loop Test Interactive Lab')
    expect(labels).toContain('Nested Loop Test · Sources & References')

    const res = await agent.act({
      steps: [{ ref: 'Nested Loop Test Interactive Lab', action: 'setValue', args: ['Static Diagram'] }],
    })
    expect(res.ok, res.error?.message).toBe(true)
    await nextTick()
    expect(wrapper.find('.static-slot').exists()).toBe(true)
  })

  it('SourceDisclosure defaults to collapsed and opens cleanly via agent act()', async () => {
    const wrapper = mount(SourceDisclosure, {
      attachTo: document.body,
      props: { label: 'Section 1.1' },
      slots: { default: '<p>packages/agent/src/agent-loop.ts:163</p>' },
    })
    wrappers.push(wrapper)
    await nextTick()

    const trigger = wrapper.find('[data-slot="collapsible-trigger"]')
    expect(trigger.attributes('aria-expanded')).toBe('false')

    const res = await agent.act({
      steps: [{ ref: 'Section 1.1 · Sources & References', action: 'open' }],
    })
    expect(res.ok, res.error?.message).toBe(true)
    await nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('true')
  })

  it('LibraryCommandPalette exposes named Dialog trigger and renders searchable groups', async () => {
    const wrapper = mount(LibraryCommandPalette, { attachTo: document.body })
    wrappers.push(wrapper)
    await nextTick()

    const comps = activeSnapshot()
    for (const c of comps) {
      expect(c.label, `${c.component} ${c.ref} has no accessible name`).toBeTruthy()
    }
    expect(comps.some((c) => (c.label ?? '').includes('Search all books'))).toBe(true)
  })

  it('GlossaryHoverBar renders localized concept hover links across all 4 locales', async () => {
    for (const [lang, expected] of [
      ['en-US', 'Steering Queue'],
      ['zh-CN', 'Steering 队列'],
      ['ja-JP', 'Steering キュー'],
      ['ko-KR', 'Steering 큐'],
    ] as const) {
      currentLang.value = lang
      const wrapper = mount(GlossaryHoverBar, { attachTo: document.body })
      wrappers.push(wrapper)
      await nextTick()
      expect(wrapper.text()).toContain(expected)
      if (lang === 'en-US' || lang === 'ko-KR') {
        expect(HANZI_RE.test(wrapper.text()), `Chinese leaked in GlossaryHoverBar (${lang})`).toBe(false)
      }
      wrapper.unmount()
      wrappers.pop()
    }
  })

  it('AdjustableTable exposes named toolbar controls and localizes cleanly across locales', async () => {
    const wrapper = mount(AdjustableTable, {
      attachTo: document.body,
      props: { id: 't1', title: 'Tool List' },
      slots: {
        default: '<table><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td>read</td><td>Read file</td></tr></tbody></table>',
      },
    })
    wrappers.push(wrapper)
    await nextTick()

    expect(HANZI_RE.test(wrapper.html())).toBe(false)
    const comps = activeSnapshot()
    for (const c of comps) {
      expect(c.label, `${c.component} ${c.ref} has no accessible name`).toBeTruthy()
    }
    const toggleRes = await agent.act({
      steps: [{ ref: 'Tool List Expand table', action: 'toggle' }],
    })
    expect(toggleRes.ok, toggleRes.error?.message).toBe(true)
    await nextTick()
    expect(wrapper.find('.is-expanded').exists()).toBe(true)
  })

  it('ManualFigure 4.1, 4.3, 4.6, 4.8 and patch-example are agent-operable and localized across 4 locales', async () => {
    for (const lang of ['en-US', 'zh-CN', 'ja-JP', 'ko-KR'] as const) {
      currentLang.value = lang
      for (const id of ['4.1', '4.3', '4.6', '4.8', 'patch-example']) {
        const wrapper = mount(ManualFigure, {
          attachTo: document.body,
          props: { id },
        })
        wrappers.push(wrapper)
        await nextTick()
        const comps = activeSnapshot()
        for (const c of comps) {
          expect(c.label, `ManualFigure ${id} (${lang}): ${c.component} ${c.ref} has no name`).toBeTruthy()
        }
        if (lang === 'en-US' || lang === 'ko-KR') {
          expect(HANZI_RE.test(wrapper.text()), `Chinese leaked in ManualFigure ${id} (${lang})`).toBe(false)
        }
        wrapper.unmount()
        wrappers.pop()
      }
    }
  })

  it('SidebarToggle independently toggles left book directory and right page outline classes', async () => {
    document.documentElement.classList.remove('sidebar-hidden', 'aside-hidden')
    const wrapper = mount(SidebarToggle, { attachTo: document.body })
    wrappers.push(wrapper)
    await nextTick()

    const comps = activeSnapshot()
    const labels = comps.map((c) => c.label)
    expect(labels).toContain('Toggle left book navigation sidebar')
    expect(labels).toContain('Toggle right page outline')

    const leftRes = await agent.act({
      steps: [{ ref: 'Toggle left book navigation sidebar', action: 'toggle' }],
    })
    expect(leftRes.ok, leftRes.error?.message).toBe(true)
    await nextTick()
    expect(document.documentElement.classList.contains('sidebar-hidden')).toBe(true)
    expect(document.documentElement.classList.contains('aside-hidden')).toBe(false)

    const rightRes = await agent.act({
      steps: [{ ref: 'Toggle right page outline', action: 'toggle' }],
    })
    expect(rightRes.ok, rightRes.error?.message).toBe(true)
    await nextTick()
    expect(document.documentElement.classList.contains('aside-hidden')).toBe(true)

    await agent.act({ steps: [{ ref: 'Toggle left book navigation sidebar', action: 'toggle' }] })
    await agent.act({ steps: [{ ref: 'Toggle right page outline', action: 'toggle' }] })
    await nextTick()
    expect(document.documentElement.classList.contains('sidebar-hidden')).toBe(false)
    expect(document.documentElement.classList.contains('aside-hidden')).toBe(false)
  })
})
