import { withBase } from 'vitepress'

export interface FigureDetailData {
  id: string
  width: number
  height: number
  theme?: string
  nodes: any[]
  edges: any[]
  vectorPaths?: any[]
  vectorDefs?: any[]
  vectorClips?: any[]
}

const detailCache = new Map<string, Promise<FigureDetailData | null>>()
let glyphsPromise: Promise<Record<string, string>> | null = null

export const safeFigureId = (id: string) => String(id).replace(/[^a-zA-Z0-9._-]/g, '_')

export function loadFigureDetail(id: string): Promise<FigureDetailData | null> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  const existing = detailCache.get(id)
  if (existing) return existing
  const url = withBase(`/figure-data/${safeFigureId(id)}.json`)
  const task = fetch(url)
    .then((res) => (res.ok ? (res.json() as Promise<FigureDetailData>) : null))
    .catch(() => null)
  detailCache.set(id, task)
  return task
}

export function loadDurableGlyphs(): Promise<Record<string, string>> {
  if (typeof window === 'undefined') return Promise.resolve({})
  if (glyphsPromise) return glyphsPromise
  const url = withBase('/figure-data/_durable-glyphs.json')
  glyphsPromise = fetch(url)
    .then((res) => (res.ok ? (res.json() as Promise<Record<string, string>>) : {}))
    .catch(() => ({}))
  return glyphsPromise
}
