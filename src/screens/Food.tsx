import { FoodChecklist, ProteinBar, SupplementsCard, VegPicker, WaterCard } from '../components/FoodParts'
import { Card, Label, Note } from '../components/ui'
import { PUFFS_NOTE } from '../data/food'
import { formatLong } from '../lib/date'
import { useStore } from '../store'

export default function Food() {
  const { today, day } = useStore()
  const gymDay = !!day(today).workout
  return (
    <div className="space-y-4">
      <div>
        <Label>{formatLong(today)}</Label>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Food</h1>
        <p className="mt-1 text-[15px] text-muted">Tick what you ate today. Any order, any time.</p>
      </div>
      <ProteinBar date={today} />
      <Card title="Today's food">
        <FoodChecklist date={today} />
      </Card>
      <Card title="Vegetables">
        <VegPicker date={today} />
      </Card>
      <SupplementsCard date={today} gymDay={gymDay} />
      <WaterCard date={today} />
      <Note>{PUFFS_NOTE}</Note>
    </div>
  )
}
