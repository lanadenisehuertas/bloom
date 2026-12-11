import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { useProfile } from './useProfile'
import { useSettings } from './useSettings'
import { calcBMR, calcTDEE, calcDailyTargets, calcSafeWeeklyPaceCapKg } from '../domain/nutrition'
import { checkTooFastLoss, checkPlateau } from '../domain/adaptiveRecalc'
import { rollingAverage } from '../domain/stats'
import { addDaysLocal, todayLocalDate } from '../lib/localDate'

/**
 * The ONE place calorie and protein targets come from. They follow her 7-day
 * average weight automatically (falling back to her profile weight before any
 * weigh-ins), so Food, Week and You can never show three different numbers.
 */
export function useTargets() {
  const { profile } = useProfile()
  const { settings } = useSettings()
  const weighIns =
    useLiveQuery(() => db.dailyLogs.orderBy('date').filter((d) => d.weightKg != null).toArray(), []) ?? []
  const since = addDaysLocal(todayLocalDate(), -7)
  const recentFoodDays =
    useLiveQuery(
      async () => new Set((await db.foodLogs.where('date').aboveOrEqual(since).toArray()).map((e) => e.date)).size,
      [since]
    ) ?? 0

  const averages = rollingAverage(weighIns.map((d) => d.weightKg!), 7)
  const averageWeightKg = averages.length > 0 ? averages[averages.length - 1] : undefined
  const latestWeighIn = weighIns[weighIns.length - 1]

  if (!profile) {
    return {
      calorieTarget: settings.currentCalorieTarget,
      proteinTarget: settings.currentProteinTarget,
      averageWeightKg,
      latestWeighIn,
      basedOn: 'default' as const,
      note: null,
    }
  }

  const weightKg = averageWeightKg ?? profile.weightKg
  const { calorieTarget, proteinTarget } = calcDailyTargets(
    calcTDEE(calcBMR(weightKg, profile.heightCm, profile.age), profile.activityLevel),
    weightKg
  )

  // Trend notes: best-effort guidance, never a silent target change.
  let note: string | null = null
  if (averages.length >= 2) {
    const weekAgoIndex = Math.max(0, averages.length - 1 - 7)
    const actualWeeklyLossKg = averages[weekAgoIndex] - averages[averages.length - 1]
    if (checkTooFastLoss(actualWeeklyLossKg, calcSafeWeeklyPaceCapKg(weightKg))) {
      note = "You're losing faster than the safe pace. Eating a little more than your target is fine."
    } else if (averages.length >= 4) {
      const weeklySamples = averages.filter((_, i) => (averages.length - 1 - i) % 7 === 0).slice(-4)
      const plateau = checkPlateau(weeklySamples, recentFoodDays >= 4)
      if (plateau === 'reduceCalories') {
        note = 'Your weight has held steady for a few weeks. Trimming about 100 kcal a day can restart progress.'
      } else if (plateau === 'flagUnderLogging') {
        note = 'Your weight has held steady. Logging food on most days this week will show whether the target fits.'
      }
    }
  }

  return {
    calorieTarget,
    proteinTarget,
    averageWeightKg,
    latestWeighIn,
    basedOn: averageWeightKg != null ? ('average' as const) : ('profile' as const),
    note,
  }
}
