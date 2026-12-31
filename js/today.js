// The first screen: the exercises of the day with their motion, and logging.
import { EXERCISES } from './exercises.js'
import { grain, history, suggest } from './history.js'
import { afterFor, coming, follow, planOf, sessionOf, setsFor, trainingDay, upNext, visible, weekOf } from './schedule.js'
import * as start from './start.js'
import { minutesOf, sessionText } from './summary.js'
import { $, actions, copy, field, html, icon, makeRoom, picture, results, summary, toast } from './ui.js'
import {
  MISTAKES, MUSCLES, UNITS, dateText, kilos, loggedText, ltr, readNumber, restText, setCount, setsText, target,
} from './words.js'

/** The store, the stage, the rest timer and the way to the other screens. */
let app
/**
 * What is open: `view` is a session picked by hand, `open` the key of the open exercise (null: none, undefined: the next one),
 * `picks` the exercise chosen in each step, `draft` what was typed for the next set, `edit` the number of the set being changed.
 */
let live = {}

const fresh = (day) => ({ day, view: undefined, open: undefined, picks: {}, draft: {}, edit: undefined })
const calm = matchMedia('(prefers-reduced-motion: reduce)')

export function setup(parts) {
  app = parts
  const { timer, ...kept } = app.store.live
  live = { ...fresh(''), ...kept }
  if (timer) app.rest.set(timer)
  app.stage.onchange = () => showFacts()
  $('list').addEventListener('input', ({ target }) => {
    if (target.id in FIELDS) keep({ draft: { ...live.draft, [FIELDS[target.id]]: readNumber(target.value) } })
  })
  $('list').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.id in FIELDS) event.target.blur()
  })
  $('list').addEventListener('toggle', ({ target }) => target.id === 'before' && keep({ before: target.open }), true)
}

function keep(changes) {
  live = { ...live, ...changes }
  app.store.live = { ...live, timer: app.rest.timer }
}
export const keepTimer = () => keep({})

/** Forgets what is open, for example when another plan is followed. */
export const clear = () => keep(fresh(''))

// ------------------------------------------------------------------ what is on the screen

/** Starts over on another day, and when the session that was open is gone from its plan. */
function look() {
  const now = trainingDay(app.store.state.sessions)
  if (live.day !== now || (live.view && planOf(live.view.plan)?.order[live.view.at] === undefined)) live = fresh(now)
  return now
}

function read() {
  const { store } = app
  const { sessions, since } = store.state
  const now = look()
  const { view } = live
  const day = view?.day ?? now
  const plan = planOf(view?.plan ?? store.state.plan)
  const next = view ? { ...view, ...(plan.own && { week: weekOf(plan, day) }) } : upNext(plan, sessions, day, since)
  const soon = !view && next.rest ? coming(plan, sessions, day, since) : null
  const { week, at } = soon ?? next
  const place = { plan: plan.id, week, at, day }
  const session = sessionOf(plan, week, at)
  const logged = store.find(place)
  const doneIn = (step) => logged?.sets.filter((set) => set.step === step.key) ?? []
  const picked = (step) => pick(step, doneIn(step))
  const shown = new Set(visible(session.steps, picked))
  const steps = session.steps
    .filter((step) => shown.has(step) || doneIn(step).length)
    .map((step) => {
      const option = picked(step)
      return { step, option, sets: setsFor(step, option), after: afterFor(plan, step, option), done: doneIn(step) }
    })
  const open = live.open === undefined ? (next.rest ? null : steps.find((s) => s.done.length < s.sets.length)?.step.key) : live.open
  return {
    ...{ plan, week, at, day, place, session, logged, steps, now },
    past: day !== now,
    rest: next.rest ?? null,
    start: next.start,
    soon,
    entry: steps.find((s) => s.step.key === open),
    total: steps.reduce((n, s) => n + s.sets.length, 0),
    count: steps.reduce((n, s) => n + Math.min(s.done.length, s.sets.length), 0),
    earlier: sessions.filter((s) => s !== logged && s.day <= day),
  }
}

/** The exercise of a step: the one picked now, or the one logged, or the main one that was used last. */
function pick(step, done) {
  const find = (id) => step.options.find((option) => option.id === id)
  const chosen = find(live.picks[step.key]) ?? find(done.at(-1)?.x)
  if (chosen) return chosen
  const mains = step.options.filter((option) => !option.alternative)
  if (mains.length > 1) {
    for (const { sets } of app.store.state.sessions.toReversed()) {
      const used = sets.findLast((set) => mains.some((option) => option.id === set.x))
      if (used) return find(used.x)
    }
  }
  return mains[0]
}

