'use client'
import { useState } from 'react'

export default function TestAccess({
  active,
  onChange,
}: {
  active: boolean
  onChange: (value: boolean) => void
}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function update(password?: string) {
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/test-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(active ? { logout: true } : { password }),
      })
      const data = await res.json()
      if (res.ok) onChange(data.testing)
      else setError(data.error)
    } catch {
      setError('Could not update testing access. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="my-5 text-sm">
      {active ? (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <strong className="text-kq-amber">Testing active · No credits used</strong>
          <button type="button" className="underline" disabled={busy} onClick={() => update()}>
            Exit testing
          </button>
        </div>
      ) : (
        <details>
          <summary className="cursor-pointer font-bold text-kq-amber">Testing password</summary>
          <form
            className="mt-3 flex flex-wrap items-center gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              const password = new FormData(e.currentTarget).get('password')
              e.currentTarget.reset()
              if (typeof password === 'string') update(password)
            }}
          >
            <input
              type="password"
              required
              className="kq-input min-w-0 flex-1"
              name="password"
              autoComplete="off"
              aria-label="Testing password"
              placeholder="Enter password"
            />
            <button type="submit" disabled={busy} className="secondary">
              Unlock
            </button>
          </form>
        </details>
      )}
      {error && (
        <p role="alert" className="mt-2 text-kq-cream">
          {error}
        </p>
      )}
    </div>
  )
}
