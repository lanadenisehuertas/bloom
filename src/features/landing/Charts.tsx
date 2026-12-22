import { CSSProperties, PointerEvent, useState } from 'react'
import { CYCLE_DAYS, STOPS, dayPlan } from './phases'

const DAYS = Array.from({ length: CYCLE_DAYS }, (_, i) => i + 1)

/** A row of 28 stems on a ground line. Stem height is that day's share of reps. */
function Garden({ bloom, label }: { bloom: boolean; label: string }) {
  return (
    <svg data-reveal viewBox="0 0 840 170" role="img" aria-label={label} className="mt-2 block w-full">
      <path d="M0 168H840" stroke="#17171F" strokeWidth="4" />
      {DAYS.map((day) => {
        const { repShare, stop } = dayPlan(day)
        const x = day * 30 - 15
        const y = 168 - (bloom ? 130 - (100 - repShare) * 2.6 : 92)
        return (
          // The plain plan comes up all at once; Bloom's grows day by day.
          <g key={day} className="landing-plant" style={{ '--h': `${168 - y}px`, '--d': bloom ? `${day * 35}ms` : '0ms' } as CSSProperties}>
            <path className="m-stem" d={`M${x} 166V${y}`} stroke="#14675A" strokeWidth="5" />
            <g className="m-head">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx={x} cy={y - 8} rx="6.5" ry="9.5" fill={bloom ? stop.fill : '#E3C9AF'} transform={`rotate(${a} ${x} ${y})`} />
            ))}
            <circle cx={x} cy={y} r="4.5" fill="#17171F" />
            </g>
          </g>
        )
      })}
    </svg>
  )
}

export function CompareGardens() {
  return (
    <div className="mt-10 grid gap-10">
      <figure>
        <figcaption className="text-[17px] font-bold">A plan that never changes: 28 days, 1 setting</figcaption>
        <Garden bloom={false} label="28 flowers, all the same height." />
      </figure>
      <figure>
        <figcaption className="text-[17px] font-bold">Your plan in Bloom: taller stems mean more reps</figcaption>
        <Garden bloom label="28 flowers. Short on period days 1 to 5, tall from day 6 to 21, a little shorter from day 22 to 28." />
        <div aria-hidden="true" className="mt-2 grid text-[14px] font-bold leading-tight sm:text-[16px]" style={{ gridTemplateColumns: '5fr 9fr 7fr 7fr' }}>
          <span>Period</span>
          <span>After it</span>
          <span>Steady</span>
          <span>Week before</span>
        </div>
      </figure>
    </div>
  )
}

/** Illustrative curves (0 to 100), hand-set to the usual textbook shape: estrogen
 *  climbs before ovulation with a lower second rise; progesterone rises after it. */
const ESTROGEN = [12, 12, 14, 16, 18, 22, 28, 36, 46, 58, 72, 86, 94, 72, 46, 44, 48, 54, 58, 60, 60, 56, 50, 42, 34, 26, 18, 13]
const PROGESTERONE = [6, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 7, 9, 13, 22, 36, 50, 64, 74, 80, 82, 78, 68, 54, 38, 24, 13, 7]

/** Smooth line through the points (Catmull-Rom, written as Bézier segments). */
function curve(values: number[]) {
  const at = (i: number) => {
    const k = Math.min(Math.max(i, 0), values.length - 1)
    return [((k + 0.5) / CYCLE_DAYS) * 1000, 240 - values[k] * 2.2] as const
  }
  return values.slice(1).reduce((d, _, i) => {
    const [[ax, ay], [bx, by], [cx, cy], [ex, ey]] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    return `${d}C${bx + (cx - ax) / 6} ${by + (cy - ay) / 6} ${cx - (ex - bx) / 6} ${cy - (ey - by) / 6} ${cx} ${cy}`
  }, `M${at(0).join(' ')}`)
}

const pct = (days: number) => `${(days / CYCLE_DAYS) * 100}%`

