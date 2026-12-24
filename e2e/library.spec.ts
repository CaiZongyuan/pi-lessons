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
  expect(rawKb, `theme chunk raw unexpectedly large: ${rawKb.toFixed(1)} KB`).toBeLessThan(1100)
  expect(gzipKb, `theme chunk gzip unexpectedly large: ${gzipKb.toFixed(1)} KB`).toBeLessThan(380)
})

test('all built pages across 4 locales preserve figure/table counts, unique IDs, valid ARIA refs, and zero legacy scans', () => {
  const agentNav = JSON.parse(readFileSync(join(rootDir, 'docs/.vitepress/navigation.json'), 'utf8')) as Array<{ link: string }>
  const durableNav = JSON.parse(readFileSync(join(rootDir, 'docs/.vitepress/durable-navigation.json'), 'utf8')) as Array<{ link: string }>
  const roamNav = JSON.parse(readFileSync(join(rootDir, 'docs/.vitepress/roam-navigation.json'), 'utf8')) as Array<{ link: string }>

  function auditHtml(relHtml: string) {
    const full = join(distDir, relHtml)
    expect(existsSync(full), `Missing built HTML: ${relHtml}`).toBe(true)
    const html = readFileSync(full, 'utf8')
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
    expect(/<img\b[^>]+src="[^"]*\/(?:figures|durable)\//i.test(html), `Legacy raster image tag in ${relHtml}`).toBe(false)
    const figures = (html.match(/<figure\b[^>]*class="[^"]*(?:book-figure|manual-figure)/g) || []).length
    const tables = (html.match(/<table\b/g) || []).length
    return { figures, tables }
  }

  // English default locale
  const enPages = [
    'index.html',
    'changelog.html',
    'contributing.html',
    'pi-agent/index.html',
    'pi-agent/zero-to-hero.html',
    'pi-agent/ch01/monorepo.html',
    'pi-agent/ch02/streaming-and-wire-apis.html',
    'pi-agent/ch02/auth-cost-retries.html',
    'pi-agent/ch03/agent-loop.html',
    'pi-agent/ch04/coding-agent-core.html',
    'pi-agent/ch05/config-trust-extensions.html',
    'pi-agent/ch06/mcp-codemode-tui.html',
    'pi-agent/ch07/security-telemetry.html',
    'pi-agent/ch08/v111-pi-schema-gondolin.html',
    'pi-durable/index.html',
    'pi-durable/zero-to-hero.html',
    'pi-durable/ch01/atomic-commit-gate.html',
    'pi-durable/ch02/mutation-queue-failures.html',
    'pi-durable/ch03/conversations-context.html',
    'pi-durable/ch04/documents-revisions.html',
    'pi-durable/ch05/tasks-sleeping-signals.html',
    'pi-durable/ch06/runs-replay-compaction.html',
    'pi-durable/ch07/extensions-agents-subagents.html',
    'pi-durable/ch08/observation-transcript.html',
    'pi-durable/ch09/storage-backends.html',
    'pi-durable/ch11/chord-and-pi-env.html',
    'pi-roam/index.html',
    'pi-roam/zero-to-hero.html',
    'pi-roam/ch01/chord-runtime.html',
    'pi-roam/ch02/topology-security-radius.html',
    'pi-roam/ch03/things-and-world.html',
    'pi-roam/ch04/sessions-harness-codemode.html',
    'pi-roam/ch05/plugins-and-apply.html',
    'pi-roam/ch06/apps-widgets-terminals.html',
    'pi-roam/reference/cli-plugins-budgets.html',
  ]
  for (const rel of enPages) auditHtml(rel)

  // Simplified Chinese complete manual locale
  for (const rel of ['zh-CN/index.html', 'zh-CN/changelog.html', 'zh-CN/contributing.html']) {
    auditHtml(rel)
  }

  let zhAgentFigures = 0
  let zhAgentTables = 0
  for (const link of [...agentNav.map((r) => r.link), '/pi-agent/preface']) {
    const res = auditHtml(`zh-CN/${link.replace(/^\//, '')}.html`)
    zhAgentFigures += res.figures
    zhAgentTables += res.tables
  }
  auditHtml('zh-CN/pi-agent/index.html')
  auditHtml('zh-CN/pi-agent/zero-to-hero.html')
  expect(zhAgentFigures).toBe(62)
  expect(zhAgentTables).toBeGreaterThanOrEqual(104)

  let zhDurableFigures = 0
  let zhDurableTables = 0
  for (const link of [...durableNav.map((r) => r.link), '/pi-durable/preface']) {
    const res = auditHtml(`zh-CN/${link.replace(/^\//, '')}.html`)
    zhDurableFigures += res.figures
    zhDurableTables += res.tables
  }
  auditHtml('zh-CN/pi-durable/index.html')
  auditHtml('zh-CN/pi-durable/zero-to-hero.html')
  expect(zhDurableFigures).toBe(67)
  expect(zhDurableTables).toBeGreaterThanOrEqual(98)

  let zhRoamFigures = 0
  let zhRoamTables = 0
  for (const link of [...roamNav.map((r) => r.link), '/pi-roam/preface']) {
    const res = auditHtml(`zh-CN/${link.replace(/^\//, '')}.html`)
    zhRoamFigures += res.figures
    zhRoamTables += res.tables
  }
  auditHtml('zh-CN/pi-roam/index.html')
  auditHtml('zh-CN/pi-roam/zero-to-hero.html')
  expect(zhRoamFigures).toBe(4)
  expect(zhRoamTables).toBeGreaterThanOrEqual(18)

  // Japanese & Korean full editions (mirroring English 32-page structure + changelog/contributing)
  const mirroredPages = enPages.filter((p) => p !== 'index.html')
  for (const loc of ['ja', 'ko']) {
    auditHtml(`${loc}/index.html`)
    for (const rel of mirroredPages) {
      auditHtml(`${loc}/${rel}`)
    }
  }
})

