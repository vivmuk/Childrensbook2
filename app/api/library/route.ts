import { NextRequest, NextResponse } from 'next/server'
import { getUserBooksFromSQLite, getFavoritesFromSQLite } from '@/lib/sqlite-storage'

import { visitor } from '@/lib/credits'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const books = await getUserBooksFromSQLite(visitor(request))
    const favorites = await getFavoritesFromSQLite(visitor(request))
    return NextResponse.json({ books, favorites })
  } catch (error: any) {
    console.error('Error fetching library:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch library' },
      { status: 500 }
    )
  }
}
