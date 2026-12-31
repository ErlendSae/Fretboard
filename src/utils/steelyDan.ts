/**
 * Full-form charts for playing along with the records.
 *
 * Bar notation: bars are split by "|"; chords inside a bar share it evenly; "."
 * holds the previous chord; "@x" switches to the scale `x` until the next "@"
 * or the end of the section, and "@home" returns to the section's home scale.
 *
 * The rule for "@": stay on the home scale while each chord needs at most one
 * note from outside it. steelyDan.test.ts enforces this in both directions, so
 * a scale that does not fit, or a change that was not needed, fails the tests.
 */
export interface ScaleRef {
  root: string
  /** Must match a `name` in SCALES. */
  scale: string
  label: string
  /** Shown to the player while this scale is on the neck. */
  tip: string
}

export interface SongSection {
  name: string
  /** Key into the song's `scales`. */
  home: string
  bars: string
  /**
   * The pattern repeats for as long as the section lasts (vamps, fades), so the
   * number of bars comes from the timing. The value is the expected bar count.
   */
  open?: number
}

export interface PlayAlongSong {
  id: string
  title: string
  album: string
  year: number
  videoId: string
  /** Length of that video in seconds. */
  duration: number
  bpm: number
  scales: Record<string, ScaleRef>
  sections: readonly SongSection[]
  /** Independent published charts that the chords were compared against. */
  sources: readonly { name: string; url: string }[]
  /** Places where those charts disagree, for the player's ear to settle. */
  disputes: readonly { section: string; text: string }[]
}

const UG = 'https://tabs.ultimate-guitar.com/tab/steely-dan'
const HOOK = 'https://www.hooktheory.com/theorytab/view/steely-dan'

// ── Do It Again ──────────────────────────────────────────────────────────────

const DIA_THEME = 'Cm7 Dm7 | Ebmaj7 Dm7 | Gm7 | . | Cm7 Dm7 | Ebmaj7 Dm7 | Gm7 | .'
const DIA_VERSE = 'Gm7' + ' | .'.repeat(15)

const doItAgain: PlayAlongSong = {
  id: 'do-it-again',
  title: 'Do It Again',
  album: "Can't Buy a Thrill",
  year: 1972,
  videoId: 'yCgHTmv4YU8',
  duration: 357,
  bpm: 124,
  scales: {
    Gm: {
      root: 'G', scale: 'Natural Minor (Aeolian)', label: 'G natural minor',
      tip: 'Fits every chord in the song. On the long Gm7 stretches you can also try E instead of Eb for a Dorian colour, but go back to Eb when the Cm7 arrives.',
    },
  },
  sections: [
    { name: 'Intro',       home: 'Gm', bars: 'Gm7', open: 16 },
    { name: 'Intro theme', home: 'Gm', bars: `${DIA_THEME} | Gm7 | Gm7 D7#9` },
    { name: 'Verse 1',     home: 'Gm', bars: DIA_VERSE },
    { name: 'Chorus 1',    home: 'Gm', bars: DIA_THEME },
    { name: 'Vamp',        home: 'Gm', bars: 'Gm7', open: 4 },
    { name: 'Verse 2',     home: 'Gm', bars: DIA_VERSE },
    { name: 'Chorus 2',    home: 'Gm', bars: DIA_THEME },
    { name: 'Sitar solo',  home: 'Gm', bars: 'Gm7', open: 20 },
    { name: 'Solo theme',  home: 'Gm', bars: DIA_THEME },
    { name: 'Organ solo',  home: 'Gm', bars: 'Gm7', open: 20 },
    { name: 'Organ theme', home: 'Gm', bars: `${DIA_THEME} | Gm7 | Gm7 D7#9` },
    { name: 'Verse 3',     home: 'Gm', bars: DIA_VERSE },
    { name: 'Chorus 3',    home: 'Gm', bars: DIA_THEME },
    { name: 'Outro',       home: 'Gm', bars: 'Gm7', open: 24 },
  ],
  sources: [
    { name: 'Hooktheory', url: `${HOOK}/do-it-again` },
    { name: 'Ultimate Guitar', url: `${UG}/do-it-again-chords-3035016` },
    { name: 'Mike Music Box', url: 'https://www.mikemusicbox.com/tabs/doitagain-sd.html' },
  ],
  disputes: [
    { section: 'Intro theme', text: 'The accent just before the verse is written as D7#9 in some charts and Dm7 in others. If you hear D7#9, F# works on that hit.' },
  ],
}

// ── Kid Charlemagne ──────────────────────────────────────────────────────────

const KID_TURN = 'F6 G | Am G6 | Dm7 . G6 F6 | Em7 Fmaj7 Em7 Dm7'
const KID_VERSE =
  `Am | G6 | F6/9 | @Fmel Bb13 | @home Am | G6 | F6/9 | @Fmel Bb13 | @home ${KID_TURN}`
