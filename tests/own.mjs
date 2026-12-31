import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ENGLISH, GROUPS, MORE } from '../js/catalog.js'
import { EXERCISES, PLANNED_CLIPS } from '../js/exercises.js'
import { find, SAID } from '../js/find.js'
import { history, suggest } from '../js/history.js'
import * as own from '../js/own.js'
import { coming, follow, planOf, plans, sessionOf, upNext, weekFrom } from '../js/schedule.js'
import { Store } from '../js/store.js'
import { exercisesOf, sessionText, titleOf } from '../js/summary.js'
import { restText, setsText } from '../js/words.js'

class Memory extends Map {
  getItem = (key) => this.get(key) ?? null
  setItem = (key, text) => this.set(key, String(text))
}
const plain = (text) => text.replace(/[\u2066-\u2069]/g, '')
const TODAY = '2026-12-31' // a Thursday
const THREE = [['يوم الصدر', [], 'barbell-bench', 'dumbbell-chest-fly'], ['يوم الظهر', [], 'weighted-pull-up'], ['يوم الرجل', [], 'barbell-squat', 'treadmill-run']]

/** A phone with a schedule that is followed. `days` has the title of each day, its weekdays and its exercises. */
function written(days = THREE, start = TODAY) {
  const store = new Store(new Memory())
  const plan = own.newPlan(start)
  for (const [title, on, ...exercises] of days) {
    const day = own.addDay(plan)
    day.title = title
    for (const weekday of on) own.toggleWeekday(plan, day, weekday)
    for (const x of exercises) own.addStep(plan, day, x)
  }
  store.putPlan(plan)
  store.state.plan = plan.id
  store.save()
  const ready = () => planOf(plan.id)
  return {
    ...{ store, plan, ready },
    /** The numbers of the days, in the order they were written. */
    n: plan.days.map((day) => day.n),
    next: (day) => upNext(ready(), store.state.sessions, day),
    then: (day) => coming(ready(), store.state.sessions, day),
    /** Logs a set of the first exercise of a day. */
    train: (at, day, more) => {
      const [{ key, options }] = ready().days[at].steps
      return store.add({ plan: plan.id, week: weekFrom(ready(), plan.start, day), at, day }, { step: key, x: options[0].id, w: 50, r: 8, time: 1, ...more })
    },
    /** The schedule on a phone that was closed and opened again. */
    reopened: () => new Store(store.storage),
  }
}

// ------------------------------------------------------------------ what comes next

test('without weekdays, a schedule goes on where the last session stopped', () => {
  const { store, plan, n, next, train } = written()
  assert.deepEqual(next(TODAY), { week: 1, at: n[0], rest: null })
  train(n[0], TODAY)
  assert.equal(next(TODAY).at, n[0]) // what was started today stays today
  assert.equal(next('2027-01-01').at, n[1])
  train(n[1], '2027-01-01')
  assert.equal(next('2027-01-20').at, n[2])
  train(n[2], '2027-01-20')
  assert.deepEqual(next('2027-01-21'), { week: 4, at: n[0], rest: null })
  // Another order of the days counts from the next session on.
  own.shift(plan.days, plan.days[1], -1)
  store.putPlan(plan)
  assert.equal(next('2027-01-21').at, n[1])
})

test('with weekdays it goes by them, and rests on the others', () => {
  const { n, next, then, train } = written([['يوم الصدر', [6, 2], 'barbell-bench'], ['يوم الظهر', [0], 'weighted-pull-up'], ['يوم حر', [], 'db-curl']])
  assert.equal(next(TODAY).rest, 'ما عندك تمرين اليوم.')
  assert.deepEqual([then(TODAY).at, then(TODAY).day], [n[0], '2027-01-02'])
  assert.deepEqual(['2027-01-02', '2027-01-03', '2027-01-05'].map((day) => [next(day).at, next(day).rest]), [[n[0], null], [n[1], null], [n[0], null]])
  // Training on a day of rest changes nothing for the other days.
  train(n[1], TODAY)
  assert.deepEqual([next(TODAY).at, next(TODAY).rest], [n[1], null])
  assert.equal(next('2027-01-02').at, n[0])
})

