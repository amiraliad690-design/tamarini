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
    type: async (id, value) => {
      await page.locator(`#${id}`).fill(String(value))
    },
  }
}

export { assert }
