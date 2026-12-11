import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import 'fake-indexeddb/auto'
import { db } from '../../db'
import { CycleTracker } from './CycleTracker'
import { ToastProvider } from '../../components/Toast'

function renderTracker() {
  return render(
    <ToastProvider>
      <CycleTracker />
    </ToastProvider>
  )
}
import { formatDate } from '../../lib/localDate'

describe('CycleTracker', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-09-14T09:00:00'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const cell = (date: string) =>
    screen.findByRole('gridcell', { name: new RegExp(`^${formatDate(date, { weekday: true })}(,|$)`) })

  async function logPeriodDay(date: string) {
    await userEvent.click(await cell(date))
    await userEvent.click(screen.getByRole('button', { name: /period started this day/i }))
  }

  const storedDays = async () => (await db.cycleLog.get('default'))?.periodDays ?? []

  it('logs a tapped calendar day as a period day and displays the detected phase', async () => {
    renderTracker()
    await logPeriodDay('2026-09-01')
    // 2026-09-01 -> "today" (09-14) is cycle day 14 of a 28-day default -> ovulation.
    expect(await screen.findByRole('heading', { level: 2, name: /^ovulation$/i })).toBeInTheDocument()
  })

  it('detects a different phase for a different logged period day', async () => {
    renderTracker()
    await logPeriodDay('2026-09-12') // 3 days before pinned "today" -> cycle day 3 -> menstrual
    expect(await screen.findByRole('heading', { level: 2, name: /^menstrual$/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2, name: /^ovulation$/i })).not.toBeInTheDocument()
  })

  it('fills in a 5-day period from the start day', async () => {
    renderTracker()
    await logPeriodDay('2026-09-01')
    await waitFor(async () =>
      expect(await storedDays()).toEqual(['2026-09-01', '2026-09-02', '2026-09-03', '2026-09-04', '2026-09-05'])
    )
    expect(await cell('2026-09-03')).toHaveAccessibleName(/period day/i)
  })

  it('adds a day when the period runs longer, and ends it early when it stops sooner', async () => {
    renderTracker()
    await logPeriodDay('2026-09-01')
    await userEvent.click(await cell('2026-09-06'))
    await userEvent.click(await screen.findByRole('button', { name: /add to period \(it ran longer\)/i }))
    await waitFor(async () => expect(await storedDays()).toHaveLength(6))

    await userEvent.click(await cell('2026-09-03'))
    await userEvent.click(await screen.findByRole('button', { name: /period ended this day/i }))
    await waitFor(async () => expect(await storedDays()).toEqual(['2026-09-01', '2026-09-02', '2026-09-03']))
  })

  it('removes a mis-logged period, with undo', async () => {
    renderTracker()
    await logPeriodDay('2026-09-01')
    await userEvent.click(await cell('2026-09-02'))
    await userEvent.click(await screen.findByRole('button', { name: /remove this whole period/i }))
    await waitFor(async () => expect(await storedDays()).toEqual([]))
    await userEvent.click(await screen.findByRole('button', { name: /undo/i }))
    await waitFor(async () => expect(await storedDays()).toHaveLength(5))
  })

  it('shows the next period as a prediction', async () => {
    renderTracker()
    await logPeriodDay('2026-09-01')
    // 2026-09-01 + 28 days -> predicted to start 2026-09-29 (still September).
    expect(await cell('2026-09-29')).toHaveAccessibleName(/predicted period/i)
  })

  it('records symptoms for the selected day', async () => {
    renderTracker()
    const cramps = await screen.findByRole('button', { name: 'Cramps' })
    expect(cramps).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(cramps)
    await waitFor(() => expect(cramps).toHaveAttribute('aria-pressed', 'true'))

    await userEvent.click(cramps)
    await waitFor(() => expect(cramps).toHaveAttribute('aria-pressed', 'false'))
  })

  it('lets a detected phase be manually overridden, and reverted back to automatic', async () => {
    renderTracker()
    await logPeriodDay('2026-09-01') // -> ovulation, per above
    await screen.findByText(/does this feel right/i)

    const lutealOverride = screen.getByRole('button', { name: 'Luteal' })
    await userEvent.click(lutealOverride)

    expect(await screen.findByRole('heading', { level: 2, name: /^luteal$/i })).toBeInTheDocument()
    await waitFor(() => expect(lutealOverride).toHaveAttribute('aria-pressed', 'true'))

    await userEvent.click(screen.getByRole('button', { name: /back to automatic/i }))
    expect(await screen.findByRole('heading', { level: 2, name: /^ovulation$/i })).toBeInTheDocument()
  })

  it('does not let a future day be logged as a period, since it has not happened yet', async () => {
    renderTracker()
    await userEvent.click(await screen.findByRole('gridcell', { name: new RegExp(`^${formatDate('2026-09-20', { weekday: true })}(,|$)`) }))
    expect(await screen.findByText(/hasn.t happened yet/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /period started this day/i })).not.toBeInTheDocument()
  })
})
