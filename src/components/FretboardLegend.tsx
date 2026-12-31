import { LegendDot } from './ui'

interface FretboardLegendProps {
  /** When given, the root swatch reads "Root (C)" instead of just "Root". */
  rootNote?: string
  /**
   * Adds the red swatch. Only worth showing on songs that borrow a chord from
   * outside the key — otherwise the neck never renders one.
   */
  showOutside?: boolean
  /** What the gold notes are. On the Songs page they belong to the scale, not the current chord. */
  chordToneLabel?: string
}

/** Explains the marker colours below the neck. */
export default function FretboardLegend({ rootNote, showOutside, chordToneLabel = 'Chord tone' }: FretboardLegendProps) {
  return (
    <div className="flex items-center gap-5 flex-wrap">
      <LegendDot
        color="bg-note-root"
        label={rootNote ? `Root (${rootNote})` : 'Root'}
      />
      <LegendDot color="bg-note-chord" label={chordToneLabel} />
      <LegendDot color="bg-note-scale" label="Scale tone" />
      {showOutside && (
        <LegendDot
          color="bg-note-outside"
          label="Outside the scale: this chord only"
        />
      )}
    </div>
  )
}
