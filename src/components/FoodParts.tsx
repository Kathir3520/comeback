import { FOOD_ITEMS, GLASS_ML, LUNCH, PROTEIN_TARGET, PUFFS_NOTE, SUPPLEMENTS, VEGETABLES, WATER_TARGET_ML } from '../data/food'
import type { ISODate } from '../data/types'
import { minutesNow } from '../lib/date'
import { foodProtein, lunchProtein, totalProtein, vegPairFor, wheyAllowed } from '../lib/protein'
import { ensureFoodDay, foodDayOf, useStore } from '../store'
import { Bar, Card, Check, Chip, Icon, Note } from './ui'

export function ProteinBar({ date }: { date: ISODate }) {
  const { state } = useStore()
  const day = foodDayOf(state, date)
  const total = totalProtein(day)
  const reached = total >= PROTEIN_TARGET.min
  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <div className="tnum text-4xl font-extrabold tracking-tight">
            {total}
            <span className="ml-1 text-base font-bold text-muted">g</span>
          </div>
          <div className="text-xs font-semibold text-muted">Protein ticked so far (approximate)</div>
        </div>
        <div className="text-right text-sm font-bold text-muted">
          Target
          <div className="tnum text-ink">
            {PROTEIN_TARGET.min}-{PROTEIN_TARGET.max} g
          </div>
        </div>
      </div>
      <Bar value={total} max={PROTEIN_TARGET.min} className="mt-3" tone={reached ? 'good' : 'accent'} />
      {reached && <p className="mt-2 text-sm font-semibold text-good">Target reached for today.</p>}
    </div>
  )
}

export function FoodChecklist({ date, compact }: { date: ISODate; compact?: boolean }) {
  const { state, update } = useStore()
  const day = foodDayOf(state, date)
  const tick = (id: string, v: boolean) => update((d) => void (ensureFoodDay(d, date).ticks[id] = v))
  const pair = vegPairFor(date)
  const lunchOn = !!day.ticks[LUNCH.id]
  return (
    <div>
      <div className="divide-y divide-line">
        {FOOD_ITEMS.map((f) => (
          <Check
            key={f.id}
            checked={!!day.ticks[f.id]}
            onChange={(v) => tick(f.id, v)}
            label={f.label}
            detail={[f.detail, f.proteinText + ' protein'].filter(Boolean).join(' · ')}
          />
        ))}
        <div>
          <Check
            checked={lunchOn}
            onChange={(v) => tick(LUNCH.id, v)}
            label={LUNCH.label}
            detail={`${compact ? '' : LUNCH.detail + ' · '}about ${lunchProtein({ ...day, ticks: { ...day.ticks, [LUNCH.id]: true } })} g protein`}
          />
          {lunchOn && (
            <div className="mb-3 ml-10 space-y-2">
              <div className="flex flex-wrap gap-2">
                <Chip active={!day.lunchChicken} onClick={() => update((d) => void (ensureFoodDay(d, date).lunchChicken = false))}>
                  No chicken · {LUNCH.withoutChicken} g
                </Chip>
                <Chip active={day.lunchChicken} onClick={() => update((d) => void (ensureFoodDay(d, date).lunchChicken = true))}>
                  With chicken · {LUNCH.withChicken} g
                </Chip>
              </div>
              <div className="flex flex-wrap gap-2">
                <Chip active={day.lunchRice} onClick={() => update((d) => void (ensureFoodDay(d, date).lunchRice = true))}>
                  Rice meal or biryani
                </Chip>
                <Chip active={!day.lunchRice} onClick={() => update((d) => void (ensureFoodDay(d, date).lunchRice = false))}>
                  No rice, e.g. shawarma
                </Chip>
              </div>
              {day.lunchRice && <p className="text-[13px] text-muted">The rice in lunch is part of your 3-4 cups for the day, so its protein is counted only once.</p>}
            </div>
          )}
        </div>
      </div>
      {!compact && <VegPicker date={date} />}
      {compact && (
        <p className="mt-2 text-[13px] text-muted">
          Vegetables today: try {pair[0].toLowerCase()} and {pair[1].toLowerCase()}.
        </p>
      )}
      <div className="mt-3">
        <Note>{PUFFS_NOTE}</Note>
      </div>
    </div>
  )
}

