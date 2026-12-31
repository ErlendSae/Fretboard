import { useCallback, useEffect, useRef, useState } from 'react'

/** The part of the YouTube IFrame API this app uses. */
interface YTPlayer {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  getCurrentTime(): number
  destroy(): void
}

interface YTApi {
  Player: new (el: HTMLElement, opts: {
    host?: string
    videoId: string
    width: string
    height: string
    playerVars: Record<string, string | number>
    events: {
      onReady: () => void
      onStateChange: (e: { data: number }) => void
      onError: (e: { data: number }) => void
    }
  }) => YTPlayer
}

declare global {
  interface Window {
    YT?: YTApi
    onYouTubeIframeAPIReady?: () => void
  }
}

const PLAYING = 1
const BUFFERING = 3
const POLL_MS = 80

let apiPromise: Promise<YTApi> | null = null

/** Loads YouTube's player script once. A failed load can be retried. */
function loadApi(): Promise<YTApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  apiPromise ??= new Promise<YTApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!)
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = () => {
      script.remove()
      apiPromise = null
      reject(new Error('YouTube player failed to load'))
    }
    document.head.appendChild(script)
  })
  return apiPromise
}

/**
 * Embeds a video in `containerRef` and reports where playback is.
 * `videoId` is fixed for the life of the component; key the component by song.
 */
export function useYouTubePlayer(videoId: string) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const playerRef = useRef<YTPlayer | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let created: YTPlayer | null = null
    // The API replaces the element it is given, so hand it one React doesn't own.
    const host = document.createElement('div')
    containerRef.current?.appendChild(host)

    loadApi().then(api => {
      if (cancelled) return
      created = new api.Player(host, {
        host: 'https://www.youtube-nocookie.com',
        videoId,
        width: '100%',
        height: '100%',
        playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
        events: {
          onReady: () => {
            if (cancelled) return
            playerRef.current = created
            setIsReady(true)
          },
          // Buffering counts as playing, so a stall doesn't flip the button.
          onStateChange: e => {
            if (!cancelled) setIsPlaying(e.data === PLAYING || e.data === BUFFERING)
          },
          onError: () => {
            if (!cancelled) setError('YouTube could not play this recording here.')
          },
        },
      })
    }).catch(() => {
      if (!cancelled) setError('Could not reach YouTube. Check your connection and reload the page.')
    })

    const container = containerRef.current
    return () => {
      cancelled = true
      playerRef.current = null
      created?.destroy()
      container?.replaceChildren()
    }
  }, [videoId])

  // Polled while paused too: dragging YouTube's own scrubber moves the time
  // without starting playback. React skips the render when nothing changed.
  useEffect(() => {
    if (!isReady) return
    const id = window.setInterval(() => {
      const player = playerRef.current
      if (player) setTime(player.getCurrentTime())
    }, POLL_MS)
    return () => window.clearInterval(id)
  }, [isReady])

  const play = useCallback(() => playerRef.current?.playVideo(), [])
  const pause = useCallback(() => playerRef.current?.pauseVideo(), [])
  const seek = useCallback((seconds: number) => {
    playerRef.current?.seekTo(seconds, true)
    setTime(seconds)
  }, [])
  /** The exact position now, fresher than the polled `time`. */
  const now = useCallback(() => playerRef.current?.getCurrentTime() ?? 0, [])

  return { containerRef, isReady, isPlaying, time, error, play, pause, seek, now }
}