test('before the first day it says when it begins', () => {
  const { n, next, then, train } = written(THREE, '2027-01-20')
  assert.deepEqual(next(TODAY), { week: 1, at: n[0], rest: 'برنامجك ما بدأ للحين.', start: '2027-01-20' })
  assert.equal(then(TODAY).day, '2027-01-20')
  assert.equal(next('2027-01-20').rest, null)
  // Training before it is logged, and the order still begins with the first day.
  train(n[1], TODAY)
  assert.equal(next(TODAY).rest, null)
  assert.equal(next('2027-01-20').at, n[0])
})

test('the week goes by the first day, and moves with it', () => {
  const { store, plan, n, next, train, reopened } = written(THREE, '2026-12-05')
  assert.deepEqual(['2026-12-05', '2026-12-11', '2026-12-12', TODAY].map((day) => next(day).week), [1, 1, 2, 4])
  train(n[0], TODAY)
  assert.equal(store.state.sessions[0].week, 4)
  assert.deepEqual(store.setStart(plan.id, '2026-12-19'), { day: '2026-12-05' })
  assert.equal(next(TODAY).week, 2)
  for (const { state } of [store, reopened()]) assert.deepEqual([state.sessions.length, state.sessions[0].week, state.sessions[0].id], [1, 2, `${TODAY}-${plan.id}-2-${n[0]}`])
  // A session that moves to another day moves to its week.
  store.move(store.state.sessions[0], '2026-12-20')
  assert.equal(store.state.sessions[0].week, 1)
})

test('the plan of the year begins on the day that is set', () => {
  const store = new Store(new Memory())
  const next = (day) => upNext(planOf('year'), store.state.sessions, day)
  assert.equal(next(TODAY).week, 17)
  assert.deepEqual(store.setStart('year', TODAY), { day: null })
  assert.deepEqual([next(TODAY).week, next(TODAY).at], [1, 4]) // Thursday is the day for the lower body
  assert.equal(next('2027-01-07').week, 2)
  store.setStart('year', '2027-02-06')
  assert.equal(next(TODAY).start, '2027-02-06')
  assert.equal(coming(planOf('year'), [], TODAY).day, '2027-02-06')
  const kept = new Store(store.storage).state.starts.year
  assert.equal(kept.day, '2027-02-06')
  // Without a day it goes back to the date it was written with.
  assert.deepEqual(store.setStart('year', null), kept)
  assert.equal(next(TODAY).week, 17)
})

test('a new first day of a plan starts over, whatever was logged before', () => {
  for (const [id, week, at] of [['year', 30, 2], ['push-pull-legs', 3, 4], ['front-back', 5, 1]]) {
    const store = new Store(new Memory())
    const log = (week, at, day, time) => store.add({ plan: id, week, at, day }, { step: '0', x: 'leg-press', w: 100, r: 8, time })
    const next = (day) => upNext(planOf(id), store.state.sessions, day)
    log(week, at, '2026-12-30', 1)
    store.setStart(id, '2027-01-02')
    assert.equal(next(TODAY).start, '2027-01-02')
    assert.deepEqual([next('2027-01-02').week, next('2027-01-02').at, next('2027-01-02').rest], [1, 0, null], id)
    log(1, 0, '2027-01-02', Date.now() + 1000)
    assert.deepEqual([next('2027-01-03').week, next('2027-01-03').at], [1, 1], id)
  }
})

