import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { hasRecentJointPain, hasLowRecentEnergy } from '../domain/wellbeing'
import { addDaysLocal, todayLocalDate } from '../lib/localDate'

const LOOKBACK_DAYS = 7

/** Reads the last week's Weekly Check-in answers and turns them into flags other
 *  screens actually react to (see domain/wellbeing.ts for why each threshold
 *  is what it is). */
export function useWellbeingState() {
  const cutoff = addDaysLocal(todayLocalDate(), -LOOKBACK_DAYS)

  const recentLogs =
    useLiveQuery(() => db.dailyLogs.where('date').aboveOrEqual(cutoff).toArray(), [cutoff]) ?? []

  return {
    jointPainFlagged: hasRecentJointPain(recentLogs),
    lowEnergyFlagged: hasLowRecentEnergy(recentLogs),
  }
}
