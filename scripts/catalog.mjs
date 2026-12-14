import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dist = process.argv[2] ?? 'dist'
const entries = []
const seen = new Set()
for (const dir of readdirSync('apps', { withFileTypes: true }).filter(d => d.isDirectory())) {
  const root = join(dist, dir.name)
  const json = readFileSync(join(root, 'manifest.json'))
  const manifest = JSON.parse(json)
  if (!/^[a-zA-Z0-9_-]+$/.test(manifest.id ?? '') || seen.has(manifest.id)) {
    throw new Error('Invalid or duplicate app ID in ' + dir.name)
  }
  seen.add(manifest.id)
  const revision = createHash('sha256').update(json).update('\0')
    .update(readFileSync(join(root, 'bundle.js'))).digest('hex')
  writeFileSync(join(root, 'revision'), revision)
  entries.push({ manifest, revision })
}
if (!entries.length) throw new Error('Empty catalog')
writeFileSync(join(dist, 'catalog-v1.json'), JSON.stringify({ version: 1, entries }))
console.log('Indexed', entries.length, 'apps')
