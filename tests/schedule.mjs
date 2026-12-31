import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { test } from 'node:test'
import { EXERCISES } from '../js/exercises.js'
import { PLANS } from '../js/plans.js'
import { coming, follow, phaseOf, planOf, sessionOf, setsFor, trainingDay, upNext, visible } from '../js/schedule.js'
import { MISTAKES, MUSCLES, readNumber, restText, setCount, setsText } from '../js/words.js'

const [A, B, C] = PLANS
const plain = (text) => text.replace(/[\u2066\u2069]/g, '')
const every = (visit) => {
  for (const plan of PLANS) {
    for (let week = 1; week <= plan.weeks; week++) if (!phaseOf(plan, week).rest) plan.order.forEach((_, at) => visit(sessionOf(plan, week, at)))
  }
}
const log = (plan, week, at, day) => ({ id: day, plan: plan.id, week, at, day, sets: [{ step: '0', x: 'leg-press', w: 50, r: 8, time: 1 }] })

test('every session of every week can be read', () => {
  let count = 0
  every(({ steps, phase }) => {
    count++
    assert.ok(phase.name && phase.about)
    for (const step of steps) {
      assert.ok(step.sets.length >= 1 && step.sets.length <= 4)
      assert.ok(step.muscle && step.options.length)
      for (const option of step.options) {
        assert.ok(EXERCISES[option.id], option.id)
        assert.ok(setsText(setsFor(step, option), step.after))
      }
      assert.ok(restText(step.rest, step.letter))
    }
    assert.equal(new Set(steps.map((s) => s.key)).size, steps.length)
  })
  assert.equal(count, 6 * 4 + 4 * 6 + 51 * 5)
})

test('the front and back days have as many sets as the file says', () => {
  const total = (at) => sessionOf(A, 2, at).steps.reduce((n, step) => n + step.sets.length, 0)
  assert.equal(total(0), 24)
  assert.equal(total(1), 25)
})

test('the sets read as in the files', () => {
  const text = (plan, week, at, i, option = 0) => {
    const step = sessionOf(plan, week, at).steps[i]
    return plain(setsText(setsFor(step, step.options[option]), step.after))
  }
  assert.equal(text(A, 2, 0, 0), '1 × 6–8 ثقيلة + 3 × 8–10')
  assert.equal(text(A, 2, 0, 3), '3 × 12–15، والأخيرة دروب ست')
  assert.equal(text(A, 1, 0, 3), '3 × 12–15')
  assert.equal(text(A, 6, 0, 0), '1 × 6–8 ثقيلة + 1 × 8–10')
  assert.equal(text(B, 1, 2, 6), '3 × 45 ثانية')
  assert.equal(text(B, 2, 2, 1), '3 × 8 لكل رجل')
  assert.equal(text(B, 3, 2, 4), '3 × 10 خطوات لكل رجل')
  assert.equal(text(B, 3, 0, 6), 'مجموعتين لأقصى عدد')
  assert.equal(text(B, 4, 2, 0), '3 × 15، والأخيرة دروب ست مرتين')
  assert.equal(text(B, 4, 0, 3), '3 × 12 + توقف 10 ث + لأقصى عدد')
  assert.equal(text(C, 17, 4, 6), '3 × 30 متر')
  assert.equal(text(C, 33, 4, 7), '3 × 40 متر')
  assert.equal(text(C, 17, 4, 5, 1), '3 مجموعات') // the plate pinch has no time in the file
  assert.equal(text(C, 50, 0, 0), '3 × 6–8')
  assert.equal(text(C, 24, 0, 0), '1 × 4–6 ثقيلة + 1 × 6–8')
})

test('the rest reads as in the files', () => {
  const rest = (plan, week, at, i) => restText(sessionOf(plan, week, at).steps[i].rest, sessionOf(plan, week, at).steps[i].letter)
  assert.equal(rest(A, 2, 0, 0), 'من دقيقتين إلى 3 دقائق')
  assert.equal(rest(A, 2, 1, 1), 'من 90 ثانية إلى دقيقتين')
  assert.equal(rest(A, 2, 0, 5), 'بدون راحة، على طول للتمرين ب')
  assert.equal(rest(C, 17, 0, 0), '3 دقائق بعد الثقيلة، ودقيقتين بعد الباقي')
  assert.equal(rest(C, 33, 0, 0), '3 دقائق ونص بعد الثقيلة، ودقيقتين ونص بعد الباقي')
})

