import type { MascotMood, MascotReaction } from '../../src/domain/mascot'
import { along, TORSO, type Point, type Pose } from './rig'

export type PosyProp =
  | 'mat' | 'box' | 'bench' | 'table' | 'wall' | 'chair'
  | 'dumbbells' | 'dumbbellRight' | 'dumbbellChest' | 'dumbbellHips'
  | 'bandHands' | 'bandKnees' | 'bandAnkles' | 'bandTop' | 'bandSide'
  | 'bottle'

export interface PosyMove {
  frames: Pose[]
  /** One full repetition, in milliseconds. */
  ms: number
  props?: PosyProp[]
  /** Side-on: the left limbs are the far ones, drawn darker and behind. */
  side?: boolean
  /** Side-on but looking left: shoes and leaves are mirrored. */
  mirrored?: boolean
  face?: 'open' | 'happy' | 'closed'
}

const front: Pose = {
  hip: [100, 134], torso: 0, headAngle: 0, headTilt: 0, headScale: 1, look: 0,
  handL: [67, 143], handR: [133, 143], footL: [85, 177], footR: [115, 177],
  elbowL: 1, elbowR: -1, kneeL: 1, kneeR: -1, toeL: 0, toeR: 0, width: 10, handScale: 1, kneeOut: 0, sit: 0, stretch: 1,
}
const f = (p: Partial<Pose> = {}): Pose => ({ ...front, ...p })

/** Side-on, facing right. */
const s = (p: Partial<Pose> = {}): Pose => ({
  ...front, hip: [90, 134], torso: 4, look: 0.8, width: 2, headScale: 0.9,
  footL: [84, 177], footR: [98, 177], handL: [100, 140], handR: [104, 140],
  elbowL: 1, elbowR: 1, kneeL: -1, kneeR: -1, ...p,
})
const neckOf = (hip: Point, torso: number) => along(hip, torso, TORSO)
const from = (p: Point, dx: number, dy: number): Point => [p[0] + dx, p[1] + dy]
/** Hips for a body whose shoulders stay put, as when lying down. */
const LYING = 1.4
const hipFrom = (neck: Point, torso: number): Point => along(neck, torso, -TORSO * LYING)

// --- Standing, facing the viewer -------------------------------------------------

