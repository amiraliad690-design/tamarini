// Where people write a schedule of their own: its days, the exercises of every day, and the first day.
// Everything is saved at once.
import { GROUPS } from './catalog.js'
import { EXERCISES } from './exercises.js'
import { find } from './find.js'
import * as own from './own.js'
import { planOf, trainingDay } from './schedule.js'
import { preview } from './start.js'
import { $, actions, field, homeScreen, html, icon, picture, toast } from './ui.js'
import { DAYS, UNITS, exerciseCount, readNumber, restText, setsText } from './words.js'

let app
/** The schedule that is written, as own.js describes it. */
let plan = null
/**
 * What is open: the id of the `plan`, the number of a `day`, the key of a `step`, and whether its `more` options show.
 * `pick` is there while exercises are chosen: the `group` or the `text` that is searched, how many are shown,
 * the keys of those that were `added` by their exercise, and the `step` that gets another exercise instead.
 */
let open = null

/** People leave the app to look at the plan they copy. When the phone closes it meanwhile, it opens here again. */
const AWAY = 2 * 36e5
/** The numbers of an exercise, and the fields they stand in. */
const NUMBERS = { 'n-sets': 'sets', 'n-rest': 'rest', 'n-lo': 'lo', 'n-hi': 'hi' }
const MINE = 'تمارينك'
const LIMIT = 60

export function setup(parts) {
  app = parts
  const { store } = app
  const last = store.editing
  const known = last && Date.now() - last.time < AWAY && store.own(last.plan)
  if (known && !known.removed) [open, plan] = [last, known]
  for (const old of store.state.plans.filter((p) => p !== plan && !p.removed && own.isEmpty(p))) store.removePlan(old)

  const box = $('edit')
  box.addEventListener('input', ({ target }) => typed[target.id]?.(target.value))
  box.addEventListener('change', ({ target }) => (target.id in NUMBERS ? commit(target) : changed[target.id]?.(target)))
  box.addEventListener('keydown', ({ key, target }) => key === 'Enter' && target.matches('input') && target.blur())
}

/** Goes on where the app was closed a short while ago. Returns whether there was anything open. */
export function resume() {
  if (!open) return false
  app.go('edit')
  into(`part-${open.step ?? open.day}`)
  return true
}

/** Opens a schedule, or a new one. */
export function write(id) {
  plan = id ? app.store.own(id) : own.newPlan(today())
  if (!id) {
    own.addDay(plan)
    app.store.putPlan(plan)
  }
  open = { plan: plan.id, day: plan.days.length === 1 ? plan.days[0].n : null }
  app.go('edit')
  scrollTo(0, 0)
}

/** Closes it. A new schedule without anything in it is not kept. */
export function leave() {
  if (!open) return
  commit()
  if (own.isEmpty(plan)) app.store.removePlan(plan)
  app.lookAt(plan.id)
  open = plan = app.store.editing = null
  document.body.classList.remove('picking')
  app.changed()
}

const today = () => trainingDay(app.store.state.sessions)
const dayNow = () => plan.days.find((day) => day.n === open.day)
const stepNow = () => dayNow()?.steps.find((step) => step.key === open.step)
const used = () => app.store.used(plan.id)

function save() {
  app.store.putPlan(plan)
}

function look(changes) {
  open = { ...open, ...changes }
  render()
}

/** Changes something that can be taken back. */
function undoable(text, change) {
  const before = structuredClone(plan)
  const was = open
  change()
  save()
  render()
  toast(text, () => {
    app.store.putPlan(before)
    if (open?.plan === before.id) [plan, open] = [before, { ...was, pick: null }]
    app.changed()
    app.refresh()
  })
}

// ------------------------------------------------------------------ the page

export function render() {
  app.store.editing = { ...open, time: Date.now() }
  document.body.classList.toggle('picking', Boolean(open.pick))
  const { id } = document.activeElement
  $('edit').innerHTML = open.pick ? picker() : page()
  if (id) $(id)?.focus({ preventScroll: true })
  if (open.pick) $('groups').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
}

