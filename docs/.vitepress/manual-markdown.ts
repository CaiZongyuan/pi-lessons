import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import captionPrefixes from './caption-prefixes.json'
import durableCaptions from './durable-table-captions.json'

type CalloutKind = 'takeaway' | 'warning' | 'rule' | 'doc-gap' | 'why' | 'editorial' | 'sources' | 'note'

const CONTAINER_KINDS: Record<string, CalloutKind> = {
  takeaway: 'takeaway',
  footgun: 'warning',
  rule: 'rule',
  'doc-gap': 'doc-gap',
  why: 'why',
  editorial: 'editorial',
  sources: 'sources',
  note: 'note',
}

const DEFAULT_CONTAINER_LABELS: Record<Exclude<CalloutKind, 'sources' | 'note'>, Record<'en' | 'zh-CN' | 'ja' | 'ko', string>> = {
  takeaway: { en: 'What this means', 'zh-CN': '这对你意味着什么', ja: '実務上の意味', ko: '핵심 요점' },
  warning: { en: 'Footgun', 'zh-CN': '易踩的坑', ja: '落とし穴', ko: '주의할 함정' },
  rule: { en: 'Rule of thumb', 'zh-CN': '经验法则', ja: '経験則', ko: '경험 법칙' },
  'doc-gap': { en: 'Doc ≠ Code', 'zh-CN': '文档 ≠ 代码', ja: 'ドキュメント ≠ コード', ko: '문서 ≠ 코드' },
  why: { en: 'Why it matters', 'zh-CN': '为什么重要', ja: 'なぜ重要か', ko: '중요한 이유' },
  editorial: { en: 'Editorial note', 'zh-CN': '核对注', ja: '編集注', ko: '편집 주' },
}

const TAKEAWAY_RE = /^(这对你意味着什么|对你的意义|这意味着什么|WHAT THIS MEANS(?: FOR YOU)?|KEY TAKEAWAY|実務上の意味|要点|ここでの要点|핵심 요점|실무적 의미)/i
const SOURCES_RE = /^(来源|Sources?|出典|ソース|출처)\s*[:：]/i
const WARNING_RE = /^(易踩的坑|陷阱|注意事项|FOOTGUN|WARNING|PITFALL|警告|落とし穴|注意点|함정|주의(?:사항)?)/i
const RULE_RE = /^(经验法则|RULE OF THUMB|経験則|경험 법칙)/i
const DOC_GAP_RE = /^(文档\s*[≠≠]|DOC\s*≠\s*CODE|文档与代码|ドキュメント\s*≠\s*コード|문서\s*≠\s*코드)/i
const EDITORIAL_RE = /^(PDF核对注|PDF 核对注|源文说明|〔源文|EDITORIAL NOTE|編集注|편집 주)/i
const PLAIN_CALLOUT_RE = /^(这对你意味着什么|对你的意义|易踩的坑|经验法则|RULE OF THUMB|DOC\s*≠\s*CODE|文档\s*≠\s*代码|FOOTGUN|WHAT THIS MEANS)/i

function detectLocaleFromEnv(env: any): 'en' | 'zh-CN' | 'ja' | 'ko' {
  const rel = String(env?.relativePath || '').replaceAll('\\', '/')
  if (rel.startsWith('zh-CN/')) return 'zh-CN'
  if (rel.startsWith('ja/')) return 'ja'
  if (rel.startsWith('ko/')) return 'ko'
  return 'en'
}

