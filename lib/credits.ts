import { createHash, randomUUID } from 'node:crypto'
import type { NextRequest } from 'next/server'
import { getPool } from './db'

export type Product = 'book' | 'video'
export function visitor(req: NextRequest) {
  const token = req.cookies.get('kq_reader')?.value
  if (!token) throw new Error('Allow cookies to save your books.')
  return createHash('sha256').update(token).digest('hex')
}
const state = globalThis as typeof globalThis & { kqTrials?: Map<string, string> }
const trials = (state.kqTrials ??= new Map())
let schema: Promise<unknown> | undefined
async function ledger() {
  const pool = getPool()
  if (!pool) return null
  await (schema ??= pool
    .query(
      `CREATE TABLE IF NOT EXISTS story_credits (
   receipt TEXT PRIMARY KEY, reader TEXT NOT NULL, product TEXT NOT NULL,
   job TEXT UNIQUE, created_at TIMESTAMPTZ DEFAULT now()
 )`,
    )
    .catch((e) => {
      schema = undefined
      throw e
    }))
  return pool
}
export async function grant(reader: string, product: Product, receipt: string) {
  const db = await ledger()
  if (!db) throw Error('Checkout requires persistent storage')
  await db.query(
    'INSERT INTO story_credits(reader,product,receipt) VALUES ($1,$2,$3) ON CONFLICT(receipt) DO NOTHING',
    [reader, product, receipt],
  )
}
export async function balance(reader: string) {
  const db = await ledger()
  if (!db) return { book: trials.has(reader) ? 0 : 1, video: 0 }
  await grant(reader, 'book', 'trial-' + reader)
  const result = await db.query('SELECT product FROM story_credits WHERE reader=$1 AND job IS NULL', [reader])
  return {
    book: result.rows.filter((x) => x.product === 'book').length,
    video: result.rows.filter((x) => x.product === 'video').length,
  }
}
export async function reserve(reader: string, product: Product) {
  const job = randomUUID()
  const db = await ledger()
  if (!db) {
    if (product === 'video' || trials.has(reader)) return null
    trials.set(reader, job)
  } else {
    if (product === 'book') await grant(reader, product, 'trial-' + reader)
    const r = await db.query(
      `UPDATE story_credits SET job=$3 WHERE receipt=(
   SELECT receipt FROM story_credits WHERE reader=$1 AND product=$2 AND job IS NULL ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED
  ) RETURNING receipt`,
      [reader, product, job],
    )
    if (!r.rowCount) return null
  }
  return {
    job,
    async release() {
      if (db) await db.query('UPDATE story_credits SET job=NULL WHERE job=$1', [job])
      else if (trials.get(reader) === job) trials.delete(reader)
    },
  }
}