export function HormoneChart() {
  const [day, setDay] = useState<number | null>(null)
  const read = day ? dayPlan(day) : null
  const onPoint = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setDay(Math.min(CYCLE_DAYS, Math.max(1, Math.ceil(((e.clientX - r.left) / r.width) * CYCLE_DAYS))))
  }
  return (
    <figure className="mt-10">
      <div className="rounded-block border-2 border-cream-edge bg-white p-4 sm:p-8">
        <p data-testid="chart-readout" className="numerals mb-4 min-h-[3em] text-[17px] font-bold leading-snug sm:min-h-[1.5em]">
          {read ? `Day ${day}, ${read.stop.label}. ${read.change}. ${read.restSeconds}s rest.` : 'Point at any day to read it.'}
        </p>
        <div
          role="img"
          data-reveal
          onPointerDown={onPoint}
          onPointerMove={onPoint}
          aria-label="Typical pattern over 28 days. Estrogen is low during your period, climbs before ovulation, dips, rises again and then falls. Progesterone stays low until ovulation, rises after it and falls before your next period."
        >
          <div aria-hidden="true" className="relative h-[220px] sm:h-[300px]">
            {STOPS.map((s) => (
              <span key={s.key} className="absolute inset-y-0" style={{ left: pct(s.from - 1), width: pct(s.to - s.from + 1), backgroundColor: s.tint }} />
            ))}
            <svg viewBox="0 0 1000 250" preserveAspectRatio="none" className="m-wipe absolute inset-0 h-full w-full overflow-visible">
              <path d={curve(ESTROGEN)} fill="none" stroke="#C42557" strokeWidth="5" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
              <path d={curve(PROGESTERONE)} fill="none" stroke="#17171F" strokeWidth="5" strokeDasharray="2 11" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
            </svg>
            {day && <span className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-ink-900 transition-[left] duration-200 ease-out" style={{ left: pct(day - 0.5) }} />}
            <span className="absolute left-[14%] top-[22%] text-[15px] font-bold text-rose sm:text-[18px]">Estrogen</span>
            <span className="absolute right-[1%] top-[6%] text-[15px] font-bold sm:text-[18px]">Progesterone</span>
          </div>
          <div aria-hidden="true" className="mt-1 flex h-[84px] items-end">
            {STOPS.map((s, i) => (
              <span
                key={s.key}
                className={`m-block border-r-2 border-white p-1.5 text-[13px] font-bold leading-tight last:border-0 sm:p-3 sm:text-[17px] ${s.key === 'period' ? 'text-white' : ''}`}
                style={{ width: pct(s.to - s.from + 1), height: `${dayPlan(s.day).repShare}%`, backgroundColor: s.fill, '--d': `${i * 320}ms` } as CSSProperties}
              >
                {s.key === 'ovulation' ? '' : s.label}
              </span>
            ))}
          </div>
          <div aria-hidden="true" className="mt-2 flex justify-between text-[14px] font-medium text-ink-500">
            <span>Day 1</span>
            <span className="font-bold text-ink-900">Ovulation, day 14</span>
            <span>Day 28</span>
          </div>
        </div>
        <p className="mt-3 text-[16px] font-medium text-ink-700">
          Lines: typical pattern, simplified. Yours may differ. Blocks: your share of reps in Bloom.
        </p>
      </div>

      <div className="mt-4 overflow-hidden rounded-block border-2 border-cream-edge bg-white">
        <table className="w-full text-left text-[16px] sm:text-[18px]">
          <caption className="sr-only">What Bloom changes in each phase of a 28-day cycle</caption>
          <thead>
            <tr className="bg-cream-deep text-[15px] sm:text-[17px]">
              <th scope="col" className="px-4 py-3 sm:px-8">Phase</th>
              <th scope="col" className="hidden py-3 pr-4 sm:table-cell">Days</th>
              <th scope="col" className="py-3 pr-3">Workout</th>
              <th scope="col" className="py-3 pr-4 sm:pr-8">Rest</th>
            </tr>
          </thead>
          <tbody>
            {STOPS.map((s) => {
              const plan = dayPlan(s.day)
              return (
                <tr
                  key={s.key}
                  onPointerEnter={() => setDay(s.day)}
                  className="border-t-2 border-cream-edge align-top transition-colors duration-200"
                  style={{ backgroundColor: read?.stop.key === s.key ? s.tint : undefined }}
                >
                  <th scope="row" className="px-4 py-3 font-bold sm:px-8">
                    <span aria-hidden="true" className="mr-2 inline-block h-3.5 w-3.5 rounded-full" style={{ backgroundColor: s.fill }} />
                    {s.label}
                  </th>
                  <td className="numerals hidden py-3 pr-4 sm:table-cell">{s.from === s.to ? s.from : `${s.from} to ${s.to}`}</td>
                  <td className="py-3 pr-3">{plan.change}</td>
                  <td className="numerals py-3 pr-4 sm:pr-8">{plan.restSeconds}s</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
