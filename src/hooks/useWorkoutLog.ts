import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { WorkoutLog } from '../db/schema'

export function useWorkoutLog() {
  const logs = useLiveQuery(() => db.workoutLogs.orderBy('date').reverse().toArray(), []) ?? []

  /** One log per day: logging again replaces today's entry (e.g. upgrading a
   *  Minimum Viable Day to a full session) instead of stacking duplicates. */
  async function logWorkout(entry: WorkoutLog) {
    const existing = await db.workoutLogs.where('date').equals(entry.date).first()
    if (existing?.id !== undefined) await db.workoutLogs.put({ ...entry, id: existing.id })
    else await db.workoutLogs.add(entry)
  }

  return { logs, logWorkout }
}
