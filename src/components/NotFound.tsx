import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center">
      <span className="badge text-ink text-7xl tabular-nums select-none">404</span>
      <div className="space-y-2">
        <h1 className="text-xl font-bold text-ink">Page not found</h1>
        <p className="text-ink-soft text-sm">This fret doesn&apos;t exist.</p>
      </div>
      <Link
        to="/"
        className="key key-signal px-6 py-2.5"
      >
        Back to home
      </Link>
    </div>
  )
}
