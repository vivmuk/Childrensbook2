import { NextRequest, NextResponse as R } from 'next/server'
import { balance, visitor } from '@/lib/credits'
import { enabled, fulfill, price, stripe } from '@/lib/checkout'
import { isTester, testingEnabled } from '@/lib/test-access'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const reader = visitor(req)
  return R.json(
    {
      ...(await balance(reader)),
      testing: isTester(req),
      testingEnabled: testingEnabled(),
      canBook: enabled('book'),
      canVideo: enabled('video'),
      bookPrice: process.env.STRIPE_BOOK_PRICE_LABEL,
      videoPrice: process.env.STRIPE_VIDEO_PRICE_LABEL,
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
export async function POST(req: NextRequest) {
  try {
    const reader = visitor(req)
    const { product, session } = await req.json()
    if (session) return R.json({ verified: await fulfill(session, reader) })
    if (isTester(req)) return R.json({ error: 'Testing is active. No purchase needed.' }, { status: 409 })
    if ((product !== 'book' && product !== 'video') || !enabled(product))
      return R.json({ error: 'Checkout is not configured yet.' }, { status: 503 })
    const origin = new URL(process.env.NEXT_PUBLIC_APP_URL!).origin
    const url = origin + (product === 'book' ? '/generate' : '/video-studio')
    const checkout = await stripe().checkout.sessions.create({
      mode: 'payment',
      client_reference_id: reader,
      metadata: { app: 'kinderquill', product },
      line_items: [{ price: price(product), quantity: 1 }],
      success_url: url + '?session={CHECKOUT_SESSION_ID}',
      cancel_url: url + '?cancelled=1',
    })
    return R.json({ url: checkout.url })
  } catch {
    return R.json({ error: 'Could not reach checkout. Try again.' }, { status: 502 })
  }
}
