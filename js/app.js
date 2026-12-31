import { Rest } from './rest.js'
import { Stage } from './stage.js'
import { Store } from './store.js'
import * as edit from './edit.js'
import * as log from './log.js'
import * as start from './start.js'
import * as today from './today.js'
import * as week from './week.js'
import { $, actions, framed, html, icon, makeRoom } from './ui.js'
import { trainingDay } from './schedule.js'

const SCREENS = { today, week, log, edit }
const TABS = [['today', 'اليوم', 'bar'], ['week', 'الجدول', 'days'], ['log', 'السجل', 'log']]

/** Browsers may refuse even to touch the storage, for example in a private window. */
function storage() {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

const store = new Store(storage())
let screen = 'today'
const scrolled = {}

const app = {
  store,
  stage: new Stage(),
  rest: new Rest({ mayBeep: () => store.state.sound, onchange: () => today.keepTimer() }),

  go(to) {
    if (to !== 'edit') edit.leave()
    if (to !== 'today') start.cancel()
    scrolled[screen] = scrollY
    screen = to
    for (const id of Object.keys(SCREENS)) $(id).hidden = id !== to
    document.body.dataset.screen = to
    tabs()
    SCREENS[to].render()
    app.stage.rest(to !== 'today')
    scrollTo(0, scrolled[to] ?? 0)
  },

  /** Follows another plan from today on. */
  choose(id) {
    store.state.plan = id
    store.state.since = trainingDay(store.state.sessions)
    store.save()
    today.clear()
    navigator.storage?.persist?.()
  },

  show: (view, key) => today.show(view, key),
  lookAt: (id) => week.lookAt(id),
  /** Draws the open screen again. */
  refresh: () => SCREENS[screen].render(),
  /** Forgets what is open on the first screen, because the plans or the log are not the same any more. */
  changed: () => today.clear(),
}

function tabs() {
  const now = screen === 'edit' ? 'week' : screen
  $('tabs').innerHTML = html`${TABS.map(([id, name, picture]) => html`<button type="button" data-do="tab" data-tab="${id}" ${id === now && html`aria-current="page"`}>${icon(picture)}<span>${name}</span></button>`)}`
}

actions.tab = ({ tab }) => {
  if (tab === 'week') week.reset()
  if (tab === screen) scrollTo({ top: 0, behavior: 'smooth' })
  else app.go(tab)
}

// ------------------------------------------------------------------ taps

let held = false
let logged = -1000

// Two quick taps are one: after a set is logged, something else stands where the finger is.
addEventListener('click', (event) => {
  if (event.timeStamp - logged > 400) return
  event.stopPropagation()
  event.preventDefault()
}, true)

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-do]')
  if (!button || button.disabled) return
  if (button.dataset.do === 'log') logged = event.timeStamp
  // The tap that ends a long press has done its work already.
  if (held && button.hasAttribute('data-hold')) return void (held = false)
  held = false
  actions[button.dataset.do](button.dataset)
})

// A long press on plus or minus goes on counting.
document.addEventListener('pointerdown', (event) => {
  held = false
  const button = event.target.closest('[data-hold]')
  if (!button) return
  let beat
  const wait = setTimeout(() => {
    held = true
    beat = setInterval(() => actions[button.dataset.do](button.dataset), 110)
  }, 420)
  const stop = () => {
    clearTimeout(wait)
    clearInterval(beat)
    for (const name of ['pointerup', 'pointercancel', 'pointerleave']) button.removeEventListener(name, stop)
  }
  for (const name of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(name, stop)
})
document.addEventListener('contextmenu', (event) => event.target.closest('[data-hold]') && event.preventDefault())

document.addEventListener('focusin', ({ target }) => {
  if (!target.matches('.field input')) return
  makeRoom()
  setTimeout(() => target.select())
})
// The room goes again after the tap that ends the typing: a button must not move away under the finger.
let pressed = false
const settle = () => setTimeout(() => pressed || makeRoom(), 50)
addEventListener('pointerdown', () => (pressed = true), true)
for (const name of ['pointerup', 'pointercancel']) {
  addEventListener(name, () => {
    pressed = false
    settle()
  }, true)
}
document.addEventListener('focusout', settle)

// ------------------------------------------------------------------ without internet

/** Keeps the app on the phone. A new version is fetched in the background and opens the next time. */
async function keepOffline() {
  if (!navigator.serviceWorker || framed) return
  // On the first visit the first motion is loaded before the worker is there to keep it.
  navigator.serviceWorker.addEventListener('controllerchange', () => app.stage.library.keep())
  try {
    const registration = await navigator.serviceWorker.register('sw.js')
    await registration.update()
  } catch {
    // The app also works without it, but only with internet.
  }
}

// ------------------------------------------------------------------ start

for (const part of [start, week, log, today, edit]) part.setup(app)
if (!edit.resume()) {
  app.go('today')
  today.resume()
}

keepOffline()

// The phone may bring the app back on another day.
let day = trainingDay(store.state.sessions)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return
  const now = trainingDay(store.state.sessions)
  if (now !== day) SCREENS[screen].render()
  day = now
})