const press = [
  f({ handL: [64, 106], handR: [136, 106], elbowL: -1, elbowR: 1 }),
  f({ handL: [54, 54], handR: [146, 54], elbowL: -1, elbowR: 1 }),
]
const curl = [
  f({ handL: [76, 157], handR: [124, 157], elbowL: -1, elbowR: 1 }),
  f({ handL: [66, 112], handR: [134, 112], elbowL: -1, elbowR: 1 }),
]
const pullApart = [
  f({ handL: [80, 120], handR: [120, 120], elbowL: 1, elbowR: -1 }),
  f({ handL: [38, 114], handR: [162, 114], elbowL: 1, elbowR: -1 }),
]
const reverseFly = [
  f({ hip: [100, 139], handL: [86, 152], handR: [114, 152], headTilt: 0 }),
  f({ hip: [100, 139], handL: [40, 118], handR: [160, 118], headTilt: 0 }),
]
const pulldown = [
  f({ handL: [58, 44], handR: [142, 44], elbowL: -1, elbowR: 1 }),
  f({ handL: [62, 108], handR: [138, 108], elbowL: -1, elbowR: 1 }),
]
const pallof = [
  f({ hip: [106, 137], handL: [100, 122], handR: [112, 122], footL: [84, 177], footR: [128, 177] }),
  f({ hip: [106, 137], handL: [101, 136], handR: [111, 136], footL: [84, 177], footR: [128, 177], handScale: 1.25 }),
]
const sideBend = [
  f({ torso: -5, headAngle: -5, headTilt: -5, handR: [125, 150] }),
  f({ torso: 20, headAngle: 24, headTilt: 20, handL: [86, 128], handR: [142, 156], hip: [96, 134] }),
]
const squatFront = [
  f({ footL: [74, 177], footR: [126, 177], handL: [94, 124], handR: [106, 124] }),
  f({ hip: [100, 157], footL: [74, 177], footR: [126, 177], handL: [94, 145], handR: [106, 145] }),
]
const sideStep = [
  f({ hip: [86, 141], footL: [74, 177], footR: [98, 177], handL: [80, 130], handR: [92, 130] }),
  f({ hip: [100, 145], footL: [74, 177], footR: [128, 177], handL: [94, 134], handR: [106, 134] }),
  f({ hip: [114, 141], footL: [102, 177], footR: [126, 177], handL: [108, 130], handR: [120, 130] }),
  f({ hip: [100, 145], footL: [74, 177], footR: [128, 177], handL: [94, 134], handR: [106, 134] }),
]
const legOut = [
  f({ hip: [104, 134], footL: [98, 177], footR: [114, 177], handL: [52, 134], handR: [118, 131] }),
  f({ hip: [104, 134], torso: -3, footL: [98, 177], footR: [152, 160], toeR: -28, handL: [52, 134], handR: [118, 131] }),
]
const jacks = [
  f({ footL: [92, 177], footR: [108, 177], handL: [72, 148], handR: [128, 148] }),
  f({ hip: [100, 131], footL: [78, 171], footR: [122, 171], handL: [40, 103], handR: [160, 103], elbowL: -1, elbowR: 1 }),
  f({ hip: [100, 139], footL: [68, 177], footR: [132, 177], handL: [48, 50], handR: [152, 50], elbowL: -1, elbowR: 1 }),
  f({ hip: [100, 131], footL: [78, 171], footR: [122, 171], handL: [40, 103], handR: [160, 103], elbowL: -1, elbowR: 1 }),
]
const march = [
  f({ footL: [84, 157], footR: [112, 177], kneeL: 1, handL: [76, 146], handR: [130, 108], elbowR: 1, headTilt: -4 }),
  f({ hip: [100, 137], footL: [88, 177], footR: [112, 177], handL: [74, 130], handR: [126, 130], elbowR: 0, elbowL: 0 }),
  f({ footL: [88, 177], footR: [116, 157], handL: [70, 108], handR: [124, 146], elbowL: -1, headTilt: 4 }),
  f({ hip: [100, 137], footL: [88, 177], footR: [112, 177], handL: [74, 130], handR: [126, 130], elbowR: 0, elbowL: 0 }),
]
const reach = [
  f({ torso: -14, headAngle: -18, headTilt: -14, hip: [105, 134], handL: [34, 72], handR: [140, 40], elbowL: -1, elbowR: 1 }),
  f({ handL: [50, 62], handR: [150, 62], elbowL: -1, elbowR: 1 }),
  f({ torso: 14, headAngle: 18, headTilt: 14, hip: [95, 134], handL: [60, 40], handR: [166, 72], elbowL: -1, elbowR: 1 }),
  f({ handL: [50, 62], handR: [150, 62], elbowL: -1, elbowR: 1 }),
]
const seated: Partial<Pose> = { hip: [100, 168], footL: [76, 174], footR: [124, 174], sit: 1 }
const breathe = [
  f({ ...seated, handL: [91, 150], handR: [109, 150] }),
  f({ ...seated, hip: [100, 165], handL: [87, 145], handR: [113, 145], headScale: 1.03 }),
]

// --- Standing, side-on -------------------------------------------------------------

