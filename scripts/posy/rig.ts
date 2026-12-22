/**
 * Posy's skeleton. A pose says where her hips, hands and feet are; the elbows and
 * knees are worked out from that, so limbs keep their length, feet stay planted and
 * any two poses can be blended. Coordinates are in the 200 x 200 drawing; the floor
 * is at y = 186 and a standing ankle at y = 177.
 */
export type Point = [number, number]

export interface Pose {
  hip: Point
  /** Lean of the body in degrees. 0 is upright, 90 points right, -90 points left. */
  torso: number
  /** Direction from neck to head, same scale. */
  headAngle: number
  /** How far the face itself is turned, in degrees. */
  headTilt: number
  headScale: number
  /** -1 looks left, 0 at the viewer, 1 right. */
  look: number
  handL: Point
  handR: Point
  footL: Point
  footR: Point
  /** Which way each joint folds: 1 clockwise, -1 anticlockwise, seen from the body. */
  elbowL: number
  elbowR: number
  kneeL: number
  kneeR: number
  /** Shoe rotation in degrees; 0 is flat on the floor. */
  toeL: number
  toeR: number
  /** Distance of shoulders and hip joints from the centre line; small when side-on. */
  width: number
  handScale: number
  /** How far the knees point at the viewer, in metres. */
  kneeOut: number
  /** 1 when sitting with her legs out in front. */
  sit: number
  /** Lengthens her body for lying moves, where the big head hides so much of it. */
  stretch: number
}

export const TORSO = 27
/** Her arms and legs are stubby: this share of the length the poses were drawn with. */
export const LIMB = 0.55
const ARM = 23 * LIMB
const LEG = 22
/** Lying down, longer legs keep a bridge looking like a bridge. */
const legShare = (p: Pose) => (p.stretch > 1 ? 0.8 : LIMB)
const NECK_TO_FACE = 31

const rad = (deg: number) => (deg * Math.PI) / 180
export const along = (from: Point, deg: number, length: number): Point => [
  from[0] + Math.sin(rad(deg)) * length,
  from[1] - Math.cos(rad(deg)) * length,
]

/** Elbow or knee position for a two-part limb. Past full reach the limb stretches. */
export function joint(a: Point, b: Point, part: number, fold: number): Point {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const distance = Math.hypot(dx, dy)
  if (distance >= part * 2 || distance === 0) return [a[0] + dx / 2, a[1] + dy / 2]
  const angle = Math.atan2(dy, dx) + fold * Math.acos(distance / (2 * part))
  return [a[0] + Math.cos(angle) * part, a[1] + Math.sin(angle) * part]
}

export function solve(p: Pose) {
  const trunk = TORSO * p.stretch
  const leg = LEG * legShare(p) * (1 + (p.stretch - 1) / 2)
  const neck = along(p.hip, p.torso, trunk)
  const shoulder = along(p.hip, p.torso, trunk - 5)
  const side = (from: Point, sign: number, k: number): Point => [
    from[0] + Math.cos(rad(p.torso)) * p.width * k * sign,
    from[1] + Math.sin(rad(p.torso)) * p.width * k * sign,
  ]
  const shoulderL = side(shoulder, -1, 1)
  const shoulderR = side(shoulder, 1, 1)
  const hipL = side(p.hip, -1, 0.75)
  const hipR = side(p.hip, 1, 0.75)
  return {
    neck,
    head: along(neck, p.headAngle, NECK_TO_FACE * p.headScale),
    shoulderL,
    shoulderR,
    hipL,
    hipR,
    elbowL: joint(shoulderL, p.handL, ARM, p.elbowL),
    elbowR: joint(shoulderR, p.handR, ARM, p.elbowR),
    kneeL: joint(hipL, p.footL, leg, p.kneeL),
    kneeR: joint(hipR, p.footR, leg, p.kneeR),
  }
}

export type Joints = ReturnType<typeof solve>

const toward = (root: Point, p: Point, k: number): Point => [root[0] + (p[0] - root[0]) * k, root[1] + (p[1] - root[1]) * k]

