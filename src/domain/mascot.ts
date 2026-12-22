import type { CyclePhase } from './cycle'

/** How Posy holds herself while nothing is happening. Driven by the user's real day, never random. */
export type MascotMood = 'ready' | 'strong' | 'cozy' | 'calm' | 'sleepy' | 'proud'

/** One-shot movements. Each plays once, then Posy settles back into her mood. */
export type MascotReaction = 'wave' | 'jump' | 'sip' | 'giggle' | 'nod'

export interface MascotContext {
  completedToday: 'full' | 'minimal' | null
  isRestDay: boolean
  phase: CyclePhase | null
  /** Local hour, 0-23. */
  hour: number
}

/**
 * First match wins: what she did today outranks the calendar, and the calendar
 * outranks the clock. There is no sad or disappointed mood on purpose: missing a
 * day must never be something Posy punishes.
 */
export function mascotMood({ completedToday, isRestDay, phase, hour }: MascotContext): MascotMood {
  if (completedToday) return 'proud'
  if (isRestDay) return 'cozy'
  if (phase === 'menstrual') return 'cozy'
  if (hour >= 21 || hour < 6) return 'sleepy'
  if (phase === 'ovulation') return 'strong'
  if (phase === 'luteal') return 'calm'
  return 'ready'
}

export function mascotLine(ctx: MascotContext): string {
  if (ctx.completedToday === 'full') return 'We did the whole thing!'
  if (ctx.completedToday === 'minimal') return 'Ten minutes counts. Proud of us.'
  if (ctx.isRestDay) return 'Rest day. I call the bean bag.'
  if (ctx.phase === 'menstrual') return 'Slow day? Let’s do the 10-minute one.'
  switch (mascotMood(ctx)) {
    case 'sleepy':
      return 'It’s late. Ten minutes, then bed?'
    case 'strong':
      return 'I feel strong today. You?'
    case 'calm':
      return 'Same plan, no rush.'
    default:
      return 'I’ll get up if you do.'
  }
}
