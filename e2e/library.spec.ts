import { createServer, type Server } from 'node:http'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)))
const distDir = resolve(rootDir, 'docs/.vitepress/dist')
const BASE_PATH = (process.env.PI_PAGES_BASE || '/pi-lessons/').replace(/\/?$/, '/')

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}

function startStaticServer(): Promise<{ server: Server; origin: string }> {
  return new Promise((resolvePromise, rejectPromise) => {
    const server = createServer((req, res) => {
      const rawUrl = req.url ?? '/'
      const pathname = decodeURIComponent(rawUrl.split('?')[0] ?? '/')
      if (!pathname.startsWith(BASE_PATH)) {
        res.writeHead(404)
        res.end('Not Found outside base path')
        return
      }
      const rel = pathname.slice(BASE_PATH.length)
      const safeRel = normalize(rel).replace(/^(\.\.(\/|\\|$))+/, '')
      const candidates = [
        join(distDir, safeRel),
        join(distDir, safeRel, 'index.html'),
        join(distDir, `${safeRel}.html`),
      ]
      let target: string | undefined
      for (const candidate of candidates) {
        if (existsSync(candidate) && statSync(candidate).isFile()) {
          target = candidate
          break
        }
      }
      if (!target) {
        const fallback = join(distDir, '404.html')
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(existsSync(fallback) ? readFileSync(fallback) : 'Not Found')
        return
      }
      const ext = extname(target).toLowerCase()
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream' })
      res.end(readFileSync(target))
    })
    server.on('error', rejectPromise)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      if (!addr || typeof addr === 'string') {
        rejectPromise(new Error('Failed to bind port'))
        return
      }
      resolvePromise({ server, origin: `http://127.0.0.1:${addr.port}` })
    })
  })
}

let server: Server | undefined
let baseUrl = ''

test.beforeAll(async () => {
  const started = await startStaticServer()
  server = started.server
  baseUrl = `${started.origin}${BASE_PATH}`
})

test.afterAll(async () => {
  if (server) {
    await new Promise<void>((done) => server!.close(() => done()))
  }
})

test('built theme chunk stays lightweight (no eager 11MB figure catalog)', () => {
  const chunksDir = join(distDir, 'assets', 'chunks')
  expect(existsSync(chunksDir)).toBe(true)
  const themeChunks = readdirSync(chunksDir).filter((f) => f.startsWith('theme.') && f.endsWith('.js'))
  expect(themeChunks.length).toBe(1)
  const buf = readFileSync(join(chunksDir, themeChunks[0]))
  const rawKb = buf.length / 1024
  const gzipKb = gzipSync(buf).length / 1024
  expect(rawKb, `theme chunk raw unexpectedly large: ${rawKb.toFixed(1)} KB`).toBeLessThan(980)
  expect(gzipKb, `theme chunk gzip unexpectedly large: ${gzipKb.toFixed(1)} KB`).toBeLessThan(340)
})

test('all built reading pages across 3 books preserve figure/table counts, unique IDs, and valid ARIA refs', () => {
  const pi104Nav = JSON.parse(readFileSync(join(rootDir, 'docs/.vitepress/navigation.json'), 'utf8')) as Array<{ link: string }>
  const durableNav = JSON.parse(readFileSync(join(rootDir, 'docs/.vitepress/durable-navigation.json'), 'utf8')) as Array<{ link: string }>
  const roamNav = JSON.parse(readFileSync(join(rootDir, 'docs/.vitepress/roam-navigation.json'), 'utf8')) as Array<{ link: string }>

  function auditHtml(relHtml: string) {
    const html = readFileSync(join(distDir, relHtml), 'utf8')
    const ids: string[] = []
    const refs: string[] = []
    for (const m of html.matchAll(/\bid="([^"]+)"/g)) ids.push(m[1])
    for (const m of html.matchAll(/\baria-(?:describedby|labelledby)="([^"]+)"/g)) {
      for (const id of m[1].split(/\s+/).filter(Boolean)) refs.push(id)
    }
    const idSet = new Set(ids)
    expect(ids.length, `Duplicate IDs in ${relHtml}`).toBe(idSet.size)
    const missingRefs = refs.filter((r) => !idSet.has(r))
    expect(missingRefs, `Dangling ARIA refs in ${relHtml}: ${missingRefs.join(', ')}`).toEqual([])
    expect(html.includes('figure-missing'), `Missing figure placeholder in ${relHtml}`).toBe(false)
    const figures = (html.match(/<figure\b[^>]*class="[^"]*(?:book-figure|manual-figure)/g) || []).length
    const tables = (html.match(/<table\b/g) || []).length
    return { figures, tables }
  }

  let pi104Figures = 0
  let pi104Tables = 0
  for (const link of [...pi104Nav.map((r) => r.link), '/pi-104/preface']) {
    const res = auditHtml(`${link.replace(/^\//, '')}.html`)
    pi104Figures += res.figures
    pi104Tables += res.tables
  }
  expect(pi104Figures).toBe(62)
  expect(pi104Tables).toBeGreaterThanOrEqual(104)

  let durableFigures = 0
  let durableTables = 0
  for (const link of [...durableNav.map((r) => r.link), '/pi-durable/preface']) {
    const res = auditHtml(`${link.replace(/^\//, '')}.html`)
    durableFigures += res.figures
    durableTables += res.tables
  }
  expect(durableFigures).toBe(67)
  expect(durableTables).toBeGreaterThanOrEqual(98)

  let roamFigures = 0
  let roamTables = 0
  for (const link of [...roamNav.map((r) => r.link), '/pi-roam/preface']) {
    const res = auditHtml(`${link.replace(/^\//, '')}.html`)
    roamFigures += res.figures
    roamTables += res.tables
  }
  expect(roamFigures).toBe(4)
  expect(roamTables).toBeGreaterThanOrEqual(18)
})

