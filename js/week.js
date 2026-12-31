// The second screen: the three plans, week by week.
import { EXERCISES } from './exercises.js'
import { PLANS } from './plans.js'
import { addDays, coming, datesOf, phaseOf, planOf, sessionOf, setsFor, trainingDay, upNext } from './schedule.js'
import { $, actions, html, icon, picture, summary, toast } from './ui.js'
import { DAYS, dateText, exerciseCount, restText, setsText } from './words.js'

let app
/** The plan and the week that are shown. Nothing here changes the plan that is followed. */
let look = {}

export function setup(parts) {
  app = parts
}

/** The session that is next in the plan that is followed. */
function current() {
  const { plan: id, sessions, since } = app.store.state
  if (!id) return {}
  const plan = planOf(id)
  const day = trainingDay(sessions)
  const next = upNext(plan, sessions, day, since)
  const done = sessions.some((s) => s.plan === id && s.day === day)
  return { id, day, ...next, ...(next.rest && coming(plan, sessions, day, since)), done, today: !next.rest }
}

/** Goes back to the plan and the week that are followed. */
export function reset() {
  look = {}
}

/** The seven days of a week: a place in the order, or a text for a day of rest. */
function daysOf(plan) {
  if (plan.pattern) return plan.pattern.map((what, i) => ({ name: `اليوم ${i + 1}`, what }))
  return [6, 0, 1, 2, 3, 4, 5].map((day) => ({ name: DAYS[day], what: plan.week[day] ?? plan.rest[day] }))
}

export function render() {
  const now = current()
  const plan = planOf(look.plan ?? now.id ?? PLANS[0].id)
  const week = look.week ?? (plan.id === now.id ? now.week : 1)
  const phase = phaseOf(plan, week)
  const mine = plan.id === now.id
  look = { ...look, plan: plan.id, week }

  $('week').innerHTML = html`
    <header class="top">
      <h1>الجدول</h1>
      <div class="switch" role="group" aria-label="البرنامج">${PLANS.map((p) => html`<button type="button" data-do="look" data-id="${p.id}" aria-pressed="${p === plan}">${p.name}</button>`)}</div>
      <p>${plan.about}.</p>
      ${mine ? html`<p class="mine">${icon('check')}هذا برنامجك الحالي</p>` : html`<button type="button" class="follow" data-do="follow" data-id="${plan.id}">امشِ عليه من اليوم</button>`}
    </header>
    <section class="weeks">
      <button type="button" data-do="turn" data-by="-1" aria-label="الأسبوع اللي قبل" ${week === 1 && 'disabled'}>${icon('back')}</button>
      <div>
        <h2>الأسبوع ${week} <small>من ${plan.weeks}</small></h2>
        ${plan.start && html`<p>${datesOf(plan, week).map((day) => dateText(day, { weekday: false })).join(' – ')}</p>`}
      </div>
      <button type="button" data-do="turn" data-by="1" aria-label="الأسبوع اللي بعد" ${week === plan.weeks && 'disabled'}>${icon('next')}</button>
    </section>
    <p class="phase ${phase.notice && 'band'}"><b>${phase.name}.</b> ${phase.about}</p>
    ${mine && week !== now.week && html`<p class="phase"><button type="button" class="link" data-do="look" data-id="${plan.id}">ارجع لأسبوعك الحالي</button></p>`}
    ${!phase.rest && html`<ol class="days">${daysOf(plan).map(({ name, what }) => typeof what === 'string'
      ? html`<li class="off"><b>${name}</b><span>${what}</span></li>`
      : day(plan, week, what, name, mine && week === now.week && what === now.at ? now : null))}</ol>`}
    <section class="rules">
      <details>${summary('الإحماء')}<ul>${plan.warmup.map((line) => html`<li>${line}</li>`)}</ul></details>
      ${plan.rules.map(([title, lines]) => html`<details>${summary(title)}<ul>${lines.map((line) => html`<li>${line}</li>`)}</ul></details>`)}
    </section>`
}

function day(plan, week, at, name, now) {
  const session = sessionOf(plan, week, at)
  const last = logged(plan, week, at)
  return html`<li class="${now && 'now'}">
    <details>
      ${summary(html`<span class="name">${name}</span>
        <b>${session.title}</b>
        <span class="what">${session.focus}</span>
        <span class="state">${now ? (now.today ? 'اليوم' : 'الجاية') : last ? html`${icon('check')}${dateText(last.day, { weekday: false })}` : exerciseCount(session.steps.length)}</span>`)}
      <ul class="items">${session.steps.map((step) => item(step, at))}</ul>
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
      <span class="en" lang="en" dir="ltr">${mains[0].english}</span>
      <span>${setsText(setsFor(step, mains[0]), step.after)}</span>
      <span class="minor">الراحة: ${restText(step.rest, step.letter)}</span>
      ${others.length > 0 && html`<span class="minor">البديل: ${names(others)}</span>`}
    </span>
  </button></li>`
}

/** The session that was logged for this day of the plan, in this round of its weeks. */
function logged(plan, week, at) {
  const { sessions } = app.store.state
  const since = addDays(trainingDay(sessions), plan.start ? -300 : -21)
  return sessions.findLast((s) => s.plan === plan.id && s.week === week && s.at === at && s.day >= since)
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
    app.choose(id)
    look = {}
    render()
    toast(`برنامجك الحين: ${planOf(id).name}`)
  },

  day({ at, key }) {
    app.show({ plan: look.plan, week: look.week, at: Number(at) }, key)
  },
})
