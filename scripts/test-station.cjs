// Run with node scripts/test-station.cjs. No network, credentials or customer data.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const path = require('node:path')
const { NextRequest } = require('next/server')
const { randomUUID, randomBytes } = require('node:crypto')
const root = path.join(__dirname, '..')
require('node:https').request = () => {
  throw Error('Network disabled in tests')
}
const modules = new Map()
function load(file) {
  if (modules.has(file)) return modules.get(file)
  const context = {}
  modules.set(file, context)
  const code = ts.transpileModule(fs.readFileSync(file + '.ts', 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText
  new Function('exports', 'require', code)(context, (name) =>
    name.startsWith('@/')
      ? load(path.join(root, name.slice(2)))
      : name.startsWith('.')
        ? load(path.resolve(path.dirname(file), name))
        : require(name),
  )
  return context
}
const lib = (name) => load(path.join(root, 'lib', name))
const route = (name) => load(path.join(root, 'app/api', name, 'route'))
const cookie = randomUUID()
const request = (body, id = cookie) =>
  new NextRequest('http://localhost/api/test', {
    method: 'POST',
    headers: { cookie: 'kq_reader=' + id, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const image = fs.readFileSync(path.join(root, 'public/story/icon0.webp'))
const ref = 'data:image/webp;base64,' + image.toString('base64')
const story = {
  title: 'A Tiny Hat',
  visualBible: { mainCharacter: 'Lemon, a little bear' },
  pages: Array.from({ length: 4 }, (_, i) => ({ text: 'Hat ' + i, imageDescription: 'Lemon with hat ' + i })),
}
let failure = false,
  wallet = false,
  videoStatus = 'pending'
const calls = []
global.fetch = async (url, init) => {
  const body = JSON.parse(init.body)
  const headers = new Headers(init.headers)
  if (wallet) assert(headers.has('x-sign-in-with-x') && !headers.has('authorization'))
  calls.push(body)
  if (url.endsWith('/chat/completions')) {
    const message = body.messages[0].content
    const content = message.includes('Kit,')
      ? JSON.stringify({ reply: 'A hat?', idea: 'Lemon loses a hat' })
      : message.includes('Describe each')
        ? 'Bear and dragon'
        : JSON.stringify(failure ? { pages: [] } : story)
    return Response.json({ choices: [{ message: { content } }] })
  }
  if (url.endsWith('/image/generate')) return Response.json({ images: [image.toString('base64')] })
  if (url.endsWith('/image/edit') || url.endsWith('/image/multi-edit'))
    return new Response(image, { headers: { 'Content-Type': 'image/webp' } })
  if (url.endsWith('/video/queue')) return Response.json({ queue_id: randomUUID() })
  if (url.endsWith('/video/retrieve'))
    return videoStatus === 'ready'
      ? new Response('video', { headers: { 'Content-Type': 'video/mp4' } })
      : Response.json({ status: videoStatus })
  throw Error('Unexpected network call')
}
async function test() {
  delete process.env.DATABASE_URL
  delete process.env.KQ_DATA_DIR
  delete process.env.VENICE_AUTH
  delete process.env.KQ_TEST_PASSWORD
  process.env.VENICE_API_KEY = 'fake'
  const credits = lib('credits')
  const reader = credits.visitor(request({}))
  const generate = route('generate-book')
  const body = { storyIdea: 'A little hat', ageRange: '1st', illustrationStyle: 'gouache', storyLength: 4 }
  assert.equal((await route('story-chat').POST(request({ messages: [{ text: 'A bear' }] }))).status, 200)
  failure = true
  assert.equal((await generate.POST(request(body))).status, 502)
  assert.equal((await credits.balance(reader)).book, 1)
  failure = false
  const responses = await Promise.all([generate.POST(request(body)), generate.POST(request(body))])
  assert.deepEqual(responses.map((x) => x.status).sort(), [200, 402])
  const { bookId } = await responses.find((x) => x.ok).json()
  await new Promise((resolve) => setTimeout(resolve, 80))
  const book = await lib('storage').getBook(bookId)
  assert.equal(book.status, 'completed')
  assert.equal(book.pages.length, 4)
  assert(calls.some((x) => x.model === 'muse-image-2'))
  assert.equal(calls.filter((x) => x.model === 'muse-image-2-edit').length, 5)
  wallet = true
  process.env.VENICE_AUTH = 'x402'
  process.env.VENICE_WALLET_KEY = '0x' + randomBytes(32).toString('hex')
  const result = await generate.POST(request({ ...body, references: [ref, ref] }, randomUUID()))
  assert.equal(result.status, 200)
  await new Promise((resolve) => setTimeout(resolve, 100))
  assert.equal((await lib('storage').getBook((await result.json()).bookId)).status, 'completed')
  assert(calls.some((x) => x.modelId === 'muse-image-2-edit' && x.images.length === 2))
  wallet = false
  delete process.env.VENICE_AUTH
  assert.equal((await route('checkout').POST(request({ product: 'book' }))).status, 503)
  assert.equal((await route('stripe/webhook').POST(request({}))).status, 400)
  console.log(
    'PASS chat, incomplete story recovery, trial race, image generation, x402 signing, multi-reference painting, disabled payments',
  )
  process.env.KQ_DATA_DIR = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'kq-test-'))
  const db = lib('db')
  await lib('sqlite-storage').setBookInSQLite(book)
  await db.closePool()
  assert.equal((await lib('sqlite-storage').getBookFromSQLite(bookId)).pages.length, 4)
  const view = route('book/[bookId]')
  const shared = await (await view.GET(request({}, randomUUID()), { params: { bookId } })).json()
  assert.equal(shared.canEdit, false)
  assert.equal(shared.meta.heroImage, undefined)
  assert.equal((await view.PATCH(request({ title: 'No' }, randomUUID()), { params: { bookId } })).status, 403)
  console.log('PASS book storage across restart and read-only sharing')
  const results = await Promise.all([credits.reserve(reader, 'book'), credits.reserve(reader, 'book')])
  assert.equal(results.filter(Boolean).length, 1)
  await results.find(Boolean).release()
  assert.equal((await credits.balance(reader)).book, 1)
  const video = route('studio')
  const input = { prompt: 'a bear sings', format: '9:16' }
  assert.equal((await video.POST(request(input))).status, 402)
  Object.assign(process.env, {
    STRIPE_SECRET_KEY: 'sk_test_mock',
    STRIPE_WEBHOOK_SECRET: 'whsec_test',
    STRIPE_VIDEO_PRICE_ID: 'price_v',
    STRIPE_BOOK_PRICE_ID: 'price_b',
    NEXT_PUBLIC_APP_URL: 'http://localhost',
  })
  const checkout = lib('checkout')
  const Stripe = require('stripe')
  const session = {
    id: 'cs_test_mock',
    client_reference_id: reader,
    metadata: { product: 'video', app: 'kinderquill' },
    mode: 'payment',
    payment_status: 'paid',
    line_items: { data: [{ quantity: 1, price: { id: 'price_v' } }] },
  }
  const payload = JSON.stringify({ type: 'checkout.session.completed', data: { object: session } })
  const header = Stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_test' })
  checkout.stripe = () => ({
    webhooks: Stripe.webhooks,
    checkout: { sessions: { retrieve: async () => session } },
  })
  for (let i = 0; i < 2; i++)
    assert.equal(
      (
        await route('stripe/webhook').POST(
          new Request('http://localhost', {
            method: 'POST',
            body: payload,
            headers: { 'stripe-signature': header },
          }),
        )
      ).status,
      200,
    )
  assert.equal((await credits.balance(reader)).video, 1)
  assert.equal(await checkout.fulfill(session.id, 'someone else', checkout.stripe()), false)
  const job = await (await video.POST(request(input))).json()
  assert(job.queueId)
  assert.equal(calls.at(-1).duration, '30s')
  assert.equal(calls.at(-1).model, 'muse-video-2-text-to-video')
  assert.equal((await video.POST(request(job, randomUUID()))).status, 404)
  assert.equal((await video.POST(request(input))).status, 402)
  assert((await (await video.POST(request(job))).json()).pending)
  videoStatus = 'failed'
  assert.equal((await video.POST(request(job))).status, 422)
  assert.equal((await credits.balance(reader)).video, 1)
  const retry = await (await video.POST(request(input))).json()
  videoStatus = 'ready'
  assert.equal((await video.POST(request(retry))).headers.get('content-type'), 'video/mp4')
  const access = route('test-access')
  const checkoutStatus = route('checkout')
  const password = randomBytes(9).toString('base64url').slice(0, 9)
  assert.equal((await access.POST(request({ password }))).status, 403)
  const tooShort = password.slice(0, 8)
  process.env.KQ_TEST_PASSWORD = tooShort
  assert.equal((await access.POST(request({ password: tooShort }))).status, 403)
  process.env.KQ_TEST_PASSWORD = password
  assert.equal((await access.POST(request({ password: 'invalid' }))).status, 403)
  const login = await access.POST(request({ password }))
  const token = login.cookies.get('kq_testing')
  assert(token.httpOnly && !token.value.includes(password))
  function asTester(payload, id = cookie) {
    const req = request({ ...payload, testing: true }, id)
    req.cookies.set('kq_testing', token.value)
    return req
  }
  assert.equal((await (await checkoutStatus.GET(asTester({}))).json()).testing, true)
  assert.equal((await (await checkoutStatus.GET(asTester({}, randomUUID()))).json()).testing, false)
  assert.equal((await checkoutStatus.POST(asTester({ product: 'video' }))).status, 409)
  const saved = await credits.balance(reader)
  const testBook = await generate.POST(asTester(body))
  assert.equal(testBook.status, 200)
  const testId = (await testBook.json()).bookId
  for (let i = 0; i < 100 && (await lib('storage').getBook(testId)).status === 'generating'; i++)
    await new Promise((r) => setTimeout(r, 50))
  assert.equal((await lib('storage').getBook(testId)).status, 'completed')
  const testJob = await (await video.POST(asTester(input))).json()
  assert(testJob.queueId)
  assert.equal((await video.POST(asTester(testJob))).headers.get('content-type'), 'video/mp4')
  const testFailed = await (await video.POST(asTester(input))).json()
  videoStatus = 'failed'
  assert.equal((await video.POST(asTester(testFailed))).status, 422)
  assert.deepEqual(await credits.balance(reader), saved)
  assert.equal((await video.POST(request(input))).status, 402)
  assert.equal((await access.POST(asTester({ logout: true }))).cookies.get('kq_testing').maxAge, 0)
  process.env.KQ_TEST_PASSWORD = randomBytes(18).toString('hex')
  assert.equal((await generate.POST(asTester(body))).status, 403)
  assert.equal((await access.POST(request({ password }))).status, 403)
  delete process.env.KQ_TEST_PASSWORD
  assert.equal((await video.POST(asTester(input))).status, 403)
  assert.deepEqual(await credits.balance(reader), saved)
  console.log(
    'PASS tester login, cookie binding, books, movies, preserved credits, sign-out, rotation and revocation',
  )
  await db.closePool()
  console.log(
    'PASS PostgreSQL trial and receipt deduplication, signed Stripe events, film queue, ownership, failure recovery and MP4 delivery',
  )
}
test().catch((e) => {
  console.error(e)
  process.exit(1)
})