/**
 * Shortens a pose drawn for long limbs to her stubby ones. Hands and feet move toward
 * their shoulder or hip, then the whole body drops until whatever held her up (feet,
 * hands on the mat, her back) is back where it was, and planted hands and feet stay put.
 */
type End = 'handL' | 'handR' | 'footL' | 'footR'
function limbRoots(p: Pose): Record<End, Point> {
  const shoulder = along(p.hip, p.torso, TORSO * p.stretch - 5)
  const side = (from: Point, sign: number, k: number): Point => [
    from[0] + Math.cos(rad(p.torso)) * p.width * k * sign,
    from[1] + Math.sin(rad(p.torso)) * p.width * k * sign,
  ]
  return { handL: side(shoulder, -1, 1), handR: side(shoulder, 1, 1), footL: side(p.hip, -1, 0.75), footR: side(p.hip, 1, 0.75) }
}

/**
 * `anchor` is the clip's average pose: a planted or `held` hand or foot is pulled in
 * toward where the body is on average, so it stays put while the body moves over it.
 * `keys` are the clip's key poses; a hand or foot that lifts lets go gradually, so she never snaps.
 */
export function stubby(p: Pose, anchor: Pose = p, held: End[] = [], keys: Pose[] = [p]): Pose {
  const neck = along(p.hip, p.torso, TORSO * p.stretch)
  const roots = limbRoots(p)
  const still = limbRoots(anchor)
  const ends = Object.keys(roots) as End[]
  // What carries her weight: feet on the floor or a step, hands on the mat, her back or seat.
  const ground = (k: End) => Math.max(...keys.map((key) => key[k][1]))
  const planted = ends.filter((k) => ground(k) >= (k.startsWith('foot') ? 150 : 165))
  const lift = (k: End) => Math.max(0, ground(k) - p[k][1])
  const grip = (k: End) => (planted.includes(k) ? Math.max(0, 1 - lift(k) / 14) : 0)
  const short = Object.fromEntries(ends.map((k) => {
    // Raised arms go out to the sides more than up, so short arms still pass beside her big head
    // and not over her face. They reach further when she pushes against a wall or table.
    const raised = Math.max(0, Math.min(1, (neck[1] - p[k][1]) / 40))
    const share = k.startsWith('foot') ? legShare(p) : held.includes(k) ? 0.85 : LIMB
    const q = toward(roots[k], p[k], share)
    const facing = p.width > 5
    if (facing && !k.startsWith('foot') && !held.includes(k)) {
      q[0] += (p[k][0] - roots[k][0]) * 0.4 * raised
      // Hands hanging at her sides stay outside her round belly.
      const out = p[k][0] - p.hip[0]
      if (Math.abs(out) >= 20 && p[k][1] > 140) q[0] = p.hip[0] + Math.sign(out) * Math.max(31, Math.abs(q[0] - p.hip[0]))
    }
    q[0] = mix(q[0], still[k][0] + (p[k][0] - still[k][0]) * share, held.includes(k) ? 1 : grip(k))
    return [k, q]
  })) as Record<End, Point>
  const lowest = Math.min(...planted.map(lift))
  const rests = [...planted.map((k) => p[k][1] - short[k][1] + 3 * (lift(k) - lowest)), ...[p.hip, neck].filter((q) => q[1] >= 160).map(() => 0)]
  const drop = rests.length ? Math.max(0, Math.min(...rests)) : 0
  const down = (q: Point): Point => [q[0], q[1] + drop]
  const out = { ...p, hip: down(p.hip) }
  for (const k of ends) {
    const q = down(short[k])
    out[k] = [q[0], mix(q[1], Math.max(q[1], p[k][1]), grip(k))]
  }
  return out
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  const out = { ...a } as Record<string, number | Point>
  for (const key of Object.keys(a) as (keyof Pose)[]) {
    const from = a[key]
    const to = b[key]
    out[key] = Array.isArray(from)
      ? [mix(from[0], (to as Point)[0], t), mix(from[1], (to as Point)[1], t)]
      : mix(from, to as number, t)
  }
  return out as unknown as Pose
}
