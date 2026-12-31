import { keyScale, parseChord, type Chord, type KeyScale } from './harmony'
import type { PlayAlongSong, SongSection } from './steelyDan'

const BEATS_PER_BAR = 4

export interface ParsedSlot { chord: Chord; scaleKey: string }

/** A section's bars as chord slots, with the scale each one is played over. */
export function parseSection(section: SongSection): ParsedSlot[][] {
  let scaleKey = section.home
  let chord: Chord | null = null
  return section.bars.split('|').map(bar => {
    const slots: ParsedSlot[] = []
    for (const token of bar.trim().split(/\s+/)) {
      if (token.startsWith('@')) {
        scaleKey = token === '@home' ? section.home : token.slice(1)
        continue
      }
      if (token !== '.') chord = parseChord(token)
      if (!chord) throw new Error(`${section.name} starts with a hold`)
      slots.push({ chord, scaleKey })
    }
    if (slots.length === 0) throw new Error(`Empty bar in ${section.name}`)
    return slots
  })
}

export interface ChordEvent {
  start: number
  end: number
  chord: Chord
  scaleKey: string
  sectionIdx: number
  /** 0-based bar within the section. */
  bar: number
}

export interface TimedSection {
  name: string
  start: number
  end: number
  barCount: number
  /** Tempo implied by the timing. Null for open sections, which fit any length. */
  impliedBpm: number | null
}

export interface Timeline {
  sections: TimedSection[]
  events: ChordEvent[]
  scales: Record<string, KeyScale>
}

const barSeconds = (bpm: number) => (60 / bpm) * BEATS_PER_BAR

export function expectedBars(section: SongSection): number {
  return section.open ?? section.bars.split('|').length
}

/** Section starts worked out from tempo and bar counts, before anyone has synced. */
export function estimateStarts(song: PlayAlongSong): number[] {
  let t = 0
  return song.sections.map(section => {
    const start = t
    t += expectedBars(section) * barSeconds(song.bpm)
    return start
  })
}

/**
 * Lays the chart over the recording. Only section starts are timed; bars are
 * spread evenly between them, so tempo drift is corrected at every section.
 */
export function buildTimeline(song: PlayAlongSong, starts: readonly number[]): Timeline {
  if (starts.length !== song.sections.length) throw new Error('One start per section is required')
  const sections: TimedSection[] = []
  const events: ChordEvent[] = []

  song.sections.forEach((section, sectionIdx) => {
    const start = starts[sectionIdx]!
    const end = Math.max(start, starts[sectionIdx + 1] ?? song.duration)
    const pattern = parseSection(section)
    const barCount = section.open
      ? Math.max(1, Math.round((end - start) / barSeconds(song.bpm)))
      : pattern.length
    const barLen = (end - start) / barCount

    for (let bar = 0; bar < barCount; bar++) {
      const slots = pattern[bar % pattern.length]!
      const slotLen = barLen / slots.length
      slots.forEach((slot, i) => {
        const at = start + bar * barLen + i * slotLen
        events.push({ ...slot, start: at, end: at + slotLen, sectionIdx, bar })
      })
    }
    sections.push({
      name: section.name, start, end, barCount,
      impliedBpm: section.open || end === start ? null : (60 * BEATS_PER_BAR) / barLen,
    })
  })

  const scales = Object.fromEntries(
    Object.entries(song.scales).map(([key, s]) => [key, keyScale(s.root, s.scale, s.label)]),
  )
  return { sections, events, scales }
}

/** The event sounding at `time`; the first one before the song starts. */
export function eventIndexAt(timeline: Timeline, time: number): number {
  let lo = 0
  let hi = timeline.events.length - 1
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (timeline.events[mid]!.start <= time) lo = mid
    else hi = mid - 1
  }
  return lo
}

export interface UpcomingChange { scaleKey: string; at: number; bars: number }

/** The next time the scale changes after event `idx`, or null if it never does. */
export function nextScaleChange(
  timeline: Timeline, idx: number, time: number, bpm: number,
): UpcomingChange | null {
  const current = timeline.events[idx]!.scaleKey
  const next = timeline.events.slice(idx + 1).find(e => e.scaleKey !== current)
  if (!next) return null
  return { scaleKey: next.scaleKey, at: next.start, bars: Math.max(0, next.start - time) / barSeconds(bpm) }
}

/** A tapped section whose tempo is this far from the record's was mis-tapped. */
const TEMPO_TOLERANCE = 0.06

export function timingLooksOff(section: TimedSection, bpm: number): boolean {
  return section.impliedBpm !== null && Math.abs(section.impliedBpm / bpm - 1) > TEMPO_TOLERANCE
}
