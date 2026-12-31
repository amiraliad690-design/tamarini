// Every exercise named in the three plans, and the 3D motion that shows it.
// catalog.js has the other ones, which people can pick for a schedule of their own.
//
// ar    the Arabic name shown in the app
// clip  the motion in motion/clips (missing: the library has no motion for it)
// diff  how the motion differs from the exercise in the plan, when it is only the nearest one
// db    weights are dumbbells            leg   a leg exercise (bigger weight jumps in two of the plans)
// body  body weight, added weight optional   help  the weight is help from the machine
// kb    weights are kettlebells          bare  no weight to log
// unit  's' seconds, 'm' metres or 'min' minutes instead of repetitions

import { ENGLISH, GROUPS, MORE } from './catalog.js'

const PLANNED = {
  // Chest
  'machine-chest-press': { ar: 'ضغط صدر بالجهاز', clip: 'machine-chest-press' },
  'neutral-db-bench': { ar: 'ضغط صدر بالدمبل والكفوف متقابلة', clip: 'neutral-grip-dumbbell-bench-press', db: 1 },
  'db-bench': { ar: 'ضغط صدر بالدمبل', clip: 'dumbbell-bench-press', db: 1 },
  'barbell-bench': { ar: 'بنش برس بالبار', clip: 'barbell-bench-press' },
  'smith-bench': { ar: 'بنش برس بجهاز السميث', clip: 'smith-machine-bench-press' },
  'close-grip-bench': { ar: 'بنش برس بقبضة ضيقة', clip: 'barbell-close-grip-bench-press' },
  'incline-db-press': { ar: 'ضغط صدر عالي بالدمبل', clip: 'dumbbell-incline-bench-press', db: 1 },
  'incline-machine-press': { ar: 'ضغط صدر عالي بالجهاز', clip: 'incline-machine-chest-press' },
  'incline-barbell': { ar: 'ضغط صدر عالي بالبار', clip: 'barbell-incline-bench-press' },
  'incline-smith': { ar: 'ضغط صدر عالي بجهاز السميث', clip: 'smith-machine-incline-bench-press' },
  'pec-deck': { ar: 'تفتيح صدر بالجهاز', clip: 'machine-pec-fly' },
  'low-high-fly': { ar: 'تفتيح صدر بالكيبل من تحت لفوق', clip: 'cable-low-to-high-fly' },
  'high-low-fly': { ar: 'تفتيح صدر بالكيبل من فوق لتحت', clip: 'cable-high-to-low-fly' },
  'machine-dip': { ar: 'ديبس بالجهاز', clip: 'machine-dips' },
  'push-up': { ar: 'ضغط أرضي', clip: 'push-up', body: 1 },

  // Shoulders
  'machine-shoulder-press': { ar: 'ضغط كتف بالجهاز', clip: 'selectorized-overhead-press-machine' },
  'seated-db-shoulder-press': { ar: 'ضغط كتف جالس بالدمبل', clip: 'dumbbell-seated-overhead-press', db: 1 },
  'neutral-db-shoulder-press': { ar: 'ضغط كتف جالس بالدمبل والكفوف متقابلة', clip: 'dumbbell-seated-overhead-press', db: 1, diff: 'الحركة تعرض الكفوف لقدام، وخطتك تقول الكفوف متقابلة.' },
  'smith-shoulder-press': { ar: 'ضغط كتف جالس بجهاز السميث', clip: 'smith-machine-seated-overhead-press' },
  'barbell-shoulder-press': { ar: 'ضغط كتف جالس بالبار', clip: 'seated-barbell-military-press' },
  'arnold-press': { ar: 'ضغط أرنولد جالس', clip: 'arnold-press', db: 1, diff: 'الحركة تعرض التمرين واقف، وخطتك تقول جالس.' },
  'cable-lateral-raise': { ar: 'رفرفة جانبي بالكيبل', clip: 'cable-low-single-arm-lateral-raise' },
  'db-lateral-raise': { ar: 'رفرفة جانبي بالدمبل', clip: 'dumbbell-lateral-raise', db: 1 },
  'reverse-pec-deck': { ar: 'رفرفة خلفي بالجهاز', clip: 'reverse-pec-deck' },
  'cable-rear-fly': { ar: 'رفرفة خلفي بالكيبل', clip: 'cable-crossover-rear-delt-fly' },
  'face-pull': { ar: 'سحب الحبل لوجهك', clip: 'cable-rope-face-pulls' },
  'db-shrug': { ar: 'رفع الكتف بالدمبل', clip: 'dumbbell-shrug', db: 1 },
  'barbell-shrug': { ar: 'رفع الكتف بالبار', clip: 'barbell-shrug' },
  'smith-shrug': { ar: 'رفع الكتف بجهاز السميث', clip: 'smith-machine-standing-shrugs' },

  // Back
  'lat-pulldown': { ar: 'سحب عالي لقدام صدرك', clip: 'lat-pulldown' },
  'wide-pulldown': { ar: 'سحب عالي بقبضة واسعة', clip: 'wide-grip-lat-pulldown' },
  'close-pulldown': { ar: 'سحب عالي بقبضة ضيقة', clip: 'neutral-grip-lat-pulldown' },
  'neutral-pulldown': { ar: 'سحب عالي بقبضة متوازية', clip: 'neutral-grip-lat-pulldown' },
  'high-row': { ar: 'سحب عالي بالجهاز، كل يد لحالها', clip: 'hammer-strength-single-arm-high-row' },
  'weighted-pull-up': { ar: 'عقلة بوزن إضافي', short: 'بوزن إضافي', clip: 'weighted-pull-ups', body: 1 },
  'assisted-pull-up': { ar: 'عقلة بجهاز المساعدة', short: 'بمساعدة', clip: 'machine-assisted-pull-up', help: 1 },
  'straight-arm': { ar: 'سحب لتحت بذراع مستقيمة', clip: 'straight-arm-lat-pulldown' },
  'straight-arm-rope': { ar: 'سحب الحبل لتحت بذراع مستقيمة', clip: 'cable-rope-pullover' },
  'chest-row': { ar: 'تجديف وصدرك مسنود', clip: 'chest-supported-t-bar-row' },
  't-bar-row': { ar: 'تجديف تي بار وصدرك مسنود', clip: 'chest-supported-t-bar-row' },
  'chest-db-row': { ar: 'تجديف دمبل وصدرك مسنود', clip: 'chest-supported-dumbbell-row', db: 1 },
  'single-db-row': { ar: 'تجديف دمبل بيد وحدة', clip: 'dumbbell-single-arm-row', db: 1 },
  'cable-row': { ar: 'تجديف جالس بالكيبل', clip: 'machine-seated-cable-row' },
  'wide-cable-row': { ar: 'تجديف جالس ببار واسع', clip: 'wide-grip-seated-cable-row' },
  'single-cable-row': { ar: 'تجديف بالكيبل بيد وحدة', clip: 'cable-seated-single-arm-row' },
  'machine-row': { ar: 'تجديف بالجهاز', clip: 'machine-neutral-row' },
  'machine-row-wide': { ar: 'تجديف بالجهاز بقبضة واسعة', clip: 'machine-neutral-row', diff: 'الحركة تعرض قبضة متقابلة، وخطتك تقول قبضة واسعة والكوع للخارج.' },
  'back-extension': { ar: 'تمديد الظهر على جهاز 45 درجة', clip: 'machine-45-degree-back-extension', leg: 1, body: 1 },
  'weighted-back-extension': { ar: 'تمديد الظهر 45 درجة بوزن', clip: 'dumbbell-back-extension', leg: 1, diff: 'الحركة تعرض دمبل على الصدر، وخطتك تقول صحن.' },

  // Arms
  'cable-curl': { ar: 'بايسبس بالكيبل', clip: 'cable-bar-curl' },
  'ez-curl': { ar: 'بايسبس بالبار المعقوف', clip: 'ez-bar-curl' },
  'db-curl': { ar: 'بايسبس بالدمبل', clip: 'dumbbell-curl', db: 1 },
  'hammer-curl': { ar: 'بايسبس بالدمبل بقبضة المطرقة', clip: 'dumbbell-hammer-curl', db: 1 },
  'rope-hammer-curl': { ar: 'بايسبس بالحبل بقبضة المطرقة', clip: 'cable-rope-hammer-curl' },
  'incline-db-curl': { ar: 'بايسبس بالدمبل على بنش مايل', clip: 'dumbbell-incline-curl', db: 1 },
  'preacher-curl': { ar: 'بايسبس على المسند بالبار المعقوف', clip: 'ez-bar-preacher-curl' },
  'machine-preacher': { ar: 'بايسبس على المسند بالجهاز', clip: 'machine-preacher-curl' },
  'concentration-curl': { ar: 'بايسبس تركيز بالدمبل', clip: 'dumbbell-concentration-curl', db: 1 },
  'ez-reverse-curl': { ar: 'بايسبس بقبضة عكسية', clip: 'reverse-grip-barbell-curl', diff: 'الحركة تعرض بار مستقيم، وخطتك تقول البار المعقوف.' },
  'rope-pushdown': { ar: 'دفع الحبل للأسفل', clip: 'cable-rope-pushdown' },
  'bar-pushdown': { ar: 'دفع البار للأسفل بالكيبل', short: 'بار مستقيم', clip: 'cable-bar-pushdown' },
  'vbar-pushdown': { ar: 'دفع بار سبعة للأسفل', short: 'بار سبعة', clip: 'machine-cable-v-bar-push-downs' },
  'single-pushdown': { ar: 'دفع الكيبل للأسفل بيد وحدة', clip: 'cable-single-arm-rope-pushdown' },
  'overhead-cable': { ar: 'مد الترايسبس فوق راسك بالحبل', clip: 'cable-rope-overhead-tricep-extension' },
  'db-overhead-ext': { ar: 'مد الترايسبس فوق راسك بالدمبل', clip: 'dumbbell-seated-overhead-tricep-extension', db: 1 },
  'db-kickback': { ar: 'مد الذراع لورا بالدمبل', clip: 'dumbbell-tricep-kickback', db: 1 },
  'bench-dip': { ar: 'ديبس على البنش والقدم على الأرض', clip: 'bench-dips', body: 1 },
  'farmers-hold': { ar: 'مسكة المزارع وأنت ثابت', clip: 'dumbbell-farmer-carry', db: 1, unit: 's', diff: 'الحركة تعرضها وأنت تمشي، وخطتك تقول ثابت مكانك.' },
  'farmers-carry': { ar: 'مشية المزارع بالدمبل', clip: 'dumbbell-farmer-carry', db: 1 },
  'plate-pinch': { ar: 'مسك الصحن بأصابعك', clip: 'plate-pinch', unit: 's' },

  // Legs
  'hack-squat': { ar: 'سكوات بالجهاز', clip: 'machine-hack-squat', leg: 1 },
  'leg-press': { ar: 'ضغط الأرجل بالجهاز', clip: 'machine-leg-press', leg: 1 },
  'leg-press-high': { ar: 'ضغط الأرجل بقدم عالية وواسعة', clip: 'machine-leg-press', leg: 1, diff: 'الحركة تعرض وقفة القدم العادية، وخطتك تقول قدم عالية وواسعة.' },
  'smith-squat': { ar: 'سكوات بجهاز السميث', clip: 'smith-machine-squat', leg: 1 },
  'goblet-squat': { ar: 'سكوات ودمبل على صدرك', clip: 'dumbbell-goblet-squat', leg: 1, db: 1 },
  'bulgarian-squat': { ar: 'سكوات بلغاري بالدمبل', clip: 'dumbbell-bulgarian-split-squat', leg: 1, db: 1 },
  'walking-lunge': { ar: 'طعن ماشي بالدمبل', clip: 'dumbbell-walking-lunges', leg: 1, db: 1 },
  'reverse-lunge': { ar: 'طعن للخلف بالدمبل', clip: 'dumbbell-reverse-lunge', leg: 1, db: 1 },
  'step-up': { ar: 'صعود الدرجة بالدمبل', clip: 'dumbbell-step-up-high', leg: 1, db: 1 },
  'leg-extension': { ar: 'تمديد الركبة بالجهاز', clip: 'machine-leg-extension', leg: 1 },
  'seated-leg-curl': { ar: 'ثني الركبة جالس', clip: 'seated-leg-curl', leg: 1 },
  'lying-leg-curl': { ar: 'ثني الركبة منبطح', clip: 'lying-leg-curl', leg: 1 },
  'hip-thrust-machine': { ar: 'رفع الحوض بالجهاز', short: 'بالجهاز', clip: 'machine-hip-thrust', leg: 1 },
  'hip-thrust-bar': { ar: 'رفع الحوض بالبار', short: 'بالبار', clip: 'barbell-hip-thrust', leg: 1 },
  'hip-thrust-smith': { ar: 'رفع الحوض بجهاز السميث', clip: 'barbell-hip-thrust', leg: 1, diff: 'الحركة تعرض البار الحر، وخطتك تقول جهاز السميث.' },
  'glute-bridge': { ar: 'رفع الحوض من الأرض ودمبل على حوضك', short: 'من الأرض', clip: 'glute-bridge', leg: 1, db: 1, diff: 'الحركة تعرضه بدون وزن، وخطتك تقول دمبل على حوضك.' },
  'hip-abduction': { ar: 'فتح الرجلين بالجهاز', clip: 'machine-hip-abduction', leg: 1 },
  'standing-calf': { ar: 'رفع السمانة واقف', clip: 'standing-calf-raise-machine', leg: 1 },
  'seated-calf': { ar: 'رفع السمانة جالس', clip: 'machine-seated-calf-raise', leg: 1 },
  'leg-press-calf': { ar: 'رفع السمانة على جهاز ضغط الأرجل', clip: 'calf-press', leg: 1 },

  // Abs
  'cable-crunch': { ar: 'كرنش بالكيبل على ركبك', short: 'الكيبل', clip: 'kneeling-cable-crunch' },
  'ab-machine': { ar: 'كرنش بالجهاز', clip: 'machine-crunch' },
  'ab-wheel': { ar: 'عجلة البطن', short: 'العجلة', body: 1 },
  'hanging-knee': { ar: 'رفع الركب وأنت متعلّق', clip: 'hanging-knee-raises', body: 1 },
  'hanging-leg': { ar: 'رفع الأرجل وأنت متعلّق', clip: 'hanging-leg-raise', body: 1 },
  plank: { ar: 'بلانك', clip: 'front-plank-on-elbows', body: 1 },
}

