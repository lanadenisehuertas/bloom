import type { MascotMood, MascotReaction } from '../domain/mascot'
import clips from './posyClips.json'

/**
 * Posy's pictures: one sheet per clip, rendered from the 3D model in scripts/posy.
 * posyClips.json is generated alongside them.
 */
export type PosyClip = keyof typeof clips
/** Clips that act out an exercise (the rest are moods and reactions). */
export type PosyMoveName = Exclude<PosyClip, 'bloom' | 'portrait' | `${'mood' | 'wave' | 'sip' | 'jump'}-${string}`>

interface ClipSpec {
  /** Stretches between key poses, and pictures per stretch. */
  spans: number
  steps: number
  /** There and back over the same pictures. */
  pingPong?: boolean
  ms: number
}

const SHEETS = import.meta.glob<string>('../assets/posy/*.webp', { eager: true, query: '?url', import: 'default' })

export const clipSpec = (clip: PosyClip): ClipSpec => clips[clip]
export const clipUrl = (clip: PosyClip): string => SHEETS[`../assets/posy/${clip}.webp`]
export const clipFrames = (clip: PosyClip) => clipSpec(clip).spans * clipSpec(clip).steps + 1

const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2

/** Which picture to show `t` (0 to 1) of the way through a clip. Slows into each key pose. */
export function frameAt(clip: PosyClip, t: number): number {
  const { spans, steps, pingPong } = clipSpec(clip)
  const at = Math.min(Math.max(t, 0), 1)
  if (pingPong) return Math.round(ease(at < 0.5 ? at * 2 : 2 - at * 2) * steps)
  const i = Math.min(Math.floor(at * spans), spans - 1)
  return i * steps + Math.round(ease(at * spans - i) * steps)
}

/** What Posy does for each exercise, with the equipment that exercise really uses. */
const BY_EXERCISE: Record<string, PosyMoveName> = {
  'banded-glute-bridge-hold': 'bridgePulse',
  'side-lying-leg-raise': 'legRaise',
  clamshells: 'clam',
  'banded-lateral-walk': 'sideStep',
  'single-leg-glute-bridge': 'singleBridge',
  'fire-hydrants': 'hydrant',
  'goblet-squat': 'gobletSquat',
  'standing-hip-abduction': 'legOut',
  'pushup-wall': 'wallPush',
  'pushup-incline': 'inclinePush',
  'pushup-knee': 'kneePush',
  'pushup-negative': 'negativePush',
  'pushup-standard': 'pushUp',
  'db-bent-over-row': 'row',
  'banded-lat-pulldown': 'pulldown',
  'reverse-fly': 'reverseFly',
  'band-pull-apart': 'pullApart',
  'db-overhead-press': 'overheadPress',
  'bicep-curl': 'curl',
  'tricep-kickback': 'kickback',
  'plank-hold': 'plank',
  'dead-bug': 'deadBug',
  'bird-dog': 'birdDog',
  'standing-oblique-bend': 'sideBend',
  'glute-bridge-march': 'bridgeMarch',
  'pallof-press': 'pallof',
  'plank-shoulder-tap': 'taps',
  'diaphragmatic-breathing': 'breathe',
  'db-romanian-deadlift': 'deadlift',
  'hip-thrust': 'hipThrust',
  'step-up': 'stepUp',
  'banded-squat': 'bandedSquat',
  'donkey-kicks': 'donkey',
  'cardio-circuit': 'jacks',
  'cardio-circuit-low-impact': 'march',
  'active-recovery-flow': 'reach',
}

export const posyMoveFor = (exerciseId: string): PosyMoveName => BY_EXERCISE[exerciseId] ?? 'march'

export const REACTION_MS: Record<MascotReaction, number> = { wave: 1800, jump: 1000, sip: 1900, giggle: 900, nod: 800 }

/** The clip for a reaction. Giggles and nods move her current picture instead (mascot.css). */
export function reactionClip(reaction: MascotReaction, mood: MascotMood): PosyClip {
  switch (reaction) {
    case 'wave':
      return `wave-${mood}`
    case 'sip':
      return `sip-${mood}`
    case 'jump':
      return mood === 'proud' ? 'jump-proud' : 'jump-ready'
    default:
      return `mood-${mood}`
  }
}

const sheets = new Map<string, { loading: Promise<void>; ready: boolean }>()

/** Resolves once a clip can be shown without a flash. A sheet that fails to load is tried again next time. */
export function loadPosy(clip: PosyClip): Promise<void> {
  const url = clipUrl(clip)
  const known = sheets.get(url)
  if (known) return known.loading
  const sheet = {
    ready: false,
    loading: new Promise<void>((resolve) => {
      const image = new Image()
      image.onload = () => {
        sheet.ready = true
        resolve()
      }
      image.onerror = () => sheets.delete(url)
      image.src = url
    }),
  }
  sheets.set(url, sheet)
  return sheet.loading
}

export const posyReady = (clip: PosyClip): boolean => sheets.get(clipUrl(clip))?.ready ?? false
