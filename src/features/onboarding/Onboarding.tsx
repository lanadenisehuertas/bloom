import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Posy } from '../../components/Posy'
import { Card } from '../../components/Card'
import { Button } from '../../components/Button'
import { db } from '../../db'
import { ActivityLevel, Profile } from '../../db/schema'
import { evaluateGoalPace, GoalPaceResult } from '../../domain/nutrition'
import { RealisticGoalScreen } from './RealisticGoalScreen'
import { addDaysLocal, todayLocalDate } from '../../lib/localDate'
import { ActivityPicker, Field, focusFirstError, inputClass, validateProfile } from '../profile/profileFields'

/** Starting values from the spec. The goal date is relative (12 weeks out) so the
 *  default can never sit in the past and trip the safe-pace check on day one. */
function defaultDraft() {
  return {
    heightCm: 175,
    weightKg: 80,
    age: 21,
    activityLevel: 'lightlyActive' as ActivityLevel,
    goalWeightKg: 65,
    goalDate: addDaysLocal(todayLocalDate(), 84),
    equipment: ['dumbbells-5kg', 'resistance-band', 'bodyweight'],
    injuryNotes: 'Occasional joint pain — needs mobility work built in.',
    motivationReason: 'Building the confidence that comes with feeling strong in my own body.',
  }
}

type Step = 'stats' | 'goal' | 'realistic-goal'
type Errors = ReturnType<typeof validateProfile>

/** A user correcting a typo on step 2 shouldn't have to restart the whole flow —
 *  multi-step forms must always allow going back (design-system UX checklist). */
function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-2 inline-flex min-h-[48px] items-center gap-1 rounded-full px-2 text-label font-bold text-ink-500 transition-colors duration-200 active:text-ink-900"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      {label}
    </button>
  )
}

