// The third screen: what was logged, the weights of every exercise, and the backup.
import { EXERCISES } from './exercises.js'
import { best, history } from './history.js'
import { planOf } from './schedule.js'
import { exercisesOf, minutesOf, titleOf } from './summary.js'
import { $, actions, copy, framed, homeScreen, html, picture, results, summary, toast } from './ui.js'
import { dateText, kilos, loggedText, ltr, setCount } from './words.js'

let app
let tab = 'sessions'
let limit = 20

export function setup(parts) {
  app = parts
  $('log').addEventListener('change', async ({ target }) => {
    if (target.id === 'sound') app.store.setSound(target.checked)
    if (target.id === 'file' && target.files[0]) restore(await target.files[0].text())
  })
}

export function render() {
  const { store } = app
  const { sessions } = store.state
  $('log').innerHTML = html`
    <header class="top">
      <h1>السجل</h1>
      <div class="switch" role="group" aria-label="العرض">
        ${[['sessions', 'الجلسات'], ['weights', 'الأوزان'], ['settings', 'الإعدادات']].map(([id, name]) => html`<button type="button" data-do="log-tab" data-id="${id}" aria-pressed="${id === tab}">${name}</button>`)}
      </div>
    </header>
    ${tab === 'settings' ? settings() : !sessions.length ? html`<p class="empty">ما سجّلت شي للحين. أول مجموعة تسجّلها في شاشة اليوم بتطلع هنا.</p>` : tab === 'sessions' ? list(sessions) : weights(sessions)}`
}

// ------------------------------------------------------------------ sessions

function list(sessions) {
  const newest = sessions.toReversed()
  return html`<ol class="sessions">${newest.slice(0, limit).map((session) => {
    const minutes = minutesOf(session)
    return html`<li><details id="session-${session.id}">
      ${summary(html`<b>${titleOf(session)}</b>
        <span class="what">${dateText(session.day)}، ${setCount(session.sets.length)}${minutes && `، ${minutes} دقيقة`}</span>`)}
      <p class="minor">${planOf(session.plan).name}، الأسبوع ${session.week}</p>
      <ul class="results">${exercisesOf(session).map(({ x, sets }) => html`<li>
        <b>${EXERCISES[x].ar}</b>
        <p>${results(sets)}</p>
      </li>`)}</ul>
      <div class="buttons">
        <button type="button" data-do="session" data-id="${session.id}">افتحها وعدّل</button>
        <button type="button" data-do="copy" data-id="${session.id}">انسخ الملخص</button>
        <button type="button" data-do="date" data-id="${session.id}">غيّر التاريخ</button>
        <button type="button" data-do="delete" data-id="${session.id}">احذفها</button>
      </div>
      <div class="buttons" id="date-${session.id}" hidden>
        <input type="date" value="${session.day}" aria-label="تاريخ الجلسة">
        <button type="button" data-do="move" data-id="${session.id}">احفظ التاريخ</button>
      </div>
    </details></li>`
  })}</ol>
  ${newest.length > limit && html`<p class="empty"><button type="button" class="link" data-do="older">اعرض الأقدم</button></p>`}`
}

// ------------------------------------------------------------------ weights

/** Every exercise with its best set. Inside, its last weights as plates, the heavier the taller, and all its sets by date. */
function weights(sessions) {
  const all = [...new Set(sessions.toReversed().flatMap((s) => s.sets.map((set) => set.x)))]
  return html`<ul class="weights">${all.map((x) => {
    const past = history(sessions, x)
    const top = best(past.flatMap((h) => h.sets), x)
    const shown = past.slice(0, 8).reverse().map((h) => ({ ...h, top: best(h.sets, x) }))
    const size = (set) => set.w ?? set.r
    const most = Math.max(...shown.map((h) => size(h.top)))
    return html`<li><details>
      ${summary(html`${picture(x)}
        <span class="names">
          <b>${EXERCISES[x].ar}</b>
          <span class="minor">${EXERCISES[x].help ? 'أقل مساعدة' : 'أحسن مجموعة'}: <strong>${loggedText(top)}</strong></span>
        </span>`)}
      <ol class="bar">${shown.map(({ session, top }) => html`<li>
        <i class="plate" style="height:${Math.round(22 + 40 * (most ? size(top) / most : 1))}px"></i>
        <span>${ltr(kilos(size(top)))}</span><small>${ltr(session.day.slice(5).split('-').reverse().map(Number).join('/'))}</small>
      </li>`)}</ol>
      <ul class="results">${past.map(({ session, sets, light }) => html`<li><p class="minor">${dateText(session.day, { year: true })}${light && '، أسبوع تخفيف'}</p><p>${results(sets)}</p></li>`)}</ul>
    </details></li>`
  })}</ul>`
}

// ------------------------------------------------------------------ backup and settings

