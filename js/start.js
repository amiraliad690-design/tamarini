// Which plan to follow, and from when. This stands on the first screen as long as none is followed.
import { PLANS } from './plans.js'
import { addDays, planOf, plans, trainingDay, weekFrom, weekday } from './schedule.js'
import { $, actions, homeScreen, html, icon } from './ui.js'
import { DAYS, dateText } from './words.js'

let app
/** The plan that was chosen, while it is asked when to begin. */
let chosen = null

export function setup(parts) {
  app = parts
  $('list').addEventListener('input', ({ target }) => {
    if (target.id === 'begin-day') $('begin-note').textContent = preview(planOf(chosen), target.value || today(), today())
  })
}

const today = () => trainingDay(app.store.state.sessions)

export const asking = () => chosen !== null
export const cancel = () => (chosen = null)

/** What a start date means for today. */
export function preview(plan, start, day) {
  if (start > day) return `يبدأ ${dateText(start)}.`
  return `اليوم بالأسبوع ${weekFrom(plan, start, day)}${Number.isFinite(plan.weeks) ? ` من ${plan.weeks}` : ''}.`
}

/** The title of the first screen before the first day. */
export function title(start, day) {
  if (start === addDays(day, 1)) return 'يبدأ بكرة'
  return `يبدأ ${start < addDays(day, 7) ? DAYS[weekday(start)] : dateText(start, { weekday: false })}`
}

export function render() {
  if (asking()) return when(planOf(chosen))
  const own = plans().filter((plan) => plan.own)
  $('head').innerHTML = html`<h1>أي برنامج ماشي عليه الحين؟</h1><p class="focus">تقدر تغيّره أي وقت من الجدول.</p>`
  $('list').innerHTML = html`${homeScreen()}
    <div class="plans own">
      ${own.map((plan) => html`<button type="button" data-do="${plan.sequence.length ? 'choose' : 'write'}" data-id="${plan.id}"><b>${plan.name}</b><span>${plan.sequence.length ? plan.about : 'كمّل كتابته'}</span>${icon('next')}</button>`)}
      <button type="button" data-do="write"><b>${own.length ? 'اكتب جدول جديد' : 'اكتب جدولك'}</b><span>أيامك وتمارينك وتاريخ بدايتك</span>${icon('plus')}</button>
    </div>
    <h2 class="between">أو اختر برنامج جاهز</h2>
    <div class="plans">${PLANS.map((plan) => html`<button type="button" data-do="choose" data-id="${plan.id}"><b>${plan.name}</b><span>${plan.about}</span>${icon('next')}</button>`)}</div>`
}

function when(plan) {
  const day = today()
  const { start } = PLANS.find(({ id }) => id === plan.id)
  $('head').innerHTML = html`
    <p class="when"><button type="button" data-do="unchoose" class="back">${icon('back')}ارجع</button></p>
    <h1>متى تبدأ؟</h1>
    <p class="focus">${plan.name}</p>`
  $('list').innerHTML = html`<div class="plans">
    <button type="button" data-do="begin" data-day="${day}"><b>من اليوم</b><span>اليوم أول يوم بالأسبوع الأول</span>${icon('next')}</button>
    ${start && html`<button type="button" data-do="begin"><b>من ${dateText(start, { weekday: false, year: true })}</b><span>التاريخ المكتوب بالخطة. ${preview(plan, start, day)}</span>${icon('next')}</button>`}
  </div>
  <div class="form">
    <label for="begin-day">أو اختر أول يوم بنفسك</label>
    <input type="date" id="begin-day" value="${day}" required>
    <p class="note" id="begin-note">${preview(plan, day, day)}</p>
    <button type="button" class="go" data-do="begin-other">ابدأ من هاليوم</button>
  </div>`
}

/** Follows the chosen plan. Without a day, it keeps the dates it was written with. */
function begin(day) {
  const id = chosen
  chosen = null
  app.store.setStart(id, day)
  app.choose(id)
  app.go('today')
  scrollTo(0, 0)
}

/** Asks when to begin. */
export function ask(id) {
  chosen = id
  app.go('today')
  scrollTo(0, 0)
}

Object.assign(actions, {
  choose({ id }) {
    if (!planOf(id).own) return ask(id)
    app.choose(id)
    app.go('today')
    scrollTo(0, 0)
  },

  unchoose() {
    chosen = null
    app.go(app.store.state.plan ? 'week' : 'today')
  },

  begin: ({ day }) => begin(day ?? null),

  'begin-other'() {
    const { value } = $('begin-day')
    if (value) begin(value)
    else $('begin-day').focus()
  },
})
