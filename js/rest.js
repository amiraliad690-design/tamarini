// The rest between two sets. It goes by the clock, so it stays right when the phone sleeps in between.
import { $, html } from './ui.js'
import { clock, ltr } from './words.js'

let sound = null

/** Browsers only allow sound after a tap, so this is called from one. */
function wake() {
  try {
    sound ??= new AudioContext()
    if (sound.state !== 'running') sound.resume()
  } catch {
    sound = null
  }
}

function beep(times) {
  if (sound?.state !== 'running') return
  for (let i = 0; i < times; i++) {
    const at = sound.currentTime + i * 0.24
    const tone = sound.createOscillator()
    const volume = sound.createGain()
    tone.frequency.value = 880
    volume.gain.setValueAtTime(0.0001, at)
    volume.gain.exponentialRampToValueAtTime(0.4, at + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.17)
    tone.connect(volume).connect(sound.destination)
    tone.start(at)
    tone.stop(at + 0.18)
  }
}

export class Rest {
  /** { start, from, to, next }, times in milliseconds and seconds, or null. */
  timer = null
  beeped = 0
  screen = null

  /** `mayBeep` tells whether sound is on, `onchange` saves the timer. */
  constructor({ mayBeep, onchange }) {
    this.mayBeep = mayBeep
    this.onchange = onchange
    this.root = $('rest')
    $('rest-more').onclick = () => {
      const { timer } = this
      const passed = (Date.now() - timer.start) / 1000
      // After the end, fifteen more seconds from now.
      const from = Math.max(timer.from, Math.ceil(passed)) + 15
      this.set({ ...timer, from, to: Math.max(from, timer.to) })
    }
    $('rest-skip').onclick = () => this.set(null)
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && this.timer && this.draw())
  }

  /** Without a rest it stops the clock. */
  start(rest, next) {
    wake()
    this.set(rest && { start: Date.now(), from: rest[0], to: rest[1], next })
  }

  set(timer) {
    this.timer = timer
    this.beeped = 0
    clearInterval(this.beat)
    if (timer) {
      // A timer from before a reload does not beep for what is already over.
      this.beeped = Date.now() - timer.start > timer.from * 1000 ? 1 : 0
      this.beat = setInterval(() => this.draw(), 250)
      this.draw()
    }
    this.root.hidden = !timer
    document.body.classList.toggle('resting', Boolean(timer))
    this.keepOn(Boolean(timer))
    this.onchange(timer)
  }

  draw() {
    const { start, from, to, next } = this.timer
    const passed = (Date.now() - start) / 1000
    const left = Math.ceil(from - passed)
    if (passed > to + 600) return this.set(null)
    if (left <= 0 && !this.beeped) {
      this.beeped = 1
      if (this.mayBeep()) beep(3)
    }
    const over = left <= 0
    this.root.dataset.over = over
    this.root.style.setProperty('--part', over ? 0 : (from - passed) / from)
    $('rest-time').textContent = clock(over ? passed : left)
    const more = over && to > from && passed < to ? `، ولك لين ${ltr(clock(to))}` : ''
    $('rest-text').innerHTML = html`<b>${over ? `تقدر تبدأ${more}` : 'راحة'}</b><span>${next}</span>`
  }

  /** Keeps the screen on during the rest, where the browser can. */
  async keepOn(on) {
    try {
      if (on) this.screen ??= await navigator.wakeLock?.request('screen')
      else {
        this.screen?.release()
        this.screen = null
      }
    } catch {
      this.screen = null
    }
  }
}
