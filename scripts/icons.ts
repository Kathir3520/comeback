// Renders the logo into favicon and PWA icon files. Run: node scripts/icons.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { logoSVG } from '../src/brand/logo.ts'

const out = new URL('../public/icons/', import.meta.url)
mkdirSync(out, { recursive: true })

writeFileSync(new URL('logo.svg', out), logoSVG())
writeFileSync(new URL('../favicon.svg', out), logoSVG())

const jobs: [string, number, boolean][] = [
  ['icon-48.png', 48, false],
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, true],
  ['favicon-32.png', 32, false],
]
for (const [name, size, maskable] of jobs) {
  await sharp(Buffer.from(logoSVG(512, { maskable }))).resize(size, size).png().toFile(new URL(name, out).pathname)
}
console.log('icons written')
