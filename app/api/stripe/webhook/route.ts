import { NextResponse as R } from 'next/server'
import { stripe, fulfill } from '@/lib/checkout'
export async function POST(req: Request) {
  let event
  try {
    event = stripe().webhooks.constructEvent(
      await req.text(),
      req.headers.get('stripe-signature') || '',
      process.env.STRIPE_WEBHOOK_SECRET!,
    )
  } catch {
    return R.json({ error: 'Invalid signature' }, { status: 400 })
  }
  if (
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.async_payment_succeeded'
  ) {
    const session = event.data.object
    if (
      session.metadata?.app === 'kinderquill' &&
      session.payment_status === 'paid' &&
      !(await fulfill(session.id, undefined, stripe()))
    )
      return R.json({ error: 'Check price configuration' }, { status: 500 })
  }
  return R.json({ received: true })
}
