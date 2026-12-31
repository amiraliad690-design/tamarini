// Finds exercises by what people type, in Arabic or in English.
import { GROUPS } from './catalog.js'
import { EXERCISES } from './exercises.js'

/** What people say for a group besides its name. */
const ALSO = {
  الصدر: 'chest',
  الظهر: 'back lats لاتس',
  الكتف: 'shoulders delts اكتاف كتوف',
  الباي: 'biceps arms ذراع يد يدين',
  التراي: 'triceps arms ترايسبس ذراع يد يدين',
  الساعد: 'forearms grip سواعد قبضه رسغ',
  'الفخذ الأمامي': 'legs quads رجل رجول ارجل ليق',
  'الفخذ الخلفي': 'legs hamstrings رجل رجول ارجل ليق',
  المؤخرة: 'legs glutes butt رجل رجول ارجل ليق',
  السمانة: 'legs calves رجل رجول ارجل ليق ساق سيقان',
  البطن: 'abs core كرش معده سكس باكس',
  'جسم كامل': 'full body كروسفت',
  كارديو: 'cardio هوائي حرق',
  'إطالة وحركة': 'stretch mobility مرونه تمدد احماء تسخين',
}

/**
 * What people say, and in front of it what the name or the group of an exercise has to have, in English, for it to be meant.
 * "a/b" is one of the two, "!a" is an exercise without it, and "a_b" are two words that stand together.
 */
