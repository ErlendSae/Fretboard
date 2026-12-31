import type { NoteName } from '../utils/notes'

export type MarkerVariant =
  | 'root'      // root note: white with a black ring
  | 'scale'     // other scale note: surf green
  | 'chord'     // 3rd and 5th of the scale: yellow
  | 'outside'   // chord tone from outside the scale: red with a white ring
  | 'correct'   // quiz: correct answer
  | 'close1'    // 1 semitone off
  | 'close2'    // 2 semitones off
  | 'far'       // 3+ semitones off
  | 'target'    // quiz: revealed correct position

interface NoteMarkerProps {
  note: NoteName
  variant: MarkerVariant
  label?: string
  onClick?: () => void
  size?: number
  /** Renders at reduced opacity — in the key, but not in the chord sounding now. */
  muted?: boolean
}

const VARIANT_CLASSES: Record<MarkerVariant, string> = {
  root:    'bg-note-root ring-[3px] ring-ink',
  scale:   'bg-note-scale',
  chord:   'bg-note-chord',
  outside: 'bg-note-outside ring-2 ring-white',
  correct: 'bg-note-correct ring-2 ring-white',
  close1:  'bg-note-chord',
  close2:  'bg-note-chord',
  far:     'bg-note-outside',
  target:  'bg-note-chord ring-2 ring-white',
}

export default function NoteMarker({ note, label, variant, onClick, size = 28, muted }: NoteMarkerProps) {
  const display = label ?? note
  // Accessible label: include both degree label and note name if showing degrees
  const accessibleLabel = label ? `${label} (${note})` : note
  // transition-all (not just transform) so the opacity fades when the chord moves.
  const baseClasses = `rounded-full flex items-center justify-center transition-all duration-200 text-ink font-bold ${VARIANT_CLASSES[variant]} ${muted ? 'opacity-30' : 'opacity-100'}`

  if (onClick) {
    return (
      <button
        onClick={onClick}
        aria-label={accessibleLabel}
        style={{ width: size, height: size, fontSize: size * 0.44 }}
        className={`${baseClasses} cursor-pointer hover:scale-110 active:scale-95`}
      >
        {display}
      </button>
    )
  }

  return (
    <span
      aria-label={accessibleLabel}
      style={{ width: size, height: size, fontSize: size * 0.44 }}
      className={`${baseClasses} cursor-default select-none`}
    >
      {display}
    </span>
  )
}
