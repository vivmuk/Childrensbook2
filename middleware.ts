import { NextResponse, type NextRequest } from 'next/server'

export function middleware(req: NextRequest) {
  if (req.cookies.get('kq_reader')?.value.match(/^[a-f0-9-]{36}$/)) return NextResponse.next()
  const id = crypto.randomUUID()
  req.cookies.set('kq_reader', id)
  const res = NextResponse.next({ request: { headers: req.headers } })
  res.cookies.set('kq_reader', id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.nextUrl.protocol === 'https:',
    maxAge: 31536000,
    path: '/',
  })
  return res
}
export const config = { matcher: ['/((?!_next/|favicon|story/|styles/|sample-books/).*)'] }
