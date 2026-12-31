import assert from 'node:assert/strict'
import { test } from 'node:test'
import { best, history, suggest } from '../js/history.js'
import { phaseOf, planOf, sessionOf } from '../js/schedule.js'
import { Store } from '../js/store.js'

class Memory extends Map {
  getItem = (key) => this.get(key) ?? null
  setItem = (key, text) => this.set(key, String(text))
}
const set = (x, w, r, more) => ({ step: '0', x, w, r, time: 1, ...more })
const place = { plan: 'year', week: 17, at: 4, day: '2026-12-31' }

test('sets stay after the app is closed', () => {
  const memory = new Memory()
  const store = new Store(memory)
  assert.equal(store.kept, true)
  store.add(place, set('leg-press', 200, 7, { heavy: true }))
  store.add(place, set('leg-press', 180, 9))
  const again = new Store(memory)
  assert.equal(again.state.sessions.length, 1)
  assert.deepEqual(again.state.sessions[0].sets.map((s) => [s.w, s.r, s.heavy ?? false]), [[200, 7, true], [180, 9, false]])
})

test('changing and removing sets', () => {
  const store = new Store(new Memory())
  const session = store.add(place, set('leg-press', 200, 7))
  store.change(session.sets[0], { w: 205 })
  assert.equal(store.find(place).sets[0].w, 205)
  store.remove(session, session.sets[0])
  assert.equal(store.find(place), undefined)
  assert.equal(store.state.sessions.length, 0)
})

test('a session moves to another day', () => {
  const store = new Store(new Memory())
  store.add(place, set('leg-press', 200, 7))
  const other = store.add({ ...place, day: '2026-12-30' }, set('leg-press', 210, 5, { time: 2 }))
  store.move(other, '2026-12-31')
  assert.equal(store.state.sessions.length, 1)
  assert.deepEqual(store.state.sessions[0].sets.map((s) => s.w), [200, 210])
  store.move(store.state.sessions[0], '2026-12-29')
  assert.equal(new Store(store.storage).state.sessions[0].day, '2026-12-29')
})

test('a phone that keeps nothing still works', () => {
  const full = new Memory()
  full.setItem = () => {
    throw new Error('QuotaExceededError')
  }
  for (const storage of [undefined, full]) {
    const store = new Store(storage)
    store.add(place, set('leg-press', 200, 7))
    assert.equal(store.kept, false)
    assert.equal(store.state.sessions.length, 1)
  }
})

test('damaged data is put aside, not lost', () => {
  const memory = new Memory([['tamarini', '{"sessions":[{"pl']])
  const store = new Store(memory)
  assert.equal(store.state.sessions.length, 0)
  assert.equal(memory.get('tamarini-damaged'), '{"sessions":[{"pl')
})

test('a backup adds and never takes away', () => {
  const first = new Store(new Memory())
  first.add(place, set('leg-press', 200, 7))
  first.add({ ...place, at: 3, day: '2026-12-30' }, set('incline-barbell', 60, 8))
  const text = first.export()
  const second = new Store(new Memory())
  const mine = second.add(place, set('leg-press', 200, 7))
  second.add(place, set('leg-press', 180, 9))
  assert.equal(second.import(text), 1)
  assert.equal(second.state.sessions.length, 2)
  assert.equal(mine.sets.length, 2)
  assert.equal(second.import(text), 0)
  assert.throws(() => second.import('{"something":"else"}'))
  assert.throws(() => second.import('hello'))
})

test('a backup with nonsense in it brings in only what is right', () => {
  const store = new Store(new Memory())
  const good = { id: 'a', plan: 'year', week: 1, at: 0, day: '2026-09-05', sets: [set('barbell-bench', 80, 6), { x: '__proto__', r: 1 }, null, set('barbell-bench', '<b>', 5)] }
  const bad = [{ ...good, plan: 'x' }, { ...good, week: 99 }, { ...good, at: 9 }, { ...good, day: 'today' }, { ...good, sets: 5 }, null]
  assert.equal(store.import(JSON.stringify({ app: 'tamarini', sessions: [good, ...bad] })), 1)
  assert.deepEqual(store.state.sessions[0].sets.map((s) => s.w), [80, null])
})