function page() {
  const followed = app.store.state.plan === plan.id
  const ready = plan.days.some((day) => day.steps.length)
  return html`
    <header class="top">
      <p class="when"><button type="button" class="back" data-do="tab" data-tab="week">${icon('back')}الجدول</button></p>
      <h1>${followed ? 'عدّل جدولك' : 'اكتب جدولك'}</h1>
      <p>كل شي تكتبه ينحفظ أول بأول.</p>
    </header>
    ${homeScreen()}
    <section class="form">
      <label for="plan-name">اسم الجدول</label>
      <input type="text" id="plan-name" value="${plan.name}" placeholder="جدولي" maxlength="30" autocomplete="off" enterkeyhint="done">
      <label for="plan-start">تاريخ البداية</label>
      <input type="date" id="plan-start" value="${plan.start}" required>
      <p class="note" id="plan-week">${preview(planOf(plan.id), plan.start, today())}</p>
    </section>
    <ol class="parts">${plan.days.map(dayPart)}</ol>
    ${own.canAddDay(plan) && html`<button type="button" class="add" data-do="day-add">${icon('plus')}أضف يوم</button>`}
    <div class="form">
      <button type="button" class="go" data-do="plan-done" ${!ready && 'disabled'}>${followed ? 'تم' : 'امشِ على هالجدول'}</button>
      ${!ready && html`<p class="note">أضف تمرين واحد على الأقل عشان تبدأ.</p>`}
      <div class="buttons"><button type="button" data-do="plan-remove">احذف الجدول</button></div>
    </div>`
}

/** What a closed day shows: its weekdays and how much there is to do. */
function about(day) {
  const parts = [...day.on.map((weekday) => DAYS[weekday]), day.steps.length ? exerciseCount(day.steps.length) : 'بدون تمارين للحين']
  return parts.join('، ')
}

function dayPart(day) {
  const isOpen = day.n === open.day
  return html`<li id="part-${day.n}" class="part ${isOpen && 'open'}">
    <h2><button type="button" id="part-${day.n}-head" data-do="day-open" data-n="${day.n}" aria-expanded="${isOpen}">
      <b>${own.titleOf(plan, day)}</b>
      <span>${about(day)}</span>
      ${icon('down')}
    </button></h2>
    ${isOpen && dayBody(day)}
  </li>`
}

function dayBody(day) {
  const at = plan.days.indexOf(day)
  const fixed = plan.days.some((d) => d.on.length)
  return html`<div class="form">
    <label for="day-name">اسم اليوم</label>
    <input type="text" id="day-name" value="${day.title}" placeholder="مثلًا: يوم الصدر" maxlength="30" autocomplete="off" enterkeyhint="done">
    <p class="label" id="on">بأي يوم من الأسبوع؟</p>
    <div class="weekdays" role="group" aria-labelledby="on">${own.WEEK.map((weekday) => html`<button type="button" id="on-${weekday}" data-do="day-on" data-weekday="${weekday}" aria-pressed="${day.on.includes(weekday)}">${DAYS[weekday].slice(2)}</button>`)}</div>
    ${!day.on.length && html`<p class="note">${fixed ? 'هاليوم ما يطلع لحاله، لأن ما له يوم ثابت. تفتحه من الجدول.' : 'اختياري. بدونها يطلع لك كل يوم بدوره، وتكمّل من وين وقفت.'}</p>`}
  </div>
  <ol class="items">${day.steps.map((step, i) => stepPart(day, step, i))}</ol>
  ${own.canAddStep(day) && html`<button type="button" class="add" data-do="find">${icon('plus')}${day.steps.length ? 'أضف تمارين' : 'اختر تمارين هاليوم'}</button>`}
  <div class="buttons">
    <button type="button" id="day-up" data-do="day-move" data-by="-1" ${!at && 'disabled'}>قدّم اليوم</button>
    <button type="button" id="day-down" data-do="day-move" data-by="1" ${at === plan.days.length - 1 && 'disabled'}>أخّر اليوم</button>
    <button type="button" data-do="day-copy" ${!own.canAddDay(plan) && 'disabled'}>كرّر اليوم</button>
    <button type="button" data-do="day-remove">احذف اليوم</button>
  </div>`
}

// ------------------------------------------------------------------ one exercise

/** The step as the first screen shows it, with its number and the letter of its pair. */
const readyStep = (day, step) => planOf(plan.id).days[day.n].steps.find(({ key }) => key === step.key)

function sum(day, step) {
  const { sets, after, rest, letter } = readyStep(day, step)
  return html`<span>${setsText(sets, after)}</span><span class="minor">الراحة: ${restText(rest, letter)}</span>`
}

function stepPart(day, step, i) {
  const isOpen = step.key === open.step
  const { number, letter } = readyStep(day, step)
  const { ar, en } = EXERCISES[step.x]
  return html`<li id="part-${step.key}" class="item ${isOpen && 'open'} ${letter === 'أ' && 'tied'}">
    <button type="button" id="part-${step.key}-head" data-do="step-open" data-key="${step.key}" aria-expanded="${isOpen}">
      ${picture(step.x)}
      <span class="names">
        <b><i>${number}${letter}</i> ${ar}</b>
        ${en && html`<span class="en" lang="en" dir="ltr">${en}</span>`}
        <span id="sum-${step.key}" class="names">${sum(day, step)}</span>
      </span>
      ${icon('down')}
    </button>
    ${isOpen && stepBody(day, step, i, letter)}
  </li>`
}

