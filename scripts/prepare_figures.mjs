import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = path.join(root, 'docs')
const figuresDir = path.join(root, 'docs/.vitepress/theme/figures')
const generatedDir = path.join(root, 'docs/.vitepress/theme/generated')
const publicFigureDir = path.join(root, 'docs/public/figure-data')
const glyphsSrc = path.join(root, 'docs/.vitepress/theme/durable-glyphs.json')

const safeId = (id) => String(id).replace(/[^a-zA-Z0-9._-]/g, '_')

fs.mkdirSync(generatedDir, { recursive: true })
fs.rmSync(publicFigureDir, { recursive: true, force: true })
fs.mkdirSync(publicFigureDir, { recursive: true })

const files = fs
  .readdirSync(figuresDir)
  .filter((name) => /^(?:book-|durable-).*\.json$/.test(name))
  .sort()

const metaList = []
let count = 0

for (const file of files) {
  const raw = JSON.parse(fs.readFileSync(path.join(figuresDir, file), 'utf8'))
  const list = Array.isArray(raw) ? raw : raw.figures || []
  for (const fig of list) {
    metaList.push({
      id: fig.id,
      title: fig.title || '',
      label: fig.label || `FIG. ${fig.id}`,
      source: fig.source || '',
      page: fig.page || '',
      caption: fig.caption || '',
      kind: fig.kind || 'diagram',
      width: fig.width || 960,
      height: fig.height || 400,
      theme: fig.theme || undefined,
      notes: fig.notes || undefined,
      reason: fig.reason || undefined,
      sourceText: fig.sourceText || undefined,
      hasNodes: Array.isArray(fig.nodes) && fig.nodes.length > 0,
      hasVectors: Array.isArray(fig.vectorPaths) && fig.vectorPaths.length > 0,
      book: String(fig.id).startsWith('D.') ? 'pi-durable' : 'pi-agent',
    })

    const detail = {
      id: fig.id,
      width: fig.width || 960,
      height: fig.height || 400,
      theme: fig.theme || undefined,
      nodes: fig.nodes || [],
      edges: fig.edges || [],
      vectorPaths: fig.vectorPaths || undefined,
      vectorDefs: fig.vectorDefs || undefined,
      vectorClips: fig.vectorClips || undefined,
    }
    fs.writeFileSync(
      path.join(publicFigureDir, `${safeId(fig.id)}.json`),
      JSON.stringify(detail),
      'utf8',
    )
    count += 1
  }
}

if (fs.existsSync(glyphsSrc)) {
  fs.copyFileSync(glyphsSrc, path.join(publicFigureDir, '_durable-glyphs.json'))
}

fs.writeFileSync(
  path.join(generatedDir, 'figure-meta.json'),
  JSON.stringify(metaList),
  'utf8',
)

const agentNav = JSON.parse(
  fs.readFileSync(path.join(root, 'docs/.vitepress/navigation.json'), 'utf8'),
)
const durableNav = JSON.parse(
  fs.readFileSync(path.join(root, 'docs/.vitepress/durable-navigation.json'), 'utf8'),
)
const roamNav = JSON.parse(
  fs.readFileSync(path.join(root, 'docs/.vitepress/roam-navigation.json'), 'utf8'),
)

function extractFrontmatterTitle(content, fallback) {
  const fm = content.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (fm) {
    const titleMatch = fm[1].match(/^title:\s*(.+)$/m)
    if (titleMatch) return titleMatch[1].trim().replace(/^['"]|['"]$/g, '')
  }
  const h1 = content.match(/^#\s+(.+)$/m)
  return h1 ? h1[1].trim() : fallback
}

function bookNameFromRoute(route) {
  if (route.includes('/pi-agent/')) return 'Pi Agent'
  if (route.includes('/pi-durable/')) return 'Pi Durable'
  if (route.includes('/pi-roam/')) return 'Pi Roam'
  return 'Library'
}

const figureRouteMap = new Map()
const scannedSections = []

function scanMarkdown(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || entry.name === 'public' || entry.name === 'snippets') continue
      scanMarkdown(full)
    } else if (entry.name.endsWith('.md')) {
      const content = fs.readFileSync(full, 'utf8')
      const rel = path
        .relative(docsDir, full)
        .replaceAll('\\', '/')
        .replace(/\.md$/, '')
      const route = rel === 'index' ? '/' : `/${rel.replace(/\/index$/, '/')}`
      for (const match of content.matchAll(/<(?:BookFigure|ManualFigure)\s+id="([^"]+)"/g)) {
        if (!figureRouteMap.has(match[1]) || route.startsWith('/zh-CN/')) {
          figureRouteMap.set(match[1], route)
        }
      }
      let locale = 'en'
      if (route.startsWith('/zh-CN/')) locale = 'zh-CN'
      else if (route.startsWith('/ja/')) locale = 'ja'
      else if (route.startsWith('/ko/')) locale = 'ko'

      if (locale !== 'zh-CN') {
        const title = extractFrontmatterTitle(content, rel)
        const book = bookNameFromRoute(route)
        const chMatch = /\/ch(\d{2})\//.exec(route)
        const chapter = route.endsWith('/zero-to-hero')
          ? '00 · Zero to Hero'
          : route.includes('/changelog')
            ? 'Changelog'
            : route.includes('/contributing')
              ? 'Contributing'
              : route.includes('/reference/')
                ? 'Reference'
                : chMatch
                  ? `Ch ${chMatch[1]}`
                  : route.endsWith('/')
                    ? 'Overview'
                    : 'Guide'
        scannedSections.push({
          id: `sec:${route}`,
          locale,
          book,
          chapter,
          title,
          link: route,
          keywords: [title, book, chapter, route, locale].filter(Boolean).map(String),
        })
      }
    }
  }
}
scanMarkdown(docsDir)

