import { createHmac, timingSafeEqual } from 'node:crypto'
import type { NextRequest } from 'next/server'
import { visitor } from './credits'

const COOKIE = 'kq_testing'
const lifetime = 7 * 24 * 60 * 60

function secret() {
  const value = process.env.KQ_TEST_PASSWORD?.trim()
  return value && value.length >= 12 ? value : undefined
}

function matches(value: string, expected: string) {
  const bytes = Buffer.from(value)
  const target = Buffer.from(expected)
  return bytes.length === target.length && timingSafeEqual(bytes, target)
}

function signature(key: string, req: NextRequest, expiry: string) {
  return createHmac('sha256', key)
    .update('kq-test-v1:' + visitor(req) + ':' + expiry)
    .digest('base64url')
}

export function testingEnabled() {
  return !!secret()
}

export function isTester(req: NextRequest) {
  const key = secret()
  const token = req.cookies.get(COOKIE)?.value || ''
  if (!key || !/^\d{13}\.[\w-]{43}$/.test(token)) return false
  const [expiry, mac] = token.split('.')
  return Number(expiry) > Date.now() && matches(mac, signature(key, req, expiry))
}

export function testCookie(req: NextRequest, password: unknown, logout = false) {
  const key = secret()
  const expiry = String(Date.now() + lifetime * 1000)
  if (!logout && (!key || typeof password !== 'string' || !matches(password.trim(), key))) return null
  return {
    name: COOKIE,
    value: logout ? '' : expiry + '.' + signature(key!, req, expiry),
    httpOnly: true,
    secure: !!process.env.RAILWAY_ENVIRONMENT || req.nextUrl.protocol === 'https:',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: logout ? 0 : lifetime,
  }
}