test('a week of push, pull and legs has all six days, whatever day it began on', () => {
  const store = new Store(new Memory())
  store.setStart('push-pull-legs', TODAY)
  const seen = []
  for (let i = 0, day = TODAY; i < 21; i++) {
    const plan = planOf('push-pull-legs')
    const next = upNext(plan, store.state.sessions, day)
    if (!next.rest) {
      seen.push(`${next.week}-${next.at}`)
      store.add({ plan: plan.id, week: next.week, at: next.at, day }, { step: '0', x: 'leg-press', w: 100, r: 8, time: Date.now() + i })
    }
    day = new Date(Date.parse(day) + 864e5).toISOString().slice(0, 10)
  }
  assert.deepEqual(seen, [1, 2, 3].flatMap((week) => [5, 0, 1, 2, 3, 4].map((at) => `${week}-${at}`)))
})

// ------------------------------------------------------------------ changing a schedule

test('nothing that was logged is lost when the schedule changes', () => {
  const { store, plan, n, train, reopened } = written()
  train(n[0], TODAY)
  train(n[1], '2027-01-01')
  const used = () => store.used(plan.id)
  const [chest, back] = plan.days
  const [bench] = chest.steps
  const swapped = own.replaceStep(plan, chest, bench, 'db-bench', used())
  own.removeStep(chest, swapped, used())
  own.removeDay(plan, back, used())
  store.putPlan(plan)
  assert.deepEqual(plan.days.map((day) => day.n), [n[0], n[2]])
  assert.deepEqual(chest.gone.map((step) => step.x), ['barbell-bench']) // only what was logged is kept
  for (const { state } of [store, reopened()]) {
    assert.equal(state.sessions.length, 2)
    assert.deepEqual(state.sessions.map((s) => exercisesOf(s).map(({ x, sets }) => [x, sets.length])), [[['barbell-bench', 1]], [['weighted-pull-up', 1]]])
    assert.deepEqual(state.sessions.map(titleOf), ['يوم الصدر', 'يوم الظهر'])
  }
  assert.match(plain(sessionText(store.state.sessions[0])), /يوم الصدر\n.*\nجدولي، الأسبوع 1\nمجموعة وحدة\n\nبنش برس بالبار\nBarbell Bench Press\n50 × 8/)
  // The whole schedule goes, and the log still knows it.
  store.removePlan(plan)
  for (const phone of [store, reopened()]) {
    assert.equal(phone.state.plan, null)
    assert.deepEqual(plans().map((p) => p.id), ['front-back', 'push-pull-legs', 'year'])
    assert.deepEqual(phone.state.sessions.map(titleOf), ['يوم الصدر', 'يوم الظهر'])
  }
})

test('a schedule that was never logged for goes without a trace', () => {
  const { store, plan, reopened } = written()
  store.removePlan(plan)
  assert.equal(store.state.plan, null)
  assert.deepEqual([store.state.plans, reopened().state.plans], [[], []])
})

test('numbers of days and exercises are never used twice', () => {
  const { store, plan, n } = written()
  own.removeDay(plan, plan.days[2], store.used(plan.id))
  const copy = own.copyDay(plan, plan.days[0])
  const fresh = own.addDay(plan)
  assert.ok(![...n, copy.n].includes(fresh.n))
  assert.deepEqual(plan.days.map((day) => day.n), [n[0], copy.n, n[1], fresh.n])
  const keys = plan.days.flatMap((day) => day.steps.map((step) => step.key))
  assert.equal(new Set(keys).size, keys.length)
  assert.deepEqual(copy.steps.map((step) => step.x), plan.days[0].steps.map((step) => step.x))
})

test('one weekday belongs to one day', () => {
  const plan = own.newPlan(TODAY)
  const [a, b] = [own.addDay(plan), own.addDay(plan)]
  assert.equal(own.toggleWeekday(plan, a, 2), undefined)
  own.toggleWeekday(plan, a, 6)
  assert.deepEqual(a.on, [6, 2]) // in the order of the week
  assert.equal(own.toggleWeekday(plan, b, 2), a)
  assert.deepEqual([a.on, b.on], [[6], [2]])
  own.toggleWeekday(plan, b, 2)
  assert.deepEqual(b.on, [])
})