const nameOf = ({ id, hint }) => EXERCISES[id].ar + (hint ? ` (${hint})` : '')

// ------------------------------------------------------------------ the page

export function render() {
  const { store, stage } = app
  const { plan: id } = store.state
  look()
  // A session of the log can be opened without following any plan.
  if (start.asking() || (!live.view && (!id || planOf(id).sequence?.length === 0))) {
    ring(0)
    $('stage-name').firstElementChild.hidden = true
    stage.show('barbell-bench')
    return start.render()
  }
  const now = read()
  const { plan, week, session, steps, entry, count, total, rest, soon } = now
  const { phase } = session
  const complete = total > 0 && count === total

  $('head').innerHTML = html`
    <p class="when">
      ${live.view
        ? html`<button type="button" data-do="back" class="back">${icon('back')}ارجع لليوم</button>`
        : html`<span>${dateText(now.day)}</span>`}
      <button type="button" data-do="tab" data-tab="week">${plan.name}، ${ltr(`الأسبوع ${week}`)}${icon('next')}</button>
    </p>
    <h1>${now.start ? start.title(now.start, now.now) : rest ? 'اليوم راحة' : session.title}</h1>
    <p class="count">${!rest && (complete ? html`${icon('check')} كاملة` : html`<b>${count}</b> من ${setCount(total)}`)}</p>
    <p class="focus">${rest ?? (now.past ? dateText(now.day, { year: true }) : session.focus)}</p>`

  $('list').innerHTML = html`
    ${!store.kept && html`<div class="band"><p><b>التسجيل ما ينحفظ هنا.</b> متصفحك مانع الحفظ. افتح التطبيق بنافذة عادية، مو خاصة.</p></div>`}
    ${soon && html`<div class="band"><p><b>${now.start ? 'أول تمرين' : 'الجاية'}: ${session.title}، ${dateText(soon.day)}</b> تبي تتمرن اليوم؟ سجّل عادي${!plan.own && '، والترتيب يكمّل من مكانه'}.</p></div>`}
    ${phase.notice && html`<div class="band"><p><b>${phase.name}</b> ${phase.about}</p></div>`}
    ${before(now)}
    ${steps.map((s, i) => row(now, s, steps[i + 1]?.step.number === s.step.number))}
    ${complete && finish(now)}`

  makeRoom()
  stage.show(entry?.option.id ?? stage.x ?? steps[0]?.option.id ?? 'barbell-bench')
  $('stage-name').firstElementChild.hidden = Boolean(entry)
  ring(total && count / total)
  showFacts()
  const after = steps[steps.indexOf(entry) + 1]
  if (entry && after) stage.prepare(after.option.id)
}

/** The part of the session that is done, as an arc around the figure. */
function ring(part) {
  const round = 2 * Math.PI * $('ring-done').r.baseVal.value
  $('ring-done').style.strokeDasharray = `${round * part} ${round}`
}

function before({ plan, session }) {
  const { phase, tip } = session
  return plan.warmup.length > 0 && html`<details id="before" ${live.before && 'open'}>
    ${summary(html`<b>قبل ما تبدأ</b><span>الإحماء وملاحظات الأسبوع</span>`)}
    <h3>الإحماء</h3>
    <ul>${plan.warmup.map((line) => html`<li>${line}</li>`)}</ul>
    ${!phase.notice && html`<h3>${phase.name}</h3><p>${phase.about}</p>`}
    ${tip && html`<h3>انتبه لها اليوم</h3><p>${tip}</p>`}
  </details>`
}

function row(now, s, tied) {
  const { step, option, sets, after, done } = s
  const open = s === now.entry
  const complete = done.length >= sets.length
  return html`<article id="step-${step.key}" class="step ${open && 'open'} ${complete && 'complete'} ${tied && 'tied'}">
    <h2><button type="button" id="open-${step.key}" data-do="open" data-key="${step.key}" aria-expanded="${open}">
      ${!open && picture(option.id)}
      <span class="names">
        <b><i>${step.number}${step.letter}</i> ${nameOf(option)}</b>
        ${option.english && html`<span class="en" lang="en" dir="ltr">${option.english}</span>`}
        ${!open && html`<span class="sum">${done.length ? done.map((set) => html`<span>${loggedText(set)}</span>`) : setsText(sets, after)}</span>`}
      </span>
      ${complete ? html`<span class="mark">${icon('check')}<span class="hidden">خلص</span></span>` : !open && html`<span class="mini" aria-hidden="true">${sets.map((set, i) => html`<i class="${set.heavy && 'heavy'} ${i < done.length && 'on'}"></i>`)}</span>`}
    </button></h2>
    ${open && card(now, s)}
  </article>`
}

