import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { shell } from '../../tools/release.mjs'
import { serve } from '../../tools/serve.mjs'
import { assert, open, state } from './open.mjs'

const root = join(import.meta.dirname, '../..')
const controlled = (app) => app.page.waitForFunction(() => navigator.serviceWorker.controller)

/** Asks the page until the answer is yes. Unlike waitForFunction, it also waits for answers that take time. */
async function until(app, question, arg) {
  for (let i = 0; i < 150; i++) {
    if (await app.page.evaluate(question, arg)) return
    await app.page.waitForTimeout(100)
  }
  assert.fail(`never true: ${question}`)
}

test('sw.js knows the current files', () => {
  const before = readFileSync(join(root, 'sw.js'), 'utf8')
  for (const value of Object.values(shell())) {
    assert.ok(before.includes(JSON.stringify(value).replaceAll('"', "'")), 'run node tools/release.mjs')
  }
})

test('it opens, shows motions and logs without internet', async (t) => {
  const app = await open(t, { data: state('year'), workers: 'allow' })
  await app.ready()
  await app.page.evaluate(() => navigator.serviceWorker.ready)
  await app.page.reload()
  await controlled(app)
  await app.tap('#tabs [data-tab=log]')
  await app.tap('[data-id=settings]')
  await app.tap('#all')
  await app.page.waitForFunction(() => document.getElementById('all').textContent.includes('على جوالك'), null, { timeout: 60_000 })
  await app.context.setOffline(true)
  await app.page.reload()
  assert.equal(await app.title(), 'يوم السفلي')
  await app.ready()
  await app.tap('#open-2')
  await app.ready()
  await app.type('weight', '14')
  await app.tap('#save')
  assert.equal(await app.count(), 1)
  await app.page.reload()
  assert.equal(await app.count(), 1)
})

test('the first visit already keeps the motions it showed', async (t) => {
  const loaded = new Set()
  const app = await open(t, {
    data: state('year'),
    workers: 'allow',
    before: (page) => page.on('request', (request) => request.url().includes('/motion/') && loaded.add(request.url())),
  })
  await app.ready()
  await controlled(app)
  assert.ok([...loaded].some((url) => url.includes('/rigs/')))
  await until(app, async (urls) => (await Promise.all(urls.map((url) => caches.match(url, { ignoreSearch: true })))).every(Boolean), [...loaded])
  await app.context.setOffline(true)
  await app.page.reload()
  await app.ready()
})

/** Serves a copy of the app that a test may change, and takes it away afterwards. */
async function copyOf(t, make) {
  const folder = mkdtempSync(join(tmpdir(), 'tamarini-'))
  const copy = join(folder, 'app')
  make(copy)
  const server = await serve(copy)
  t.after(() => {
    server.close()
    rmSync(folder, { recursive: true })
  })
  return { copy, at: `http://localhost:${server.address().port}/` }
}

test('the preview has its motions as text', async (t) => {
  const { at } = await copyOf(t, (copy) => execFileSync(process.execPath, [join(root, 'tools/preview.mjs'), copy]))
  const app = await open(t, { data: state('year'), at })
  await app.ready()
  await app.tap('#open-3')
  await app.ready()
})

test('a new version arrives by itself, and the log stays', async (t) => {
  const { copy, at } = await copyOf(t, (copy) => cpSync(root, copy, { recursive: true, filter: (from) => !from.startsWith(join(root, 'tests')) }))
  const app = await open(t, { data: state('year'), workers: 'allow', at })
  await app.page.evaluate(() => navigator.serviceWorker.ready)
  await app.page.reload()
  await controlled(app)
  await app.type('weight', '80')
  await app.tap('#save')
  assert.equal(await app.count(), 1)

  const page = join(copy, 'index.html')
  writeFileSync(page, readFileSync(page, 'utf8').replace('<title>تماريني</title>', '<title>جديد</title>'))
  execFileSync(process.execPath, [join(copy, 'tools/release.mjs')])
  const { VERSION } = await import(join(copy, 'tools/release.mjs')).then((tool) => tool.shell())
  // One visit fetches the new version, one of the next opens it.
  let visits = 0
  while ((await app.page.title()) !== 'جديد') {
    assert.ok(++visits < 5, 'the new version never opened')
    await app.page.reload()
    await until(app, async (name) => (await caches.keys()).includes(name), `tamarini-app-${VERSION}`)
    await app.page.waitForTimeout(1500)
  }
  assert.ok(visits > 1)
  assert.equal(await app.count(), 1)
  const names = await app.page.evaluate(() => caches.keys())
  assert.deepEqual(names.filter((name) => name.startsWith('tamarini-app-')), [`tamarini-app-${VERSION}`])
})