test('a new exercise takes the numbers of the one before that is counted the same way', () => {
  const plan = own.newPlan(TODAY)
  const day = own.addDay(plan)
  const numbers = (x) => (({ unit, sets, lo, hi, rest }) => [unit, sets, lo, hi, rest])(own.addStep(plan, day, x))
  assert.deepEqual(numbers('barbell-bench'), ['reps', 3, 8, 12, 90])
  own.setNumber(day.steps[0], 'sets', 4)
  own.setNumber(day.steps[0], 'rest', 120)
  assert.deepEqual(numbers('plank'), ['s', 3, 30, 30, 60])
  assert.deepEqual(numbers('treadmill-run'), ['min', 1, 20, 20, 0])
  assert.deepEqual(numbers('farmers-carry'), ['m', 3, 20, 20, 90])
  assert.deepEqual(numbers('db-curl'), ['reps', 4, 8, 12, 120])
  assert.deepEqual(numbers('arm-circles-front-back'), ['reps', 2, 10, 10, 0]) // moving the joints is not training
  own.applyToAll(day, Object.assign(day.steps[0], { lo: 5, hi: 6 }))
  assert.deepEqual(day.steps.map((step) => step.lo), [5, 30, 20, 20, 5, 10])
})

test('the two ends of a range push each other, and every number has its limits', () => {
  const step = { unit: 'reps', sets: 3, lo: 8, hi: 12, rest: 90 }
  own.setNumber(step, 'lo', 15)
  assert.deepEqual([step.lo, step.hi], [15, 15])
  own.setNumber(step, 'hi', 6)
  assert.deepEqual([step.lo, step.hi], [6, 6])
  own.setNumber(step, 'lo', -4)
  own.setNumber(step, 'sets', 99)
  own.setNumber(step, 'rest', -15)
  assert.deepEqual([step.lo, step.sets, step.rest], [1, 12, 0])
})

test('two exercises as a superset, a drop set, and as many as possible', () => {
  const { store, plan, n, ready } = written([['يوم', [], 'barbell-bench', 'db-curl', 'plank']])
  const [day] = plan.days
  Object.assign(day.steps[0], { pair: true, drop: true })
  day.steps[2].max = true
  store.putPlan(plan)
  const { steps } = sessionOf(ready(), 1, n[0])
  assert.deepEqual(steps.map((step) => `${step.number}${step.letter}`), ['1أ', '1ب', '2'])
  assert.deepEqual(steps.map((step) => plain(setsText(step.sets, step.after))), ['3 × 8–12، والأخيرة دروب ست', '3 × 8–12', '3 مجموعات لأقصى عدد'])
  assert.deepEqual(steps.map((step) => restText(step.rest, step.letter)), ['بدون راحة، على طول للتمرين ب', '90 ثانية', '60 ثانية'])
  // From the first to the second without rest, and back with the rest of the second.
  assert.deepEqual(follow(steps, [1, 0, 0], 0), { next: 1, rest: null })
  assert.deepEqual(follow(steps, [1, 1, 0], 1), { next: 0, rest: [90, 90] })
  // A pair needs a second one.
  own.shift(day.steps, day.steps[0], 1)
  own.shift(day.steps, day.steps[1], 1)
  assert.equal(own.pairsOf(day.steps).size, 0)
})

test('an exercise without rest starts no clock', () => {
  const { store, plan, n, ready } = written([['كارديو', [], 'treadmill-run']])
  own.setNumber(plan.days[0].steps[0], 'sets', 2)
  store.putPlan(plan)
  assert.deepEqual(follow(sessionOf(ready(), 1, n[0]).steps, [1], 0), { next: 0, rest: null })
})

// ------------------------------------------------------------------ weights

