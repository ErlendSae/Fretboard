import { describe, expect, it } from 'vitest'
import { keyScale, outsideTones, parseChord, replacedNotes } from './harmony'
import { STEELY_DAN } from './steelyDan'
import {
  buildTimeline, estimateStarts, eventIndexAt, expectedBars, nextScaleChange, parseSection, timingLooksOff,
} from './songTimeline'

const names = (ns: readonly { name: string }[]) => ns.map(n => n.name)

describe('spelling', () => {
  it.each([
    ['Bb13', ['Bb', 'D', 'F', 'Ab', 'C', 'G']],
    ['F6/9', ['F', 'A', 'C', 'D', 'G']],
    ['C7#9', ['C', 'E', 'G', 'Bb', 'Eb']],
    ['F#7#9', ['F#', 'A#', 'C#', 'E', 'A']],
    ['Em7b5', ['E', 'G', 'Bb', 'D']],
    ['Gsus2/B', ['G', 'A', 'D', 'B']],
    ['C/D', ['C', 'E', 'G', 'D']],
    ['Dm6', ['D', 'F', 'A', 'B']],
    ['E7sus4', ['E', 'A', 'B', 'D']],
  ])('%s', (symbol, tones) => expect(names(parseChord(symbol).tones)).toEqual(tones))

  it('rejects chords it does not know', () => expect(() => parseChord('Cwat')).toThrow())

  it('spells scales with one letter each', () => {
    expect(names(keyScale('F', 'Melodic Minor', '').notes)).toEqual(['F', 'G', 'Ab', 'Bb', 'C', 'D', 'E'])
    expect(names(keyScale('G', 'Natural Minor (Aeolian)', '').notes)).toEqual(['G', 'A', 'Bb', 'C', 'D', 'Eb', 'F'])
  })

  it('dims only the note the outside one replaces', () => {
    const am = keyScale('A', 'Natural Minor (Aeolian)', '')
    expect(names(replacedNotes(parseChord('F7'), am))).toEqual(['E'])
    expect(names(replacedNotes(parseChord('Em7b5'), am))).toEqual(['B'])
    // E is in the C7#9 chord, so its neighbour Eb must not dim it.
    expect(replacedNotes(parseChord('C7#9'), keyScale('C', 'Mixolydian', ''))).toEqual([])
  })
})

describe.each(STEELY_DAN.map(s => [s.title, s] as const))('%s', (_title, song) => {
  const scale = (key: string) => {
    const s = song.scales[key]
    if (!s) throw new Error(`No scale "${key}"`)
    return keyScale(s.root, s.scale, s.label)
  }
  const sections = song.sections.map(s => ({ ...s, slots: parseSection(s).flat() }))

  it('fits every chord: at most one note outside the scale shown', () => {
    for (const s of sections) for (const { chord, scaleKey } of s.slots) {
      const out = names(outsideTones(chord, scale(scaleKey)))
      expect(out.length, `${s.name}: ${chord.name} over ${scaleKey} needs ${out}`).toBeLessThanOrEqual(1)
    }
  })

  it('leaves the home scale only when one extra note is not enough', () => {
    for (const s of sections) s.slots.forEach(({ chord, scaleKey }, i) => {
      if (scaleKey === s.home) return
      const homeOut = outsideTones(chord, scale(s.home)).length
      const here = `${s.name}: ${chord.name} over ${scaleKey}`
      if (s.slots[i - 1]?.scaleKey !== scaleKey) expect(homeOut, here).toBeGreaterThan(1)
      expect(outsideTones(chord, scale(scaleKey)).length, here).toBeLessThanOrEqual(homeOut)
    })
  })

  it('changes home between sections only when the old home would not fit', () => {
    for (let i = 1; i < sections.length; i++) {
      const [prev, cur] = [sections[i - 1]!, sections[i]!]
      if (prev.home === cur.home) continue
      // A return to an earlier home is fine; a new one has to be forced.
      const returning = sections.slice(0, i - 1).some(s => s.home === cur.home)
      const worst = (home: string, slots: typeof cur.slots) =>
        Math.max(...slots.map(x => outsideTones(x.chord, scale(home)).length))
      expect(returning || worst(prev.home, cur.slots) > 1 || worst(cur.home, prev.slots) > 1,
        `${prev.name} → ${cur.name}`).toBe(true)
    }
  })

  it('has at least two sources, and disputes that point at real sections', () => {
    expect(new Set(song.sources.map(s => s.url)).size).toBeGreaterThanOrEqual(2)
    for (const d of song.disputes) expect(song.sections.map(s => s.name)).toContain(d.section)
  })

  it('has unique section names and only uses scales it needs', () => {
    expect(new Set(song.sections.map(s => s.name)).size).toBe(song.sections.length)
    const used = new Set(sections.flatMap(s => s.slots.map(x => x.scaleKey)))
    expect([...used].sort()).toEqual(Object.keys(song.scales).sort())
  })

  it('has a bar count that adds up to the length of the recording', () => {
    const bars = song.sections.reduce((n, s) => n + expectedBars(s), 0)
    expect(Math.abs((bars * 240) / song.bpm / song.duration - 1)).toBeLessThan(0.03)
  })

  it('covers the recording without gaps', () => {
    const { events } = buildTimeline(song, estimateStarts(song))
    expect(events[0]!.start).toBe(0)
    events.slice(1).forEach((e, i) => expect(e.start).toBeCloseTo(events[i]!.end, 6))
    expect(events[events.length - 1]!.end).toBeCloseTo(song.duration, 6)
  })
})

describe('timeline', () => {
  const kid = STEELY_DAN.find(s => s.id === 'kid-charlemagne')!
  const starts = estimateStarts(kid)
  const timeline = buildTimeline(kid, starts)
  const solo = kid.sections.findIndex(s => s.name === 'Solo')
  const bar = 240 / kid.bpm

  it('follows the published analysis of the solo', () => {
    const at = (barNo: number, beat = 0) => {
      const e = timeline.events[eventIndexAt(timeline, starts[solo]! + (barNo + beat / 4) * bar + 0.01)]!
      return [e.chord.name, e.scaleKey]
    }
    expect(at(1)).toEqual(['Dm7', 'Am'])
    expect(at(5, 2)).toEqual(['B7', 'Em'])
    expect(at(6)).toEqual(['Em7', 'Em'])
    expect(at(10)).toEqual(['Am', 'Am'])
    expect(at(13)).toEqual(['Bb13', 'Fmel'])
    expect(at(14)).toEqual(['F6', 'Am'])
  })

  it('announces the next change', () => {
    const t = starts[solo]! + 3.5 * bar
    const next = nextScaleChange(timeline, eventIndexAt(timeline, t), t, kid.bpm)!
    expect(next.scaleKey).toBe('Em')
    expect(next.bars).toBeCloseTo(2, 2)
  })

  it('flags a section tapped two bars late', () => {
    const tapped = [...starts]
    tapped[2] = tapped[2]! + 2 * bar
    expect(timingLooksOff(buildTimeline(kid, tapped).sections[1]!, kid.bpm)).toBe(true)
    expect(timingLooksOff(timeline.sections[1]!, kid.bpm)).toBe(false)
  })
})
