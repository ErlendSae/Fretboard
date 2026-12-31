import { CHROMATIC_NOTES, type NoteName } from './notes'
import { SCALES, type ScaleDef } from './scales'

/**
 * Chord and scale spelling for the play-along songs.
 *
 * Unlike the rest of the app, which writes everything in sharps, this keeps the
 * written name of each note ("Bb", not "A#"), because the songs are full of
 * flat-side chords and a chart that says A#13 is unreadable.
 */
export interface SpelledNote {
  /** As written on a chart, e.g. "Eb". */
  name: string
  /** Pitch class, 0 = C. */
  pc: number
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11] as const

function parseNote(name: string): SpelledNote {
  const m = /^([A-G])(#|b)?$/.exec(name)
  if (!m) throw new Error(`Not a note name: "${name}"`)
  const base = LETTER_PC[LETTERS.indexOf(m[1] as (typeof LETTERS)[number])]!
  const shift = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0
  return { name, pc: (base + shift + 12) % 12 }
}

/** The note `steps` letters and `semis` semitones above `root`. */
function above(root: SpelledNote, steps: number, semis: number): SpelledNote {
  const letterIdx = (LETTERS.indexOf(root.name[0] as (typeof LETTERS)[number]) + steps) % 7
  const pc = (root.pc + semis) % 12
  const shift = ((pc - LETTER_PC[letterIdx]! + 18) % 12) - 6
  if (Math.abs(shift) > 1) return { name: CHROMATIC_NOTES[pc]!, pc } // no double accidentals
  return { name: LETTERS[letterIdx]! + (shift === 1 ? '#' : shift === -1 ? 'b' : ''), pc }
}

// Intervals as [letter steps, semitones] above the chord root.
type Interval = readonly [number, number]
const P1: Interval = [0, 0], M2: Interval = [1, 2], m3: Interval = [2, 3], M3: Interval = [2, 4]
const P4: Interval = [3, 5], d5: Interval = [4, 6], P5: Interval = [4, 7]
const M6: Interval = [5, 9], m7: Interval = [6, 10], M7: Interval = [6, 11]

/**
 * Chord suffix → tones. The #9 is spelled as a minor third, which is how it is
 * heard and which keeps it on the same letter as the third it rubs against.
 */
const QUALITIES: Record<string, readonly Interval[]> = {
  '':     [P1, M3, P5],
  m:      [P1, m3, P5],
  '6':    [P1, M3, P5, M6],
  m6:     [P1, m3, P5, M6],
  '6/9':  [P1, M3, P5, M6, M2],
  '7':    [P1, M3, P5, m7],
  m7:     [P1, m3, P5, m7],
  maj7:   [P1, M3, P5, M7],
  maj9:   [P1, M3, P5, M7, M2],
  m7b5:   [P1, m3, d5, m7],
  '7#9':  [P1, M3, P5, m7, m3],
  '13':   [P1, M3, P5, m7, M2, M6],
  m11:    [P1, m3, P5, m7, P4],
  sus2:   [P1, M2, P5],
  '7sus4': [P1, P4, P5, m7],
}

export interface Chord {
  name: string
  tones: readonly SpelledNote[]
}

/** Parses a chart symbol such as "Bb13", "G6", "F6/9" or "Gsus2/B". */
export function parseChord(symbol: string): Chord {
  const m = /^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/.exec(symbol)
  const quality = m && QUALITIES[m[2]!]
  if (!m || !quality) throw new Error(`Unknown chord: "${symbol}"`)
  const root = parseNote(m[1]!)
  const tones = quality.map(([steps, semis]) => above(root, steps, semis))
  if (m[3]) {
    const bass = parseNote(m[3])
    if (!tones.some(t => t.pc === bass.pc)) tones.push(bass)
  }
  return { name: symbol, tones }
}

export interface KeyScale {
  /** e.g. "F melodic minor" */
  label: string
  root: SpelledNote
  def: ScaleDef
  notes: readonly SpelledNote[]
}

/** A seven-note scale from the app's own scale list, spelled for its root. */
export function keyScale(rootName: string, scaleName: string, label: string): KeyScale {
  const def = SCALES.find(s => s.name === scaleName)
  if (!def || def.intervals.length !== 7) throw new Error(`Not a seven-note scale: "${scaleName}"`)
  const root = parseNote(rootName)
  return { label, root, def, notes: def.intervals.map((semis, step) => above(root, step, semis)) }
}

/** Chord tones the scale does not contain. */
export function outsideTones(chord: Chord, scale: KeyScale): SpelledNote[] {
  return chord.tones.filter(t => !scale.notes.some(n => n.pc === t.pc))
}

/**
 * Scale notes an outside tone temporarily replaces: same letter, different
 * accidental, and not itself in the chord. Over F7 in A minor the Eb stands in
 * for E, so E is the one note to avoid.
 */
export function replacedNotes(chord: Chord, scale: KeyScale): SpelledNote[] {
  const outside = outsideTones(chord, scale)
  return scale.notes.filter(n =>
    outside.some(o => o.name[0] === n.name[0]) && !chord.tones.some(t => t.pc === n.pc))
}

/** The app's sharp-only name for a note, used to look it up on the neck. */
export function toNoteName(note: SpelledNote): NoteName {
  return CHROMATIC_NOTES[note.pc]!
}
