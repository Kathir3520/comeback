import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { logoSVG } from '../brand/logo'

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'md' | 'lg' | 'xl' }) {
  const v = {
    primary: 'bg-accent text-on-accent active:bg-accent-strong',
    secondary: 'bg-surface-2 text-ink active:opacity-80',
    ghost: 'bg-transparent text-ink ring-1 ring-line active:bg-surface-2',
    danger: 'bg-transparent text-danger ring-1 ring-line active:bg-surface-2',
  }[variant]
  const s = { md: 'min-h-11 px-4 text-[15px]', lg: 'min-h-13 px-5 text-base', xl: 'min-h-16 px-6 text-lg' }[size]
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-2xl font-bold transition select-none disabled:opacity-40 ${v} ${s} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Card({ children, className = '', title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={`rounded-3xl bg-surface p-4 ring-1 ring-line ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="text-[15px] font-extrabold tracking-tight">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Label({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`text-[11px] font-bold uppercase tracking-[0.08em] text-muted ${className}`}>{children}</div>
}

export function Chip({ active, children, onClick, className = '' }: { active?: boolean; children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 rounded-full px-4 text-sm font-semibold transition ${active ? 'bg-ink text-bg' : 'bg-surface-2 text-ink'} ${className}`}
    >
      {children}
    </button>
  )
}

export function Bar({ value, max, className = '', tone = 'accent' }: { value: number; max: number; className?: string; tone?: 'accent' | 'good' }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))
  return (
    <div className={`h-2.5 w-full overflow-hidden rounded-full bg-surface-2 ${className}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemax={max}>
      <div className={`h-full rounded-full ${tone === 'good' ? 'bg-good' : 'bg-accent'} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Check({ checked, onChange, label, detail, right }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; detail?: ReactNode; right?: ReactNode }) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center gap-3 py-2">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden
        className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ring-2 transition peer-focus-visible:outline-3 peer-focus-visible:outline-accent ${checked ? 'bg-accent ring-accent text-on-accent' : 'ring-line'}`}
      >
        {checked && (
          <svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] font-semibold leading-snug ${checked ? 'text-muted line-through decoration-1' : ''}`}>{label}</span>
        {detail && <span className="block text-[13px] leading-snug text-muted">{detail}</span>}
      </span>
      {right}
    </label>
  )
}

export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 999,
  unit,
  label,
  big,
}: {
  value: number | undefined
  onChange: (v: number) => void
  step?: number
  min?: number
  max?: number
  unit?: string
  label: string
  big?: boolean
}) {
  const v = value ?? 0
  const [draft, setDraft] = useState<string | null>(null)
  const set = (n: number) => onChange(Math.max(min, Math.min(max, Math.round(n * 100) / 100)))
  const shown = draft ?? (value === undefined ? '' : String(value))
  const size = shown.length >= 4 ? (big ? 'text-2xl' : 'text-xl') : big ? 'text-3xl' : 'text-2xl'
  return (
    <div className="flex flex-col items-stretch">
      <span className="mb-1 text-center text-[11px] font-bold uppercase tracking-wider text-muted">{label}</span>
      <div className="flex items-center gap-1 rounded-2xl bg-surface-2 p-1">
        <button type="button" aria-label={`Less ${label}`} onClick={() => { setDraft(null); set(v - step) }} className="grid h-12 w-11 shrink-0 place-items-center rounded-xl bg-surface text-2xl font-bold active:scale-95">
          −
        </button>
        <input
          inputMode="decimal"
          aria-label={label}
          value={shown}
          placeholder="–"
          onChange={(e) => {
            const t = e.target.value.replace(',', '.')
            setDraft(t)
            const n = parseFloat(t)
            if (t === '') onChange(0)
            else if (!Number.isNaN(n)) set(n)
          }}
          onBlur={() => setDraft(null)}
          className={`tnum w-full min-w-0 bg-transparent text-center font-extrabold outline-none ${size}`}
        />
        {unit && <span className="pr-1 text-xs font-semibold text-muted">{unit}</span>}
        <button type="button" aria-label={`More ${label}`} onClick={() => { setDraft(null); set(v + step) }} className="grid h-12 w-11 shrink-0 place-items-center rounded-xl bg-surface text-2xl font-bold active:scale-95">
          +
        </button>
      </div>
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    ref.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close" className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className="safe-bottom relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-5 outline-none sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full bg-surface-2">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Logo({ size = 32, className = '' }: { size?: number; className?: string }) {
  return <span className={`inline-block shrink-0 ${className}`} style={{ width: size, height: size }} aria-hidden dangerouslySetInnerHTML={{ __html: logoSVG(size) }} />
}

export function Note({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'warn' | 'good' | 'accent' }) {
  const t = { muted: 'bg-surface-2 text-ink', warn: 'bg-warn/12 text-ink', good: 'bg-good/12 text-ink', accent: 'bg-accent-soft text-ink' }[tone]
  return <div className={`rounded-2xl px-3.5 py-3 text-[14px] leading-snug ${t}`}>{children}</div>
}

const ICONS: Record<string, ReactNode> = {
  today: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M4 10h16M9 3v4M15 3v4" />
      <circle cx="12" cy="15" r="1.6" fill="currentColor" stroke="none" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M4 10h16M9 3v4M15 3v4M8 14h2M14 14h2M8 17h2" />
    </>
  ),
  pullup: (
    <>
      <path d="M3 5h18" />
      <path d="M8 5v4.5a4 4 0 0 0 8 0V5" />
      <circle cx="12" cy="13.5" r="2" />
      <path d="M12 16v5" />
    </>
  ),
  food: (
    <>
      <path d="M4 12h16a8 8 0 0 1-16 0z" />
      <path d="M9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4" />
    </>
  ),
  progress: (
    <>
      <path d="M4 20h16" />
      <path d="M7 16v-4M12 16V8M17 16v-7" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
    </>
  ),
  chevronLeft: <path d="M15 5l-7 7 7 7" />,
  chevronRight: <path d="M9 5l7 7-7 7" />,
  water: <path d="M12 3.5s-6 6.6-6 10.6a6 6 0 0 0 12 0c0-4-6-10.6-6-10.6z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  play: <path d="M8 5v14l11-7z" fill="currentColor" />,
  swap: <path d="M7 7h11l-3-3M17 17H6l3 3" />,
  timer: (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9v4l2.5 2M10 2.5h4" />
    </>
  ),
  camera: (
    <>
      <rect x="3.5" y="7" width="17" height="12.5" rx="3" />
      <path d="M9 7l1.5-2.5h3L15 7" />
      <circle cx="12" cy="13.2" r="3.2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.6v.4" />
    </>
  ),
  flag: <path d="M6 21V4h10l-2 4 2 4H6" />,
}

export function Icon({ name, size = 22, className = '' }: { name: keyof typeof ICONS | string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      {ICONS[name]}
    </svg>
  )
}

export function BigStat({ value, unit, label }: { value: ReactNode; unit?: string; label: string }) {
  return (
    <div>
      <div className="tnum text-3xl font-extrabold tracking-tight">
        {value}
        {unit && <span className="ml-1 text-base font-bold text-muted">{unit}</span>}
      </div>
      <div className="text-xs font-semibold text-muted">{label}</div>
    </div>
  )
}
