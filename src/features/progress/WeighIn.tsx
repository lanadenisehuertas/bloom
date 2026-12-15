import { useState } from 'react'
import { useTodayLog } from '../../hooks/useTodayLog'
import { useToast } from '../../components/Toast'

/**
 * Today's weigh-in. The trend, the 7-day average and the calorie target all
 * read from these entries, so this lives in the Progress hero where the number
 * it feeds is shown.
 */
export function WeighIn() {
  const { log, updateToday } = useTodayLog()
  const toast = useToast()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const loggedToday = log?.weightKg

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const kg = Number.parseFloat(value.replace(',', '.'))
    if (!Number.isFinite(kg) || kg < 30 || kg > 250) {
      setError('Enter your weight in kg, between 30 and 250.')
      return
    }
    const previous = log?.weightKg
    await updateToday({ weightKg: Math.round(kg * 10) / 10 })
    setValue('')
    setError(null)
    toast({
      message: `Weigh-in saved: ${Math.round(kg * 10) / 10} kg`,
      undo: () => updateToday({ weightKg: previous }),
    })
  }

  return (
    <form onSubmit={save} noValidate className="mt-4">
      <label htmlFor="weigh-in" className="block text-label font-bold">
        {loggedToday != null ? `Today: ${loggedToday} kg. Weighed again?` : "Today's weigh-in"}
      </label>
      <div className="mt-2 flex gap-2">
        <div className="relative flex-1">
          <input
            id="weigh-in"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setError(null)
            }}
            aria-invalid={error != null}
            aria-describedby={error ? 'weigh-in-error' : undefined}
            placeholder={loggedToday != null ? String(loggedToday) : 'e.g. 67.4'}
            className="min-h-[48px] w-full rounded-chip border-2 border-transparent bg-white py-3 pl-4 pr-12 text-ink-900 placeholder:text-ink-500"
          />
          <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-label font-bold text-ink-500">
            kg
          </span>
        </div>
        <button
          type="submit"
          disabled={value.trim() === ''}
          className="min-h-[48px] shrink-0 rounded-full bg-white px-5 text-[15px] font-bold text-ink-900 transition-[background-color,transform] duration-200 active:scale-[0.97] active:bg-cream-deep disabled:opacity-40"
        >
          Save
        </button>
      </div>
      {error && (
        <p id="weigh-in-error" role="alert" className="mt-2 text-label font-bold text-white">
          {error}
        </p>
      )}
    </form>
  )
}