const squatSide = (() => {
  const up: Point = [92, 134]
  const down: Point = [76, 158]
  const hands = (hip: Point, torso: number) => {
    const n = neckOf(hip, torso)
    return { handL: from(n, 20, 13), handR: from(n, 22, 15) }
  }
  return [
    s({ hip: up, torso: 6, headAngle: 8, footL: [88, 177], footR: [100, 177], ...hands(up, 6) }),
    s({ hip: down, torso: 30, headAngle: 16, footL: [88, 177], footR: [100, 177], ...hands(down, 30) }),
  ]
})()
const hinge = (hip: Point, torso: number, hand: (neck: Point) => Point, rest: Partial<Pose> = {}) => {
  const h = hand(neckOf(hip, torso))
  return s({ hip, torso, headAngle: torso * 0.62, headTilt: torso * 0.16, headScale: 0.8, handL: from(h, 6, -2), handR: h, ...rest })
}
const deadlift = [
  hinge([92, 134], 5, (n) => [n[0] + 12, n[1] + 40]),
  hinge([74, 139], 74, (n) => [n[0] - 2, n[1] + 36]),
]
const row = [
  hinge([74, 139], 64, (n) => [n[0] + 2, n[1] + 40]),
  hinge([74, 139], 64, (n) => [n[0] - 16, n[1] + 14], {}),
]
const kickback = [
  hinge([80, 139], 56, (n) => [n[0] - 8, n[1] + 26]),
  hinge([80, 139], 56, (n) => [n[0] - 50, n[1] + 12]),
]
const stepUp = [
  s({ hip: [80, 138], torso: 10, headAngle: 10, footL: [70, 177], footR: [122, 159], handL: [98, 122], handR: [68, 140] }),
  s({ hip: [116, 117], torso: 4, headAngle: 4, footL: [112, 159], footR: [124, 159], handL: [104, 128], handR: [138, 104] }),
]
const wallPush = [
  s({ hip: [124, 137], torso: -14, headAngle: -4, look: -0.8, headScale: 0.74, footL: [134, 177], footR: [142, 177], toeL: 0, toeR: 0, kneeL: 0, kneeR: 0, handL: [63, 106], handR: [63, 112], elbowL: -1, elbowR: -1 }),
  s({ hip: [112, 139], torso: -24, headAngle: -10, look: -0.8, headScale: 0.74, footL: [134, 177], footR: [142, 177], kneeL: 0, kneeR: 0, handL: [63, 106], handR: [63, 112], elbowL: -1, elbowR: -1 }),
]
const inclinePush = [
  s({ hip: [122, 142], torso: -52, headAngle: -32, headTilt: -10, look: -0.8, headScale: 0.74, footL: [150, 175], footR: [158, 175], toeL: -24, toeR: -24, kneeL: 0, kneeR: 0, handL: [70, 148], handR: [74, 148], elbowL: -1, elbowR: -1 }),
  s({ hip: [116, 150], torso: -64, headAngle: -40, headTilt: -12, look: -0.8, headScale: 0.74, footL: [150, 175], footR: [158, 175], toeL: -24, toeR: -24, kneeL: 0, kneeR: 0, handL: [70, 148], handR: [74, 148], elbowL: -1, elbowR: -1 }),
]

// --- On the mat ---------------------------------------------------------------------

