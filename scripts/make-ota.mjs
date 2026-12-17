// After the website build on Vercel, package the same game as a live update for the phone apps:
//   dist/ota/<build>.zip      the game files
//   dist/ota/manifest.json    which build is newest, and which native app build it works with
// The apps check the manifest at launch (src/lib/ota.ts). Runs only on Vercel.
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { createHash } from 'node:crypto'
import { zipSync } from 'fflate'
import { buildId, nativeKey } from './build-info.mjs'

if (!process.env.VERCEL && !process.env.FORCE_OTA) process.exit(0)

const dist = new URL('../dist', import.meta.url).pathname
const files = {}
const skip = (rel) => rel.startsWith('ota/') || rel.startsWith('get/') || /\.html$/.test(rel) && rel !== 'index.html'
;(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const rel = relative(dist, p).split('\\').join('/')
    if (statSync(p).isDirectory()) walk(p)
    else if (!skip(rel)) files[rel] = readFileSync(p)
  }
})(dist)

const id = buildId()
const zip = zipSync(files, { level: 6 })
const checksum = createHash('sha256').update(zip).digest('hex')
mkdirSync(join(dist, 'ota'), { recursive: true })
writeFileSync(join(dist, 'ota', `${id}.zip`), zip)
const manifest = {
  version: id,
  native: nativeKey(),
  url: `https://flipclash.vercel.app/ota/${id}.zip`,
  checksum,
  built: new Date().toISOString(),
}
writeFileSync(join(dist, 'ota', 'manifest.json'), JSON.stringify(manifest, null, 2))
console.log(`live update ${id}: ${Object.keys(files).length} files, ${(zip.length / 1e6).toFixed(1)} MB`)