function registerSemanticContainers(md: any) {
  md.block.ruler.before('fence', 'pi_semantic_container', (state: any, startLine: number, endLine: number, silent: boolean) => {
    const startPos = state.bMarks[startLine] + state.tShift[startLine]
    const maxPos = state.eMarks[startLine]
    const firstLine = state.src.slice(startPos, maxPos).trim()
    const match = /^(:{3,})\s*(takeaway|footgun|rule|doc-gap|why|editorial|sources|note)(?:\s+(.*))?$/i.exec(firstLine)
    if (!match) return false

    const markerLen = match[1].length
    const kindKey = match[2].toLowerCase()
    const kind = CONTAINER_KINDS[kindKey]
    const customTitle = (match[3] || '').trim()

    let nextLine = startLine + 1
    let autoClosed = false
    while (nextLine < endLine) {
      const pos = state.bMarks[nextLine] + state.tShift[nextLine]
      const end = state.eMarks[nextLine]
      const lineText = state.src.slice(pos, end).trim()
      if (lineText.startsWith(':'.repeat(markerLen)) && /^:+$/.test(lineText)) {
        autoClosed = true
        break
      }
      nextLine++
    }
    if (!autoClosed) return false
    if (silent) return true

    const oldParent = state.parentType
    const oldLineMax = state.lineMax
    state.parentType = 'container'
    state.lineMax = nextLine

    const open = state.push('pi_container_open', kind === 'note' ? 'blockquote' : 'aside', 1)
    open.markup = match[1]
    open.block = true
    open.meta = { kind, customTitle }
    open.map = [startLine, nextLine]

    state.md.block.tokenize(state, startLine + 1, nextLine)

    const close = state.push('pi_container_close', kind === 'note' ? 'blockquote' : 'aside', -1)
    close.markup = match[1]
    close.block = true
    close.meta = { kind }

    state.parentType = oldParent
    state.lineMax = oldLineMax
    state.line = nextLine + 1
    return true
  })

  md.renderer.rules.pi_container_open = (tokens: any[], idx: number, _opts: any, env: any) => {
    const token = tokens[idx]
    const kind: CalloutKind = token.meta?.kind || 'note'
    const customTitle: string = token.meta?.customTitle || ''
    const locale = detectLocaleFromEnv(env)

    if (kind === 'sources') {
      const lbl = customTitle || token.meta?.sourceDisclosureLabel || ''
      const attr = lbl ? ` label="${md.utils.escapeHtml(lbl)}"` : ''
      return `<SourceDisclosure${attr}>\n<aside class="manual-callout callout-sources" role="note">\n`
    }

    const tag = kind === 'note' ? 'blockquote' : 'aside'
    const roleAttr = kind === 'note' ? '' : ' role="note"'
    const heading =
      customTitle ||
      (kind !== 'note' ? DEFAULT_CONTAINER_LABELS[kind][locale] : '')
    const labelHtml = heading ? `<p class="callout-label"><strong>${md.utils.escapeHtml(heading)}</strong></p>\n` : ''
    return `<${tag} class="manual-callout callout-${kind}"${roleAttr}>\n${labelHtml}`
  }

  md.renderer.rules.pi_container_close = (tokens: any[], idx: number) => {
    const kind: CalloutKind = tokens[idx].meta?.kind || 'note'
    if (kind === 'sources') return '</aside>\n</SourceDisclosure>\n'
    return kind === 'note' ? '</blockquote>\n' : '</aside>\n'
  }
}

