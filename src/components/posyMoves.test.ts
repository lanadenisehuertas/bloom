import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../data/exercises'
import clips from './posyClips.json'
import { clipFrames, clipUrl, frameAt, posyMoveFor, type PosyClip } from './posyMoves'

const all = Object.keys(clips) as PosyClip[]

describe('Posy clips', () => {
  it('has a picture sheet for every clip', () => {
    expect(all.filter((clip) => !clipUrl(clip))).toEqual([])
  })

  it('acts out every exercise in the library', () => {
    // 'march' is also the fallback, so only the low-impact cardio may use it.
    const marching = EXERCISES.filter((e) => posyMoveFor(e.id) === 'march').map((e) => e.id)
    expect(marching).toEqual(['cardio-circuit-low-impact'])
  })

  it('only ever asks for pictures that exist', () => {
    for (const clip of all) {
      for (let t = 0; t <= 1; t += 0.01) {
        const frame = frameAt(clip, t)
        expect(frame).toBeGreaterThanOrEqual(0)
        expect(frame).toBeLessThan(clipFrames(clip))
      }
    }
  })

  it('goes down and comes back up in a squat', () => {
    expect(frameAt('gobletSquat', 0)).toBe(0)
    expect(frameAt('gobletSquat', 0.5)).toBe(clipFrames('gobletSquat') - 1)
    expect(frameAt('gobletSquat', 1)).toBe(0)
  })
})
