import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Zap, Play } from 'lucide-react'
import { posyMoveFor } from '../../components/posyMoves'
import { FocusSession, FocusItem } from './FocusSession'
import { Celebration } from './Celebration'
import { useMotivationState } from '../dashboard/useMotivationState'
import { ArrowUpRight, TrendingUp, HeartPulse, CheckCircle2 } from 'lucide-react'
import { Posy } from '../../components/Posy'
import { Card } from '../../components/Card'
import { Button } from '../../components/Button'
import { getScheduledDay, WORKOUT_DAYS } from '../../data/workoutProgram'
import { RestTimer, SetChips, useSetProgress } from './SetTracker'
import { getExercise, PUSHUP_PROGRESSION, nextPushupLevel } from '../../data/exercises'
import { MUSCLE_GROUP_LABELS } from '../../data/muscleGroups'
import { useWorkoutLog } from '../../hooks/useWorkoutLog'
import { buildFormVideoLinks } from '../../domain/formVideos'
import { useCycle } from '../../hooks/useCycle'
import { useSettings } from '../../hooks/useSettings'
import { useWellbeingState } from '../../hooks/useWellbeingState'
import {
  applyCyclePhaseModifier,
  suggestProgressiveOverload,
  resolveExerciseId,
  SessionResult,
} from '../../domain/workoutProgram'
import { db } from '../../db'
import { WorkoutLogExercise } from '../../db/schema'
import { todayLocalDate } from '../../lib/localDate'

/** Exercises that bear weight on one leg — offer a support note when joint pain
 *  was flagged this week, rather than only swapping the cardio finisher. */
const SINGLE_LEG_EXERCISE_IDS = new Set(['single-leg-glute-bridge', 'step-up', 'donkey-kicks'])

/**
 * Step-badge accents cycle through the palette. Colouring the whole card by muscle
 * group was tried and rejected: a single day is mostly one muscle group, so every
 * card came out the same colour and the list read as a flat wall. Numbered accents
 * keep the screen lively and add a sense of progress without hurting legibility
 * mid-workout.
 */
const STEP_ACCENTS = ['bg-blush', 'bg-sun', 'bg-mint', 'bg-sky', 'bg-lilac', 'bg-coral']

/** Only a simple numeric rep-range like "12-15" supports a "hit the top?" toggle. */
const REP_RANGE_PATTERN = /^(\d+)-(\d+)$/

function isRepRangeExercise(reps: string): boolean {
  return REP_RANGE_PATTERN.test(reps)
}

