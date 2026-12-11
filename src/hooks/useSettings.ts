import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { SettingsRecord } from '../db/schema'
import { todayLocalDate } from '../lib/localDate'

const DEFAULT_SETTINGS: SettingsRecord = {
  id: 'default', lastRecalcDate: todayLocalDate(),
  currentCalorieTarget: 1900, currentProteinTarget: 128,
  streakCount: 0, graceDaysAvailable: 1, graceDaysUsedThisMonth: 0,
  pushupLevel: 'pushup-wall',
}

export function useSettings() {
  const settings = useLiveQuery(() => db.settings.get('default'), []) ?? DEFAULT_SETTINGS

  async function updateSettings(patch: Partial<SettingsRecord>) {
    await db.settings.put({ ...DEFAULT_SETTINGS, ...settings, ...patch })
  }

  return { settings, updateSettings }
}