test('the weights of last time come back, and more is suggested at the top of the range', () => {
  const { store, plan, n, ready } = written([['يوم', [], 'kettlebell-bench-press']])
  const [step] = sessionOf(ready(), 1, n[0]).steps
  const x = 'kettlebell-bench-press'
  const log = (r, w = 16) => store.add({ plan: plan.id, week: 1, at: n[0], day: TODAY }, { step: step.key, x, w, r, time: 1 })
  const ask = () => suggest({ plan: ready(), phase: sessionOf(ready(), 1, n[0]).phase, sets: step.sets, x, logged: [], earlier: history(store.state.sessions, x) })
  for (const r of [12, 12]) log(r)
  assert.deepEqual(ask(), { w: 16, r: 12, raise: null })
  log(12)
  assert.deepEqual(ask(), { w: 16, r: 12, raise: 4 })
})

// ------------------------------------------------------------------ keeping it

test('an exercise of one\'s own is known again after the app is closed, and in a backup', () => {
  const { store, plan, n, reopened } = written()
  const x = store.addExercise('  تمرين اخترعته ')
  assert.equal(store.addExercise('تمرين اخترعته'), x)
  own.addStep(plan, plan.days[0], x)
  store.putPlan(plan)
  store.add({ plan: plan.id, week: 1, at: n[0], day: TODAY }, { step: plan.days[0].steps[2].key, x, w: null, r: 12, time: 1 })
  assert.equal(EXERCISES[x].ar, 'تمرين اخترعته')
  const text = store.export()
  for (const phone of [reopened(), new Store(new Memory())]) {
    if (!phone.state.sessions.length) assert.equal(phone.import(text), 1)
    assert.equal(phone.state.exercises[x].ar, 'تمرين اخترعته')
    assert.equal(phone.state.plans[0].days[0].steps[2].x, x)
    assert.equal(phone.state.sessions[0].sets[0].x, x)
    assert.equal(phone.state.plan, plan.id)
  }
})

test('a backup brings the newer version of a schedule, and what only the older one has stays for the log', () => {
  const { store, plan, n, train } = written()
  train(n[1], TODAY)
  const old = JSON.parse(store.export())
  own.removeDay(plan, plan.days[2], store.used(plan.id))
  plan.name = 'الجديد'
  plan.days[0].title = 'صدر'
  store.putPlan(plan)
  plan.edited = old.plans[0].edited + 1000
  store.save()
  const names = ({ state: { plans: [p] } }) => [p.name, p.days.map((day) => day.title), p.gone.map((day) => day.title)]
  const expected = ['الجديد', ['صدر', 'يوم الظهر'], ['يوم الرجل']]
  // The old one arrives at the new one, and the other way around.
  const other = new Store(new Memory([['tamarini', JSON.stringify({ version: 1, ...old })]]))
  other.import(store.export())
  assert.deepEqual(names(other), expected)
  assert.equal(other.state.sessions.length, 1)
  store.use() // the other phone put its own schedules in place
  store.import(JSON.stringify(old))
  assert.deepEqual(names(store), expected)
  assert.equal(store.state.sessions.length, 1)
})

test('a start date in a backup counts when it was set later', () => {
  const [one, other] = [new Store(new Memory()), new Store(new Memory())]
  one.setStart('year', '2027-01-02', 1000)
  other.setStart('year', '2027-02-06', 2000)
  one.import(other.export())
  assert.equal(one.state.starts.year.day, '2027-02-06')
  other.import(JSON.stringify({ app: 'tamarini', sessions: [], starts: { year: { day: '2027-03-06', set: 1500 } } }))
  assert.equal(other.state.starts.year.day, '2027-02-06')
})

test('sessions come back even when their schedule does not', () => {
  const { store, plan, n, train } = written()
  train(n[0], TODAY)
  const backup = JSON.parse(store.export())
  delete backup.plans
  const phone = new Store(new Memory())
  assert.equal(phone.import(JSON.stringify(backup)), 1)
  const [session] = phone.state.sessions
  assert.deepEqual([planOf(plan.id).name, titleOf(session)], ['جدول محذوف', 'يوم محذوف'])
  assert.deepEqual(exercisesOf(session).map(({ x }) => x), ['barbell-bench'])
  assert.ok(plain(sessionText(session)).endsWith('بنش برس بالبار\n50 × 8'))
  assert.equal(history(phone.state.sessions, 'barbell-bench').length, 1)
  assert.deepEqual(plans().map((p) => p.id), ['front-back', 'push-pull-legs', 'year']) // it is not offered
  assert.equal(phone.state.plan, null)
})