export function manualMarkdown(md: any) {
  const catalogDir = fileURLToPath(new URL('./theme/figures/', import.meta.url))
  const figures = readdirSync(catalogDir)
    .filter((f) => /^(?:book-|durable-).*\.json$/.test(f))
    .flatMap((f) => JSON.parse(readFileSync(catalogDir + f, 'utf8')))
  const captionNorm = (s: string) => s.replace(/<[^>]+>/g, '').replace(/[*`\\]/g, '').replace(/\s+/g, '').trim()
  const isTableCaption = (text: string) =>
    captionPrefixes.some((prefix) => text.replace(/\s/g, '').startsWith(prefix.replace(/\s/g, ''))) ||
    durableCaptions.some((c) => captionNorm(text) === captionNorm(c))

  registerSemanticContainers(md)

  md.core.ruler.push('pi-manual-semantics', (state: any) => {
    const ts = state.tokens
    const locale = detectLocaleFromEnv(state.env)
    let heading = ''
    let table = 0

    for (let i = ts.length - 3; i >= 0; i--) {
      if (ts[i].type !== 'paragraph_open' || ts[i].level !== 0 || ts[i + 1]?.type !== 'inline') continue
      const text = ts[i + 1].content.replace(/<[^>]+>/g, '').replace(/[*`\\]/g, '').trim()
      if (!PLAIN_CALLOUT_RE.test(text)) continue
      let end = i + 2
      if (/^(这对你意味着什么|对你的意义|WHAT THIS MEANS)/i.test(text) && ts[end + 1]?.type === 'bullet_list_open') {
        let depth = 0
        for (let j = end + 1; j < ts.length; j++) {
          if (ts[j].type === 'bullet_list_open') depth++
          if (ts[j].type === 'bullet_list_close' && --depth === 0) {
            end = j
            break
          }
        }
      } else if (text.length < 40 && ts[end + 1]?.type === 'paragraph_open') {
        end += 3
      }
      const open = new state.Token('blockquote_open', 'blockquote', 1)
      const close = new state.Token('blockquote_close', 'blockquote', -1)
      ts.splice(end + 1, 0, close)
      ts.splice(i, 0, open)
    }

    for (let i = 0; i < ts.length; i++) {
      const m = /<BookFigure\s+id="([^"]+)"/.exec(ts[i].content || '')
      if (!m) continue
      const f = figures.find((x: any) => x.id === m[1])
      if (!f?.caption) continue
      const wanted = captionNorm(f.caption)
      let match = -1
      for (let j = 0; j < ts.length; j++) {
        if (ts[j].type === 'paragraph_open' && ts[j + 1]?.type === 'inline' && captionNorm(ts[j + 1].content) === wanted) {
          match = j
          break
        }
        if (ts[j].type === 'blockquote_open') {
          let end = j + 1
          let depth = 1
          for (; end < ts.length; end++) {
            if (ts[end].type === 'blockquote_open') depth++
            if (ts[end].type === 'blockquote_close' && --depth === 0) break
          }
          const body = ts
            .slice(j + 1, end)
            .filter((x: any) => x.type === 'inline')
            .map((x: any) => x.content)
            .join(' ')
          if (captionNorm(body) === wanted) {
            match = j
            break
          }
        }
      }
      if (match >= 0) {
        const id = 'caption-' + m[1].replace(/[^a-zA-Z0-9_-]/g, '-')
        ts[match].attrSet('id', id)
        ts[match].attrJoin('class', 'figure-caption')
        ts[i].content = ts[i].content
          .replace(/\s+:show-caption="false"/g, '')
          .replace(/\s*\/>/, ` :show-caption="false" caption-id="${id}" />`)
      }
    }

    const clean = (s: string) => s.replace(/<[^>]+>/g, '').replace(/[*`\\]/g, '').trim()
    for (let i = 0; i < ts.length; i++) {
      const t = ts[i]
      if (t.type === 'heading_open' && ts[i + 1]?.type === 'inline') heading = clean(ts[i + 1].content)
      if (t.type === 'pi_container_open' && t.meta?.kind === 'sources' && !t.meta.customTitle) {
        t.meta.sourceDisclosureLabel = heading
      }
      if (t.type === 'table_open') {
        t.meta = { ...(t.meta || {}), manualTitle: heading, manualId: `t${++table}` }
      }
      if (t.type === 'blockquote_open') {
        let end = i + 1
        let depth = 1
        for (; end < ts.length; end++) {
          if (ts[end].type === 'blockquote_open') depth++
          if (ts[end].type === 'blockquote_close') {
            depth--
            if (depth === 0) break
          }
        }
        const inline = ts.slice(i + 1, end).filter((x: any) => x.type === 'inline')
        const first = clean(inline[0]?.content || '')
        let kind: CalloutKind = 'note'
        if (TAKEAWAY_RE.test(first)) kind = 'takeaway'
        else if (SOURCES_RE.test(first)) kind = 'sources'
        else if (WARNING_RE.test(first)) kind = 'warning'
        else if (RULE_RE.test(first)) kind = 'rule'
        else if (DOC_GAP_RE.test(first)) kind = 'doc-gap'
        else if (EDITORIAL_RE.test(first)) kind = 'editorial'
        if (kind === 'sources') {
          t.meta = { ...(t.meta || {}), sourceDisclosureLabel: heading }
          if (ts[end]) ts[end].meta = { ...(ts[end].meta || {}), closeSourceDisclosure: true }
        }
        t.attrJoin('class', `manual-callout callout-${kind}`)
        if (isTableCaption(first)) t.attrJoin('class', 'table-caption-container')
        if (kind !== 'note') {
          t.attrSet('role', 'note')
          t.tag = 'aside'
          if (ts[end]) ts[end].tag = 'aside'
        }
        if (kind !== 'sources' && kind !== 'note' && inline[0] && first.length < 45) {
          const firstP = ts.slice(i + 1, end).find((x: any) => x.type === 'paragraph_open')
          if (firstP) firstP.attrJoin('class', 'callout-label')
        }
        let prev = i - 1
        while (prev >= 0 && ts[prev].type === 'paragraph_close') prev--
        if (
          kind === 'note' &&
          (/<(ManualFigure|BookFigure)\b/.test(ts[prev]?.content || '') ||
            /<(ManualFigure|BookFigure)\b/.test(ts[prev - 1]?.content || ''))
        ) {
          t.attrJoin('class', 'figure-caption')
        }
      }
      if (t.type === 'paragraph_open' && ts[i + 1]?.type === 'inline') {
        const s = clean(ts[i + 1].content)
        if (isTableCaption(s)) t.attrJoin('class', 'table-caption')
        if (locale === 'zh-CN') {
          if (s.startsWith('docs/cli.md 说') && s.includes('--append-system-prompt')) {
            t.attrJoin('class', 'manual-callout callout-doc-gap')
            t.attrSet('data-callout-title', DEFAULT_CONTAINER_LABELS['doc-gap']['zh-CN'])
          }
          if (s.startsWith('如果客户端需要知道“模型已完成回答”')) {
            t.attrJoin('class', 'manual-callout callout-rule')
            t.attrSet('data-callout-title', DEFAULT_CONTAINER_LABELS.rule['zh-CN'])
          }
          if (s.startsWith('导入 @earendil-works/pi-ai 的扩展并不会得到根入口')) {
            t.attrJoin('class', 'manual-callout callout-why')
            t.attrSet('data-callout-title', DEFAULT_CONTAINER_LABELS.why['zh-CN'])
          }
        }
        if (SOURCES_RE.test(s)) {
          t.attrJoin('class', 'source-line')
          if (t.level === 0 && ts[i + 2]?.type === 'paragraph_close') {
            t.meta = { ...(t.meta || {}), sourceDisclosureLabel: heading }
            ts[i + 2].meta = { ...(ts[i + 2].meta || {}), closeSourceDisclosure: true }
          }
        }
        if (/^(图\s*(?:[1-7R]\.\d+|\d+)\s*[:： ]|FIG\.)/i.test(s)) {
          t.attrJoin('class', 'standalone-figure-caption')
        }
      }
    }

    for (let i = 0; i < ts.length; i++) {
      if (ts[i].type === 'table_open') {
        let end = i + 1
        while (end < ts.length && ts[end].type !== 'table_close') end++
        let caption = -1
        for (let j = end + 1; j < Math.min(ts.length, end + 16); j++) {
          if (ts[j].type === 'heading_open' || ts[j].type === 'table_open') break
          if ((ts[j].attrGet('class') || '').split(' ').includes('table-caption')) {
            caption = j
            break
          }
        }
        if (caption >= 0) {
          const id = ts[caption].attrGet('id') || `table-caption-${ts[i].meta.manualId}`
          ts[caption].attrSet('id', id)
          ts[i].attrSet('aria-describedby', id)
        }
      }
    }
  })

  const open = md.renderer.rules.table_open || ((tokens: any, idx: number, opts: any, env: any, self: any) => self.renderToken(tokens, idx, opts))
  const close = md.renderer.rules.table_close || ((tokens: any, idx: number, opts: any, env: any, self: any) => self.renderToken(tokens, idx, opts))
  const bqOpen = md.renderer.rules.blockquote_open || ((tokens: any, idx: number, opts: any, env: any, self: any) => self.renderToken(tokens, idx, opts))
  const bqClose = md.renderer.rules.blockquote_close || ((tokens: any, idx: number, opts: any, env: any, self: any) => self.renderToken(tokens, idx, opts))
  const pOpen = md.renderer.rules.paragraph_open || ((tokens: any, idx: number, opts: any, env: any, self: any) => self.renderToken(tokens, idx, opts))
  const pClose = md.renderer.rules.paragraph_close || ((tokens: any, idx: number, opts: any, env: any, self: any) => self.renderToken(tokens, idx, opts))

  md.renderer.rules.blockquote_open = (tokens: any, idx: number, opts: any, env: any, self: any) => {
    const lbl = tokens[idx].meta?.sourceDisclosureLabel
    const html = bqOpen(tokens, idx, opts, env, self)
    if (lbl !== undefined) return `<SourceDisclosure label="${md.utils.escapeHtml(lbl)}">\n` + html
    return html
  }
  md.renderer.rules.blockquote_close = (tokens: any, idx: number, opts: any, env: any, self: any) => {
    const html = bqClose(tokens, idx, opts, env, self)
    if (tokens[idx].meta?.closeSourceDisclosure) return html + '\n</SourceDisclosure>\n'
    return html
  }
  md.renderer.rules.paragraph_open = (tokens: any, idx: number, opts: any, env: any, self: any) => {
    const lbl = tokens[idx].meta?.sourceDisclosureLabel
    const html = pOpen(tokens, idx, opts, env, self)
    if (lbl !== undefined) return `<SourceDisclosure label="${md.utils.escapeHtml(lbl)}">\n` + html
    return html
  }
  md.renderer.rules.paragraph_close = (tokens: any, idx: number, opts: any, env: any, self: any) => {
    const html = pClose(tokens, idx, opts, env, self)
    if (tokens[idx].meta?.closeSourceDisclosure) return html + '\n</SourceDisclosure>\n'
    return html
  }
  md.renderer.rules.table_open = (tokens: any, idx: number, opts: any, env: any, self: any) => {
    let html = open(tokens, idx, opts, env, self)
    const described = tokens[idx].attrGet('aria-describedby')
    if (described) html = html.replace(/<table\b/, `<table aria-describedby="${md.utils.escapeHtml(described)}"`)
    const titleAttr = tokens[idx].meta.manualTitle ? ` title="${md.utils.escapeHtml(tokens[idx].meta.manualTitle)}"` : ''
    return `<AdjustableTable id="${tokens[idx].meta.manualId}"${titleAttr}>` + html
  }
  md.renderer.rules.table_close = (tokens: any, idx: number, opts: any, env: any, self: any) =>
    close(tokens, idx, opts, env, self) + '</AdjustableTable>\n'
}