/** Head on the left, body to the right, so the big flower always has room. */
const floor: Partial<Pose> = { headScale: 0.7, look: -0.5, width: 2 }
const prone = (p: Partial<Pose>) => s({ ...floor, headAngle: -48, headTilt: -10, look: -0.7, elbowL: -1, elbowR: -1, kneeL: 0, kneeR: 0, toeL: -78, toeR: -78, ...p })
const pushUp = [
  prone({ hip: [112, 145], torso: -72, handL: [82, 177], handR: [88, 179], footL: [158, 170], footR: [164, 170] }),
  prone({ hip: [112, 166], torso: -84, handL: [80, 177], handR: [86, 179], footL: [158, 170], footR: [164, 170] }),
]
const kneePushUp = [
  prone({ hip: [112, 153], torso: -58, handL: [80, 177], handR: [86, 179], footL: [146, 162], footR: [150, 164], kneeL: 1, kneeR: 1, toeL: -150, toeR: -150 }),
  prone({ hip: [112, 163], torso: -86, handL: [80, 177], handR: [86, 179], footL: [146, 162], footR: [150, 164], kneeL: 1, kneeR: 1, toeL: -150, toeR: -150 }),
]
const plankBase: Partial<Pose> = { hip: [112, 158], torso: -78, footL: [158, 170], footR: [164, 170] }
const plank = [
  prone({ ...plankBase, handL: [66, 178], handR: [70, 180] }),
  prone({ ...plankBase, hip: [112, 156], handL: [66, 178], handR: [70, 180] }),
]
const taps = [
  prone({ ...plankBase, hip: [112, 145], torso: -72, handL: [80, 177], handR: [86, 179] }),
  prone({ ...plankBase, hip: [112, 145], torso: -72, handL: [80, 177], handR: [80, 146], elbowR: -1 }),
  prone({ ...plankBase, hip: [112, 145], torso: -72, handL: [80, 177], handR: [86, 179] }),
  prone({ ...plankBase, hip: [112, 145], torso: -72, handL: [80, 146], handR: [86, 179] }),
]
const fours = (p: Partial<Pose>) => prone({
  hip: [114, 150], torso: -84, handL: [78, 177], handR: [84, 179], elbowL: 0, elbowR: 0,
  footL: [138, 174], footR: [142, 176], kneeL: 1, kneeR: 1, toeL: -80, toeR: -80, ...p,
})
const donkey = [fours({}), fours({ footR: [146, 120], kneeR: 1, toeR: -175 })]
const hydrant = [fours({}), fours({ footR: [152, 146], kneeR: -1, toeR: -95 })]
const birdDog = [
  fours({}),
  fours({ handL: [36, 138], footR: [162, 146], kneeR: 0, toeR: -88 }),
  fours({}),
  fours({ handR: [40, 142], footL: [160, 144], kneeL: 0, toeL: -88 }),
]
const supine = (torso: number, p: Partial<Pose>) => s({
  ...floor, stretch: LYING, hip: hipFrom([72, 168], torso), torso, headAngle: -52, headTilt: -24, look: 0.4,
  handL: [104, 176], handR: [108, 179], elbowL: 0, elbowR: 0, footL: [126, 176], footR: [130, 177], ...p,
})
const bridge = [supine(-96, {}), supine(-132, {})]
const bridgePulse = [supine(-122, {}), supine(-134, {})]
const singleBridge = [supine(-96, { footR: [156, 152], toeR: -40, kneeR: 0 }), supine(-132, { footR: [154, 124], toeR: -40, kneeR: 0 })]
const bridgeMarch = [
  supine(-132, {}),
  supine(-132, { footR: [136, 128], toeR: -10 }),
  supine(-132, {}),
  supine(-132, { footL: [134, 126], toeL: -10 }),
]
const deadBug = [
  supine(-94, { handL: [94, 124], handR: [102, 126], footL: [136, 144], footR: [140, 146] }),
  supine(-94, { handL: [40, 122], handR: [102, 126], footL: [136, 144], footR: [164, 166], kneeR: 0, toeR: -50 }),
  supine(-94, { handL: [94, 124], handR: [102, 126], footL: [136, 144], footR: [140, 146] }),
  supine(-94, { handL: [94, 124], handR: [42, 126], footL: [162, 164], kneeL: 0, toeL: -50, footR: [140, 146] }),
]
const thrustNeck: Point = [78, 142]
const hipThrust = [0, 1].map((i) => {
  const hip = i === 0 ? along(thrustNeck, -62, -TORSO * LYING) : along(thrustNeck, -92, -TORSO * LYING)
  return s({
    ...floor, hip, torso: i === 0 ? -62 : -92, stretch: LYING, headAngle: -40, headTilt: -18, look: 0.4,
    handL: from(hip, 4, -8), handR: from(hip, 8, -8), elbowL: -1, elbowR: -1,
    footL: [134, 177], footR: [139, 177],
  })
})
const lyingSide = (p: Partial<Pose>) => s({
  ...floor, stretch: 1.25, hip: [110, 170], torso: -66, headAngle: -44, headTilt: -14, look: 0,
  handL: [62, 178], elbowL: -1, handR: [104, 179], elbowR: -1,
  footL: [158, 176], footR: [160, 171], kneeL: 0, kneeR: 0, toeL: 0, toeR: 0, ...p,
})
const legRaise = [lyingSide({}), lyingSide({ footR: [150, 126], toeR: -40 })]
const clam = [
  lyingSide({ footL: [140, 179], footR: [142, 176], kneeL: -0.2, kneeR: -0.3, kneeOut: 0.26 }),
  lyingSide({ footL: [140, 179], footR: [142, 176], kneeL: -0.2, kneeR: -1.5, kneeOut: 0.2 }),
]

