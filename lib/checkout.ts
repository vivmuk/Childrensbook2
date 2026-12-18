import Stripe from 'stripe'
import { grant, type Product } from './credits'
import { isDatabaseConfigured } from './db'

export function price(kind: Product) {
  return kind === 'book' ? process.env.STRIPE_BOOK_PRICE_ID : process.env.STRIPE_VIDEO_PRICE_ID
}
export function enabled(kind: Product) {
  return !!(
    isDatabaseConfigured() &&
    process.env.STRIPE_SECRET_KEY &&
    process.env.STRIPE_WEBHOOK_SECRET &&
    process.env.NEXT_PUBLIC_APP_URL &&
    price(kind) &&
    price('book') !== price('video')
  )
}
export function stripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!)
}
export async function fulfill(id: string, expectedReader?: string, client = stripe()) {
  const session = await client.checkout.sessions.retrieve(id, { expand: ['line_items'] })
  const kind = session.metadata?.product
  const reader = session.client_reference_id
  const lines = session.line_items?.data
  if (
    !reader ||
    (expectedReader && expectedReader !== reader) ||
    session.metadata?.app !== 'kinderquill' ||
    (kind !== 'book' && kind !== 'video') ||
    !enabled(kind) ||
    session.mode !== 'payment' ||
    session.payment_status !== 'paid' ||
    lines?.length !== 1 ||
    lines[0].price?.id !== price(kind) ||
    lines[0].quantity !== 1
  )
    return false
  await grant(reader, kind, session.id)
  return true
}
