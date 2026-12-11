import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { DailyLog } from '../db/schema'
import { todayLocalDate } from '../lib/localDate'

export function useTodayLog() {
  const date = todayLocalDate()
  const log = useLiveQuery(() => db.dailyLogs.get(date), [date])

  async function updateToday(patch: Partial<DailyLog>) {
    const existing = await db.dailyLogs.get(date)
    await db.dailyLogs.put({ date, waterCount: 0, mealsLogged: [], ...existing, ...patch })
  }

  return { date, log, updateToday }
}