export function WorkoutPlayer() {
  const scheduledDay = getScheduledDay(new Date().getDay())
  const { logWorkout, logs } = useWorkoutLog()
  const { phase, cycleContext } = useCycle()
  const { settings, updateSettings } = useSettings()
  const { jointPainFlagged } = useWellbeingState()
  const modifier = phase ? applyCyclePhaseModifier(scheduledDay, phase, cycleContext) : null
  // On a period day the card offers the gentle session in place of today's plan.
  const [swappedToRecovery, setSwappedToRecovery] = useState(false)
  const day = swappedToRecovery ? WORKOUT_DAYS.recovery : scheduledDay
  const [setsDone, setSetsDone] = useSetProgress(`bloom-sets-${todayLocalDate()}-${day.id}`)
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null)
  const endRest = useCallback(() => setRest(null), [])
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const focusMode = params.get('focus') === 'mini' ? 'mini' : params.get('focus') === 'full' ? 'full' : null
  const { streak } = useMotivationState()
  const startedAt = useRef<number | null>(null)
  const [celebration, setCelebration] = useState<{ minimal: boolean; sets: number; minutes: number } | null>(null)
  const totalSets = day.exercises.reduce((sum, e) => sum + e.sets, 0)
  const doneSets = day.exercises.reduce((sum, e, i) => sum + Math.min(setsDone[`${i}-${e.exerciseId}`] ?? 0, e.sets), 0)
  const [hitTopOfRange, setHitTopOfRange] = useState<Record<string, boolean>>({})
  const [overloadSuggestions, setOverloadSuggestions] = useState<string[]>([])
  const [repCeilingSuggestions, setRepCeilingSuggestions] = useState<string[]>([])
  const [readyToLevelUp, setReadyToLevelUp] = useState(false)
  const [saving, setSaving] = useState(false)

  const pushupLevel = settings.pushupLevel ?? PUSHUP_PROGRESSION[0]
  const todayIso = todayLocalDate()
  const todaysLog = logs.find((l) => l.date === todayIso)

  async function complete(completion: 'full' | 'minimal', setsForCelebration?: number) {
    setSaving(true)
    try {
      await saveSession(completion)
      setRest(null)
      setCelebration({
        minimal: completion === 'minimal',
        sets: setsForCelebration ?? (completion === 'full' ? totalSets : doneSets),
        minutes: startedAt.current ? Math.max(1, Math.round((Date.now() - startedAt.current) / 60000)) : 0,
      })
    } finally {
      setSaving(false)
    }
    // Land her on the confirmation card at the top, not mid-list.
    document.getElementById('main')?.scrollTo?.({ top: 0, behavior: 'smooth' })
  }

  async function saveSession(completion: 'full' | 'minimal') {
    const overloadCandidates: string[] = []
    // Once a rep range's own ceiling is high enough to be an endurance range
    // rather than a hypertrophy one, "add a rep" stops being useful advice —
    // with fixed 5kg dumbbells there's no heavier weight to progress to, so the
    // suggestion needs a different lever (tempo/unilateral/pause) instead of an
    // ever-climbing rep count that eventually becomes cardio, not strength work.
    const nearRepCeiling: string[] = []

    const exercises: WorkoutLogExercise[] = []
    for (const e of day.exercises) {
      const resolvedId = resolveExerciseId(e.exerciseId, pushupLevel, jointPainFlagged)
      const exercise = getExercise(resolvedId)
      const entry: WorkoutLogExercise = { name: exercise.name, sets: e.sets, reps: Number.parseInt(e.reps) || 0 }

      if (completion === 'full' && isRepRangeExercise(e.reps)) {
        const toggled = hitTopOfRange[e.exerciseId] ?? false
        entry.hitTopOfRange = toggled

        const pastLogs = await db.workoutLogs.orderBy('date').toArray()
        const priorSessions = pastLogs
          .filter((log) => log.exercises.some((le) => le.name === exercise.name && le.hitTopOfRange !== undefined))
          .slice(-2)
        // suggestProgressiveOverload already only looks at the last 2 sessions of whatever
        // history it's given (and safely returns false when there are fewer than 2 total),
        // so there's no need to gate on priorSessions.length here.
        const history: SessionResult[] = [
          ...priorSessions.map((log) => ({
            hitTopOfRange: log.exercises.find((le) => le.name === exercise.name)!.hitTopOfRange!,
          })),
          { hitTopOfRange: toggled },
        ]
        if (suggestProgressiveOverload(history)) {
          const rangeTop = Number(REP_RANGE_PATTERN.exec(e.reps)?.[2] ?? 0)
          if (rangeTop >= 15) {
            nearRepCeiling.push(exercise.name)
          } else {
            overloadCandidates.push(exercise.name)
          }
        }
      }

      exercises.push(entry)
    }

    await logWorkout({
      date: todayIso,
      workoutDayId: day.id,
      exercises,
      completed: completion,
    })

    setOverloadSuggestions(overloadCandidates)
    setRepCeilingSuggestions(nearRepCeiling)

    // Push-up level-up check: 2 FULL sessions logged at the current level (this one
    // included) is the signal to offer the next step — "max clean reps" has no
    // numeric target to toggle against the way a rep-range exercise does, so
    // completion itself is what "hit the top" means here.
    if (completion === 'full' && day.exercises.some((e) => e.exerciseId === 'pushup-current-level')) {
      const currentLevelName = getExercise(pushupLevel).name
      const priorFullSessionsAtLevel = logs.filter(
        (l) => l.completed === 'full' && l.exercises.some((le) => le.name === currentLevelName)
      ).length
      setReadyToLevelUp(priorFullSessionsAtLevel + 1 >= 2 && nextPushupLevel(pushupLevel) !== null)
    }
  }

  // Everything the guided session needs, resolved once (push-up level, joint-pain
  // swaps and the cycle rep cut all applied).
  const focusItems: FocusItem[] = day.exercises.map((pe, index) => {
    const exercise = getExercise(resolveExerciseId(pe.exerciseId, pushupLevel, jointPainFlagged))
    const cut = swappedToRecovery ? 0 : (modifier?.repReductionPct ?? 0)
    const plain = /^\d+$/.test(pe.reps)
    return {
      key: `${index}-${pe.exerciseId}`,
      move: posyMoveFor(exercise.id),
      name: exercise.name,
      muscleLabel: MUSCLE_GROUP_LABELS[exercise.muscleGroup],
      sets: pe.sets,
      reps: cut > 0 && plain ? String(Math.max(1, Math.round(Number(pe.reps) * (1 - cut / 100)))) : pe.reps,
      cues: exercise.cues,
      videoUrl: buildFormVideoLinks(exercise.name).youtube,
      accent: STEP_ACCENTS[index % STEP_ACCENTS.length],
    }
  })
  // The mini session is the first three moves: about ten minutes, logged as a
  // Minimum Viable Day. Built for "I really don't feel like it".
  const sessionItems = focusMode === 'mini' ? focusItems.slice(0, 3) : focusItems

  function openFocus(mode: 'full' | 'mini') {
    startedAt.current ??= Date.now()
    setParams({ focus: mode }, { replace: true })
  }
  const closeFocus = useCallback(() => setParams({}, { replace: true }), [setParams])

  useEffect(() => {
    if (focusMode) startedAt.current ??= Date.now()
  }, [focusMode])

  const celebrationLayer = celebration && (
    <Celebration
      minimal={celebration.minimal}
      setsDone={celebration.sets}
      minutes={celebration.minutes}
      streak={streak}
      onDone={() => {
        setCelebration(null)
        navigate('/')
      }}
    />
  )

  if (day.id === 'rest') {
    return (
      <div className="space-y-4">
        <header className="px-1">
          <p className="text-label font-medium text-ink-500">Recovery &amp; reflection</p>
          <h1 className="font-display text-3xl font-extrabold leading-tight">{day.title}</h1>
        </header>
        <Card tone="mint">
          <Posy mood="cozy" size={168} tappable className="mx-auto mb-3 block" />
          <p className="font-body text-[15px] font-medium leading-snug">
            Today's a rest day. Take stock of the week — weigh in, jot down your measurements, and
            notice how you're feeling. No workout to log today.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <header className="px-1">
        <p className="numerals text-label font-medium text-ink-500">
          {day.durationMinutes} min · {day.exercises.length} {day.exercises.length === 1 ? 'exercise' : 'exercises'}
          {modifier ? ` · ${modifier.restSeconds}s rest between sets` : ''}
        </p>
        <h1 className="font-display text-3xl font-extrabold leading-tight">{day.title}</h1>
        <div className="mt-3 flex items-center gap-3">
          <div
            className="h-2.5 flex-1 overflow-hidden rounded-full bg-cream-edge"
            role="progressbar"
            aria-label="Sets done"
            aria-valuemin={0}
            aria-valuemax={totalSets}
            aria-valuenow={doneSets}
          >
            <div
              className="h-full origin-left rounded-full bg-forest transition-transform duration-500 [transition-timing-function:var(--ease-out)]"
              style={{ transform: `scaleX(${totalSets ? doneSets / totalSets : 0})` }}
            />
          </div>
          <span className="numerals text-label font-bold">
            {doneSets}/{totalSets} sets
          </span>
        </div>
        {todaysLog?.completed !== 'full' && (
          <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
            <button
              type="button"
              onClick={() => openFocus('full')}
              className="nudge flex min-h-[56px] items-center justify-center gap-2 rounded-full bg-sun px-5 font-display text-lg font-extrabold text-ink-900 transition-transform duration-200 active:scale-[0.97]"
            >
              <Play size={20} fill="currentColor" aria-hidden="true" />
              {todaysLog ? 'Finish full session' : doneSets > 0 ? 'Resume session' : 'Start session'}
            </button>
            {!todaysLog && day.exercises.length > 3 && (
              <button
                type="button"
                onClick={() => openFocus('mini')}
                className="flex min-h-[56px] items-center justify-center gap-1.5 rounded-full bg-ink-900 px-4 text-[15px] font-bold text-white transition-transform duration-200 active:scale-[0.97]"
              >
                <Zap size={17} aria-hidden="true" />
                10-min mini
              </button>
            )}
          </div>
        )}
      </header>

      {/* Unconditional confirmation — logging a workout should always be visibly
          acknowledged, not just silently written to the database. The suggestion
          cards below are conditional (rep ceiling, level-up); this isn't. */}
      {todaysLog && (
        <Card tone="mint">
          <p className="flex items-start gap-3 font-body text-[15px] font-medium leading-snug">
            <CheckCircle2 size={20} aria-hidden="true" className="mt-px shrink-0" />
            <span>
              <strong className="font-bold">Logged for today.</strong>{' '}
              {todaysLog.completed === 'full'
                ? "Today's full session is saved."
                : 'Saved as a mini day. Showing up counts, and you can still log the full session.'}
            </span>
          </p>
        </Card>
      )}

      {jointPainFlagged && (
        <Card tone="lilac">
          <p className="flex items-start gap-2 font-body text-[15px] font-medium leading-snug">
            <HeartPulse size={20} aria-hidden="true" className="mt-px shrink-0" />
            <span>
            <strong className="font-bold">From your check-in:</strong> you flagged joint pain this week, so today's cardio finisher (if any) is swapped to a
            gentler, low-impact version, and single-leg moves are worth doing near a wall or chair for support.
            </span>
          </p>
        </Card>
      )}

      {modifier?.suggestSwapToRecovery && (
        <Card tone="lilac">
          <p className="font-body text-[15px] font-medium leading-snug">
            <strong className="font-bold">Period day.</strong> Full permission to keep this light or swap to recovery if you need it.
          </p>
          {scheduledDay.id !== 'recovery' && !todaysLog && (
            <Button variant="onColor" className="mt-3" onClick={() => setSwappedToRecovery((v) => !v)}>
              {swappedToRecovery ? `Back to ${scheduledDay.title}` : 'Swap to a 10-min recovery flow'}
            </Button>
          )}
        </Card>
      )}

      {modifier?.testDay && (
        <Card tone="sun">
          {/* Deliberately not "Peak energy" — the test matches /peak energy/i by
              text and a second match here would make the query ambiguous. */}
          <p className="font-body text-[15px] font-medium leading-snug">
            <strong className="font-bold">Ovulation.</strong> Peak energy day — if you're feeling strong, today's a good day to test a max clean rep or a bit
            more resistance.
          </p>
        </Card>
      )}

      {modifier?.nudgeProgressiveOverload && (
        <Card tone="mint">
          <p className="font-body text-[15px] font-medium leading-snug">
            <strong className="font-bold">High-capacity week.</strong> This is typically your highest-capacity week — consider adding a rep or a little resistance if
            today's sets feel easy.
          </p>
        </Card>
      )}

      {modifier?.lowerBarMessage &&
        !modifier.suggestSwapToRecovery &&
        !modifier.testDay &&
        !modifier.nudgeProgressiveOverload && (
          <Card tone="sky">
            <p className="font-body text-[15px] font-medium leading-snug">
              <strong className="font-bold">This week:</strong> {modifier.lowerBarMessage}
            </p>
          </Card>
        )}

      {day.exercises.map((programExercise, index) => {
        const resolvedId = resolveExerciseId(programExercise.exerciseId, pushupLevel, jointPainFlagged)
        const exercise = getExercise(resolvedId)
        const videoLinks = buildFormVideoLinks(exercise.name)
        const repReductionPct = swappedToRecovery ? 0 : (modifier?.repReductionPct ?? 0)
        const isPlainNumberReps = /^\d+$/.test(programExercise.reps)
        const displayedReps =
          repReductionPct > 0 && isPlainNumberReps
            ? Math.max(1, Math.round(Number.parseInt(programExercise.reps, 10) * (1 - repReductionPct / 100)))
            : programExercise.reps
        return (
          <Card key={`${index}-${exercise.id}`} tone="white" className="!pb-2">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={`numerals flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-[15px] font-extrabold text-ink-900 ${STEP_ACCENTS[index % STEP_ACCENTS.length]}`}
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-lg font-bold leading-snug">{exercise.name}</h3>
                <span className="block text-label font-medium text-ink-500">
                  {MUSCLE_GROUP_LABELS[exercise.muscleGroup]}
                </span>
              </div>
            </div>
            {/* Keep this the FIRST <p> in the card — WorkoutPlayer.test.tsx reads the
                rep count via heading.parentElement.querySelector('p'). */}
            <p className="mt-2 flex flex-wrap items-center gap-2">
              <span className="numerals rounded-chip bg-cream-deep px-3 py-1 text-label font-bold">
                {programExercise.sets} sets × {displayedReps}
              </span>
              {repReductionPct > 0 && isPlainNumberReps && (
                <span className="text-label text-ink-500">
                  (reduced ~{repReductionPct}% for today's phase)
                </span>
              )}
            </p>
            {repReductionPct > 0 && !isPlainNumberReps && (
              <p className="mt-2 text-label text-ink-500">
                (today: aim for ~30% fewer reps, or whatever feels sustainable)
              </p>
            )}
            <SetChips
              exerciseName={exercise.name}
              sets={programExercise.sets}
              done={setsDone[`${index}-${programExercise.exerciseId}`] ?? 0}
              onChange={(next, ticked) => {
                setSetsDone((prev) => ({ ...prev, [`${index}-${programExercise.exerciseId}`]: next }))
                // Rest only between sets — not after the last set of the exercise.
                const restFor = modifier?.restSeconds ?? 60
                if (ticked && next < programExercise.sets) setRest({ endsAt: Date.now() + restFor * 1000, total: restFor })
                else setRest(null)
              }}
            />
            {jointPainFlagged && SINGLE_LEG_EXERCISE_IDS.has(programExercise.exerciseId) && (
              <p className="mt-2 text-label text-ink-500">
                (use a wall or sturdy chair for support today)
              </p>
            )}
            {isRepRangeExercise(programExercise.reps) && (
              <label className="mt-3 flex min-h-[48px] cursor-pointer items-center gap-3 rounded-chip bg-cream-deep p-3 text-[15px] font-medium">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-ink-900"
                  checked={hitTopOfRange[programExercise.exerciseId] ?? false}
                  onChange={(ev) =>
                    setHitTopOfRange((prev) => ({ ...prev, [programExercise.exerciseId]: ev.target.checked }))
                  }
                />
                Hit the top of the range today?
              </label>
            )}
            {/* Cues and videos share one row; an opened <details> takes the full row
                so its list reads under the summary and the video link drops below. */}
            <div className="mt-1 flex flex-wrap items-start gap-x-6">
            <details className="open:basis-full">
              <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center text-label font-bold underline underline-offset-4">
                Form cues
              </summary>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-label">
                {exercise.cues.map((cue) => <li key={cue}>{cue}</li>)}
              </ul>
              <p className="mt-3 text-label font-bold">Common mistakes</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-label">
                {exercise.commonMistakes.map((m) => <li key={m}>{m}</li>)}
              </ul>
            </details>
            <a
              href={videoLinks.youtube}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1 text-label font-bold underline underline-offset-4"
            >
              Watch form videos
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            </div>
          </Card>
        )
      })}

      {day.cooldown.length > 0 && (
        <Card tone="cream">
          <h3 className="font-display text-lg font-bold">Cooldown</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-label">
            {day.cooldown.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </Card>
      )}

      {overloadSuggestions.length > 0 && (
        <Card tone="sun">
          <p className="flex items-start gap-2 font-body text-[15px] font-medium leading-snug">
            <TrendingUp size={20} aria-hidden="true" className="mt-px shrink-0" />
            <span>Nice work. Next time, try adding a rep or a bit more resistance on: {overloadSuggestions.join(', ')}.</span>
          </p>
        </Card>
      )}

      {repCeilingSuggestions.length > 0 && (
        <Card tone="sun">
          <p className="flex items-start gap-2 font-body text-[15px] font-medium leading-snug">
            <TrendingUp size={20} aria-hidden="true" className="mt-px shrink-0" />
            <span>You've maxed the rep range on {repCeilingSuggestions.join(', ')} — with fixed dumbbells, a
            higher rep count stops adding much. Try a slower 3-second lowering phase, a single-arm/single-leg
            version, or a brief pause at the hardest point instead of just more reps.</span>
          </p>
        </Card>
      )}

      {readyToLevelUp && nextPushupLevel(pushupLevel) && (
        <Card tone="mint">
          <p className="font-body text-[15px] font-medium leading-snug">
            <strong className="font-bold">Push-up progress.</strong>{' '}
            Two solid sessions at {getExercise(pushupLevel).name.toLowerCase()} — ready to try{' '}
            {getExercise(nextPushupLevel(pushupLevel)!).name.toLowerCase()} next time?
          </p>
          <Button
            variant="onColor"
            className="mt-3"
            onClick={() => {
              const next = nextPushupLevel(pushupLevel)
              if (next) updateSettings({ pushupLevel: next })
              setReadyToLevelUp(false)
            }}
          >
            Level up
          </Button>
        </Card>
      )}

      {/* Sticky inside the scroll area, so it always sits right above the nav.
          One row: the primary action, plus the low-effort escape hatch beside it
          (never hidden — the anti-all-or-nothing feature). */}
      <div className="pointer-events-none sticky bottom-0 z-10 -mx-4 -mb-6">
        <div className="h-4 bg-gradient-to-t from-cream to-transparent" />
        <div className="pointer-events-auto space-y-2 bg-cream px-4 pb-3">
          {rest && <RestTimer endsAt={rest.endsAt} total={rest.total} onEnd={endRest} />}
          <div className="flex gap-2">
            <Button
              variant="primary"
              className="flex-1"
              disabled={saving || todaysLog?.completed === 'full'}
              onClick={() => complete('full')}
            >
              {saving
                ? 'Saving…'
                : todaysLog?.completed === 'full'
                  ? 'Full session logged'
                  : todaysLog
                    ? 'Log as full session'
                    : 'Complete workout'}
            </Button>
            {!todaysLog && (
              <Button variant="secondary" disabled={saving} onClick={() => complete('minimal')} className="px-4">
                Log mini day
              </Button>
            )}
          </div>
        </div>
      </div>

      {focusMode && !(todaysLog?.completed === 'full') && !celebration && (
        <FocusSession
          items={sessionItems}
          setsDone={setsDone}
          onSetsChange={(key, n) => setSetsDone((prev) => ({ ...prev, [key]: n }))}
          restSeconds={modifier?.restSeconds ?? 60}
          mini={focusMode === 'mini'}
          onFinish={() => {
            void complete(
              focusMode === 'mini' ? 'minimal' : 'full',
              sessionItems.reduce((sum, it) => sum + it.sets, 0)
            ).then(closeFocus)
          }}
          onClose={closeFocus}
        />
      )}
      {celebrationLayer}
    </div>
  )
}