test('nonsense in a saved schedule is put right, or left out', () => {
  const day = { n: 1, title: 'يوم', on: [6, 9, 'x'], steps: [{ key: 's2', x: 'barbell-bench', sets: 'many', lo: 12, hi: 3, rest: 1e9 }, { key: 's3', x: 'nothing' }, null, { key: 's7', x: 'plank', unit: 'hours' }] }
  const plan = own.readPlan({ id: 'my-1', name: 5, start: 'soon', next: 2, days: [day, { n: 'two' }, null] }, TODAY)
  assert.deepEqual([plan.name, plan.start, plan.next, plan.days.length, plan.days[0].on], ['', TODAY, 8, 1, [6]])
  assert.deepEqual(plan.days[0].steps, [
    { key: 's2', x: 'barbell-bench', unit: 'reps', sets: 3, lo: 12, hi: 12, rest: 900 },
    { key: 's7', x: 'plank', unit: 's', sets: 3, lo: 30, hi: 30, rest: 60 },
  ])
  for (const junk of [null, 7, {}, { id: 'year' }, { id: 'my-<b>' }]) assert.equal(own.readPlan(junk, TODAY), null)
  for (const saved of [{ plans: 'x', starts: 3, exercises: [1], sessions: [] }, { plans: [{ id: 'my-1' }], starts: { year: { day: '2026-99-99', set: 1 } }, exercises: { 'x-1': { ar: 7 }, __proto__: { ar: 'x' } }, sessions: [], plan: 'my-7' }]) {
    const { state } = new Store(new Memory([['tamarini', JSON.stringify(saved)]]))
    assert.deepEqual([state.starts, state.exercises, state.plan], [{}, {}, null])
  }
})

test('a phone with the version before keeps its plan and its log', () => {
  const before = { version: 1, plan: 'push-pull-legs', since: '2026-12-01', sessions: [{ id: 'a', plan: 'push-pull-legs', week: 2, at: 3, day: '2026-12-30', sets: [{ step: '0', x: 'barbell-bench', w: 80, r: 8, time: 1 }] }], sound: false }
  const { state } = new Store(new Memory([['tamarini', JSON.stringify(before)]]))
  assert.deepEqual(state, { ...before, plans: [], starts: {}, exercises: {} })
  assert.deepEqual(upNext(planOf('push-pull-legs'), state.sessions, TODAY, state.since), { week: 2, at: 4, rest: null })
})

// ------------------------------------------------------------------ the exercises to choose from

test('every exercise that can be chosen has its names, its motion and its picture', () => {
  const { clips } = JSON.parse(readFileSync(new URL('../motion/index.json', import.meta.url), 'utf8'))
  const ids = GROUPS.flatMap((group) => group.ids)
  assert.equal(new Set(GROUPS.map(({ name }) => name)).size, GROUPS.length)
  const names = new Map()
  for (const x of new Set(ids)) {
    const { ar, en, group, clip } = EXERCISES[x] ?? assert.fail(x)
    assert.ok(ar && en && group && ENGLISH[x] === en, x)
    assert.ok(!/[a-z]/i.test(ar), ar)
    assert.ok(!names.has(ar), `${x} and ${names.get(ar)} are both called ${ar}`)
    names.set(ar, x)
    if (!clip) continue
    assert.ok(clips[clip], clip)
    assert.ok(PLANNED_CLIPS.includes(clip) || existsSync(new URL(`../motion/thumbs/${clip}.webp`, import.meta.url)), `no picture of ${clip}`)
  }
  for (const x of Object.keys(MORE)) assert.ok(ids.includes(x), `${x} is in no group`)
})

