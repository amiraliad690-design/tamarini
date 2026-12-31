// Opens the app in a phone-sized browser for the tests. Needs Playwright.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { after } from 'node:test'
import { serve } from '../../tools/serve.mjs'

const require = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)
const { chromium } = require('playwright')

const server = await serve(join(import.meta.dirname, '../..'))
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
export const address = `http://localhost:${server.address().port}/`
after(async () => {
  await browser.close()
  server.close()
})

export const state = (plan, sessions = [], since = '2026-09-05') => ({ version: 1, plan, since, sessions, sound: false })

/**
 * Opens the app on a day. `data` is what the phone has saved, `live` what was open.
 * Every test fails on an error in the page, and on a request to any other server.
 * Taps follow each other faster than by hand here, so with `quick` they look further apart to the page.
 */
export async function open(t, { width = 390, height = 760, day = '2026-12-31T18:00:00', data, live, before, workers = 'block', dark, motion = 'reduce', quick = true, at = address } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: dark ? 'dark' : 'light',
    hasTouch: true,
    isMobile: width < 700,
    reducedMotion: motion,
    locale: 'ar',
    timezoneId: 'Asia/Dubai',
    serviceWorkers: workers,
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  t.after(() => context.close())
  const problems = []
  context.on('request', (request) => /^(http:\/\/localhost|data:|blob:)/.test(request.url()) || problems.push(`request to ${request.url()}`))
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  page.on('pageerror', (error) => problems.push(error.stack))
  if (day) await page.clock.setFixedTime(new Date(`${day}+04:00`))
  await page.addInitScript(
    ([data, live, quick]) => {
      let time = 0
      if (quick) Object.defineProperty(Event.prototype, 'timeStamp', { get: () => (time += 1000) })
      if (data && !localStorage.getItem('tamarini')) localStorage.setItem('tamarini', JSON.stringify(data))
      if (live && !localStorage.getItem('tamarini-live')) localStorage.setItem('tamarini-live', JSON.stringify(live))
    },
    [data, live, quick],
  )
  await before?.(page, context)
  await page.goto(at)
  await page.waitForSelector('#head h1')
  t.after(() => assert.deepEqual(problems, []))
  const text = (selector) => page.locator(selector).first().innerText()
  return {
    page,
    context,
    text,
    tap: (selector) => page.locator(selector).first().click(),
    title: () => text('#head h1'),
    count: async () => Number(await text('.count b')),
    saved: () => page.evaluate(() => JSON.parse(localStorage.getItem('tamarini'))),
    ready: () => page.waitForSelector('#stage[data-state=ready]'),
    wide: () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    /** Nothing is wider than the screen, everything is big enough to tap, and no word is broken into two lines. */
    fits: async (name) => assert.deepEqual(await page.evaluate(misfits), [], `${name} at ${width}`),
    type: async (id, value) => {
      await page.locator(`#${id}`).fill(String(value))
    },
  }
}

/** Runs in the page. What is wrong with the screen that is open. */
function misfits() {
  const wrong = []
  const wide = document.documentElement.scrollWidth - innerWidth
  if (wide > 0) wrong.push(`${wide} px too wide`)
  for (const e of document.querySelectorAll('button, summary, label.button, label.check, a, input:not([type=checkbox], [type=file])')) {
    const { width, height } = e.getBoundingClientRect()
    if (e.checkVisibility() && !e.closest('.field') && (width < 43.5 || height < 43.5)) wrong.push(`${width} × ${height}: ${e.outerHTML.slice(0, 80)}`)
  }
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node; (node = texts.nextNode()); ) {
    if (!node.parentElement.checkVisibility()) continue
    for (const { index, 0: word } of node.data.matchAll(/[^\s–-]+/g)) {
      const range = document.createRange()
      range.setStart(node, index)
      range.setEnd(node, index + word.length)
      const lines = [...range.getClientRects()]
      // Nobody writes words of more than thirty letters, and those have to break.
      if (word.length <= 30 && lines.some((line) => line.top >= lines[0].bottom - 2)) wrong.push(`"${word}" is broken`)
    }
  }
  return wrong
}

export { assert }
