// Takes README screenshots with Chrome in iPhone emulation, using demo data.
// Usage: start `npm run dev`, then `node scripts/screenshots.ts`.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const BASE = process.env.BASE_URL ?? 'http://localhost:5173/'
const OUT = 'docs/screenshots'
const PORT = 9333

type Shot = { name: string; url: string; width?: number; height?: number; full?: boolean; scrollTo?: string; dark?: boolean; light?: boolean }
const SHOTS: Shot[] = JSON.parse(process.argv[2] ?? '[]')

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/comeback-shots', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function main() {
  mkdirSync(OUT, { recursive: true })
  let ws = ''
  for (let i = 0; i < 50 && !ws; i++) {
    await sleep(200)
    try {
      const list = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[]
      ws = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl ?? ''
    } catch { /* not up yet */ }
  }
  const sock = new WebSocket(ws)
  await new Promise((r) => sock.addEventListener('open', r))
  let id = 0
  const pending = new Map<number, (v: any) => void>()
  sock.addEventListener('message', (e) => {
    const m = JSON.parse(String(e.data))
    if (m.id && pending.has(m.id)) pending.get(m.id)!(m.result ?? m.error)
  })
  const send = (method: string, params: object = {}) => new Promise<any>((r) => { const n = ++id; pending.set(n, r); sock.send(JSON.stringify({ id: n, method, params })) })

  await send('Page.enable')
  for (const s of SHOTS) {
    const width = s.width ?? 393
    const height = s.height ?? 852
    const mobile = width < 600
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 3 : 2, mobile })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: s.light ? 'light' : 'dark' }] })
    await send('Page.navigate', { url: BASE + s.url })
    await sleep(3500)
    if (s.scrollTo) await send('Runtime.evaluate', { expression: `[...document.querySelectorAll('h2,h3,div,span')].find(e=>e.textContent.trim()===${JSON.stringify(s.scrollTo)})?.scrollIntoView({block:'start'}); window.scrollBy(0,-70)` })
    await sleep(800)
    let clip
    if (s.full) {
      const r = await send('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true })
      clip = { x: 0, y: 0, width, height: r.result.value, scale: 1 }
    }
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!s.full, ...(clip ? { clip } : {}) })
    writeFileSync(`${OUT}/${s.name}.png`, Buffer.from(shot.data, 'base64'))
    console.log('saved', s.name)
  }
  sock.close()
}
main().finally(() => chrome.kill())
