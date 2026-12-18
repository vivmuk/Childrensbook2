import { NextRequest, NextResponse } from 'next/server'
import { testCookie } from '@/lib/test-access'

const attempts = new Map<string, { count: number; until: number }>()

export async function POST(req: NextRequest) {
  const reply = (error: string, status: number) => NextResponse.json({ error }, { status })
  if (!req.headers.get('content-type')?.startsWith('application/json')) return reply('Expected JSON.', 415)
  const body = await req.json().catch(() => null)
  const logout = body?.logout === true
  const ip =
    req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'local'
  const now = Date.now()
  for (const [id, value] of attempts) if (value.until <= now) attempts.delete(id)
  const rate = attempts.get(ip) ?? { count: 0, until: now + 60000 }
  if (!logout && rate.count >= 6) return reply('Please wait a minute before trying again.', 429)
  const cookie = testCookie(req, body?.password, logout)
  if (!cookie) {
    rate.count++
    attempts.set(ip, rate)
    return reply('That testing password is not valid.', 403)
  }
  if (!logout) attempts.delete(ip)
  const res = NextResponse.json({ testing: !logout }, { headers: { 'Cache-Control': 'no-store' } })
  res.cookies.set(cookie)
  return res
}
