'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ImagePlus, MessageCircle, Send, X } from 'lucide-react'
import { StationNav } from '@/components/StationNav'
import Purchase, { post } from '@/components/Purchase'
import { ILLUSTRATION_STYLES, stylePlate } from '@/lib/illustration-style'
import { NARRATORS } from '@/lib/narrators'
type Message = { text: string; bot: boolean }
const initial = {
  storyIdea: '',
  ageRange: '1st',
  storyLength: 6,
  illustrationStyle: 'gouache',
  language: 'English',
  dedication: '',
  name: '',
  narratorVoice: 'heart',
  references: [] as string[],
}
const draft = 'kq-book-draft'
async function compress(file: File) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 12582912)
    throw Error('Choose a PNG, JPEG or WebP under 12 MB.')
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 896 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = image.width * scale
  canvas.height = image.height * scale
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.82)
}
export default function Studio() {
  const router = useRouter()
  const [form, set] = useState(initial)
  const [error, warn] = useState('')
  const [busy, wait] = useState(false)
  const [loading, load] = useState(false)
  const [showChat, chat] = useState(false)
  const [cast, open] = useState(false)
  const [messages, say] = useState<Message[]>([])
  const [question, ask] = useState('')
  const dialogue = useRef<HTMLDivElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const change = (patch: Partial<typeof initial>) => set((x) => ({ ...x, ...patch }))
  useEffect(() => {
    const p = new URLSearchParams(location.search)
    const seed = sessionStorage.getItem('kq-seed')
    const saved = sessionStorage.getItem(draft)
    if (saved && seed === null && !p.has('idea')) {
      const d = JSON.parse(saved)
      set(d.form)
      say(d.messages)
      open(!!d.form.references.length || !!d.cast)
      chat(!!d.messages.length || !!d.chat)
    } else {
      const next = {
        ...initial,
        storyIdea: (p.get('idea') || seed || '').slice(0, 2000),
        ageRange: p.get('ageRange') || initial.ageRange,
        illustrationStyle: p.get('illustrationStyle') || initial.illustrationStyle,
        language: p.get('language') || initial.language,
      }
      set(next)
      chat(p.has('chat'))
      open(p.has('cast'))
      sessionStorage.setItem(
        draft,
        JSON.stringify({ form: next, messages: [], cast: p.has('cast'), chat: p.has('chat') }),
      )
      sessionStorage.removeItem('kq-seed')
    }
  }, [])
  useEffect(() => {
    dialogue.current?.scrollTo(0, dialogue.current.scrollHeight)
  }, [messages, showChat])
  const save = () => sessionStorage.setItem(draft, JSON.stringify({ form, messages, cast, chat: showChat }))
  async function upload(files: File[]) {
    warn('')
    load(true)
    try {
      if (files.length + form.references.length > 4) throw Error('You can add up to four character images.')
      const images = await Promise.all(files.map(compress))
      change({ references: [...form.references, ...images] })
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Choose another image.')
    } finally {
      load(false)
    }
  }
  async function discuss() {
    if (!question.trim() || loading) return
    const turns = [...messages, { text: question.trim(), bot: false }]
    warn('')
    load(true)
    try {
      const result = await post('story-chat', { messages: turns, idea: form.storyIdea })
      say([...turns, { text: result.reply, bot: true }])
      change({ storyIdea: result.idea })
      ask('')
    } catch (e: any) {
      warn(e.message)
    } finally {
      load(false)
    }
  }
  async function create(testing: boolean) {
    wait(true)
    warn('')
    try {
      save()
      const { name, ...body } = form
      const data = await post('generate-book', { ...body, hero: { name }, testing })
      sessionStorage.setItem('kq-painting', data.bookId)
      router.push('/generating/' + data.bookId)
    } catch (e: any) {
      warn(e.message)
      wait(false)
    }
  }
  return (
    <>
      <StationNav />
      <main className="workwrap">
        <div className="work">
          <h1>Make your story</h1>
          <label htmlFor="idea">What happens in your book?</label>
          <textarea
            id="idea"
            placeholder="A polar bear takes the night train to find the northern lights…"
            value={form.storyIdea}
            disabled={loading || busy}
            maxLength={2000}
            onChange={(e) => change({ storyIdea: e.target.value })}
          />
          <div className="line mt-3">
            <button className="secondary" aria-expanded={showChat} onClick={() => chat(!showChat)}>
              <MessageCircle />
              Story chat
            </button>
            <button className="secondary" aria-expanded={cast} onClick={() => open(!cast)}>
              <ImagePlus />
              Characters {form.references.length || ''}
            </button>
          </div>
          {showChat && (
            <>
              <div className="dialogue" ref={dialogue} aria-live="polite">
                <p>
                  I'm Kit, your story helper. Tell me one thing to change and I’ll update your idea above.
                </p>
                {messages.map((x, i) => (
                  <p className={x.bot ? '' : 'family'} key={i}>
                    {x.text}
                  </p>
                ))}
              </div>
              <form
                className="line"
                onSubmit={(e) => {
                  e.preventDefault()
                  discuss()
                }}
              >
                <input
                  aria-label="Chat with Kit"
                  value={question}
                  maxLength={600}
                  onChange={(e) => ask(e.target.value)}
                  placeholder="Can the train be afraid of the dark?"
                />
                <button className="secondary" disabled={!question.trim() || loading || busy}>
                  <Send />
                  {loading ? 'Thinking…' : 'Send'}
                </button>
              </form>
            </>
          )}
          {cast && (
            <section>
              <h2>Who’s coming along?</h2>
              <p>
                Choose up to four photos, drawings or characters you have permission to use. They go to Venice
                for illustration when you make the book. Avoid private details.
              </p>
              <div className="line">
                {form.references.map((src, i) => (
                  <button
                    key={i}
                    aria-label={'Remove character ' + (i + 1)}
                    className="relative"
                    onClick={() => change({ references: form.references.filter((_, j) => j !== i) })}
                  >
                    <img src={src} className="h-20 w-20 rounded-xl object-contain" alt="" />
                    <X className="absolute right-0 top-0 rounded-full bg-black" />
                  </button>
                ))}
                <input
                  hidden
                  style={{ display: 'none' }}
                  ref={file}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={(e) => {
                    upload(Array.from(e.target.files || []))
                    e.target.value = ''
                  }}
                />
                <button
                  className="secondary"
                  disabled={loading || form.references.length >= 4}
                  onClick={() => file.current?.click()}
                >
                  <ImagePlus />
                  Choose images
                </button>
              </div>
              <label htmlFor="names">Names in picture order</label>
              <input
                id="names"
                placeholder="Pip, Nana and Marmalade"
                maxLength={80}
                value={form.name}
                onChange={(e) => change({ name: e.target.value })}
              />
            </section>
          )}
          <div className="line">
            <label>
              Reading level
              <select value={form.ageRange} onChange={(e) => change({ ageRange: e.target.value })}>
                {['kindergarten', '1st', '2nd', '3rd', '4th', '5th'].map((x, i) => (
                  <option key={x} value={x}>
                    {i ? x + ' grade' : 'Kindergarten'}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Story length
              <select value={form.storyLength} onChange={(e) => change({ storyLength: +e.target.value })}>
                {[4, 6, 8, 10, 12].map((x) => (
                  <option key={x} value={x}>
                    {x} pages
                  </option>
                ))}
              </select>
            </label>
          </div>
          <h2>Pick an illustration style</h2>
          <div className="plates">
            {ILLUSTRATION_STYLES.map((x) => (
              <button
                key={x.value}
                onClick={() => change({ illustrationStyle: x.value })}
                aria-pressed={form.illustrationStyle === x.value}
              >
                <img src={stylePlate(x.value)} loading="lazy" alt="" />
                {x.label}
              </button>
            ))}
          </div>
          <details>
            <summary>Language, voice and dedication</summary>
            <div className="line">
              <label>
                Language
                <input
                  maxLength={40}
                  value={form.language}
                  onChange={(e) => change({ language: e.target.value })}
                />
              </label>
              <label>
                Narrator
                <select
                  value={form.narratorVoice}
                  onChange={(e) => change({ narratorVoice: e.target.value })}
                >
                  {NARRATORS.map((x) => (
                    <option key={x.value} value={x.value}>
                      {x.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label htmlFor="dedication">Dedication</label>
            <input
              id="dedication"
              value={form.dedication}
              maxLength={200}
              onChange={(e) => change({ dedication: e.target.value })}
            />
          </details>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <Purchase
            kind="book"
            busy={busy}
            disabled={loading || !form.storyIdea.trim()}
            label="Create my picture book"
            create={create}
            save={save}
          />
        </div>
      </main>
    </>
  )
}
