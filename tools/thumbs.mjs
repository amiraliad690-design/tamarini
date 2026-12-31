// Takes a small picture of every motion and puts them into one sheet, motion/thumbs.webp.
// Needs Playwright:  node tools/thumbs.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { serve } from './serve.mjs'

const require = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)
const { chromium } = require('playwright')
const app = join(import.meta.dirname, '..')
const SIZE = 168
const COLUMNS = 10
// Where in the motion the exercise is easiest to recognise, when it is not the middle.
const MOMENT = {}

const page = `<!DOCTYPE html><style>body{margin:0}canvas{display:block;width:${SIZE}px;height:${SIZE}px}</style>
<script type="importmap">{"imports":{"three":"./vendor/three/three.module.js","three/addons/controls/OrbitControls.js":"./vendor/three/OrbitControls.js"}}</script>
<canvas></canvas>
<script type="module">
import { ExercisePlayer } from './js/player/index.js'
import { Library } from './js/player/library.js'
const canvas = document.querySelector('canvas')
const player = new ExercisePlayer(canvas, { library: new Library('./motion') })
player.pause()
window.take = async (id, moment) => {
  await player.load(id)
  player.seek(Math.floor(moment * player.frames))
  player.renderer.render(player.scene, player.camera)
  return canvas.toDataURL()
}
</script>`

const { clips } = JSON.parse(readFileSync(join(app, 'motion/index.json'), 'utf8'))
const ids = Object.keys(clips)
const server = await serve(app)
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
await context.route('**/thumbs', (route) => route.fulfill({ contentType: 'text/html', body: page }))
const pictures = {}
const queue = [...ids]
await Promise.all(
  Array.from({ length: 4 }, async () => {
    const tab = await context.newPage()
    await tab.goto(`http://localhost:${server.address().port}/thumbs`)
    await tab.waitForFunction('window.take')
    for (let id; (id = queue.shift()); ) pictures[id] = await tab.evaluate(([id, moment]) => window.take(id, moment), [id, MOMENT[id] ?? 0.5])
  }),
)
const tab = await context.newPage()
const sheet = await tab.evaluate(
  async ([pictures, size, columns]) => {
    const canvas = document.createElement('canvas')
    canvas.width = columns * size
    canvas.height = Math.ceil(pictures.length / columns) * size
    const context = canvas.getContext('2d')
    context.imageSmoothingQuality = 'high'
    for (const [i, src] of pictures.entries()) {
      const image = new Image()
      image.src = src
      await image.decode()
      context.drawImage(image, (i % columns) * size, Math.floor(i / columns) * size, size, size)
    }
    return canvas.toDataURL('image/webp', 0.86)
  },
  [ids.map((id) => pictures[id]), SIZE, COLUMNS],
)
await browser.close()
server.close()
writeFileSync(join(app, 'motion/thumbs.webp'), Buffer.from(sheet.split(',')[1], 'base64'))
console.log(`${ids.length} pictures, ${Math.round((sheet.length * 3) / 4 / 1000)} kB`)