function stepBody(day, step, i, letter) {
  const { name } = UNITS[step.unit]
  const others = own.likeIt(day, step).length
  const check = (id, on, text) => html`<label class="check"><input type="checkbox" id="${id}" ${on && 'checked'}> ${text}</label>`
  return html`<div class="card">
    <div class="fields">
      ${field('n-sets', 'المجموعات', step.sets, '', 'count')}
      ${letter !== 'أ' && field('n-rest', html`الراحة <small>بالثواني</small>`, step.rest, '', 'count')}
      ${!step.max && field('n-lo', `${name} من`, step.lo, '', 'count')}
      ${!step.max && field('n-hi', 'إلى', step.hi, '', 'count')}
    </div>
    ${others > 0 && html`<div class="buttons"><button type="button" class="wide" data-do="step-all">نفس الأرقام لباقي تمارين اليوم</button></div>`}
    <details id="more" ${open.more && 'open'}>
      <summary><span class="row">خيارات أكثر${icon('down')}</span></summary>
      <div class="choices" role="group" aria-label="العدّ">${['reps', 's', 'min', 'm'].map((unit) => html`<button type="button" id="unit-${unit}" data-do="step-unit" data-unit="${unit}" aria-pressed="${unit === step.unit}">${UNITS[unit].name}</button>`)}</div>
      ${check('max', step.max, 'لأقصى عدد')}
      ${check('drop', step.drop, 'آخر مجموعة دروب ست')}
      ${letter === 'ب' ? html`<p class="note">سوبر ست مع التمرين اللي قبله.</p>` : i < day.steps.length - 1 && check('pair', step.pair, 'سوبر ست مع التمرين اللي بعده')}
      <label for="note">ملاحظة</label>
      <input type="text" id="note" value="${step.note ?? ''}" placeholder="مثلًا: نزول بطيء" maxlength="200" autocomplete="off" enterkeyhint="done">
    </details>
    <div class="buttons four">
      <button type="button" id="step-up" data-do="step-move" data-by="-1" aria-label="ارفعه فوق" ${!i && 'disabled'}>${icon('up')}</button>
      <button type="button" id="step-down" data-do="step-move" data-by="1" aria-label="نزّله تحت" ${i === day.steps.length - 1 && 'disabled'}>${icon('down')}</button>
      <button type="button" data-do="find" data-key="${step.key}">بدّله</button>
      <button type="button" data-do="step-remove">احذفه</button>
    </div>
  </div>`
}

/** Shows changed numbers without drawing the page again, because the finger may still be on a button. */
function refresh() {
  const [day, step] = [dayNow(), stepNow()]
  $(`sum-${step.key}`).innerHTML = sum(day, step)
  for (const [id, name] of Object.entries(NUMBERS)) if ($(id)) $(id).value = step[name]
}

/** Takes over a number that was typed. A phone leaves the field open when a button is tapped, so every action asks for it. */
function commit(input = document.activeElement) {
  const name = NUMBERS[input?.id]
  const step = name && stepNow()
  if (!step) return
  const value = readNumber(input.value)
  if (value !== null && value !== step[name]) {
    own.setNumber(step, name, value)
    save()
  }
  refresh()
}

/** What is typed into the text fields. */
const typed = {
  'plan-name'(value) {
    plan.name = value
    save()
  },
  'day-name'(value) {
    const day = dayNow()
    day.title = value
    save()
    $(`part-${day.n}-head`).firstElementChild.textContent = own.titleOf(plan, day)
  },
  note(value) {
    stepNow().note = value
    save()
  },
  search(value) {
    const { pick } = open
    pick.text = value
    pick.limit = LIMIT
    showFound()
  },
}

/** What is chosen in the other fields. */
const changed = {
  'plan-start'({ value }) {
    if (!own.isDay(value)) return
    plan.start = value
    save()
    $('plan-week').textContent = preview(planOf(plan.id), value, today())
  },
  max: ({ checked }) => mark('max', checked),
  drop: ({ checked }) => mark('drop', checked),
  pair: ({ checked }) => mark('pair', checked),
}

function mark(name, on) {
  stepNow()[name] = on
  save()
  look({ more: true })
}

const into = (id) => $(id)?.scrollIntoView({ block: 'start' })

// ------------------------------------------------------------------ choosing exercises

