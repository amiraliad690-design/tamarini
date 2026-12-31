// The schedules people write themselves: how they are kept, how they are changed, and how they become plans like those of plans.js.
//
// { id, name, start, edited, removed, next, days, gone }
//   start    the first day of week 1
//   edited   when it was changed last. The newer one counts when a backup has another version of it
//   removed  it was deleted, but something was logged for it
//   next     the number for the next day or exercise. A number is never used twice, so the log always finds what it belongs to
//   days     in their order: { n, title, on, steps, gone }. "on" has the weekdays, 0 for Sunday
//   steps    in their order: { key, x, unit, sets, lo, hi, rest }, and where it was chosen
//            max (as many as possible), drop (drop set after the last set), pair (together with the next one), note
//   gone     what was taken out after something was logged for it
import { EXERCISES } from './exercises.js'
import { dayCount } from './words.js'

const MINE = /^my-[a-z0-9]+$/
const DAY = /^2\d{3}-\d\d-\d\d$/
/** The week starts on Saturday. */
export const WEEK = [6, 0, 1, 2, 3, 4, 5]
/** The most of everything, so that a slip of the finger does not make a schedule nobody can open. */
const MOST = { days: 14, steps: 30, name: 30, note: 200 }

/** The smallest and the largest number of every field. */
export const RANGE = { sets: [1, 12], rest: [0, 900], reps: [1, 200], s: [5, 3600], m: [5, 20000], min: [1, 600] }

/** How far plus and minus go. */
export function stepOf(what, value, by) {
  if (what === 'rest') return 15
  if (what === 's' || what === 'm') return 5
  if (what === 'min') return value + Math.min(by, 0) < 10 ? 1 : 5
  return 1
}

const limit = (value, [least, most]) => Math.min(most, Math.max(least, Math.round(value)))
const number = (value, range, otherwise) => (typeof value === 'number' && Number.isFinite(value) ? limit(value, range) : otherwise)
const text = (value, most) => (typeof value === 'string' ? value.slice(0, most) : '')

/** For these two, the tables of plans.js say what they are counted in, and not exercises.js. */
const COUNTED = { plank: 's', 'farmers-carry': 'm' }
/** What an exercise is counted in, when nothing else was chosen. */
const unitOf = (x) => EXERCISES[x].unit ?? COUNTED[x] ?? 'reps'

/** The numbers a new exercise starts with. */
const FIRST = {
  reps: { sets: 3, lo: 8, hi: 12, rest: 90 },
  s: { sets: 3, lo: 30, hi: 30, rest: 60 },
  m: { sets: 3, lo: 20, hi: 20, rest: 90 },
  min: { sets: 1, lo: 20, hi: 20, rest: 0 },
}
const firstOf = (x, unit) => ({ ...FIRST[unit], ...(EXERCISES[x].bare && unit !== 'min' && { sets: 2, rest: 0 }), ...(EXERCISES[x].bare && unit === 'reps' && { lo: 10, hi: 10 }) })

// ------------------------------------------------------------------ changes

export const newPlan = (start, now = Date.now()) => ({ id: `my-${now.toString(36)}`, name: '', start, edited: now, next: 1, days: [], gone: [] })

export const canAddDay = (plan) => plan.days.length < MOST.days
export const canAddStep = (day) => day.steps.length < MOST.steps

export function addDay(plan) {
  const day = { n: plan.next++, title: '', on: [], steps: [], gone: [] }
  plan.days.push(day)
  return day
}

/** The same day once more, without its weekdays. */
export function copyDay(plan, day) {
  const copy = structuredClone(day)
  Object.assign(copy, { n: plan.next++, on: [], gone: [] })
  for (const step of copy.steps) step.key = `s${plan.next++}`
  plan.days.splice(plan.days.indexOf(day) + 1, 0, copy)
  return copy
}

/** Adds an exercise. It takes the numbers of the last one that is counted the same way. */
export function addStep(plan, day, x) {
  const unit = unitOf(x)
  const { sets, lo, hi, rest } = day.steps.findLast((s) => alike(s, { x, unit })) ?? firstOf(x, unit)
  const step = { key: `s${plan.next++}`, x, unit, sets, lo, hi, rest }
  day.steps.push(step)
  return step
}

/** Puts another exercise in the place of one. It keeps the numbers when it is counted the same way. */
export function replaceStep(plan, day, step, x, used) {
  const unit = unitOf(x)
  const next = { ...step, key: `s${plan.next++}`, x, unit, ...(unit !== step.unit && firstOf(x, unit)) }
  const at = day.steps.indexOf(step)
  removeStep(day, step, used)
  day.steps.splice(at, 0, next)
  return next
}