test('weeks that are different', () => {
  assert.deepEqual([8, 16, 24, 32, 40, 48].map((w) => phaseOf(C, w).percent), Array(6).fill(60))
  assert.equal(phaseOf(C, 50).percent, 70)
  assert.equal(phaseOf(C, 52).rest, true)
  assert.equal(phaseOf(C, 49).notice, true)
  assert.equal(phaseOf(A, 6).percent, 100)
})

test('front and back: the order, the weeks and the rest days', () => {
  assert.deepEqual(upNext(A, [], '2027-01-03'), { week: 1, at: 0, rest: null })
  const logged = [log(A, 1, 0, '2027-01-03')]
  assert.equal(upNext(A, logged, '2027-01-03').at, 0)
  assert.equal(upNext(A, logged, '2027-01-04').at, 1)
  logged.push(log(A, 1, 1, '2027-01-04'))
  assert.match(upNext(A, logged, '2027-01-05').rest, /ثلاث أيام/)
  assert.equal(upNext(A, logged, '2027-01-06').rest, null)
  // A new stretch of work starts with the front day.
  const odd = [log(A, 1, 0, '2027-01-03')]
  assert.deepEqual(upNext(A, odd, '2027-01-20', '2027-01-20'), { week: 1, at: 2, rest: null })
  const late = [log(A, 1, 2, '2027-01-03')]
  assert.deepEqual(upNext(A, late, '2027-01-20', '2027-01-20'), { week: 2, at: 0, rest: null })
  // After week 6 comes week 2.
  assert.deepEqual(upNext(A, [log(A, 6, 3, '2027-01-03')], '2027-01-05'), { week: 2, at: 0, rest: null })
})

test('push, pull, legs: by the day of the week first, then in order, and never on Friday', () => {
  assert.equal(upNext(B, [], '2027-01-02').at, 0) // Saturday
  assert.equal(upNext(B, [], '2027-01-07').at, 5) // Thursday
  assert.deepEqual(upNext(B, [], '2027-01-08'), { week: 1, at: 0, rest: 'استشفاء كامل، ومشي خفيف اختياري' }) // Friday
  assert.deepEqual(upNext(B, [log(B, 1, 1, '2027-01-03')], '2027-01-06'), { week: 1, at: 2, rest: null })
  assert.deepEqual(upNext(B, [log(B, 1, 5, '2027-01-07')], '2027-01-09'), { week: 2, at: 0, rest: null })
  assert.deepEqual(upNext(B, [log(B, 4, 5, '2027-01-07')], '2027-01-09'), { week: 1, at: 0, rest: null })
})

test('the next session and its day', () => {
  // Thursday, then Friday is for rest.
  assert.deepEqual(coming(B, [log(B, 1, 5, '2027-01-07')], '2027-01-07'), { week: 2, at: 0, rest: null, day: '2027-01-09' })
  // Two days in a row, then a day of rest.
  const two = [log(A, 1, 0, '2027-01-03'), log(A, 1, 1, '2027-01-04')]
  assert.deepEqual(coming(A, two, '2027-01-04'), { week: 1, at: 2, rest: null, day: '2027-01-06' })
  // The week of rest at the end of the year, then the first week again.
  assert.deepEqual(coming(C, [], '2027-08-28'), { week: 1, at: 0, rest: null, day: '2027-09-04' })
})

test('late training belongs to the evening before', () => {
  const at = (time) => new Date(`2027-01-08T${time}`)
  assert.equal(trainingDay([], at('01:30')), '2027-01-07')
  assert.equal(trainingDay([], at('04:01')), '2027-01-08')
  const session = { ...log(A, 1, 0, '2027-01-07'), sets: [{ time: at('03:50').getTime() }] }
  assert.equal(trainingDay([session], at('04:20')), '2027-01-07')
  assert.equal(trainingDay([session], at('06:20')), '2027-01-08')
})

test('the year: weeks by date, sessions in order', () => {
  const at = (day, logged = []) => upNext(C, logged, day)
  assert.deepEqual(at('2026-09-05'), { week: 1, at: 0, rest: null })
  assert.deepEqual(at('2026-12-25'), { week: 16, at: 0, rest: 'راحة كاملة' })
  assert.equal(at('2026-12-26').week, 17)
  assert.deepEqual(at('2026-12-31'), { week: 17, at: 4, rest: null })
  assert.equal(at('2027-08-06').week, 48)
  assert.equal(at('2027-08-30').week, 52)
  assert.match(at('2027-08-30').rest, /مشي وسباحة/)
  assert.equal(at('2027-09-04').week, 1)
  // Legs were missed on Monday: they come on Wednesday.
  assert.equal(at('2026-12-30', [log(C, 17, 1, '2026-12-27')]).at, 2)
  // After a long break the day of the week counts again.
  assert.equal(at('2026-12-30', [log(C, 15, 1, '2026-12-13')]).at, 3)
  // Whoever is some weeks behind stays that far behind.
  assert.equal(at('2027-01-02', [log(C, 3, 4, '2026-12-31')]).week, 4)
})

