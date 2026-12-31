// What was logged, and the schedules people wrote, kept on this phone only.
import { EXERCISES, useExercises } from './exercises.js'
import { isDay, isMine, lostDay, merged, newPlan, planFrom, readPlan } from './own.js'
import { dayOf, planOf, usePlans, weekOf } from './schedule.js'

const KEY = 'tamarini'
/**
 * plans      the schedules of own.js
 * starts     when the plans of plans.js begin, where that was set: { day, set }
 * exercises  the exercises that have no motion, by the names people gave them: { ar }
 */
const blank = () => ({ version: 1, plan: null, since: '', sessions: [], sound: true, plans: [], starts: {}, exercises: {} })

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)
const entries = (value) => (value && typeof value === 'object' ? Object.entries(value) : [])
const list = (value) => (Array.isArray(value) ? value : [])

/** The exercises of a saved text. They have to be in use before the schedules and the log are read. */
function readExercises(saved) {
  const good = entries(saved.exercises).filter(([id, e]) => /^x-[a-z0-9]+$/.test(id) && typeof e?.ar === 'string' && e.ar.trim())
  return Object.fromEntries(good.map(([id, { ar }]) => [id, { ar: ar.slice(0, 60) }]))
}

/** The schedules of a saved text. Whatever was logged for one brings back the day it belongs to. */
function readPlans(saved) {
  const today = dayOf()
  const plans = list(saved.plans).map((plan) => readPlan(plan, today)).filter(Boolean)
  for (const session of list(saved.sessions)) {
    if (!isMine(session?.plan) || !Number.isInteger(session.at) || session.at < 1) continue
    let plan = plans.find(({ id }) => id === session.plan)
    if (!plan) {
      if (!isDay(session.day)) continue
      plans.push((plan = { ...newPlan(session.day, 0), id: session.plan, name: 'جدول محذوف', removed: true }))
    }
    if (![...plan.days, ...plan.gone].some(({ n }) => n === session.at)) {
      plan.gone.push(lostDay(session.at))
      plan.next = Math.max(plan.next, session.at + 1)
    }
  }
  return plans
}

function readStarts(saved) {
  const good = entries(saved.starts).filter(([id, start]) => !isMine(id) && isDay(start?.day) && isNumber(start.set))
  return Object.fromEntries(good.map(([id, { day, set }]) => [id, { day, set }]))
}

function readSet(set) {
  if (!set || !Object.hasOwn(EXERCISES, set.x) || typeof set.step !== 'string' || !isNumber(set.r)) return null
  return {
    step: set.step,
    x: set.x,
    w: isNumber(set.w) ? set.w : null,
    r: set.r,
    ...(set.heavy && { heavy: true }),
    ...(set.alt && { alt: true }),
    ...(['s', 'm', 'min', 'step'].includes(set.unit) && { unit: set.unit }),
    time: isNumber(set.time) ? set.time : 0,
  }
}

function readSession(session) {
  const plan = planOf(session?.plan)
  if (!plan || !isNumber(session.week) || !plan.order[session.at] || !/^\d{4}-\d\d-\d\d$/.test(session.day) || !Array.isArray(session.sets)) return null
  if (session.week < 1 || session.week > plan.weeks) return null
  const sets = session.sets.map(readSet).filter(Boolean)
  return sets.length ? place({ id: String(session.id), plan: plan.id, week: session.week, at: session.at, day: session.day, sets }) : null
}

/** In a schedule of one's own, the week of a session always goes by its date. */
function place(session) {
  const plan = planOf(session.plan)
  if (!plan.own || session.week === weekOf(plan, session.day)) return session
  session.week = weekOf(plan, session.day)
  session.id = idOf(session)
  return session
}
const idOf = ({ plan, week, at, day }) => `${day}-${plan}-${week}-${at}`

const order = (a, b) => (a.day === b.day ? a.sets[0].time - b.sets[0].time : a.day < b.day ? -1 : 1)

export class Store {
  /** False when the browser does not keep the data, for example in a private window. */
  kept = true

  constructor(storage) {
    this.storage = storage
    this.load()
  }

  load() {
    this.state = blank()
    this.use()
    let text = null
    try {
      text = this.storage.getItem(KEY)
      if (text === null) return this.save()
      const saved = JSON.parse(text)
      Object.assign(this.state, saved, { exercises: readExercises(saved), sessions: [] })
      useExercises(this.state.exercises)
      Object.assign(this.state, { plans: readPlans(saved), starts: readStarts(saved) })
      this.use()
      this.state.sessions = saved.sessions.map(readSession).filter(Boolean).sort(order)
      if (!planOf(this.state.plan)) this.state.plan = null
    } catch {
      // Keep what cannot be read, instead of writing over it.
      if (text) this.write(`${KEY}-damaged`, text)
      this.save()
    }
  }

  /** Puts the schedules and the start dates in use everywhere. */
  use() {
    usePlans(this.state.plans.map(planFrom), this.state.starts)
  }

  write(key, text) {
    try {
      this.storage.setItem(key, text)
      return true
    } catch {
      return false
    }
  }

  setSound(sound) {
    this.state.sound = sound
    this.save()
  }

  /** What is open on the screen, so that it is still there when the phone closes the app in between. */
  get live() {
    try {
      return JSON.parse(this.storage.getItem(`${KEY}-live`)) ?? {}
    } catch {
      return {}
    }
  }

  set live(live) {
    this.write(`${KEY}-live`, JSON.stringify(live))
  }

  /** What is open in the editor of the schedules. People leave the app to look up what they write. */
  get editing() {
    try {
      return JSON.parse(this.storage.getItem(`${KEY}-editing`))
    } catch {
      return null
    }
  }

