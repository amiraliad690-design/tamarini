// What was lifted before, and what to put in front of the next set.
import { EXERCISES } from './exercises.js'
import { phaseOf, planOf, sessionOf, setsFor } from './schedule.js'

const same = (sets, heavy) => sets.filter((set) => Boolean(set.heavy) === Boolean(heavy))
const heaviest = (sets) => sets.reduce((best, set) => ((set.w ?? 0) > (best?.w ?? -1) ? set : best), null)

/** The sessions with an exercise, newest first, with its sets only. */
export function history(sessions, x) {
  return sessions
    .filter((session) => session.sets.some((set) => set.x === x))
    .map((session) => ({
      session,
      light: phaseOf(planOf(session.plan), session.week).light,
      sets: session.sets.filter((set) => set.x === x),
    }))
    .reverse()
}

/** The best set: the most weight, or the least help, and then the most repetitions. */
export function best(sets, x) {
  const better = (a, b) => {
    const more = ((a.w ?? 0) - (b.w ?? 0)) * (EXERCISES[x].help ? -1 : 1)
    return more ? more > 0 : a.r > b.r
  }
  return sets.reduce((top, set) => (!top || better(set, top) ? set : top), null)
}

/** Whether all heavy sets, or all other sets, of that session reached the top of the range in the plan. */
function reachedTop({ session, sets }, heavy) {
  const { steps } = sessionOf(planOf(session.plan), session.week, session.at)
  const step = steps.find((s) => s.key === sets[0].step)
  const option = step?.options.find((o) => o.id === sets[0].x)
  if (!option) return false
  const planned = same(setsFor(step, option), heavy)
  const done = same(sets, heavy)
  return planned.length > 0 && planned[0].unit === 'reps' && Boolean(planned[0].hi) && done.length >= planned.length && done.every((set) => set.r >= planned[0].hi)
}

/** The weight step of the buttons: dumbbells go up by one, kettlebells by four, plates and stacks by two and a half. */
export const grain = (x) => (EXERCISES[x].db ? 1 : EXERCISES[x].kb ? 4 : 2.5)
const lighter = (kg, x) => Math.floor(kg / grain(x)) * grain(x)

/**
 * The weight and the number for the next set, from today's sets, from the last time and from the plan.
 * `raise` is the number of kilos to add when the plan says it is time for more.
 */
export function suggest({ plan, phase, sets, x, logged, earlier }) {
  const index = logged.length
  const set = sets[Math.min(index, sets.length - 1)]
  const heavy = index < sets.length && set.heavy
  const today = same(logged.filter((s) => s.x === x), heavy)
  const before = earlier.find((h) => !h.light)
  const last = before ? same(before.sets, heavy) : []

  let w = null
  let raise = null
  if (today.length) {
    w = today.at(-1).w
  } else if (before) {
    const from = last.at(-1) ?? heaviest(before.sets)
    // The sets after the heavy one take a tenth less.
    const share = (last.length || heavy ? 1 : 0.9) * (phase.percent / 100)
    w = from.w && share < 1 ? lighter(from.w * share, x) : from.w
    if (last.length && !phase.light && reachedTop(before, heavy)) {
      const { leg, db, kb } = EXERCISES[x]
      const { raise: by } = plan
      raise = ((db && by.db) || (kb && by.kb) || (leg ? by.leg : by.other)) * (EXERCISES[x].help ? -1 : 1)
    }
  } else if (logged.some((s) => s.x === x && s.w)) {
    w = lighter(heaviest(logged.filter((s) => s.x === x)).w * 0.9, x)
  }

  let r = last[today.length]?.r ?? today.at(-1)?.r ?? last.at(-1)?.r ?? set.lo
  if (r !== null && set.lo) r = Math.min(set.hi, Math.max(set.lo, r))
  return { w, r, raise }
}