test('from one set to the next', () => {
  const { steps } = sessionOf(A, 2, 0)
  const done = steps.map(() => 0)
  const go = (i) => (done[i]++, follow(steps, done, i))
  assert.deepEqual(go(0), { next: 0, rest: [120, 180] })
  go(0), go(0)
  assert.deepEqual(go(0), { next: 1, rest: [120, 180] })
  done[1] = 3, done[2] = 3, done[3] = 3, done[4] = 2
  assert.deepEqual(go(5), { next: 6, rest: null }) // the superset
  assert.deepEqual(go(6), { next: 5, rest: [90, 90] })
  go(5), go(6), go(5)
  assert.deepEqual(go(6), { next: 7, rest: [90, 90] })
  done[7] = 2
  assert.deepEqual(go(7), { next: null, rest: null })
  // Skipped exercises come back at the end.
  done[2] = 1
  assert.equal(follow(steps, done, 7).next, 2)
})

test('an alternative for a pair stands for both', () => {
  const { steps } = sessionOf(C, 17, 4)
  assert.equal(visible(steps, (step) => step.options[0]).length, 8)
  const seen = visible(steps, (step) => (step.key === '5' ? step.options[1] : step.options[0]))
  assert.deepEqual(seen.map((s) => s.key), ['0', '1', '2', '3', '4', '5', '6'])
  assert.deepEqual(follow(seen, [4, 3, 3, 3, 4, 1, 0], 5), { next: 5, rest: [45, 45] })
})

test('every motion of the plans is packed, and has Arabic words', () => {
  const { clips, rigs, equipment } = JSON.parse(readFileSync(new URL('../motion/index.json', import.meta.url)))
  const none = new Set()
  every(({ steps }) => {
    for (const { id } of steps.flatMap((s) => s.options)) {
      const { clip } = EXERCISES[id]
      if (clip) assert.ok(clips[clip], clip)
      else none.add(id)
    }
  })
  assert.deepEqual([...none], ['ab-wheel'])
  const there = (path) => assert.ok(existsSync(new URL(`../motion/${path}.bin`, import.meta.url)), path)
  for (const [id, clip] of Object.entries(clips)) {
    there(`clips/${id}`)
    assert.ok(rigs[clip.rig])
    for (const name of clip.equipment) assert.ok(equipment[name])
    for (const [muscle] of clip.muscles) assert.ok(MUSCLES[muscle], muscle)
    for (const [, , label] of clip.mistakes) assert.ok(MISTAKES[label], label)
  }
  Object.keys(rigs).forEach((name) => there(`rigs/${name}`))
  Object.keys(equipment).forEach((name) => there(`equipment/${name}`))
})

test('no English words in the Arabic texts', () => {
  const latin = /[A-Za-z]/
  every(({ steps, phase, plan, title, focus, tip = '' }) => {
    for (const text of [phase.name, phase.about, phase.of, title, focus, tip, plan.name, plan.about]) assert.doesNotMatch(text, latin)
    for (const step of steps) for (const text of [step.muscle, step.note, setsText(step.sets, step.after)]) assert.doesNotMatch(text, latin)
  })
  for (const plan of PLANS) for (const text of [...plan.warmup, ...plan.rules.flat(2)]) assert.doesNotMatch(text, latin)
  for (const e of Object.values(EXERCISES)) for (const text of [e.ar, e.short ?? '', e.diff ?? '']) assert.doesNotMatch(text, latin)
})

test('numbers as people type them', () => {
  assert.equal(readNumber('112.5'), 112.5)
  assert.equal(readNumber(' ١١٢٫٥ '), 112.5)
  assert.equal(readNumber('12,5'), 12.5)
  assert.equal(readNumber('۸'), 8)
  assert.equal(readNumber('7.'), 7)
  assert.equal(readNumber(''), null)
  assert.equal(readNumber('abc'), null)
  assert.equal(readNumber('1.2.3'), null)
  assert.equal(setCount(2), 'مجموعتين')
  assert.equal(setCount(10), '10 مجموعات')
  assert.equal(setCount(24), '24 مجموعة')
})

test('plans are found by name', () => assert.equal(planOf('year'), C))
