import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const vitepressPkg = require.resolve('vitepress/package.json')
const vitepressBin = path.join(path.dirname(vitepressPkg), 'bin/vitepress.js')
const stage = path.join(root, 'docs/.vitepress/staging')
const dest = path.join(root, 'docs/.vitepress/dist')

const prepare = spawnSync(process.execPath, [path.join(root, 'scripts/prepare_figures.mjs')], {
  cwd: root,
  stdio: 'inherit',
})
if (prepare.status !== 0) process.exit(prepare.status || 1)

const verify = spawnSync(process.execPath, [path.join(root, 'scripts/verify_assets.mjs')], {
  cwd: root,
  stdio: 'inherit',
})
if (verify.status !== 0) process.exit(verify.status || 1)

fs.rmSync(stage, { recursive: true, force: true })
const built = spawnSync(process.execPath, [vitepressBin, 'build', 'docs'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, PI_BUILD_DIR: stage },
})
if (built.status !== 0) process.exit(built.status || 1)

fs.mkdirSync(dest, { recursive: true })
function files(dir) {
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory() ? files(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
    )
}

const stagedFiles = files(stage).sort((a, b) => Number(a.endsWith('.html')) - Number(b.endsWith('.html')))
const stagedRelSet = new Set(stagedFiles.map((f) => path.relative(stage, f)))

for (const f of stagedFiles) {
  const out = path.join(dest, path.relative(stage, f))
  fs.mkdirSync(path.dirname(out), { recursive: true })
  const temp = `${out}.new`
  fs.copyFileSync(f, temp)
  fs.renameSync(temp, out)
}

// Remove stale hashed assets and removed files so dist stays minimal.
for (const existing of files(dest)) {
  const rel = path.relative(dest, existing)
  if (!stagedRelSet.has(rel)) {
    fs.unlinkSync(existing)
  }
}

fs.rmSync(stage, { recursive: true, force: true })
for (const f of files(path.join(dest, 'figures'))) {
  if (f.endsWith('.png') && fs.existsSync(`${f.slice(0, -4)}.webp`)) fs.unlinkSync(f)
}
console.log('Verified build installed; stale chunks pruned and local preview remains available.')