  set editing(editing) {
    this.write(`${KEY}-editing`, JSON.stringify(editing))
  }

  save() {
    this.kept = this.write(KEY, JSON.stringify(this.state))
  }

  // ------------------------------------------------------------------ schedules

  own(id) {
    return this.state.plans.find((plan) => plan.id === id)
  }

  /** Keeps a schedule that was written or changed. */
  putPlan(plan) {
    plan.edited = Date.now()
    const { plans } = this.state
    const at = plans.findIndex(({ id }) => id === plan.id)
    if (at < 0) plans.push(plan)
    else plans[at] = plan
    this.use()
    this.state.sessions.forEach(place)
    this.save()
  }

  /** Takes a schedule away. When something was logged for it, only the log still knows it. */
  removePlan(plan) {
    const { state } = this
    if (state.plan === plan.id) state.plan = null
    if (state.sessions.some((s) => s.plan === plan.id)) return this.putPlan({ ...plan, removed: true })
    state.plans = state.plans.filter(({ id }) => id !== plan.id)
    this.use()
    this.save()
  }

  /** The days and the exercises of a schedule that something was logged for. */
  used(id) {
    const mine = this.state.sessions.filter((s) => s.plan === id)
    return { days: new Set(mine.map((s) => s.at)), steps: new Set(mine.flatMap((s) => s.sets.map((set) => set.step))) }
  }

  /**
   * Sets the first day of a plan, and returns what was set before. A plan of plans.js has none until one is set,
   * and without a day it goes back to that.
   */
  setStart(id, day, set = Date.now()) {
    const own = this.own(id)
    const { starts } = this.state
    const before = own ? { day: own.start } : (starts[id] ?? { day: null })
    if (own) {
      this.putPlan(Object.assign(own, { start: day }))
      return before
    }
    if (day) starts[id] = { day, set }
    else delete starts[id]
    this.use()
    this.save()
    return before
  }

  /** Adds an exercise that is not in the library. Returns its id. */
  addExercise(name) {
    const { exercises } = this.state
    const ar = name.trim().slice(0, 60)
    const here = Object.keys(exercises).find((id) => exercises[id].ar === ar)
    if (here) return here
    let stamp = Date.now()
    while (exercises[`x-${stamp.toString(36)}`]) stamp++
    const id = `x-${stamp.toString(36)}`
    exercises[id] = { ar }
    useExercises(exercises)
    this.save()
    return id
  }

  // ------------------------------------------------------------------ log

  find({ plan, week, at, day }) {
    return this.state.sessions.find((s) => s.plan === plan && s.week === week && s.at === at && s.day === day)
  }

  /** Adds a set, and the session with the first one. */
  add(place, set) {
    let session = this.find(place)
    if (!session) {
      const { plan, week, at, day } = place
      session = { id: idOf(place), plan, week, at, day, sets: [] }
      this.state.sessions.push(session)
    }
    session.sets.push(set)
    this.state.sessions.sort(order)
    this.save()
    return session
  }

  change(set, values) {
    Object.assign(set, values)
    this.save()
  }

  /** Takes a set out, and the session with the last one. */
  remove(session, set) {
    session.sets = session.sets.filter((s) => s !== set)
    if (!session.sets.length) this.drop(session)
    this.save()
  }

  drop(session) {
    this.state.sessions = this.state.sessions.filter((s) => s !== session)
    this.save()
  }

  put(session) {
    this.state.sessions = [...this.state.sessions.filter((s) => s.id !== session.id), session].sort(order)
    this.save()
  }

  /** Moves a session to another day. Two sessions of the same kind on one day become one. */
  move(session, day) {
    const moved = place({ ...session, day })
    const there = this.find(moved)
    if (there && there !== session) {
      there.sets = [...there.sets, ...session.sets].sort((a, b) => a.time - b.time)
      this.drop(session)
    } else {
      Object.assign(session, { day, week: moved.week, id: idOf(moved) })
      this.state.sessions.sort(order)
    }
    this.save()
  }

  // ------------------------------------------------------------------ backup

  export() {
    const { plan, sessions, plans, starts, exercises } = this.state
    return JSON.stringify({ app: 'tamarini', version: 1, plan, sessions, plans, starts, exercises })
  }

  /**
   * Adds what a backup has and this phone does not: sessions, schedules and start dates. Nothing here is taken away.
   * Returns how many sessions came in.
   */
  import(text) {
    const backup = JSON.parse(text)
    if (backup?.app !== 'tamarini' || !Array.isArray(backup.sessions)) throw new Error('Not a backup of this app')
    const { state } = this
    state.exercises = { ...readExercises(backup), ...state.exercises }
    useExercises(state.exercises)
    for (const plan of readPlans(backup)) {
      const here = this.own(plan.id)
      state.plans = here ? state.plans.map((p) => (p === here ? merged(here, plan) : p)) : [...state.plans, plan]
    }
    for (const [id, start] of Object.entries(readStarts(backup))) {
      if (!state.starts[id] || state.starts[id].set < start.set) state.starts[id] = start
    }
    this.use()
    state.sessions.forEach(place)
    let added = 0
    for (const session of backup.sessions.map(readSession).filter(Boolean)) {
      const here = this.find(session)
      if (here && here.sets.length >= session.sets.length) continue
      if (here) this.state.sessions = this.state.sessions.filter((s) => s !== here)
      this.state.sessions.push(session)
      added++
    }
    state.sessions.sort(order)
    const plan = planOf(backup.plan)
    if (plan && !plan.removed) state.plan ??= plan.id
    this.save()
    return added
  }
}
