import type { MascotReaction } from '../domain/mascot'

const listeners = new Set<(reaction: MascotReaction) => void>()

/** Make every Posy on screen react to something the user just did. */
export function posyReact(reaction: MascotReaction) {
  listeners.forEach((listener) => listener(reaction))
}

export function onPosyReact(listener: (reaction: MascotReaction) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