// ------------------------------------------------------------------ the open exercise

/** The fields of the form and what they mean in a set. */
const FIELDS = { weight: 'w', reps: 'r' }
/** Whether a set may be logged without a weight. */
const mayBeBare = ({ body, bare, own }) => Boolean(body || bare || own)

/** What stands in the two fields: the set that is being changed, what was typed, or the suggestion. */
function values(now, { option, sets, done }) {
  const hint = suggest({ ...now, phase: now.session.phase, sets, x: option.id, logged: done, earlier: history(now.earlier, option.id) })
  return { hint, ...hint, ...done[live.edit], ...live.draft }
}

function card(now, s) {
  const { step, option, sets, after, done } = s
  const x = EXERCISES[option.id]
  const { hint, w, r } = values(now, s)
  const { unit } = sets[0]
  const editing = done[live.edit] !== undefined
  const index = editing ? live.edit : done.length
  const extra = index >= sets.length
  const last = history(now.earlier, option.id)[0]
  const weight = x.help ? 'وزن المساعدة' : x.body ? 'وزن إضافي' : x.db ? 'وزن الدمبل الواحد' : x.kb ? 'وزن الكيتل بل' : 'الوزن'
  const top = `آخر مرة وصلت أعلى رقم ${sets[index]?.heavy ? 'بالثقيلة' : 'بكل المجموعات'}.`
  const { light, percent } = now.session.phase
  const place = `${index + 1} من ${sets.length}`

  return html`<div class="card">
    ${bar(s, index)}
    ${!editing && hint.raise && hint.w !== null && live.draft.w === undefined && html`<p class="raise">
      <span>${top} ${now.plan.own ? `تبي ${hint.raise > 0 ? 'تزيد الوزن' : 'تخفّف المساعدة'}؟` : `خطتك تقول ${hint.raise > 0 ? 'زِد الوزن' : 'خفّف المساعدة'}.`}</span>
      <button type="button" data-do="raise" data-w="${hint.w + hint.raise}" data-r="${sets[index]?.lo ?? r}">${ltr(`${hint.raise > 0 ? '+' : '−'}${kilos(Math.abs(hint.raise))}`)} كجم</button>
    </p>`}
    <div class="fields ${x.bare && 'one'}">
      ${!x.bare && field('weight', html`${weight} <small>كجم</small>`, w === null ? '' : kilos(w), mayBeBare(x) ? 'بدون' : 'اكتب')}
      ${field('reps', html`${UNITS[unit].name} ${aim(sets[index])}`, r ?? '', 'اكتب')}
    </div>
    ${!editing && light && percent < 100 && hint.w !== null && !done.length && html`<p class="note">حسبناها ${ltr(`${percent}%`)} من وزنك بآخر أسبوع عادي.</p>`}
    ${editing
      ? html`<div class="buttons"><button type="button" class="go" data-do="log">احفظ التعديل</button><button type="button" data-do="remove">احذف المجموعة</button><button type="button" data-do="cancel">إلغاء</button></div>`
      : html`<button type="button" id="save" class="go ${extra && 'extra'}" data-do="log">${extra ? 'سجّل مجموعة زيادة' : sets[index].heavy ? `سجّل الثقيلة، ${place}` : `سجّل المجموعة ${place}`}</button>`}
    ${remark(s, index)}
    ${step.options.length > 1 && html`<div class="choices" role="group" aria-label="التمرين أو بديله">
      ${step.options.map((o) => html`<button type="button" data-do="pick" data-key="${step.key}" data-x="${o.id}" aria-pressed="${o === option}">
        <small>${o.alternative ? 'البديل' : 'الأساسي'}</small>${EXERCISES[o.id].short ?? nameOf(o)}
      </button>`)}
    </div>`}
    <dl>
      ${last && html`<div><dt>آخر مرة</dt><dd>${dateText(last.session.day)}${last.light && '، أسبوع تخفيف'}<br>${results(last.sets)}</dd></div>`}
      <div><dt>الراحة</dt><dd>${restText(step.rest, step.letter)}</dd></div>
      ${step.muscle && html`<div><dt>العضلة</dt><dd>${step.muscle}</dd></div>`}
      ${step.note && html`<div><dt>ملاحظة</dt><dd>${step.note}</dd></div>`}
      ${after?.startsWith('drop') && now.plan.drop && html`<div><dt>الدروب ست</dt><dd>${now.plan.drop}</dd></div>`}
      ${x.diff && html`<div><dt>الحركة</dt><dd>${x.diff}</dd></div>`}
    </dl>
    <div id="facts"></div>
    <a class="video" href="https://www.youtube.com/results?search_query=${encodeURIComponent(option.english ? `${option.english} proper form tutorial` : `طريقة أداء ${x.ar}`)}" target="_blank" rel="noopener">${icon('video')}فيديو الأداء</a>
  </div>`
}

