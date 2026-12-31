import { SegmentedControl } from './ui'
import { BPM_MIN, BPM_MAX } from '../hooks/useBackingTrack'

/** Tempo presets, as multipliers of the scale's own practice tempo. */
const TEMPO_PRESETS = [
  { value: 'slow',   label: 'Slow',   factor: 0.8  },
  { value: 'normal', label: 'Normal', factor: 1    },
  { value: 'fast',   label: 'Fast',   factor: 1.25 },
] as const

interface BackingTrackPanelProps {
  isPlaying: boolean
  isLoading: boolean
  toggle: () => void
  /** The transport's current tempo. */
  bpm: number
  /** The scale's natural tempo; the three presets are computed from it. */
  baseBpm: number
  setBpm: (next: number) => void
  /** Chord sounding right now, when a progression is playing. */
  currentChordName?: string | null
}

/**
 * The backing-track card: play/stop plus a three-way tempo preset.
 * Rendered in the desktop sidebar (208px) and the mobile bottom sheet.
 */
export default function BackingTrackPanel({
  isPlaying, isLoading, toggle, bpm, baseBpm, setBpm, currentChordName,
}: BackingTrackPanelProps) {
  const bpmFor = (factor: number) =>
    Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(baseBpm * factor)))

  // Derived, never stored. The hook resets bpm when the scale changes, so a
  // stored preset would leave "Fast" lit while the track played at base tempo.
  // null when clamping has collapsed two presets onto the same value.
  const active = TEMPO_PRESETS.find(p => bpmFor(p.factor) === bpm)?.value ?? null

  return (
    <div className="shrink-0 border-t border-plate-line pt-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="label">
              Backing track
            </p>
            {currentChordName && (
              <p
                aria-live="polite"
                className="text-sm font-bold mt-0.5"
              >
                {currentChordName}
              </p>
            )}
          </div>
          <button
            onClick={toggle}
            disabled={isLoading}
            title="Space"
            aria-label={isLoading ? 'Loading backing track' : isPlaying ? 'Stop backing track' : 'Play backing track'}
            aria-pressed={isPlaying}
            className={`key key-signal w-12 h-11 shrink-0 flex items-center justify-center ${isPlaying ? 'key-down' : ''}`}
          >
            <span aria-hidden="true" className="text-[13px] leading-none">
              {isLoading ? '…' : isPlaying ? '◼' : '▶'}
            </span>
          </button>
        </div>

        <SegmentedControl
          options={TEMPO_PRESETS.map(p => ({ value: p.value, label: p.label }))}
          value={active}
          onChange={(next) => {
            const preset = TEMPO_PRESETS.find(p => p.value === next)!
            setBpm(bpmFor(preset.factor))
          }}
          ariaLabel="Tempo"
          fullWidth
          disabled={isLoading}
        />
      </div>
    </div>
  )
}
