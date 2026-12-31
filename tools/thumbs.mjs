// Takes a small picture of every motion. Those of the three plans go into one sheet, motion/thumbs.webp, which is part of the app.
// The others are files of their own in motion/thumbs, which the phone fetches when it shows them.
// Needs Playwright:
//
//   node tools/thumbs.mjs        takes the pictures that are missing
//   node tools/thumbs.mjs all    takes all of them again
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { PLANNED_CLIPS } from '../js/exercises.js'
import { serve } from './serve.mjs'

const require = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)
const { chromium } = require('playwright')
const app = join(import.meta.dirname, '..')
const to = (...path) => join(app, 'motion', ...path)
const again = process.argv[2] === 'all'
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
const library = new Library('./motion')
const player = new ExercisePlayer(canvas, { library })
player.pause()
window.take = async (id, moment) => {
  await player.load(id)
  for (const path of [...library.files.keys()]) if (/^(clips|equipment)/.test(path)) library.files.delete(path)
  player.seek(Math.floor(moment * player.frames))
  player.renderer.render(player.scene, player.camera)
  return canvas.toDataURL()
}
/** Puts pictures side by side, in rows. */
window.sheet = async (pictures, columns) => {
  const sheet = document.createElement('canvas')
  sheet.width = columns * ${SIZE}
  sheet.height = Math.ceil(pictures.length / columns) * ${SIZE}
  const context = sheet.getContext('2d')
  context.imageSmoothingQuality = 'high'
  for (const [i, src] of pictures.entries()) {
    const image = new Image()
    image.src = src
    await image.decode()
    context.drawImage(image, (i % columns) * ${SIZE}, Math.floor(i / columns) * ${SIZE}, ${SIZE}, ${SIZE})
  }
  return sheet.toDataURL('image/webp', 0.86)
}
</script>`

mkdirSync(to('thumbs'), { recursive: true })
const { clips } = JSON.parse(readFileSync(to('index.json'), 'utf8'))
const planned = new Set(PLANNED_CLIPS)
const singles = Object.keys(clips).filter((id) => !planned.has(id))
for (const file of readdirSync(to('thumbs'))) if (!singles.includes(file.slice(0, -5))) rmSync(to('thumbs', file))
const forSheet = again || !existsSync(to('thumbs.webp')) ? PLANNED_CLIPS : []
const queue = [...forSheet, ...singles.filter((id) => again || !existsSync(to('thumbs', `${id}.webp`)))]
const count = queue.length

const server = await serve(app)
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
await context.route('**/thumbs', (route) => route.fulfill({ contentType: 'text/html', body: page }))
const save = (file, url) => writeFileSync(to(file), Buffer.from(url.split(',')[1], 'base64'))
const forLater = {}
await Promise.all(
  Array.from({ length: 4 }, async () => {
    const tab = await context.newPage()
    await tab.goto(`http://localhost:${server.address().port}/thumbs`)
    await tab.waitForFunction('window.take')
    for (let id; (id = queue.shift()); ) {
      const picture = await tab.evaluate(([id, moment]) => window.take(id, moment), [id, MOMENT[id] ?? 0.5])
      if (planned.has(id)) forLater[id] = picture
      else save(`thumbs/${id}.webp`, await tab.evaluate((picture) => window.sheet([picture], 1), picture))
    }
    if (forSheet.length && Object.keys(forLater).length === forSheet.length) {
      const pictures = forSheet.map((id) => forLater[id])
      forSheet.length = 0
      save('thumbs.webp', await tab.evaluate(([pictures, columns]) => window.sheet(pictures, columns), [pictures, COLUMNS]))
    }
  }),
)
await browser.close()
server.close()
console.log(`${count} pictures taken, ${planned.size} in the sheet and ${singles.length} files`)
