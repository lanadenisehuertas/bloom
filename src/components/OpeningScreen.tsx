import { useCallback, useEffect, useState } from 'react'
import { Posy } from './Posy'
import { setOpeningPlaying } from './opening'
import { prefersStill } from './usePosyClock'

const SEEN_KEY = 'bloom-opened'
/** Petals open (0.85s), then a wave. Short, because she sees it on every launch. */
const OPENING_MS = 1900
const LEAVE_MS = 220

function firstOpenThisLaunch(): boolean {
  try {
    return sessionStorage.getItem(SEEN_KEY) == null && !prefersStill()
  } catch {
    return false
  }
}

/** Same position as the boot picture in index.html, so one becomes the other. */
const STAGE = 'fixed inset-0 flex flex-col items-center justify-center bg-cream text-ink-900'

/**
 * Plays once per launch over the app while it loads underneath: Posy's petals open
 * and she waves. Tap anywhere to skip.
 */
export function OpeningScreen() {
  const [stage, setStage] = useState<'playing' | 'leaving' | 'done'>(() => (firstOpenThisLaunch() ? 'playing' : 'done'))

  const leave = useCallback(() => setStage((s) => (s === 'playing' ? 'leaving' : s)), [])

  useEffect(() => {
    setOpeningPlaying(stage !== 'done')
    if (stage === 'done') return
    try {
      sessionStorage.setItem(SEEN_KEY, '1')
    } catch {
      // Private mode: it plays again on the next reload.
    }
    const id = setTimeout(() => (stage === 'playing' ? leave() : setStage('done')), stage === 'playing' ? OPENING_MS : LEAVE_MS)
    return () => clearTimeout(id)
  }, [stage, leave])

  if (stage === 'done') return null
  return (
    <div aria-hidden="true" onClick={leave} className={`${STAGE} z-[90] ${stage === 'leaving' ? 'takeover-out' : ''}`}>
      <Posy mood="ready" bloom size={240} greet="wave" />
      <p className="mt-2 font-display text-[44px] font-extrabold leading-none tracking-tight">Bloom</p>
    </div>
  )
}

/** Shown if her data takes a moment: Posy marches on the spot. */
export function LoadingScreen() {
  return (
    <div role="status" className={STAGE}>
      <Posy mood="ready" move="march" size={240} />
      <p className="mt-2 font-display text-[44px] font-extrabold leading-none tracking-tight" aria-hidden="true">Bloom</p>
      <span className="sr-only">Loading Bloom</span>
    </div>
  )
}