/** The sets as plates on a bar: red for the heavy one, filled when done. */
function bar({ sets, done, after }, index) {
  const places = Array.from({ length: Math.max(sets.length, done.length, index + 1) }, (_, i) => i)
  return html`<ol class="bar">${places.map((i) => {
    const set = sets[i]
    const heavy = done[i] ? done[i].heavy : set?.heavy
    const small = i === sets.length - 1 && after?.startsWith('drop')
    const plate = html`<i class="plate ${small && after}">${i + 1}</i><span>${done[i] ? loggedText(done[i]) : set ? target(set) : ''}</span>`
    return html`<li class="${heavy && 'heavy'} ${done[i] && 'on'} ${i === index && 'now'}">${done[i]
      ? html`<button type="button" data-do="edit" data-i="${i}" aria-label="المجموعة ${i + 1}: ${loggedText(done[i])}. عدّلها">${plate}</button>`
      : plate}</li>`
  })}</ol>`
}

/** The number the plan asks for in this set. */
function aim(set) {
  if (set?.max) return 'لأقصى عدد'
  const side = { leg: ' لكل رجل', hand: ' لكل يد' }[set?.side]
  return set?.lo && html`<b>${target({ ...set, unit: 'reps' })}</b>${side}`
}

/** What is special about this set. */
function remark({ sets, after }, index) {
  const text = index >= sets.length
    ? 'خلّصت مجموعات الخطة. تقدر تزيد إذا تبي.'
    : index === sets.length - 1 && after
      ? { drop: 'هذي آخر مجموعة، وبعدها دروب ست.', drops: 'هذي آخر مجموعة، وبعدها دروب ست مرتين.', pause: 'هذي آخر مجموعة: بعدها توقف 10 ث وكمّل لأقصى عدد.' }[after]
      : !sets[index].lo && !sets[index].max && 'خطتك ما تحدد كم ثانية. سجّل اللي تسويه.'
  return text && html`<p class="remark">${text}</p>`
}

/** The muscles and the common mistakes. A tap shows them on the figure. */
function showFacts() {
  const box = $('facts')
  const { stage } = app
  const facts = box && stage.facts(stage.x)
  if (!facts) return
  box.innerHTML = html`
    <h3>أخطاء شائعة <small>اضغط وشوفها على المجسم</small></h3>
    <div class="chips">${facts.mistakes.map(([, , label], i) => html`<button type="button" data-do="mistake" data-i="${i}" aria-pressed="${stage.mistake === i}">${MISTAKES[label]}</button>`)}</div>
    <h3>العضلات <small>اضغط وشوف مكانها</small></h3>
    <div class="chips">${facts.muscles.map(([name], i) => html`<button type="button" data-do="muscle" data-i="${i + 1}" aria-pressed="${stage.muscle === i + 1}">${MUSCLES[name]}</button>`)}</div>`
}

function finish({ plan, day, now, logged, past }) {
  const minutes = minutesOf(logged)
  const next = !past && !live.view && coming(plan, app.store.state.sessions, now, app.store.state.since)
  return html`<section class="finish" id="finish">
    <h2>خلّصت ${planOf(logged.plan).days[plan.order[logged.at]].title}</h2>
    <p>${setCount(logged.sets.length)}${minutes && `، ${minutes} دقيقة`}</p>
    <button type="button" data-do="copy" data-id="${logged.id}">انسخ الملخص لمدربك</button>
    ${next && html`<p>الجاية: ${plan.days[plan.order[next.at]].title}، ${dateText(next.day)}</p>`}
  </section>`
}

// ------------------------------------------------------------------ actions

/** Puts an exercise right under the stage. */
const move = (element) => element?.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' })

/** After a break in the middle of a session, the app opens where it was left. */
export function resume() {
  if (!$('list').querySelector('.step')) return
  const { count, entry } = read()
  if (count && entry) $(`step-${entry.step.key}`).scrollIntoView()
}

