// The second screen: the plans, week by week, and the day each of them begins.
import { EXERCISES } from './exercises.js'
import { addDays, coming, datesOf, phaseOf, planOf, plans, sessionOf, setsFor, trainingDay, upNext, weekOf, weekday } from './schedule.js'
import * as start from './start.js'
import { $, actions, html, icon, picture, summary, toast } from './ui.js'
import { DAYS, dateText, exerciseCount, restText, setsText } from './words.js'

let app
/** The plan and the week that are shown, and whether its first day is being changed. Nothing here changes the plan that is followed. */
let look = {}

export function setup(parts) {
  app = parts
  $('week').addEventListener('input', ({ target }) => {
    if (target.id === 'start-day' && target.value) $('start-note').textContent = start.preview(planOf(look.plan), target.value, trainingDay(app.store.state.sessions))
  })
}

/** The session that is next in the plan that is followed. */
function current() {
  const { plan: id, sessions, since } = app.store.state
  if (!id) return {}
  const plan = planOf(id)
  const day = trainingDay(sessions)
  if (plan.sequence?.length === 0) return { id, day, week: weekOf(plan, day) }
  const next = upNext(plan, sessions, day, since)
  return { id, day, ...next, ...(next.rest && coming(plan, sessions, day, since)), today: !next.rest }
}

/** Goes back to the plan and the week that are followed. */
export function reset() {
  look = {}
}

/** Shows a plan, in the week it is in. */
export const lookAt = (id) => (look = { plan: id })

/** The rows of a week. `what` is a place in the order, or a text for a day of rest. */
function rowsOf(plan, week) {
  if (plan.pattern) return plan.pattern.map((what, i) => ({ name: `اليوم ${i + 1}`, what }))
  if (!plan.own) return [6, 0, 1, 2, 3, 4, 5].map((day) => ({ name: DAYS[day], what: plan.week[day] ?? plan.rest[day] }))
  if (!plan.week) return plan.sequence.map((what, i) => ({ name: `اليوم ${i + 1}`, what }))
  // A week of a schedule of one's own begins on the weekday of its first day.
  const [first] = datesOf(plan, week)
  const dates = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(first, i))
  const loose = plan.sequence.filter((at) => !Object.values(plan.week).includes(at))
  return [
    ...dates.map((date) => ({ name: DAYS[weekday(date)], date, what: plan.week[weekday(date)] ?? 'راحة' })),
    ...loose.map((what) => ({ name: 'أي يوم', what })),
  ]
}

export function render() {
  const now = current()
  const all = plans()
  const plan = all.find(({ id }) => id === look.plan) ?? planOf(now.id) ?? all[0]
  const today = trainingDay(app.store.state.sessions)
  const mine = plan.id === now.id
  // The weeks of a schedule of one's own go on, so only those up to now are of interest.
  const last = plan.own ? Math.max(weekOf(plan, today), mine ? now.week : 1) : plan.weeks
  const week = Math.min(look.week ?? (mine ? now.week : plan.own ? last : 1), last)
  const phase = phaseOf(plan, week)
  look = { ...look, plan: plan.id, week }
  const rows = phase.rest ? [] : rowsOf(plan, week)
  // One day can stand on two weekdays. Then the date tells which one is meant.
  const double = ({ what, date }) => date && rows.filter((row) => row.what === what).length > 1
  const isNow = (row) => mine && week === now.week && row.what === now.at && (!double(row) || row.date === now.day)
  const choices = (name, some, more) => html`<div class="switch" role="group" aria-label="${name}">
    ${some.map((p) => html`<button type="button" data-do="look" data-id="${p.id}" aria-pressed="${p === plan}">${p.name}</button>`)}${more}
  </div>`
  const own = all.filter((p) => p.own)

  $('week').innerHTML = html`
    <header class="top">
      <h1>الجدول</h1>
      ${choices('جداولك', own, html`<button type="button" class="new" data-do="write">${icon('plus')}${own.length ? 'جديد' : 'اكتب جدولك'}</button>`)}
      ${choices('البرامج الجاهزة', all.filter((p) => !p.own))}
      <p>${plan.about}.</p>
      ${look.starting ? starting(plan, today) : html`<p class="begin"><span>${beginning(plan)}</span><button type="button" class="link" data-do="starting">${plan.begin || plan.start ? 'غيّرها' : 'حدّدها'}</button></p>`}
      <div class="pills">
        ${mine ? html`<p class="mine">${icon('check')}هذا برنامجك الحالي</p>` : (!plan.own || plan.sequence.length > 0) && html`<button type="button" class="follow" data-do="follow" data-id="${plan.id}">امشِ عليه من اليوم</button>`}
        ${plan.own && html`<button type="button" class="follow plain" data-do="write" data-id="${plan.id}">${plan.sequence.length ? 'عدّل الجدول' : 'كمّل كتابته'}</button>`}
      </div>
    </header>
    <section class="weeks">
      <button type="button" data-do="turn" data-by="-1" aria-label="الأسبوع اللي قبل" ${week === 1 && 'disabled'}>${icon('back')}</button>
      <div>
        <h2>الأسبوع ${week} ${!plan.own && html`<small>من ${plan.weeks}</small>`}</h2>
        ${plan.start && html`<p>${datesOf(plan, week).map((day) => dateText(day, { weekday: false })).join(' – ')}</p>`}
      </div>
      <button type="button" data-do="turn" data-by="1" aria-label="الأسبوع اللي بعد" ${week === last && 'disabled'}>${icon('next')}</button>
    </section>
    ${phase.name && html`<p class="phase ${phase.notice && 'band'}"><b>${phase.name}.</b> ${phase.about}</p>`}
    ${mine && week !== now.week && html`<p class="phase"><button type="button" class="link" data-do="look" data-id="${plan.id}">ارجع لأسبوعك الحالي</button></p>`}
    ${!phase.rest && html`<ol class="days">${rows.map((row) => typeof row.what === 'string'
      ? html`<li class="off"><b>${row.name}</b><span>${row.what}</span></li>`
      : day(plan, week, row, isNow(row) ? now : null, double(row)))}</ol>`}
    ${plan.warmup.length > 0 && html`<section class="rules">
      <details>${summary('الإحماء')}<ul>${plan.warmup.map((line) => html`<li>${line}</li>`)}</ul></details>
      ${plan.rules.map(([title, lines]) => html`<details>${summary(title)}<ul>${lines.map((line) => html`<li>${line}</li>`)}</ul></details>`)}
    </section>`}`
}