/** Takes an exercise out. `used` has the days and the exercises that something was logged for. They stay for the log. */
export function removeStep(day, step, used) {
  day.steps = day.steps.filter((s) => s !== step)
  if (used.steps.has(step.key)) day.gone.push(step)
}

export function removeDay(plan, day, used) {
  plan.days = plan.days.filter((d) => d !== day)
  if (used.days.has(day.n)) plan.gone.push(day)
}

/** Moves something one place up or down in its list. */
export function shift(list, item, by) {
  const from = list.indexOf(item)
  const to = from + by
  if (to < 0 || to >= list.length) return
  list[from] = list[to]
  list[to] = item
}

/** Puts a day on a weekday, or takes it off. Returns the day that had the weekday until now. */
export function toggleWeekday(plan, day, weekday) {
  if (day.on.includes(weekday)) return void (day.on = day.on.filter((d) => d !== weekday))
  const other = plan.days.find((d) => d.on.includes(weekday))
  if (other) other.on = other.on.filter((d) => d !== weekday)
  day.on = WEEK.filter((d) => d === weekday || day.on.includes(d))
  return other
}

/** Changes a number. The two ends of a range push each other along. */
export function setNumber(step, field, value) {
  step[field] = limit(value, RANGE[field === 'lo' || field === 'hi' ? step.unit : field])
  if (field === 'lo') step.hi = Math.max(step.lo, step.hi)
  if (field === 'hi') step.lo = Math.min(step.lo, step.hi)
}

export const setUnit = (step, unit) => Object.assign(step, { unit, lo: FIRST[unit].lo, hi: FIRST[unit].hi })

/** Whether two exercises are counted the same way, so that the numbers of one also suit the other. */
const alike = (a, b) => a.unit === b.unit && Boolean(EXERCISES[a.x].bare) === Boolean(EXERCISES[b.x].bare)

/** The other exercises of a day that can have the same numbers. */
export const likeIt = (day, step) => day.steps.filter((s) => s !== step && alike(s, step))

export function applyToAll(day, step) {
  const { sets, lo, hi, rest, max } = step
  for (const other of likeIt(day, step)) Object.assign(other, { sets, lo, hi, rest, max })
}

/** The places where a pair begins: two exercises that are done one after the other. */
export function pairsOf(steps) {
  const first = new Set()
  steps.forEach((step, i) => step.pair && i + 1 < steps.length && !first.has(i - 1) && first.add(i))
  return first
}

// ------------------------------------------------------------------ as a plan

export const nameOf = (plan) => plan.name.trim() || 'جدولي'
export function titleOf(plan, day) {
  const at = plan.days.indexOf(day)
  return day.title.trim() || (at < 0 ? 'يوم محذوف' : `اليوم ${at + 1}`)
}

/** The parts of the body a day is for. */
export const focusOf = (day) => [...new Set(day.steps.flatMap(({ x }) => EXERCISES[x].group ?? []))].join('، ')

function sessionOf(plan, day) {
  const pairs = pairsOf(day.steps)
  let number = 0
  const steps = day.steps.map((step, i) => {
    const second = pairs.has(i - 1)
    if (!second) number++
    return ready(step, { number, letter: pairs.has(i) ? 'أ' : second ? 'ب' : '', rest: pairs.has(i) ? 0 : step.rest })
  })
  for (const step of steps) step.pair = steps.findLast((s) => s.number === step.number).rest.other
  const gone = day.gone.map((step) => ({ ...ready(step, { number: step.key, letter: '', rest: step.rest }), gone: true }))
  return { title: titleOf(plan, day), focus: focusOf(day), steps: [...steps, ...gone] }
}

function ready({ key, x, unit, sets, lo, hi, max, drop, note = '' }, { number, letter, rest }) {
  const { en = '', group = '', bare } = EXERCISES[x]
  const set = { lo: max ? null : lo, hi: max ? null : hi, heavy: false, unit, max: Boolean(max) }
  return {
    ...{ key, number, letter, note, muscle: bare ? '' : group, own: true },
    options: [{ id: x, english: en, alternative: false }],
    sets: Array.from({ length: sets }, () => set),
    after: drop ? 'drop' : null,
    rest: { heavy: [rest, rest], other: [rest, rest] },
  }
}

