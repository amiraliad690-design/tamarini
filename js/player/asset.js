// From github.com/cihataykas/talktofit-3d-exercises (MIT, licences/talktofit-3d-exercises.txt), without the types.
// Changed: the files are downloaded in library.js.

/** Reads the files described in docs/FORMAT.md of that project. */
export class Asset {
  constructor(header, bytes, start = 0) {
    this.header = header
    this.bytes = bytes
    this.start = start
  }

  has(key) {
    return key in this.header.layout
  }

  array(key, Type) {
    const span = this.header.layout[key]
    if (!span) throw new Error(`Missing section "${key}"`)
    const [offset, size] = span
    const from = this.start + offset
    if (offset < 0 || from + size > this.bytes.byteLength || size % Type.BYTES_PER_ELEMENT) {
      throw new Error(`Damaged section "${key}"`)
    }
    return new Type(this.bytes, from, size / Type.BYTES_PER_ELEMENT)
  }

  floats(key) {
    return this.array(key, Float32Array)
  }
}

/** A clip is one file: "TTF1", the payload offset, a JSON header, the payload. */
export function readClip(bytes) {
  const view = new DataView(bytes)
  if (bytes.byteLength < 16 || view.getUint32(0) !== 0x54544631) throw new Error('Not a TTF1 clip')
  const start = view.getUint32(4, true)
  if (start < 16 || start % 16 || start >= bytes.byteLength) throw new Error('Damaged TTF1 clip')
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 8, start - 8)))
  return new Asset(header, bytes, start)
}