/** The group to begin with: the one of the last exercise, or what the name of the day says. */
function groupFor(day) {
  const last = day.steps.at(-1)
  if (last) return EXERCISES[last.x].group ?? MINE
  const said = [
    [/صدر|بوش|علوي|أمامي|امامي/, 'الصدر'],
    [/ظهر|بول|سحب|خلفي/, 'الظهر'],
    [/كتف|كتاف/, 'الكتف'],
    [/باي|ذراع/, 'الباي'],
    [/تراي/, 'التراي'],
    [/رجل|رجول|أرجل|ارجل|ليق|سفلي|فخذ/, 'الفخذ الأمامي'],
    [/بطن/, 'البطن'],
    [/كارديو|جري|مشي/, 'كارديو'],
  ]
  return said.find(([words]) => words.test(day.title))?.[1] ?? GROUPS[0].name
}

function picker() {
  const { pick } = open
  const mine = Object.values(EXERCISES).some((e) => e.own)
  return html`
    <header class="top finder">
      <p class="when"><b>${pick.step ? 'اختر بداله' : own.titleOf(plan, dayNow())}</b><button type="button" id="picked" class="done" data-do="picked">${picked()}</button></p>
      <p class="find">${icon('search')}<input type="search" id="search" value="${pick.text}" placeholder="اكتب اسم التمرين" aria-label="اكتب اسم التمرين" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></p>
      <div id="groups" role="group" aria-label="العضلة">${[...GROUPS.map(({ name }) => name), ...(mine ? [MINE] : [])].map((name) => html`<button type="button" data-do="group" data-name="${name}" aria-pressed="${!pick.text.trim() && name === pick.group}">${name}</button>`)}</div>
    </header>
    <div id="found">${found()}</div>`
}

const picked = () => {
  const count = Object.keys(open.pick.added).length
  return open.pick.step ? 'إلغاء' : count ? `تم، ${exerciseCount(count)}` : 'تم'
}

function found() {
  const { text, group, limit } = open.pick
  const words = text.trim()
  const ids = words ? find(words, group) : group === MINE ? Object.keys(EXERCISES).filter((x) => EXERCISES[x].own) : GROUPS.find(({ name }) => name === group).ids
  return html`${words && !ids.length && html`<p class="empty">ما لقينا تمرين بهالاسم. جرّب كلمة ثانية، أو أضفه باسمه.</p>`}
    <ul>${ids.slice(0, limit).map((x) => html`<li>${choice(x)}</li>`)}</ul>
    ${ids.length > limit && html`<p class="empty"><button type="button" class="link" data-do="found-more">اعرض الباقي</button></p>`}
    ${words.length > 1 && !ids.some((x) => EXERCISES[x].ar === words) && html`<button type="button" class="add" data-do="name-it">${icon('plus')}<span>أضف «${words}» باسمه<small>بدون حركة ثلاثية الأبعاد</small></span></button>`}`
}

function choice(x) {
  const { ar, en, group } = EXERCISES[x]
  const { added, text } = open.pick
  return html`<button type="button" id="take-${x}" class="choice" data-do="take" data-x="${x}" aria-pressed="${x in added}">
    ${picture(x)}
    <span class="names"><b>${ar}</b>${en && html`<span class="en" lang="en" dir="ltr">${en}</span>`}${text.trim() && group && html`<span class="minor">${group}</span>`}</span>
    <span class="mark">${icon(x in added ? 'check' : 'plus')}</span>
  </button>`
}

function showFound() {
  $('found').innerHTML = found()
  const { text, group } = open.pick
  for (const button of $('groups').children) button.setAttribute('aria-pressed', !text.trim() && button.dataset.name === group)
  scrollTo(0, 0)
}

/** Closes the list, and shows where the exercises went. */
function closePicker(key) {
  look({ pick: null, step: open.pick.step ? key : null })
  const part = $(`part-${key ?? dayNow().steps.at(-1)?.key}`) ?? $(`part-${open.day}`)
  part.scrollIntoView({ block: 'center' })
}

// ------------------------------------------------------------------ actions

/** Every action first takes over the number that is still being typed. */
const committed = (list) => Object.fromEntries(Object.entries(list).map(([name, run]) => [name, (data) => {
  commit()
  run(data)
}]))