function settings() {
  const { sound } = app.store.state
  return html`${homeScreen()}<section class="settings">
    <h2>نسخة احتياطية</h2>
    <p>تسجيلك محفوظ على هذا الجوال بس. خذ نسخة كل فترة، عشان ما يضيع إذا ضاع الجوال أو تغيّر.</p>
    <div class="buttons"><button type="button" class="go" data-do="backup">${framed ? 'انسخ النسخة' : 'احفظ نسخة'}</button></div>
    <h2>استرجاع نسخة</h2>
    <p>الاسترجاع يضيف الجلسات الناقصة، وما يمسح شي.</p>
    <div class="buttons"><label class="button">اختر الملف<input type="file" id="file" accept=".json,.txt,application/json,text/plain"></label></div>
    <label for="paste">أو الصق النسخة هنا</label>
    <textarea id="paste" rows="3" dir="ltr"></textarea>
    <div class="buttons"><button type="button" data-do="restore">استرجع اللي لصقته</button></div>
    <h2>صوت الراحة</h2>
    <label class="check"><input type="checkbox" id="sound" ${sound && 'checked'}> رنّة لما تخلص الراحة والتطبيق مفتوح</label>
    ${navigator.serviceWorker?.controller && html`<h2>بدون إنترنت</h2>
      <p>كل حركة تفتحها تنحفظ على جوالك. تقدر تنزّلها كلها مرة وحدة، حوالي 26 ميجا.</p>
      <div class="buttons"><button type="button" id="all" data-do="download">نزّل كل الحركات</button></div>`}
    <h2>المصادر</h2>
    <p>التمارين والأرقام من ملفات خططك. الحركات والأجهزة والخط من مشاريع مفتوحة المصدر، وهذي رخصها:</p>
    <ul class="licences">${[['talktofit-3d-exercises', 'talktofit-3d-exercises'], ['gym3d', 'gym3d'], ['three', 'three.js'], ['lalezar', 'Lalezar']].map(([file, name]) => html`<li><a href="licences/${file}.txt" target="_blank" rel="noopener" lang="en" dir="ltr">${name}</a></li>`)}</ul>
  </section>`
}

/** Fetches every motion once, so that the service worker keeps it. */
async function download() {
  const button = $('all')
  const files = await app.stage.library.all()
  const queue = [...files]
  let done = 0
  button.disabled = true
  const next = async () => {
    for (let file; (file = queue.shift()); ) {
      if (!(await caches.match(file))) {
        const response = await fetch(file)
        if (!response.ok) throw new Error(`${response.status}`)
        await response.arrayBuffer()
      }
      button.textContent = ltr(`${Math.round((100 * ++done) / files.length)}%`)
    }
  }
  try {
    await Promise.all([next(), next(), next(), next()])
    button.textContent = 'كل الحركات على جوالك'
  } catch {
    button.textContent = 'كمّل التنزيل'
    button.disabled = false
    toast('وقف التنزيل. تأكد من الإنترنت.')
  }
}

function restore(text) {
  try {
    const added = app.store.import(text)
    app.imported()
    render()
    toast(added ? `رجعت ${added} من جلساتك` : 'كل جلسات النسخة موجودة عندك')
  } catch {
    toast('هذي مو نسخة من هالتطبيق')
  }
}

Object.assign(actions, {
  'log-tab'({ id }) {
    tab = id
    render()
    scrollTo(0, 0)
  },

  older() {
    limit += 40
    render()
  },

  session({ id }) {
    const { plan, week, at, day } = app.store.state.sessions.find((s) => s.id === id)
    app.show({ plan, week, at, day })
  },

  /** Shows the field for another date, or puts it away. */
  date({ id }) {
    const row = $(`date-${id}`)
    row.hidden = !row.hidden
  },

  move({ id }) {
    const { store } = app
    const { value: day } = $(`date-${id}`).firstElementChild
    if (!day) return toast('اختر التاريخ أول')
    store.move(store.state.sessions.find((s) => s.id === id), day)
    render()
    toast(`صارت بتاريخ ${dateText(day)}`)
  },

  delete({ id }) {
    const { store } = app
    const session = store.state.sessions.find((s) => s.id === id)
    store.drop(session)
    render()
    toast('انحذفت الجلسة', () => {
      store.put(session)
      render()
    })
  },

  async backup() {
    const text = app.store.export()
    const file = new File([text], `tamarini-${new Date().toLocaleDateString('en-CA')}.json`, { type: 'application/json' })
    if (!framed && navigator.canShare?.({ files: [file] })) {
      try {
        return await navigator.share({ files: [file] })
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    if (!framed) {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = file.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 6e4)
      return toast('نزلت النسخة بملف')
    }
    toast((await copy(text)) ? 'انتسخت. الصقها بالملاحظات واحفظها.' : 'المتصفح منع النسخ')
  },

  restore() {
    restore($('paste').value)
  },

  download,
})
