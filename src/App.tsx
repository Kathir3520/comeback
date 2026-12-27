import { Suspense, lazy, useState } from 'react'
import { Button, Chip, Icon, Logo, Note, Sheet } from './components/ui'
import { applyTheme, type ThemePref } from './lib/theme'
import { go, useRoute, type Route } from './lib/route'
import { StoreProvider, useStore } from './store'
import Today from './screens/Today'

const Player = lazy(() => import('./screens/Player'))
const Calendar = lazy(() => import('./screens/Calendar'))
const Pullup = lazy(() => import('./screens/Pullup'))
const Food = lazy(() => import('./screens/Food'))
const Progress = lazy(() => import('./screens/Progress'))

const TABS: { id: Route; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'pullup', label: 'Pull-up' },
  { id: 'food', label: 'Food' },
  { id: 'progress', label: 'Progress' },
]

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

function Shell() {
  const route = useRoute()
  const { saveError, active } = useStore()
  const [settings, setSettings] = useState(false)
  const inWorkout = route === 'workout'

  return (
    <div className="min-h-dvh bg-bg text-ink">
      {!inWorkout && (
        <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-xl items-center gap-2.5 px-4">
            <Logo size={32} />
            <span className="text-[19px] font-extrabold tracking-tight">Comeback</span>
            <div className="flex-1" />
            {active && (
              <button onClick={() => go('workout')} className="h-10 rounded-full bg-accent px-4 text-[13px] font-extrabold text-on-accent">
                Workout running
              </button>
            )}
            <button onClick={() => setSettings(true)} aria-label="Settings" className="grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-surface">
              <Icon name="settings" />
            </button>
          </div>
        </header>
      )}

      {new URLSearchParams(window.location.search).has('demo') && !inWorkout && (
        <div className="bg-accent-soft py-1.5 text-center text-[12px] font-bold text-accent">Demo with sample data. Nothing is saved.</div>
      )}
      {saveError && (
        <div className="mx-auto max-w-xl px-4 pt-3">
          <Note tone="warn">This device would not save your last change (storage may be full or blocked). Export a backup from Progress.</Note>
        </div>
      )}

      <main className={`mx-auto max-w-xl px-4 ${inWorkout ? '' : 'pb-28 pt-4'}`}>
        <Suspense fallback={<div className="py-20 text-center text-muted">Loading</div>}>
          {route === 'today' && <Today />}
          {route === 'workout' && <Player />}
          {route === 'calendar' && <Calendar />}
          {route === 'pullup' && <Pullup />}
          {route === 'food' && <Food />}
          {route === 'progress' && <Progress />}
        </Suspense>
      </main>

      {!inWorkout && (
        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur" aria-label="Main">
          <div className="mx-auto grid max-w-xl grid-cols-5">
            {TABS.map((t) => {
              const on = route === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => go(t.id)}
                  aria-current={on ? 'page' : undefined}
                  className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold ${on ? 'text-accent' : 'text-muted'}`}
                >
                  <Icon name={t.id} size={24} />
                  {t.label}
                </button>
              )
            })}
          </div>
        </nav>
      )}

      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
    </div>
  )
}

function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, update } = useStore()
  const setTheme = (t: ThemePref) => {
    update((d) => void (d.settings.theme = t))
    applyTheme(t)
  }
  return (
    <Sheet open={open} onClose={onClose} title="Settings">
      <div className="space-y-5">
        <div>
          <div className="mb-2 text-sm font-bold">Appearance</div>
          <div className="flex gap-2">
            {(['system', 'light', 'dark'] as ThemePref[]).map((t) => (
              <Chip key={t} active={state.settings.theme === t} onClick={() => setTheme(t)}>
                {t === 'system' ? 'Match phone' : t === 'light' ? 'Light' : 'Dark'}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-sm font-bold">Smallest dumbbell jump</div>
          <p className="mb-2 text-[13px] text-muted">Used when the app suggests a heavier or lighter weight.</p>
          <div className="flex gap-2">
            {[1, 2, 2.5].map((s) => (
              <Chip key={s} active={state.settings.step === s} onClick={() => update((d) => void (d.settings.step = s))}>
                {s} kg
              </Chip>
            ))}
          </div>
        </div>
        <p className="text-[13px] text-muted">Everything is saved only on this device. Use Progress, then Export, to keep a backup.</p>
        <Button variant="secondary" className="w-full" onClick={onClose}>
          Done
        </Button>
      </div>
    </Sheet>
  )
}
