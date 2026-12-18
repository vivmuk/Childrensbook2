'use client'
import { useState, useEffect } from 'react'
import { CreditCard, ArrowRight } from 'lucide-react'
import TestAccess from './TestAccess'

export async function post(path: string, data: unknown) {
  const res = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const body = await res.json()
  if (!res.ok) throw Error(body.error || 'Please try again.')
  return body
}
type Props = {
  kind: 'book' | 'video'
  busy: boolean
  disabled: boolean
  label: string
  create: (testing: boolean) => void
  save: () => void
}
export default function Purchase({ kind, busy, disabled, label, create, save }: Props) {
  const [credits, set] = useState<number>()
  const [testing, setTesting] = useState(false)
  const [testingEnabled, setTestingEnabled] = useState(false)
  const [price, display] = useState('')
  const [ready, enable] = useState(false)
  const [error, warn] = useState('')
  const [leaving, leave] = useState(false)
  useEffect(() => {
    let mounted = true
    async function refresh() {
      try {
        const session = new URLSearchParams(location.search).get('session')
        if (session) {
          const result = await post('checkout', { session })
          if (!mounted) return
          if (!result.verified) {
            warn('Payment is still pending. Reload before making another purchase.')
            return
          }
          history.replaceState(null, '', location.pathname)
        }
        const b = await fetch('/api/checkout', { cache: 'no-store' })
        if (!b.ok) throw Error()
        const data = await b.json()
        if (mounted) {
          set(data[kind])
          setTesting(data.testing)
          setTestingEnabled(data.testingEnabled)
          display(data[kind + 'Price'] || '')
          enable(kind === 'video' ? data.canVideo : data.canBook)
        }
      } catch {
        if (mounted) warn('Could not check your balance. Reload to try again.')
      }
    }
    refresh()
    return () => {
      mounted = false
    }
  }, [kind])
  async function buy() {
    try {
      leave(true)
      save()
      const data = await post('checkout', { product: kind })
      location.assign(data.url)
    } catch {
      leave(false)
      warn('Could not save your draft or open checkout. Try a smaller upload or reload.')
    }
  }
  return (
    <div aria-live="polite">
      {credits === 0 && !testing ? (
        <>
          <p className="note">
            {kind === 'video' ? 'A 30-second video is a separate purchase.' : 'Your free book has been used.'}{' '}
            {price && 'One ' + kind + ' costs ' + price + '. '}
            {ready ? 'Review the one-time price on Stripe before paying.' : 'Checkout is not set up yet.'}
          </p>
          <button className="gold" disabled={!ready || disabled || leaving} onClick={buy}>
            <CreditCard />
            Buy one {kind}
            {price ? ` · ${price}` : ''}
          </button>
        </>
      ) : (
        <>
          <button
            className="gold"
            disabled={credits === undefined || busy || disabled}
            onClick={() => create(testing)}
          >
            {busy ? (kind === 'book' ? 'Writing your story…' : 'Starting the camera…') : label}
            <ArrowRight />
          </button>
          {credits !== undefined && !testing && (
            <p className="note">
              {credits} {kind}
              {credits !== 1 ? 's' : ''} available in this browser · Uses one {kind}
            </p>
          )}
        </>
      )}
      {testingEnabled && <TestAccess active={testing} onChange={setTesting} />}
      {error && <p className="error">{error}</p>}
    </div>
  )
}
