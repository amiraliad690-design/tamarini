// The three plans, copied row by row from the plan files. Nothing here is invented.
//
// One exercise per line:
//   name | alternative | muscle | sets | rest | note
//
// name   the English name in the file. "A1:" and "A2:" in front make a superset: A2 follows A1 without rest.
//        "Name=id" picks another entry of exercises.js than the usual one.
// sets   3x8-10 is three sets of eight to ten. Behind it: H heavy set, s seconds, m metres, step steps,
//        /leg or /hand for each side, MAX as many as possible.
//        At the end of the line: D drop set after the last set, DD two drops, RP rest-pause.
// rest   seconds. 180/120: after the heavy set, then after the others. 120-180: from, to. 0: go on to the next one.
//
// tests/check-plans.py compares this file with the PDF files.

const PUSH = { title: 'يوم البوش', focus: 'صدر + كتف + ترايسبس' }
const PULL = { title: 'يوم البول', focus: 'ظهر + كتف خلفي + باي' }
const LEGS = { title: 'يوم الليق', focus: 'أرجل + بطن' }

export const PLANS = [
  // ------------------------------------------------------------------ front and back
  {
    id: 'front-back',
    name: 'أمامي وخلفي',
    about: 'برنامج أيام الدوام: يوم أمامي ويوم خلفي، أربع أيام بالأسبوع',
    weeks: 6,
    restart: 2, // after week 6 the cycle goes on from week 2
    order: ['front', 'back', 'front', 'back'],
    pattern: [0, 1, 'راحة، ومشي خفيف إذا تبي', 2, 3, 'راحة، ومشي خفيف إذا تبي', 'راحة كاملة'], // places in the order, and rest
    days: {
      front: {
        title: 'يوم الأمامي',
        short: 'أمامي',
        focus: 'الصدر، الكتف الأمامي والجانبي، الباي، مقدمة الفخذ، البطن',
        tip: 'في المجموعة الثقيلة بالهاك سكوات ثبّت مسند الأمان، ووقّف وعندك تكرار واحد. وفي ضغط الدمبل خلّ كفوفك متقابلة ورسغك مستقيم فوق كوعك.',
      },
      back: {
        title: 'يوم الخلفي',
        short: 'خلفي',
        focus: 'الظهر، الكتف الخلفي، التراي، المؤخرة، خلف الفخذ، السمانة',
        tip: 'في رفع الحوض بالبار حط مخدة على حوضك، والسحب العالي دايماً لقدام صدرك. وفي التجديف خلّ صدرك على المسند عشان ترتاح أسفل ظهرك.',
      },
    },
    blocks: [{ from: 1, to: 6, days: {
      front: `
Hack Squat | Leg Press | مقدمة الفخذ والمؤخرة | 1x6-8H + 3x8-10 | 120-180
Machine Chest Press | Dumbbell Bench Press | الصدر، مع الكتف الأمامي والتراي | 1x6-8H + 2x8-10 | 120-180
Incline Dumbbell Press | Incline Machine Press | أعلى الصدر والكتف الأمامي | 3x8-12 | 120
Leg Extension | Smith Machine Squat | مقدمة الفخذ | 3x12-15 D | 90
Machine Shoulder Press | Seated Dumbbell Shoulder Press=neutral-db-shoulder-press | الكتف الأمامي | 2x8-12 | 120
A1: Cable Lateral Raise | Dumbbell Lateral Raise | الكتف الجانبي | 3x12-20 D | 0
A2: Cable Curl | Hammer Curl | الباي | 3x10-12 | 90
Cable Crunch | Ab Crunch Machine | البطن | 3x10-15 | 60`,
      back: `
Hip Thrust | Glute Bridge | المؤخرة | 1x6-8H + 3x8-12 | 120-180
Seated Leg Curl | Lying Leg Curl | خلف الفخذ | 4x8-12 D | 90-120
Lat Pulldown | Machine High Row | اللاتس، عرض الظهر | 1x6-8H + 3x8-10 | 120-180
Chest-Supported Row | Incline Dumbbell Row | وسط الظهر | 3x8-12 | 120
A1: Rope Pushdown | Dumbbell Kickback | التراي | 3x10-15 | 0
A2: Reverse Pec Deck | Face Pull | الكتف الخلفي | 3x12-20 D | 90
Standing Calf Raise | Leg Press Calf Raise | السمانة | 4x10-15 D | 60`,
    } }],
    phases: [
      { from: 1, to: 1, name: 'تأسيس', about: 'دوّر الأوزان المناسبة لكل تمرين. وقّف وعندك 2 إلى 3 تكرارات، وبدون دروب ست.', drops: false },
      { from: 2, to: 5, name: 'ضغط', about: 'البرنامج كامل: المجموعة الثقيلة وعندك تكرار واحد، والدروب ست بآخر مجموعة. حاول تزيد تكرار أو وزن كل أسبوع.' },
      { from: 6, to: 6, name: 'تخفيف', about: 'نص عدد المجموعات بنفس الأوزان، وبدون دروب ست. جسمك يتعافى ويرجع أقوى.', drops: false, half: true, light: true },
    ],
    drop: 'لين ما تقدر تسوي تكرار نظيف زيادة، وعلى طول نزّل الوزن حوالي الربع بدون راحة وكمّل لين تقرب من الفشل.',
    noDrops: ['db-lateral-raise', 'smith-squat'], // no drop sets with dumbbells or a bar
    raise: { leg: 2.5, other: 2.5, db: 1 },
    warmup: [
      'خمس دقائق مشي سريع أو دراجة.',
      'أول تمرين بالجلسة: مجموعتين خفيفة قبل الشغل، الأولى بنص الوزن 10 تكرارات، والثانية بثلاثة أرباعه 5 تكرارات.',
      'باقي التمارين: مجموعة خفيفة وحدة إذا احتجت.',
    ],
    rules: [
      ['القواعد', [
        'إذا الدوام ما يسمح بهالترتيب: أي أربعة أيام بالأسبوع، أمامي ثم خلفي، بس لا تتمرن ثلاث أيام ورا بعض.',
        'إذا فاتتك جلسة: لا تتخطاها، سوّها أول يوم تقدر وكمّل الترتيب.',
        'بداية كل فترة دوام: تبدأها دايماً بيوم الأمامي.',
        'نفس التمارين كل مرة: حاول تزيد تكرار أو وزن من مرة للثانية.',
        'البديل: استخدمه إذا الجهاز مشغول أو مو موجود.',
        'إذا وقتك ضيق: سوّ أول 4 تمارين كاملة، واحذف مجموعة وحدة من كل تمرين بعدها. تختصر الجلسة لحوالي 50 دقيقة.',
        'الأسابيع تنحسب على أسابيع الدوام اللي تمشي فيها على هالبرنامج. إذا رجعت للمدرب، كمّل العد من وين وقفت.',
      ]],
      ['المجموعة الثقيلة ثم الأخف', [
        'بعد الإحماء، سوّ مجموعة وحدة ثقيلة من 6 إلى 8 تكرارات، ووقّف وعندك تكرار واحد بس.',
        'نزّل الوزن حوالي 10% وكمّل باقي المجموعات.',
        'لما توصل 8 تكرارات بالمجموعة الثقيلة بحركة نظيفة، زِد الوزن المرة الجاية.',
      ]],
      ['السوبرست', [
        'سوّ مجموعة من التمرين أ، وروح على طول للتمرين ب وسوّ مجموعته. التنقل بين الجهازين 10 إلى 20 ثانية بس.',
        'بعدها ارتاح 90 ثانية، وكرر لين تخلص 3 جولات.',
        'إذا الجهازين بعيدين أو الجيم زحمة: كل تمرين لحاله مع راحة 60 إلى 90 ثانية.',
      ]],
      ['الدروب ست', [
        'كمّل آخر مجموعة لين ما تقدر تسوي تكرار نظيف زيادة.',
        'على طول نزّل الوزن حوالي الربع، بدون راحة، وكمّل لين تقرب من الفشل.',
        'لا تسويه في تمارين الدمبل أو البار.',
      ]],
      ['زيادة الوزن', [
        'لما تكمّل أعلى رقم في المدى بكل المجموعات، زِد أصغر وزن متاح: 2.5 كغ بالأجهزة والبار، ومن 1 إلى 2 كغ بالدمبل.',
        'بعد الزيادة ارجع لأقل رقم في المدى وابدأ تطلع من جديد.',
        'إذا نزل أداؤك جلستين ورا بعض أو المفاصل توجعك: سوّ أسبوع التخفيف على طول، ولا تنتظر الأسبوع 6.',
        'إذا انقطعت أكثر من 10 أيام: أول أسبوع خفّف حوالي 10% من آخر أوزانك.',
        'ألم حاد، أو ألم يكمل لليوم الثاني: بدّل للبديل وخفّف الوزن.',
      ]],
    ],
  },

  // ------------------------------------------------------------------ push, pull, legs
  {
    id: 'push-pull-legs',
    name: 'بوش بول ليق',
    about: 'أربع أسابيع مختلفة، ست أيام بالأسبوع والجمعة راحة',
    weeks: 4,
    restart: 1,
    order: ['push', 'pull', 'legs', 'push', 'pull', 'legs'],
    week: { 6: 0, 0: 1, 1: 2, 2: 3, 3: 4, 4: 5 }, // day of the week (0 Sunday) → place in the order
    rest: { 5: 'استشفاء كامل، ومشي خفيف اختياري' },
    days: { push: { ...PUSH, short: 'بوش' }, pull: { ...PULL, short: 'بول' }, legs: { ...LEGS, short: 'ليق' } },
    blocks: [
      { from: 1, to: 1, days: {
        push: `
Incline Dumbbell Press | | صدر علوي | 4x8-10 | 90 | انزل ببطء 3 ثواني، لا تصطدم الدمبل ببعض فوق
Machine Chest Press | | صدر | 3x10-12 | 75 | اضغط لوح الكتف بالمسند طوال المجموعة
Seated Dumbbell Shoulder Press | | كتف أمامي | 4x8-10 | 90 | لا تنزل الكوع تحت مستوى الكتف بكثير
Cable Lateral Raise | | كتف جانبي | 3x12-15 | 60 | ارفع بالكوع مش بالكف، وزن خفيف وتحكم كامل
Pec Deck Fly | | صدر (عزل) | 3x12-15 | 60 | اعصر الصدر ثانية كاملة عند الإغلاق
Rope Triceps Pushdown | | ترايسبس | 4x10-12 | 60 | افصل طرفي الحبل تحت وثبّت الكوع
Overhead Cable Triceps Extension | | ترايسبس (رأس طويل) | 3x12 | 60 | مدّ كامل فوق الرأس بدون تقويس الظهر`,
        pull: `
Wide-Grip Lat Pulldown | | ظهر (عرض) | 4x8-10 | 90 | اسحب للصدر العلوي، لا ترجع للخلف بجسمك
Seated Cable Row | | ظهر (سُمك) | 4x10-12 | 90 | صدر مرفوع، اسحب الكوع لجنبك مش لفوق
Chest-Supported Dumbbell Row | | ظهر وسط | 3x10 | 75 | المسند يحمي ظهرك السفلي، بديل آمن للتجديف المنحني
Straight-Arm Pulldown | | لاتس (عزل) | 3x12-15 | 60 | ذراع شبه مستقيمة، حس بالشد في اللاتس
Face Pull | | كتف خلفي + كفة مدورة | 3x15 | 60 | اسحب الحبل لمستوى الوجه وافتح، أهم تمرين لصحة الكتف
Dumbbell Hammer Curl | | باي + ساعد | 3x10-12 | 60 | بدون مرجحة، الكوع ثابت
EZ-Bar Curl | | باي | 3x10 | 60 | البار المعقوف أريح للرسغ من المستقيم`,
        legs: `
Leg Press | | فخذ أمامي + مؤخرة | 4x10-12 | 120 | لا تنزل لدرجة يرتفع فيها أسفل ظهرك عن المسند
Goblet Squat | | فخذ + كور | 3x10 | 90 | دمبل على الصدر، انزل بعمق مريح وظهر مستقيم
Seated Leg Curl | | فخذ خلفي | 4x10-12 | 75 | البديل الآمن للديدلفت لاستهداف الخلفي
Leg Extension | | فخذ أمامي (عزل) | 3x12-15 | 60 | ثبّت ثانية فوق واعصر الكواد
Hip Thrust (Machine or Barbell) | | مؤخرة | 3x10 | 90 | ادفع بالكعب واعصر فوق ثانيتين، ذقنك للداخل
Standing Calf Raise | | سمانة | 4x12-15 | 45 | نزول كامل بتمدد، صعود كامل مع ثبات فوق
Plank | | كور | 3x45s | 45 | جسم خط مستقيم، اعصر البطن والمؤخرة`,
      } },
      { from: 2, to: 2, days: {
        push: `
Flat Barbell Bench Press | | صدر | 4x5-6 | 150 | لازم أحد يسندك أو مسند أمان، قوس خفيف طبيعي بالظهر
Smith Machine Seated Shoulder Press | | كتف | 4x6-8 | 120 | أمام الوجه دائماً، ممنوع خلف الرقبة نهائياً
Incline Dumbbell Press | | صدر علوي | 3x8 | 90 | ميلان 30 درجة كافي
Machine Dip | | صدر سفلي + ترايسبس | 3x8-10 | 90 | جهاز الديبس أأمن من المتوازي الحر على الكتف
Dumbbell Lateral Raise | | كتف جانبي | 4x12 | 60 | آخر مجموعة: نصف تكرارات إضافية بوزن أخف
Close-Grip Bench Press | | ترايسبس + صدر | 3x8 | 90 | قبضة بعرض الكتف، الكوع قريب من الجسم`,
        pull: `
Pull-Up (Weighted or Assisted) | | ظهر | 4x6-8 | 120 | إذا صعب استخدم جهاز المساعدة، النزول بتحكم
T-Bar Row (Chest Supported) | | ظهر (سُمك) | 4x6-8 | 120 | بمسند الصدر فقط، يحمي أسفل الظهر
Single-Arm Dumbbell Row | | ظهر | 3x8-10 | 75 | ركبة ويد على البنش، ظهر مسطح كالطاولة
Cable Rear Delt Fly | | كتف خلفي | 3x15 | 60 | وزن خفيف، افتح للخلف بتحكم
Preacher Curl | | باي | 4x8 | 75 | المسند يمنع الغش، لا تفرد الذراع 100% تحت
Cable Curl | | باي | 3x12 | 60 | توتر مستمر، لا ترتاح في أي نقطة
Dumbbell Shrug | | ترابيس | 3x12 | 60 | ارفع الكتف لفوق مباشرة، بدون تدوير`,
        legs: `
Hack Squat | | فخذ أمامي | 4x6-8 | 150 | ظهر ملتصق بالمسند، نزول لعمق مريح
Bulgarian Split Squat | | فخذ + مؤخرة | 3x8/leg | 90 | دمبل باليدين، الركبة الأمامية باتجاه أصابع القدم
Lying Leg Curl | | فخذ خلفي | 4x8-10 | 75 | اطبع الحوض على الجهاز، لا ترفعه
Hip Abduction Machine | | مؤخرة جانبية | 3x15 | 45 | ميل خفيف للأمام يزيد التفعيل
Seated Calf Raise | | سمانة (سولياس) | 4x15 | 45 | ثانيتين تمدد تحت في كل تكرار
Cable Crunch | | بطن | 3x15 | 60 | لُف الجذع لتحت، الحركة من البطن مش الذراعين`,
      } },
      { from: 3, to: 3, days: {
        push: `
A1: Incline Machine Press | | صدر علوي | 4x10 | 0 | مباشرة بعدها التمرين التالي بدون راحة
A2: Cable Chest Fly (Low-to-High) | | صدر علوي (عزل) | 4x12 | 90 | من تحت لفوق، اعصر عند الالتقاء
B1: Arnold Press (Seated) | | كتف كامل | 3x10 | 0 | دوران خفيف ومريح، بدون وزن ثقيل
B2: Dumbbell Lateral Raise | | كتف جانبي | 3x15 | 90 | خفيف جداً بعد الضغط، بيحرق وهذا المطلوب
C1: Cable Triceps Pushdown (Bar) | | ترايسبس | 3x12 | 0 | بار مستقيم أو سبعة
C2: Dumbbell Overhead Extension | | ترايسبس (رأس طويل) | 3x12 | 90 | دمبل واحد بكلتا اليدين خلف الرأس
Push-Up (Finisher) | | صدر (ختامي) | 2xMAX | 60 | حتى الفشل بأداء نظيف`,
        pull: `
A1: Close-Grip Lat Pulldown | | لاتس | 4x10 | 0 | قبضة سبعة ضيقة، اسحب لأعلى الصدر
A2: Straight-Arm Rope Pulldown | | لاتس (عزل) | 4x12 | 90 | نفس العضلة مباشرة، احتراق قوي
B1: Machine Row (Wide Grip) | | ظهر وسط | 4x10 | 0 | افتح الصدر واسحب الكوع للخارج
B2: Face Pull | | كتف خلفي | 4x15 | 90 | لا تستعجل، هذا استثمار في صحة كتفك
C1: Incline Dumbbell Curl | | باي (تمدد) | 3x10 | 0 | على بنش مائل، الذراع تتدلى للخلف
C2: Hammer Curl (Rope Cable) | | باي + ساعد | 3x12 | 90 | بحبل الكيبل، اعصر فوق
Reverse Pec Deck | | كتف خلفي | 2x15 | 60 | ختامي خفيف`,
        legs: `
A1: Leg Press (Feet High & Wide) | | خلفي + مؤخرة | 4x12 | 0 | قدم عالية وواسعة تنقل التركيز للخلفية
A2: Leg Extension | | فخذ أمامي | 4x15 | 120 | مباشرة بعد الضغط، الرجل بتصارخ
Smith Machine Squat | | فخذ | 3x10 | 120 | قدم خطوة صغيرة للأمام، البار يتحرك بأمان على السكة
B1: Seated Leg Curl | | فخذ خلفي | 3x12 | 0
B2: Walking Lunge (Dumbbells) | | فخذ + مؤخرة | 3x10step/leg | 120 | خطوات متوسطة، جذع مستقيم
Standing Calf Raise | | سمانة | 4x15 | 45 | آخر مجموعة دروب ست: نزّل الوزن نصفين
Hanging Knee Raise | | بطن سفلي | 3x12 | 60 | ارفع الركب ببطء، لا تتأرجح`,
      } },
      { from: 4, to: 4, days: {
        push: `
Machine Chest Press | | صدر | 3x12-15 D | 75 | آخر مجموعة: عند الفشل نزّل الوزن 30% وكمّل
Cable Crossover (High-to-Low) | | صدر سفلي | 3x15 | 60 | تقاطع خفيف عند الالتقاء
Dumbbell Shoulder Press | | كتف | 3x12 | 75 | وزن معتدل، تحكم كامل
Cable Lateral Raise (Rest-Pause) | | كتف جانبي | 3x12 RP | 75 | بعد الـ 12 ارتاح 10 ثواني وكمّل حتى الفشل
Pec Deck Fly | | صدر (عزل) | 3x15-20 | 60 | خفيف، ركّز على العصرة
Triceps Rope Pushdown (Drop Set) | | ترايسبس | 3x15 D | 60 | نزّل الوزن مرتين في آخر مجموعة
Bench Dip (Feet on Floor) | | ترايسبس (ختامي) | 2xMAX | 60 | قدم على الأرض مش مرفوعة، أأمن للكتف`,
        pull: `
Lat Pulldown (Neutral Grip) | | لاتس | 3x12-15 | 75 | قبضة متوازية أريح للكتف
Seated Cable Row (Wide Bar) | | ظهر وسط | 3x12 D | 75
Single-Arm Cable Row | | ظهر | 3x12/hand | 60 | لفّة خفيفة بالجذع مع كل سحبة تمدد اللاتس
Face Pull | | كتف خلفي | 4x20 | 45 | أسبوع الضخ يعني تكرارات عالية هنا
Cable Curl (21s) | | باي | 3x21 | 75 | 7 نصف سفلي + 7 نصف علوي + 7 كاملة
Dumbbell Concentration Curl | | باي (ذروة) | 3x12/hand | 60 | كوعك على فخذك، عصرة قوية فوق
Reverse Curl (EZ-Bar) | | ساعد | 2x15 | 45 | قبضة عكسية، وزن خفيف`,
        legs: `
Leg Press (Drop Set) | | فخذ | 3x15 DD | 120 | آخر مجموعة: نزّل صحن من كل جهة مرتين
Goblet Squat (Tempo 3-1-1) | | فخذ | 3x12 | 90 | 3 ثواني نزول، ثانية ثبات تحت، صعود
Seated Leg Curl (Rest-Pause) | | فخذ خلفي | 3x12 RP | 75
45° Back Extension (Bodyweight) | | خلفي + مؤخرة | 3x15 | 60 | بوزن الجسم فقط، اعصر المؤخرة فوق، بديل آمن تماماً
Hip Thrust | | مؤخرة | 3x15 | 75 | وزن أخف من أسبوع القوة وعصرة أطول
Seated + Standing Calf Superset | | سمانة | 3x12 & 3x12 | 60 | بدون راحة بين الجالس والواقف
Ab Wheel or Cable Crunch | | بطن | 3x12 | 60 | إذا العجلة صعبة استخدم الكيبل`,
      } },
    ],
    phases: [
      { from: 1, to: 1, name: 'بناء الأساس', about: 'تركيز على الدمبل والأجهزة، إتقان الأداء، تكرارات متوسطة. الشدة 7 إلى 8 من 10.' },
      { from: 2, to: 2, name: 'قوة', about: 'أوزان أثقل وتكرارات أقل، مركّبات في البداية وراحة أطول. الشدة 8 من 10.' },
      { from: 3, to: 3, name: 'تضخيم بالسوبرست', about: 'تمرينان متتاليان بدون راحة ثم راحة. حجم عالي وضخ دم قوي.' },
      { from: 4, to: 4, name: 'ضخ وتقنيات شدة', about: 'تكرارات أعلى (12 إلى 20) مع الدروب ست والتوقف القصير، ثم تعيد الدورة من الأسبوع الأول بأوزان أعلى.' },
    ],
    raise: { leg: 5, other: 2.5 },
    warmup: [
      '5 دقائق كارديو خفيف وتحريك مفاصل.',
      'أول تمرين: مجموعتين إحماء، 50% ثم 75% من وزن الشغل، قبل المجموعات المحسوبة.',
    ],
    rules: [
      ['كيف تستخدم البرنامج', [
        'الدورة 4 أسابيع، وكل أسبوع مختلف عن اللي قبله. بعد الأسبوع الرابع ترجع للأول بأوزان أعلى.',
        'الشدة 7 إلى 8 من 10 يعني توقف وعندك 2 إلى 3 تكرارات باقية، إلا ما ذُكر فيه حتى الفشل.',
        'إذا وصلت أعلى رقم في نطاق التكرارات بأداء نظيف في كل المجموعات، زِد 2.5 كجم للعلوي أو 5 كجم للأرجل الجلسة الجاية.',
        'إذا فاتك يوم، لا تعوضه بدمج جلستين. كمّل الترتيب من مكانه وخلّ الجمعة راحة دائماً.',
        'الكارديو: 10 إلى 15 دقيقة مشي مائل بعد التمرين أو أيام الراحة.',
      ]],
      ['السلامة', [
        'أي ألم حاد أو مفاجئ: أوقف التمرين فوراً وبدّله بتمرين آلة يستهدف نفس العضلة.',
        'الأداء الصحيح قبل الوزن دائماً.',
        'كل 8 إلى 12 أسبوع خذ أسبوع تخفيف: نفس التمارين بنصف المجموعات و60% من الأوزان.',
      ]],
    ],
  },

  // ------------------------------------------------------------------ the year
  {
    id: 'year',
    name: 'خطة السنة',
    about: '52 أسبوع بثلاث مراحل، خمس جلسات بالأسبوع',
    weeks: 52,
    start: '2026-09-05', // week 1 is by date, not by what is logged
    order: ['push', 'pull', 'legs', 'upper', 'lower'],
    week: { 6: 0, 0: 1, 1: 2, 3: 3, 4: 4 },
    rest: { 2: 'استشفاء، ومشي خفيف اختياري', 5: 'راحة كاملة' },
    days: {
      push: { ...PUSH, short: 'بوش' },
      pull: { ...PULL, short: 'بول', focus: 'ظهر + ترابيس + باي' },
      legs: { ...LEGS, short: 'ليق' },
      upper: { title: 'يوم العلوي', short: 'علوي', focus: 'صدر + ظهر + كتف + ذراع (سوبرست)' },
      lower: { title: 'يوم السفلي', short: 'سفلي', focus: 'أرجل + سواعد + بطن' },
    },
    blocks: [
      { from: 1, to: 16, days: {
        push: `
Flat Barbell Bench Press | Smith Machine Bench Press | صدر | 1x5-6H + 3x6-8 | 180/120 | التوب سيت بعد إحماءين، وأحد يسندك أو مساند أمان
Seated Dumbbell Shoulder Press | Smith Seated Shoulder Press | كتف | 4x6-8 | 120 | أمام الوجه دائماً
Incline Dumbbell Press | Incline Machine Press | صدر علوي | 3x8-10 | 90 | ميلان 30 درجة
Machine Dip (Weighted) | Close-Grip Bench Press | صدر سفلي + ترايسبس | 3x8-10 | 90 | جهاز الديبس أأمن من المتوازي الحر
Cable Lateral Raise | Dumbbell Lateral Raise | كتف جانبي | 4x12-15 | 60 | ارفع بالكوع
Rope Pushdown | V-Bar Pushdown | ترايسبس | 4x8-10 | 75 | الحبل أرحم على المعصم والكوع`,
        pull: `
Weighted Pull-Up | Heavy Lat Pulldown | ظهر (عرض) | 1x5-6H + 3x6-8 | 180/120 | ما وصلت 6 بوزنك؟ اشتغل بوزن الجسم لين توصل
T-Bar Row (Chest Supported) | Seated Cable Row (Heavy) | ظهر (سُمك) | 4x6-8 | 120 | بمسند الصدر فقط
Single-Arm Dumbbell Row | Machine Row | ظهر وسط | 3x8-10 | 90 | ركبة ويد على البنش
Dumbbell Shrug (Heavy) | Smith Machine Shrug | ترابيس | 3x10-12 | 75 | فوق مباشرة بدون تدوير
Face Pull | Reverse Pec Deck | كتف خلفي + كفة مدورة | 4x15 | 60 | ثابت طول السنة، تأمين الكتف
EZ-Bar Curl | Dumbbell Curl | باي | 3x8-10 | 60 | البار المعقوف أريح للمعصم
Hammer Curl | Rope Cable Hammer Curl | باي + ساعد | 3x10-12 | 60`,
        legs: `
Hack Squat | Smith Machine Squat | فخذ أمامي | 1x6-8H + 3x8-10 | 180/120 | نفس العمق كل تكرار عشان القياس يصدق
Barbell Hip Thrust | Smith Machine Hip Thrust | مؤخرة | 4x8-10 | 90 | إسفنجة على الحوض، حمّل بجرأة
Bulgarian Split Squat | Dumbbell Walking Lunge | فخذ + مؤخرة | 3x8-10/leg | 90
Lying Leg Curl | Seated Leg Curl | فخذ خلفي | 4x8-10 | 75 | بديل الديدلفت الآمن
Leg Extension | Goblet Squat (تكرارات عالية) | فخذ أمامي (عزل) | 3x10-12 | 60 | ثبات ثانية فوق
Standing Calf Raise | Leg-Press Calf Raise | سمانة | 4x10-12 | 45
Cable Crunch | Hanging Knee Raise | بطن | 3x12-15 | 60`,
        upper: `
A1: Incline Barbell Press | Incline Smith Press | صدر علوي | 4x8-10 | 0 | سوبرست متعاكس: صدر ثم ظهر مباشرة
A2: Chest-Supported Dumbbell Row | Seated Cable Row | ظهر وسط | 4x8-10 | 90
B1: Flat Dumbbell Press | Machine Chest Press | صدر | 3x10-12 | 0
B2: Neutral-Grip Lat Pulldown | Assisted Pull-Up Machine | لاتس | 3x10-12 | 90
Dumbbell Lateral Raise | Cable Lateral Raise | كتف جانبي | 3x12-15 | 60
C1: Incline Dumbbell Curl | Preacher Curl | باي (تمدد) | 3x10-12 | 0
C2: Single-Arm Cable Pushdown | Rope Pushdown | ترايسبس | 3x10-12 | 60 | ذراع كامل بسوبرست، رتم عالي`,
        lower: `
Leg Press | Smith Machine Squat | فخذ + مؤخرة | 1x8-10H + 3x10-12 | 150/120 | لا ينرفع أسفل ظهرك عن المسند
Seated Leg Curl | Lying Leg Curl | فخذ خلفي | 4x10-12 | 75
Dumbbell Step-Up | Reverse Lunge | فخذ + مؤخرة | 3x10/leg | 75 | درجة بارتفاع الركبة، اصعد بالكعب
45° Back Extension (Bodyweight) | Dumbbell Glute Bridge | خلفي + مؤخرة | 3x12-15 | 60 | وزن الجسم فقط بهذي المرحلة
Seated Calf Raise | Standing Calf Raise | سمانة | 4x12-15 | 45
Reverse Curl (EZ-Bar, Light) | Farmer's Hold (Dumbbells) | سواعد | 3x12-15 | 45 | خفيف جداً، تقوية الساعد تحمي معصمك مع الوقت
Hanging Leg Raise | Cable Crunch | بطن | 3x10-12 | 60`,
      } },
      { from: 17, to: 32, days: {
        push: `
Flat Barbell Bench Press | Smith Machine Bench Press | صدر | 1x4-6H + 3x6-8 | 180/120 | توب سيت أثقل
Seated Barbell Shoulder Press | Smith Seated Shoulder Press | كتف | 4x5-7 | 150 | بار حر جالس أمام الوجه، نقلة من المرحلة الأولى
Incline Barbell Press | Incline Dumbbell Press | صدر علوي | 3x6-8 | 120
Machine Dip (Weighted) | Close-Grip Bench Press | صدر سفلي + ترايسبس | 3x6-8 | 90 | زد وزن الجهاز
Dumbbell Lateral Raise | Cable Lateral Raise | كتف جانبي | 4x12-15 D | 60 | تقنية المرحلة: دروب ست على آخر مجموعة
Overhead Rope Extension | Single-Arm Cable Pushdown | ترايسبس (رأس طويل) | 3x10-12 | 60 | إذا الكوع بخير، وإلا البديل`,
        pull: `
Weighted Pull-Up | Heavy Lat Pulldown | ظهر (عرض) | 1x4-6H + 3x6-8 | 180/120
T-Bar Row (Chest Supported) | Machine Row (Heavy) | ظهر (سُمك) | 4x5-7 | 150
Seated Cable Row (Wide Bar) | Chest-Supported Dumbbell Row | ظهر وسط | 3x8-10 | 90 | تنويع الزاوية عن المرحلة الأولى
Barbell Shrug | Dumbbell Shrug (Heavy) | ترابيس | 3x8-10 | 90 | البار يسمح بحمل أكبر
Face Pull | Reverse Pec Deck | كتف خلفي + كفة مدورة | 4x15 | 60 | ثابت
Preacher Curl (EZ-Bar) | Machine Preacher Curl | باي | 3x6-8 | 90
Incline Dumbbell Curl | Hammer Curl | باي (تمدد) | 3x8-10 | 60`,
        legs: `
Hack Squat | Smith Machine Squat | فخذ أمامي | 1x5-7H + 3x6-8 | 180/120
Barbell Hip Thrust | Smith Machine Hip Thrust | مؤخرة | 4x6-8 | 120 | نطاق أثقل
Bulgarian Split Squat (Heavy) | Dumbbell Walking Lunge | فخذ + مؤخرة | 3x6-8/leg | 90
Lying Leg Curl | Seated Leg Curl | فخذ خلفي | 4x8-10 | 75
Weighted 45° Back Extension | Seated Leg Curl (مجموعات إضافية) | خلفي + مؤخرة | 3x10-12 | 75 | احضن صحن 5 إلى 10 كجم، خفيف ومدروس
Standing Calf Raise (Heavy) | Leg-Press Calf Raise | سمانة | 4x8-10 | 60
Hanging Leg Raise | Cable Crunch (Heavy) | بطن | 3x10-12 | 60`,
        upper: `
A1: Flat Dumbbell Press (Heavy) | Machine Chest Press | صدر | 4x6-8 | 0 | سوبرست متعاكس أثقل
A2: Neutral-Grip Lat Pulldown (Heavy) | Assisted Pull-Up Machine | لاتس | 4x6-8 | 120
B1: Incline Smith Press | Incline Machine Press | صدر علوي | 3x8-10 | 0
B2: Chest-Supported Dumbbell Row | Seated Cable Row | ظهر وسط | 3x8-10 | 90
Smith Seated Shoulder Press | Seated Dumbbell Shoulder Press | كتف | 3x6-8 | 90 | ضغط كتف ثاني بالأسبوع، الكتف يتحمل
C1: Preacher Curl (EZ-Bar) | EZ-Bar Curl | باي | 3x8-10 | 0
C2: Rope Pushdown | V-Bar Pushdown | ترايسبس | 3x8-10 | 60`,
        lower: `
Leg Press | Smith Machine Squat | فخذ + مؤخرة | 1x6-8H + 3x8-10 | 150/120 | أثقل من المرحلة الأولى
Seated Leg Curl (Rest-Pause) | Lying Leg Curl | فخذ خلفي | 3x10 RP | 75 | تقنية المرحلة
Dumbbell Walking Lunge (Heavy) | Dumbbell Step-Up | فخذ + مؤخرة | 3x8step/leg | 90
Weighted 45° Back Extension | Dumbbell Glute Bridge | خلفي + مؤخرة | 3x10-12 | 60 | صحن على الصدر
Seated Calf Raise (Heavy) | Leg-Press Calf Raise | سمانة | 4x10-12 | 45
Reverse Curl (EZ-Bar) + Farmer's Carry | Plate Pinch Hold | سواعد + قبضة | 3x12 & 3x30m | 45 | قبضة أقوى يعني أرقام أعلى بالسحب
Cable Crunch (Heavy) | Hanging Leg Raise | بطن | 3x10-12 | 60`,
      } },
      { from: 33, to: 49, days: {
        push: `
Flat Barbell Bench Press | Smith Machine Bench Press | صدر | 1x3-5H + 3x5-7 | 210/150 | آخر مجموعة مساندة: توقف ثانية على الصدر
Seated Barbell Shoulder Press | Smith Seated Shoulder Press | كتف | 4x4-6 | 180 | أثقل نطاق بالسنة
Incline Barbell Press | Incline Dumbbell Press | صدر علوي | 3x5-7 | 120
Machine Dip (Weighted) | Close-Grip Bench Press | صدر سفلي + ترايسبس | 3x5-7 | 120
A1: Cable Lateral Raise | Dumbbell Lateral Raise | كتف جانبي | 3x12-15 | 0 | سوبرست غير متنافس، رتم عالي
A2: Rope Pushdown | Single-Arm Cable Pushdown | ترايسبس | 3x10-12 | 75`,
        pull: `
Weighted Pull-Up | Heavy Lat Pulldown | ظهر (عرض) | 1x3-5H + 3x5-7 | 210/150 | أثقل حزام بالسنة
T-Bar Row (Chest Supported) | Machine Row (Heavy) | ظهر (سُمك) | 4x4-6 | 180
Single-Arm Dumbbell Row | Seated Cable Row (Heavy) | ظهر وسط | 3x5-7 | 90
Barbell Shrug | Dumbbell Shrug (Heavy) | ترابيس | 3x6-8 | 90
A1: Face Pull | Reverse Pec Deck | كتف خلفي | 3x15 | 0
A2: Preacher Curl (EZ-Bar) | Machine Preacher Curl | باي | 3x6-8 | 90 | كتف خلفي وباي غير متنافسين
Incline Dumbbell Curl | Hammer Curl | باي (تمدد) | 2x8-10 | 60 | ختامي`,
        legs: `
Hack Squat | Smith Machine Squat | فخذ أمامي | 1x4-6H + 3x5-7 | 210/150 | بطء بالنزول، انفجار بالصعود
Barbell Hip Thrust | Smith Machine Hip Thrust | مؤخرة | 4x5-7 | 150
Bulgarian Split Squat (Heavy) | Dumbbell Walking Lunge | فخذ + مؤخرة | 3x5-7/leg | 90
Lying Leg Curl | Seated Leg Curl | فخذ خلفي | 4x6-8 | 90
Weighted 45° Back Extension | Seated Leg Curl (مجموعات إضافية) | خلفي + مؤخرة | 3x8-10 | 75
A1: Standing Calf Raise (Heavy) | Leg-Press Calf Raise | سمانة | 3x8-10 | 0
A2: Hanging Leg Raise | Cable Crunch (Heavy) | بطن | 3x10-12 | 75 | سوبرست ختامي`,
        upper: `
A1: Incline Barbell Press | Incline Smith Press | صدر علوي | 4x6-8 | 0 | 4 سوبرستات، أكثف جلسة بالسنة
A2: T-Bar Row (Chest Supported) | Machine Row | ظهر (سُمك) | 4x6-8 | 120
B1: Flat Dumbbell Press | Machine Chest Press | صدر | 3x8-10 | 0
B2: Neutral-Grip Lat Pulldown | Assisted Pull-Up Machine | لاتس | 3x8-10 | 90
C1: Dumbbell Lateral Raise | Cable Lateral Raise | كتف جانبي | 3x12-15 | 0
C2: Reverse Pec Deck | Face Pull | كتف خلفي | 3x15 | 75
D1: EZ-Bar Curl | Dumbbell Curl | باي | 3x8-10 | 0
D2: Rope Pushdown | V-Bar Pushdown | ترايسبس | 3x10-12 | 60`,
        lower: `
Leg Press | Smith Machine Squat | فخذ + مؤخرة | 1x5-7H + 3x6-8 | 180/120
Seated Leg Curl | Lying Leg Curl | فخذ خلفي | 4x8-10 | 75
Reverse Lunge (Heavy) | Dumbbell Step-Up | فخذ + مؤخرة | 3x6-8/leg | 90
Weighted 45° Back Extension | Dumbbell Glute Bridge | خلفي + مؤخرة | 3x8-10 | 60
A1: Seated Calf Raise (Heavy) | Leg-Press Calf Raise | سمانة | 3x10-12 | 0
A2: Hanging Leg Raise | Cable Crunch (Heavy) | بطن | 3x10-12 | 60
Reverse Curl (EZ-Bar) + Farmer's Carry | Plate Pinch Hold | سواعد + قبضة | 3x12 & 3x40m | 45`,
      } },
    ],
    phases: [
      { from: 1, to: 16, name: 'المرحلة الأولى: القوة والحجم', about: 'توب سيت 5 إلى 8 على الرئيسية ومساندة 6 إلى 12. الشدة 7 إلى 8 من 10.' },
      { from: 17, to: 32, name: 'المرحلة الثانية: القوة المتقدمة', about: 'بار حر أكثر، نطاقات 4 إلى 8، ودروب ست وتوقف قصير. الشدة 8 من 10.' },
      { from: 33, to: 48, name: 'المرحلة الثالثة: الذروة والكثافة', about: 'توب سيت 3 إلى 5، توقف على الصدر، وسوبرستات غير متنافسة. الشدة 8 إلى 9 من 10.' },
      { from: 49, to: 49, name: 'أسبوع الاختبار الختامي', about: 'بعد إحماء كامل، أقصى عدد تكرارات بوزن نهاية المرحلة الثالثة في البنش والعقلة الموزونة والهاك سكوات، وقارن بأرقام الأسبوع الأول.', notice: true },
      { from: 50, to: 51, name: 'دورة انتقالية خفيفة', about: 'تمارين المرحلة الأولى بـ 70% من الأوزان، بدون توب سيت. الشدة 6 من 10.', use: 1, light: 70, top: false },
      { from: 52, to: 52, name: 'راحة كاملة من الحديد', about: 'مشي وسباحة فقط. بعدها تبدأ سنة جديدة بنفس الهيكل وأوزان بداية أعلى.', rest: true },
    ],
    light: {
      weeks: [8, 16, 24, 32, 40, 48],
      name: 'أسبوع تخفيف',
      about: 'نصف المجموعات و60% من الأوزان. واختبر أقصى عدد تكرارات بوزن معتدل بالبنش والعقلة والهاك.',
      half: true,
      light: 60,
    },
    raise: { leg: 5, other: 2.5 },
    warmup: [
      'أول تمرين بكل جلسة رئيسية: إحماء 50% ثم 75%، وبعدها مجموعة ثقيلة وحدة (التوب سيت).',
      'بالمرحلة الثالثة زيد إحماء 85% لتكرارين.',
    ],
    rules: [
      ['قوانين السنة', [
        'لكل تمرين خياران. ثبّت على الأساسي طول المرحلة عشان القياس يصدق، والبديل للجيم اللي ما فيه الجهاز. البديل ينكتب بالسجل بحرف (ب).',
        'ثبّت الوزن وارفع التكرارات داخل النطاق. وصلت أعلاه بكل المجموعات؟ زِد 2.5 كجم علوي أو 5 كجم أرجل وارجع لأسفل النطاق.',
        'التوب سيت مجموعة ثقيلة وحدة بعد الإحماء، ثم المساندة بوزن أخف 10 إلى 15%.',
        'التخفيف كل 8 أسابيع: نصف المجموعات و60% من الأوزان، وكلها إلزامية.',
        'بين المراحل: بعد أسبوع التخفيف ارفع أوزانك 5 إلى 10%، وعاير أول أسبوع بشدة 7 من 10.',
        'فاتك يوم؟ كمّل الترتيب من مكانه.',
        'الكارديو: مشي مائل 10 إلى 15 دقيقة بعد التمرين أو أيام الراحة.',
        'رمضان: تمرّن بعد الإفطار بساعتين، وخفّض لثلاث أو أربع جلسات (بوش، بول، ليق، علوي). ثبّت الأوزان ولا تطاردها.',
        'ألم حاد أو مفاجئ: البديل فوراً ذاك اليوم. مستمر أسبوعين: أخصائي بدون تأجيل.',
      ]],
    ],
  },
]
