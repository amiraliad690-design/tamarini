// Writes a copy of the app for a server that only gives out text and pictures, such as the preview of a chat app.
// The motions become base64 text, and what only a phone needs is left out:  node tools/preview.mjs <folder>
// There is only room for the motions of the three plans. The other exercises stand there without one.
import { appendFileSync, cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { PLANNED_CLIPS } from '../js/exercises.js'

const app = join(import.meta.dirname, '..')
const folder = process.argv[2]
mkdirSync(folder) // fails when the folder is there already

for (const name of ['index.html', 'app.css', 'manifest.webmanifest', 'js', 'vendor', 'fonts', 'icons', 'licences']) {
  cpSync(join(app, name), join(folder, name), { recursive: true })
}
// What the chat app's search finds the preview by.
const about =
  'Arabic workout app for the phone. It shows the exercises of the day from three training plans or from a schedule of your own, plays a 3D motion for each exercise, and logs weights and repetitions with a rest timer. Blue stage with the moving figure on top, exercise list and barbell plates for the sets below. A gym log, workout tracker and training schedule.'
const page = readFileSync(join(app, 'index.html'), 'utf8')
writeFileSync(join(folder, 'index.html'), page.replace('</title>', `</title>\n<meta name="claude:search" content="${about}">`))

appendFileSync(join(folder, 'js/exercises.js'), '\nfor (const exercise of Object.values(EXERCISES)) if (!PLANNED_CLIPS.includes(exercise.clip)) delete exercise.clip\n')

mkdirSync(join(folder, 'motion'))
const index = JSON.parse(readFileSync(join(app, 'motion/index.json'), 'utf8'))
const only = (entries, names) => Object.fromEntries(Object.entries(entries).filter(([name]) => names.includes(name)))
index.clips = only(index.clips, PLANNED_CLIPS)
index.rigs = only(index.rigs, Object.values(index.clips).map(({ rig }) => rig))
index.equipment = only(index.equipment, Object.values(index.clips).flatMap(({ equipment }) => equipment))
let count = 0
for (const kind of ['clips', 'rigs', 'equipment']) {
  for (const [name, entry] of Object.entries(index[kind])) {
    const text = gunzipSync(readFileSync(join(app, 'motion', kind, `${name}.bin`))).toString('base64')
    entry.file = `${++count}.txt`
    entry.size = text.length
    writeFileSync(join(folder, 'motion', entry.file), text)
  }
}
writeFileSync(join(folder, 'motion/index.json'), JSON.stringify(index))
for (const name of ['skin.jpg', 'thumbs.webp']) cpSync(join(app, 'motion', name), join(folder, 'motion', name))
console.log(`${count} motion files as text in ${folder}`)
