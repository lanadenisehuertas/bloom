export type ActivityLevel = 'sedentary' | 'lightlyActive' | 'active' | 'veryActive'

export interface Profile {
  id: 'default'
  heightCm: number
  weightKg: number
  age: number
  activityLevel: ActivityLevel
  goalWeightKg: number
  goalDate: string // ISO date
  checkpointWeightKg?: number
  checkpointDate?: string
  equipment: string[]
  injuryNotes: string
  motivationReason?: string
  createdAt?: string
}

export interface DailyLog {
  date: string // ISO date, primary key
  weightKg?: number
  waterCount: number
  mealsLogged: string[]
  workoutCompletedId?: string
  completionType?: 'full' | 'minimal' | 'skipped'
  energyRating?: number
  motivationRating?: number
  jointPain?: boolean
  cycleDay?: number
}

export interface CycleLog {
  id: 'default'
  /** Derived from `periodDays` (first day of each contiguous run) — kept stored so
   *  cycle math and older records that predate day-level logging both keep working. */
  periodStartDates: string[]
  /** Every individual day she marked as bleeding, from the calendar. */
  periodDays?: string[]
  avgCycleLength: number
  /** Learned from her logged runs; falls back to 5 until a period has completed. */
  avgPeriodLength?: number
  symptomsByDate: Record<string, string[]>
  /** Set when she overrides the auto-detected phase; cleared when she reverts to auto. */
  phaseOverride?: { date: string; phase: CyclePhaseName }
}

export type CyclePhaseName = 'menstrual' | 'follicular' | 'ovulation' | 'luteal'

export interface WorkoutLogExercise {
  name: string
  sets: number
  reps: number
  weightKg?: number
  /** Only set for rep-range exercises (e.g. "12-15") where the user toggled it during logging. */
  hitTopOfRange?: boolean
}

export interface WorkoutLog {
  id?: number
  date: string
  workoutDayId: string
  exercises: WorkoutLogExercise[]
  completed: 'full' | 'minimal' | 'skipped'
}

export interface MeasurementLog {
  date: string
  /** Each site is optional: a blank field means "not measured this time",
   *  never 0 (a 0 would drag the trend chart to the floor). */
  waistCm?: number
  hipsCm?: number
  upperArmCm?: number
  thighCm?: number
}

export interface PhotoLog {
  id?: number
  date: string
  frontPhotoBlob?: Blob
  sidePhotoBlob?: Blob
  backPhotoBlob?: Blob
}

export interface Milestone {
  id: string
  unlockedDate: string
  label: string
}

export interface FoodServing {
  label: string // e.g. "1 cup", "1 pc", "1 serving" — always a household measure, never a raw unit conversion
  grams: number
}

export interface FoodNutrients {
  kcal: number // per 100g
  proteinG: number // per 100g
  carbG?: number
  fatG?: number
}

/** Shape shared by the static seeded food list and user-created custom foods. */
export interface FoodBase {
  name: string
  servings: FoodServing[]
  per100g: FoodNutrients
}

export interface Food extends FoodBase {
  id: string
}

/** User-created foods — persisted, unlike the static seeded list. */
export interface CustomFood extends FoodBase {
  id?: number
  createdAt: string
}

export interface FoodLogEntry {
  id?: number
  date: string // local YYYY-MM-DD (see src/lib/localDate.ts) — matches dailyLogs/workoutLogs keying
  loggedAt: string // full ISO timestamp, for ordering within a day
  slot: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  /** Reference only, for "log again" — never re-read to compute totals; see the
   *  fields below, which are a permanent snapshot taken at log time. */
  foodId?: string
  name: string
  servingLabel: string
  quantity: number
  kcal: number
  proteinG: number
}

export interface SettingsRecord {
  id: 'default'
  lastRecalcDate: string
  currentCalorieTarget: number
  currentProteinTarget: number
  streakCount: number
  graceDaysAvailable: number
  graceDaysUsedThisMonth: number
  /** Current step in PUSHUP_PROGRESSION (src/data/exercises.ts) — defaults to 'pushup-wall'. */
  pushupLevel?: string
}