/**
 * All exercises by their ids. Besides the marks above, those that can be picked have
 * en     the English name
 * group  the first group they are in
 */
export const EXERCISES = { ...PLANNED, ...MORE }
for (const { name, ids } of GROUPS) {
  for (const id of ids) {
    EXERCISES[id].group ??= name
    EXERCISES[id].en ??= ENGLISH[id]
  }
}

/** The motions of the three plans. Their pictures are in one sheet. */
export const PLANNED_CLIPS = [...new Set(Object.values(PLANNED).flatMap((e) => e.clip ?? []))]

/** Takes in the exercises people named themselves. There is no motion for them. */
export function useExercises(own) {
  for (const [id, { ar }] of Object.entries(own)) EXERCISES[id] = { ar, own: 1 }
}

// The English names in the plan files, without what stands in brackets at the end.
// A list means the plan leaves the choice open; `parts` means both are done, one after the other.
const NAMES = {
  'Hack Squat': 'hack-squat',
  'Leg Press': 'leg-press',
  'Leg Press (Feet High & Wide)': 'leg-press-high',
  'Smith Machine Squat': 'smith-squat',
  'Goblet Squat': 'goblet-squat',
  'Bulgarian Split Squat': 'bulgarian-squat',
  'Walking Lunge': 'walking-lunge',
  'Dumbbell Walking Lunge': 'walking-lunge',
  'Reverse Lunge': 'reverse-lunge',
  'Dumbbell Step-Up': 'step-up',
  'Leg Extension': 'leg-extension',
  'Seated Leg Curl': 'seated-leg-curl',
  'Lying Leg Curl': 'lying-leg-curl',
  'Hip Thrust': ['hip-thrust-machine', 'hip-thrust-bar'],
  'Barbell Hip Thrust': 'hip-thrust-bar',
  'Smith Machine Hip Thrust': 'hip-thrust-smith',
  'Glute Bridge': 'glute-bridge',
  'Dumbbell Glute Bridge': 'glute-bridge',
  'Hip Abduction Machine': 'hip-abduction',
  'Standing Calf Raise': 'standing-calf',
  'Seated Calf Raise': 'seated-calf',
  'Leg Press Calf Raise': 'leg-press-calf',
  'Leg-Press Calf Raise': 'leg-press-calf',
  'Seated + Standing Calf Superset': { parts: ['Seated Calf Raise', 'Standing Calf Raise'] },
  '45° Back Extension': 'back-extension',
  'Weighted 45° Back Extension': 'weighted-back-extension',

  'Machine Chest Press': 'machine-chest-press',
  'Dumbbell Bench Press': 'neutral-db-bench',
  'Flat Dumbbell Press': 'db-bench',
  'Flat Barbell Bench Press': 'barbell-bench',
  'Smith Machine Bench Press': 'smith-bench',
  'Close-Grip Bench Press': 'close-grip-bench',
  'Incline Dumbbell Press': 'incline-db-press',
  'Incline Machine Press': 'incline-machine-press',
  'Incline Barbell Press': 'incline-barbell',
  'Incline Smith Press': 'incline-smith',
  'Pec Deck Fly': 'pec-deck',
  'Cable Chest Fly (Low-to-High)': 'low-high-fly',
  'Cable Crossover (High-to-Low)': 'high-low-fly',
  'Machine Dip': 'machine-dip',
  'Push-Up': 'push-up',

  'Machine Shoulder Press': 'machine-shoulder-press',
  'Seated Dumbbell Shoulder Press': 'seated-db-shoulder-press',
  'Dumbbell Shoulder Press': 'seated-db-shoulder-press',
  'Smith Machine Seated Shoulder Press': 'smith-shoulder-press',
  'Smith Seated Shoulder Press': 'smith-shoulder-press',
  'Seated Barbell Shoulder Press': 'barbell-shoulder-press',
  'Arnold Press': 'arnold-press',
  'Cable Lateral Raise': 'cable-lateral-raise',
  'Dumbbell Lateral Raise': 'db-lateral-raise',
  'Reverse Pec Deck': 'reverse-pec-deck',
  'Cable Rear Delt Fly': 'cable-rear-fly',
  'Face Pull': 'face-pull',
  'Dumbbell Shrug': 'db-shrug',
  'Barbell Shrug': 'barbell-shrug',
  'Smith Machine Shrug': 'smith-shrug',

  'Lat Pulldown': 'lat-pulldown',
  'Heavy Lat Pulldown': 'lat-pulldown',
  'Wide-Grip Lat Pulldown': 'wide-pulldown',
  'Close-Grip Lat Pulldown': 'close-pulldown',
  'Lat Pulldown (Neutral Grip)': 'neutral-pulldown',
  'Neutral-Grip Lat Pulldown': 'neutral-pulldown',
  'Machine High Row': 'high-row',
  'Pull-Up': ['weighted-pull-up', 'assisted-pull-up'],
  'Weighted Pull-Up': 'weighted-pull-up',
  'Assisted Pull-Up Machine': 'assisted-pull-up',
  'Straight-Arm Pulldown': 'straight-arm',
  'Straight-Arm Rope Pulldown': 'straight-arm-rope',
  'Chest-Supported Row': 'chest-row',
  'T-Bar Row': 't-bar-row',
  'Chest-Supported Dumbbell Row': 'chest-db-row',
  'Incline Dumbbell Row': 'chest-db-row',
  'Single-Arm Dumbbell Row': 'single-db-row',
  'Seated Cable Row': 'cable-row',
  'Seated Cable Row (Wide Bar)': 'wide-cable-row',
  'Single-Arm Cable Row': 'single-cable-row',
  'Machine Row': 'machine-row',
  'Machine Row (Wide Grip)': 'machine-row-wide',

  'Cable Curl': 'cable-curl',
  'EZ-Bar Curl': 'ez-curl',
  'Dumbbell Curl': 'db-curl',
  'Hammer Curl': 'hammer-curl',
  'Dumbbell Hammer Curl': 'hammer-curl',
  'Hammer Curl (Rope Cable)': 'rope-hammer-curl',
  'Rope Cable Hammer Curl': 'rope-hammer-curl',
  'Incline Dumbbell Curl': 'incline-db-curl',
  'Preacher Curl': 'preacher-curl',
  'Machine Preacher Curl': 'machine-preacher',
  'Dumbbell Concentration Curl': 'concentration-curl',
  'Reverse Curl': 'ez-reverse-curl',
  "Reverse Curl (EZ-Bar) + Farmer's Carry": { parts: ['Reverse Curl (EZ-Bar)', "Farmer's Carry"] },
  "Farmer's Carry": 'farmers-carry',
  "Farmer's Hold": 'farmers-hold',
  'Plate Pinch Hold': 'plate-pinch',
  'Rope Pushdown': 'rope-pushdown',
  'Rope Triceps Pushdown': 'rope-pushdown',
  'Triceps Rope Pushdown': 'rope-pushdown',
  'Cable Triceps Pushdown (Bar)': ['bar-pushdown', 'vbar-pushdown'],
  'V-Bar Pushdown': 'vbar-pushdown',
  'Single-Arm Cable Pushdown': 'single-pushdown',
  'Overhead Cable Triceps Extension': 'overhead-cable',
  'Overhead Rope Extension': 'overhead-cable',
  'Dumbbell Overhead Extension': 'db-overhead-ext',
  'Dumbbell Kickback': 'db-kickback',
  'Bench Dip': 'bench-dip',

  'Cable Crunch': 'cable-crunch',
  'Ab Crunch Machine': 'ab-machine',
  'Ab Wheel or Cable Crunch': ['ab-wheel', 'cable-crunch'],
  'Hanging Knee Raise': 'hanging-knee',
  'Hanging Leg Raise': 'hanging-leg',
  Plank: 'plank',
}

/** What an English name from a plan file stands for: an id, a list of ids to choose from, or `{ parts }`. */
export function named(english) {
  const found = NAMES[english] ?? NAMES[english.replace(/\s*\([^()]*\)$/, '')]
  if (!found) throw new Error(`Unknown exercise "${english}"`)
  return found
}
