// The exercises people can pick for a schedule of their own, in groups, the most common ones first.
//
// A line with # starts a group. "bare" behind it: its exercises have no weight to log.
// Every other line is an exercise:
//   id | English | Arabic | marks | how the motion differs
// Without an Arabic name it is one of the exercises of the three plans, in exercises.js.
// The id alone stands for an exercise that belongs to an earlier group as well.
// The id is also the name of the motion. "id=motion" names another one.
//
// marks  db dumbbells, kb kettlebells, body body weight with added weight optional,
//        s seconds, m metres and min minutes instead of repetitions

const TABLE = `
# الصدر
barbell-bench | Barbell Bench Press
db-bench | Dumbbell Bench Press
incline-barbell | Incline Barbell Bench Press
incline-db-press | Incline Dumbbell Press
smith-bench | Smith Machine Bench Press
incline-smith | Smith Machine Incline Bench Press
machine-chest-press | Machine Chest Press
incline-machine-press | Incline Machine Press
pec-deck | Pec Deck Fly
cable-pec-fly | Cable Pec Fly | تفتيح صدر بالكيبل
high-low-fly | High-to-Low Cable Fly
low-high-fly | Low-to-High Cable Fly
dumbbell-chest-fly | Dumbbell Chest Fly | تفتيح صدر بالدمبل | db
dumbbell-incline-chest-fly | Dumbbell Incline Chest Fly | تفتيح صدر عالي بالدمبل | db
push-up | Push-Up
parallel-bar-dips | Parallel Bar Dips | ديبس على المتوازي | body
machine-dip | Machine Dip
neutral-db-bench | Neutral-Grip Dumbbell Bench Press
decline-barbell-bench-press | Decline Barbell Bench Press | بنش برس سفلي بالبار
dumbbell-decline-bench-press | Dumbbell Decline Bench Press | ضغط صدر سفلي بالدمبل | db
smith-machine-decline-bench-press | Smith Machine Decline Bench Press | بنش برس سفلي بجهاز السميث
decline-machine-chest-press | Decline Machine Chest Press | ضغط صدر سفلي بالجهاز
dumbbell-pullover | Dumbbell Pullover | بول أوفر بالدمبل | db
barbell-pullover | Barbell Pullover | بول أوفر بالبار
wide-grip-barbell-bench-press | Wide-Grip Barbell Bench Press | بنش برس بقبضة واسعة
reverse-grip-barbell-bench-press | Reverse-Grip Barbell Bench Press | بنش برس بقبضة عكسية
barbell-high-incline-bench-press | Barbell High Incline Bench Press | بنش برس والبنش مرفوع زيادة
dumbbell-neutral-high-incline-bench-press | Dumbbell Neutral High Incline Bench Press | ضغط صدر بالدمبل والبنش مرفوع زيادة | db
dumbbell-single-arm-chest-press | Dumbbell Single-Arm Chest Press | ضغط صدر بالدمبل بيد وحدة | db
floor-press | Dumbbell Floor Press | ضغط صدر من الأرض بالدمبل | db
barbell-floor-press | Barbell Floor Press | ضغط صدر من الأرض بالبار
dumbbell-decline-chest-fly | Dumbbell Decline Chest Fly | تفتيح صدر سفلي بالدمبل | db
incline-dumbbell-fly-with-twist | Incline Dumbbell Fly with Twist | تفتيح صدر عالي بالدمبل مع لف الكف | db
cable-bench-chest-fly | Cable Bench Chest Fly | تفتيح صدر بالكيبل على البنش
single-arm-cable-fly | Single-Arm Cable Fly | تفتيح صدر بالكيبل بيد وحدة
cable-chest-press | Cable Chest Press | ضغط صدر واقف بالكيبل
cable-standing-single-arm-chest-press | Cable Standing Single-Arm Chest Press | ضغط صدر واقف بالكيبل بيد وحدة
cable-bench-press | Cable Bench Press | ضغط صدر بالكيبل على البنش
cable-incline-bench-press | Cable Incline Bench Press | ضغط صدر عالي بالكيبل
cable-decline-bench-press | Cable Decline Bench Press | ضغط صدر سفلي بالكيبل
lever-incline-single-arm-chest-press | Single-Arm Incline Machine Press | ضغط صدر عالي بالجهاز بيد وحدة
lever-lying-chest-press-plate-loaded | Lying Machine Chest Press | ضغط صدر بالجهاز وأنت منسدح
kettlebell-bench-press | Kettlebell Bench Press | ضغط صدر بالكيتل بل | kb
kettlebell-incline-bench-press | Kettlebell Incline Bench Press | ضغط صدر عالي بالكيتل بل | kb
kettlebell-floor-press | Kettlebell Floor Press | ضغط صدر من الأرض بالكيتل بل | kb
band-pullover | Band Pullover | بول أوفر بالمطاط | body
wide-push-up | Wide Push-Up | ضغط أرضي واليدين متباعدة | body
bodyweight-knee-push-ups | Knee Push-Up | ضغط أرضي على الركب | body
incline-push-up | Incline Push-Up | ضغط أرضي واليدين على بنش | body
decline-push-up | Decline Push-Up | ضغط أرضي والرجول على بنش | body
wide-incline-push-up | Wide Incline Push-Up | ضغط أرضي على بنش واليدين متباعدة | body
archer-push-up | Archer Push-Up | ضغط أرضي والوزن على يد وحدة | body
push-up-plus | Push-Up Plus | ضغط أرضي مع دفع لوح الكتف | body
plyometric-push-up-test | Plyometric Push-Up | ضغط أرضي انفجاري | body
stability-ball-feet-elevated-push-up | Stability Ball Feet Elevated Push-Up | ضغط أرضي والرجول على الكرة | body
suspension-chest-press | Suspension Chest Press | ضغط صدر بحبال التعليق | body
suspension-chest-fly | Suspension Chest Fly | تفتيح صدر بحبال التعليق | body
suspension-feet-elevated-push-up | Suspension Feet Elevated Push-Up | ضغط أرضي والرجول بحبال التعليق | body

# الظهر
lat-pulldown | Lat Pulldown
wide-pulldown | Wide-Grip Lat Pulldown
close-pulldown | Close-Grip Lat Pulldown
pull-ups | Pull-Up | عقلة | body
chin-ups | Chin-Up | عقلة بقبضة عكسية | body
assisted-pull-up | Assisted Pull-Up Machine
weighted-pull-up | Weighted Pull-Up
barbell-bent-over-row | Barbell Bent Over Row | تجديف بالبار وأنت منحني
single-db-row | Single-Arm Dumbbell Row
cable-row | Seated Cable Row
wide-cable-row | Wide-Grip Seated Cable Row
t-bar-row | Chest-Supported T-Bar Row
chest-db-row | Chest-Supported Dumbbell Row
machine-row | Machine Row
barbell-deadlift | Deadlift | ديدلفت بالبار
straight-arm-rope | Straight-Arm Rope Pulldown
straight-arm | Straight-Arm Pulldown
neutral-pulldown | Neutral-Grip Lat Pulldown
high-row | Machine High Row
single-cable-row | Single-Arm Cable Row
machine-row-wide | Wide-Grip Machine Row
back-extension | 45° Back Extension
wide-grip-pull-up | Wide-Grip Pull-Up | عقلة بقبضة واسعة | body
neutral-grip-pull-up | Neutral-Grip Pull-Up | عقلة بقبضة متوازية | body
band-assisted-pull-up | Band Assisted Pull-Up | عقلة بمساعدة المطاط | body
foot-assisted-pull-up | Foot Assisted Pull-Up | عقلة بمساعدة الرجول | body
narrow-pulldown | Narrow-Grip Lat Pulldown | سحب عالي بقبضة ضيقة على البار
single-arm-lat-pulldown | Single-Arm Lat Pulldown | سحب عالي بيد وحدة
machine-pulldown | Machine Pulldown | سحب عالي بالجهاز
lever-lateral-wide-pulldown | Wide-Grip Machine Pulldown | سحب عالي بالجهاز بقبضة واسعة
hammer-strength-high-row | Hammer Strength High Row | سحب عالي بجهاز الهامر باليدين
machine-lat-pullover | Machine Lat Pullover | بول أوفر بالجهاز
underhand-barbell-row | Underhand Barbell Row | تجديف بالبار بقبضة عكسية
yates-row | Yates Row | تجديف ييتس بالبار
pendlay-row | Pendlay Row | تجديف بندلاي من الأرض
smith-machine-bent-over-row | Smith Machine Bent-Over Row | تجديف بجهاز السميث
dumbbell-row-bilateral | Dumbbell Bent-Over Row | تجديف بالدمبل وأنت منحني | db
dumbbell-row-unilateral | Single-Arm Dumbbell Row (No Bench) | تجديف دمبل بيد وحدة بدون بنش | db
dumbbell-incline-row-elbows-in | Dumbbell Incline Row (Elbows In) | تجديف دمبل وصدرك مسنود والكوع قريب | db
landmine-t-bar-rows | Landmine T-Bar Row | تجديف تي بار واقف
machine-plate-loaded-t-bar-row | T-Bar Row Machine | تجديف تي بار بالجهاز
single-arm-landmine-row | Single-Arm Landmine Row | تجديف لاندماين بيد وحدة
meadows-row | Meadows Row | تجديف ميدوز
seal-row | Seal Row | تجديف بالبار منبطح على البنش
hammer-strength-iso-lateral-row | Hammer Strength Iso-Lateral Row | تجديف بجهاز الهامر
hammer-strength-single-arm-iso-lateral-row | Hammer Strength Single-Arm Row | تجديف بجهاز الهامر بيد وحدة
machine-underhand-row | Machine Underhand Row | تجديف بالجهاز بقبضة عكسية
straight-bar-bench-mid-row | Seated Cable Row (Straight Bar) | تجديف جالس بالكيبل ببار مستقيم
cable-supinating-row | Cable Supinating Row | تجديف بالكيبل مع لف الكف
cable-single-arm-underhand-grip-row | Single-Arm Underhand Cable Row | تجديف بالكيبل بيد وحدة وقبضة عكسية
cable-row-bar-standing-row | Standing Cable Row | تجديف واقف بالكيبل
cable-single-arm-neutral-grip-row | Standing Single-Arm Cable Row | تجديف واقف بالكيبل بيد وحدة
cable-single-arm-high-row-bench-supported | Chest-Supported Single-Arm Cable High Row | سحب عالي بالكيبل بيد وحدة وصدرك مسنود
inverted-row | Inverted Row | تجديف بوزن الجسم تحت البار | body
barbell-rack-pull | Rack Pull | ديدلفت من الرف
flat-back-extension=back-extension | Roman Chair Back Extension | تمديد الظهر على الكرسي الروماني | body
machine-back-extension | Machine Back Extension | تمديد الظهر جالس بالجهاز
weighted-back-extension | Weighted 45° Back Extension
supermans | Superman | سوبرمان على الأرض | body
kettlebell-row | Kettlebell Row | تجديف بالكيتل بل | kb
kettlebell-single-arm-row | Kettlebell Single-Arm Row | تجديف بالكيتل بل بيد وحدة | kb
kettlebell-gorilla-row | Kettlebell Gorilla Row | تجديف الغوريلا بالكيتل بل | kb
kettlebell-renegade-rows | Kettlebell Renegade Row | تجديف من وضع الضغط بالكيتل بل | kb
band-row | Band Row | تجديف بالمطاط | body
band-seated-pulldown | Band Seated Pulldown | سحب عالي بالمطاط وأنت جالس | body
band-kneeling-pulldown | Band Kneeling Pulldown | سحب عالي بالمطاط على ركبك | body
backpack-row | Backpack Row | تجديف بشنطة الظهر | body
muscle-up | Muscle Up | مسل أب | body
scapular-pull-up | Scapular Pull-Up | سحب لوح الكتف وأنت متعلّق | body
l-sit-pull-up | L-Sit Pull-Up | عقلة ورجولك مستقيمة لقدام | body
dead-hang | Dead Hang | التعلّق على البار | body s
suspension-row | Suspension Row | تجديف بحبال التعليق | body
suspension-single-arm-row | Suspension Single-Arm Row | تجديف بحبال التعليق بيد وحدة | body

# الكتف
seated-db-shoulder-press | Seated Dumbbell Shoulder Press
barbell-overhead-press | Barbell Overhead Press | ضغط كتف واقف بالبار
machine-shoulder-press | Machine Shoulder Press
standing-dumbbell-overhead-press | Standing Dumbbell Overhead Press | ضغط كتف واقف بالدمبل | db
smith-shoulder-press | Smith Machine Seated Shoulder Press
barbell-shoulder-press | Seated Barbell Shoulder Press
db-lateral-raise | Dumbbell Lateral Raise
cable-lateral-raise | Cable Lateral Raise
machine-lateral-raise | Machine Lateral Raise | رفرفة جانبي بالجهاز
dumbbell-front-raise | Dumbbell Front Raise | رفرفة أمامي بالدمبل | db
dumbbell-rear-delt-fly | Dumbbell Rear Delt Fly | رفرفة خلفي بالدمبل وأنت منحني | db
reverse-pec-deck | Reverse Pec Deck
cable-rear-fly | Cable Rear Delt Fly
face-pull | Face Pull
arnold-press | Seated Arnold Press
arnold-standing=arnold-press | Standing Arnold Press | ضغط أرنولد واقف | db
barbell-upright-row | Barbell Upright Row | سحب البار لذقنك
db-shrug | Dumbbell Shrug
barbell-shrug | Barbell Shrug
smith-shrug | Smith Machine Shrug
neutral-db-shoulder-press | Seated Neutral-Grip Dumbbell Shoulder Press
standing-neutral-grip-dumbbell-overhead-press | Standing Neutral Grip Dumbbell Overhead Press | ضغط كتف واقف بالدمبل والكفوف متقابلة | db
standing-alternating-dumbbell-overhead-press | Standing Alternating Dumbbell Overhead Press | ضغط كتف واقف بالدمبل بالتناوب | db
single-arm-dumbbell-overhead-press | Single-Arm Dumbbell Overhead Press | ضغط كتف بالدمبل بيد وحدة | db
machine-plate-loaded-front-military-press | Plate-Loaded Shoulder Press | ضغط كتف بجهاز الهامر
cable-overhead-press | Cable Overhead Press | ضغط كتف بالكيبل
landmine-press | Landmine Press | ضغط لاندماين باليدين
single-arm-landmine-press | Single-Arm Landmine Press | ضغط لاندماين بيد وحدة
behind-the-neck-press | Behind-the-Neck Press | ضغط كتف بالبار خلف رقبتك
bradford-press | Bradford Press | ضغط كتف برادفورد
z-press | Z Press | ضغط كتف بالبار وأنت جالس على الأرض
dumbbell-push-press | Dumbbell Push Press | ضغط كتف بالدمبل بدفعة من رجولك | db
kettlebell-push-press | Kettlebell Push Press | ضغط كتف بالكيتل بل بدفعة من رجولك | kb
two-arm-kettlebell-military-press | Kettlebell Overhead Press | ضغط كتف واقف بالكيتل بل | kb
kettlebell-seated-overhead-press | Kettlebell Seated Overhead Press | ضغط كتف جالس بالكيتل بل | kb
single-arm-kettlebell-military-press-to-side | Single-Arm Kettlebell Overhead Press | ضغط كتف بالكيتل بل بيد وحدة | kb
band-overhead-press | Band Overhead Press | ضغط كتف بالمطاط | body
pike-push-up | Pike Push-Up | ضغط أرضي للكتف وحوضك مرفوع | body
dumbbell-seated-lateral-raises | Seated Dumbbell Lateral Raise | رفرفة جانبي جالس بالدمبل | db
leaning-cable-lateral-raise | Leaning Cable Lateral Raise | رفرفة جانبي بالكيبل وأنت مايل
leaning-single-arm-dumbbell-lateral-raise | Leaning Single-Arm Dumbbell Lateral Raise | رفرفة جانبي بالدمبل وأنت مايل | db
single-arm-incline-lateral-raise | Single-Arm Incline Lateral Raise | رفرفة جانبي بالدمبل على بنش مايل | db
lying-single-arm-lateral-raise | Lying Single-Arm Lateral Raise | رفرفة جانبي بالدمبل وأنت على جنبك | db
dumbbell-seated-full-lateral-raise | Dumbbell Seated Full Lateral Raise | رفرفة جانبي لين فوق راسك | db
band-lateral-raise | Band Lateral Raise | رفرفة جانبي بالمطاط | body
barbell-front-raise | Barbell Front Raise | رفرفة أمامي بالبار
cable-front-raise | Cable Front Raise | رفرفة أمامي بالكيبل
plate-front-raise | Plate Front Raise | رفرفة أمامي بالصحن
kettlebell-front-raise | Kettlebell Front Raise | رفرفة أمامي بالكيتل بل | kb
dumbbell-incline-front-raise | Dumbbell Incline Front Raise | رفرفة أمامي بالدمبل وصدرك مسنود | db
lateral-raise-to-front-raise | Lateral Raise to Front Raise | رفرفة جانبي ثم أمامي بالدمبل | db
dumbbell-seated-rear-delt-fly | Dumbbell Seated Rear Delt Fly | رفرفة خلفي جالس بالدمبل | db
dumbbell-laying-reverse-fly | Chest-Supported Dumbbell Reverse Fly | رفرفة خلفي بالدمبل وصدرك مسنود | db
dumbbell-lying-single-arm-rear-lateral-raise | Dumbbell Lying Single-Arm Rear Lateral Raise | رفرفة خلفي بالدمبل وأنت على جنبك | db
cable-single-arm-rear-delt-row | Cable Single-Arm Rear Delt Row | تجديف للكتف الخلفي بالكيبل
barbell-rear-delt-row | Barbell Rear Delt Row | تجديف للكتف الخلفي بالبار
cable-bar-face-pull | Cable Bar Face Pull | سحب بار الكيبل لوجهك
cable-seated-rope-face-pull | Cable Seated Rope Face Pull | سحب الحبل لوجهك وأنت جالس
cable-rope-kneeling-face-pull | Cable Rope Kneeling Face Pull | سحب الحبل لوجهك على ركبك
band-high-face-pull | Band High Face Pull | سحب المطاط لوجهك | body
ez-bar-upright-row | EZ-Bar Upright Row | سحب البار المعقوف لذقنك
dumbbell-upright-row | Dumbbell Upright Row | سحب الدمبل لذقنك | db
cable-upright-row | Cable Upright Row | سحب بار الكيبل لذقنك
cable-rope-upright-row | Cable Rope Upright Row | سحب حبل الكيبل لذقنك
trap-bar-shrug | Trap Bar Shrug | رفع الكتف بالبار السداسي
dumbbell-seated-shrug | Dumbbell Seated Shrug | رفع الكتف جالس بالدمبل | db
kettlebell-shrug | Kettlebell Shrug | رفع الكتف بالكيتل بل | kb
barbell-behind-the-back-30-degree-shrug | Behind-the-Back Barbell Shrug | رفع الكتف والبار ورا ظهرك
cable-30-degree-shrug | Cable Shrug | رفع الكتف بالكيبل
prone-y-t-raises | Prone Y T Raises | رفع الذراعين وصدرك مسنود | body
cuban-press | Cuban Press | كوبان برس بالبار
cable-external-rotation | Cable External Rotation | لف الكتف للخارج بالكيبل
band-external-rotation | Band External Rotation | لف الكتف للخارج بالمطاط | body
band-internal-rotation-endurance-test | Band Internal Rotation | لف الكتف للداخل بالمطاط | body
dumbbell-halo | Dumbbell Halo | تدوير الدمبل حول راسك | db
kettlebell-halo | Kettlebell Halo | تدوير الكيتل بل حول راسك | kb
overhead-hold-with-load | Barbell Overhead Hold | ثبات والبار فوق راسك | s
suspension-face-pull | Suspension Face Pull | سحب حبال التعليق لوجهك | body
suspension-t-fly | Suspension T Fly | رفرفة خلفي بحبال التعليق | body
suspension-y-raise | Suspension Y Raise | رفع الذراعين بحبال التعليق | body
suspension-inverted-shoulder-press | Suspension Inverted Shoulder Press | ضغط كتف والرجول بحبال التعليق | body

# الباي
barbell-curl | Barbell Curl | بايسبس بالبار
db-curl | Dumbbell Curl
ez-curl | EZ-Bar Curl
hammer-curl | Hammer Curl
cable-curl | Cable Curl
incline-db-curl | Incline Dumbbell Curl
preacher-curl | EZ-Bar Preacher Curl
machine-preacher | Machine Preacher Curl
concentration-curl | Dumbbell Concentration Curl
rope-hammer-curl | Rope Cable Hammer Curl
seated-dumbbell-curl | Seated Dumbbell Curl | بايسبس جالس بالدمبل | db
dumbbell-preacher-curl | Dumbbell Preacher Curl | بايسبس على المسند بالدمبل | db
bayesian-curl | Bayesian Curl | بايسبس بالكيبل وذراعك ورا ظهرك
spider-curl | Spider Curl | بايسبس وصدرك على بنش مايل
alternating-hammer-curl | Alternating Hammer Curl | بايسبس بقبضة المطرقة بالتناوب | db
cross-body-hammer-curl | Cross-Body Hammer Curl | بايسبس بقبضة المطرقة للكتف الثاني | db
dumbbell-standing-single-arm-curl | Dumbbell Standing Single-Arm Curl | بايسبس بالدمبل بيد وحدة | db
dumbbell-standing-single-arm-hammer-curl | Dumbbell Standing Single-Arm Hammer Curl | بايسبس بقبضة المطرقة بيد وحدة | db
dumbbell-incline-hammer-curl | Dumbbell Incline Hammer Curl | بايسبس بقبضة المطرقة على بنش مايل | db
dumbbell-hammer-preacher-curl | Dumbbell Hammer Preacher Curl | بايسبس على المسند بقبضة المطرقة | db
dumbbell-single-arm-incline-bench-preacher-curl | Single-Arm Incline Bench Preacher Curl | بايسبس بيد وحدة على ظهر البنش | db
close-grip-barbell-curl | Close-Grip Barbell Curl | بايسبس بالبار بقبضة ضيقة
wide-grip-barbell-curl | Wide-Grip Barbell Curl | بايسبس بالبار بقبضة واسعة
barbell-drag-curl | Barbell Drag Curl | بايسبس بالبار ملاصق لجسمك
ez-reverse-curl | EZ-Bar Reverse Curl
reverse-bar-curl=reverse-grip-barbell-curl | Reverse-Grip Barbell Curl | بايسبس بالبار بقبضة عكسية
cable-bar-reverse-grip-curl | Reverse-Grip Cable Curl | بايسبس بالكيبل بقبضة عكسية
ez-bar-reverse-preacher-curl | EZ-Bar Reverse Preacher Curl | بايسبس على المسند بقبضة عكسية
zottman-curl | Zottman Curl | بايسبس زوتمان | db
kettlebell-curl | Kettlebell Curl | بايسبس بالكيتل بل | kb
kettlebell-goblet-curl | Kettlebell Goblet Curl | بايسبس بكيتل بل وحدة باليدين | kb
band-curl | Band Curl | بايسبس بالمطاط | body
backpack-curls | Backpack Curl | بايسبس بشنطة الظهر | body
suspension-biceps-curl | Suspension Biceps Curl | بايسبس بحبال التعليق | body
chin-ups

# التراي
rope-pushdown | Rope Pushdown
bar-pushdown | Cable Triceps Pushdown (Bar)
vbar-pushdown | V-Bar Pushdown
overhead-cable | Overhead Rope Extension
ez-bar-skullcrusher | EZ-Bar Skullcrusher | سكل كراشر بالبار المعقوف
db-overhead-ext | Dumbbell Overhead Extension
close-grip-bench | Close-Grip Bench Press
parallel-bar-dips
bench-dip | Bench Dip
machine-dip
db-kickback | Dumbbell Kickback
single-pushdown | Single-Arm Cable Pushdown
dumbbell-skullcrusher | Dumbbell Skullcrusher | سكل كراشر بالدمبل | db
barbell-skullcrusher | Barbell Skullcrusher | سكل كراشر بالبار
machine-tricep-extension | Machine Triceps Extension | ترايسبس بالجهاز
single-arm-tricep-extension | Single-Arm Dumbbell Overhead Extension | مد الترايسبس فوق راسك بيد وحدة | db
single-arm-overhead-cable-extension | Single-Arm Overhead Cable Extension | مد الترايسبس فوق راسك بالكيبل بيد وحدة
cable-overhead-straight-bar-extensions | Cable Overhead Extension (Straight Bar) | مد الترايسبس فوق راسك ببار الكيبل
reverse-grip-tricep-pushdown | Reverse-Grip Triceps Pushdown | دفع البار للأسفل بقبضة عكسية
cross-body-cable-tricep-extension | Cross Body Cable Triceps Extension | مد الترايسبس بالكيبل المتقاطع
cable-tricep-kickback | Cable Triceps Kickback | مد الذراع لورا بالكيبل
smith-machine-close-grip-bench-press | Smith Machine Close-Grip Bench Press | بنش برس بقبضة ضيقة بجهاز السميث
diamond-push-ups | Diamond Push-Up | ضغط أرضي واليدين متلاصقة | body
close-grip-incline-push-up | Close-Grip Incline Push-Up | ضغط أرضي على بنش واليدين متقاربة | body
dumbbell-decline-skullcrusher | Dumbbell Decline Skullcrusher | سكل كراشر بالدمبل على بنش نازل | db
jm-press | JM Press | جي إم برس بالبار
tate-press | Tate Press | تيت برس بالدمبل | db
parallel-bar-support-hold | Parallel Bar Support Hold | ثبات على المتوازي | body s
band-tricep-kickbacks | Band Triceps Kickback | مد الذراع لورا بالمطاط | body
suspension-standing-triceps-extension | Suspension Standing Triceps Extension | ترايسبس بحبال التعليق | body

# الساعد
barbell-wrist-curl | Barbell Wrist Curl | ثني الرسغ بالبار
dumbbell-wrist-curl | Dumbbell Wrist Curl | ثني الرسغ بالدمبل | db
dumbbell-wrist-extension | Dumbbell Wrist Extension | مد الرسغ بالدمبل | db
cable-wrist-curl | Cable Wrist Curl | ثني الرسغ بالكيبل
farmers-carry | Farmer's Carry
farmers-hold | Farmer's Hold
plate-pinch | Plate Pinch Hold
wrist-roller | Wrist Roller | لف حبل الوزن برسغك
ez-reverse-curl
hammer-curl
controlled-forearm-pronation-supination | Forearm Pronation and Supination | لف الساعد بالدمبل | db
dumbbell-suitcase-carry | Dumbbell Suitcase Carry | مشية بدمبل على جنب واحد | db m
kettlebell-farmers-carry | Kettlebell Farmer's Carry | مشية المزارع بالكيتل بل | kb m
kettlebell-suitcase-carry | Kettlebell Suitcase Carry | مشية بكيتل بل على جنب واحد | kb m
trap-bar-carry | Trap Bar Carry | مشية المزارع بالبار السداسي | m
dead-hang
towel-hang | Towel Hang | التعلّق بالمنشفة | body s

# الفخذ الأمامي
barbell-squat | Barbell Squat | سكوات بالبار
leg-press | Leg Press
leg-extension | Leg Extension
hack-squat | Hack Squat
smith-squat | Smith Machine Squat
walking-lunge | Dumbbell Walking Lunge
bulgarian-squat | Dumbbell Bulgarian Split Squat
goblet-squat | Dumbbell Goblet Squat
front-squat | Front Squat | سكوات أمامي بالبار
dumbbell-squat | Dumbbell Squat | سكوات بالدمبل | db
bodyweight-squat | Bodyweight Squat | سكوات بوزن الجسم | body
reverse-lunge | Dumbbell Reverse Lunge
step-up | Dumbbell Step-Up
machine-horizontal-leg-press | Machine Horizontal Leg Press | ضغط الأرجل بالجهاز الأفقي
machine-45-degree-single-leg-press | Single-Leg Press (45°) | ضغط الأرجل برجل وحدة
single-leg-press | Single-Leg Horizontal Press | ضغط الأرجل برجل وحدة بالجهاز الأفقي
machine-single-leg-extension | Single-Leg Extension | تمديد الركبة برجل وحدة
pendulum-squat-v-squat | Pendulum Squat | سكوات بجهاز البندول
belt-squat | Belt Squat | سكوات بالحزام
reverse-hack-squat | Reverse Hack Squat | سكوات بالجهاز ووجهك للمسند
barbell-hack-squat | Barbell Hack Squat | سكوات والبار ورا رجولك
pause-squat | Pause Squat | سكوات بالبار مع توقف تحت
barbell-box-squats | Barbell Box Squat | سكوات بالبار على صندوق
zercher-squat | Zercher Squat | سكوات والبار على أكواعك
smith-machine-front-squat | Smith Machine Front Squat | سكوات أمامي بجهاز السميث
dumbbell-front-squat | Dumbbell Front Squat | سكوات والدمبل على كتوفك | db
heel-elevated-dumbbell-front-squat | Heel Elevated Dumbbell Front Squat | سكوات بالدمبل والكعب مرفوع | db
dumbbell-sumo-squat | Dumbbell Sumo Squat | سكوات سومو بالدمبل | db
kettlebell-goblet-squat | Kettlebell Goblet Squat | سكوات وكيتل بل على صدرك | kb
dumbbell-overhead-squat | Dumbbell Overhead Squat | سكوات والدمبل فوق راسك | db
band-squat | Band Squat | سكوات بالمطاط | body
bodyweight-box-squat | Bodyweight Box Squat | سكوات على صندوق بوزن الجسم | body
squat-to-calf-raise | Squat to Calf Raise | سكوات مع رفع السمانة | body
wall-sit | Wall Sit | جلسة الجدار | body s
sissy-squat | Sissy Squat | سيسي سكوات | body
machine-goblet-sissy-squat | Goblet Sissy Squat | سيسي سكوات على الجهاز ودمبل على صدرك | db
pistol-squat | Pistol Squat | سكوات برجل وحدة | body
assisted-pistol-squat | Assisted Pistol Squat | سكوات برجل وحدة وأنت ماسك | body
forward-lunge | Forward Lunge | طعن لقدام بوزن الجسم | body
dumbbell-alternating-forward-lunge | Dumbbell Forward Lunge | طعن لقدام بالدمبل | db
alternating-barbell-forward-lunges | Barbell Forward Lunge | طعن لقدام بالبار
bodyweight-reverse-lunge | Bodyweight Reverse Lunge | طعن للخلف بوزن الجسم | body
barbell-reverse-lunge | Barbell Reverse Lunge | طعن للخلف بالبار
walking-lunge-free=walking-lunge | Bodyweight Walking Lunge | طعن ماشي بوزن الجسم | body
barbell-walking-lunge | Barbell Walking Lunge | طعن ماشي بالبار
kettlebell-walking-lunges | Kettlebell Walking Lunge | طعن ماشي بالكيتل بل | kb
bodyweight-alternating-lateral-lunge | Lateral Lunge | طعن جانبي بوزن الجسم | body
dumbbell-lateral-lunge | Dumbbell Lateral Lunge | طعن جانبي بالدمبل | db
barbell-split-squat | Barbell Split Squat | طعن ثابت بالبار
dumbbell-goblet-split-squat | Dumbbell Goblet Split Squat | طعن ثابت ودمبل على صدرك | db
front-foot-elevated-split-squat | Front-Foot-Elevated Split Squat | طعن ثابت ورجلك الأمامية مرفوعة | db
split-squat-isometric-hold | Split Squat Isometric Hold | ثبات بوضع الطعن | body s
bulgarian-split-squat | Bodyweight Bulgarian Split Squat | سكوات بلغاري بوزن الجسم | body
barbell-bulgarian-split-squat | Barbell Bulgarian Split Squat | سكوات بلغاري بالبار
smith-machine-bulgarian-split-squat | Smith Machine Bulgarian Split Squat | سكوات بلغاري بجهاز السميث
bodyweight-step-up | Bodyweight Step-Up | صعود الدرجة بوزن الجسم | body
step-up-with-knee-drive | Step-Up with Knee Drive | صعود الدرجة مع رفع الركبة | body
barbell-step-up-knee-drive | Barbell Step-Up Knee Drive | صعود الدرجة بالبار مع رفع الركبة
single-leg-step-down | Single-Leg Step-Down | نزول من الدرجة برجل وحدة | body
cossack-squat | Cossack Squat | سكوات جانبي بوزن الجسم | body
dumbbell-cossack-squat | Dumbbell Cossack Squat | سكوات جانبي بالدمبل | db
suspension-squat | Suspension Squat | سكوات بحبال التعليق | body
suspension-lunge | Suspension Lunge | طعن ورجلك بحبال التعليق | body
suspension-assisted-single-leg-squat | Suspension Assisted Single-Leg Squat | سكوات برجل وحدة بحبال التعليق | body

# الفخذ الخلفي
barbell-romanian-deadlift | Romanian Deadlift | ديدلفت روماني بالبار
dumbbell-romanian-deadlift=dumbbell-stiff-leg-deadlift | Dumbbell Romanian Deadlift | ديدلفت روماني بالدمبل | db | الحركة تعرض ركب شبه مستقيمة، وبالروماني تثنيها شوي.
lying-leg-curl | Lying Leg Curl
seated-leg-curl | Seated Leg Curl
hamstring-curl | Standing Leg Curl | ثني الركبة واقف بالجهاز
barbell-deadlift
barbell-stiff-leg-deadlifts | Stiff-Leg Deadlift | ديدلفت بالبار والركب مستقيمة
dumbbell-stiff-leg-deadlift | Dumbbell Stiff Leg Deadlift | ديدلفت بالدمبل والركب مستقيمة | db
sumo-deadlift | Sumo Deadlift | ديدلفت سومو بالبار
trap-bar-deadlift | Trap Bar Deadlift | ديدلفت بالبار السداسي
dumbbell-deadlift | Dumbbell Deadlift | ديدلفت بالدمبل | db
good-mornings | Good Morning | جود مورنينج بالبار
back-extension
deficit-deadlift | Deficit Deadlift | ديدلفت وأنت واقف على صحن
snatch-grip-deadlift | Snatch-Grip Deadlift | ديدلفت بقبضة واسعة
smith-machine-sumo-romanian-deadlift | Smith Machine Sumo Deadlift | ديدلفت سومو بجهاز السميث
lever-romanian-deadlift-plate-loaded | Machine Romanian Deadlift | ديدلفت روماني بالجهاز
kickstand-dumbbell-romanian-deadlift | Kickstand Dumbbell Romanian Deadlift | ديدلفت روماني بالدمبل ورجل تسند | db
single-leg-dumbbell-romanian-deadlift | Single-Leg Dumbbell Romanian Deadlift | ديدلفت روماني بالدمبل برجل وحدة | db
single-legged-romanian-deadlifts | Bodyweight Single-Leg Romanian Deadlift | ديدلفت روماني برجل وحدة بوزن الجسم | body
kettlebell-romanian-deadlift | Kettlebell Romanian Deadlift | ديدلفت روماني بالكيتل بل | kb
kettlebell-sumo-deadlift | Kettlebell Sumo Deadlift | ديدلفت سومو بالكيتل بل | kb
kettlebell-swing | Kettlebell Swing | مرجحة الكيتل بل | kb
band-romanian-deadlift | Band Romanian Deadlift | ديدلفت روماني بالمطاط | body
dumbbell-good-morning | Dumbbell Good Morning | جود مورنينج بالدمبل | db
band-good-morning | Band Good Morning | جود مورنينج بالمطاط | body
seated-single-leg-curl | Seated Single-Leg Curl | ثني الركبة جالس برجل وحدة
cable-single-leg-laying-leg-curl | Lying Cable Leg Curl | ثني الركبة منبطح بالكيبل
dumbbell-leg-curl | Dumbbell Leg Curl | ثني الركبة منبطح ودمبل بين رجولك | db
band-leg-curl | Band Leg Curl | ثني الركبة بالمطاط | body
nordic-hamstring-curl | Nordic Hamstring Curl | نزول لقدام على ركبك | body
eccentric-nordic-assisted | Assisted Nordic Curl | نزول لقدام على ركبك بمساعدة المطاط | body
stability-ball-leg-curl | Stability Ball Leg Curl | ثني الركبة والرجول على الكرة | body
towel-slide-leg-curl | Towel Slide Leg Curl | ثني الركبة بالمنشفة على الأرض | body
suspension-hamstring-curl | Suspension Hamstring Curl | ثني الركبة بحبال التعليق | body

# المؤخرة
hip-thrust-bar | Barbell Hip Thrust
hip-thrust-machine | Machine Hip Thrust
hip-thrust-smith | Smith Machine Hip Thrust
hip-abduction | Hip Abduction Machine
glute-kickback-machine | Glute Kickback Machine | دف الرجل لورا بالجهاز
cable-kickback | Cable Glute Kickback | دف الرجل لورا بالكيبل
glute-bridge | Dumbbell Glute Bridge
glute-bridge-free=glute-bridge | Bodyweight Glute Bridge | رفع الحوض من الأرض بوزن الجسم | body
barbell-glute-bridge | Barbell Glute Bridge | رفع الحوض من الأرض بالبار
leg-press-high | Leg Press (Feet High and Wide)
sumo-deadlift
cable-pull-through | Cable Pull Through | سحب الكيبل من بين رجولك
machine-hip-adduction | Machine Hip Adduction | ضم الرجلين بالجهاز
cable-hip-abduction | Cable Hip Abduction | فتح الرجل جانبي بالكيبل
b-stance-hip-thrust | B-Stance Barbell Hip Thrust | رفع الحوض بالبار والوزن على رجل
single-leg-hip-thrust | Single-Leg Hip Thrust | رفع الحوض على البنش برجل وحدة | body
dumbbell-single-leg-hip-thrust | Dumbbell Single-Leg Hip Thrust | رفع الحوض برجل وحدة بالدمبل | db
kettlebell-hip-thrust | Kettlebell Hip Thrust | رفع الحوض على البنش بالكيتل بل | kb
single-leg-glute-bridge | Single-Leg Glute Bridge | رفع الحوض من الأرض برجل وحدة | body
band-glute-bridge | Band Glute Bridge | رفع الحوض من الأرض بالمطاط | body
frog-pump | Frog Pump | رفع الحوض والقدمين متلاصقة | body
dumbbell-goblet-alternating-curtsy-lunge | Dumbbell Curtsy Lunge | طعن متقاطع لورا بالدمبل | db
reverse-hyperextension | Reverse Hyperextension | رفع الأرجل لورا على الجهاز | body
band-hip-abduction | Band Hip Abduction | فتح الرجل جانبي بالمطاط | body
bodyweight-hip-abduction | Side-Lying Hip Abduction | رفع الرجل جانبي وأنت على جنبك | body
banded-clamshell | Banded Clamshell | فتح الركب بالمطاط وأنت على جنبك | body
banded-monster-walk | Banded Monster Walk | مشي والمطاط حول رجولك | body
fire-hydrants | Fire Hydrant | فتح الرجل جانبي على الأربع | body
quadruped-bent-knee-hip-extension | Donkey Kick | دف الرجل لورا على الأربع | body
kettlebell-swing
bulgarian-squat

# السمانة
standing-calf | Standing Calf Raise
seated-calf | Seated Calf Raise
leg-press-calf | Leg Press Calf Raise
smith-machine-calf-raise | Smith Machine Calf Raise | رفع السمانة بجهاز السميث
single-leg-standing-calf-raise | Single-Leg Standing Calf Raise | رفع السمانة برجل وحدة | body
dumbbell-single-leg-calf-raise | Dumbbell Single-Leg Calf Raise | رفع السمانة برجل وحدة بالدمبل | db
seated-calf-raise | Seated Dumbbell Calf Raise | رفع السمانة جالس بالدمبل | db
bodyweight-donkey-calf-raise | Donkey Calf Raise | رفع السمانة وأنت منحني | body
kettlebell-calf-raise | Kettlebell Calf Raise | رفع السمانة بالكيتل بل | kb
bent-knee-soleus-raise | Bent Knee Soleus Raise | رفع السمانة والركبة مثنية | body
eccentric-calf-lowers | Eccentric Calf Lowers | نزول بطيء للسمانة على الدرجة | body
tibialis-raise | Tibialis Raise | رفع مشط القدم على الجدار | body
dumbbell-tibialis-raise | Dumbbell Tibialis Raise | رفع مشط القدم بالدمبل | db

# البطن
crunches | Crunch | كرنش على الأرض | body
cable-crunch | Cable Crunch
ab-machine | Ab Crunch Machine
plank | Plank
hanging-leg | Hanging Leg Raise
hanging-knee | Hanging Knee Raise
lying-straight-leg-raise | Lying Leg Raise | رفع الأرجل وأنت منسدح | body
ab-wheel | Ab Wheel Rollout
bodyweight-russian-twist | Russian Twist | لف الجذع وأنت جالس | body
dumbbell-russian-twist | Dumbbell Russian Twist | لف الجذع بالدمبل وأنت جالس | db
bicycle-crunches | Bicycle Crunch | كرنش الدراجة | body
reverse-crunch | Reverse Crunch | كرنش عكسي | body
sit-up | Sit-Up | سيت أب | body
decline-crunch | Decline Crunch | كرنش على بنش نازل | body
decline-sit-up | Decline Sit-Up | سيت أب على بنش نازل | body
captains-chair-knee-raise | Captain's Chair Knee Raise | رفع الركب على كرسي البطن | body
elbow-side-plank | Side Plank | بلانك جانبي | body s
mountain-climber | Mountain Climber | متسلق الجبل | body
cable-wood-chopper | Cable Woodchopper | لف الجذع بالكيبل
dumbbell-side-bend | Dumbbell Side Bend | ميل جانبي بالدمبل | db
cable-side-bend | Cable Side Bend | ميل جانبي بالكيبل
selectorized-torso-rotation-machine | Torso Rotation Machine | لف الجذع بالجهاز
hand-plank | High Plank | بلانك على الكفوف | body s
v-up | V-Up | رفع اليدين والرجول مع بعض | body
hollow-body-hold | Hollow Body Hold | ثبات والظهر لاصق بالأرض | body s
dead-bug | Dead Bug | يد ورجل عكسها وأنت منسدح | body
bird-dog | Bird Dog | يد ورجل عكسها على الأربع | body
dumbbell-situp | Dumbbell Sit-Up | سيت أب بالدمبل | db
dumbbell-decline-crunch-behind-head | Weighted Decline Crunch | كرنش على بنش نازل والدمبل ورا راسك | db
toes-to-bar | Toes-to-Bar | رفع القدمين للبار | body
dip-bar-knee-raise | Dip Bar Knee Raise | رفع الركب على المتوازي | body
l-sit-hold-parallel-bars | L-Sit Hold | ثبات ورجولك مستقيمة على المتوازي | body s
standing-high-to-low-cable-chop | High-to-Low Cable Chop | لف الجذع بالكيبل من فوق لتحت
cable-standing-low-to-high-wood-chopper | Low-to-High Cable Chop | لف الجذع بالكيبل من تحت لفوق
band-wood-chopper | Band Wood Chopper | لف الجذع بالمطاط | body
cable-pallof-press | Cable Pallof Press | مقاومة اللف بالكيبل
pallof-press | Band Pallof Press | مقاومة اللف بالمطاط | body
roman-chair-45-degree-side-bend | 45° Side Bend | ميل جانبي على جهاز 45 درجة | body
rkc-plank | RKC Plank | بلانك مع شد الجسم كامل | body s
copenhagen-plank | Copenhagen Plank | بلانك جانبي ورجلك على البنش | body s
body-saw | Body Saw | بلانك مع حركة قدام وورا | body
bench-dragon-flag | Dragon Flag | رفع الجسم كامل على البنش | body
suspension-knee-tuck | Suspension Knee Tuck | سحب الركب بحبال التعليق | body
suspension-pike | Suspension Pike | رفع الحوض بحبال التعليق | body
suspension-kneeling-rollout | Suspension Kneeling Rollout | تمديد لقدام بحبال التعليق على ركبك | body

# جسم كامل
burpee | Burpee | بيربي | body
kettlebell-swing
barbell-thruster | Barbell Thruster | سكوات مع ضغط كتف بالبار
dumbbell-thruster | Dumbbell Thruster | سكوات مع ضغط كتف بالدمبل | db
kettlebell-thruster | Kettlebell Thruster | سكوات مع ضغط كتف بالكيتل بل | kb
barbell-clean-and-press | Barbell Clean and Press | كلين مع ضغط كتف بالبار
power-clean-no-overhead-press | Power Clean | باور كلين
barbell-clean-and-jerk | Clean and Jerk | كلين آند جيرك
barbell-snatch | Barbell Snatch | سناتش بالبار
hang-clean | Hang Clean | كلين من فوق الركبة
hang-power-clean | Hang Power Clean | باور كلين من فوق الركبة
barbell-power-snatch | Barbell Power Snatch | باور سناتش
hang-snatch | Hang Snatch | سناتش من فوق الركبة
push-jerk | Push Jerk | بوش جيرك
split-jerk | Split Jerk | سبليت جيرك
snatch-grip-high-pull | Snatch-Grip High Pull | سحب عالي للبار بقبضة واسعة
single-arm-dumbbell-snatch | Single-Arm Dumbbell Snatch | سناتش بالدمبل بيد وحدة | db
dumbbell-single-arm-clean-and-press | Dumbbell Single-Arm Clean and Press | كلين مع ضغط كتف بالدمبل بيد وحدة | db
double-kettlebell-clean-and-press | Double Kettlebell Clean and Press | كلين مع ضغط كتف بالكيتل بل | kb
squat-thrusts | Squat Thrust | بيربي بدون قفز | body
devil-press | Devil Press | بيربي مع رفع الدمبل فوق راسك | db
man-maker | Man Maker | ضغط وتجديف ورفع بالدمبل | db
dumbbell-turkish-get-up | Dumbbell Turkish Get-Up | القيام التركي بالدمبل | db
kettlebell-turkish-get-up | Kettlebell Turkish Get-Up | القيام التركي بالكيتل بل | kb
dumbbell-windmill | Dumbbell Windmill | ميل الطاحونة بالدمبل | db
kettlebell-windmill | Kettlebell Windmill | ميل الطاحونة بالكيتل بل | kb
wall-ball | Wall Ball | سكوات مع رمي الكرة على الجدار
medicine-ball-throw | Medicine Ball Throw | رمي الكرة الطبية على الجدار
jump-squats | Jump Squat | سكوات مع قفز | body
box-jump | Box Jump | قفز على الصندوق | body
vertical-jump | Vertical Jump | قفز عالي | body
broad-jump | Broad Jump | قفز لقدام | body
tuck-jump | Tuck Jump | قفز مع ضم الركب | body
skater-bound | Skater Bound | قفز من جنب لجنب | body
pogo-hops | Pogo Hops | نط خفيف على مشط القدم | body
jumping-jack | Jumping Jack | قفز مع فتح اليدين والرجول | body
bear-crawl | Bear Crawl | مشية الدب | body m
sled-push-pull | Sled Push | دف الزلاجة | m
sled-pull | Sled Pull | سحب الزلاجة | m
battle-ropes | Battle Ropes | حبال القتال | body s

# كارديو | bare
flat-treadmill-walk=incline-treadmill-walk | Treadmill Walk | مشي على السير | min | الحركة تعرض السير مرفوع.
incline-treadmill-walk | Incline Treadmill Walk | مشي على السير المرفوع | min
treadmill-run | Treadmill Run | جري على السير | min
stair-climber | Stair Climber | جهاز الدرج | min
upright-stationary-bike | Stationary Bike | دراجة ثابتة | min
elliptical | Elliptical | جهاز الإليبتكال | min
steady-state-rowing-machine | Rowing Machine | جهاز التجديف | min
indoor-cycling-spin-bike | Spin Bike | دراجة سبين | min
assault-bike | Assault Bike | دراجة الهواء بالذراعين | min
jump-rope | Jump Rope | نط الحبل | s body
long-run | Outdoor Run | جري بالخارج | min
running-intervals | Running Intervals | جري سريع وبطيء بالتناوب | min
hill-climb-repeats | Hill Run | جري على طلعة | min
hiking | Hiking | مشي جبلي | min
ski-erg | Ski Erg | جهاز التزلج | min
versaclimber | VersaClimber | جهاز التسلق | min
arc-trainer | Arc Trainer | جهاز الآرك | min
high-knees-running | High Knees | جري مكانك مع رفع الركب | s body
shadow-boxing | Shadow Boxing | ملاكمة بالهواء | min
freestyle-swim | Freestyle Swim | سباحة حرة | min
breaststroke-swim | Breaststroke Swim | سباحة صدر | min
backstroke-swim | Backstroke Swim | سباحة ظهر | min
butterfly-swim | Butterfly Swim | سباحة فراشة | min
burpee
jumping-jack

# إطالة وحركة | bare
worlds-greatest-stretch | World's Greatest Stretch | طعن مع فتح الصدر لفوق | body
cat-camel | Cat Camel | تقويس الظهر وتحديبه على الأربع | body
half-kneeling-hip-flexor-rock | Half-Kneeling Hip Flexor Stretch | إطالة أعلى الفخذ من قدام | body
adductor-groin-stretch | Adductor Groin Stretch | إطالة الفخذ من الداخل | body s
90-90-hip-switches | 90/90 Hip Switches | لف الورك وأنت جالس | body
frog-rock-backs | Frog Rock Backs | إطالة الورك على الأربع | body
hip-circles | Hip Circles | تدوير الورك واقف | body
leg-swings-front-to-back | Leg Swings | مرجحة الرجل قدام وورا | body
walking-knee-hugs | Walking Knee Hugs | ضم الركبة لصدرك وأنت تمشي | body
spiderman-stretch | Spiderman Stretch | خطوة واسعة لجنب يدك | body
open-book-rotation | Open Book Rotation | فتح الصدر وأنت على جنبك | body
quadruped-thoracic-rotation | Quadruped Thoracic Rotation | لف أعلى الظهر على الأربع | body
thoracic-extension-over-foam-roller | Foam Roller Thoracic Extension | تمديد أعلى الظهر على الرول | body
prone-press-up-spinal-extension | Prone Press-Up | رفع الصدر وأنت منبطح | body
standing-wall-shoulder-opening-stretch | Wall Chest Stretch | إطالة الصدر على الجدار | body s
seated-thoracic-extension-chest-opener | Seated Thoracic Extension Chest Opener | فتح الصدر وأنت جالس | body
broomstick-pass-throughs | Stick Pass-Through | تمرير العصا فوق راسك | body
band-shoulder-dislocates | Band Pass-Through | تمرير المطاط فوق راسك | body
arm-circles-front-back | Arm Circles | تدوير الذراعين | body
knee-to-wall-ankle-dorsiflexion-test | Knee-to-Wall Ankle Stretch | دف الركبة للجدار | body
single-leg-balance | Single-Leg Balance | توازن على رجل وحدة | body s
pilates-mermaid | Pilates Mermaid | إطالة الجنب وأنت جالس | body
neck-curl | Neck Curl | رفع الراس وأنت منسدح | body
neck-extension | Neck Extension | رفع الراس لورا وصدرك مسنود | body
seated-chin-tuck-neck-retraction | Chin Tuck | سحب الذقن لورا | body
seated-lateral-neck-flexion-hold | Side Neck Stretch | إطالة الرقبة على جنب | body s
seated-wrist-flexor-stretch | Wrist Flexor Stretch | إطالة الساعد من تحت | body s
seated-wrist-extensor-stretch | Wrist Extensor Stretch | إطالة الساعد من فوق | body s
suspension-chest-stretch | Suspension Chest Stretch | إطالة الصدر بحبال التعليق | body s
suspension-hamstring-stretch | Suspension Hamstring Stretch | إطالة خلف الفخذ بحبال التعليق | body s
`

/** The groups with the ids of their exercises. */
export const GROUPS = []
/** The exercises that are not in the three plans, in the shape of exercises.js. */
export const MORE = {}
/** The English name of every exercise that can be picked. */
export const ENGLISH = {}

for (const line of TABLE.split('\n').filter(Boolean)) {
  if (line.startsWith('# ')) {
    const [name, bare] = line.slice(2).split(' | ')
    GROUPS.push({ name, bare: Boolean(bare), ids: [] })
    continue
  }
  const group = GROUPS.at(-1)
  const [first, english, ar, marks = '', diff] = line.split(' | ')
  const [id, clip = id] = first.split('=')
  group.ids.push(id)
  if (english) ENGLISH[id] = english
  if (!ar) continue
  MORE[id] = { ar, clip, ...(diff && { diff }), ...(group.bare && { bare: 1 }) }
  for (const mark of marks.split(' ').filter(Boolean)) {
    if (['s', 'm', 'min'].includes(mark)) MORE[id].unit = mark
    else MORE[id][mark] = 1
  }
}
