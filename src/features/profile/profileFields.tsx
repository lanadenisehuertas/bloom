import { ReactNode } from 'react'
import { ActivityLevel } from '../../db/schema'
import { todayLocalDate } from '../../lib/localDate'

export const inputClass =
  'w-full min-h-[48px] rounded-chip border-2 border-cream-edge bg-white px-4 py-3 font-body text-[16px] font-medium aria-[invalid=true]:border-rose'

export const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string; hint: string }[] = [
  { value: 'sedentary', label: 'Mostly sitting', hint: 'Desk work, little walking' },
  { value: 'lightlyActive', label: 'On my feet some', hint: 'Errands, a few walks a week' },
  { value: 'active', label: 'Active most days', hint: 'Standing job or daily exercise' },
  { value: 'veryActive', label: 'Very active', hint: 'Physical job plus training' },
]

export type ProfileNumbers = {
  heightCm: number
  weightKg: number
  age: number
  goalWeightKg: number
  goalDate: string
}

/** Range checks shared by onboarding and the profile editor. Messages name the
 *  problem and the fix, and sit under the field they belong to. */
export function validateProfile(d: Partial<ProfileNumbers>): Partial<Record<keyof ProfileNumbers, string>> {
  const errors: Partial<Record<keyof ProfileNumbers, string>> = {}
  const inRange = (n: number | undefined, lo: number, hi: number) => n != null && Number.isFinite(n) && n >= lo && n <= hi
  if ('heightCm' in d && !inRange(d.heightCm, 120, 220)) errors.heightCm = 'Enter your height in cm, between 120 and 220.'
  if ('weightKg' in d && !inRange(d.weightKg, 30, 250)) errors.weightKg = 'Enter your weight in kg, between 30 and 250.'
  if ('age' in d && !inRange(d.age, 13, 90)) errors.age = 'Enter an age between 13 and 90.'
  if ('goalWeightKg' in d && !inRange(d.goalWeightKg, 30, 250)) errors.goalWeightKg = 'Enter a goal weight in kg, between 30 and 250.'
  if ('goalDate' in d && (!d.goalDate || d.goalDate <= todayLocalDate())) errors.goalDate = 'Pick a goal date after today.'
  return errors
}

/** Focuses the first field that failed validation, in document order. */
export function focusFirstError(ids: string[]) {
  const el = ids.map((id) => document.getElementById(id)).find(Boolean)
  el?.focus()
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-label font-bold" htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-label font-bold text-rose">
          {error}
        </p>
      ) : (
        hint && <p className="text-label text-ink-500">{hint}</p>
      )}
    </div>
  )
}

export function ActivityPicker({ value, onChange }: { value: ActivityLevel; onChange: (v: ActivityLevel) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-label font-bold">How active is a normal day?</legend>
      <div className="grid grid-cols-2 gap-2" role="radiogroup">
        {ACTIVITY_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`min-h-[64px] rounded-chip p-3 text-left transition-colors duration-200 ${
              value === o.value ? 'bg-ink-900 text-white' : 'border-2 border-cream-edge bg-white text-ink-900'
            }`}
          >
            <span className="block text-[15px] font-bold leading-tight">{o.label}</span>
            <span className={`block text-label ${value === o.value ? 'text-white/80' : 'text-ink-500'}`}>{o.hint}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}