const MAT: PosyProp[] = ['mat']

const MOVES = {
  overheadPress: { frames: press, ms: 2400, props: ['dumbbells'] },
  curl: { frames: curl, ms: 2200, props: ['dumbbells'] },
  pullApart: { frames: pullApart, ms: 2200, props: ['bandHands'] },
  reverseFly: { frames: reverseFly, ms: 2400, props: ['dumbbells'] },
  pulldown: { frames: pulldown, ms: 2400, props: ['bandTop'] },
  pallof: { frames: pallof, ms: 2600, props: ['bandSide'] },
  sideBend: { frames: sideBend, ms: 2400, props: ['dumbbellRight'] },
  bandedSquat: { frames: squatFront, ms: 2400, props: ['bandKnees'] },
  sideStep: { frames: sideStep, ms: 3200, props: ['bandAnkles'] },
  legOut: { frames: legOut, ms: 2200, props: ['chair', 'bandAnkles'] },
  jacks: { frames: jacks, ms: 1100, face: 'happy' },
  march: { frames: march, ms: 1400 },
  reach: { frames: reach, ms: 5200, face: 'closed' },
  breathe: { frames: breathe, ms: 6000, props: MAT, face: 'closed' },
  gobletSquat: { frames: squatSide, ms: 2400, props: ['dumbbellChest'], side: true },
  deadlift: { frames: deadlift, ms: 2800, props: ['dumbbells'], side: true },
  row: { frames: row, ms: 2000, props: ['dumbbells'], side: true },
  kickback: { frames: kickback, ms: 2000, props: ['dumbbells'], side: true },
  stepUp: { frames: stepUp, ms: 2200, props: ['box'], side: true },
  wallPush: { frames: wallPush, ms: 2400, props: ['wall'], side: true, mirrored: true },
  inclinePush: { frames: inclinePush, ms: 2400, props: ['table'], side: true, mirrored: true },
  kneePush: { frames: kneePushUp, ms: 2400, props: MAT, side: true, mirrored: true },
  pushUp: { frames: pushUp, ms: 2400, props: MAT, side: true, mirrored: true },
  // Down over about four seconds, then straight back up.
  negativePush: { frames: [pushUp[0], pushUp[1], pushUp[1]], ms: 7000, props: MAT, side: true, mirrored: true },
  plank: { frames: plank, ms: 2400, props: MAT, side: true, mirrored: true },
  taps: { frames: taps, ms: 2400, props: MAT, side: true, mirrored: true },
  donkey: { frames: donkey, ms: 2000, props: MAT, side: true, mirrored: true },
  hydrant: { frames: hydrant, ms: 2000, props: MAT, side: true, mirrored: true },
  birdDog: { frames: birdDog, ms: 5000, props: MAT, side: true, mirrored: true },
  bridge: { frames: bridge, ms: 2400, props: MAT, side: true },
  bridgePulse: { frames: bridgePulse, ms: 1100, props: ['mat', 'bandKnees'], side: true },
  singleBridge: { frames: singleBridge, ms: 2400, props: MAT, side: true },
  bridgeMarch: { frames: bridgeMarch, ms: 3200, props: MAT, side: true },
  deadBug: { frames: deadBug, ms: 5000, props: MAT, side: true },
  hipThrust: { frames: hipThrust, ms: 2400, props: ['bench', 'dumbbellHips'], side: true },
  legRaise: { frames: legRaise, ms: 2200, props: MAT, side: true },
  clam: { frames: clam, ms: 2200, props: ['mat', 'bandKnees'], side: true },
  rest: {
    frames: [
      f({ handL: [84, 131], handR: [126, 124], elbowR: -1 }),
      f({ handL: [84, 131], handR: [114, 88], elbowR: -1, headTilt: -8 }),
      f({ handL: [84, 131], handR: [114, 88], elbowR: -1, headTilt: -8 }),
      f({ handL: [84, 131], handR: [126, 124], elbowR: -1 }),
      f({ hip: [100, 136], handL: [84, 133], handR: [126, 126], elbowR: -1 }),
    ],
    ms: 5000,
    props: ['bottle'],
  },
} satisfies Record<string, PosyMove>