export function VegPicker({ date }: { date: ISODate }) {
  const { state, update } = useStore()
  const day = foodDayOf(state, date)
  const pair = vegPairFor(date)
  const toggle = (v: string) =>
    update((d) => {
      const f = ensureFoodDay(d, date)
      f.veg = f.veg.includes(v) ? f.veg.filter((x) => x !== v) : [...f.veg, v]
    })
  return (
    <div className="mt-4">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-[15px] font-extrabold">Vegetables</h3>
        <span className={`text-sm font-bold ${day.veg.length >= 2 ? 'text-good' : 'text-muted'}`}>{day.veg.length} of 2 picked</span>
      </div>
      <p className="mb-2 text-[13px] text-muted">
        Today's idea: {pair[0]} and {pair[1]}. Pick at least 2.
      </p>
      <div className="flex flex-wrap gap-2">
        {VEGETABLES.map((v) => (
          <Chip key={v} active={day.veg.includes(v)} onClick={() => toggle(v)} className={pair.includes(v) && !day.veg.includes(v) ? 'ring-2 ring-accent' : ''}>
            {v}
          </Chip>
        ))}
      </div>
    </div>
  )
}

export function SupplementsCard({ date, gymDay }: { date: ISODate; gymDay: boolean }) {
  const { state, update, today } = useStore()
  const day = foodDayOf(state, date)
  const afterTime = date === today && minutesNow() >= SUPPLEMENTS.timeMinutes
  const allowWhey = wheyAllowed(day, gymDay)
  const food = foodProtein(day)
  return (
    <Card title="Supplements" action={<span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-bold">{SUPPLEMENTS.time}</span>}>
      {afterTime && (!day.creatine || (gymDay && !day.whey)) && (
        <div className="mb-2">
          <Note tone="accent">It is past {SUPPLEMENTS.time}. Time for your {gymDay && !day.whey ? 'creatine and whey' : 'creatine'}.</Note>
        </div>
      )}
      <div className="divide-y divide-line">
        <Check
          checked={day.creatine}
          onChange={(v) => update((d) => void (ensureFoodDay(d, date).creatine = v))}
          label={`${SUPPLEMENTS.creatine.label} · ${SUPPLEMENTS.time}`}
          detail={SUPPLEMENTS.creatine.detail}
        />
        {allowWhey ? (
          <Check
            checked={day.whey}
            onChange={(v) => update((d) => void (ensureFoodDay(d, date).whey = v))}
            label={`${SUPPLEMENTS.whey.label} · ${SUPPLEMENTS.time}${gymDay ? '' : ' (optional)'}`}
            detail={`About ${SUPPLEMENTS.whey.protein} g protein. ${gymDay ? SUPPLEMENTS.whey.gymDetail : SUPPLEMENTS.whey.otherDetail}`}
          />
        ) : (
          <p className="py-3 text-[13px] text-muted">
            No whey needed today. Food protein is about {food} g, which is already at least 110 g.
          </p>
        )}
      </div>
    </Card>
  )
}

export function WaterCard({ date }: { date: ISODate }) {
  const { state, update } = useStore()
  const ml = state.water[date] ?? 0
  const change = (delta: number) => update((d) => void (d.water[date] = Math.max(0, (d.water[date] ?? 0) + delta)))
  const litres = (ml / 1000).toFixed(ml % 1000 === 0 ? 1 : 2)
  return (
    <Card
      title={
        <span className="inline-flex items-center gap-1.5">
          <Icon name="water" size={18} /> Water
        </span>
      }
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="tnum text-4xl font-extrabold tracking-tight">
            {litres}
            <span className="ml-1 text-base font-bold text-muted">L</span>
          </div>
          <div className="text-xs font-semibold text-muted">
            Target {WATER_TARGET_ML.min / 1000}-{WATER_TARGET_ML.max / 1000} L · {Math.round(ml / GLASS_ML)} glasses
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => change(-GLASS_ML)} aria-label="Remove a glass" className="grid h-13 w-13 place-items-center rounded-2xl bg-surface-2 text-2xl font-bold">
            −
          </button>
          <button onClick={() => change(GLASS_ML)} aria-label="Add a glass of 250 ml" className="h-13 rounded-2xl bg-accent px-4 text-[15px] font-extrabold text-on-accent">
            + 250 ml
          </button>
        </div>
      </div>
      <Bar value={ml} max={WATER_TARGET_ML.min} className="mt-3" tone={ml >= WATER_TARGET_ML.min ? 'good' : 'accent'} />
    </Card>
  )
}
