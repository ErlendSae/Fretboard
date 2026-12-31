/**
 * Where each section starts in a song's recording, as tapped by the player.
 * Device-local, like the rest of the app's storage.
 */
export interface SongTiming {
  videoId: string
  starts: number[]
  /** The player has played it through and says it sounds right. */
  confirmed: boolean
}

const KEY = 'fretboard.songTimings'

function readAll(): Record<string, unknown> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  } catch {
    return {}
  }
}

/**
 * The saved timing, or null if there is none that fits. Timings belong to one
 * recording and one chart, so a changed video or section list discards them.
 */
export function getSongTiming(songId: string, videoId: string, sectionCount: number): SongTiming | null {
  const t = readAll()[songId] as Partial<SongTiming> | undefined
  if (!t || t.videoId !== videoId || !Array.isArray(t.starts)) return null
  const ok = t.starts.length === sectionCount
    && t.starts.every((s, i) => Number.isFinite(s) && (i === 0 || s > t.starts![i - 1]!))
  return ok ? { videoId, starts: t.starts, confirmed: t.confirmed === true } : null
}

export function saveSongTiming(songId: string, timing: SongTiming | null): void {
  const all = readAll()
  if (timing) all[songId] = timing
  else delete all[songId]
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // Storage full or blocked: the timing still works until the page closes.
  }
}
