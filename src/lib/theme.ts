export type ThemePref = 'system' | 'light' | 'dark'

let mq: MediaQueryList | null = null
let listener: (() => void) | null = null

export function applyTheme(pref: ThemePref): void {
  if (typeof document === 'undefined') return
  const set = () => {
    const dark = pref === 'dark' || (pref === 'system' && !!mq?.matches)
    document.documentElement.classList.toggle('dark', dark)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0d0f13' : '#f5f6f8')
  }
  if (typeof matchMedia !== 'undefined') {
    mq = mq ?? matchMedia('(prefers-color-scheme: dark)')
    if (listener) mq.removeEventListener('change', listener)
    listener = set
    mq.addEventListener('change', listener)
  }
  set()
}
