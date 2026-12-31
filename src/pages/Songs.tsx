import { useEffect, useMemo, useState } from 'react'
import { Pause, Play, Repeat } from 'lucide-react'
import Fretboard from '../components/Fretboard'
import FretboardLegend from '../components/FretboardLegend'
import ChordBars from '../components/songs/ChordBars'
import SectionStrip from '../components/songs/SectionStrip'
import SyncPanel from '../components/songs/SyncPanel'
import { GhostButton, PrimaryButton, SecondaryButton } from '../components/ui'
import { useSpacebarToggle } from '../hooks/useSpacebarToggle'
import { useYouTubePlayer } from '../hooks/useYouTubePlayer'
import { getSongTiming, saveSongTiming, type SongTiming } from '../lib/songTimings'
import { outsideTones, replacedNotes, toNoteName } from '../utils/harmony'
import { buildScaleMarkers } from '../utils/scaleMarkers'
import { STEELY_DAN, type PlayAlongSong } from '../utils/steelyDan'
import {
  buildTimeline, estimateStarts, eventIndexAt, nextScaleChange, timingLooksOff,
} from '../utils/songTimeline'

/** How far back Undo jumps, so the missed beat comes round again. */
const UNDO_LEAD_IN = 5
/** Two taps closer than this are one tap that bounced. */
const MIN_TAP_GAP = 0.5

export default function Songs() {
  const [songId, setSongId] = useState(STEELY_DAN[0]!.id)
  const song = STEELY_DAN.find(s => s.id === songId)!

  return (
    <div className="flex-1 min-w-0 px-4 sm:px-6 py-4 sm:py-6 space-y-4 max-w-[1100px]">
      <nav aria-label="Steely Dan songs" className="flex flex-wrap gap-2">
        {STEELY_DAN.map(s => (
          <button
            key={s.id}
            onClick={() => setSongId(s.id)}
            aria-current={s.id === songId ? 'true' : undefined}
            className={`key px-3.5 py-1.5 text-[15px] ${s.id === songId ? 'key-on key-down' : ''}`}
          >
            {s.title}
          </button>
        ))}
      </nav>
      {/* Keyed so each song gets its own player and starts from a clean state. */}
      <SongView key={song.id} song={song} />
    </div>
  )
}