export type PosyMoveName = keyof typeof MOVES
export const posyMove = (name: PosyMoveName): PosyMove => MOVES[name]
export const POSY_MOVE_NAMES = Object.keys(MOVES) as PosyMoveName[]

// --- Moods and one-shot reactions ----------------------------------------------------

export const MOOD_POSE: Record<MascotMood, Pose> = {
  ready: f(),
  strong: f({ handL: [60, 92], handR: [140, 92], elbowL: -1, elbowR: 1, footL: [78, 177], footR: [122, 177] }),
  cozy: f({ ...seated, handL: [72, 152], handR: [128, 152] }),
  calm: f({ handL: [95, 122], handR: [105, 122], footL: [90, 177], footR: [110, 177] }),
  sleepy: f({ ...seated, headTilt: 10, headAngle: 8, handL: [80, 162], handR: [120, 162] }),
  proud: f({ handL: [46, 58], handR: [154, 58], elbowL: -1, elbowR: 1, footL: [78, 177], footR: [122, 177] }),
}

/** Key poses for a reaction. It starts and ends in the mood she was already in. */
export function reactionFrames(reaction: MascotReaction, mood: MascotMood): Pose[] {
  const base = MOOD_POSE[mood]
  const b = (p: Partial<Pose>): Pose => ({ ...base, ...p })
  switch (reaction) {
    case 'wave': {
      const out = b({ handR: [168, 82], elbowR: 1, headTilt: -7 })
      const inn = b({ handR: [152, 62], elbowR: 1, headTilt: -7 })
      return [base, out, inn, out, inn, out, base]
    }
    case 'jump': {
      const crouch = b({ hip: [100, 148], handL: [74, 150], handR: [126, 150], footL: [84, 177], footR: [116, 177] })
      const air = b({ hip: [100, 129], footL: [76, 161], footR: [124, 161], toeL: -20, toeR: 20, handL: [46, 54], handR: [154, 54], elbowL: -1, elbowR: 1 })
      return [base, crouch, air, crouch, base]
    }
    case 'sip': {
      const low = b({ handR: [126, 124], elbowR: -1 })
      const high = b({ handR: [112, base.hip[1] - 46], elbowR: -1, headTilt: -8 })
      return [base, low, high, high, low, base]
    }
    case 'giggle':
      return [base, b({ headTilt: -9 }), b({ headTilt: 9 }), b({ headTilt: -6 }), b({ headTilt: 6 }), base]
    case 'nod': {
      const down = b({ headAngle: base.headAngle, headScale: base.headScale * 0.95, hip: from(base.hip, 0, 2) })
      return [base, down, base, down, base]
    }
  }
}
