import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'docs/public')
const metaPath = path.join(root, 'docs/.vitepress/theme/generated/figure-meta.json')
const figureDataDir = path.join(publicDir, 'figure-data')

if (!fs.existsSync(metaPath)) {
  throw new Error('Missing docs/.vitepress/theme/generated/figure-meta.json; run `pnpm prepare:figures` first.')
}

const faviconPath = path.join(publicDir, 'favicon.svg')
if (!fs.existsSync(faviconPath)) {
  throw new Error('Missing docs/public/favicon.svg')
}

const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
const safeId = (id) => String(id).replace(/[^a-zA-Z0-9._-]/g, '_')
const missing = []
for (const entry of meta) {
  const detailPath = path.join(figureDataDir, `${safeId(entry.id)}.json`)
  if (!fs.existsSync(detailPath)) missing.push(entry.id)
}
if (missing.length) {
  throw new Error(`Missing lazy figure JSON payloads: ${missing.join(', ')}`)
}

const staleRaster = []
function scanRaster(dir) {
  if (!fs.existsSync(dir)) return
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) scanRaster(full)
    else if (/\.(?:png|webp|jpe?g)$/i.test(entry.name)) staleRaster.push(path.relative(root, full))
  }
}
scanRaster(publicDir)
if (staleRaster.length) {
  throw new Error(`Unexpected legacy raster figure scans under docs/public:\n  - ${staleRaster.join('\n  - ')}`)
}

console.log(`Verified ${meta.length} lazy vector figure payloads and clean docs/public assets (zero legacy raster scans).`)