/** The schedule in the shape that schedule.js reads. Days without exercises are left out until they have some. */
export function planFrom(own) {
  const days = own.days.filter((day) => day.steps.length)
  const all = [...own.days, ...own.gone]
  const week = Object.fromEntries(days.flatMap((day) => day.on.map((weekday) => [weekday, day.n])))
  const weekdays = Object.keys(week).length
  return {
    id: own.id,
    own: true,
    removed: own.removed,
    name: nameOf(own),
    about: !days.length ? 'ما فيه تمارين للحين' : weekdays ? `${dayCount(weekdays)} بالأسبوع` : `${dayCount(days.length)} ورا بعض، بدون أيام ثابتة`,
    weeks: Infinity,
    start: own.start,
    begin: { day: own.start },
    order: Object.fromEntries(all.map(({ n }) => [n, n])),
    sequence: days.map(({ n }) => n),
    week: weekdays ? week : null,
    days: Object.fromEntries(all.map((day) => [day.n, sessionOf(own, day)])),
    phases: [{ from: 1, to: Infinity, name: '', about: '' }],
    raise: { leg: 2.5, other: 2.5, db: 1, kb: 4 },
    warmup: [],
    rules: [],
  }
}

// ------------------------------------------------------------------ from the phone or from a backup

function readStep(step) {
  if (!step || typeof step.key !== 'string' || !Object.hasOwn(EXERCISES, step.x)) return null
  const unit = Object.hasOwn(FIRST, step.unit) ? step.unit : unitOf(step.x)
  const first = firstOf(step.x, unit)
  const lo = number(step.lo, RANGE[unit], first.lo)
  return {
    ...{ key: step.key, x: step.x, unit },
    sets: number(step.sets, RANGE.sets, first.sets),
    lo,
    hi: Math.max(lo, number(step.hi, RANGE[unit], first.hi)),
    rest: number(step.rest, RANGE.rest, first.rest),
    ...(step.max && { max: true }),
    ...(step.drop && { drop: true }),
    ...(step.pair && { pair: true }),
    ...(text(step.note, MOST.note) && { note: text(step.note, MOST.note) }),
  }
}

const list = (value) => (Array.isArray(value) ? value : [])

function readDay(day) {
  if (!Number.isInteger(day?.n) || day.n < 1) return null
  return {
    n: day.n,
    title: text(day.title, MOST.name),
    on: WEEK.filter((weekday) => list(day.on).includes(weekday)),
    steps: list(day.steps).map(readStep).filter(Boolean),
    gone: list(day.gone).map(readStep).filter(Boolean),
  }
}

/** Brings a saved schedule into its shape, or returns null when it is none. */
export function readPlan(plan, today) {
  if (!MINE.test(plan?.id)) return null
  const days = list(plan.days).map(readDay).filter(Boolean)
  const gone = list(plan.gone).map(readDay).filter(Boolean)
  const all = [...days, ...gone]
  const taken = all.flatMap((day) => [day.n, ...[...day.steps, ...day.gone].map((step) => Number(step.key.slice(1)) || 0)])
  return {
    id: plan.id,
    name: text(plan.name, MOST.name),
    start: isDay(plan.start) ? plan.start : today,
    edited: number(plan.edited, [0, Infinity], 0),
    ...(plan.removed && { removed: true }),
    next: Math.max(1, Number.isInteger(plan.next) ? plan.next : 1, ...taken.map((n) => n + 1)),
    days,
    gone,
  }
}

export const isMine = (id) => MINE.test(id)
export const isDay = (day) => DAY.test(day) && !Number.isNaN(Date.parse(day))

/** The newer of two versions of a schedule, with what only the other one has kept for the log. */
export function merged(one, other) {
  const [newer, older] = one.edited >= other.edited ? [one, other] : [other, one]
  const plan = structuredClone(newer)
  plan.next = Math.max(newer.next, older.next)
  for (const day of [...older.days, ...older.gone]) {
    const here = [...plan.days, ...plan.gone].find(({ n }) => n === day.n)
    if (!here) {
      plan.gone.push(structuredClone(day))
      continue
    }
    const keys = new Set([...here.steps, ...here.gone].map(({ key }) => key))
    here.gone.push(...[...day.steps, ...day.gone].filter(({ key }) => !keys.has(key)))
  }
  return plan
}

/** Whether nothing was written yet. */
export const isEmpty = ({ name, days, gone }) => !name.trim() && !gone.length && days.every((day) => !day.title.trim() && !day.steps.length && !day.gone.length)

/** A day that the log knows and the schedule does not. */
export const lostDay = (n) => ({ n, title: '', on: [], steps: [], gone: [] })
