import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Droplet, Plus, RotateCcw, Scissors, Trash2 } from 'lucide-react'
import { useToast } from '../../components/Toast'
import { Card } from '../../components/Card'
import { Tone, TONE_MUTED } from '../../components/tones'
import { Button } from '../../components/Button'
import { CycleRing } from '../../components/CycleRing'
import { Posy } from '../../components/Posy'
import { mascotMood } from '../../domain/mascot'
import { StatTile } from '../../components/StatTile'
import { useCycle } from '../../hooks/useCycle'
import { CyclePhase, adjacentRun, derivePeriodStartDates, periodRunContaining, phaseOnDate } from '../../domain/cycle'
import { buildMonthGrid, monthKey, addMonths, formatMonth } from '../../domain/month'
import { formatDate, todayLocalDate } from '../../lib/localDate'

const PHASE_LABELS: Record<CyclePhase, string> = {
  menstrual: 'Menstrual', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal',
}

/** The block colour is the phase indicator — always paired with the phase name below. */
const PHASE_TONES: Record<CyclePhase, Tone> = {
  menstrual: 'rose', follicular: 'mint', ovulation: 'sun', luteal: 'lilac',
}

/** Calendar-cell tints. Deliberately lighter than the hero tones so a month of
 *  colour doesn't read as louder than the one phase she's actually in today. */
const PHASE_CELL: Record<CyclePhase, string> = {
  menstrual: 'bg-rose/15',
  follicular: 'bg-forest/10',
  ovulation: 'bg-sun/30',
  luteal: 'bg-lilac/25',
}

const PHASES: CyclePhase[] = ['menstrual', 'follicular', 'ovulation', 'luteal']

/** What the phase changes in her plan — the reason the tracker exists. */
const PHASE_TRAINING: Record<CyclePhase, string> = {
  menstrual: 'Workouts drop about 30% of reps, and a gentle recovery session is one tap away.',
  follicular: 'Rising estrogen: your best window to add a rep or a little resistance.',
  ovulation: 'Peak strength. A good day to test a max clean rep, with extra care on landings.',
  luteal: 'Volume stays. In the last week before your period, reps trim a little and rest runs longer.',
}