function SongView({ song }: { song: PlayAlongSong }) {
  const { containerRef, isReady, isPlaying, time, error, play, pause, seek, now } =
    useYouTubePlayer(song.videoId)
  const [timing, setTiming] = useState<SongTiming | null>(
    () => getSongTiming(song.id, song.videoId, song.sections.length),
  )
  /** Section starts tapped so far, or null when not syncing. */
  const [tapped, setTapped] = useState<number[] | null>(null)
  const [loopIdx, setLoopIdx] = useState<number | null>(null)

  useSpacebarToggle(() => { if (isPlaying) pause(); else play() })

  const estimated = useMemo(() => estimateStarts(song), [song])
  const starts = useMemo(() => {
    if (!tapped) return timing?.starts ?? estimated
    // While syncing, sections still to come move along with the last tap.
    const last = tapped.length - 1
    const shift = last >= 0 ? tapped[last]! - estimated[last]! : 0
    return estimated.map((t, i) => tapped[i] ?? t + shift)
  }, [tapped, timing, estimated])
  const timeline = useMemo(() => buildTimeline(song, starts), [song, starts])

  const eventIdx = eventIndexAt(timeline, time)
  const event = timeline.events[eventIdx]!
  const section = song.sections[event.sectionIdx]!
  const scale = timeline.scales[event.scaleKey]!
  const next = nextScaleChange(timeline, eventIdx, time, song.bpm)

  // Repeat the looped section. Runs on every time update, so it also catches
  // the end of the video, which would otherwise stop playback.
  const loop = loopIdx === null ? null : timeline.sections[loopIdx]!
  useEffect(() => {
    if (loop && time >= loop.end - 0.05) { seek(loop.start); play() }
  }, [loop, time, seek, play])

  const markers = useMemo(() => {
    const outside = outsideTones(event.chord, scale)
    return buildScaleMarkers({
      root: toNoteName(scale.root),
      scale: scale.def,
      outsideNotes: new Set(outside.map(toNoteName)),
      mutedNotes: new Set(replacedNotes(event.chord, scale).map(toNoteName)),
      noteLabels: new Map([...scale.notes, ...outside].map(n => [toNoteName(n), n.name])),
    })
  }, [event.chord, scale])

  const changing = useMemo(
    () => timeline.sections.map((_, i) =>
      timeline.events.some((e, j) =>
        e.sectionIdx === i && j > 0 && timeline.events[j - 1]!.scaleKey !== e.scaleKey)),
    [timeline],
  )

  const store = (t: SongTiming | null) => { setTiming(t); saveSongTiming(song.id, t) }

  const jumpTo = (idx: number) => {
    seek(timeline.sections[idx]!.start)
    if (loopIdx !== null) setLoopIdx(idx)
  }

  const startSync = () => {
    setLoopIdx(null)
    setTapped([])
    seek(0)
    play()
  }

  const tap = () => {
    if (!tapped) return
    const t = now()
    if (tapped.length > 0 && t < tapped[tapped.length - 1]! + MIN_TAP_GAP) return
    const all = [...tapped, t]
    if (all.length < song.sections.length) { setTapped(all); return }
    store({ videoId: song.videoId, starts: all, confirmed: false })
    setTapped(null)
  }

  const undoTap = () => {
    if (!tapped?.length) return
    seek(Math.max(0, tapped[tapped.length - 1]! - UNDO_LEAD_IN))
    setTapped(tapped.slice(0, -1))
  }

  // The start closest to the playhead is the one a correction is meant for.
  const nearestIdx = starts.reduce(
    (best, s, i) => (Math.abs(s - time) < Math.abs(starts[best]! - time) ? i : best), 0)

  const correctNearest = () => {
    if (!timing) return
    const t = now()
    const before = timing.starts[nearestIdx - 1] ?? -Infinity
    const after = timing.starts[nearestIdx + 1] ?? song.duration
    if (t < before + MIN_TAP_GAP || t > after - MIN_TAP_GAP) return
    store({ ...timing, starts: timing.starts.map((s, i) => (i === nearestIdx ? t : s)), confirmed: false })
  }

  const offTempo = timing && !tapped
    ? timeline.sections.filter(s => timingLooksOff(s, song.bpm))
    : []

  return (
    <div className="space-y-4">
      <header>
        <h1 className="badge text-ink text-[2.25rem] leading-[1.05]">
          {song.title}
        </h1>
        <p className="text-ink-soft text-base mt-1">Steely Dan · {song.album}, {song.year}</p>
      </header>

      <div className="flex flex-col md:flex-row gap-4">
        {/* While syncing, clicks on the video are blocked: they would move
            keyboard focus into YouTube's frame and the T key would go dead. */}
        <div className={`relative w-full md:w-[356px] shrink-0 aspect-video rounded-xl overflow-hidden bg-glass
          ${tapped ? 'pointer-events-none' : ''}`}
        >
          <div ref={containerRef} className="absolute inset-0" />
          {error && (
            <p role="alert" className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-glass-ink bg-glass">
              {error}
            </p>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <dl className="glass grid grid-cols-[4rem_1fr] gap-y-1 items-baseline px-4 py-3">
            <dt className="text-[14px] font-medium text-glass-soft">Now</dt>
            <dd className="text-2xl font-bold">{scale.label}</dd>
            <dt className="text-[14px] font-medium text-glass-soft">Next</dt>
            <dd className="text-base font-medium">
              {next
                ? <>{timeline.scales[next.scaleKey]!.label} <span className="tabular-nums">{barsAway(next.bars)}</span></>
                : 'No more scale changes'}
            </dd>
            <dt className="text-[14px] font-medium text-glass-soft">Chord</dt>
            <dd className="text-2xl font-bold text-note-chord">{event.chord.name}</dd>
          </dl>
          <p className="text-[15px] leading-snug text-ink md:min-h-[2.8em]">{song.scales[event.scaleKey]!.tip}</p>
          <div className="flex flex-wrap items-center gap-2 mt-auto">
            <PrimaryButton size="compact" disabled={!isReady} onClick={isPlaying ? pause : play}>
              <span className="flex items-center gap-2">
                {isPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                {isPlaying ? 'Pause' : 'Play'}
              </span>
            </PrimaryButton>
            <SecondaryButton
              className={loopIdx !== null ? 'key-on key-down' : ''}
              aria-pressed={loopIdx !== null}
              disabled={!isReady || tapped !== null}
              onClick={() => setLoopIdx(loopIdx === null ? event.sectionIdx : null)}
            >
              <span className="flex items-center gap-2">
                <Repeat size={15} aria-hidden="true" />
                {loop ? `Looping ${loop.name}` : `Loop ${section.name}`}
              </span>
            </SecondaryButton>
          </div>
        </div>
      </div>

      {tapped && (
        <SyncPanel
          song={song}
          tapped={tapped}
          onTap={tap}
          onUndo={undoTap}
          onCancel={() => setTapped(null)}
        />
      )}

      <SectionStrip
        sections={timeline.sections}
        currentIdx={event.sectionIdx}
        time={time}
        changing={changing}
        onSelect={tapped ? () => undefined : jumpTo}
      />

      <Fretboard markers={markers} />
      <FretboardLegend rootNote={scale.root.name} chordToneLabel="3rd and 5th of the scale" showOutside />

      <ChordBars
        timeline={timeline}
        sectionIdx={event.sectionIdx}
        currentEvent={event}
        homeKey={section.home}
      />

      {!tapped && (
        <section aria-label="Timing" className="plate p-4 space-y-3">
          {!timing && (
            <>
              <p className="text-[15px]">
                <strong>Estimated timing.</strong>{' '}
                The scales are right, but they can change a few seconds early or late until you sync this song.
                Play it once and press T at the start of each section.
              </p>
              <SecondaryButton disabled={!isReady} onClick={startSync}>Sync this song</SecondaryButton>
            </>
          )}
          {timing && (
            <>
              <p className="text-[15px]">
                <strong className={timing.confirmed ? 'text-good' : ''}>
                  {timing.confirmed ? 'Checked.' : 'Synced.'}
                </strong>{' '}
                {timing.confirmed
                  ? 'You played it through and it sounded right.'
                  : 'Play it through. If a section changes at the wrong moment, correct it below.'}
              </p>
              {offTempo.length > 0 && (
                <p role="status" className="text-[15px] font-semibold text-bad">
                  Check the timing around {offTempo.map(s => s.name).join(', ')}: the length doesn't match the song's tempo.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <SecondaryButton onClick={correctNearest}>{song.sections[nearestIdx]!.name} starts now</SecondaryButton>
                {!timing.confirmed && (
                  <SecondaryButton onClick={() => store({ ...timing, confirmed: true })}>It sounds right</SecondaryButton>
                )}
                <GhostButton onClick={startSync}>Sync again from the start</GhostButton>
              </div>
            </>
          )}
        </section>
      )}

      <section aria-label="About these chords" className="text-[15px] text-ink space-y-2 pb-4">
        {song.disputes.map(d => (
          <p key={d.section}>
            <button
              onClick={() => jumpTo(song.sections.findIndex(s => s.name === d.section))}
              disabled={!isReady || tapped !== null}
              className="font-semibold underline underline-offset-2"
            >
              Use your ear in {d.section}
            </button>
            : {d.text}
          </p>
        ))}
        <p>
          Chords compared across{' '}
          {song.sources.map((s, i) => (
            <span key={s.url}>
              {i > 0 && ', '}
              <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {s.name}
              </a>
            </span>
          ))}.
        </p>
      </section>
    </div>
  )
}

function barsAway(bars: number): string {
  const n = Math.ceil(bars)
  return n <= 1 ? 'in 1 bar' : `in ${n} bars`
}