/** Shows a session in place of the one of today. `key` opens one of its exercises. */
export function show(view, key) {
  keep({ ...fresh(trainingDay(app.store.state.sessions)), view, open: key })
  app.go('today')
  if (key !== undefined) move($(`step-${key}`))
}

Object.assign(actions, {
  back() {
    clear()
    render()
    scrollTo(0, 0)
  },

  open({ key }) {
    const { entry } = read()
    const close = entry?.step.key === key
    keep({ open: close ? null : key, draft: {}, edit: undefined })
    render()
    if (!close) move($(`step-${key}`))
  },

  pick({ key, x }) {
    keep({ picks: { ...live.picks, [key]: x }, draft: {}, edit: undefined })
    render()
  },

  step({ for: id, by }) {
    const { entry } = read()
    const { unit } = entry.sets[0]
    const size = id === 'weight' ? grain(entry.option.id) : unit === 's' || unit === 'm' ? 5 : 1
    const value = readNumber($(id).value)
    const least = id === 'weight' ? 0 : 1
    const next = value === null ? (by > 0 ? size : null) : Math.max(least, value + by * size)
    $(id).value = next === null ? '' : kilos(next)
    keep({ draft: { ...live.draft, [FIELDS[id]]: next } })
  },

  raise({ w, r }) {
    keep({ draft: { w: Number(w), r: Number(r) } })
    render()
  },

  edit({ i }) {
    keep({ edit: live.edit === Number(i) ? undefined : Number(i), draft: {} })
    render()
  },

  cancel() {
    keep({ edit: undefined, draft: {} })
    render()
  },

  remove() {
    const { logged, entry } = read()
    const before = structuredClone(logged)
    app.store.remove(logged, entry.done[live.edit])
    keep({ edit: undefined, draft: {}, open: entry.step.key })
    render()
    toast('انحذفت المجموعة', () => {
      app.store.put(before)
      render()
    })
  },

  log() {
    const now = read()
    const { entry, steps, logged, place, past } = now
    const { step, option, sets, done } = entry
    const { w, r } = values(now, entry)
    const { unit } = sets[0]
    if (w === null && !mayBeBare(EXERCISES[option.id])) return ask('weight', 'اكتب الوزن أول')
    if (!r) return ask('reps', `اكتب ${UNITS[unit].name} أول`)
    if (done[live.edit]) {
      app.store.change(done[live.edit], { w, r })
      keep({ edit: undefined, draft: {} })
      render()
      return toast('تعدّلت المجموعة')
    }
    app.store.add(place, {
      ...{ step: step.key, x: option.id, w, r },
      ...(sets[done.length]?.heavy && { heavy: true }),
      ...(option.alternative && { alt: true }),
      ...(unit !== 'reps' && { unit }),
      // Sets that are added to a session of another day follow its last one.
      time: past && logged ? logged.sets.at(-1).time + 1 : Date.now(),
    })
    const counts = steps.map((s) => s.done.length + (s === entry ? 1 : 0))
    const { next, rest } = follow(steps.map((s) => s.step), counts, steps.indexOf(entry))
    const then = steps[next]
    keep({ open: then?.step.key ?? null, draft: {}, view: sameAsToday(place) ? undefined : live.view })
    // Filling in a session of another day leaves the clock alone.
    if (!past) app.rest.start(rest, then === entry ? `بعدها المجموعة ${counts[next] + 1}` : then && `بعدها ${nameOf(then.option)}`)
    render()
    move(then ? $(`step-${then.step.key}`) : $('finish'))
    if (then) $('save')?.focus({ preventScroll: true })
  },

  muscle({ i }) {
    app.stage.select(app.stage.muscle === Number(i) ? 0 : Number(i))
  },

  mistake({ i }) {
    app.stage.compare(app.stage.mistake === Number(i) ? null : Number(i))
  },

  async copy({ id }) {
    const session = app.store.state.sessions.find((s) => s.id === id)
    toast((await copy(sessionText(session))) ? 'انتسخ الملخص. الصقه بالمحادثة.' : 'المتصفح منع النسخ')
  },
})

/** Whether the app would show this session today anyway. */
function sameAsToday({ plan, week, at, day }) {
  const { state } = app.store
  if (plan !== state.plan || day !== trainingDay(state.sessions)) return false
  const next = upNext(planOf(plan), state.sessions, day, state.since)
  return next.week === week && next.at === at
}

function ask(id, text) {
  toast(text)
  $(id).focus()
}
