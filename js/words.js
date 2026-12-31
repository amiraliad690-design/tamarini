// Numbers, dates and the words of the 3D library in Arabic.

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

/** Keeps "4 × 8–10" in this order inside a line that runs from right to left. */
export const ltr = (text) => `\u2066${text}\u2069`

/** Keeps a number and its Arabic unit together inside of `ltr`. */
const rtl = (text) => `\u2067${text}\u2069`

/** `forms`: one, two, three to ten, more. */
const count = (n, [one, two, few, many]) => (n === 1 ? one : n === 2 ? two : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`)
export const setCount = (n) => (n ? count(n, ['مجموعة وحدة', 'مجموعتين', 'مجموعات', 'مجموعة']) : 'ولا مجموعة')
export const exerciseCount = (n) => count(n, ['تمرين واحد', 'تمرينين', 'تمارين', 'تمرين'])
export const sessionCount = (n) => count(n, ['جلسة وحدة', 'جلستين', 'جلسات', 'جلسة'])

export function dateText(day, { weekday = true, year = false } = {}) {
  const [y, m, d] = day.split('-').map(Number)
  const name = weekday ? DAYS[new Date(y, m - 1, d).getDay()] + ' ' : ''
  return `${name}${d} ${MONTHS[m - 1]}${year ? ` ${y}` : ''}`
}

export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

function duration(seconds) {
  const minutes = Math.floor(seconds / 60)
  if (seconds < 120 || seconds % 30) return `${seconds} ثانية`
  return `${minutes === 2 ? 'دقيقتين' : `${minutes} دقائق`}${seconds % 60 ? ' ونص' : ''}`
}

const span = ([from, to]) => (from === to ? duration(from) : `من ${duration(from)} إلى ${duration(to)}`)

export function restText({ heavy, other }, letter) {
  if (!other[0]) return letter === 'أ' ? 'بدون راحة، على طول للتمرين ب' : 'بدون راحة'
  if (String(heavy) === String(other)) return span(other)
  return `${span(heavy)} بعد الثقيلة، و${span(other)} بعد الباقي`
}

export const UNITS = {
  reps: { name: 'التكرارات', short: '' },
  step: { name: 'الخطوات', short: '' },
  s: { name: 'الثواني', short: ' ث' },
  m: { name: 'الأمتار', short: ' م' },
}

const SIDE = { leg: ' لكل رجل', hand: ' لكل يد' }
const range = ({ lo, hi }) => (lo === hi ? `${lo}` : `${lo}–${hi}`)

/** The target of one set, short enough to stand under a plate. */
export const target = (set) => (set.max ? 'أقصى' : set.lo ? ltr(range(set)) + UNITS[set.unit].short : '')

/** The sets as the plan writes them, for example 1 × 6–8 heavy + 3 × 8–10. */
export function setsText(sets, after) {
  const groups = []
  for (const set of sets) {
    const last = groups.at(-1)
    if (last && last.set.heavy === set.heavy && last.set.lo === set.lo && last.set.hi === set.hi) last.n++
    else groups.push({ set, n: 1 })
  }
  const text = groups.map(({ set, n }) => {
    if (set.max) return `${setCount(n)} لأقصى عدد`
    if (!set.lo) return setCount(n)
    const unit = { reps: '', step: ' خطوات', s: ' ثانية', m: ' متر' }[set.unit]
    return ltr(`${n} × ${range(set)}`) + unit + (set.heavy ? ' ثقيلة' : '') + (SIDE[set.side] ?? '')
  })
  const tail = { drop: '، والأخيرة دروب ست', drops: '، والأخيرة دروب ست مرتين', pause: ' + توقف 10 ث + لأقصى عدد' }[after] ?? ''
  return text.join(' + ') + tail
}

export const kilos = (w) => String(Math.round(w * 100) / 100)

/** A logged set: 100 × 8, or 8 without a weight. */
export function loggedText({ w, r, unit = 'reps' }) {
  const done = rtl(`${r}${UNITS[unit].short}`)
  return w ? ltr(`${kilos(w)} × ${done}`) : done
}

/** Reads a number as people type it, also with Arabic digits. Null when there is none. */
export function readNumber(text) {
  const plain = text
    .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660)
    .replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0)
    .replace(/[٫،,]/g, '.')
    .trim()
  return /^\d*\.?\d+\.?$|^\d+\.$/.test(plain) ? Number(plain) : null
}

export const MUSCLES = {
  Chest: 'الصدر',
  'Front Delts': 'الكتف الأمامي',
  'Side Delts': 'الكتف الجانبي',
  'Rear Delts': 'الكتف الخلفي',
  Triceps: 'التراي',
  Biceps: 'الباي',
  Forearms: 'الساعد',
  Lats: 'اللاتس',
  'Upper Back': 'أعلى الظهر',
  'Lower Back': 'أسفل الظهر',
  Traps: 'الترابيس',
  Core: 'البطن',
  Obliques: 'الخواصر',
  'Hip Flexors': 'أعلى الفخذ من قدام',
  Quads: 'مقدمة الفخذ',
  Hamstrings: 'خلف الفخذ',
  Glutes: 'المؤخرة',
  Abductors: 'المؤخرة الجانبية',
  Adductors: 'الفخذ من الداخل',
  Calves: 'السمانة',
}

export const MISTAKES = {
  'Arm does not straighten': 'ما تفرد ذراعك للآخر',
  'Arms do not straighten': 'ما تفرد ذراعينك للآخر',
  'Arms stop short': 'توقف قبل ما تكمّل الحركة',
  'Bar stops too high': 'البار يوقف قبل ما يوصل صدرك',
  'Chin stays below the bar': 'ذقنك ما يوصل فوق البار',
  'Elbows stop too early': 'كوعك يوقف قبل نهاية الحركة',
  'Hands stop too high': 'يدك توقف قبل ما توصل صدرك',
  'Only half of the way': 'تسوي نص الحركة بس',
  'Back knee stays too high': 'ركبتك الخلفية ما تنزل كفاية',
  'Knees do not straighten': 'ما تفرد ركبك للآخر',
  'Legs open only halfway': 'رجولك تفتح نص الحركة بس',
  'Only half of the way down': 'تنزل نص النزلة بس',
  'Hips stop too low': 'حوضك ما يوصل فوق للآخر',
  'Legs lift only a little': 'رجولك ترتفع شوي بس',
  'Not deep enough': 'نزولك مو كافي',
  'Squat is too shallow': 'نزولك بالسكوات مو كافي',
  'Heels rise only half of the way': 'كعبك يرتفع نص الحركة بس',
  'Shoulders rise only a little': 'كتوفك ترتفع شوي بس',
  'Arms go too far back': 'ذراعينك ترجع ورا زيادة',
  'Arms go too high': 'ذراعينك ترتفع زيادة',
  'Back leaves the pad': 'ظهرك يبعد عن المسند',
  'Back rounds': 'ظهرك ينحني',
  'Back stays flat': 'ظهرك يبقى مستقيم وما يلف',
  'Body jerks up': 'تنتفض بجسمك عشان ترفع',
  'Body swings to help': 'تتمرجح بجسمك عشان ترفع',
  'Leaning back to help': 'ترجع بظهرك ورا عشان ترفع',
  'Leaning back to pull': 'ترجع بظهرك ورا عشان تسحب',
  'Leaning far back': 'ترجع بظهرك ورا زيادة',
  'Body swings': 'جسمك يتمرجح',
  'Body leans forward to help': 'تميل بجسمك لقدام عشان تساعد',
  'Chest falls forward': 'صدرك ينزل لقدام',
  'Leaning on the weight': 'ترمي جسمك على الوزن',
  'Leaning over to push off': 'تميل لقدام وتدف نفسك',
  'Torso tips over the front leg': 'جذعك يميل فوق رجلك الأمامية',
  'Body rocks forward': 'جسمك يتهزهز لقدام',
  'Body tips to one side': 'جسمك يميل على جنب',
  'Chin reaches for the bar': 'تمد ذقنك للبار',
  'Head drops forward': 'راسك ينزل لقدام',
  'Head is thrown back': 'ترمي راسك لورا',
  'Head pushes forward': 'تدف راسك لقدام',
  'Pulling on the neck': 'تسحب رقبتك بيدك',
  'Elbow drops': 'كوعك ينزل',
  'Elbows drop': 'أكواعك تنزل',
  'Elbows bend into a press': 'تثني أكواعك وتصير الحركة ضغط',
  'Elbows bend into a row': 'تثني أكواعك وتصير الحركة تجديف',
  'Elbows bend too much': 'تثني أكواعك زيادة',
  'Elbows bend, it becomes a pushdown': 'تثني أكواعك وتصير الحركة دفع لتحت',
  'Elbows drift forward': 'أكواعك تتقدم لقدام',
  'Elbows flare out': 'أكواعك تفتح للخارج',
  'Going up too far': 'ترتفع زيادة',
  'Heels come off the floor': 'كعبك يرتفع عن الأرض',
  'Hips are too high': 'حوضك مرتفع زيادة',
  'Hips come off the bench': 'حوضك يرتفع عن البنش',
  'Hips sit back to pull': 'ترجع بحوضك ورا عشان تسحب',
  'Hips lift to help': 'ترفع حوضك عشان تساعد',
  'Hips sag': 'حوضك يهبط',
  'Knees cave in': 'ركبك تدخل لداخل',
  'Lower back arches': 'أسفل ظهرك يتقوّس',
  'Rushing the reps': 'تستعجل التكرارات',
  'Shoulders creep up to the ears': 'كتوفك ترتفع صوب أذنك',
  'Shoulders roll forward': 'كتوفك تلف لقدام',
  'Upper back slouches': 'أعلى ظهرك يرتخي وينحني',
  'Weight drifts forward': 'الوزن يروح لقدام',
  'Wrists bend back': 'رسغك ينثني لورا',
}