function StepDots({ current }: { current: 1 | 2 }) {
  return (
    <p className="flex items-center gap-2 text-label font-bold text-ink-500">
      <span className="flex gap-1.5" aria-hidden="true">
        {[1, 2].map((n) => (
          <span
            key={n}
            className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
              n === current ? 'w-8 bg-ink-900' : 'w-4 bg-cream-edge'
            }`}
          />
        ))}
      </span>
      Step {current} of 2
    </p>
  )
}

/** Number inputs keep the raw text while typing, so clearing a field to retype
 *  it doesn't snap to 0. */
function numberInput(value: number, onChange: (n: number) => void, id: string, error?: string, decimal = false) {
  return (
    <input
      id={id}
      type="number"
      inputMode={decimal ? 'decimal' : 'numeric'}
      step={decimal ? '0.1' : '1'}
      className={inputClass}
      value={Number.isNaN(value) ? '' : value}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
    />
  )
}

export function Onboarding() {
  const [step, setStep] = useState<Step>('stats')
  const [draft, setDraft] = useState(defaultDraft)
  const [errors, setErrors] = useState<Errors>({})
  const [paceResult, setPaceResult] = useState<GoalPaceResult | null>(null)
  const navigate = useNavigate()

  function set<K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) {
    setDraft((d) => ({ ...d, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  async function finishOnboarding(goal: Pick<Profile, 'goalWeightKg' | 'goalDate' | 'checkpointWeightKg' | 'checkpointDate'>) {
    const profile: Profile = {
      id: 'default',
      ...draft,
      ...goal,
      createdAt: new Date().toISOString(),
    }
    await db.profile.put(profile)
    navigate('/')
  }

  function continueFromStats() {
    const found = validateProfile({ heightCm: draft.heightCm, weightKg: draft.weightKg, age: draft.age })
    setErrors(found)
    if (Object.keys(found).length > 0) {
      focusFirstError(['heightCm', 'weightKg', 'age'].filter((k) => k in found))
      return
    }
    setStep('goal')
  }

  function continueFromGoal() {
    const found = validateProfile({ goalWeightKg: draft.goalWeightKg, goalDate: draft.goalDate })
    setErrors(found)
    if (Object.keys(found).length > 0) {
      focusFirstError(['goalWeightKg', 'goalDate'].filter((k) => k in found))
      return
    }
    const result = evaluateGoalPace({
      startWeightKg: draft.weightKg,
      goalWeightKg: draft.goalWeightKg,
      startDate: todayLocalDate(),
      goalDate: draft.goalDate,
    })
    if (result.isSafe) {
      void finishOnboarding({ goalWeightKg: draft.goalWeightKg, goalDate: draft.goalDate })
    } else {
      setPaceResult(result)
      setStep('realistic-goal')
    }
  }

  if (step === 'stats') {
    return (
      <div className="mx-auto w-full max-w-md space-y-4 p-4 pt-8">
        <header className="space-y-3 px-1">
          <StepDots current={1} />
          <Posy mood="ready" size={156} greet="wave" className="-ml-1" />
          <h1 className="font-display text-[34px] font-extrabold leading-[1.1]">Welcome to Bloom. Tell us about you.</h1>
          <p className="text-label text-ink-500">
            Pre-filled to get you started — adjust anything that isn&rsquo;t right. It all stays on this phone.
          </p>
        </header>

        <Card className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field id="heightCm" label="Height (cm)" error={errors.heightCm}>
              {numberInput(draft.heightCm, (n) => set('heightCm', n), 'heightCm', errors.heightCm)}
            </Field>
            <Field id="weightKg" label="Weight (kg)" error={errors.weightKg}>
              {numberInput(draft.weightKg, (n) => set('weightKg', n), 'weightKg', errors.weightKg, true)}
            </Field>
          </div>

          <Field id="age" label="Age" error={errors.age}>
            {numberInput(draft.age, (n) => set('age', n), 'age', errors.age)}
          </Field>

          <ActivityPicker value={draft.activityLevel} onChange={(v) => set('activityLevel', v)} />

          <Field
            id="motivationReason"
            label="What are you working toward?"
            hint="This shows up on your home screen — make it yours."
          >
            <textarea
              id="motivationReason"
              className={inputClass}
              rows={3}
              value={draft.motivationReason}
              onChange={(e) => set('motivationReason', e.target.value)}
            />
          </Field>
        </Card>

        <Button className="w-full" onClick={continueFromStats}>
          Continue
        </Button>
      </div>
    )
  }

  if (step === 'goal') {
    return (
      <div className="mx-auto w-full max-w-md space-y-4 p-4 pt-8">
        <header className="space-y-3 px-1">
          <BackButton label="Back" onClick={() => setStep('stats')} />
          <StepDots current={2} />
          <Posy mood="strong" size={130} greet="nod" className="-ml-1" />
          <h1 className="font-display text-[34px] font-extrabold leading-[1.1]">What are you aiming for?</h1>
        </header>

        <Card className="space-y-4">
          <Field id="goalWeightKg" label="Goal weight (kg)" error={errors.goalWeightKg}>
            {numberInput(draft.goalWeightKg, (n) => set('goalWeightKg', n), 'goalWeightKg', errors.goalWeightKg, true)}
          </Field>

          <Field
            id="goalDate"
            label="Goal date"
            hint="We'll check this is a safe pace before locking it in."
            error={errors.goalDate}
          >
            <input
              id="goalDate"
              type="date"
              min={addDaysLocal(todayLocalDate(), 1)}
              className={inputClass}
              value={draft.goalDate}
              aria-invalid={errors.goalDate ? true : undefined}
              aria-describedby={errors.goalDate ? 'goalDate-error' : undefined}
              onChange={(e) => set('goalDate', e.target.value)}
            />
          </Field>
        </Card>

        <Button className="w-full" onClick={continueFromGoal}>
          Continue
        </Button>
      </div>
    )
  }

  if (step === 'realistic-goal' && paceResult) {
    return (
      <div className="mx-auto w-full max-w-md space-y-3 p-4 pt-8">
        <BackButton label="Adjust my goal" onClick={() => setStep('goal')} />
        <RealisticGoalScreen
          result={paceResult}
          goalDate={draft.goalDate}
          onAcceptCheckpoint={() =>
            finishOnboarding({
              // The full goal stays the goal, at the safe date; the checkpoint is
              // what she's aiming for by the date she originally picked.
              goalWeightKg: draft.goalWeightKg,
              goalDate: paceResult.recommendedGoalDate,
              checkpointWeightKg: paceResult.checkpointWeightKg,
              checkpointDate: draft.goalDate,
            })
          }
          onOverride={() => finishOnboarding({ goalWeightKg: draft.goalWeightKg, goalDate: draft.goalDate })}
        />
      </div>
    )
  }

  return null
}