test('Pi Technical Library end-to-end journey: 3 books, foldable sidebars, zero unnecessary table scrollbars', async ({ page }) => {
  const consoleErrors: string[] = []
  const pageErrors: string[] = []
  const httpErrors: string[] = []
  const externalRequests: string[] = []

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => pageErrors.push(err.message))
  page.on('response', (res) => {
    if (res.status() >= 400) httpErrors.push(`${res.status()} ${res.url()}`)
  })
  page.on('request', (req) => {
    const url = req.url()
    if (!url.startsWith('http://127.0.0.1:') && !url.startsWith('data:') && !url.startsWith('blob:')) {
      externalRequests.push(url)
    }
  })

  // 1. Desktop home shows all 3 books + Command palette searches Pi Roam
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  await expect(page.getByRole('heading', { level: 1 })).toContainText('技术文库')
  await expect(page.locator('.book-entry')).toHaveCount(3)
  await expect(page.locator('.book-shelf')).toContainText('Pi Roam')

  const homeOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(homeOverflow).toBe(false)

  await page.getByRole('button', { name: /检索全站章节/ }).click()
  const searchInput = page.getByRole('combobox', { name: /输入章节名/ })
  await expect(searchInput).toBeVisible()
  await searchInput.fill('R.1')
  await page.getByRole('option', { name: /R\.1/ }).first().click()
  await page.waitForURL(/\/pi-roam\/ch01\/chord-wire-reload/)

  // 2. Verify wide desktop layout: table on pi-104/ch01/what-pi-is-for has ZERO horizontal or vertical scrollbars
  await page.goto(`${baseUrl}pi-104/ch01/what-pi-is-for`, { waitUntil: 'networkidle' })
  const tableScrollState = await page.evaluate(() => {
    const scroll = document.querySelector('.adjustable-table .table-scroll') as HTMLElement | null
    if (!scroll) return null
    return {
      clientWidth: scroll.clientWidth,
      scrollWidth: scroll.scrollWidth,
      clientHeight: scroll.clientHeight,
      scrollHeight: scroll.scrollHeight,
    }
  })
  expect(tableScrollState).not.toBeNull()
  expect(tableScrollState!.scrollWidth, 'Desktop table should fit width without horizontal scrollbar').toBeLessThanOrEqual(
    tableScrollState!.clientWidth + 1,
  )
  expect(tableScrollState!.scrollHeight, 'Desktop table should not clip vertically').toBeLessThanOrEqual(
    tableScrollState!.clientHeight + 1,
  )

  // 3. Independently collapse right outline & left sidebar and verify reading container widens
  const widthBothOpen = await page.evaluate(
    () => document.querySelector('.VPDoc .content-container')?.getBoundingClientRect().width || 0,
  )
  expect(widthBothOpen).toBeGreaterThanOrEqual(840)

  await page.getByRole('button', { name: '切换右侧本页大纲' }).click()
  await page.waitForTimeout(120)
  const widthOutlineHidden = await page.evaluate(
    () => document.querySelector('.VPDoc .content-container')?.getBoundingClientRect().width || 0,
  )
  expect(widthOutlineHidden).toBeGreaterThan(widthBothOpen + 100)

  await page.getByRole('button', { name: '切换左侧书籍目录' }).click()
  await page.waitForTimeout(120)
  const widthBothHidden = await page.evaluate(
    () => document.querySelector('.VPDoc .content-container')?.getBoundingClientRect().width || 0,
  )
  expect(widthBothHidden).toBeGreaterThan(widthOutlineHidden + 100)

  // Restore both sidebars for remaining checks
  await page.getByRole('button', { name: '切换左侧书籍目录' }).click()
  await page.getByRole('button', { name: '切换右侧本页大纲' }).click()

  // 4. Key routes across all 3 books + v1.11 chapters
  const routesToVerify = [
    'pi-104/ch03/agent-loop',
    'pi-104/ch03/prompt-lifecycle',
    'pi-104/ch02/wire-apis',
    'pi-104/ch02/auth-cost-retries',
    'pi-104/ch05/resources',
    'pi-104/ch06/codemode',
    'pi-104/ch08/evolution-104-to-111',
    'pi-104/ch08/pi-schema',
    'pi-104/ch08/containerization-gondolin',
    'pi-104/tools',
    'pi-durable/ch01/section-04',
    'pi-durable/ch05/section-03',
    'pi-durable/ch06/section-05',
    'pi-durable/ch09/section-03',
    'pi-durable/ch11/section-01',
    'pi-durable/ch11/section-02',
    'pi-durable/ch11/section-03',
    'pi-roam/',
    'pi-roam/preface',
    'pi-roam/ch01/chord-wire-reload',
    'pi-roam/ch02/process-topology',
    'pi-roam/ch03/roles-world-engine',
    'pi-roam/ch04/harness-codemode',
    'pi-roam/ch05/sources-apply-loop',
    'pi-roam/ch06/widgets-terminals',
    'pi-roam/reference/cli-and-paths',
    'pi-roam/reference/api-and-plugins',
  ]

  for (const route of routesToVerify) {
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow, `Desktop horizontal overflow on ${route}`).toBe(false)
    await expect(page.locator('.figure-missing')).toHaveCount(0)
  }

  // 5. Verify WebMCP Agent drawer + Pi Roam lab controls + real-browser contrast
  await page.goto(`${baseUrl}pi-roam/ch03/roles-world-engine`, { waitUntil: 'networkidle' })
  await expect(page.locator('[data-figure-id="R.2"]')).toBeVisible()
  await page.getByRole('button', { name: /打开 WebMCP Agent 视图/ }).click()
  await expect(page.getByRole('heading', { name: /WebMCP Agent 视图/ })).toBeVisible()
  await page.getByRole('button', { name: '关闭' }).click()

  const contrastCheck = await page.evaluate(() => {
    function parseRgb(str: string): [number, number, number] | null {
      const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
    }
    function lum([r, g, b]: [number, number, number]) {
      const f = (c: number) => {
        const s = c / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      }
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
    }
    function ratio(a: [number, number, number], b: [number, number, number]) {
      const l1 = lum(a)
      const l2 = lum(b)
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
    }
    const invariant = document.querySelector('.pi-lab-invariant')
    if (!invariant) return { ok: false, ratio: 0 }
    const cs = getComputedStyle(invariant)
    const fg = parseRgb(cs.color)
    const bg = parseRgb(cs.backgroundColor)
    if (!fg || !bg) return { ok: false, ratio: 0 }
    const r = ratio(fg, bg)
    return { ok: r >= 4.5, ratio: Number(r.toFixed(2)) }
  })
  expect(contrastCheck.ok, `Invariant text contrast too low: ${contrastCheck.ratio}`).toBe(true)

  // 6. Full-screen original image lightbox dialog on Pi 1.04
  await page.goto(`${baseUrl}pi-104/ch03/agent-loop`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: '全屏原图灯箱' }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()

  // 7. Mobile viewport check (390x844) across all 3 books
  await page.setViewportSize({ width: 390, height: 844 })
  for (const route of [
    'pi-104/ch03/agent-loop',
    'pi-durable/ch05/section-03',
    'pi-roam/ch01/chord-wire-reload',
    'pi-roam/ch06/widgets-terminals',
  ]) {
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(mobileOverflow, `Mobile horizontal overflow on ${route}`).toBe(false)
  }

  expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([])
  expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([])
  expect(httpErrors, `HTTP errors: ${httpErrors.join('; ')}`).toEqual([])
  expect(externalRequests, `Unexpected external requests: ${externalRequests.join('; ')}`).toEqual([])
})
