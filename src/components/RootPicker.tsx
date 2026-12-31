import { useRef } from 'react'
import { CHROMATIC_NOTES, type NoteName } from '../utils/notes'

interface RootPickerProps {
  value: NoteName
  onChange: (note: NoteName) => void
  /**
   * 'wrap'  — flex-wrap row (full-width areas, e.g. page controls)
   * 'grid'  — 4-column grid that fills a narrow sidebar (≥176px content width)
   */
  layout?: 'wrap' | 'grid'
}

export default function RootPicker({ value, onChange, layout = 'wrap' }: RootPickerProps) {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([])

  return (
    <div
      role="radiogroup"
      aria-label="Root note"
      className={layout === 'grid' ? 'grid grid-cols-4 gap-1.5' : 'flex flex-wrap gap-2'}
    >
      {CHROMATIC_NOTES.map((note) => {
        const isSelected = value === note
        return (
          <button
            key={note}
            role="radio"
            aria-checked={isSelected}
            ref={(el) => { buttonRefs.current[CHROMATIC_NOTES.indexOf(note)] = el }}
            onClick={() => onChange(note)}
            onKeyDown={(e) => {
              const idx = CHROMATIC_NOTES.indexOf(note)
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault()
                const next = (idx + 1) % CHROMATIC_NOTES.length
                buttonRefs.current[next]?.focus()
                onChange(CHROMATIC_NOTES[next]!)
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault()
                const prev = (idx - 1 + CHROMATIC_NOTES.length) % CHROMATIC_NOTES.length
                buttonRefs.current[prev]?.focus()
                onChange(CHROMATIC_NOTES[prev]!)
              }
            }}
            className={`key flex items-center justify-center text-sm
              ${layout === 'grid' ? 'w-full aspect-square' : 'w-11 h-11'}
              ${isSelected ? 'key-on key-down' : ''}`}
          >
            {note}
          </button>
        )
      })}
    </div>
  )
}
