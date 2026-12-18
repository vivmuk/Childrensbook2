import { NextRequest, NextResponse } from 'next/server'
import { getParentSettingsFromSQLite, setParentSettingsInSQLite } from '@/lib/sqlite-storage'

import { visitor } from '@/lib/credits'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const settings = await getParentSettingsFromSQLite(visitor(request))
    return NextResponse.json({ settings })
  } catch (error: any) {
    console.error('Error getting parent settings:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to get settings' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const settings = await request.json()
    await setParentSettingsInSQLite(visitor(request), settings)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error saving parent settings:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to save settings' },
      { status: 500 }
    )
  }
}
