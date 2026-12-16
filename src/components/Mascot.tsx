import { useEffect, useState } from 'react'
import type { MascotMood, MascotReaction } from '../domain/mascot'
import bud from '../assets/posy/boot.webp'
import { clipFrames, clipUrl, frameAt, loadPosy, posyReady, reactionClip, type PosyClip, type PosyMoveName } from './posyMoves'
import './mascot.css'

/** Below this size her body turns to mush, so she is shown as a portrait. */
const PORTRAIT_BELOW = 72

/** The newest clip whose sheet has arrived, so a change of clip never leaves a gap. */
function useReadyClip(clip: PosyClip): PosyClip | null {
  const [arrived, setArrived] = useState<PosyClip | null>(null)
  useEffect(() => {
    let current = true
    void loadPosy(clip).then(() => current && setArrived(clip))
    return () => {
      current = false
    }
  }, [clip])
  return posyReady(clip) ? clip : arrived
}

function Sprite({ clip, frame, className }: { clip: PosyClip; frame: number; className?: string }) {
  const count = clipFrames(clip)
  const cols = Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / cols)
  const at = (i: number, n: number) => (n > 1 ? (i / (n - 1)) * 100 : 0)
  return (
    <span
      className={`posy-sprite ${clip === 'portrait' ? 'posy-sprite-portrait' : ''} ${className ?? ''}`}
      style={{
        backgroundImage: `url("${clipUrl(clip)}")`,
        backgroundSize: `${cols * 100}% ${rows * 100}%`,
        backgroundPosition: `${at(frame % cols, cols)}% ${at(Math.floor(frame / cols), rows)}%`,
      }}
    />
  )
}

/** Pictures in a mood sheet: her usual face, eyes shut, laughing. */
const USUAL = 0
const SHUT = 1
const LAUGHING = 2

type MascotProps = {
  mood: MascotMood
  reaction?: MascotReaction | null
  /** An exercise to act out; it replaces the mood's own pose. */
  move?: PosyMoveName
  /** Her petals are still opening. */
  blooming?: boolean
  /** How far through the move, reaction or bloom she is, 0 to 1. */
  phase?: number
  size?: number
  title?: string
  className?: string
}

/** One picture of Posy. `Posy` is the animated version the app uses. */
export function Mascot({ mood, reaction = null, move, blooming, phase = 0, size = 160, title, className }: MascotProps) {
  const portrait = size < PORTRAIT_BELOW && !move
  const clip: PosyClip = portrait ? 'portrait' : blooming ? 'bloom' : reaction ? reactionClip(reaction, mood) : (move ?? `mood-${mood}`)
  const ready = useReadyClip(clip)

  const shown = ready ?? clip
  const isMood = shown.startsWith('mood-')
  const frame = shown !== clip ? 0 : portrait ? 0 : isMood ? (reaction === 'giggle' ? LAUGHING : USUAL) : frameAt(clip, phase)

  return (
    <span
      className={['posy-mascot', className].filter(Boolean).join(' ')}
      style={{ width: size, height: size }}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      data-mood={mood}
      data-reaction={reaction ?? undefined}
      data-move={move}
    >
      {/* The boot picture from index.html stays up until her petals are ready to open. */}
      {!ready && blooming && <img src={bud} alt="" className="posy-sprite" />}
      {ready && (
        <span className="posy-figure">
          <Sprite clip={shown} frame={frame} />
          {isMood && !reaction && (mood === 'ready' || mood === 'strong') && <Sprite clip={shown} frame={SHUT} className="posy-blink" />}
        </span>
      )}
      {mood === 'sleepy' && !move && !portrait && (
        <span className="posy-sleep" style={{ fontSize: size * 0.13 }}>
          <span>z</span>
          <span>z</span>
        </span>
      )}
    </span>
  )
}
