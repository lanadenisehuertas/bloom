import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { Card } from '../../components/Card'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { TONE_MUTED } from '../../components/tones'
import { useToast } from '../../components/Toast'
import { exportData, importData } from '../../db/backup'
import { ActivityLevel, Profile } from '../../db/schema'
import { useProfile } from '../../hooks/useProfile'
import { useTargets } from '../../hooks/useTargets'
import { evaluateGoalPace, GoalPaceResult } from '../../domain/nutrition'
import { RealisticGoalScreen } from '../onboarding/RealisticGoalScreen'
import { addDaysLocal, formatDate, todayLocalDate } from '../../lib/localDate'
import {
  ACTIVITY_OPTIONS,
  ActivityPicker,
  Field,
  focusFirstError,
  inputClass,
  validateProfile,
} from '../profile/profileFields'

type ProfileDraft = Pick<Profile, 'heightCm' | 'weightKg' | 'age' | 'goalWeightKg' | 'goalDate' | 'motivationReason'> & {
  activityLevel: ActivityLevel
}

function draftFromProfile(profile: Profile): ProfileDraft {
  return {
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    age: profile.age,
    activityLevel: profile.activityLevel,
    goalWeightKg: profile.goalWeightKg,
    goalDate: profile.goalDate,
    motivationReason: profile.motivationReason ?? '',
  }
}

const NUMBER_FIELDS = [
  ['heightCm', 'Height (cm)', false],
  ['weightKg', 'Starting weight (kg)', true],
  ['age', 'Age', false],
  ['goalWeightKg', 'Goal weight (kg)', true],
] as const

