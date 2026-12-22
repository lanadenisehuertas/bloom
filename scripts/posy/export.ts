/** Writes every pose Posy needs as JSON, for render.py to turn into pictures. */
import { writeFileSync } from 'fs'
import { MOOD_POSE, POSY_MOVE_NAMES, posyMove, reactionFrames } from './moves'
import { mixPose, solve, stubby, type Pose } from './rig'

const posed = (p: Pose, anchor = p, held: ('handL' | 'handR')[] = [], keys = [p]) => {
  const q = stubby(p, anchor, held, keys)
  return { ...q, ...solve(q) }
}
const average = (keys: Pose[]) => keys.slice(1).reduce((a, k, i) => mixPose(a, k, 1 / (i + 2)), keys[0])
import type { MascotMood } from '../../src/domain/mascot'

type Face = 'open' | 'happy' | 'closed' | 'sleepy' | 'cheer'
const clips: Record<string, unknown> = {}
const manifest: Record<string, { spans: number; steps: number; pingPong?: true; ms: number }> = {}

function clip(name: string, keys: Pose[], opts: { face: Face; props?: string[]; side?: boolean; mirrored?: boolean; loop: boolean; steps: number; ms: number }) {
  // Two keys just go there and back, so half the pictures are enough.
  const pingPong = opts.loop && keys.length === 2
  const spans = pingPong || !opts.loop ? keys.length - 1 : keys.length
  const frames = []
  for (let s = 0; s < spans; s++) {
    for (let i = 0; i < opts.steps; i++) frames.push(mixPose(keys[s], keys[(s + 1) % keys.length], i / opts.steps))
  }
  frames.push(keys[opts.loop && !pingPong ? 0 : keys.length - 1])
  // Hands pressed on a wall or table stay on it like feet on the floor.
  const held = opts.props?.some((p) => p === 'wall' || p === 'table') ? (['handL', 'handR'] as const) : []
  const anchor = average(keys)
  clips[name] = { ...opts, frames: frames.map((p) => posed(p, anchor, [...held], keys)) }
  manifest[name] = { spans, steps: opts.steps, ...(pingPong && { pingPong }), ms: opts.ms }
}

for (const name of POSY_MOVE_NAMES) {
  const m = posyMove(name)
  clip(name, m.frames, { face: m.face ?? 'open', props: m.props, side: m.side, mirrored: m.mirrored, loop: true, ms: m.ms, steps: m.frames.length === 2 ? 11 : m.frames.length > 4 ? 5 : 6 })
}
const FACE: Record<MascotMood, Face> = { ready: 'open', strong: 'cheer', cozy: 'happy', calm: 'closed', sleepy: 'sleepy', proud: 'happy' }
const moods = Object.keys(MOOD_POSE) as MascotMood[]
for (const mood of moods) {
  const pose = { ...MOOD_POSE[mood] }
  manifest[`mood-${mood}`] = { spans: 1, steps: 2, ms: 1000 }
  clips[`mood-${mood}`] = { loop: false, faces: [FACE[mood], 'closed', 'happy'], frames: [pose, pose, pose].map((p) => posed(p)) }
  clip(`wave-${mood}`, reactionFrames('wave', mood), { face: 'cheer', loop: false, steps: 3, ms: 1800 })
  clip(`sip-${mood}`, reactionFrames('sip', mood), { face: 'open', props: ['bottle'], loop: false, steps: 3, ms: 1900 })
}
for (const mood of ['ready', 'proud'] as const) clip(`jump-${mood}`, reactionFrames('jump', mood), { face: 'happy', loop: false, steps: 4, ms: 1000 })
const ready = posed(MOOD_POSE.ready)
manifest.bloom = { spans: 1, steps: 15, ms: 900 }
manifest.portrait = { spans: 1, steps: 0, ms: 1000 }
clips['bloom'] = { loop: false, face: 'open', bloom: true, frames: Array.from({ length: 16 }, () => ready) }
clips['portrait'] = { loop: false, face: 'open', portrait: true, frames: [ready] }

writeFileSync(process.argv[2], JSON.stringify(clips))
writeFileSync(process.argv[3], JSON.stringify(manifest, null, 1) + '\n')
console.log(Object.values(clips).reduce((n: number, c) => n + (c as { frames: unknown[] }).frames.length, 0), 'frames')
