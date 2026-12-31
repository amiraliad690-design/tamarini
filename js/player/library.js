import { Asset, readClip } from './asset.js'

const sum = (numbers) => numbers.reduce((a, b) => a + b, 0)

async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(90_000) })
  if (!response.ok) throw new Error(`${response.status} for ${url}`)
  return response
}

function fromBase64(text) {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

/** Downloads a file and unzips it, unless the server or the browser already did. */
async function download(url, onBytes) {
  const { body } = await get(url)
  const parts = []
  let size = 0
  for (const reader = body.getReader(); ; ) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    onBytes((size += value.length))
  }
  const file = new Blob(parts)
  if (url.endsWith('.txt')) return fromBase64(await file.text())
  const [a, b] = new Uint8Array(await file.slice(0, 2).arrayBuffer())
  const zipped = a === 0x1f && b === 0x8b
  return new Response(zipped ? file.stream().pipeThrough(new DecompressionStream('gzip')) : file.stream()).arrayBuffer()
}

/**
 * The files that tools/pack.mjs made. Every file is downloaded once and kept.
 * tools/preview.mjs writes them as base64 text, and names them in the index.
 */
export class Library {
  files = new Map()

  constructor(base) {
    this.base = base
  }

  /** All clips with their muscles, mistakes and equipment. */
  index() {
    return this.once('index.json', async (url) => (await get(url)).json())
  }

  /** The names and sizes of the files behind a clip. */
  async needs(id) {
    const index = await this.index()
    const clip = index.clips[id]
    if (!clip) throw new Error(`No clip "${id}"`)
    return [['clips', id], ['rigs', clip.rig], ...clip.equipment.map((name) => ['equipment', name])].map(([kind, name]) => {
      const { size, file = `${kind}/${name}.bin` } = index[kind][name]
      return [file, size]
    })
  }

  /** The clip, the body and the equipment. `onProgress` gets a number from 0 to 1. */
  async exercise(id, onProgress) {
    const [index, needs] = await Promise.all([this.index(), this.needs(id)])
    const total = sum(needs.map(([, size]) => size))
    const got = needs.map(() => 0)
    const report = (i, bytes) => {
      got[i] = bytes
      onProgress?.(Math.min(1, sum(got) / total))
    }
    const [clip, rig, ...equipment] = await Promise.all(
      needs.map(async ([path, size], i) => {
        const bytes = await this.once(path, (url) => download(url, (n) => report(i, n)))
        report(i, size)
        return bytes
      }),
    )
    const { rig: rigName, equipment: names, muscles } = index.clips[id]
    return {
      clip: readClip(clip),
      rig: new Asset(index.rigs[rigName], rig),
      equipment: new Map(names.map((name, i) => [name, new Asset(index.equipment[name], equipment[i])])),
      shares: muscles.map(([, share]) => share),
    }
  }

  get skin() {
    return `${this.base}/skin.jpg`
  }

  /** The addresses of all files, for downloading everything. */
  async all() {
    const { clips, rigs, equipment } = await this.index()
    const paths = Object.entries({ clips, rigs, equipment }).flatMap(([folder, files]) => Object.keys(files).map((name) => `${this.base}/${folder}/${name}.bin`))
    return [this.skin, ...paths]
  }

  /** Asks once more for what was loaded, so that a service worker that has just started can keep it. */
  async keep() {
    await Promise.allSettled(this.files.values())
    const loaded = [...this.files.keys()].map((path) => `${this.base}/${path}`)
    await Promise.allSettled([this.skin, ...loaded].map((url) => fetch(url)))
  }

  once(path, load) {
    let file = this.files.get(path)
    if (!file) {
      file = load(`${this.base}/${path}`)
      // A failed download may be tried again.
      file.catch(() => this.files.delete(path))
      this.files.set(path, file)
    }
    return file
  }
}