export function SettingsScreen() {
  const { profile, saveProfile } = useProfile()
  const targets = useTargets()
  const toast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [pendingImport, setPendingImport] = useState<File | null>(null)

  const [draft, setDraft] = useState<ProfileDraft | null>(null)
  const [errors, setErrors] = useState<ReturnType<typeof validateProfile>>({})
  const [pendingUnsafePace, setPendingUnsafePace] = useState<GoalPaceResult | null>(null)

  async function handleExport() {
    const bundle = await exportData()
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bloom-backup-${todayLocalDate()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL?.(url), 1000)
    toast({ message: 'Backup saved to your downloads' })
  }

  function chooseImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    // Reset the input so re-selecting the same (still-broken) file re-fires onChange.
    e.target.value = ''
    if (!file) return
    setImportError(null)
    setPendingImport(file)
  }

  async function confirmImport() {
    const file = pendingImport
    setPendingImport(null)
    if (!file) return
    try {
      await importData(JSON.parse(await file.text()))
      toast({ message: 'Backup restored' })
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Could not import this file — it may not be a valid Bloom backup.'
      )
    }
  }

  function startEditing() {
    if (!profile) return
    setDraft(draftFromProfile(profile))
    setErrors({})
    setPendingUnsafePace(null)
  }

  function cancelEditing() {
    setDraft(null)
    setPendingUnsafePace(null)
  }

  async function finishSavingProfile(goal: Pick<Profile, 'goalWeightKg' | 'goalDate' | 'checkpointWeightKg' | 'checkpointDate'>) {
    if (!profile || !draft) return
    await saveProfile({ ...profile, ...draft, checkpointWeightKg: undefined, checkpointDate: undefined, ...goal })
    setDraft(null)
    setPendingUnsafePace(null)
    toast({ message: 'Profile saved' })
  }

  function handleSaveChanges() {
    if (!draft) return
    const found = validateProfile(draft)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      focusFirstError(
        ['heightCm', 'weightKg', 'age', 'goalWeightKg', 'goalDate'].filter((k) => k in found).map((k) => `edit-${k}`)
      )
      return
    }
    const result = evaluateGoalPace({
      startWeightKg: draft.weightKg,
      goalWeightKg: draft.goalWeightKg,
      startDate: todayLocalDate(),
      goalDate: draft.goalDate,
    })
    if (result.isSafe) {
      void finishSavingProfile({ goalWeightKg: draft.goalWeightKg, goalDate: draft.goalDate })
    } else {
      setPendingUnsafePace(result)
    }
  }

  const activityLabel = ACTIVITY_OPTIONS.find((o) => o.value === profile?.activityLevel)?.label

  return (
    <div className="space-y-4">
      <header className="px-1">
        <p className="text-label font-medium text-ink-500">Profile, targets and backup</p>
        <h1 className="font-display text-3xl font-extrabold leading-tight">You</h1>
      </header>

      <Card tone="lilac" className="space-y-3">
        {profile ? (
          <>
            <h2 className="font-display text-xl font-extrabold leading-snug">
              Aiming for <span className="numerals">{profile.goalWeightKg} kg</span> by {formatDate(profile.goalDate)}
            </h2>
            <dl className={`grid grid-cols-2 gap-x-3 gap-y-1 text-label ${TONE_MUTED.lilac}`}>
              <dt>Started at</dt>
              <dd className="numerals font-bold text-ink-900">{profile.weightKg} kg</dd>
              <dt>Now (7-day avg)</dt>
              <dd className="numerals font-bold text-ink-900">
                {targets.averageWeightKg != null ? `${targets.averageWeightKg.toFixed(1)} kg` : 'No weigh-ins yet'}
              </dd>
              {profile.checkpointWeightKg != null && profile.checkpointDate && (
                <>
                  <dt>Checkpoint</dt>
                  <dd className="numerals font-bold text-ink-900">
                    {profile.checkpointWeightKg} kg by {formatDate(profile.checkpointDate)}
                  </dd>
                </>
              )}
              <dt>Activity</dt>
              <dd className="font-bold text-ink-900">{activityLabel}</dd>
            </dl>
          </>
        ) : (
          <h2 className="font-display text-xl font-extrabold">No profile yet</h2>
        )}
        {!draft && profile && (
          <Button variant="onColor" onClick={startEditing}>
            Edit profile
          </Button>
        )}
      </Card>

      {draft && !pendingUnsafePace && (
        <Card className="space-y-4">
          <h2 className="font-display text-xl font-extrabold">Edit profile</h2>
          <div className="grid grid-cols-2 gap-3">
            {NUMBER_FIELDS.map(([key, label, decimal]) => (
              <Field key={key} id={`edit-${key}`} label={label} error={errors[key]}>
                <input
                  id={`edit-${key}`}
                  type="number"
                  inputMode={decimal ? 'decimal' : 'numeric'}
                  step={decimal ? '0.1' : '1'}
                  className={inputClass}
                  value={Number.isNaN(draft[key]) ? '' : draft[key]}
                  aria-invalid={errors[key] ? true : undefined}
                  aria-describedby={errors[key] ? `edit-${key}-error` : undefined}
                  onChange={(e) => {
                    setDraft({ ...draft, [key]: e.target.value === '' ? NaN : Number(e.target.value) })
                    setErrors({ ...errors, [key]: undefined })
                  }}
                />
              </Field>
            ))}
          </div>

          <Field id="edit-goalDate" label="Goal date" error={errors.goalDate}>
            <input
              id="edit-goalDate"
              type="date"
              min={addDaysLocal(todayLocalDate(), 1)}
              className={inputClass}
              value={draft.goalDate}
              aria-invalid={errors.goalDate ? true : undefined}
              aria-describedby={errors.goalDate ? 'edit-goalDate-error' : undefined}
              onChange={(e) => {
                setDraft({ ...draft, goalDate: e.target.value })
                setErrors({ ...errors, goalDate: undefined })
              }}
            />
          </Field>

          <ActivityPicker value={draft.activityLevel} onChange={(v) => setDraft({ ...draft, activityLevel: v })} />

          <Field id="edit-motivationReason" label="What are you working toward?">
            <textarea
              id="edit-motivationReason"
              className={inputClass}
              rows={2}
              value={draft.motivationReason}
              onChange={(e) => setDraft({ ...draft, motivationReason: e.target.value })}
            />
          </Field>

          <div className="flex flex-wrap gap-2">
            <Button onClick={handleSaveChanges}>Save changes</Button>
            <Button variant="secondary" onClick={cancelEditing}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {draft && pendingUnsafePace && (
        <RealisticGoalScreen
          result={pendingUnsafePace}
          goalDate={draft.goalDate}
          onAcceptCheckpoint={() =>
            void finishSavingProfile({
              goalWeightKg: draft.goalWeightKg,
              goalDate: pendingUnsafePace.recommendedGoalDate,
              checkpointWeightKg: pendingUnsafePace.checkpointWeightKg,
              checkpointDate: draft.goalDate,
            })
          }
          onOverride={() => void finishSavingProfile({ goalWeightKg: draft.goalWeightKg, goalDate: draft.goalDate })}
        />
      )}

      <Card tone="sun" className="space-y-2">
        <h2 className="font-display text-lg font-bold">Daily targets</h2>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="numerals font-display text-numeral-sm font-extrabold">{targets.calorieTarget}</span>
          <span className="font-body text-[15px] font-bold">kcal</span>
          <span className="numerals ml-2 font-display text-numeral-sm font-extrabold">{targets.proteinTarget}g</span>
          <span className="font-body text-[15px] font-bold">protein</span>
        </p>
        <p className={`text-label font-medium ${TONE_MUTED.sun}`}>
          {targets.basedOn === 'average'
            ? `Based on your 7-day average of ${targets.averageWeightKg?.toFixed(1)} kg. Updates by itself as you weigh in.`
            : 'Based on your profile weight until you log weigh-ins on Progress, then it follows your 7-day average.'}
        </p>
        {targets.note && <p className="rounded-chip bg-ink-900/10 p-3 text-label font-medium">{targets.note}</p>}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-display text-lg font-bold">Backup</h2>
        <p className="text-label font-medium text-ink-500">
          Your data lives only on this phone. Export it monthly so nothing is lost if the phone&rsquo;s storage is
          ever cleared.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleExport}>
            <Download size={16} aria-hidden="true" className="mr-2" />
            Export my data
          </Button>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
            <Upload size={16} aria-hidden="true" className="mr-2" />
            Import data
          </Button>
        </div>
        <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={chooseImport} />
        {importError && (
          <p role="alert" className="rounded-chip bg-rose p-3 text-label text-white">
            {importError}
          </p>
        )}
      </Card>

      <Modal open={pendingImport != null} onClose={() => setPendingImport(null)} title="Replace everything?">
        <div className="space-y-4">
          <p className="text-[15px] leading-snug">
            Restoring <strong className="break-all">{pendingImport?.name}</strong> replaces all of Bloom&rsquo;s data
            on this phone with the backup. Export first if you want to keep what&rsquo;s here now.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={confirmImport}>Restore backup</Button>
            <Button variant="secondary" onClick={() => setPendingImport(null)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
