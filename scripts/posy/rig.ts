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
const ARM = 23
const LEG = 22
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
  const leg = LEG * (1 + (p.stretch - 1) / 2)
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
