/**
 * Plays single guitar notes from recordings of a steel-string acoustic
 * (public/samples/guitar, credited there). A note between two recordings uses
 * the nearest one, shifted by at most two semitones.
 */

const SAMPLES: Record<number, string> = {
  40: 'E2', 43: 'G2', 45: 'A2', 47: 'B2', 50: 'D3', 53: 'F3', 55: 'G3',
  59: 'B3', 62: 'D4', 64: 'E4', 67: 'G4', 71: 'B4', 74: 'D5', 77: 'F5',
}
/** The recordings peak around 0.12, far below full scale. */
const SAMPLE_GAIN = 4
const FADE_S = 0.9
const SAMPLED = Object.keys(SAMPLES).map(Number)

let audioCtx: AudioContext | null = null
let output: AudioNode | null = null
const buffers = new Map<number, Promise<AudioBuffer>>()
const ringing = new Map<number, GainNode>()

function getCtx(): { ctx: AudioContext; out: AudioNode } {
  if (!audioCtx || !output) {
    audioCtx = new AudioContext()
    // Several strings can ring at once; this keeps them from clipping.
    const limiter = audioCtx.createDynamicsCompressor()
    limiter.threshold.value = -8
    limiter.ratio.value = 8
    limiter.attack.value = 0.004
    limiter.connect(audioCtx.destination)
    output = limiter
  }
  if (audioCtx.state === 'suspended') void audioCtx.resume()
  return { ctx: audioCtx, out: output }
}

export const nearestSample = (midi: number) =>
  SAMPLED.reduce((best, m) => (Math.abs(m - midi) < Math.abs(best - midi) ? m : best))

function load(ctx: AudioContext, sample: number): Promise<AudioBuffer> {
  let buffer = buffers.get(sample)
  if (!buffer) {
    buffer = fetch(`/samples/guitar/${SAMPLES[sample]}.mp3`)
      .then((r) => {
        if (!r.ok) throw new Error(`Guitar sample ${SAMPLES[sample]}: ${r.status}`)
        return r.arrayBuffer()
      })
      .then((data) => ctx.decodeAudioData(data))
    buffers.set(sample, buffer)
    // A failed download may be retried on the next note.
    buffer.catch(() => buffers.delete(sample))
  }
  return buffer
}

/** Fetches the recordings for these notes, so the first pluck isn't late. */
export function preloadNotes(midis: number[]): void {
  const { ctx } = getCtx()
  for (const midi of midis) load(ctx, nearestSample(midi)).catch(() => {})
}

/**
 * Plucks a note.
 * @param midi MIDI note number (e.g. 40 = E2)
 */
export function playNote(midi: number): void {
  const { ctx, out } = getCtx()
  const sample = nearestSample(midi)
  load(ctx, sample)
    .then((buffer) => {
      const now = ctx.currentTime
      // Plucking a ringing string stops its old note first.
      const old = ringing.get(midi)?.gain
      old?.cancelScheduledValues(now)
      old?.setTargetAtTime(0, now, 0.015)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = 2 ** ((midi - sample) / 12)
      const gain = ctx.createGain()
      gain.gain.value = SAMPLE_GAIN
      // The recordings stop while low notes still ring, so fade the end out.
      const length = buffer.duration / source.playbackRate.value
      gain.gain.setTargetAtTime(0, now + length - FADE_S, FADE_S / 5)
      source.connect(gain).connect(out)
      ringing.set(midi, gain)
      source.onended = () => {
        gain.disconnect()
        if (ringing.get(midi) === gain) ringing.delete(midi)
      }
      source.start(now)
    })
    .catch((e: unknown) => console.warn('Could not play the note.', e))
}
