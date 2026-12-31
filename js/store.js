// What was logged, kept on this phone only.
import { EXERCISES } from './exercises.js'
import { planOf } from './schedule.js'

const KEY = 'tamarini'
const blank = () => ({ version: 1, plan: null, since: '', sessions: [], sound: true })

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)

function readSet(set) {
  if (!set || !Object.hasOwn(EXERCISES, set.x) || typeof set.step !== 'string' || !isNumber(set.r)) return null
  return {
    step: set.step,
    x: set.x,
    w: isNumber(set.w) ? set.w : null,
    r: set.r,
    ...(set.heavy && { heavy: true }),
    ...(set.alt && { alt: true }),
    ...(['s', 'm', 'step'].includes(set.unit) && { unit: set.unit }),
    time: isNumber(set.time) ? set.time : 0,
  }
}

function readSession(session) {
  const plan = planOf(session?.plan)
  if (!plan || !isNumber(session.week) || !plan.order[session.at] || !/^\d{4}-\d\d-\d\d$/.test(session.day) || !Array.isArray(session.sets)) return null
  if (session.week < 1 || session.week > plan.weeks) return null
  const sets = session.sets.map(readSet).filter(Boolean)
  return sets.length ? { id: String(session.id), plan: plan.id, week: session.week, at: session.at, day: session.day, sets } : null
}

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
    let text = null
    try {
      text = this.storage.getItem(KEY)
      if (text === null) return this.save()
      const saved = JSON.parse(text)
      Object.assign(this.state, saved, { sessions: saved.sessions.map(readSession).filter(Boolean).sort(order) })
    } catch {
      // Keep what cannot be read, instead of writing over it.
      if (text) this.write(`${KEY}-damaged`, text)
      this.save()
    }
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

  save() {
    this.kept = this.write(KEY, JSON.stringify(this.state))
  }

  find({ plan, week, at, day }) {
    return this.state.sessions.find((s) => s.plan === plan && s.week === week && s.at === at && s.day === day)
  }

  /** Adds a set, and the session with the first one. */
  add(place, set) {
    let session = this.find(place)
    if (!session) {
      const { plan, week, at, day } = place
      session = { id: `${day}-${plan}-${week}-${at}`, plan, week, at, day, sets: [] }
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
    const there = this.find({ ...session, day })
    if (there && there !== session) {
      there.sets = [...there.sets, ...session.sets].sort((a, b) => a.time - b.time)
      this.drop(session)
    } else {
      session.day = day
      session.id = `${day}-${session.plan}-${session.week}-${session.at}`
      this.state.sessions.sort(order)
    }
    this.save()
  }

  export() {
    const { plan, sessions } = this.state
    return JSON.stringify({ app: 'tamarini', version: 1, plan, sessions })
  }

  /** Adds the sessions of a backup that are not here yet. Nothing here is taken away. Returns how many came in. */
  import(text) {
    const backup = JSON.parse(text)
    if (backup?.app !== 'tamarini' || !Array.isArray(backup.sessions)) throw new Error('Not a backup of this app')
    let added = 0
    for (const session of backup.sessions.map(readSession).filter(Boolean)) {
      const here = this.find(session)
      if (here && here.sets.length >= session.sets.length) continue
      if (here) this.state.sessions = this.state.sessions.filter((s) => s !== here)
      this.state.sessions.push(session)
      added++
    }
    this.state.sessions.sort(order)
    this.state.plan ??= planOf(backup.plan)?.id ?? null
    this.save()
    return added
  }
}