Object.assign(actions, committed({
  write: ({ id }) => write(id),

  'plan-done'() {
    if (app.store.state.plan === plan.id) return app.go('week')
    app.choose(plan.id)
    app.go('today')
    scrollTo(0, 0)
  },

  'plan-remove'() {
    const { state } = app.store
    const before = structuredClone(plan)
    const followed = state.plan === plan.id
    const empty = own.isEmpty(plan)
    app.store.removePlan(plan)
    open = plan = app.store.editing = null
    app.changed()
    app.go('week')
    if (empty) return
    toast(`انحذف «${own.nameOf(before)}»`, () => {
      app.store.putPlan(before)
      if (followed) state.plan = before.id
      app.store.save()
      app.changed()
      app.refresh()
    })
  },

  // ---------------------------------------------------------------- days

  'day-open'({ n }) {
    const same = open.day === Number(n)
    look({ day: same ? null : Number(n), step: null })
    if (!same) into(`part-${n}`)
  },

  'day-add'() {
    const { n } = own.addDay(plan)
    save()
    look({ day: n, step: null })
    into(`part-${n}`)
  },

  'day-copy'() {
    const { n } = own.copyDay(plan, dayNow())
    save()
    look({ day: n, step: null })
    into(`part-${n}`)
    toast('هذي نسخة من اليوم اللي قبلها. عدّل عليها.')
  },

  'day-move'({ by }) {
    own.shift(plan.days, dayNow(), Number(by))
    save()
    render()
    into(`part-${open.day}`)
  },

  'day-remove'() {
    const day = dayNow()
    undoable(`انحذف «${own.titleOf(plan, day)}»`, () => {
      own.removeDay(plan, day, used())
      open = { ...open, day: null, step: null }
    })
  },

  'day-on'({ weekday }) {
    const day = dayNow()
    const before = structuredClone(plan)
    const other = own.toggleWeekday(plan, day, Number(weekday))
    save()
    render()
    if (!other) return
    toast(`${DAYS[weekday]} كان على «${own.titleOf(plan, other)}» وانتقل هنا`, () => {
      app.store.putPlan(before)
      if (open?.plan === before.id) plan = before
      app.changed()
      app.refresh()
    })
  },

  // ---------------------------------------------------------------- exercises

  'step-open'({ key }) {
    const same = open.step === key
    look({ step: same ? null : key, more: false })
    if (!same) into(`part-${key}`)
  },

  count({ for: id, by }) {
    const step = stepNow()
    const name = NUMBERS[id]
    const what = name === 'lo' || name === 'hi' ? step.unit : name
    own.setNumber(step, name, step[name] + by * own.stepOf(what, step[name], Number(by)))
    save()
    refresh()
  },

  'step-all'() {
    const [day, step] = [dayNow(), stepNow()]
    undoable(`صارت نفسها بـ${exerciseCount(own.likeIt(day, step).length)}`, () => own.applyToAll(day, step))
  },

  'step-unit'({ unit }) {
    if (stepNow().unit === unit) return
    own.setUnit(stepNow(), unit)
    save()
    look({ more: true })
  },

  'step-move'({ by }) {
    own.shift(dayNow().steps, stepNow(), Number(by))
    save()
    render()
    into(`part-${open.step}`)
  },

  'step-remove'() {
    const [day, step] = [dayNow(), stepNow()]
    undoable(`انحذف «${EXERCISES[step.x].ar}»`, () => {
      own.removeStep(day, step, used())
      open = { ...open, step: null }
    })
  },

  // ---------------------------------------------------------------- choosing exercises

  find({ key }) {
    look({ pick: { step: key, group: groupFor(dayNow()), text: '', limit: LIMIT, added: {} } })
    scrollTo(0, 0)
  },

  group({ name }) {
    Object.assign(open.pick, { group: name, text: '', limit: LIMIT })
    $('search').value = ''
    showFound()
  },

  'found-more'() {
    open.pick.limit = 1000
    $('found').innerHTML = found()
  },

  take({ x }) {
    const day = dayNow()
    const { step: key, added } = open.pick
    if (key) {
      const next = own.replaceStep(plan, day, day.steps.find((step) => step.key === key), x, used())
      save()
      return closePicker(next.key)
    }
    if (x in added) {
      own.removeStep(day, day.steps.find((step) => step.key === added[x]), used())
      delete added[x]
    } else if (own.canAddStep(day)) added[x] = own.addStep(plan, day, x).key
    else return toast('وصلت أكثر عدد لليوم')
    save()
    // A new exercise is not in the list yet.
    if ($(`take-${x}`)) $(`take-${x}`).outerHTML = choice(x)
    $('picked').textContent = picked()
  },

  /** Adds an exercise that is not in the library, by the name that was typed. */
  'name-it'() {
    const x = app.store.addExercise(open.pick.text)
    if (open.pick.step || !(x in open.pick.added)) actions.take({ x })
    if (!open.pick) return
    Object.assign(open.pick, { group: MINE, text: '' })
    render()
    scrollTo(0, 0)
  },

  picked: () => closePicker(open.pick.step),
}))
