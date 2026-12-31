import { useEffect, useRef } from 'react'
import type { PlayAlongSong } from '../../utils/steelyDan'
import { GhostButton, PrimaryButton } from '../ui'

interface SyncPanelProps {
  song: PlayAlongSong
  /** Starts tapped so far. */
  tapped: readonly number[]
  onTap: () => void
  onUndo: () => void
  onCancel: () => void
}

/** Tapping mode: one tap on beat 1 of each section, all the way through. */
export default function SyncPanel({ song, tapped, onTap, onUndo, onCancel }: SyncPanelProps) {
  const next = song.sections[tapped.length]
  const onTapRef = useRef(onTap)
  useEffect(() => { onTapRef.current = onTap }, [onTap])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyT' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      onTapRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <section
      aria-label="Sync with the recording"
      className="plate p-4 space-y-3"
    >
      <p className="text-base">
        Tap on the first beat of <strong>{next?.name}</strong>
        {next && <> (first chord {next.bars.split(/\s+/).find(t => !t.startsWith('@'))})</>}
        <span className="text-ink-soft"> · {tapped.length + 1} of {song.sections.length}</span>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <PrimaryButton onClick={onTap}>{next?.name} starts now (T)</PrimaryButton>
        <GhostButton onClick={onUndo} disabled={tapped.length === 0}>Undo last tap</GhostButton>
        <GhostButton onClick={onCancel}>Cancel</GhostButton>
      </div>
      <p className="text-[13px] text-ink-soft">
        Undo jumps back to a few seconds before the tap you removed.
      </p>
    </section>
  )
}
