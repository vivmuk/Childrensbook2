'use client'
import { useState, useEffect } from 'react'
import { Download, Film } from 'lucide-react'
import { StationNav } from '@/components/StationNav'
import Purchase, { post } from '@/components/Purchase'

const examples = [
  'A tiny mint dragon tries to blow fire for a birthday candle. Each breath sends pink bubbles over a meadow until a firefly lands on the wick.',
  'A little astronaut catches a runaway golden star and puts it back in the sky.',
  'A small bear in a red raincoat sails a paper boat through a storm and meets a friendly whale.',
]
export default function Video() {
  const [prompt, type] = useState('')
  const [format, choose] = useState('16:9')
  const [busy, wait] = useState(false)
  const [job, watch] = useState('')
  const [error, warn] = useState('')
  const [url, show] = useState('')
  const [attempt, retry] = useState(0)
  const save = () => sessionStorage.setItem('clip-draft', JSON.stringify({ prompt, format }))
  useEffect(() => {
    const draft = JSON.parse(sessionStorage.getItem('clip-draft') || '{}')
    type(draft.prompt || '')
    choose(draft.format || '16:9')
    watch(localStorage.getItem('clip-job') || '')
  }, [])
  useEffect(() => {
    if (!job) return
    let timer: number,
      stopped = false
    const started = Date.now()
    async function check() {
      try {
        const r = await fetch('/api/studio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ queueId: job }),
        })
        if (stopped) return
        if (r.headers.get('content-type')?.startsWith('video/')) {
          const blob = await r.blob()
          if (!stopped) {
            show(URL.createObjectURL(blob))
            watch('')
          }
          return
        }
        const data = await r.json()
        if (r.status === 422 || r.status === 404) {
          localStorage.removeItem('clip-job')
          watch('')
        }
        if (!r.ok) throw Error(data.error)
        if (Date.now() - started > 1200000) throw Error('Still rendering. Resume to check again.')
        timer = window.setTimeout(check, 6500)
      } catch (e: any) {
        if (!stopped) warn(e.message)
      }
    }
    check()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [job, attempt])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  async function create(testing: boolean) {
    wait(true)
    warn('')
    try {
      save()
      const data = await post('studio', { prompt, format, testing })
      localStorage.setItem('clip-job', data.queueId)
      watch(data.queueId)
    } catch (e: any) {
      warn(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <StationNav />
      <main className="workwrap">
        <div className="work">
          <h1>Video studio</h1>
          {url ? (
            <>
              <video controls playsInline src={url} className="mx-auto max-h-[60vh] rounded-xl" />
              <a className="gold" href={url} download="KinderQuill-film.mp4">
                <Download />
                Save MP4
              </a>
              <button
                className="secondary"
                onClick={() => {
                  localStorage.removeItem('clip-job')
                  show('')
                }}
              >
                Another film
              </button>
            </>
          ) : job ? (
            <div className="text-center">
              <Film size={52} className="mx-auto" />
              <h2>Making your movie</h2>
              <p>Rendering can take several minutes. You can return here on this browser.</p>
              {error && (
                <button
                  className="secondary"
                  onClick={() => {
                    warn('')
                    retry(attempt + 1)
                  }}
                >
                  Resume
                </button>
              )}
            </div>
          ) : (
            <>
              <p>
                Turn a short scene into a 30-second film with sound. Save the finished MP4 before you leave.
              </p>
              <div className="plates">
                {examples.map((x, i) => (
                  <button onClick={() => type(x)} key={x}>
                    <img src={'/story/' + i + '.webp'} alt="" />
                    {['Bubble trouble', 'A runaway star', 'The paper boat'][i]}
                  </button>
                ))}
              </div>
              <label htmlFor="film">Describe the action</label>
              <textarea
                id="film"
                value={prompt}
                maxLength={2000}
                onChange={(e) => type(e.target.value)}
                placeholder="Who’s there, what moves and how does it end?"
              />
              <label htmlFor="size">Frame</label>
              <select id="size" value={format} onChange={(e) => choose(e.target.value)}>
                <option value="16:9">Widescreen · 16:9</option>
                <option value="9:16">Vertical · 9:16</option>
              </select>
              <p>Muse Video 2 · 720p · 30 seconds with audio</p>
              <Purchase
                kind="video"
                busy={busy}
                disabled={!prompt.trim()}
                label="Create 30-second film"
                create={create}
                save={save}
              />
            </>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </div>
      </main>
    </>
  )
}