const next = (planId, week, x, logged, sessions) => {
  const plan = planOf(planId)
  const step = sessionOf(plan, week, 0).steps.find((s) => s.options.some((o) => o.id === x))
  return suggest({ plan, phase: phaseOf(plan, week), sets: step.sets, x, logged, earlier: history(sessions, x) })
}
const bench = (week, day, sets) => ({ id: day, plan: 'year', week, at: 0, day, sets })

test('the first time: no weight, and the lowest number of the range', () => {
  assert.deepEqual(next('year', 17, 'barbell-bench', [], []), { w: null, r: 4, raise: null })
})

test('after the heavy set the weight goes down by a tenth', () => {
  assert.equal(next('year', 17, 'barbell-bench', [set('barbell-bench', 100, 5, { heavy: true })], []).w, 90)
})

test('a weight that was typed comes back as it was', () => {
  const last = bench(17, '2026-12-26', [set('barbell-bench', 101, 5, { heavy: true }), set('barbell-bench', 88, 8)])
  assert.equal(next('year', 18, 'barbell-bench', [], [last]).w, 101)
})

test('last time comes back, heavy for heavy', () => {
  const last = bench(17, '2026-12-26', [set('barbell-bench', 100, 5, { heavy: true }), set('barbell-bench', 87.5, 8), set('barbell-bench', 87.5, 7), set('barbell-bench', 87.5, 6)])
  assert.deepEqual(next('year', 18, 'barbell-bench', [], [last]), { w: 100, r: 5, raise: null })
  const heavy = set('barbell-bench', 102.5, 4, { heavy: true })
  assert.deepEqual(next('year', 18, 'barbell-bench', [heavy], [last]), { w: 87.5, r: 8, raise: null })
  assert.deepEqual(next('year', 18, 'barbell-bench', [heavy, set('barbell-bench', 85, 8)], [last]), { w: 85, r: 7, raise: null })
})

test('more weight once every set reached the top', () => {
  const last = bench(17, '2026-12-26', [set('barbell-bench', 100, 6, { heavy: true }), ...[8, 8, 8].map((r) => set('barbell-bench', 87.5, r))])
  assert.equal(next('year', 18, 'barbell-bench', [], [last]).raise, 2.5)
  assert.equal(next('year', 18, 'barbell-bench', [set('barbell-bench', 100, 6, { heavy: true })], [last]).raise, 2.5)
  last.sets[2].r = 7
  assert.equal(next('year', 18, 'barbell-bench', [set('barbell-bench', 100, 6, { heavy: true })], [last]).raise, null)
})

test('light weeks take less, and do not count as last time', () => {
  const normal = bench(23, '2027-02-06', [set('barbell-bench', 100, 6, { heavy: true }), set('barbell-bench', 90, 8), set('barbell-bench', 90, 8), set('barbell-bench', 90, 8)])
  assert.deepEqual(next('year', 24, 'barbell-bench', [], [normal]), { w: 60, r: 6, raise: null })
  const light = bench(24, '2027-02-13', [set('barbell-bench', 60, 6, { heavy: true }), set('barbell-bench', 55, 8)])
  assert.equal(next('year', 25, 'barbell-bench', [], [normal, light]).w, 100)
})

test('the best set', () => {
  assert.equal(best([set('leg-press', 100, 8), set('leg-press', 120, 3), set('leg-press', 120, 4)], 'leg-press').r, 4)
  assert.equal(best([set('assisted-pull-up', 40, 8), set('assisted-pull-up', 25, 6)], 'assisted-pull-up').w, 25)
  assert.equal(best([set('push-up', null, 12), set('push-up', null, 15)], 'push-up').r, 15)
})
