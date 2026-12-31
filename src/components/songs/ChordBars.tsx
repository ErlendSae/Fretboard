import type { ChordEvent, Timeline } from '../../utils/songTimeline'

interface ChordBarsProps {
  timeline: Timeline
  sectionIdx: number
  currentEvent: ChordEvent
  homeKey: string
}

/** The current section's bars, with stretches on another scale marked. */
export default function ChordBars({ timeline, sectionIdx, currentEvent, homeKey }: ChordBarsProps) {
  const bars: ChordEvent[][] = []
  for (const e of timeline.events) {
    if (e.sectionIdx === sectionIdx) (bars[e.bar] ??= []).push(e)
  }

  return (
    <div className="plate p-3 grid grid-cols-4 lg:grid-cols-8 gap-1.5" role="list" aria-label="Chords in this section">
      {bars.map((slots, i) => {
        const isNow = slots.includes(currentEvent)
        const away = slots.find(s => s.scaleKey !== homeKey)
        const prev = bars[i - 1]?.slice(-1)[0]
        return (
          <div
            key={i}
            role="listitem"
            aria-current={isNow ? 'true' : undefined}
            title={away ? timeline.scales[away.scaleKey]!.label : undefined}
            className={`min-w-0 px-1.5 py-2 rounded-md flex flex-wrap items-center justify-center gap-x-2.5
              ${isNow ? 'bg-ink text-white' : 'bg-plate-well'}
              ${away ? 'shadow-[inset_0_-3px_0_#33685a]' : ''}`}
          >
            {slots.map((slot, j) => {
              const before = j === 0 ? prev : slots[j - 1]
              const held = before?.chord.name === slot.chord.name
              return (
                <span
                  key={j}
                  className={`text-[15px] font-bold leading-tight
                    ${slot === currentEvent ? 'text-note-chord' : ''}`}
                >
                  {held ? '·' : slot.chord.name}
                </span>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