test('exercises are found by the words people use', () => {
  const found = `
    بنش = Barbell Bench Press
    بنش دمبل = Dumbbell Bench Press
    بنش مستوي = Barbell Bench Press
    بنش علوي = Incline Barbell Bench Press
    بنش سفلي = Decline Barbell Bench Press
    دمبل مستوي = Dumbbell Bench Press
    صدر جهاز = Smith Machine Bench Press
    ضغط = Push-Up
    بوش اب = Push-Up
    دبس = Parallel Bar Dips
    بك ديك = Pec Deck Fly
    كروس = Cable Pec Fly
    تفتيح دمبل = Dumbbell Chest Fly
    تفتيح خلفي = Dumbbell Rear Delt Fly
    سحب = Lat Pulldown
    سحب امامي = Lat Pulldown
    سحب ارضي = Seated Cable Row
    السحب الأرضي = Seated Cable Row
    منشار = Single-Arm Dumbbell Row
    تجديف = Barbell Bent Over Row
    عقله = Pull-Up
    عُقلة = Pull-Up
    بول اب = Pull-Up
    تشن اب = Chin-Up
    رفعة ميتة = Deadlift
    ديد لفت = Deadlift
    رومانيان = Romanian Deadlift
    هايبر = 45° Back Extension
    شراقز = Dumbbell Shrug
    عسكري = Barbell Overhead Press
    نشر جانبي = Dumbbell Lateral Raise
    رفرفة جانبية = Dumbbell Lateral Raise
    باي = Barbell Curl
    باي دمبل = Dumbbell Curl
    شاكوش = Hammer Curl
    ارتكاز = EZ-Bar Preacher Curl
    تراي = Rope Pushdown
    تراي فرنسي = Overhead Rope Extension
    جمجمة = EZ-Bar Skullcrusher
    سكوات = Barbell Squat
    سكوات امامي = Front Squat
    دفع رجول = Leg Press
    رفرفة ارجل = Leg Extension
    ليق كيرل = Lying Leg Curl
    بلقاري = Dumbbell Bulgarian Split Squat
    لنجز = Dumbbell Walking Lunge
    ثرست = Barbell Hip Thrust
    فخذ داخلي = Machine Hip Adduction
    بطات = Standing Calf Raise
    رفع رجول = Hanging Leg Raise
    خواصر = Russian Twist
    مشي = Treadmill Walk
    سيكل = Stationary Bike
    درج = Stair Climber
    تسخين = World's Greatest Stretch
    BENCH press = Barbell Bench Press
    pull up = Pull-Up
    lunges = Dumbbell Walking Lunge
    rdl = Romanian Deadlift`
  for (const line of found.trim().split('\n')) {
    const [text, en] = line.trim().split(' = ')
    assert.equal(EXERCISES[find(text)[0]]?.en, en, `${text}: ${find(text).slice(0, 5)}`)
  }
  // The group that is open comes first.
  assert.equal(EXERCISES[find('بنش', 'التراي')[0]].en, 'Close-Grip Bench Press')
  assert.equal(EXERCISES[find('تجديف', 'كارديو')[0]].en, 'Rowing Machine')
  // Half a word is enough, and a word that no exercise has does no harm.
  for (const text of ['سحب ار', 'تمرين سحب ارضي', 'سحب ارضي ممتاز']) assert.equal(EXERCISES[find(text)[0]].en, 'Seated Cable Row', text)
  assert.deepEqual([find(''), find('  '), find('شي مو موجود'), find('تمرين').filter((x) => !EXERCISES[x].own)], [[], [], [], []])
})

test('no word of the search is without an exercise, and every exercise is found by its name', () => {
  for (const line of SAID.trim().split(/\n+/)) for (const phrase of line.split(' = ')[1].split(', ')) assert.ok(find(phrase).length, `${phrase} (${line})`)
  for (const x of new Set(GROUPS.flatMap(({ ids }) => ids))) {
    const { ar, en } = EXERCISES[x]
    assert.equal(find(ar)[0], x, ar)
    assert.ok(find(en).slice(0, 6).includes(x), en)
  }
})