const beginning = (plan) => {
  const day = plan.begin?.day ?? plan.start
  return day ? `البداية: ${dateText(day, { year: true })}` : 'البداية: من أول تمرين تسجّله'
}

/** The field for another first day. */
function starting(plan, today) {
  const day = plan.begin?.day ?? plan.start ?? today
  return html`<div class="starting">
    <label for="start-day">متى أول يوم؟</label>
    <input type="date" id="start-day" value="${day}" required>
    <p id="start-note">${start.preview(plan, day, today)}</p>
    <div class="pills">
      <button type="button" class="follow" data-do="save-start">احفظ</button>
      <button type="button" class="follow plain" data-do="starting">إلغاء</button>
    </div>
  </div>`
}

function day(plan, week, row, now, double) {
  const { name, what: at } = row
  const session = sessionOf(plan, week, at)
  const last = logged(plan, week, at, double && row.date)
  // A day without a name of its own is called by its number, which stands in front already.
  const [title, about] = session.title === name ? [session.focus, ''] : [session.title, session.focus]
  const steps = session.steps.filter((step) => !step.gone)
  return html`<li class="${now && 'now'}">
    <details>
      ${summary(html`<span class="name">${name}</span>
        <b>${title}</b>
        <span class="what">${about}</span>
        <span class="state">${now ? (now.today ? 'اليوم' : 'الجاية') : last ? html`${icon('check')}${dateText(last.day, { weekday: false })}` : exerciseCount(steps.length)}</span>`)}
      <ul class="items">${steps.map((step) => item(step, at))}</ul>
      <button type="button" class="go" data-do="day" data-at="${at}">افتح ${session.title}</button>
    </details>
  </li>`
}

/** One exercise. A tap opens it with its motion. */
function item(step, at) {
  const mains = step.options.filter((option) => !option.alternative)
  const others = step.options.filter((option) => option.alternative)
  const names = (options) => options.map(({ id }) => EXERCISES[id].ar).join('، أو ')
  return html`<li><button type="button" data-do="day" data-at="${at}" data-key="${step.key}">
    ${picture(mains[0].id)}
    <span class="names">
      <b><i>${step.number}${step.letter}</i> ${names(mains)}</b>
      ${mains[0].english && html`<span class="en" lang="en" dir="ltr">${mains[0].english}</span>`}
      <span>${setsText(setsFor(step, mains[0]), step.after)}</span>
      <span class="minor">الراحة: ${restText(step.rest, step.letter)}</span>
      ${others.length > 0 && html`<span class="minor">البديل: ${names(others)}</span>`}
    </span>
  </button></li>`
}

/** The session that was logged for this day of the plan, in this round of its weeks. */
function logged(plan, week, at, date) {
  const { sessions } = app.store.state
  const since = plan.own ? '' : addDays(trainingDay(sessions), plan.start ? -300 : -21)
  const mine = (s) => s.plan === plan.id && s.week === week && s.at === at
  return sessions.findLast((s) => mine(s) && (!date || s.day === date) && s.day >= since && s.day >= (plan.begin?.day ?? ''))
}

Object.assign(actions, {
  look({ id }) {
    look = { plan: id }
    render()
  },

  turn({ by }) {
    look = { ...look, week: look.week + Number(by) }
    render()
  },

  follow({ id }) {
    const plan = planOf(id)
    const { starts, sessions } = app.store.state
    // A plan that was written with dates is in the middle by now. Whoever never followed it is asked when to begin.
    if (plan.start && !plan.own && !starts[id] && !sessions.some((s) => s.plan === id)) return start.ask(id)
    app.choose(id)
    look = {}
    render()
    toast(`برنامجك الحين: ${plan.name}`)
  },

  /** Shows the field for another first day, or puts it away. */
  starting() {
    look = { ...look, starting: !look.starting }
    render()
  },

  'save-start'() {
    const { value } = $('start-day')
    if (!value) return $('start-day').focus()
    const { plan: id } = look
    const before = app.store.setStart(id, value)
    const show = () => {
      app.changed()
      look = { plan: id }
      app.refresh()
    }
    show()
    toast(`البداية: ${dateText(value)}`, () => {
      app.store.setStart(id, before.day, before.set)
      show()
    })
  },

  day({ at, key }) {
    app.show({ plan: look.plan, week: look.week, at: Number(at) }, key)
  },
})