export const SAID = `
bench = بنش, بنج
press = برس, بريس
barbell/بار = بار, باربل, barbell, bb
dumbbell/دمبل = دمبل, دمبلز, دامبل, دامبلز, دنبل, دمبلين, dumbbell, dumbell, dumbel, db
cable/كيبل = كيبل, كابل, كيبلات, سلك, بكره, بكرات, cable
machine/جهاز = جهاز, مكينه, ماكينه, ماشين, اله, machine
smith = سميث, سمث
kettlebell/كيتل = كيتل, كتل, كيتلبل, كتلبل, kettlebell, kb
band/مطاط = مطاط, باند, ربل, band
suspension = تعليق, حبال
rope = حبل, روب
ez_bar = زد, ايزي, زقزاق, زجزاج, متعرج
box = بوكس
single = سنقل, سنجل, فردي, واحده, يد وحده, يد واحده, رجل وحده, رجل واحده
wide = واسع, وايد
close/narrow/diamond = ضيق
incline = انكلاين, علوي, عالي, مايل
decline = ديكلاين, سفلي, نازل
chest !incline !decline = مستوي, فلات
!smith !machine !hack = حر
front = فرونت, امامي
rear = رير, خلفي
reverse = عكسي, ريفرس, ريفيرس
lateral/side = جانبي, لاترال, لترال, سايد
overhead/behind_the_neck = اوفرهيد, اوفر هيد, خلف راس, ورا راس, خلف رقبه
and = اند

chest = شست
dumbbell bench_press/dumbbell_press !incline !decline !close = دمبل مستوي
chest incline press/bench = بنش عالي, بنش علوي, بنش مايل
chest decline press/bench = بنش سفلي, بنش نازل
chest incline dumbbell = دمبل عالي, دمبل علوي
chest press/bench machine/smith = بنش جهاز
chest fly = تفتيح, صدر داخلي
fly = فلاي, فراشه
shoulder rear/reverse fly/pec_deck = تفتيح خلفي, فلاي خلفي, فراشه خلفي, فراشه عكسي
pec_deck = بك ديك, بيك ديك, بك دك, بيك دك, بكدك, بكديك, بيكدك, pecdeck
cable fly chest = كروس, كروس اوفر, crossover, cable crossover
low_to_high/high_to_low chest = كروس علوي, كروس سفلي, كروس عالي, كروس نازل
push_up = ضغط, بوش اب, بوشاب, شناو, pushup
dip/dips = ديبس, ديبز, دبس, دبز, متوازي, غطس
pullover = بلوفر, بولوفر, بول اوفر, pull over

pulldown = سحب علوي, سحب عالي, سحب امامي, سحب خلفي, سحب ظهر, بول داون, بولداون, pull down
lat_pulldown = لات, لات بول
seated_cable_row/machine_row/single_arm_cable_row = سحب ارضي, سحب جالس, تجديف ارضي
single_arm row = منشار
t_bar = تيبار, tbar
row/rows = تجديف, تجذيف, رو, روينق
pull_up/chin_up = عقله, عقل
pull_up = بول اب, بولاب, pullup
chin_up = تشن, تشن اب, شن اب, chinup
pull = بول
row/pulldown/pull = شد
deadlift = ديدلفت, ديدليفت, ديد لفت, ديد ليفت, رفعه ميته, ميته, dead lift
romanian = روماني, رومانيه, رومانيان, rdl
sumo = سومو
back_extension = قطنيه, قطني, اسفل ظهر, ظهر سفلي, هايبر, هايبر اكستنشن, هايبراكستنشن, lower back, hyperextension, hyper extension
shrug = شرق, شرقز, شرجز, شراق, شراقز, شراجز
shrug/upright_row = ترابيس, ترابس, تراب, traps
face_pull = فيس بول, فيس

shoulder = شولدر
shoulder barbell press = عسكري, ميليتري, مليتري, military, ohp
shoulder raise/fly/pec_deck = رفرفه, نشر
shoulder/chest raise/fly/pec_deck = طيران
lateral_raise = نشر جانبي, طيران جانبي, جانبيات
arnold = ارنولد, ارنلد
upright = ابرايت, اب رايت, تجديف عمودي
rotation = روتيتر, روتيتور, دوران

biceps = بايسبس, بايسبز, بايسيبس
triceps = ترايسبز, ترايسيبس
curl = كيرل
alternating/dumbbell_curl = تبادل
hammer = هامر, هيمر, مطرقه, شاكوش
concentration/preacher = ارتكاز
concentration = تركيز, كونسنتريشن
preacher = لاري, لاري سكوت, بريتشر, بريشر
wrist = رسغ, معصم
neck !press = رقبه

triceps pushdown = بوش داون, بوشداون, تراي سحب, سحب تراي, push down
skullcrusher = سكل, سكل كرشر, سكل كراشر, سكلكرشر, جمجمه, skull crusher
triceps skullcrusher/overhead = فرنسي, فرنش, french press
kickback = كيك باك, كيكباك, كك باك, رفس خلفي, kick back
extension = تمديد, مد, اكستنشن, اكستنشين
push = بوش

squat = سكوات, سكوت, اسكوات, سكواد, قرفصاء
front_squat = سكوات امامي, فرونت سكوات
split_squat = سبليت, سبلت
bulgarian = بلغاري, بلغاريه, بلقاري, بلقاريه, بولغاري
hack = هاك
goblet = قوبلت, جوبلت, غوبلت
leg_press = ليق برس, ليج برس, لق برس, دفع ارجل, دفع رجول, دفع رجل, ضغط ارجل, ضغط رجول, ضغط رجل, مكبس
leg_extension/leg_curl = رفرفه ارجل, رفرفه رجول, رفرفه رجل
leg_extension = ليق اكستنشن, ليج اكستنشن, رفس, رفس امامي
leg_curl = ليق كيرل, ليج كيرل
leg/legs = ليج, فخد, افخاذ
quads = اماميات
hamstrings = خلفيات, هامسترنق, هامسترنج
glutes = قلوت, جلوت
lunge = طعن, لنج, لنجز, لنجس, لانج, لانجز, لانجس, لونجز
step_up = ستيب, ستيب اب, درجه, stepup
hip = حوض, هيب, هب, ورك
thrust = ثرست, ثراست
bridge = جسر, بريدج, بردج
abduction = ابدكتر, ابدكشن, فخذ خارجي, فتح فخذ, abductor
adduction/adductor = ادكتر, ادكشن, فخذ داخلي, داخل فخذ, ضم فخذ
calf = سمانه, كاف, كالف, بطه, بطات
good_morning = قود مورنينق, قود مورننق, جود مورنينق

crunch = كرنش, كرانش
leg_raise/knee_raise/toes_to_bar = رفع رجول, رفع ارجل, رفع رجل, رفع ركب
core leg_raise/knee_raise/reverse_crunch = بطن سفلي
core crunch/sit_up = بطن علوي
russian = روسي, رشن, رشين
twist = تويست
core side/twist/chop/chopper/woodchopper/rotation = جوانب, خواصر, خاصره, خصر
captain's/dip_bar_knee = فيكتور, كرسي بطن
plank = بلانك, بلنك
sit_up = سيت اب, ست اب, situp

burpee = بيربي, بربي, بوربي
swing = سوينق, سوينج, سوينغ
thruster = ثرستر, ثراستر
farmer's = فارمر
treadmill = سير, تريدميل, تردميل, مشايه
cardio bike = دراجه, سيكل, سايكل, بايك
rowing = تجديف, قارب, روينق
elliptical = اليبتيكال, اليبتكال, اوربت, اوربتراك, اوبتراك
cardio stair = درج, سلم, ستير, ستيبر
jump = نط, قفز, جمب
swim = سباحه
boxing = بوكسنق, بوكسنج
cardio walk = مشي, هروله
cardio run/running = جري, ركض
stretch = اطاله, ستريتش, تمطيط, warm up, warmup
`

