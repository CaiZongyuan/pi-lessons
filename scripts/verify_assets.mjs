import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'docs/public')
const metaPath = path.join(root, 'docs/.vitepress/theme/generated/figure-meta.json')
const manualFiguresPath = path.join(root, 'docs/.vitepress/theme/components/figures.ts')

if (!fs.existsSync(metaPath)) {
  throw new Error('Missing docs/.vitepress/theme/generated/figure-meta.json; run `pnpm prepare:figures` first.')
}

const referenced = new Set()
const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
for (const entry of meta) {
  if (entry.image) referenced.add(entry.image.replace(/^\//, ''))
}

if (fs.existsSync(manualFiguresPath)) {
  const src = fs.readFileSync(manualFiguresPath, 'utf8')
  for (const m of src.matchAll(/image:\s*'([^']+)'/g)) {
    referenced.add(`figures/${m[1]}`)
  }
}

let missing = []
for (const rel of referenced) {
  const full = path.join(publicDir, rel)
  if (!fs.existsSync(full) || fs.statSync(full).size === 0) {
    missing.push(rel)
  }
}
if (missing.length) {
  throw new Error(`Missing committed figure assets:\n  - ${missing.join('\n  - ')}`)
}

const leftoverPngs = []
function scanForPng(dir) {
  if (!fs.existsSync(dir)) return
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) scanForPng(full)
    else if (entry.name.endsWith('.png')) leftoverPngs.push(path.relative(root, full))
  }
}
scanForPng(path.join(publicDir, 'figures'))
if (leftoverPngs.length) {
  throw new Error(`Unconverted PNG assets found under docs/public/figures:\n  - ${leftoverPngs.join('\n  - ')}`)
}

console.log(`Verified ${referenced.size} committed WebP figure assets under docs/public (zero missing, zero PNG).`)
