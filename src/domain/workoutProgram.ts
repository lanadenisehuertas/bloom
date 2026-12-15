import { CyclePhase, isLateLuteal } from './cycle'
import { WorkoutDay } from '../data/workoutProgram'

export interface CycleModifierResult {
  repReductionPct: number
  suggestSwapToRecovery: boolean
  nudgeProgressiveOverload: boolean
  testDay: boolean
  lowerBarMessage: string | null
  /** Rest between sets. Longer on period days and in the pre-period week, when
   *  recovery between efforts is measurably slower. */
  restSeconds: number
}

// _day: reserved for a future per-day-specific modifier (the Dashboard/Workout
// Player tasks already call this with the scheduled day); unused for now.
/**
 * How today's session flexes with her cycle. `context` (cycle day + learned
 * length) splits the luteal phase: early luteal trains as normal, while the last
 * week before her period gets a lighter load. Without it, luteal falls back to
 * the conservative whole-phase advice.
 */
export function applyCyclePhaseModifier(
  _day: WorkoutDay,
  phase: CyclePhase,
  context?: { cycleDay?: number; cycleLength?: number }
): CycleModifierResult {
  switch (phase) {
    case 'menstrual':
      return {
        repReductionPct: 30,
        suggestSwapToRecovery: true,
        nudgeProgressiveOverload: false,
        testDay: false,
        restSeconds: 75,
        lowerBarMessage: 'Full permission to rest if cramping — a light or skipped day is completely fine today.',
      }
    case 'follicular':
      return {
        repReductionPct: 0,
        suggestSwapToRecovery: false,
        nudgeProgressiveOverload: true,
        testDay: false,
        restSeconds: 45,
        lowerBarMessage: null,
      }
    case 'ovulation':
      return {
        repReductionPct: 0,
        suggestSwapToRecovery: false,
        nudgeProgressiveOverload: false,
        testDay: true,
        restSeconds: 60,
        lowerBarMessage: null,
      }
    case 'luteal':
      if (context?.cycleDay != null && context.cycleLength != null) {
        return isLateLuteal(context.cycleDay, context.cycleLength)
          ? {
              repReductionPct: 15,
              suggestSwapToRecovery: false,
              nudgeProgressiveOverload: false,
              testDay: false,
              restSeconds: 75,
              lowerBarMessage:
                'Pre-period week: reps are trimmed a little. Energy dips now are hormonal, not lost fitness. Keep your form crisp and rest longer between sets.',
            }
          : {
              repReductionPct: 0,
              suggestSwapToRecovery: false,
              nudgeProgressiveOverload: false,
              testDay: false,
              restSeconds: 60,
              lowerBarMessage: 'Early luteal: train as normal. You may run warmer and thirstier, so keep water close.',
            }
      }
      return {
        repReductionPct: 0,
        suggestSwapToRecovery: false,
        nudgeProgressiveOverload: false,
        testDay: false,
        restSeconds: 60,
        lowerBarMessage: "Keep the volume, skip chasing a new PR this week — extra sleep and stretching count as progress too.",
      }
  }
}

/**
 * Resolves a program slot's exercise id to the actual exercise to show/log.
 * 'pushup-current-level' is a virtual marker resolved to whichever progression
 * step the user is currently on; 'cardio-circuit' swaps to its low-impact
 * variant when a recent joint-pain check-in flagged it.
 */
export function resolveExerciseId(
  rawId: string,
  pushupLevel: string,
  jointPainFlagged: boolean
): string {
  if (rawId === 'pushup-current-level') return pushupLevel
  if (rawId === 'cardio-circuit' && jointPainFlagged) return 'cardio-circuit-low-impact'
  return rawId
}

export interface SessionResult {
  hitTopOfRange: boolean
}

/**
 * Suggests a small increase once the last 2 logged sessions both hit the top of the
 * rep range. Assumes `history` is ordered oldest-to-newest — pass a chronological log,
 * not a "most recent first" query result.
 */
export function suggestProgressiveOverload(history: SessionResult[]): boolean {
  if (history.length < 2) return false
  const lastTwo = history.slice(-2)
  return lastTwo.every((s) => s.hitTopOfRange)
}
