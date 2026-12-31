// A finished session as text, for sending it to a coach.
import { EXERCISES } from './exercises.js'
import { planOf, sessionOf } from './schedule.js'
import { dateText, loggedText, setCount } from './words.js'

/** The exercises of a logged session in the order of the plan, each with its sets. What the plan does not know comes last. */
export function exercisesOf(session) {
  const { steps } = sessionOf(planOf(session.plan), session.week, session.at)
  const lost = new Set(session.sets.map((set) => set.step))
  for (const { key } of steps) lost.delete(key)
  const groups = new Map()
  for (const step of [...steps, ...[...lost].map((key) => ({ key, options: [] }))]) {
    for (const set of session.sets.filter((s) => s.step === step.key)) {
      const key = `${step.key} ${set.x}`
      if (!groups.has(key)) groups.set(key, { x: set.x, step, option: step.options.find((o) => o.id === set.x), sets: [] })
      groups.get(key).sets.push(set)
    }
  }
  return [...groups.values()]
}

export const titleOf = ({ plan, at }) => planOf(plan).days[planOf(plan).order[at]].title

/** Minutes between the first and the last set, or null when they were not logged on the day itself. */
export function minutesOf({ sets }) {
  const minutes = Math.round((Math.max(...sets.map((s) => s.time)) - Math.min(...sets.map((s) => s.time))) / 6e4)
  return minutes >= 5 && minutes <= 240 ? minutes : null
}

export function sessionText(session) {
  const plan = planOf(session.plan)
  const lines = [
    titleOf(session),
    dateText(session.day, { year: true }),
    `${plan.name}، الأسبوع ${session.week}`,
    setCount(session.sets.length),
  ]
  for (const { x, option, sets } of exercisesOf(session)) {
    lines.push(
      '',
      EXERCISES[x].ar + (sets.some((s) => s.alt) ? ' (ب)' : ''),
      ...(option?.english ? [option.english] : []),
      sets.map((set) => loggedText(set) + (set.heavy ? ' ثقيلة' : '')).join('، '),
    )
  }
  return lines.join('\n')
}