const KID_CHORUS = 'Dm7 Em7 | Dm7 Em7 | Dm7 Em7 | F7 G7'

const kidCharlemagne: PlayAlongSong = {
  id: 'kid-charlemagne',
  title: 'Kid Charlemagne',
  album: 'The Royal Scam',
  year: 1976,
  videoId: 'b00h8iKaklQ',
  duration: 277,
  bpm: 97,
  scales: {
    Am: {
      root: 'A', scale: 'Natural Minor (Aeolian)', label: 'A natural minor',
      tip: 'Home for almost the whole song. Aim for the 9th of each minor chord, as Larry Carlton does: E over Dm7, B over Am.',
    },
    Cmix: {
      root: 'C', scale: 'Mixolydian', label: 'C Mixolydian',
      tip: 'The C7#9 has both E and Eb. Bending or sliding from Eb up to E is the sound of this riff.',
    },
    Fmel: {
      root: 'F', scale: 'Melodic Minor', label: 'F melodic minor',
      tip: 'Also called Bb Lydian dominant. Only two notes move from A minor: A drops to Ab and B drops to Bb.',
    },
    Em: {
      root: 'E', scale: 'Natural Minor (Aeolian)', label: 'E natural minor',
      tip: 'The solo moves to E minor through the B7. Only one note differs from A minor: F becomes F#.',
    },
  },
  sections: [
    { name: 'Intro',    home: 'Cmix', bars: 'C7#9', open: 4 },
    { name: 'Verse 1',  home: 'Am',   bars: KID_VERSE },
    { name: 'Riff',     home: 'Cmix', bars: 'C7#9', open: 3 },
    { name: 'Verse 2',  home: 'Am',   bars: KID_VERSE },
    { name: 'Chorus 1', home: 'Am',   bars: KID_CHORUS },
    { name: 'Riff 2',   home: 'Cmix', bars: 'C7#9', open: 4 },
    { name: 'Verse 3',  home: 'Am',   bars: KID_VERSE },
    { name: 'Chorus 2', home: 'Am',   bars: KID_CHORUS },
    {
      name: 'Solo', home: 'Am',
      bars: 'Em7b5 A7 | Dm7 F/C | Bm7b5 E7 | Am G6 | Fmaj7 C/E | Dm7 @Em B7 | Em7 | D6 | Cmaj7 | Em7 Bm7/E'
        + ` | @home Am | G6 | F6/9 | @Fmel Bb13 | @home ${KID_TURN}`,
    },
    { name: 'Riff 3',   home: 'Cmix', bars: 'C7#9', open: 4 },
    { name: 'Verse 4',  home: 'Am',   bars: KID_VERSE },
    { name: 'Chorus 3', home: 'Am',   bars: KID_CHORUS },
    { name: 'Outro solo', home: 'Am', bars: 'Fmaj7 | C/E | Dm7 | Cmaj7 Em7', open: 19 },
  ],
  sources: [
    { name: 'Howard Wright', url: 'http://www.hakwright.co.uk/music/tab/kid_charl.shtml' },
    { name: 'London Guitar Academy (solo, bar by bar)', url: 'https://londonguitaracademy.com/kid-charlemagne' },
    { name: 'Ultimate Guitar', url: `${UG}/kid-charlemagne-chords-84141` },
  ],
  disputes: [
    { section: 'Solo', text: 'The third bar is Bm7b5 in two charts and Bdim in another. A minor fits both.' },
  ],
}

// ── Reelin' in the Years ─────────────────────────────────────────────────────

const REEL_LINE = 'D | A/C# | Bm7 | A'
const REEL_VERSE = `${REEL_LINE} | ${REEL_LINE} | Em7 | B/D# | Dm6 | A/C# | ${REEL_LINE}`
const REEL_CHORUS =
  'Gmaj9 | . | A | . | Gmaj9 | . | A | . | Gmaj9 | . | A | . | Gmaj9 | . | F#m7 | .'

