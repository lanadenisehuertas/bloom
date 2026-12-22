import { useState } from 'react'
import { CyclePhase, phaseOnDate, startPeriod } from '../../domain/cycle'
import { buildMonthGrid, formatMonth, monthKey } from '../../domain/month'
import { todayLocalDate } from '../../lib/localDate'
import { Phone, Screen } from './Phone'
import { CYCLE_DAYS, PERIOD_DAYS } from './phases'

const CELL: Record<CyclePhase, { name: string; letter: string; className: string }> = {
  menstrual: { name: 'Period', letter: 'P', className: 'bg-rose text-white' },
  follicular: { name: 'Follicular', letter: 'F', className: 'bg-mint' },
  ovulation: { name: 'Ovulation', letter: 'O', className: 'bg-sun' },
  luteal: { name: 'Luteal', letter: 'L', className: 'bg-lilac' },
}

const longDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })

/** Try-it calendar. Runs the app's own period filling and phase rules on a blank
 *  sample month; nothing here is saved. */
export function TapCalendar() {
  const [start, setStart] = useState<string | null>(null)
  const month = monthKey(todayLocalDate())
  const cells = buildMonthGrid(month)
  const periodDays = start ? startPeriod([], start, PERIOD_DAYS) : []
  const startIndex = cells.findIndex((c) => c.date === start)
  const phaseOf = (date: string) =>
    start ? (phaseOnDate(date, periodDays, CYCLE_DAYS, PERIOD_DAYS, start)?.phase ?? null) : null

  return (
    <div className="px-3 pb-6 pt-2 max-sm:px-2">
      <p className="px-1 font-display text-[26px] font-extrabold leading-tight">Cycle</p>
      <p aria-live="polite" className="mt-3 min-h-[92px] rounded-block bg-rose p-3.5 text-[16px] font-bold leading-snug text-white">
        {start
          ? `Period from ${longDate(start)}. Bloom filled in ${PERIOD_DAYS} days and colored in the rest.`
          : 'Your turn. Tap any day to pretend your period started.'}
      </p>
      <div className="mt-3 rounded-block border-2 border-cream-edge bg-white p-2">
        <p className="pb-2 text-center font-display text-[17px] font-bold">{formatMonth(month)}</p>
        <div role="group" aria-label="Sample calendar" className="grid grid-cols-7 gap-0.5">
          {cells.map((c, i) => {
            const phase = phaseOf(c.date)
            const cell = phase && CELL[phase]
            return (
              <button
                key={c.date}
                type="button"
                aria-label={`${longDate(c.date)}${cell ? `, ${cell.name}` : ''}`}
                aria-pressed={c.date === start}
                onClick={() => setStart(c.date)}
                // Colour spreads outward from the day you tapped; press feedback stays instant.
                style={{ transitionDelay: start ? `${Math.abs(i - startIndex) * 28}ms, 0ms, 0ms` : undefined }}
                className={`landing-day flex min-h-[48px] flex-col items-center justify-center rounded-xl text-[15px] font-bold leading-none transition-[background-color,transform,box-shadow] duration-300 active:scale-[0.94] ${
                  cell ? cell.className : 'bg-cream-deep text-ink-700'
                } ${c.date === start ? 'ring-2 ring-inset ring-ink-900' : ''}`}
              >
                <span className="numerals">{c.dayOfMonth}</span>
                <span aria-hidden="true" className="mt-1 h-[12px] text-[12px] leading-none">{cell?.letter}</span>
              </button>
            )
          })}
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1 px-1 text-[14px] font-medium">
          {Object.values(CELL).map((c) => (
            <li key={c.name} className="flex items-center gap-2">
              <span aria-hidden="true" className={`inline-flex h-5 w-5 items-center justify-center rounded-md text-[12px] font-bold ${c.className}`}>{c.letter}</span>
              {c.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const STEPS = [
  { title: 'Tell Bloom about you', text: 'Height, weight, age, goal. If your goal date asks for an unsafe pace, Bloom says so and suggests a kinder one.', screen: 'onboarding', alt: 'Setup screen with height, weight, age and activity level' },
  { title: 'Tap the day your period started', text: 'Bloom fills in 5 days until it learns your real length. Try it on the phone.', screen: null, alt: '' },
  { title: 'Open today’s plan', text: 'Today already has the right workout for your day. Full session or 10 minutes, you choose.', screen: 'today', alt: 'Today screen showing a Glutes and Hips workout with Start workout and 10 min buttons' },
  { title: 'Do one move at a time', text: 'Big button, form cues, and a rest timer set for your phase. Tap when a set is done.', screen: 'focus', alt: 'Guided session showing the first move, set 1 of 3, and a Set 1 done button' },
  { title: 'Watch the slow trend', text: 'Progress uses your 7-day average weight, plus measurements and photos if you want them.', screen: 'progress', alt: 'Progress screen with a 7-day average weight and a trend line' },
] as const

export function Tutorial() {
  const [index, setIndex] = useState(1)
  const [slide, setSlide] = useState('')
  const step = STEPS[index]
  return (
    <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_360px] lg:gap-20">
      <ol className="flex gap-2 lg:block">
        {STEPS.map((s, i) => (
          <li key={s.title} className="lg:border-t-[3px] lg:border-ink-900 lg:last:border-b-[3px]">
            <button
              type="button"
              aria-pressed={i === index}
              aria-label={`Step ${i + 1}: ${s.title}`}
              onClick={() => {
                if (i === index) return
                setSlide(i > index ? 'slide-in-next' : 'slide-in-prev')
                setIndex(i)
              }}
              className="landing-step group flex min-h-[52px] items-start gap-5 text-left lg:w-full lg:py-5"
            >
              <span
                className={`landing-dot flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full font-display text-[22px] font-extrabold transition-transform duration-200 group-active:scale-[0.94] ${
                  i === index ? 'bg-rose text-white' : 'bg-white text-ink-900'
                }`}
              >
                {i + 1}
              </span>
              <span className="landing-nudge hidden pt-2 lg:block">
                <span className="block font-display text-[28px] font-extrabold leading-tight">{s.title}</span>
                <span className="landing-fold" data-open={i === index}>
                  <span className="block overflow-hidden">
                    <span className="block max-w-[32em] pt-2 text-[18px] leading-snug">{s.text}</span>
                  </span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="lg:hidden" aria-live="polite">
        <h3 className="font-display text-[26px] font-extrabold leading-tight">{step.title}</h3>
        <p className="mt-2">{step.text}</p>
      </div>
      <div data-reveal>
        <Phone tilt={5} className="m-phone [--rise:80px] mx-auto w-full max-w-[360px]">
          <div key={index} className={slide}>
            {step.screen ? <Screen name={step.screen} alt={step.alt} /> : <TapCalendar />}
          </div>
        </Phone>
      </div>
    </div>
  )
}
