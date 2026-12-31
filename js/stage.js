// The place where the motion plays. The 3D library is only loaded when it is needed,
// and everything else keeps working when it does not load.
import { EXERCISES } from './exercises.js'
import { Library } from './player/library.js'
import { $, html, icon } from './ui.js'
import { MISTAKES, MUSCLES } from './words.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')

export class Stage {
  library = new Library('./motion')
  /** The muscles and mistakes of every motion, once they are loaded. */
  clips = null
  player = null
  starting = null
  /** The exercise on the stage. */
  x = null
  muscle = 0
  mistake = null
  wrong = true
  playing = !calm.matches
  slow = false
  /** Called when something about the motion changed that the page also shows. */
  onchange = () => {}

  constructor() {
    this.root = $('stage')
    this.library.index().then(({ clips }) => {
      this.clips = clips
      this.onchange()
    }, () => {})
    $('play').onclick = () => {
      this.playing = !this.playing
      this.update()
    }
    $('slow').onclick = () => {
      this.slow = !this.slow
      this.update()
    }
    $('retry').onclick = () => {
      const { x } = this
      this.x = null
      this.show(x)
    }
    $('form').onclick = (event) => {
      const form = event.target.closest('button')?.dataset.form
      if (form === 'off') this.compare(null)
      else if (form) this.compare(this.mistake, form === 'wrong')
    }
    this.update()
  }

  /** The muscles and mistakes of an exercise, or null while they are not known. */
  facts(x) {
    return this.clips?.[EXERCISES[x].clip] ?? null
  }

  state(name, text = '') {
    this.root.dataset.state = name
    $('stage-note').firstElementChild.textContent = text
    $('retry').hidden = name !== 'failed'
  }

  async start() {
    const { ExercisePlayer } = await import('./player/index.js')
    try {
      return new ExercisePlayer($('canvas'), {
        library: this.library,
        onMuscle: (muscle) => this.select(muscle === this.muscle ? 0 : muscle),
      })
    } catch {
      this.state('none', 'جوالك ما يعرض الحركة ثلاثية الأبعاد. التسجيل يشتغل عادي.')
      return null
    }
  }

  async show(x) {
    if (x === this.x) return
    const { clip, ar } = EXERCISES[x]
    const before = this.x && EXERCISES[this.x].clip
    this.x = x
    $('stage-name').firstElementChild.textContent = ar
    $('canvas').setAttribute('aria-label', `حركة ${ar}`)
    if (clip && clip === before && this.root.dataset.state === 'ready') return
    this.muscle = 0
    this.mistake = null
    if (!clip) {
      this.state('none', 'ما في حركة لهذا التمرين بالمكتبة. شوف فيديو الأداء تحت.')
      this.update()
      return
    }
    this.state('loading', 'نحمّل الحركة…')
    this.progress(0)
    try {
      this.starting ??= this.start()
      this.player = await this.starting
      if (!this.player || this.x !== x) return
      if (!(await this.player.load(clip, (part) => this.x === x && this.progress(part)))) return
      if (!this.playing) this.player.seek(this.player.frames * 0.4)
      this.state('ready')
      this.update()
    } catch {
      if (!this.player) this.starting = null
      if (this.x === x) this.state('failed', 'الحركة ما نزلت. تأكد من الإنترنت.')
    }
  }

  /** Downloads a motion ahead, so that it is there when its turn comes. */
  prepare(x) {
    const { clip } = EXERCISES[x]
    if (clip) this.library.exercise(clip).catch(() => {})
  }

  progress(part) {
    this.root.style.setProperty('--loaded', part)
  }

  select(muscle) {
    this.muscle = muscle
    if (this.mistake !== null) this.compare(null)
    this.player?.select(muscle)
    this.update()
    this.onchange()
  }

  /** Shows a mistake by its number, wrong or right, or goes back to the exercise with null. */
  compare(number, wrong = true) {
    this.mistake = number
    this.wrong = wrong
    const [id, region] = (number !== null && this.facts(this.x)?.mistakes[number]) || []
    if (number !== null) {
      this.muscle = 0
      this.player?.select(0)
      this.playing = true
    }
    this.player?.compare(id ? { id, region } : null, wrong)
    this.update()
    this.onchange()
  }

  /** Stops drawing while another screen is open. */
  rest(away) {
    this.away = away
    this.update()
  }

  update() {
    if (this.player) {
      this.player.speed = this.slow ? 0.45 : 1
      if (this.playing && !this.away) this.player.play()
      else this.player.pause()
    }
    const facts = this.x && this.facts(this.x)
    const [, , mistake] = facts?.mistakes[this.mistake] ?? []
    const [muscle] = facts?.muscles[this.muscle - 1] ?? []
    $('stage-name').lastElementChild.textContent = mistake ? (this.wrong ? MISTAKES[mistake] : 'الأداء الصح') : muscle ? MUSCLES[muscle] : ''
    $('play').innerHTML = icon(this.playing ? 'pause' : 'play')
    $('play').setAttribute('aria-label', this.playing ? 'وقّف الحركة' : 'شغّل الحركة')
    $('slow').setAttribute('aria-pressed', this.slow)
    const form = $('form')
    form.hidden = this.mistake === null
    if (this.mistake !== null) {
      form.innerHTML = html`<button type="button" data-form="wrong" aria-pressed="${this.wrong}">الغلط</button>
        <button type="button" data-form="right" aria-pressed="${!this.wrong}">الصح</button>
        <button type="button" data-form="off" aria-label="ارجع للحركة">${icon('close')}</button>`
    }
  }
}
