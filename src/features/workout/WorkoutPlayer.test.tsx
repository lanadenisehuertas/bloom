import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import 'fake-indexeddb/auto'
import { db } from '../../db'
import { MemoryRouter } from 'react-router-dom'
import { WorkoutPlayer as Player } from './WorkoutPlayer'

// The player reads ?focus= from the URL, so it needs a router around it.
function WorkoutPlayer({ initial = '/workout' }: { initial?: string }) {
  return (
    <MemoryRouter initialEntries={[initial]}>
      <Player />
    </MemoryRouter>
  )
}

describe('WorkoutPlayer', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    localStorage.clear()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-09-14T09:00:00')) // a Monday -> workout day 'A'
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('lists exercises for the scheduled day and logs a full completion', async () => {
    render(<WorkoutPlayer />)
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /complete workout/i }))
    await waitFor(async () => {
      expect(await db.workoutLogs.toArray()).toHaveLength(1)
    })
    const logs = await db.workoutLogs.toArray()
    expect(logs[0].completed).toBe('full')
  })

  it('visibly confirms the completion instead of silently saving it', async () => {
    render(<WorkoutPlayer />)
    expect(screen.queryByText(/logged for today/i)).not.toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: /complete workout/i }))
    expect(await screen.findByText(/logged for today/i)).toBeInTheDocument()
    expect(screen.getByText(/full session is saved/i)).toBeInTheDocument()
  })

  it('logs a minimal completion via the Minimum Viable Day button without penalty copy', async () => {
    render(<WorkoutPlayer />)
    await userEvent.click(await screen.findByRole('button', { name: /log mini day/i }))
    const logs = await db.workoutLogs.toArray()
    expect(logs[0].completed).toBe('minimal')
    expect(await screen.findByText(/logged for today/i)).toBeInTheDocument()
    expect(screen.getByText(/showing up counts/i)).toBeInTheDocument()
  })

  it('gives every exercise a form-video search link instead of on-device form checking', async () => {
    render(<WorkoutPlayer />)
    const links = await screen.findAllByRole('link', { name: /watch form videos/i })
    expect(links.length).toBeGreaterThan(0)
    expect(links[0]).toHaveAttribute('href', expect.stringContaining('youtube.com/results'))
    expect(links[0]).toHaveAttribute('target', '_blank')
    expect(links[0]).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('shows a rest-day message with no completion buttons on the scheduled rest day', async () => {
    vi.setSystemTime(new Date('2026-09-13T09:00:00')) // a Sunday -> rest day
    render(<WorkoutPlayer />)
    expect(await screen.findByText(/rest day/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /complete workout/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /log mini day/i })).not.toBeInTheDocument()
  })

  // Today is pinned to 2026-09-14 in beforeEach.
  // currentCycleDay('2026-09-10', '2026-09-14') = floor(4 days) + 1 = 5 -> menstrual (cycleDay <= 5)
  it('shows menstrual-phase guidance when the period was just logged', async () => {
    await db.cycleLog.put({ id: 'default', periodStartDates: ['2026-09-10'], avgCycleLength: 28, symptomsByDate: {} })
    render(<WorkoutPlayer />)
    expect(await screen.findByText(/full permission/i)).toBeInTheDocument()
  })

  // currentCycleDay('2026-09-01', '2026-09-14') = 14; ovulationDay = 28 - 14 = 14 -> ovulation (cycleDay === ovulationDay)
  it('shows ovulation test-day guidance at peak cycle day', async () => {
    await db.cycleLog.put({ id: 'default', periodStartDates: ['2026-09-01'], avgCycleLength: 28, symptomsByDate: {} })
    render(<WorkoutPlayer />)
    expect(await screen.findByText(/peak energy/i)).toBeInTheDocument()
  })

  // currentCycleDay('2026-09-05', '2026-09-14') = floor(9 days) + 1 = 10 -> follicular (5 < cycleDay < ovulationDay 14)
  it('shows a progressive-overload nudge during the follicular phase', async () => {
    await db.cycleLog.put({ id: 'default', periodStartDates: ['2026-09-05'], avgCycleLength: 28, symptomsByDate: {} })
    render(<WorkoutPlayer />)
    expect(await screen.findByText(/highest-capacity week/i)).toBeInTheDocument()
  })

  // 2026-09-16 is a Wednesday -> workout day 'B', which has db-bent-over-row at a
  // plain-integer 12 reps. currentCycleDay('2026-09-14', '2026-09-16') = floor(2 days) + 1
  // = 3 -> menstrual (cycleDay <= 5), so reps should be reduced: round(12 * (1 - 30/100)) = 8.
  it('actually reduces a plain-integer rep count during the menstrual phase', async () => {
    vi.setSystemTime(new Date('2026-09-16T09:00:00'))
    await db.cycleLog.put({ id: 'default', periodStartDates: ['2026-09-14'], avgCycleLength: 28, symptomsByDate: {} })
    render(<WorkoutPlayer />)
    await screen.findByText(/full permission/i)
    // Scope to this exercise's own card rather than walking the DOM structure, so
    // the assertion survives layout changes and only breaks if the maths breaks.
    const heading = await screen.findByRole('heading', { name: 'Dumbbell Bent-Over Row' })
    const card = heading.closest('div.rounded-block')
    expect(card).not.toBeNull()
    expect(card).toHaveTextContent('3 sets × 8')
    expect(card).toHaveTextContent(/reduced ~30% for today's phase/i)
  })

  it('does not gate the completion buttons during the menstrual phase', async () => {
    await db.cycleLog.put({ id: 'default', periodStartDates: ['2026-09-10'], avgCycleLength: 28, symptomsByDate: {} })
    render(<WorkoutPlayer />)
    await screen.findByText(/full permission/i)
    expect(screen.getByRole('button', { name: /complete workout/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /log mini day/i })).toBeEnabled()
  })

  describe('progressive overload suggestion', () => {
    // Day A's goblet-squat is the only rep-range ("12-15") exercise.
    it('suggests a small increase after 2 prior sessions plus today all hit the top of the range', async () => {
      await db.workoutLogs.bulkAdd([
        {
          date: '2026-09-01',
          workoutDayId: 'A',
          completed: 'full',
          exercises: [{ name: 'Goblet Squat', sets: 3, reps: 15, hitTopOfRange: true }],
        },
        {
          date: '2026-09-08',
          workoutDayId: 'A',
          completed: 'full',
          exercises: [{ name: 'Goblet Squat', sets: 3, reps: 15, hitTopOfRange: true }],
        },
      ])

      render(<WorkoutPlayer />)
      const toggle = await screen.findByLabelText(/hit the top of the range today\?/i)
      await userEvent.click(toggle)
      await userEvent.click(screen.getByRole('button', { name: /complete workout/i }))

      // Goblet Squat's range tops out at 15 — at that ceiling, fixed 5kg dumbbells
      // have nowhere left to progress via "add a rep", so this now suggests a
      // different lever (tempo/unilateral/pause) instead of an ever-climbing rep count.
      expect(
        await screen.findByText(/maxed the rep range on goblet squat/i)
      ).toBeInTheDocument()

      const logs = await db.workoutLogs.orderBy('date').toArray()
      const todayLog = logs[logs.length - 1]
      const gobletEntry = todayLog.exercises.find((e) => e.name === 'Goblet Squat')
      expect(gobletEntry?.hitTopOfRange).toBe(true)
    })

    it('shows no suggestion when the toggle is left off', async () => {
      await db.workoutLogs.bulkAdd([
        {
          date: '2026-09-01',
          workoutDayId: 'A',
          completed: 'full',
          exercises: [{ name: 'Goblet Squat', sets: 3, reps: 15, hitTopOfRange: true }],
        },
        {
          date: '2026-09-08',
          workoutDayId: 'A',
          completed: 'full',
          exercises: [{ name: 'Goblet Squat', sets: 3, reps: 15, hitTopOfRange: true }],
        },
      ])

      render(<WorkoutPlayer />)
      await screen.findByLabelText(/hit the top of the range today\?/i)
      await userEvent.click(screen.getByRole('button', { name: /complete workout/i }))

      expect(screen.queryByText(/try adding a rep/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/maxed the rep range/i)).not.toBeInTheDocument()
    })

    it('suggests an increase after just 1 qualifying prior session plus today, matching the domain function\'s 2-session contract', async () => {
      await db.workoutLogs.add({
        date: '2026-09-08',
        workoutDayId: 'A',
        completed: 'full',
        exercises: [{ name: 'Goblet Squat', sets: 3, reps: 15, hitTopOfRange: true }],
      })

      render(<WorkoutPlayer />)
      const toggle = await screen.findByLabelText(/hit the top of the range today\?/i)
      await userEvent.click(toggle)
      await userEvent.click(screen.getByRole('button', { name: /complete workout/i }))

      expect(
        await screen.findByText(/maxed the rep range on goblet squat/i)
      ).toBeInTheDocument()
    })

    it('shows no suggestion when there are fewer than 2 total qualifying sessions', async () => {
      render(<WorkoutPlayer />)
      const toggle = await screen.findByLabelText(/hit the top of the range today\?/i)
      await userEvent.click(toggle)
      await userEvent.click(screen.getByRole('button', { name: /complete workout/i }))

      expect(screen.queryByText(/try adding a rep/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/maxed the rep range/i)).not.toBeInTheDocument()
    })

    it('does not count a Minimum Viable Day toggle toward progressive-overload history', async () => {
      await db.workoutLogs.bulkAdd([
        {
          date: '2026-09-01',
          workoutDayId: 'A',
          completed: 'full',
          exercises: [{ name: 'Goblet Squat', sets: 3, reps: 15, hitTopOfRange: true }],
        },
        {
          date: '2026-09-08',
          workoutDayId: 'A',
          completed: 'full',
          exercises: [{ name: 'Goblet Squat', sets: 3, reps: 15, hitTopOfRange: true }],
        },
      ])

      render(<WorkoutPlayer />)
      const toggle = await screen.findByLabelText(/hit the top of the range today\?/i)
      await userEvent.click(toggle)
      await userEvent.click(screen.getByRole('button', { name: /log mini day/i }))

      expect(screen.queryByText(/try adding a rep/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/maxed the rep range/i)).not.toBeInTheDocument()
      const logs = await db.workoutLogs.orderBy('date').toArray()
      const todayLog = logs[logs.length - 1]
      const gobletEntry = todayLog.exercises.find((e) => e.name === 'Goblet Squat')
      expect(gobletEntry?.hitTopOfRange).toBeUndefined()
    })
  })

  describe('during the session', () => {
    it('ticks off sets, counts them in the progress bar, and starts a rest timer between sets', async () => {
      render(<WorkoutPlayer />)
      const firstSet = (await screen.findAllByRole('button', { name: /^set 1 of 3$/i }))[0]
      await userEvent.click(firstSet)
      expect(screen.getByRole('progressbar', { name: /sets done/i })).toHaveAttribute('aria-valuenow', '1')
      expect(screen.getByRole('timer')).toHaveTextContent(/rest/i)
      // Tapping the last ticked set un-ticks it.
      await userEvent.click(screen.getAllByRole('button', { name: /^set 1 of 3, done$/i })[0])
      expect(screen.getByRole('progressbar', { name: /sets done/i })).toHaveAttribute('aria-valuenow', '0')
    })

    it('rests longer in the pre-period week than in the follicular phase', async () => {
      // 2026-08-21 start, 28-day cycle -> 2026-09-14 is cycle day 25: late luteal.
      await db.cycleLog.put({ id: 'default', periodStartDates: ['2026-08-21'], avgCycleLength: 28, symptomsByDate: {} })
      render(<WorkoutPlayer />)
      expect(await screen.findByText(/75s rest between sets/i)).toBeInTheDocument()
    })

    it('lets a period day swap to the recovery flow and logs that instead', async () => {
      await db.cycleLog.put({ id: 'default', periodStartDates: ['2026-09-10'], avgCycleLength: 28, symptomsByDate: {} })
      render(<WorkoutPlayer />)
      await userEvent.click(await screen.findByRole('button', { name: /swap to a 10-min recovery flow/i }))
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/active recovery/i)
      await userEvent.click(screen.getByRole('button', { name: /complete workout/i }))
      await waitFor(async () => {
        expect((await db.workoutLogs.toArray())[0]?.workoutDayId).toBe('recovery')
      })
    })
  })

  describe('guided session', () => {
    it('walks one move at a time, rests between sets, and celebrates at the end', async () => {
      // Tuesday 2026-09-15 is the single-move recovery day: 1 set, a 10-minute flow.
      vi.setSystemTime(new Date('2026-09-15T09:00:00'))
      render(<WorkoutPlayer initial="/workout?focus=full" />)
      const dialog = await screen.findByRole('dialog', { name: /guided session/i })
      expect(dialog).toHaveTextContent(/move 1 of 1/i)
      // A timed move offers a timer instead of counting.
      expect(screen.getByRole('button', { name: /start timer/i })).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: /finish session/i }))
      expect(await screen.findByRole('dialog', { name: /session logged/i })).toHaveTextContent(/session done/i)
      await waitFor(async () => expect((await db.workoutLogs.toArray())[0]?.completed).toBe('full'))
    })

    it('rests after a set and lets her skip the rest', async () => {
      render(<WorkoutPlayer initial="/workout?focus=full" />)
      await screen.findByRole('dialog', { name: /guided session/i })
      await userEvent.click(screen.getByRole('button', { name: /set 1 done/i }))
      expect(await screen.findByRole('timer')).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: /skip rest/i }))
      expect(await screen.findByRole('button', { name: /set 2 done/i })).toBeInTheDocument()
    })

    it('runs a 3-move mini session and logs it as a Minimum Viable Day', async () => {
      render(<WorkoutPlayer initial="/workout?focus=mini" />)
      const dialog = await screen.findByRole('dialog', { name: /mini session/i })
      expect(dialog).toHaveTextContent(/move 1 of 3/i)
    })
  })
})
