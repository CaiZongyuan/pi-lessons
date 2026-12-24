import { mount } from '@vue/test-utils'
import { createAgent, registerTools } from '@ui-sdk/vue/agent'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

vi.mock('vitepress', () => ({
  withBase: (p: string) => p,
  useRoute: () => ({ path: '/pi-104/ch03/agent-loop' }),
  useRouter: () => ({ go: vi.fn() }),
  useData: () => ({ page: ref({ relativePath: 'pi-104/ch03/agent-loop.md' }) }),
}))

import AdjustableTable from '../docs/.vitepress/theme/components/AdjustableTable.vue'
import GlossaryHoverBar from '../docs/.vitepress/theme/components/GlossaryHoverBar.vue'
import InteractiveFigureShell from '../docs/.vitepress/theme/components/InteractiveFigureShell.vue'
import LibraryCommandPalette from '../docs/.vitepress/theme/components/LibraryCommandPalette.vue'
import ManualFigure from '../docs/.vitepress/theme/components/ManualFigure.vue'
import SidebarToggle from '../docs/.vitepress/theme/components/SidebarToggle.vue'

const wrappers: Array<{ unmount: () => void }> = []
const agent = createAgent()

afterEach(() => {
  while (wrappers.length) wrappers.pop()?.unmount()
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

  it('InteractiveFigureShell exposes named view switcher, collapsible comparison, and lightbox dialog', async () => {
    const wrapper = mount(InteractiveFigureShell, {
      attachTo: document.body,
      props: {
        id: '3.1',
        label: 'FIG. 3.1',
        title: '嵌套循环测试',
        image: '/figures/fig-3.1.webp',
        hasStaticView: true,
        badge: '交互模拟',
      },
      slots: {
        default: '<div class="demo-slot">Interactive Body</div>',
        static: '<div class="static-slot">Static Body</div>',
      },
    })
    wrappers.push(wrapper)
    await nextTick()

    const comps = activeSnapshot()
    for (const c of comps) {
      expect(c.label, `${c.component} ${c.ref} has no accessible name`).toBeTruthy()
    }
    const labels = comps.map((c) => c.label)
    expect(labels).toContain('嵌套循环测试 视图模式')
    expect(labels).toContain('全屏原图灯箱')

    const res = await agent.act({
      steps: [{ ref: '嵌套循环测试 视图模式', action: 'setValue', args: ['静态原图结构'] }],
    })
    expect(res.ok, res.error?.message).toBe(true)
    await nextTick()
    expect(wrapper.find('.static-slot').exists()).toBe(true)
  })

  it('LibraryCommandPalette exposes named Dialog trigger and renders searchable groups', async () => {
    const wrapper = mount(LibraryCommandPalette, { attachTo: document.body })
    wrappers.push(wrapper)
    await nextTick()

    const comps = activeSnapshot()
    for (const c of comps) {
      expect(c.label, `${c.component} ${c.ref} has no accessible name`).toBeTruthy()
    }
    expect(comps.some((c) => (c.label ?? '').includes('检索全站章节'))).toBe(true)
  })

  it('GlossaryHoverBar renders contextual concept hover links', async () => {
    const wrapper = mount(GlossaryHoverBar, { attachTo: document.body })
    wrappers.push(wrapper)
    await nextTick()
    expect(wrapper.text()).toContain('Steering 队列')
    expect(wrapper.text()).toContain('agent_settled vs agent_end')
  })

  it('AdjustableTable exposes named toolbar controls to agent', async () => {
    const wrapper = mount(AdjustableTable, {
      attachTo: document.body,
      props: { id: 't1', title: '工具列表' },
      slots: {
        default: '<table><thead><tr><th>名称</th><th>说明</th></tr></thead><tbody><tr><td>read</td><td>读文件</td></tr></tbody></table>',
      },
    })
    wrappers.push(wrapper)
    await nextTick()

    const comps = activeSnapshot()
    for (const c of comps) {
      expect(c.label, `${c.component} ${c.ref} has no accessible name`).toBeTruthy()
    }
    const toggleRes = await agent.act({
      steps: [{ ref: '工具列表 切换宽视图', action: 'toggle' }],
    })
    expect(toggleRes.ok, toggleRes.error?.message).toBe(true)
    await nextTick()
    expect(wrapper.find('.is-expanded').exists()).toBe(true)
  })

  it('ManualFigure 4.1, 4.3, 4.6, 4.8 and patch-example are agent-operable', async () => {
    for (const id of ['4.1', '4.3', '4.6', '4.8', 'patch-example']) {
      const wrapper = mount(ManualFigure, {
        attachTo: document.body,
        props: { id },
      })
      wrappers.push(wrapper)
      await nextTick()
      const comps = activeSnapshot()
      for (const c of comps) {
        expect(c.label, `ManualFigure ${id}: ${c.component} ${c.ref} has no name`).toBeTruthy()
      }
      wrapper.unmount()
      wrappers.pop()
    }
  })

  it('SidebarToggle independently toggles left book directory and right page outline classes', async () => {
    document.documentElement.classList.remove('sidebar-hidden', 'aside-hidden')
    const wrapper = mount(SidebarToggle, { attachTo: document.body })
    wrappers.push(wrapper)
    await nextTick()

    const comps = activeSnapshot()
    const labels = comps.map((c) => c.label)
    expect(labels).toContain('切换左侧书籍目录')
    expect(labels).toContain('切换右侧本页大纲')

    const leftRes = await agent.act({ steps: [{ ref: '切换左侧书籍目录', action: 'toggle' }] })
    expect(leftRes.ok, leftRes.error?.message).toBe(true)
    await nextTick()
    expect(document.documentElement.classList.contains('sidebar-hidden')).toBe(true)
    expect(document.documentElement.classList.contains('aside-hidden')).toBe(false)

    const rightRes = await agent.act({ steps: [{ ref: '切换右侧本页大纲', action: 'toggle' }] })
    expect(rightRes.ok, rightRes.error?.message).toBe(true)
    await nextTick()
    expect(document.documentElement.classList.contains('aside-hidden')).toBe(true)

    // Restore clean state
    await agent.act({ steps: [{ ref: '切换左侧书籍目录', action: 'toggle' }] })
    await agent.act({ steps: [{ ref: '切换右侧本页大纲', action: 'toggle' }] })
    await nextTick()
    expect(document.documentElement.classList.contains('sidebar-hidden')).toBe(false)
    expect(document.documentElement.classList.contains('aside-hidden')).toBe(false)
  })
})
