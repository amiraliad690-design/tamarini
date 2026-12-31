// Writes the list of files and their version into sw.js. Run it after every change:  node tools/release.mjs
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const app = join(import.meta.dirname, '..')
const read = (file) => readFileSync(join(app, file))
const within = (folder) =>
  readdirSync(join(app, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(app.length + 1))
    .sort()

function hash(files) {
  const all = createHash('sha256')
  for (const file of files) all.update(file).update(read(file))
  return all.digest('hex').slice(0, 12)
}

/**
 * `files` is what the phone needs to open the app. The motions are kept one by one when they are played,
 * and fetched again when tools/pack.mjs gave them another version.
 */
export function shell() {
  const files = ['index.html', 'app.css', 'manifest.webmanifest', 'motion/index.json', 'motion/thumbs.webp', ...['js', 'vendor', 'fonts', 'icons', 'licences'].flatMap(within)].sort()
  return { VERSION: hash(files), MOTIONS: JSON.parse(read('motion/index.json')).version, FILES: ['./', ...files] }
}

if (process.argv[1] === import.meta.filename) {
  const values = shell()
  let worker = read('sw.js').toString()
  for (const [name, value] of Object.entries(values)) {
    worker = worker.replace(new RegExp(`^const ${name} = .*$`, 'm'), () => `const ${name} = ${JSON.stringify(value).replaceAll('"', "'")}`)
  }
  writeFileSync(join(app, 'sw.js'), worker)
  console.log(`${values.FILES.length} files, version ${values.VERSION}, motions ${values.MOTIONS}`)
}
