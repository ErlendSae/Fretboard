/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    // `colors` replaces Tailwind's palette on purpose: only the materials below
    // exist, so an off-theme colour cannot slip in.
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#ffffff',

      // ── The instrument ────────────────────────────────────────────────────
      body:   { DEFAULT: '#eceee9', deep: '#dfe3dc' }, // pale workbench: the page
      plate:  { DEFAULT: '#fbfbf9', well: '#e8ebe5', line: '#c9cfc8' }, // pickguard: panels
      glass:  { DEFAULT: '#101614', line: '#2c3733', ink: '#eef6f1', soft: '#a3b5ad' }, // display
      ink:    { DEFAULT: '#121715', soft: '#38443f' }, // text on body and plate
      signal: { DEFAULT: '#33685a', deep: '#234a40' }, // the guitar's green, deepened: the one accent

      // ── Status ────────────────────────────────────────────────────────────
      good: { DEFAULT: '#17683f', wash: '#d5ecdd' },
      warn: { DEFAULT: '#7a4b00', wash: '#fbe9bd' },
      bad:  { DEFAULT: '#a3200f', wash: '#f9dcd6' },

      // ── Notes on the neck: four hues that cannot be confused on rosewood ──
      note: {
        root: '#ffffff', scale: '#8fd6bf', chord: '#ffd03b', outside: '#ff6a4d',
        correct: '#63e08f',
      },

      // ── Rosewood neck: used by the fretboard and nothing else ─────────────
      wood: { edge: '#784018', fret: '#c89d5a', bone: '#ead7b8', inlay: '#d4b88a' },
    },
    extend: {
      fontFamily: {
        sans:    ['Archivo', 'Archivo Fallback', 'system-ui', 'sans-serif'],
        display: ['Archivo', 'Archivo Fallback', 'system-ui', 'sans-serif'],
        mono:    ['Archivo', 'Archivo Fallback', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        fadeUp: {
          '0%':   { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        micPulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%':      { opacity: '0.6', transform: 'scale(1.08)' },
        },
      },
      animation: {
        'fade-up':   'fadeUp 0.2s ease-out both',
        'mic-pulse': 'micPulse 1.8s ease-in-out infinite',
      },
    },
  },
}
