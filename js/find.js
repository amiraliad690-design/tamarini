// Finds exercises by what people type, in Arabic or in English.
import { GROUPS } from './catalog.js'
import { EXERCISES } from './exercises.js'

/** What people say for a group besides its name. */
const ALSO = {
  الصدر: 'chest',
  الظهر: 'back لاتس lats',
  الكتف: 'shoulder shoulders delts اكتاف ترابيس',
  الباي: 'biceps arm arms ذراع يد',
  التراي: 'triceps arm arms ذراع يد',
  الساعد: 'forearm forearms grip قبضه رسغ',
  'الفخذ الأمامي': 'legs quads رجل رجول ارجل ليق امامي',
  'الفخذ الخلفي': 'legs hamstrings رجل رجول ارجل ليق خلفي',
  المؤخرة: 'legs glutes butt رجل رجول ارجل ليق قلوت',
  السمانة: 'legs calves رجل رجول ارجل ليق بطه',
  البطن: 'abs core كرش سكس باكس خصر',
  'جسم كامل': 'full body كروسفت',
  كارديو: 'cardio هوائي حرق',
  'إطالة وحركة': 'stretch mobility مرونه تمدد احماء رقبه',
}

/** The English word in the names for what people write in Arabic. */
const WORDS = `
bench بنش بنج
press برس بريس
squat سكوات سكوت اسكوات سكواد قرفصاء
deadlift ديدلفت ديدليفت رفعه ميته ميت
dumbbell دمبل دمبلز دامبل دنبل دمبلين
barbell بار باربل
bar بار
cable كيبل كابل كيبلات سلك
machine جهاز مكينه ماكينه ماشين اله
smith سميث سمث
hammer هامر هيمر مطرقه
kettlebell كيتل كتل كيتلبل
band مطاط باند حبل
suspension تعليق حبال
pull-up عقله عقل بول
chin-up عقله تشن شن
dip ديبس ديبز متوازي غطس
push-up ضغط بوش شناو
push بوش
pull بول
pulldown سحب داون
row تجديف رو روينق
fly تفتيح فلاي فراشه كروس
cable اوفر
lateral لترال جانبي
front فرونت امامي
rear رير خلفي
incline انكلاين علوي مايل مائل
decline ديكلاين سفلي نازل
shrug شرق شراق ترابيس
curl كيرل بايسبس بايسبز تبادل
pushdown ترايسبس بوش
skullcrusher سكل
extension تمديد مد اكستنشن اكستنشين
lunge طعن لنج لانج لنجز
hack هاك
romanian روماني رومانيه
sumo سومو
bulgarian بلغاري بلغاريه
thrust ثرست هيب
hip حوض هيب
calf سمانه كاف بطه
crunch كرنش كرانش معده
plank بلانك
treadmill سير تريدميل تردميل مشايه
bike دراجه سيكل سايكل بايك
rowing تجديف روينق
jump نط قفز
overhead اوفرهيد
face فيس
goblet قوبلت جوبلت
arnold ارنولد
preacher بريتشر لاري
chest شست
shoulder شولدر
back ضهر باك
leg فخد ليج
lat لات
elliptical اليبتيكال اوربت
stair درج سلم
swim سباحه
walk مشي هروله
run جري ركض
stretch اطاله
`
const MEANS = WORDS.trim().split('\n').map((line) => line.split(' ')).map(([english, ...arabic]) => ({ english, arabic }))

/** One way of writing for what is written in several: no vowel marks, one alef, no closed ta. */
const plain = (text) =>
  text
    .toLowerCase()
    .replace(/[\u0640\u064b-\u0652]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[پ]/g, 'ب')
    .replace(/[ڤ]/g, 'ف')
    .replace(/[گ]/g, 'ك')
    .replace(/[^\p{L}\p{N}-]+/gu, ' ')
    .trim()
const split = (text) => plain(text).split(' ').filter(Boolean)
/** Without "the" and "with the" in front. */
const bare = (word) => word.replace(/^(?:وال|بال|لل|ال)(?=..)/, '')

/** The words an exercise is found by. */
function wordsOf(x, groups) {
  const { ar, en = '' } = EXERCISES[x]
  const words = split(`${ar} ${en} ${en.replaceAll('-', ' ')} ${groups.map((name) => `${name} ${ALSO[name]}`).join(' ')}`)
  return [...new Set(words.flatMap((word) => [word, bare(word)]))]
}

let index = null

/** Every exercise that can be picked, in the order of the groups, with its words. */
function all() {
  if (!index) {
    const groups = new Map()
    for (const { name, ids } of GROUPS) for (const id of ids) groups.set(id, [...(groups.get(id) ?? []), name])
    index = [...groups].map(([x, names]) => ({ x, words: wordsOf(x, names) }))
  }
  const own = Object.keys(EXERCISES).filter((x) => EXERCISES[x].own)
  return [...own.map((x) => ({ x, words: wordsOf(x, []) })), ...index]
}

/** The ids of the exercises that have all the words. A word may be cut off, as it is while it is typed. */
export function find(text) {
  const asked = split(text).map((word) => {
    const short = bare(word)
    const same = MEANS.filter(({ arabic }) => arabic.some((a) => a === short || (short.length > 2 && a.startsWith(short)))).map(({ english }) => english)
    return { word, short, same }
  })
  if (!asked.length) return []
  const has = (words, start) => words.some((word) => word.startsWith(start))
  return all()
    .filter(({ words }) => asked.every(({ word, short, same }) => has(words, word) || has(words, short) || same.some((s) => has(words, s))))
    .map(({ x }) => x)
}