const chapterIndexByBook = {}
const zhSections = [
  {
    id: 'sec:/zh-CN/changelog',
    locale: 'zh-CN',
    book: 'Library',
    chapter: '更新日志',
    title: '更新日志（Changelog）',
    link: '/zh-CN/changelog',
    keywords: ['changelog', '更新日志', 'v1.11.0'],
  },
  {
    id: 'sec:/zh-CN/contributing',
    locale: 'zh-CN',
    book: 'Library',
    chapter: '协作共建',
    title: '参与翻译与协作指南',
    link: '/zh-CN/contributing',
    keywords: ['contributing', '翻译', '共建', '多语言'],
  },
  {
    id: 'sec:/zh-CN/pi-agent/zero-to-hero',
    locale: 'zh-CN',
    book: 'Pi Agent',
    chapter: '00 · Zero to Hero',
    title: '00 · Zero to Hero：从 15 行流式调用到 60 行 Mini-Pi',
    link: '/zh-CN/pi-agent/zero-to-hero',
    keywords: ['zero to hero', '起步课', 'mini-pi', 'pi agent'],
  },
  {
    id: 'sec:/zh-CN/pi-agent/preface',
    locale: 'zh-CN',
    book: 'Pi Agent',
    chapter: '导读',
    title: '如何阅读 Pi Agent',
    link: '/zh-CN/pi-agent/preface',
    keywords: ['preface', '序言', 'pi agent'],
  },
  ...agentNav.map((row) => {
    const key = `agent:${row.chapter}`
    chapterIndexByBook[key] = (chapterIndexByBook[key] || 0) + 1
    const num = `${row.chapter}.${chapterIndexByBook[key]}`
    const link = `/zh-CN${row.link}`
    return {
      id: `sec:${link}`,
      locale: 'zh-CN',
      book: 'Pi Agent',
      chapter: `${row.chapter === 'R' ? 'R' : row.chapter.padStart(2, '0')} · ${row.chapterTitle}`,
      title: `${num} ${row.title}`,
      link,
      keywords: [row.chapterTitle, row.title, num, link].filter(Boolean).map(String),
    }
  }),
  {
    id: 'sec:/zh-CN/pi-durable/zero-to-hero',
    locale: 'zh-CN',
    book: 'Pi Durable',
    chapter: '00 · Zero to Hero',
    title: '00 · Zero to Hero：让 Mini-Pi 扛过任意 SIGKILL',
    link: '/zh-CN/pi-durable/zero-to-hero',
    keywords: ['zero to hero', '起步课', 'SIGKILL', 'pi durable'],
  },
  {
    id: 'sec:/zh-CN/pi-durable/preface',
    locale: 'zh-CN',
    book: 'Pi Durable',
    chapter: '导读',
    title: '如何阅读 Pi Durable',
    link: '/zh-CN/pi-durable/preface',
    keywords: ['preface', '序言', 'pi durable'],
  },
  ...durableNav.map((row) => {
    const link = `/zh-CN${row.link}`
    return {
      id: `sec:${link}`,
      locale: 'zh-CN',
      book: 'Pi Durable',
      chapter: `${row.chapter === 'R' ? 'R' : row.chapter.padStart(2, '0')} · ${row.chapterTitle}`,
      title: `${row.number} ${row.title}`,
      link,
      keywords: [row.chapterTitle, row.title, row.number, link].filter(Boolean).map(String),
    }
  }),
  {
    id: 'sec:/zh-CN/pi-roam/zero-to-hero',
    locale: 'zh-CN',
    book: 'Pi Roam',
    chapter: '00 · Zero to Hero',
    title: '00 · Zero to Hero：从单会话守护进程到一人一台 Pi',
    link: '/zh-CN/pi-roam/zero-to-hero',
    keywords: ['zero to hero', '起步课', 'pi roam', 'chord'],
  },
  {
    id: 'sec:/zh-CN/pi-roam/preface',
    locale: 'zh-CN',
    book: 'Pi Roam',
    chapter: '导读',
    title: '如何阅读 Pi Roam',
    link: '/zh-CN/pi-roam/preface',
    keywords: ['preface', '序言', 'pi roam', 'chord'],
  },
  ...roamNav.map((row) => {
    const link = `/zh-CN${row.link}`
    return {
      id: `sec:${link}`,
      locale: 'zh-CN',
      book: 'Pi Roam',
      chapter: `${row.chapter === 'R' ? 'R' : row.chapter.padStart(2, '0')} · ${row.chapterTitle}`,
      title: `${row.number} ${row.title}`,
      link,
      keywords: [row.chapterTitle, row.title, row.number, link].filter(Boolean).map(String),
    }
  }),
]

const sections = [...scannedSections, ...zhSections]

const figureEntries = metaList
  .filter((f) => figureRouteMap.has(f.id))
  .map((f) => ({
    id: `fig:${f.id}`,
    figureId: f.id,
    book: f.book === 'pi-durable' ? 'Pi Durable' : 'Pi Agent',
    label: f.label,
    title: f.title,
    link: `${figureRouteMap.get(f.id)}#fig-${safeId(f.id)}`,
    keywords: [f.id, f.label, f.title, f.page]
      .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
      .map(String),
  }))

const searchPayload = JSON.stringify({ sections, figures: figureEntries })
fs.writeFileSync(path.join(generatedDir, 'search-index.json'), searchPayload, 'utf8')
fs.writeFileSync(path.join(publicFigureDir, '_search-index.json'), searchPayload, 'utf8')

console.log(
  `Prepared ${count} lazy figure JSONs, ${sections.length} searchable sections across 4 locales, and ${figureEntries.length} searchable figures.`,
)
