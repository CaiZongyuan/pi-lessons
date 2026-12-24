import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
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
      image: fig.image || '',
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
      book: String(fig.id).startsWith('D.') ? 'pi-durable' : 'pi-104',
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

const pi104Nav = JSON.parse(
  fs.readFileSync(path.join(root, 'docs/.vitepress/navigation.json'), 'utf8'),
)
const durableNav = JSON.parse(
  fs.readFileSync(path.join(root, 'docs/.vitepress/durable-navigation.json'), 'utf8'),
)
const roamNav = JSON.parse(
  fs.readFileSync(path.join(root, 'docs/.vitepress/roam-navigation.json'), 'utf8'),
)

const figureRouteMap = new Map()
function scanMarkdown(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || entry.name === 'public') continue
      scanMarkdown(full)
    } else if (entry.name.endsWith('.md')) {
      const content = fs.readFileSync(full, 'utf8')
      const rel = path
        .relative(path.join(root, 'docs'), full)
        .replaceAll('\\', '/')
        .replace(/\.md$/, '')
      const route = rel === 'index' ? '/' : `/${rel.replace(/\/index$/, '/')}`
      for (const match of content.matchAll(/<(?:BookFigure|ManualFigure)\s+id="([^"]+)"/g)) {
        if (!figureRouteMap.has(match[1])) {
          figureRouteMap.set(match[1], route)
        }
      }
    }
  }
}
scanMarkdown(path.join(root, 'docs'))

const chapterIndexByBook = {}
const sections = [
  {
    id: 'sec:/pi-104/preface',
    book: 'Pi 1.04',
    chapter: '导读',
    title: '如何阅读 Pi 1.04',
    link: '/pi-104/preface',
    keywords: ['preface', '序言', 'pi 1.04'],
  },
  ...pi104Nav.map((row) => {
    const key = `104:${row.chapter}`
    chapterIndexByBook[key] = (chapterIndexByBook[key] || 0) + 1
    const num = `${row.chapter}.${chapterIndexByBook[key]}`
    return {
      id: `sec:${row.link}`,
      book: 'Pi 1.04',
      chapter: `${row.chapter === 'R' ? 'R' : row.chapter.padStart(2, '0')} · ${row.chapterTitle}`,
      title: `${num} ${row.title}`,
      link: row.link,
      keywords: [row.chapterTitle, row.title, num, row.link].filter(Boolean).map(String),
    }
  }),
  {
    id: 'sec:/pi-durable/preface',
    book: 'Pi Durable',
    chapter: '导读',
    title: '如何阅读 Pi Durable',
    link: '/pi-durable/preface',
    keywords: ['preface', '序言', 'pi durable'],
  },
  ...durableNav.map((row) => ({
    id: `sec:${row.link}`,
    book: 'Pi Durable',
    chapter: `${row.chapter === 'R' ? 'R' : row.chapter.padStart(2, '0')} · ${row.chapterTitle}`,
    title: `${row.number} ${row.title}`,
    link: row.link,
    keywords: [row.chapterTitle, row.title, row.number, row.link].filter(Boolean).map(String),
  })),
  {
    id: 'sec:/pi-roam/preface',
    book: 'Pi Roam',
    chapter: '导读',
    title: '如何阅读 Pi Roam',
    link: '/pi-roam/preface',
    keywords: ['preface', '序言', 'pi roam', 'chord', 'p2'],
  },
  ...roamNav.map((row) => ({
    id: `sec:${row.link}`,
    book: 'Pi Roam',
    chapter: `${row.chapter === 'R' ? 'R' : row.chapter.padStart(2, '0')} · ${row.chapterTitle}`,
    title: `${row.number} ${row.title}`,
    link: row.link,
    keywords: [row.chapterTitle, row.title, row.number, row.link].filter(Boolean).map(String),
  })),
]

const figureEntries = metaList
  .filter((f) => figureRouteMap.has(f.id))
  .map((f) => ({
    id: `fig:${f.id}`,
    figureId: f.id,
    book: f.book === 'pi-durable' ? 'Pi Durable' : 'Pi 1.04',
    label: f.label,
    title: f.title,
    link: `${figureRouteMap.get(f.id)}#fig-${safeId(f.id)}`,
    keywords: [f.id, f.label, f.title, f.page].filter((v) => v !== undefined && v !== null && String(v).trim() !== '').map(String),
  }))

fs.writeFileSync(
  path.join(generatedDir, 'search-index.json'),
  JSON.stringify({ sections, figures: figureEntries }),
  'utf8',
)

console.log(
  `Prepared ${count} lazy figure JSONs, ${sections.length} searchable sections, and ${figureEntries.length} searchable figures.`,
)
