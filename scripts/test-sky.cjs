// Run against a built site. No book, checkout or video requests are submitted.
const assert = require('node:assert/strict')
const puppeteer = require('puppeteer-core')
const path = require('node:path')
const wait = (n) => new Promise((r) => setTimeout(r, n))
const base = process.argv[2] || 'http://127.0.0.1:3000'
async function check() {
  const browser = await puppeteer.launch({
    headless: true,
    executablePath:
      process.env.PUPPETEER_EXECUTABLE_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  })
  const errors = []
  try {
    for (const width of [1440, 390, 768, 320]) {
      const page = await browser.newPage()
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text().slice(0, 120))
      })
      page.setDefaultTimeout(8500)
      const mobile = width <= 768
      await page.setViewport({ width, height: mobile ? 844 : 900, isMobile: mobile, hasTouch: mobile })
      await page.goto(base, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('.platform[data-motion=on]')
      await page.evaluate(() => document.fonts.ready)
      await wait(1050)
      const snapshot = async (label) => {
        if (process.env.KQ_SHOTS)
          await page.screenshot({ path: path.join(process.env.KQ_SHOTS, width + label + '.png') })
      }
      await snapshot('sky')
      const state = () => page.$$eval('.reel', (els) => els.map((el) => el.getAttribute('aria-label')))
      const layout = await page.evaluate(() => {
        const hit = [...document.querySelectorAll('.sky-sign,.reel,.pin,.actions button')].every((el) => {
          const b = el.getBoundingClientRect()
          return el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
        })
        const ink = document.querySelector('.station-sky canvas')
        return [
          hit,
          document.documentElement.scrollWidth <= innerWidth,
          ink
            .getContext('2d')
            .getImageData(0, 0, ink.width, ink.height)
            .data.some((n) => n > 0),
        ]
      })
      console.log(width, layout)
      assert.deepEqual(layout, [true, true, true])
      if (width === 768 || width === 320) {
        await page.close()
        continue
      }
      const first = await state()
      const activate = (selector) => (mobile ? page.tap(selector) : page.click(selector))
      await activate('.sky-sign-0')
      await page.waitForFunction(() =>
        document.querySelector('.reel').getAttribute('aria-label').includes('BEAR'),
      )
      const second = await state()
      assert.deepEqual(second.slice(1), first.slice(1))
      const drag = async (selector, dx, dy) => {
        const { x, y } = await page.$eval(selector, (el) => {
          const r = el.getBoundingClientRect()
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
        })
        if (mobile) await page.touchscreen.touchStart(x, y)
        else {
          await page.mouse.move(x, y)
          await page.mouse.down()
        }
        for (let i = 1; i <= 9; i++) {
          const nx = x + (dx * i) / 9,
            ny = y + (dy * i) / 9
          if (mobile) await page.touchscreen.touchMove(nx, ny)
          else await page.mouse.move(nx, ny)
        }
        if (mobile) await page.touchscreen.touchEnd()
        else await page.mouse.up()
        await wait(120)
      }
      await drag('.sky-sign-0', 82, 23)
      assert.deepEqual(await state(), second)
      await activate('.pin')
      await activate('.sky-sign-0')
      await activate('.actions .secondary')
      const shuffled = await state()
      assert.equal(shuffled[0], second[0])
      assert.notEqual(shuffled[1], second[1])
      assert.notEqual(shuffled[2], second[2])
      await activate('.pin')
      await drag('.reel', -59, 0)
      assert.match((await state())[0], /KITTEN/)
      await page.focus('.reel')
      await page.keyboard.press('ArrowLeft')
      assert.match((await state())[0], /BEAR/)
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
      await page.waitForSelector('.platform[data-motion=off]')
      await activate('.platform-foot button')
      await page.waitForSelector('.platform[data-motion=on]')
      await activate('.platform-foot button')
      await page.waitForSelector('.platform[data-motion=off]')
      await activate('.sky-sign-0')
      await wait(100)
      assert.match((await state())[0], /KITTEN/)
      await activate('.actions .gold')
      await page.waitForFunction(() => document.querySelector('textarea')?.value.includes('kitten'))
      console.log(
        'PASS',
        width,
        'tap, drag, lock, shuffle, swipe, keyboard, reduced motion and draft handoff',
      )
      await page.close()
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
check().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
