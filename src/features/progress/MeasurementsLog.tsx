import { useState } from 'react'
import { Ruler } from 'lucide-react'
import { useMeasurements } from '../../hooks/useMeasurements'
import { Card } from '../../components/Card'
import { Button } from '../../components/Button'
import { formatDate, todayLocalDate } from '../../lib/localDate'
import { useToast } from '../../components/Toast'

function numberField(value: string): number | undefined {
  const n = parseFloat(value.replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : undefined
}

const SITES = [
  ['waistCm', 'waist'],
  ['hipsCm', 'hips'],
  ['upperArmCm', 'arm'],
  ['thighCm', 'thigh'],
] as const

const inputClass = 'w-full min-h-[48px] rounded-chip border-2 border-cream-edge bg-white px-4 py-3 text-[16px]'
const labelClass = 'flex flex-col gap-1 text-label font-medium text-ink-500'

export function MeasurementsLog() {
  const { measurements, logMeasurement } = useMeasurements()
  const toast = useToast()
  const [waistCm, setWaistCm] = useState('')
  const [hipsCm, setHipsCm] = useState('')
  const [upperArmCm, setUpperArmCm] = useState('')
  const [thighCm, setThighCm] = useState('')

  const hasAnyInput = [waistCm, hipsCm, upperArmCm, thighCm].some((v) => v.trim() !== '')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!hasAnyInput) return
    await logMeasurement({
      date: todayLocalDate(),
      waistCm: numberField(waistCm),
      hipsCm: numberField(hipsCm),
      upperArmCm: numberField(upperArmCm),
      thighCm: numberField(thighCm),
    })
    setWaistCm('')
    setHipsCm('')
    setUpperArmCm('')
    setThighCm('')
    toast({ message: 'Measurements saved' })
  }

  const sorted = [...measurements].sort((a, b) => (a.date < b.date ? 1 : -1))

  return (
    <Card id="measurements-log" className="space-y-4">
      <div className="flex items-center gap-2">
        <Ruler size={18} aria-hidden="true" className="text-ink-500" />
        <h3 className="font-display text-lg font-bold">Measurements</h3>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
        <label className={labelClass}>
          Waist (cm)
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            aria-label="Waist (cm)"
            value={waistCm}
            onChange={(e) => setWaistCm(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Hips (cm)
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            aria-label="Hips (cm)"
            value={hipsCm}
            onChange={(e) => setHipsCm(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Upper arm (cm)
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            aria-label="Upper arm (cm)"
            value={upperArmCm}
            onChange={(e) => setUpperArmCm(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Thigh (cm)
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            aria-label="Thigh (cm)"
            value={thighCm}
            onChange={(e) => setThighCm(e.target.value)}
            className={inputClass}
          />
        </label>
        <Button type="submit" disabled={!hasAnyInput} className="col-span-2">
          Log measurements
        </Button>
      </form>

      {sorted.length > 0 && (
        <ul className="space-y-2">
          {sorted.slice(0, 6).map((m) => (
            <li key={m.date} className="space-y-1.5 rounded-chip bg-cream-deep px-3 py-2.5">
              <span className="block text-label font-bold">{formatDate(m.date)}</span>
              <span className="flex flex-wrap gap-1.5">
                {SITES.filter(([key]) => m[key] != null).map(([key, label]) => (
                  <span key={key} className="numerals rounded-full bg-white px-2 py-0.5 text-label font-bold">
                    {label} {m[key]}cm
                  </span>
                ))}
              </span>
              {/* Kept for tests/screen readers: the original single-line summary text. */}
              <span className="sr-only">
                {m.date}: {SITES.filter(([key]) => m[key] != null).map(([key, label]) => `${label} ${m[key]}cm`).join(' / ')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