test('4-language Pi Technical Library E2E: default English home, Zero-to-Hero lab, collapsed sources, foldable sidebars', async ({ page }) => {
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

  // 1. Default English home shows Pi Agent / Pi Durable / Pi Roam + interactive ZeroToHeroEvolutionLab
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Pi Technical Library')
  await expect(page.locator('.book-entry')).toHaveCount(3)
  await expect(page.locator('.book-shelf')).toContainText('Pi Agent')
  await expect(page.locator('.book-shelf')).toContainText('Pi Durable')
  await expect(page.locator('.book-shelf')).toContainText('Pi Roam')

  const homeOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(homeOverflow).toBe(false)

  await page.getByRole('button', { name: /Advance to next evolution stage/ }).click()
  await expect(page.locator('.zth-stage-title')).toContainText('Stage 1')

  // English Command Palette jumps cleanly to English Pi Roam lab page
  await page.getByRole('button', { name: /Search all books/ }).click()
  const searchInput = page.getByRole('combobox', { name: /Search all books/ })
  await expect(searchInput).toBeVisible()
  await searchInput.fill('R.1')
  await page.getByRole('option', { name: /R\.1/ }).first().click()
  await page.waitForURL(/\/pi-roam\/ch01\/chord-runtime/)
  await expect(page.locator('[data-figure-id="R.1"]')).toBeVisible()

  // 2. Verify zh-CN, ja, ko homes load cleanly without overflow
  for (const [loc, heading] of [
    ['zh-CN/', '技术文库'],
    ['ja/', 'Pi 技術ライブラリ'],
    ['ko/', 'Pi 기술 라이브러리'],
  ] as const) {
    await page.goto(`${baseUrl}${loc}`, { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { level: 1 })).toContainText(heading)
    await expect(page.locator('.book-entry')).toHaveCount(3)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow, `Overflow on /${loc}`).toBe(false)
  }

  // 3. Source citations default to collapsed, open on click, and zero raster lightbox exists
  await page.goto(`${baseUrl}zh-CN/pi-agent/ch01/what-pi-is-for`, { waitUntil: 'networkidle' })
  const sourceTrigger = page.locator('.pi-source-disclosure [data-slot="collapsible-trigger"]').first()
  await expect(sourceTrigger).toBeVisible()
  await expect(sourceTrigger).toHaveAttribute('aria-expanded', 'false')
  await sourceTrigger.click()
  await expect(sourceTrigger).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('button', { name: '全屏原图灯箱' })).toHaveCount(0)

  // 4. Desktop table fits without scrollbars + independent left/right sidebar collapse widens content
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

  await page.getByRole('button', { name: '切换左侧书籍目录' }).click()
  await page.getByRole('button', { name: '切换右侧本页大纲' }).click()

  // 5. Verify WebMCP Agent drawer + real-browser contrast >= 4.5:1 on Pi Roam lab
  await page.goto(`${baseUrl}pi-roam/ch03/things-and-world`, { waitUntil: 'networkidle' })
  await expect(page.locator('[data-figure-id="R.2"]')).toBeVisible()
  await page.getByRole('button', { name: /Open WebMCP Agent Snapshot Drawer/ }).click()
  await expect(page.getByRole('heading', { name: /WebMCP Agent View/ })).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()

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
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.722 * f(b)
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

  // 6. Mobile viewport check (390x844) across all 4 locales
  await page.setViewportSize({ width: 390, height: 844 })
  for (const route of [
    '',
    'pi-agent/zero-to-hero',
    'zh-CN/pi-durable/ch05/section-03',
    'ja/pi-roam/zero-to-hero',
    'ko/pi-agent/zero-to-hero',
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

test('4-language chapter routes, smart cross-locale switcher (zero 404s), and localized labs', async ({ page }) => {
  const consoleErrors: string[] = []
  const pageErrors: string[] = []
  const httpErrors: string[] = []

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => pageErrors.push(err.message))
  page.on('response', (res) => {
    if (res.status() >= 400) httpErrors.push(`${res.status()} ${res.url()}`)
  })

  await page.setViewportSize({ width: 1440, height: 900 })

  const routesToVerify = [
    'changelog',
    'contributing',
    'pi-agent/zero-to-hero',
    'pi-agent/ch02/auth-cost-retries',
    'pi-agent/ch03/agent-loop',
    'pi-agent/ch04/coding-agent-core',
    'pi-agent/ch08/v111-pi-schema-gondolin',
    'pi-durable/zero-to-hero',
    'pi-durable/ch01/atomic-commit-gate',
    'pi-durable/ch05/tasks-sleeping-signals',
    'pi-durable/ch11/chord-and-pi-env',
    'pi-roam/zero-to-hero',
    'pi-roam/ch03/things-and-world',
    'pi-roam/ch06/apps-widgets-terminals',
    'zh-CN/pi-agent/zero-to-hero',
    'zh-CN/pi-agent/ch03/agent-loop',
    'zh-CN/pi-durable/ch01/section-04',
    'zh-CN/pi-roam/ch03/roles-world-engine',
    'ja/pi-agent/ch03/agent-loop',
    'ja/pi-agent/ch04/coding-agent-core',
    'ja/pi-durable/ch05/tasks-sleeping-signals',
    'ja/pi-roam/ch03/things-and-world',
    'ko/pi-agent/ch03/agent-loop',
    'ko/pi-agent/ch04/coding-agent-core',
    'ko/pi-durable/ch05/tasks-sleeping-signals',
    'ko/pi-roam/ch03/things-and-world',
  ]

  for (const route of routesToVerify) {
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow, `Desktop horizontal overflow on ${route}`).toBe(false)
    await expect(page.locator('.figure-missing')).toHaveCount(0)
  }

  // Verify smart cross-locale switcher links jump to matching chapters (zero 404s)
  await page.goto(`${baseUrl}pi-durable/ch05/tasks-sleeping-signals`, { waitUntil: 'networkidle' })
  const localeHrefs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.VPNavBarTranslations a')).map((a) => a.getAttribute('href') || ''),
  )
  expect(localeHrefs.some((h) => h.includes('/ja/pi-durable/ch05/tasks-sleeping-signals'))).toBe(true)
  expect(localeHrefs.some((h) => h.includes('/ko/pi-durable/ch05/tasks-sleeping-signals'))).toBe(true)
  expect(localeHrefs.some((h) => h.includes('/zh-CN/pi-durable/ch05/section-01'))).toBe(true)

  // Verify English & Korean labs render with zero leaked Chinese characters, and JA renders kana
  for (const labRoute of ['pi-agent/ch03/agent-loop', 'ko/pi-roam/ch03/things-and-world', 'ko/pi-agent/ch04/coding-agent-core']) {
    await page.goto(`${baseUrl}${labRoute}`, { waitUntil: 'networkidle' })
    const labText = await page.locator('.interactive-figure-shell, .manual-figure').first().innerText()
    expect(/[\u4e00-\u9fff]/.test(labText), `Leaked Chinese characters in ${labRoute} lab`).toBe(false)
  }

  await page.goto(`${baseUrl}ja/pi-durable/ch05/tasks-sleeping-signals`, { waitUntil: 'networkidle' })
  const jaLabText = await page.locator('.interactive-figure-shell').first().innerText()
  expect(/[\u3040-\u30ff]/.test(jaLabText), 'Expected Japanese kana inside JA lab').toBe(true)

  expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([])
  expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([])
  expect(httpErrors, `HTTP errors: ${httpErrors.join('; ')}`).toEqual([])
})