const reelinInTheYears: PlayAlongSong = {
  id: 'reelin-in-the-years',
  title: "Reelin' in the Years",
  album: "Can't Buy a Thrill",
  year: 1972,
  videoId: '91XTZ92zs2w',
  duration: 275,
  bpm: 135,
  scales: {
    A: {
      root: 'A', scale: 'Mixolydian', label: 'A Mixolydian',
      tip: 'The same notes as D major, so the shape never moves. A major pentatonic is the core of it; let F# ring over the G chords.',
    },
  },
  sections: [
    { name: 'Intro solo', home: 'A', bars: 'G | A', open: 16 },
    { name: 'Verse 1',    home: 'A', bars: REEL_VERSE },
    { name: 'Chorus 1',   home: 'A', bars: REEL_CHORUS },
    { name: 'Verse 2',    home: 'A', bars: REEL_VERSE },
    { name: 'Chorus 2',   home: 'A', bars: REEL_CHORUS },
    { name: 'Solo',       home: 'A', bars: 'G | A', open: 16 },
    { name: 'Verse 3',    home: 'A', bars: REEL_VERSE },
    { name: 'Chorus 3',   home: 'A', bars: REEL_CHORUS },
    { name: 'Outro solo', home: 'A', bars: 'G | A', open: 27 },
  ],
  sources: [
    { name: 'Hooktheory', url: `${HOOK}/reelin-in-the-years` },
    { name: 'Ultimate Guitar (1)', url: `${UG}/reelin-in-the-years-chords-84147` },
    { name: 'Ultimate Guitar (2)', url: `${UG}/reelin-in-the-years-chords-3059941` },
    { name: 'Desi Serna on the key', url: 'https://www.guitarmusictheory.com/reeling-in-the-years-chords/' },
  ],
  disputes: [
    { section: 'Verse 1', text: 'In the third line, the second chord is B/D#, D#dim, D/F# or Bm/F# depending on the chart. If the D# sounds wrong to you there, play D.' },
  ],
}

// ── Peg ──────────────────────────────────────────────────────────────────────

const PEG_C = 'Cmaj7 Gsus2 | Cmaj7 Gsus2'
const PEG_F = 'Fmaj7 Csus2 | Fmaj7 Csus2'
const PEG_VERSE = `${PEG_C} | ${PEG_C} | ${PEG_F} | ${PEG_C} | Gmaj7 Dsus2 | Fmaj7 Csus2 | ${PEG_C}`
const PEG_RIFF =
  `Gmaj9 | @Bm F#7#9 | @home F6/9 | E7#9 | @Gm Eb6/9 | D7#9 | @home Cmaj7 Gsus2/B | Cmaj7 Gsus2`
const PEG_CHORUS =
  'Cmaj7 Gsus2/B | Am11 E7sus4 | Cmaj7 Gsus2/B | Am11 E7sus4 | Asus2/C# C6/9 | G @Bm F#7 | Bm7 E7#9 | @home Am7 C/D'

const peg: PlayAlongSong = {
  id: 'peg',
  title: 'Peg',
  album: 'Aja',
  year: 1977,
  videoId: 'u_pt3khMRFs',
  duration: 236,
  bpm: 117,
  scales: {
    G: {
      root: 'G', scale: 'Major (Ionian)', label: 'G major',
      tip: 'The verse and solo are a 12-bar blues in G in disguise, so G blues licks work on top. Over the F chords, play F instead of F#.',
    },
    Bm: {
      root: 'B', scale: 'Natural Minor (Aeolian)', label: 'B natural minor',
      tip: 'A brief lean towards B minor. Only one note differs from G major: C becomes C#. A# is the pull in the F#7.',
    },
    Gm: {
      root: 'G', scale: 'Natural Minor (Aeolian)', label: 'G natural minor',
      tip: 'The same root as home, turned minor for two bars: Bb, Eb and F.',
    },
  },
  sections: [
    { name: 'Intro',      home: 'G', bars: PEG_RIFF },
    { name: 'Verse 1',    home: 'G', bars: PEG_VERSE },
    { name: 'Verse 2',    home: 'G', bars: PEG_VERSE },
    { name: 'Chorus 1',   home: 'G', bars: PEG_CHORUS },
    { name: 'Interlude',  home: 'G', bars: `${PEG_C} | F#m7 Bm7 | Em7 Bm7 | Cmaj7 | .` },
    { name: 'Intro riff', home: 'G', bars: PEG_RIFF },
    { name: 'Solo',       home: 'G', bars: PEG_VERSE },
    { name: 'Verse 3',    home: 'G', bars: PEG_VERSE },
    { name: 'Chorus 2',   home: 'G', bars: PEG_CHORUS },
    { name: 'Chorus 3',   home: 'G', bars: PEG_CHORUS },
    { name: 'Chorus 4',   home: 'G', bars: PEG_CHORUS },
    { name: 'Fade',       home: 'G', bars: PEG_CHORUS, open: 13 },
  ],
  sources: [
    { name: 'Hooktheory', url: `${HOOK}/peg` },
    { name: 'Ultimate Guitar (1)', url: `${UG}/peg-chords-5420421` },
    { name: 'Ultimate Guitar (2)', url: `${UG}/peg-chords-84145` },
  ],
  disputes: [
    { section: 'Chorus 1', text: 'One chart has B7(#9#5) where the others have G/B as the second chord. The app follows the majority; if you hear the darker chord, D# is its extra note.' },
  ],
}

export const STEELY_DAN: readonly PlayAlongSong[] =
  [doItAgain, kidCharlemagne, reelinInTheYears, peg]
