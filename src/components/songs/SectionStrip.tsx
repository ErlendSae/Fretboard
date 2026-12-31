import type { TimedSection } from '../../utils/songTimeline'

interface SectionStripProps {
  sections: readonly TimedSection[]
  currentIdx: number
  time: number
  /** Marks sections where the scale changes, so they stand out in advance. */
  changing: readonly boolean[]
  onSelect: (idx: number) => void
}

function clock(seconds: number): string {
  const s = Math.floor(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** The whole song, one button per section. Clicking jumps the recording there. */
export default function SectionStrip({ sections, currentIdx, time, changing, onSelect }: SectionStripProps) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Song sections">
      {sections.map((s, i) => {
        const isNow = i === currentIdx
        const progress = isNow && s.end > s.start
          ? Math.min(100, Math.max(0, ((time - s.start) / (s.end - s.start)) * 100))
          : 0
        return (
          <button
            key={s.name}
            onClick={() => onSelect(i)}
            aria-current={isNow ? 'true' : undefined}
            aria-label={`${s.name}, ${clock(s.start)}${changing[i] ? ', scale changes' : ''}`}
            className={`key relative overflow-hidden px-3 pt-1 pb-1.5 text-left ${isNow ? 'key-on key-down' : ''}`}
          >
            <span className="flex items-center gap-1.5 text-[14px] leading-tight">
              {s.name}
              {changing[i] && (
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${isNow ? 'bg-note-scale' : 'bg-signal'}`}
                />
              )}
            </span>
            <span
              aria-hidden="true"
              className={`block text-[12px] font-medium tabular-nums leading-tight ${isNow ? 'text-white' : 'text-ink-soft'}`}
            >
              {clock(s.start)}
            </span>
            <span
              aria-hidden="true"
              className="absolute left-0 bottom-0 h-1 bg-note-chord"
              style={{ width: `${progress}%` }}
            />
          </button>
        )
      })}
    </div>
  )
}