const SYMPTOMS = ['Cramps', 'Bloating', 'Headache', 'Fatigue', 'Mood swings', 'Sore breasts', 'Cravings', 'Back pain']

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export function CycleTracker() {
  const {
    cycleDay,
    isEstimated,
    forecast,
    phase,
    detectedPhase,
    isPhaseOverridden,
    periodDays,
    avgCycleLength,
    avgPeriodLength,
    symptomsByDate,
    togglePeriodDay,
    startPeriodOn,
    addPeriodDay,
    endPeriodOnDate,
    removePeriodContaining,
    restorePeriodDays,
    setSymptoms,
    setPhaseOverride,
  } = useCycle()

  const today = todayLocalDate()
  const [month, setMonth] = useState(() => monthKey(today))
  const [selected, setSelected] = useState(today)

  const cells = useMemo(() => buildMonthGrid(month), [month])
  const periodSet = useMemo(() => new Set(periodDays), [periodDays])

  const tone: Tone = phase ? PHASE_TONES[phase] : 'cream'

  const selectedSymptoms = symptomsByDate[selected] ?? []
  const selectedIsFuture = selected > today

  const toast = useToast()
  const run = periodRunContaining(periodDays, selected)
  const neighbour = adjacentRun(periodDays, selected)
  const fillLength = Math.round(avgPeriodLength)
  const loggedCycles = derivePeriodStartDates(periodDays).length

  /** Every edit gets an undo: a mis-tap on a calendar shouldn't cost a period. */
  async function editPeriod(change: () => Promise<void>, message: string) {
    const before = periodDays
    await change()
    toast({ message, undo: () => restorePeriodDays(before) })
  }

  function toggleSymptom(symptom: string) {
    const next = selectedSymptoms.includes(symptom)
      ? selectedSymptoms.filter((s) => s !== symptom)
      : [...selectedSymptoms, symptom]
    setSymptoms(selected, next)
  }

  return (
    <div className="space-y-4">
      <header className="px-1">
        <p className="text-label font-medium text-ink-500">Where you are</p>
        <h1 className="font-display text-3xl font-extrabold leading-tight">Cycle</h1>
      </header>

      {/* Hero: the phase, coloured by the phase itself */}
      <Card tone={tone}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-[32px] font-extrabold leading-[1.1]">
              {phase ? PHASE_LABELS[phase] : 'Mark the days you bleed to start'}
            </h2>
            {/* Shows the phase's own mood, whatever the time or today's log. */}
            <Posy
              mood={mascotMood({ completedToday: null, isRestDay: false, phase: phase ?? null, hour: 12 })}
              size={112}
              tappable
              className="-ml-2 mt-1"
            />
          </div>
          {cycleDay && (
            <CycleRing cycleDay={cycleDay} cycleLength={avgCycleLength} periodLength={avgPeriodLength} size={92} />
          )}
        </div>
        {isPhaseOverridden && (
          <p className={`mt-1 text-label font-bold ${TONE_MUTED[tone]}`}>Set by you for today</p>
        )}
        {forecast && (
          <p className="mt-3 text-[15px] font-bold leading-snug">
            {isEstimated
              ? 'No period logged for a while, so this phase is estimated from your average. Mark your latest period below to resync.'
              : forecast.isLate
              ? `Your period was expected ${-forecast.daysUntilNextPeriod} days ago. Mark it below when it starts and Bloom re-learns your cycle.`
              : forecast.daysUntilNextPeriod <= 0
                ? 'Your period is due about now.'
                : `Next period in about ${forecast.daysUntilNextPeriod} day${forecast.daysUntilNextPeriod === 1 ? '' : 's'}, around ${formatDate(forecast.nextPeriodDate)}.`}
          </p>
        )}
        <p className={`mt-2 text-label ${TONE_MUTED[tone]}`}>
          {phase
            ? PHASE_TRAINING[phase]
            : 'Pick a day on the calendar below and mark it. Once a period is logged, your workouts adapt to your cycle.'}
        </p>
      </Card>

      {/* Calendar */}
      <Card tone="white" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setMonth((m) => addMonths(m, -1))}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-cream-deep transition-transform duration-200 active:scale-[0.97]"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <p className="font-display text-lg font-bold">{formatMonth(month)}</p>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonth((m) => addMonths(m, 1))}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-cream-deep transition-transform duration-200 active:scale-[0.97]"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div aria-hidden="true" className="grid grid-cols-7 gap-1">
          {WEEKDAY_INITIALS.map((d, i) => (
            <span key={i} className="text-center text-micro font-bold text-ink-500">
              {d}
            </span>
          ))}
        </div>

        <div role="grid" aria-label="Cycle calendar" className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const dayInfo = phaseOnDate(cell.date, periodDays, avgCycleLength, avgPeriodLength, today)
            const cellPhase = dayInfo?.phase ?? null
            const isPeriod = periodSet.has(cell.date)
            // Filled in from her usual length but not lived yet: shown as expected.
            const isExpectedPeriod = isPeriod && cell.date > today
            const isPredictedPeriod = dayInfo?.predictedPeriod ?? false
            const isToday = cell.date === today
            const isSelected = cell.date === selected
            const hasSymptoms = (symptomsByDate[cell.date]?.length ?? 0) > 0

            return (
              <button
                key={cell.date}
                type="button"
                role="gridcell"
                aria-label={`${formatDate(cell.date, { weekday: true })}${
                  isExpectedPeriod ? ', expected period day' : isPeriod ? ', period day' : isPredictedPeriod ? ', predicted period' : cellPhase ? `, ${PHASE_LABELS[cellPhase]}` : ''
                }`}
                aria-selected={isSelected}
                onClick={() => setSelected(cell.date)}
                className={`relative flex min-h-[44px] flex-col items-center justify-center rounded-chip text-[15px] font-bold transition-colors duration-200 ${
                  cell.inMonth ? '' : 'opacity-35'
                } ${
                  isExpectedPeriod
                    ? 'border-2 border-rose bg-rose/15 text-rose'
                    : isPeriod
                    ? 'bg-rose text-white'
                    : isPredictedPeriod
                      ? 'border-2 border-dashed border-rose bg-rose/5 text-rose'
                      : cellPhase
                        ? PHASE_CELL[cellPhase]
                        : 'text-ink-500'
                } ${
                  isSelected ? 'ring-2 ring-ink-900' : ''
                } ${isToday && !isSelected ? 'ring-2 ring-ink-900/30' : ''}`}
              >
                <span className="numerals">{cell.dayOfMonth}</span>
                {hasSymptoms && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-1 h-1 w-1 rounded-full ${isPeriod && !isExpectedPeriod ? 'bg-white' : 'bg-ink-900/50'}`}
                  />
                )}
              </button>
            )
          })}
        </div>

        {/* Legend — colour is never the only signal, so it's spelled out. */}
        <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1">
          {[
            ['bg-rose', 'Period'],
            ['border-2 border-rose bg-rose/15', 'Period (expected)'],
            ['border-2 border-dashed border-rose', 'Predicted period'],
            ...PHASES.filter((p) => p !== 'menstrual').map((p) => [PHASE_CELL[p], PHASE_LABELS[p]]),
          ].map(([swatch, label]) => (
            <li key={label} className="flex items-center gap-2 text-label font-medium text-ink-700">
              <span aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 rounded-[5px] ${swatch}`} />
              {label}
            </li>
          ))}
        </ul>
      </Card>

      {/* Selected-day detail */}
      <Card tone="cream" className="space-y-3">
        <h2 className="font-display text-xl font-extrabold">
          {selected === today ? 'Today' : formatDate(selected, { weekday: true })}
        </h2>

        {selectedIsFuture && !run ? (
          <p className="text-label text-ink-500">
            This day hasn&rsquo;t happened yet — the colour is Bloom&rsquo;s projection from your
            logged history.
          </p>
        ) : run ? (
          // A period day: end it here, trim it, or remove a mis-logged period.
          <div className="space-y-2">
            <p className="text-label font-medium text-ink-500">
              Day {run.indexOf(selected) + 1} of a {run.length}-day period
              {run[run.length - 1] > today ? ' (later days are filled in from your usual length)' : ''}.
            </p>
            {selected !== run[run.length - 1] ? (
              <Button
                variant="secondary"
                className="w-full gap-2"
                onClick={() => editPeriod(() => endPeriodOnDate(selected), `Period ends ${formatDate(selected)}`)}
              >
                <Scissors size={17} aria-hidden="true" />
                Period ended this day
              </Button>
            ) : (
              <Button
                variant="secondary"
                className="w-full gap-2"
                onClick={() => editPeriod(() => togglePeriodDay(selected), 'Day removed from your period')}
              >
                <Droplet size={17} aria-hidden="true" />
                Not a period day
              </Button>
            )}
            <Button
              variant="ghost"
              className="w-full gap-2"
              onClick={() => editPeriod(() => removePeriodContaining(selected), 'Period removed')}
            >
              <Trash2 size={16} aria-hidden="true" />
              Remove this whole period
            </Button>
          </div>
        ) : neighbour ? (
          // Right next to a logged period: it ran a day longer (or started earlier).
          <Button
            className="w-full gap-2"
            onClick={() =>
              editPeriod(
                () => addPeriodDay(selected),
                neighbour === 'after' ? 'Period extended by a day' : 'Period now starts a day earlier'
              )
            }
          >
            <Plus size={17} aria-hidden="true" />
            {neighbour === 'after' ? 'Add to period (it ran longer)' : 'Add to period (it started earlier)'}
          </Button>
        ) : (
          <div className="space-y-1">
            <Button
              className="w-full gap-2"
              onClick={() =>
                editPeriod(
                  () => startPeriodOn(selected),
                  `Period logged from ${formatDate(selected)}, ${fillLength} days`
                )
              }
            >
              <Droplet size={17} aria-hidden="true" />
              Period started this day
            </Button>
            <p className="px-1 text-label text-ink-500">
              Fills in your usual {fillLength} days. Ran longer or shorter? Tap a day to adjust.
            </p>
          </div>
        )}

        <div>
          <p className="mb-2 mt-2 text-label font-bold">Symptoms</p>
          <div className="flex flex-wrap gap-2">
            {SYMPTOMS.map((symptom) => {
              const on = selectedSymptoms.includes(symptom)
              return (
                <button
                  key={symptom}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleSymptom(symptom)}
                  className={`min-h-[44px] rounded-chip px-3 text-label font-bold transition-colors duration-200 ${
                    on ? 'bg-ink-900 text-white' : 'bg-white text-ink-900'
                  }`}
                >
                  {symptom}
                </button>
              )
            })}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <StatTile tone="sky" value={`${Math.round(avgCycleLength)}`} label="Avg cycle length (days)" />
        <StatTile tone="blush" value={`${Math.round(avgPeriodLength)}`} label="Avg period length (days)" />
      </div>
      {loggedCycles < 3 && (
        <p className="px-1 text-label text-ink-500">
          {loggedCycles === 0
            ? 'Using typical averages (28-day cycle, 5-day period) until you log periods.'
            : `Learning your cycle: ${loggedCycles} of 3 periods logged. Predictions personalise from your own history as you log more.`}
        </p>
      )}

      {/* Manual override — the spec calls for auto-detection that is always overridable. */}
      {detectedPhase && (
        <Card tone="white" className="space-y-3">
          <div>
            <h2 className="font-display text-xl font-extrabold">Does this feel right?</h2>
            <p className="mt-1 text-label text-ink-500">
              Bloom thinks you&rsquo;re in the {PHASE_LABELS[detectedPhase].toLowerCase()} phase. Your
              body knows better than the maths — set it yourself for today if it&rsquo;s off.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PHASES.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={phase === p}
                onClick={() => setPhaseOverride(p)}
                className={`min-h-[44px] rounded-chip px-3 text-label font-bold transition-colors duration-200 ${
                  phase === p ? 'bg-ink-900 text-white' : 'bg-cream-deep text-ink-900'
                }`}
              >
                {PHASE_LABELS[p]}
              </button>
            ))}
          </div>
          {isPhaseOverridden && (
            <Button variant="ghost" className="gap-2 px-2 no-underline" onClick={() => setPhaseOverride(null)}>
              <RotateCcw size={16} aria-hidden="true" />
              Back to automatic
            </Button>
          )}
        </Card>
      )}
    </div>
  )
}
