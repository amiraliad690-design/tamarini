// Reads the tables of plans.js and works out which session comes next.
import { EXERCISES, named } from './exercises.js'
import { PLANS } from './plans.js'

export const planOf = (id) => PLANS.find((plan) => plan.id === id)

// ------------------------------------------------------------------ dates
// A day is written as 2026-12-31 and always means the day on this phone.

export const dayOf = (date = new Date()) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
export const noon = (day) => new Date(`${day}T12:00`)
export const weekday = (day) => noon(day).getDay()
const daysBetween = (from, to) => Math.round((noon(to) - noon(from)) / 864e5)

export function addDays(day, count) {
  const date = noon(day)
  date.setDate(date.getDate() + count)
  return dayOf(date)
}

/**
 * The day a session belongs to. It changes at four in the morning, because late training still belongs to the evening,
 * and a session that is going on at four keeps its day.
 */
export function trainingDay(sessions, now = new Date()) {
  const day = dayOf(new Date(now - 4 * 36e5))
  const last = sessions.at(-1)
  const goingOn = now.getHours() < 8 && last?.day === addDays(day, -1) && now - last.sets.at(-1).time < 2 * 36e5
  return goingOn ? last.day : day
}

/** The first and the last day of a week, for a plan that goes by date. */
export const datesOf = (plan, week) => [addDays(plan.start, 7 * (week - 1)), addDays(plan.start, 7 * week - 1)]

// ------------------------------------------------------------------ tables

const SET = /^(\d+)x(?:MAX|(\d+)(?:-(\d+))?)(H|step|s|m)?(?:\/(leg|hand))?$/
const AFTER = { D: 'drop', DD: 'drops', RP: 'pause' }

function readSets(text) {
  return text.split(' + ').flatMap((part) => {
    const [, count, lo, hi = lo, mark, side] = SET.exec(part.trim())
    const set = { lo: lo ? Number(lo) : null, hi: lo ? Number(hi) : null, heavy: mark === 'H', unit: mark === 'H' || !mark ? 'reps' : mark, side, max: !lo }
    return Array.from({ length: Number(count) }, () => set)
  })
}

/** The shortest and the longest rest in seconds, after the heavy set and after the others. */
function readRest(text) {
  const [heavy, other = heavy] = text.split('/').map((part) => {
    const [from, to = from] = part.split('-').map(Number)
    return [from, to]
  })
  return { heavy, other }
}

/** The exercises behind a name in a table, one list for each part that is done one after the other. */
function readName(text, alternative) {
  const [name, id] = text.split('=')
  const [, english, hint] = /^(.*?)(?:\s*\(([\u0600-\u06ff\s]+)\))?$/.exec(name)
  const option = (id, english) => ({ id, english, hint, alternative })
  const found = id ?? named(english)
  if (found.parts) return found.parts.map((part) => [option(named(part), part)])
  return [[found].flat().map((id) => option(id, english))]
}

const LETTERS = ['أ', 'ب']

/** The steps of one day. Two steps with the same `group` are done one after the other without rest. */
function readDay(table) {
  const steps = []
  let number = 0
  let group = null
  table.trim().split('\n').forEach((line, row) => {
    const [first, other, muscle, sets, rest, note = ''] = line.split('|').map((cell) => cell.trim())
    const [, letter = null, name] = /^(?:([A-D])\d: )?(.+)$/.exec(first)
    const [, work, after] = /^(.*?)(?: (DD|D|RP))?$/.exec(sets)
    const parts = readName(name, false)
    const works = work.split(' & ').map(readSets)
    const alternative = other ? readName(other, true)[0] : []
    if (!letter || letter !== group) number++
    group = letter
    parts.forEach((options, i) => {
      const last = i === parts.length - 1
      steps.push({
        key: i ? `${row}b` : `${row}`,
        number,
        letter: letter ? LETTERS[steps.at(-1)?.number === number ? 1 : 0] : parts.length > 1 ? LETTERS[i] : '',
        options: i ? options : [...options, ...alternative.map((o) => ({ ...o, whole: parts.length > 1 }))],
        sets: works[i],
        after: AFTER[after] ?? null,
        rest: readRest(last ? rest : '0'),
        muscle,
        note: i ? '' : note,
      })
    })
  })
  // The first of a pair has no rest of its own. When its partner is done already, the rest is the partner's.
  for (const step of steps) step.pair = steps.findLast((s) => s.number === step.number).rest.other
  return steps
}

/** What a week is about, and what is different in it: half the sets, lighter weights, no drop sets. */
export function phaseOf(plan, week) {
  const phase = plan.phases.find((p) => week >= p.from && week <= p.to)
  const change = plan.light?.weeks.includes(week) ? plan.light : phase
  return {
    name: change.name,
    about: change.about,
    of: phase.name,
    light: Boolean(change.light),
    notice: Boolean(change.light || change.notice),
    percent: Number(change.light) > 1 ? change.light : 100,
    half: Boolean(change.half),
    drops: change.drops !== false,
    top: change.top !== false,
    rest: Boolean(change.rest),
    table: phase.use ?? week,
  }
}

const sessions = new Map()

