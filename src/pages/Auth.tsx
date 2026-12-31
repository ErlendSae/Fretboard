import { useState } from 'react'
import { PrimaryButton } from '../components/ui'
import { supabase } from '../lib/supabase'

type AuthState = 'idle' | 'sending' | 'sent' | 'error'

export default function Auth() {
  const [email, setEmail] = useState('')
  const [authState, setAuthState] = useState<AuthState>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase || !email.trim()) return

    setAuthState('sending')
    setErrorMessage('')

    const { error } = await supabase.auth.signInWithOtp({ email: email.trim() })

    if (error) {
      setAuthState('error')
      setErrorMessage(error.message)
    } else {
      setAuthState('sent')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm plate p-8 space-y-6">

        <div>
          <h1 className="badge text-2xl text-ink mb-1">Sign in</h1>
          <p className="text-sm text-ink-soft">
            Enter your email — we'll send a magic link.
          </p>
        </div>

        {!supabase ? (
          <div className="well px-4 py-3">
            <p className="text-ink text-sm">
              Auth is not configured. Add{' '}
              <code className="font-mono text-ink font-semibold">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono text-ink font-semibold">VITE_SUPABASE_ANON_KEY</code>{' '}
              to your <code className="font-mono text-ink font-semibold">.env</code> file to enable sync.
            </p>
          </div>
        ) : authState === 'sent' ? (
          <div className="bg-good-wash border border-good rounded-lg px-4 py-3 space-y-1">
            <p className="text-good font-semibold text-sm">Check your inbox</p>
            <p className="text-ink-soft text-xs">
              We sent a magic link to <span className="text-ink">{email}</span>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="auth-email"
                className="label"
              >
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
                className="w-full bg-white border border-plate-line text-ink rounded-lg px-3 py-2 text-base placeholder:text-ink-soft"
              />
            </div>

            {authState === 'error' && (
              <div className="bg-bad-wash border border-bad rounded-lg px-3 py-2">
                <p className="text-bad text-xs">{errorMessage || 'Something went wrong. Please try again.'}</p>
              </div>
            )}

            <PrimaryButton
              type="submit"
              disabled={authState === 'sending' || !email.trim()}
              className="w-full justify-center"
            >
              {authState === 'sending' ? 'Sending…' : 'Send link'}
            </PrimaryButton>
          </form>
        )}

      </div>
    </div>
  )
}
