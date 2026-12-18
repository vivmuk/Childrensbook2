import { NextRequest, NextResponse as R } from 'next/server'
import { visitor, reserve, balance } from '@/lib/credits'
import { getPool } from '@/lib/db'
import { isTester } from '@/lib/test-access'
import { resolveApiKey, VENICE_BASE, fetchWithTimeout } from '@/lib/venice'
const model = 'muse-video-2-text-to-video'
const fail = (error: string, status = 502) => R.json({ error }, { status })
export async function POST(request: NextRequest) {
  const reader = visitor(request)
  const key = resolveApiKey()
  if (!key) return fail('Video service not configured.', 503)
  const db = getPool()
  if (!db) return fail('Videos require checkout and persistent storage.', 503)
  const { prompt, format, queueId, testing } = await request.json()
  const send = (path: string, body: object) =>
    fetchWithTimeout(
      VENICE_BASE + '/video/' + path,
      {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, ...body }),
      },
      90000,
    )
  if (queueId) {
    await balance(reader)
    const job = await db.query(
      "SELECT product FROM story_credits WHERE reader=$1 AND product IN ('video','test-video') AND job=$2",
      [reader, 'video-' + queueId],
    )
    if (!job.rowCount) return fail('Clip unavailable.', 404)
    const res = await send('retrieve', { queue_id: queueId, delete_media_on_completion: false })
    if (!res.ok) return fail('Unable to check your clip. Resume in a moment.')
    if (res.headers.get('content-type')?.startsWith('video/'))
      return new Response(res.body, {
        headers: { 'Content-Type': 'video/mp4', 'Cache-Control': 'private, no-store' },
      })
    const data = await res.json()
    if (['failed', 'error', 'cancelled'].includes(String(data.status).toLowerCase())) {
      if (job.rows[0].product === 'test-video') {
        await db.query("DELETE FROM story_credits WHERE reader=$1 AND product='test-video' AND job=$2", [
          reader,
          'video-' + queueId,
        ])
        return fail('The clip failed. No credit was used.', 422)
      }
      await db.query('UPDATE story_credits SET job=NULL WHERE reader=$1 AND job=$2', [
        reader,
        'video-' + queueId,
      ])
      return fail('The clip failed. Your credit is available again.', 422)
    }
    return R.json({ pending: true })
  }
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 2000)
    return fail('Describe a short scene first.', 400)
  const tester = isTester(request)
  if (testing && !tester) return fail('Testing ended. Reload before using a video credit.', 403)
  const ticket = tester ? null : await reserve(reader, 'video')
  if (!tester && !ticket) return fail('This clip needs a separate video credit.', 402)
  if (tester) await balance(reader)
  try {
    const res = await send('queue', {
      duration: '30s',
      resolution: '720p',
      aspect_ratio: format === '9:16' ? format : '16:9',
      prompt:
        'A gentle illustrated short for young children, original characters, painted storybook textures, consistent proportions, natural expressive motion. Establish a wish in the first 6 seconds, build a playful obstacle and resolve it in the last 6 seconds. Warm acoustic music and synchronized sound effects. No text or titles. Family story: ' +
        prompt,
    })
    if (!res.ok) throw Error()
    const data = await res.json()
    const id = data.queue_id || data.id
    if (!id) throw Error()
    if (ticket) {
      await db.query('UPDATE story_credits SET job=$1 WHERE job=$2', ['video-' + id, ticket.job])
    } else {
      // Keep retrieval bound to the original reader without issuing a spendable credit.
      await db.query("INSERT INTO story_credits(receipt,reader,product,job) VALUES ($1,$2,'test-video',$3)", [
        'test-' + id,
        reader,
        'video-' + id,
      ])
    }
    return R.json({ queueId: id })
  } catch {
    await ticket?.release()
    if (tester) return fail('Could not start the test clip. No credit was used.')
    return fail('Could not start the clip. Your video credit is available again.')
  }
}
