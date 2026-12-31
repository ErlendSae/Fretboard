import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Volume2, VolumeX } from 'lucide-react'
import type { GuitarScene } from '../components/landing/guitarScene'
import { playNote, preloadNotes } from '../utils/audio'

/** Each page hangs on one string: the outer two on either side of the neck. */
const PAGES = [
  { to: '/songs',   name: 'Songs',     text: 'Play along with the real record.',  string: 0, midi: 40, side: 'left',  top: 0 },
  { to: '/explore', name: 'Explorer',  text: 'See any scale across the neck.',    string: 1, midi: 45, side: 'left',  top: 1 },
  { to: '/quiz',    name: 'Note Quiz', text: 'Find the note. The mic checks it.', string: 4, midi: 59, side: 'right', top: 0 },
  { to: '/stats',   name: 'Stats',     text: 'See how your practice adds up.',    string: 5, midi: 64, side: 'right', top: 1 },
] as const

const FLY_MS = 620
const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const isWide = () => window.matchMedia('(min-width: 768px)').matches

export default function Landing() {
  const navigate = useNavigate()
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<GuitarScene | null>(null)
  const names = useRef<(HTMLSpanElement | null)[]>([])
  const lines = useRef<(SVGLineElement | null)[]>([])
  const ends = useRef<(SVGCircleElement | null)[]>([])
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ x: number; startX: number; startY: number; moved: boolean } | null>(null)

  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [active, setActive] = useState<number | null>(null)
  const [sound, setSound] = useState(false)
  const [leaving, setLeaving] = useState(false)

  // Ties each name to its string. Runs after every drawn frame, so it writes
  // to the DOM directly instead of going through React.
  const drawLines = useCallback(() => {
    const s = scene.current, box = stage.current?.getBoundingClientRect()
    if (!s || !box) return
    if (svg.current) svg.current.style.opacity = String(s.facing())
    PAGES.forEach((page, i) => {
      const name = names.current[i]?.getBoundingClientRect()
      const line = lines.current[i], end = ends.current[i]
      if (!name || !line || !end) return
      const y = name.top + name.height / 2 - box.top
      const x = s.stringXAt(page.string, y)
      if (x === null) return
      const from = page.side === 'left' ? name.right - box.left + 10 : name.left - box.left - 10
      line.setAttribute('x1', String(from))
      line.setAttribute('x2', String(x))
      line.setAttribute('y1', String(y))
      line.setAttribute('y2', String(y))
      end.setAttribute('cx', String(x))
      end.setAttribute('cy', String(y))
    })
  }, [])

  useEffect(() => {
    let gone = false
    import('../components/landing/guitarScene')
      .then(({ createGuitarScene }) => {
        if (gone || !canvas.current) return null
        return createGuitarScene(canvas.current, {
          insets: () => (isWide() ? { top: 36, bottom: 44 } : { top: 64, bottom: 100 }),
          still: prefersStill(),
          onFrame: drawLines,
        })
      })
      .then((s) => {
        if (!s) return
        if (gone) { s.dispose(); return }
        scene.current = s
        setState('ready')
      })
      .catch((e: unknown) => {
        console.warn('The 3D guitar could not start; showing a picture instead.', e)
        if (!gone) setState('failed')
      })
    return () => {
      gone = true
      scene.current?.dispose()
      scene.current = null
    }
  }, [drawLines])

  /** Lights a page's string and plucks it, so moving across the strings strums them. */
  const point = (i: number | null) => {
    if (i === active || leaving) return
    setActive(i)
    scene.current?.setActive(i === null ? null : PAGES[i].string)
    if (i !== null && sound) playNote(PAGES[i].midi)
  }

  const open = async (i: number) => {
    if (leaving) return
    point(i)
    if (scene.current && !prefersStill()) {
      setLeaving(true)
      await scene.current.flyTo(PAGES[i].string, FLY_MS)
    }
    navigate(PAGES[i].to)
  }

  const pageAt = (e: React.PointerEvent) => {
    const box = stage.current!.getBoundingClientRect()
    const string = scene.current?.stringNear(e.clientX - box.left, e.clientY - box.top) ?? null
    if (string === null) return null
    // The two middle strings belong to whichever page string is closer.
    const i = PAGES.findIndex((p) => p.string === (string === 2 ? 1 : string === 3 ? 4 : string))
    return i < 0 ? null : i
  }

  return (
    <div ref={stage} className="relative flex-1 min-h-[560px] overflow-hidden select-none">
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full touch-none transition-opacity duration-700 ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`}
        style={{ cursor: active !== null ? 'pointer' : 'grab' }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, startX: e.clientX, startY: e.clientY, moved: false }
          if (e.pointerType !== 'mouse') point(pageAt(e))
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d) {
            scene.current?.lean((e.clientX / window.innerWidth) * 2 - 1)
            point(pageAt(e))
            return
          }
          if (!d.moved && Math.abs(e.clientX - d.startX) < 6) return
          if (!d.moved) { d.moved = true; point(null) }
          scene.current?.turn(e.clientX - d.x)
          d.x = e.clientX
        }}
        onPointerUp={(e) => {
          const d = drag.current
          drag.current = null
          scene.current?.release()
          if (!d || d.moved || Math.abs(e.clientY - d.startY) > 10) return
          const i = pageAt(e)
          if (i !== null) void open(i)
        }}
        onPointerCancel={() => { drag.current = null; scene.current?.release(); point(null) }}
        onPointerLeave={() => { if (!drag.current) point(null) }}
      />

      {state === 'failed' && (
        <img
          src="/models/martin.webp"
          alt=""
          className="absolute left-1/2 -translate-x-1/2 top-14 md:top-6 h-[calc(100%-180px)] md:h-[calc(100%-60px)] w-auto max-w-none pointer-events-none"
        />
      )}

      <div className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${leaving ? 'opacity-0' : ''}`}>
        <svg ref={svg} aria-hidden="true" className={`absolute inset-0 w-full h-full ${state === 'ready' ? '' : 'invisible'}`}>
          {PAGES.map((p, i) => (
            <g key={p.to} className={active === i ? 'text-ink' : 'text-ink-soft'}>
              <line ref={(el) => { lines.current[i] = el }} stroke="currentColor" strokeWidth={active === i ? 2 : 1} />
              <circle ref={(el) => { ends.current[i] = el }} r={active === i ? 5 : 3.5} className="fill-note-chord stroke-ink" strokeWidth="1.5" />
            </g>
          ))}
        </svg>

        <header className="absolute top-0 inset-x-0 flex items-center justify-between px-5 md:px-8 pt-4 md:pt-6">
          <h1 className="badge text-[22px]">Bånd</h1>
          <Link to="/auth" className="pointer-events-auto text-[15px] font-semibold px-3 py-2 -mr-3 rounded-lg hover:bg-body-deep">Sign in</Link>
        </header>

        <nav aria-label="Main navigation">
          {PAGES.map((p, i) => (
            <Link
              key={p.to}
              to={p.to}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                e.preventDefault()
                void open(i)
              }}
              onPointerEnter={() => point(i)}
              onPointerLeave={() => point(null)}
              onFocus={() => point(i)}
              onBlur={() => point(null)}
              className={`pointer-events-auto absolute block rounded-lg p-2 md:p-3 md:w-[250px] ${
                p.side === 'left'
                  ? 'right-[calc(50%+58px)] md:right-[calc(50%+min(15vw,210px))] text-right'
                  : 'left-[calc(50%+58px)] md:left-[calc(50%+min(15vw,210px))]'
              } ${p.top === 0 ? 'top-[21%] md:top-[19%]' : 'top-[32%] md:top-[34%]'}`}
            >
              <span
                ref={(el) => { names.current[i] = el }}
                className={`badge inline-block whitespace-nowrap text-[22px] md:text-[clamp(28px,3vw,42px)] leading-[1.1] ${active === i ? 'underline decoration-2 underline-offset-[6px]' : ''}`}
              >
                {p.name}
              </span>
              <span className="hidden md:block mt-1.5 text-[15px] leading-snug text-ink-soft">{p.text}</span>
            </Link>
          ))}
        </nav>

        <div className="absolute bottom-0 inset-x-0 px-5 md:px-8 pb-5 md:pb-8 flex justify-end">
          <button
            type="button"
            aria-pressed={sound}
            onClick={() => {
              if (!sound) {
                preloadNotes(PAGES.map((p) => p.midi))
                playNote(PAGES[0].midi)
              }
              setSound(!sound)
            }}
            className={`key pointer-events-auto shrink-0 flex items-center gap-2 px-3.5 py-2.5 text-sm ${sound ? 'key-on key-down' : ''}`}
          >
            {sound ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
            Sound
          </button>
        </div>
      </div>
    </div>
  )
}
