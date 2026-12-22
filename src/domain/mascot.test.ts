import { describe, expect, it } from 'vitest'
import { mascotLine, mascotMood, type MascotContext } from './mascot'

const base: MascotContext = { completedToday: null, isRestDay: false, phase: null, hour: 10 }

describe('mascotMood', () => {
  it('is ready by default, including for people who do not track a cycle', () => {
    expect(mascotMood(base)).toBe('ready')
  })

  it('follows the cycle phase', () => {
    expect(mascotMood({ ...base, phase: 'menstrual' })).toBe('cozy')
    expect(mascotMood({ ...base, phase: 'follicular' })).toBe('ready')
    expect(mascotMood({ ...base, phase: 'ovulation' })).toBe('strong')
    expect(mascotMood({ ...base, phase: 'luteal' })).toBe('calm')
  })

  it('puts a logged session, full or mini, above phase, rest day and time', () => {
    for (const completedToday of ['full', 'minimal'] as const) {
      expect(mascotMood({ completedToday, isRestDay: true, phase: 'menstrual', hour: 23 })).toBe('proud')
    }
  })

  it('gets sleepy from 21:00 until 06:00', () => {
    expect(mascotMood({ ...base, hour: 20 })).toBe('ready')
    expect(mascotMood({ ...base, hour: 21 })).toBe('sleepy')
    expect(mascotMood({ ...base, hour: 5 })).toBe('sleepy')
    expect(mascotMood({ ...base, hour: 6 })).toBe('ready')
  })
})

describe('mascotLine', () => {
  it('suggests the short session on a period day, even late at night', () => {
    expect(mascotLine({ ...base, phase: 'menstrual', hour: 23 })).toMatch(/10-minute/)
  })

  it('does not pitch a workout on a rest day or after a logged session', () => {
    expect(mascotLine({ ...base, isRestDay: true })).toMatch(/rest day/i)
    expect(mascotLine({ ...base, completedToday: 'full' })).toMatch(/did the whole thing/i)
  })
})
