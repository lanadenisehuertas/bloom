import { CSSProperties, useState } from 'react'
import { CycleRing } from '../../components/CycleRing'
import { DEFAULT_PERIOD_LENGTH, phaseOnDate } from '../../domain/cycle'
import { buildMonthGrid, formatMonth } from '../../domain/month'
import { applyCyclePhaseModifier } from '../../domain/workoutProgram'
import { WORKOUT_DAYS } from '../../data/workoutProgram'
import { lateSample } from './late'
import { Phone } from './Phone'
import { PosyMood } from './Posy'
import { CYCLE_DAYS } from './phases'
import { Stack } from './Stack'

/** Past two weeks the app switches to an estimate, so the slider stops well short. */
const MAX_LATE = 10
/** The strip: 3 days before the expected day, then room for 5 guessed days at the end. */
const BEFORE = 3
const STRIP = BEFORE + 1 + MAX_LATE + DEFAULT_PERIOD_LENGTH

const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`

type Sample = ReturnType<typeof lateSample>

const kindOf = (date: string, s: Sample) => {
  const info = phaseOnDate(date, s.periodDays, s.average, DEFAULT_PERIOD_LENGTH, s.today)
  return info?.predictedPeriod ? 'guess' : (info?.phase ?? null)
}

/** The app's Cycle screen for the sample. The text beside it says the same. */
function CyclePhone({ sample }: { sample: Sample }) {
  const { forecast, phase, month, today } = sample
  const bleeding = phase === 'menstrual'
  return (
    <div aria-hidden="true" data-reveal>
      <Phone className="m-phone [--rise:80px] mx-auto w-full max-w-[340px]">
        <div className="px-3 pt-1">
          <p className="px-1 font-display text-[26px] font-extrabold leading-tight">Cycle</p>
          <div className={`mt-2 min-h-[196px] rounded-block p-4 transition-colors duration-500 ${bleeding ? 'bg-rose text-white' : 'bg-lilac'}`}>
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-[26px] font-extrabold leading-tight">{bleeding ? 'Menstrual' : 'Luteal'}</p>
              <CycleRing cycleDay={sample.cycleDay} cycleLength={sample.average} periodLength={DEFAULT_PERIOD_LENGTH} size={72} />
            </div>
            <p className="mt-2 text-[14px] font-bold leading-snug">
              {forecast.isLate
                ? `Your period was expected ${-forecast.daysUntilNextPeriod} days ago. Mark it below when it starts and Bloom re-learns your cycle.`
                : forecast.daysUntilNextPeriod <= 0
                  ? 'Your period is due about now.'
                  : `Next period in about ${days(forecast.daysUntilNextPeriod)}.`}
            </p>
          </div>
          <div className="mt-3 rounded-block border-2 border-cream-edge bg-white p-2.5">
            <p className="pb-2 text-center font-display text-[16px] font-bold">{formatMonth(month)}</p>
            <div className="grid grid-cols-7 gap-1">
              {buildMonthGrid(month).map((c) => {
                const kind = kindOf(c.date, sample)
                return (
                  <span
                    key={c.date}
                    className={`numerals flex h-[38px] items-center justify-center rounded-xl border-2 text-[14px] font-bold transition-colors duration-500 ${
                      kind === 'menstrual'
                        ? 'border-rose bg-rose text-white'
                        : kind === 'guess'
                          ? 'border-dashed border-rose bg-white text-rose'
                          : kind === 'luteal'
                            ? 'border-transparent bg-[#ECE8FF]'
                            : kind === 'ovulation'
                              ? 'border-transparent bg-[#FFF1CC]'
                              : kind === 'follicular'
                                ? 'border-transparent bg-[#E3F6EC]'
                                : 'border-transparent'
                    } ${c.date === today ? 'ring-2 ring-ink-900 ring-offset-1' : ''}`}
                  >
                    {c.dayOfMonth}
                  </span>
                )
              })}
            </div>
            <p className="mt-3 flex items-center gap-2 px-1 text-[13px] font-medium">
              <span className="h-4 w-4 rounded-md border-2 border-dashed border-rose" /> Predicted period
            </p>
          </div>
        </div>
      </Phone>
    </div>
  )
}

const PETAL = 'M10 78C1 60 0 34 2 20C4 8 7 2 10 2C13 2 16 8 18 20C20 34 19 60 10 78Z'

/** One petal per day. The five dashed ones are Bloom's guess, and they move as a
 *  group, because that is what the app does each morning nothing is marked. */
function Strip({ late, started }: { late: number; started: boolean }) {
  return (
    <svg viewBox={`0 0 ${STRIP * 20} 80`} aria-hidden="true" className="block w-full overflow-visible">
      <g className="landing-slide" style={{ translate: `${(BEFORE + late + (started ? 0 : 1)) * 20}px 0` }}>
        {Array.from({ length: DEFAULT_PERIOD_LENGTH }, (_, i) => (
          <path
            key={i}
            d={PETAL}
            transform={`translate(${i * 20} 0)`}
            className="landing-guess"
            style={{ transitionDelay: started ? `${i * 70}ms` : '0ms' }}
            fill={started ? '#C42557' : '#FFFFFF'}
            stroke="#C42557"
            strokeWidth="2"
            strokeDasharray={started ? undefined : '5 4'}
          />
        ))}
      </g>
      {Array.from({ length: BEFORE + 1 + MAX_LATE }, (_, i) => (
        <path
          key={i}
          d={PETAL}
          transform={`translate(${i * 20} 0)`}
          className="landing-day-petal"
          data-on={i < BEFORE + late + (started ? 0 : 1)}
          fill="#A292FF"
          stroke="#ECE8FF"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  )
}

type Moment = 'due' | 'soon' | 'late' | 'started'

export function LatePeriod() {
  const [late, setLate] = useState(4)
  const [started, setStarted] = useState(false)
  const sample = lateSample(late, started)
  const moment: Moment = started ? 'started' : late === 0 ? 'due' : sample.forecast.isLate ? 'late' : 'soon'
  const average = Math.round(sample.average)
  // The plan while waiting, from the same rule the workout screen uses.
  const waiting = applyCyclePhaseModifier(WORKOUT_DAYS.A, 'luteal', { cycleDay: CYCLE_DAYS + late + 1, cycleLength: CYCLE_DAYS })

  const texts: [Moment, string][] = [
    ['due', 'Bloom says it’s due about now. The dashed petals are its guess.'],
    ['soon', 'Still “due about now”. Bloom gives it 3 days before it says anything else.'],
    ['late', 'Bloom tells you how many days it has been, then waits for you to mark it.'],
    ['started', `You tapped the day, and Bloom counted: this cycle was ${days(CYCLE_DAYS + late)}. ${
      average === CYCLE_DAYS ? `It still plans for about ${days(average)}.` : `It now plans for about ${days(average)}, not ${CYCLE_DAYS}.`
    }`],
  ]
  const title = started ? 'It started' : late === 0 ? 'Due today' : `${days(late)} late`

  return (
    <div className="mt-8 grid items-center gap-10 lg:grid-cols-[1fr_340px] lg:gap-20">
      <div>
        {/* Room for the longest text, so the slider never moves under your finger. */}
        <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 lg:gap-x-6">
          <PosyMood phase={sample.phase} className="w-[128px] lg:row-span-2 lg:w-[190px]" />
          <p className="numerals whitespace-nowrap font-display text-[34px] font-extrabold leading-none tracking-tight lg:self-end lg:text-[52px] xl:text-[72px]">{title}</p>
          <Stack active={moment} items={texts} className="mt-3 min-h-[4lh] max-w-[28em] leading-snug max-lg:col-span-2 lg:min-h-[4lh] xl:min-h-[3lh]" />
        </div>
        <p aria-live="polite" className="sr-only">{`${title}. ${texts.find(([k]) => k === moment)![1]}`}</p>

        <div className="mt-6">
          <p aria-hidden="true" className="landing-expected text-[14px] font-bold" style={{ '--before': BEFORE, '--strip': STRIP } as CSSProperties}>Expected</p>
          <Strip late={late} started={started} />
          <div className="landing-late" style={{ '--days': MAX_LATE + 1, '--before': BEFORE, '--strip': STRIP } as CSSProperties}>
            <input
              type="range"
              min={0}
              max={MAX_LATE}
              step={1}
              value={late}
              aria-label="Days late"
              aria-valuetext={late === 0 ? 'Due today' : `${days(late)} late`}
              onChange={(e) => {
                setLate(Number(e.target.value))
                setStarted(false)
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => (started ? (setStarted(false), setLate(0)) : setStarted(true))}
          className="mt-4 inline-flex min-h-[52px] items-center rounded-full bg-rose px-6 text-[17px] font-bold text-white transition-transform duration-200 active:scale-[0.97]"
        >
          {started ? 'Start over' : 'It started today'}
        </button>

        <ul className="mt-8 grid gap-5 text-[17px] leading-snug sm:grid-cols-2 sm:gap-8">
          <li>
            <strong className="block font-display text-[20px] font-extrabold">The guess moves with you</strong>
            Each day you don’t mark a period, the dashed days move to tomorrow.
          </li>
          <li>
            <strong className="block font-display text-[20px] font-extrabold">Your plan stays easier</strong>
            About {waiting.repReductionPct}% fewer reps and {waiting.restSeconds}-second rests until it starts.
          </li>
        </ul>
        <p className="mt-6 max-w-[38em] rounded-chip bg-white px-5 py-4 text-[16px] leading-snug">
          <strong>Bloom can’t tell you why it’s late.</strong> Stress, pregnancy, sudden weight loss or too much exercise are common reasons. See a doctor if you miss 3 in a row or your periods become irregular. <a href="https://www.nhs.uk/symptoms/missed-or-late-periods/" target="_blank" rel="noreferrer" className="font-bold underline underline-offset-4">Read the NHS advice</a>
        </p>
      </div>
      <CyclePhone sample={sample} />
    </div>
  )
}
