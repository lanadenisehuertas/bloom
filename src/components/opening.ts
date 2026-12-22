import { useSyncExternalStore } from 'react'

/** Lets the daily welcome wait for the opening, so its own entrance isn't hidden. */
let playing = false
const listeners = new Set<() => void>()

export function setOpeningPlaying(next: boolean) {
  if (playing === next) return
  playing = next
  listeners.forEach((l) => l())
}

export const useOpeningPlaying = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => playing,
  )