/** One session of a plan. `at` is the place in the order of the week, from 0. There is none in a week of rest. */
export function sessionOf(plan, week, at) {
  const key = `${plan.id} ${week} ${at}`
  if (!sessions.has(key)) {
    const phase = phaseOf(plan, week)
    const day = plan.order[at]
    const { days } = plan.blocks.find((b) => phase.table >= b.from && phase.table <= b.to)
    const steps = readDay(days[day]).map((step) => {
      const sets = phase.top ? step.sets : step.sets.filter((set) => !set.heavy)
      return {
        ...step,
        sets: phase.half ? sets.slice(0, Math.ceil(sets.length / 2)) : sets,
        after: phase.drops || step.after === 'pause' ? step.after : null,
      }
    })
    sessions.set(key, { plan, week, at, day, phase, steps, ...plan.days[day] })
  }
  return sessions.get(key)
}

/** The sets of a step for the exercise that was picked, where the file gives a number for it. */
export function setsFor(step, { id, whole }) {
  const { unit } = EXERCISES[id]
  return !unit || (unit === step.sets[0].unit && !whole) ? step.sets : step.sets.map((set) => ({ ...set, lo: null, hi: null, unit }))
}

/** "drop", "drops", "pause" or null: what follows the last set. */
export function afterFor(plan, step, { id }) {
  return step.after?.startsWith('drop') && plan.noDrops?.includes(id) ? null : step.after
}

/** Without the second half of a pair whose alternative stands for both. */
export function visible(steps, picked) {
  const gone = new Set(steps.filter((step) => picked(step).whole).map((step) => step.key + 'b'))
  return steps.filter((step) => !gone.has(step.key))
}

// ------------------------------------------------------------------ what comes next

const nextWeek = (plan, week) => (week < plan.weeks ? week + 1 : (plan.restart ?? week))

/** The week of a plan that goes by date. After the last week it starts again, as the plan says. */
const weeksSince = (plan, day) => Math.max(0, Math.floor(daysBetween(plan.start, day) / 7))
const turn = (week, weeks) => (((week - 1) % weeks) + weeks) % weeks + 1

/**
 * The session for a day, worked out from what was logged: the one started that day, or else the next in the order.
 * `since` is the day the plan was switched on. `rest` is set when the plan says to rest.
 */
export function upNext(plan, logged, day, since = '') {
  const last = logged.filter((s) => s.plan === plan.id && s.day <= day).at(-1)
  if (last?.day === day) return { week: last.week, at: last.at, rest: null }

  const size = plan.order.length
  const next = last && { week: last.at + 1 < size ? last.week : nextWeek(plan, last.week), at: (last.at + 1) % size }
  const planned = plan.week?.[weekday(day)]

  if (plan.start) {
    // The week goes by date, moved by as much as the last session was off.
    const shift = last ? last.week - 1 - weeksSince(plan, last.day) : 0
    const week = turn(weeksSince(plan, day) + 1 + shift, plan.weeks)
    const recent = last && daysBetween(last.day, day) <= 7
    const at = recent ? next.at : (planned ?? upcoming(plan, day))
    const phase = phaseOf(plan, week)
    return { week, at, rest: phase.rest ? phase.about : (plan.rest[weekday(day)] ?? null) }
  }
  if (plan.week) {
    return { ...(next ?? { week: 1, at: planned ?? upcoming(plan, day) }), rest: plan.rest[weekday(day)] ?? null }
  }
  // Front and back: every stretch of work starts with the front day, and never three days in a row.
  const trained = (back) => logged.some((s) => s.day === addDays(day, -back))
  const rest = trained(1) && trained(2) ? 'لا تتمرن ثلاث أيام ورا بعض. مشي خفيف إذا تبي.' : null
  if (!next) return { week: 1, at: 0, rest }
  if (last.day < since && next.at % 2) return { week: next.at + 1 < size ? next.week : nextWeek(plan, next.week), at: (next.at + 1) % size, rest }
  return { ...next, rest }
}

/** The place in the order of the next training day, for a plan with fixed days. */
function upcoming(plan, day) {
  for (let i = 0; i < 7; i++) {
    const at = plan.week[weekday(addDays(day, i))]
    if (at !== undefined) return at
  }
}

/** The next session after a day, with the day for it. */
export function coming(plan, logged, day, since) {
  for (let i = 1; i <= 14; i++) {
    const date = addDays(day, i)
    const next = upNext(plan, logged, date, since)
    if (!next.rest) return { ...next, day: date }
  }
}

/**
 * Where to go after a set: the index of the next step and the rest before it, both null when all is done.
 * `done` has the number of logged sets of every step.
 */
export function follow(steps, done, at) {
  const step = steps[at]
  const open = (i) => done[i] < steps[i].sets.length
  const partner = steps.findIndex((s, i) => i !== at && s.number === step.number)
  const behind = partner >= 0 && open(partner) && done[partner] < done[at]
  let next = null
  if (behind || (partner >= 0 && partner < at && open(partner))) next = partner // the other half, or the next round
  else if (open(at)) next = at
  else if (partner >= 0 && open(partner)) next = partner
  else {
    for (let i = 1; i < steps.length && next === null; i++) if (open((at + i) % steps.length)) next = (at + i) % steps.length
  }
  if (next === null) return { next, rest: null }
  const heavy = step.sets[done[at] - 1]?.heavy
  let rest = step.rest[heavy ? 'heavy' : 'other']
  if (!rest[0]) rest = behind ? null : step.pair
  return { next, rest }
}
