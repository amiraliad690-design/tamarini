// Small helpers for all screens.
import { EXERCISES } from './exercises.js'
import { loggedText } from './words.js'

class Html extends String {}
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

function show(value) {
  if (value instanceof Html) return value
  if (Array.isArray(value)) return value.map(show).join('')
  if (value === null || value === undefined || value === false) return ''
  return String(value).replace(/[&<>"']/g, (c) => ENTITIES[c])
}

/** A template whose values are always text, unless they come from another template. */
export const html = (parts, ...values) => new Html(parts.reduce((text, part, i) => text + show(values[i - 1]) + part))

export const $ = (id) => document.getElementById(id)

/** Inside another page, as in a preview. There, sharing, downloading and working without internet are not allowed. */
export const framed = window !== window.parent

/** While a number is typed, the stage makes room for the keyboard. */
export const makeRoom = () => document.body.classList.toggle('typing', Boolean(document.activeElement?.matches('.field input')))

/** What a click on data-do="name" does. Every screen adds its own. */
export const actions = {}

const PATHS = {
  bar: '<path d="M2 12h20M6 5.5v13M9.5 8v8M18 5.5v13M14.5 8v8"/>',
  days: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  log: '<path d="M6 3.5h12a1 1 0 0 1 1 1v16l-3.5-2-3.5 2-3.5-2-3.5 2v-16a1 1 0 0 1 1-1zM9 8.5h6M9 12.5h6"/>',
  play: '<path d="M7.5 5v14l11.5-7z" fill="currentColor"/>',
  pause: '<path d="M8 5.5v13M16 5.5v13" stroke-width="3.6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5" stroke-width="2.8"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  next: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  back: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  down: '<path d="m5.5 9.5 6.5 6.5 6.5-6.5"/>',
  minus: '<path d="M5.5 12h13" stroke-width="2.8"/>',
  plus: '<path d="M5.5 12h13M12 5.5v13" stroke-width="2.8"/>',
  video: '<rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="M10.2 9.3v5.4l4.6-2.7z" fill="currentColor" stroke-width="1"/>',
}
export const icon = (name) =>
  new Html(`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`)

/** The pictures in motion/thumbs.webp stand in the order of exercises.js, ten in a row. */
const PICTURES = [...new Set(Object.values(EXERCISES).flatMap((e) => e.clip ?? []))]
const ROWS = Math.ceil(PICTURES.length / 10)

export function picture(x) {
  const i = PICTURES.indexOf(EXERCISES[x].clip)
  if (i < 0) return html`<span class="picture none">${icon('bar')}</span>`
  return html`<span class="picture" style="background-position:${((i % 10) / 9) * 100}% ${(Math.floor(i / 10) / (ROWS - 1)) * 100}%"></span>`
}

/** The line of a <details> that is always shown. Safari only lays out what is inside it, not the summary itself. */
export const summary = (content) => html`<summary><span class="row">${content}${icon('down')}</span></summary>`

/** On an iPhone, the app on the home screen does not see what was logged in the browser. */
export const homeScreen = () => !framed && navigator.standalone === false && html`<div class="band"><p><b>ضيفه لشاشتك الرئيسية قبل ما تسجّل</b> من زر المشاركة اختر «إضافة إلى الشاشة الرئيسية». اللي تسجّله هنا بالمتصفح ما ينتقل له.</p></div>`

/** Logged sets in one line, the heavy one in red. */
export const results = (sets) => html`${sets.map((set) => html`<span class="set ${set.heavy && 'heavy'}">${loggedText(set)}</span>`)}`

let hide = 0

/** A short message at the bottom. `undo` adds a button that takes the last step back. */
export function toast(text, undo) {
  const box = $('toast')
  box.innerHTML = html`<span>${text}</span>${undo && html`<button type="button">تراجع</button>`}`
  box.querySelector('button')?.addEventListener('click', () => {
    box.hidden = true
    undo()
  })
  box.hidden = false
  clearTimeout(hide)
  hide = setTimeout(() => (box.hidden = true), undo ? 7000 : 3500)
}

export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older browsers, and frames that may not use the clipboard.
    const area = document.createElement('textarea')
    area.value = text
    area.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'
    document.body.append(area)
    area.select()
    const done = document.execCommand('copy')
    area.remove()
    return done
  }
}
