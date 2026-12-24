import { defineConfig } from 'vitepress'
import { manualMarkdown } from './manual-markdown'
import navigation from './navigation.json'
import durableNavigation from './durable-navigation.json'
import roamNavigation from './roam-navigation.json'

function buildChapterGroups(
  rows: Array<{ chapter: string; chapterTitle: string; number?: string; title: string; link: string }>,
  order?: string[],
) {
  const chapters = order || [...new Set(rows.map((r) => r.chapter))]
  return chapters.map((chapter) => {
    const items = rows.filter((r) => r.chapter === chapter)
    return {
      text: `${chapter === 'R' ? 'R' : chapter.padStart(2, '0')} · ${items[0].chapterTitle}`,
      collapsed: chapter !== '1',
      items: items.map((r, i) => ({
        text: `${r.number || `${chapter}.${i + 1}`} ${r.title}`,
        link: r.link,
      })),
    }
  })
}

const pi104Groups = buildChapterGroups(navigation, ['1', '2', '3', '4', '5', '6', '7', '8', 'R'])
const durableGroups = buildChapterGroups(durableNavigation)
const roamGroups = buildChapterGroups(roamNavigation)

// PI_PAGES_BASE lets GitHub Pages host the site under /pi-lessons/ while local
// dev keeps the root base. Raw HTML anchors in the supplied Markdown carry
// site-absolute hrefs, so a core rule prefixes them with the same base.
const base = process.env.PI_PAGES_BASE || '/'
const joinBase = (p: string) => (base.endsWith('/') ? base : base + '/') + p.replace(/^\//, '')

export default defineConfig({
  outDir: process.env.PI_BUILD_DIR || undefined,
  base,
  lang: 'zh-CN',
  title: 'Pi · 技术文库',
  description: 'Pi 技术手册中文阅读版（Pi / Pi Durable / Pi Roam v1.11.0）',
  appearance: false,
  cleanUrls: true,
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: joinBase('favicon.svg') }]],
  markdown: {
    theme: 'github-light',
    config(md) {
      md.set({ breaks: false })
      md.core.ruler.push('pi_site_base', (state) => {
        const prefix = base.endsWith('/') ? base : base + '/'
        const fix = (tokens: any[]) => {
          for (const t of tokens) {
            if ((t.type === 'html_block' || t.type === 'html_inline') && /="\/(?!\/)/.test(t.content)) {
              t.content = t.content.replace(/(href|src)="\/(?!\/)/g, `$1="${prefix}`)
            }
            if (t.children) fix(t.children)
          }
        }
        fix(state.tokens)
      })
      manualMarkdown(md)
    },
  },
  themeConfig: {
    logo: '/favicon.svg',
    siteTitle: 'Pi / 技术文库',
    nav: [
      { text: '全部书籍', link: '/' },
      { text: 'Pi 1.04', link: '/pi-104/' },
      { text: 'Pi Durable', link: '/pi-durable/' },
      { text: 'Pi Roam', link: '/pi-roam/' },
    ],
    sidebar: {
      '/pi-104/': [
        {
          text: 'PI 1.04 · v1.11',
          items: [
            { text: '本书目录', link: '/pi-104/' },
            { text: '如何阅读本书', link: '/pi-104/preface' },
          ],
        },
        ...pi104Groups,
      ],
      '/pi-durable/': [
        {
          text: 'PI DURABLE · v1.11',
          items: [
            { text: '本书目录', link: '/pi-durable/' },
            { text: '如何阅读本书', link: '/pi-durable/preface' },
          ],
        },
        ...durableGroups,
      ],
      '/pi-roam/': [
        {
          text: 'PI ROAM · v1.11',
          items: [
            { text: '本书目录', link: '/pi-roam/' },
            { text: '如何阅读本书', link: '/pi-roam/preface' },
          ],
        },
        ...roamGroups,
      ],
    },
    outline: { level: 2, label: '本页目录' },
    docFooter: { prev: '上一节', next: '下一节' },
    sidebarMenuLabel: '书籍目录',
    returnToTopLabel: '返回顶部',
    darkModeSwitchLabel: '配色',
    footer: {
      message: 'PI / TECHNICAL LIBRARY',
      copyright: '中文阅读版 · Pi 1.0.4–1.11.0 · Pi Durable · Pi Roam',
    },
  },
})
