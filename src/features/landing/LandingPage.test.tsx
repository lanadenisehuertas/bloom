import 'fake-indexeddb/auto'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AppLayout } from '../../AppLayout'
import { db } from '../../db'
import { lateSample } from './late'
import LandingPage from './LandingPage'
import { CYCLE_DAYS, dayAtProgress, dayPlan, progressAtDay } from './phases'

function openApp() {
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/welcome" element={<p>Landing</p>} />
        <Route path="/" element={<AppLayout />}>
          <Route index element={<p>Today screen</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('who sees the landing page', () => {
  beforeEach(() => db.profile.clear())

  it('sends a visitor with no profile to /welcome', async () => {
    openApp()
    expect(await screen.findByText('Landing')).toBeInTheDocument()
  })

  it('opens Today for someone with a profile', async () => {
    await db.profile.put({
      id: 'default', heightCm: 160, weightKg: 60, age: 27, activityLevel: 'active',
      goalWeightKg: 58, goalDate: '2027-06-01', equipment: [], injuryNotes: '',
    })
    openApp()
    expect(await screen.findByText('Today screen')).toBeInTheDocument()
    expect(screen.queryByText('Landing')).not.toBeInTheDocument()
  })
})

describe('LandingPage', () => {
  beforeEach(() => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>)
  })

  it('points every main button at onboarding', () => {
    const buttons = screen.getAllByRole('link', { name: 'Start my plan' })
    expect(buttons.length).toBeGreaterThan(0)
    buttons.forEach((b) => expect(b).toHaveAttribute('href', '/onboarding'))
  })

  it('changes the plan when a phase is tapped', () => {
    fireEvent.click(screen.getByRole('button', { name: 'Late luteal' }))
    expect(screen.getByTestId('plan-change')).toHaveTextContent('About 15% fewer reps')
    expect(screen.getByRole('slider', { name: 'Cycle day' })).toHaveAttribute('aria-valuenow', '25')
  })

  it('shows the picked move with its sets and cues from the plan', () => {
    const squat = screen.getByRole('button', { name: 'Squat' })
    expect(squat).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Bicep curl' }))
    expect(squat).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('heading', { name: 'Bicep Curl' })).toBeInTheDocument()
    expect(screen.getByText('3 sets of 12')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Posy doing this move: Bicep Curl' })).toBeInTheDocument()
  })

  it('moves the wheel with arrow keys', () => {
    const wheel = screen.getByRole('slider', { name: 'Cycle day' })
    fireEvent.keyDown(wheel, { key: 'End' })
    expect(wheel).toHaveAttribute('aria-valuenow', '28')
    fireEvent.keyDown(wheel, { key: 'ArrowRight' })
    expect(wheel).toHaveAttribute('aria-valuetext', expect.stringContaining('Day 1, Period'))
  })

  it('reads out the phase you point at in the table', () => {
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('Point at any day')
    fireEvent.pointerEnter(screen.getByRole('rowheader', { name: 'Period' }).closest('tr')!)
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('Period. About 30% fewer reps. 75s rest.')
  })

  it('shows everything in its finished state when motion is unavailable', () => {
    expect(document.querySelector('.landing')).not.toHaveAttribute('data-motion')
  })

  it('fills the sample calendar from one tap', () => {
    const calendar = screen.getByRole('group', { name: 'Sample calendar' })
    fireEvent.click(calendar.querySelectorAll('button')[3])
    expect(calendar.querySelectorAll('[aria-label$=", Period"]').length).toBeGreaterThanOrEqual(5)
    expect(calendar.querySelectorAll('[aria-label$=", Ovulation"]').length).toBeGreaterThanOrEqual(1)
  })

  it('waits for a late period, then learns from it', () => {
    const slider = screen.getByRole('slider', { name: 'Days late' })
    fireEvent.change(slider, { target: { value: '6' } })
    expect(slider).toHaveAttribute('aria-valuetext', '6 days late')
    expect(screen.getByText(/expected 6 days ago/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'It started today' }))
    expect(screen.getAllByText(/this cycle was 34 days. It now plans for about 30 days, not 28/).length).toBeGreaterThan(0)
  })

  it('adds up the food you tap with the app’s numbers', () => {
    expect(screen.getByText('3 on your plate: 43 grams of protein, 682 calories')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Chicken adobo/ }))
    expect(screen.getByText('4 on your plate: 73 grams of protein, 949 calories')).toBeInTheDocument()
  })

  it('writes the grocery list for the meals you pick', () => {
    expect(screen.queryByText('Mung beans (monggo)')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ginisang monggo' }))
    expect(screen.getByText('Mung beans (monggo)')).toBeInTheDocument()
  })
})

describe('late period', () => {
  it('is called late after 3 days, and the guess always starts tomorrow', () => {
    expect([0, 3, 4, 10].map((d) => lateSample(d, false).forecast.isLate)).toEqual([false, false, true, true])
    expect([0, 4, 10].map((d) => lateSample(d, false).phase)).toEqual(['luteal', 'luteal', 'luteal'])
    expect([0, 4, 10].map((d) => Math.round(lateSample(d, true).average))).toEqual([28, 29, 31])
  })
})

describe('phase numbers', () => {
  it('match what the app does', () => {
    expect([3, 9, 14, 18, 25].map((d) => [dayPlan(d).repShare, dayPlan(d).restSeconds])).toEqual([
      [70, 75], [100, 45], [100, 60], [100, 60], [85, 75],
    ])
  })

  it('maps every day to a scroll position and back', () => {
    for (let d = 1; d <= CYCLE_DAYS; d++) expect(dayAtProgress(progressAtDay(d))).toBe(d)
  })
})