/** One way of writing for what is written in several: no vowel marks, one alef, no closed ta. */
const plain = (text) =>
  text
    .toLowerCase()
    .replace(/[\u0640\u064b-\u0652]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىئی]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/پ/g, 'ب')
    .replace(/ڤ/g, 'ف')
    .replace(/[گک]/g, 'ك')
    .replace(/’/g, "'")
    .replace(/[^\p{L}\p{N}'-]+/gu, ' ')
    .trim()
const split = (text) => plain(text).split(' ').filter(Boolean)
/** Without "the" and "with the" in front. */
const bare = (word) => word.replace(/^(?:وال|بال|لل|ال)(?=..)/, '')
/** Also without what is added at the end for a feminine word or for several. */
const stem = (word) => bare(word).replace(/(...)ه$/, '$1').replace(/([a-z]{3})s$/, '$1')
/** The ways to read a word. "With a" is written together with the word behind it. */
const forms = (word) => [word, bare(word), word.replace(/^ب(?=...)/, '')]
const allForms = (words) => [...new Set(words.flatMap(forms))]

const MEANINGS = SAID.trim().split(/\n+/).flatMap((line) => {
  const [needs, said] = line.split(' = ')
  return said.split(', ').map((phrase) => ({ phrase: split(phrase).map(stem), needs: needs.split(' ').map((need) => need.split('/')) }))
})
/** Words that say nothing about which exercise is meant. */
const EMPTY = ['تمرين', 'تمارين', 'عضله', 'عضلات', 'حركه']
/** The groups that stand behind the ones of the muscles. */
const AFTER = ['جسم كامل', 'كارديو', 'إطالة وحركة']

/** An exercise in one of its groups, with the words it is found by. `at` is its place there: the ones used most come first. */
function entry(x, at, group) {
  const { ar, en = '' } = EXERCISES[x]
  const english = split(en.replaceAll('-', ' '))
  return { x, at, group, ar: split(ar).map(bare).join(' '), name: allForms([...split(`${ar} ${en}`), ...english]), also: group ? allForms(split(`${group} ${ALSO[group]}`)) : [], joined: `_${english.join('_')}_` }
}

let index = null

/** Every exercise that can be picked, once for each of its groups. */
function all() {
  index ??= GROUPS.flatMap(({ name, ids }) => ids.map((x, at) => entry(x, at, name)))
  const own = Object.keys(EXERCISES).filter((x) => EXERCISES[x].own)
  return [...own.map((x) => entry(x, -1)), ...index]
}

const begins = (words, start) => words.some((word) => word.startsWith(start))
const isName = (one, word) => one.joined === `_${word}_`

/** Whether an exercise is what a line of SAID stands for. */
const suits = (one, needs) => needs.every((any) => any.some((need) => {
  if (need[0] === '!') return !begins(one.name, need.slice(1))
  return need.includes('_') ? one.joined.includes(`_${need}`) : begins(one.name, need) || begins(one.also, need)
}))

/** Whether what comes first in a line of SAID is the whole name of an exercise, or its group. */
const isClear = (one, [[need]]) => isName(one, need) || begins(one.also, need)

/** How far a word is from an exercise: nearest when it is the whole name, farthest when it is only the beginning of a word for the group. */
function far(one, word) {
  const ways = [...forms(word), stem(word)]
  if (ways.some((way) => isName(one, way))) return 0.9
  if (ways.some((way) => one.name.includes(way) || one.also.includes(way))) return 1
  if (ways.some((way) => begins(one.name, way))) return 1.1
  return ways.some((way) => begins(one.also, way)) ? 2 : Infinity
}

/** What can be meant from each word on: how many words it takes, and what the exercise needs for it. The last word may be cut off, as it is while it is typed. */
const meanings = (words) => words.map((_, from) => {
  const rest = words.slice(from).map(stem)
  return MEANINGS.flatMap(({ phrase, needs }) => {
    const said = rest.slice(0, phrase.length)
    const isSame = (word, i) => word === phrase[i]
    if (said.length === phrase.length && said.every(isSame)) return [{ length: said.length, needs, isCut: false }]
    const last = said.length - 1
    const isCut = said.length === rest.length && said.join('').length > 2 && said.slice(0, last).every(isSame) && phrase[last].startsWith(said[last])
    return isCut ? [{ length: said.length, needs, isCut }] : []
  })
})

/** How far all the words are from an exercise, or Infinity when one of them does not fit. What is said in one phrase is nearer than the same words one by one. */
function distance(one, words, meant, from = 0) {
  if (from === words.length) return 0
  const word = far(one, words[from])
  const ways = meant[from].filter(({ needs }) => suits(one, needs)).map(({ length, needs, isCut }) => (isCut ? 2 : isClear(one, needs) ? 0.9 : 1) + distance(one, words, meant, from + length))
  return Math.min(word === Infinity ? word : word + distance(one, words, meant, from + 1), ...ways)
}

/** The exercises that all the words fit. When there are none, the last word is left out. */
function nearest(list, words) {
  if (!words.length) return []
  const meant = meanings(words)
  const name = words.map(bare).join(' ')
  const found = list.map((one) => ({ one, away: one.ar === name ? 0 : distance(one, words, meant) })).filter(({ away }) => away < Infinity)
  return found.length ? found : nearest(list, words.slice(0, -1))
}

/** The words that some exercise has. Where another one is left out, one or two letters say too little. */
function known(list, words) {
  const meant = new Set(meanings(words).flatMap((ways, from) => ways.flatMap(({ length }) => words.slice(from, from + length))))
  const kept = words.filter((word) => meant.has(word) || list.some((one) => far(one, word) < Infinity))
  return kept.length === words.length ? kept : kept.filter((word) => word.length > 2)
}

/** The ids of the exercises that are meant: the nearest first, then the ones of the group `first`. */
export function find(text, first) {
  const typed = split(text)
  const words = typed.filter((word) => !EMPTY.includes(word))
  const list = all()
  const later = ({ group }) => (!group || group === first ? 0 : AFTER.includes(group) ? 2 : 1)
  const found = nearest(list, known(list, words.length ? words : typed))
  found.sort((a, b) => a.away - b.away || later(a.one) - later(b.one) || a.one.at - b.one.at)
  return [...new Set(found.map(({ one }) => one.x))]
}
