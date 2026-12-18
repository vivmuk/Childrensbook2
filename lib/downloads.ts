import { bookFileName, renderBookHTML } from './book-export'
import { bookSongs, type ClientBook } from './book-client'

function save(blob: Blob, name: string) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.download = name
  link.href = url
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
async function read(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw Error('A file is unavailable.')
  return response.blob()
}
async function embed(src: string) {
  if (src.startsWith('data:')) return src
  const blob = await read(src)
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}
export async function download(book: ClientBook, mode: 'zip' | 'html' | 'txt', audio: boolean) {
  const text = [book.title, book.meta?.dedication, ...book.pages.map((p) => p.text)]
    .filter(Boolean)
    .join('\n\n')
  const name = bookFileName(book.title, mode)
  if (mode === 'txt') {
    save(new Blob([text], { type: 'text/plain;charset=utf-8' }), name)
    return
  }
  const copy = structuredClone(book)
  const pictures = [...(copy.titlePage ? [copy.titlePage] : []), ...copy.pages]
  await Promise.all(
    pictures.map(async (p) => {
      p.image = await embed(p.image)
    }),
  )
  const tracks = audio ? [copy.meta?.coverNarration, ...(copy.meta?.narration || []), ...bookSongs(copy)] : []
  for (const track of tracks) if (track?.url) track.url = await embed(track.url)
  const html = renderBookHTML(copy, { mode: 'reader', includeAudio: audio })
  if (mode === 'html') {
    save(new Blob([html], { type: 'text/html;charset=utf-8' }), name)
    return
  }
  const { zipSync, strToU8 } = await import('fflate')
  const entries: Record<string, Uint8Array> = { 'Read me.html': strToU8(html), 'Story.txt': strToU8(text) }
  async function add(path: string, src: string) {
    const blob = await read(src)
    const suffix =
      (
        {
          'image/jpeg': 'jpg',
          'image/png': 'png',
          'image/webp': 'webp',
          'audio/mpeg': 'mp3',
          'audio/wav': 'wav',
          'audio/mp4': 'm4a',
        } as Record<string, string>
      )[blob.type] || 'bin'
    entries[path + '.' + suffix] = new Uint8Array(await blob.arrayBuffer())
  }
  if (copy.titlePage) await add('Pictures/Cover', copy.titlePage.image)
  for (const [i, page] of copy.pages.entries())
    await add('Pictures/Page-' + String(i + 1).padStart(2, '0'), page.image)
  for (const [i, track] of tracks.entries())
    if (track?.url) await add('Audio/Track-' + String(i + 1).padStart(2, '0'), track.url)
  if (audio && book.audioUrl) await add('Audio/Audiobook', book.audioUrl)
  save(new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], { type: 'application/zip' }), name)
}
