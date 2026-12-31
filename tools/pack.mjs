// Takes the motions the plans need out of a clone of github.com/cihataykas/talktofit-3d-exercises:
// one body, only the listed clips and their equipment, gzipped. Nothing in the files is changed.
//
//   node tools/pack.mjs <clone>
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { EXERCISES } from '../js/exercises.js'

const clone = process.argv[2]
const app = join(import.meta.dirname, '..')
const from = (...path) => join(clone, 'data', ...path)
const to = (...path) => join(app, 'motion', ...path)

const catalog = new Map(JSON.parse(readFileSync(from('catalog.json'), 'utf8')).map((e) => [e.id, e]))
const index = { clips: {}, rigs: {}, equipment: {}, skin: 0 }
let total = 0

/** Copies one file and returns its size, which the app needs to show how far a download is. */
function pack(bytes, ...path) {
  const packed = gzipSync(bytes, { level: 9 })
  writeFileSync(to(...path), packed)
  total += packed.length
  return packed.length
}

function shared(folder, name) {
  if (index[folder][name]) return
  const { layout, joints, counts, colors } = JSON.parse(readFileSync(from(folder, `${name}.json`), 'utf8'))
  const bytes = readFileSync(from(folder, `${name}.bin`))
  index[folder][name] = { size: pack(bytes, folder, `${name}.bin`), layout, joints, counts, colors }
  return createHash('sha256').update(bytes).digest('hex')
}

for (const folder of ['clips', 'rigs', 'equipment']) {
  rmSync(to(folder), { recursive: true, force: true })
  mkdirSync(to(folder), { recursive: true })
}
for (const id of new Set(Object.values(EXERCISES).flatMap((e) => e.clip ?? []))) {
  const entry = catalog.get(id)
  if (!entry) throw new Error(`No clip "${id}"`)
  const bytes = readFileSync(from('clips', `${id}-male.bin`))
  const header = JSON.parse(bytes.toString('utf8', 8, bytes.readUInt32LE(4)))
  const hash = shared('rigs', header.rig)
  if (hash && hash !== header.rigHash) throw new Error(`"${id}" was made for another version of ${header.rig}`)
  const needs = [header.prop, header.stationary, ...(header.pieces ?? []).map(([name]) => name), ...(header.rigid ?? [])]
  const equipment = [...new Set(needs.filter(Boolean))]
  for (const name of equipment) shared('equipment', name)
  index.clips[id] = {
    size: pack(bytes, 'clips', `${id}.bin`),
    rig: header.rig,
    equipment,
    muscles: entry.muscles.map((m) => [m.name, m.share]),
    mistakes: entry.mistakes.map((m) => [m.id, m.region, m.label]),
  }
}
const skin = readFileSync(from('skins', 'male.jpg'))
writeFileSync(to('skin.jpg'), skin)
index.skin = skin.length
total += skin.length
// One entry per line, so that changes can be read.
const section = (name) => `"${name}": {\n${Object.entries(index[name]).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}`
writeFileSync(to('index.json'), `{\n${['clips', 'rigs', 'equipment'].map(section).join(',\n')},\n"skin": ${index.skin}\n}\n`)

mkdirSync(join(app, 'licences'), { recursive: true })
copyFileSync(join(clone, 'LICENSE'), join(app, 'licences', 'talktofit-3d-exercises.txt'))
copyFileSync(from('equipment', 'gym3d-LICENSE.txt'), join(app, 'licences', 'gym3d.txt'))

const count = (name) => Object.keys(index[name]).length
console.log(`${count('clips')} clips, ${count('rigs')} rigs, ${count('equipment')} pieces of equipment, ${(total / 1e6).toFixed(1)} MB`)
