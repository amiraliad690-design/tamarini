import { test } from 'node:test'
import { assert, open, state } from './open.mjs'

const plain = (text) => text.replace(/[\u2066-\u2069]/g, '')

/** A schedule as it is saved. `days` has the title of each day, its weekdays and its exercises. */
function mine(days, more) {
  let next = 1
  const step = ([x, numbers]) => ({ key: `s${next++}`, x, unit: 'reps', sets: 3, lo: 8, hi: 12, rest: 90, ...numbers })
  const written = days.map(([title, on, ...steps]) => ({ n: next++, title, on, gone: [], steps: steps.map((s) => step([s].flat())) }))
  return { id: 'my-1', name: 'جدول سالم', start: '2026-12-31', edited: 1, next, days: written, gone: [], ...more }
}
const two = () => mine([['يوم الصدر', [], 'barbell-bench', 'dumbbell-chest-fly'], ['يوم الظهر', [], 'pull-ups']])
/** What a phone has saved that follows a schedule of its own. */
const following = (plan = two(), sessions = []) => ({ ...state('my-1', sessions), plans: [plan] })

async function edit(t, options) {
  const app = await open(t, options)
  await app.tap('#tabs [data-tab=week]')
  await app.tap('[data-do=write][data-id]')
  return { ...app, plan: async () => (await app.saved()).plans[0], sum: async (key) => plain(await app.text(`#sum-${key}`)) }
}

test('writing a schedule', { concurrency: 4 }, async (t) => {
  await Promise.all([
    t.test('from nothing to the first logged set, and it is still there afterwards', async (t) => {
      const app = await open(t)
      await app.tap('.plans [data-do=write]')
      assert.equal(await app.text('#edit h1'), 'اكتب جدولك')
      assert.equal(await app.page.locator('[data-do=plan-done]').isDisabled(), true)
      await app.type('plan-name', 'جدول سالم')
      await app.type('plan-start', '2026-12-26')
      assert.equal(await app.text('#plan-week'), 'اليوم بالأسبوع 1.')
      await app.type('day-name', 'يوم الصدر')
      await app.tap('#on-6')
      await app.tap('#on-4')
      await app.tap('[data-do=find]')
      assert.equal(await app.text('#groups [aria-pressed=true]'), 'الصدر')
      for (const x of ['barbell-bench', 'dumbbell-chest-fly', 'push-up']) await app.tap(`#take-${x}`)
      await app.tap('#take-push-up') // a second tap takes it out again
      assert.equal(await app.text('#picked'), 'تم، تمرينين')
      await app.tap('#picked')
      assert.equal(await app.text('.part.open h2 span'), 'السبت، الخميس، تمرينين')
      await app.tap('[data-do=plan-done]')
      assert.equal(await app.title(), 'يوم الصدر')
      assert.match(plain(await app.text('.when')), /جدول سالم، الأسبوع 1/)
      await app.ready()
      await app.type('weight', '60')
      await app.type('reps', '10')
      await app.tap('#save')
      assert.equal(await app.text('#rest-time'), '1:30')
      await app.page.reload()
      assert.equal(await app.count(), 1)
      const { plan, plans: [saved], sessions: [session] } = await app.saved()
      assert.equal(plan, saved.id)
      assert.deepEqual([saved.name, saved.start, saved.days.length, saved.days[0].on], ['جدول سالم', '2026-12-26', 1, [6, 4]])
      assert.deepEqual([session.plan, session.week, session.at, session.sets[0].x, session.sets[0].w], [saved.id, 1, saved.days[0].n, 'barbell-bench', 60])
    }),

    t.test('the numbers of an exercise: plus, minus, typing, and the same for the others', async (t) => {
      const app = await edit(t, { data: following() })
      await app.tap('#part-1-head')
      await app.tap('#part-s2-head')
      assert.match(await app.sum('s2'), /3 × 8–12\s+الراحة: 90 ثانية/)
      await app.tap('[data-for=n-sets][data-by="1"]')
      await app.tap('[data-for=n-rest][data-by="-1"]')
      await app.type('n-hi', '١٥')
      // Typing is taken over by whatever is tapped next, also while the field is still open.
      await app.page.locator('[data-for=n-lo][data-by="1"]').dispatchEvent('click')
      assert.match(await app.sum('s2'), /4 × 9–15\s+الراحة: 75 ثانية/)
      assert.match(await app.sum('s3'), /3 × 8–12/)
      await app.tap('[data-do=step-all]')
      assert.match(await app.sum('s3'), /4 × 9–15\s+الراحة: 75 ثانية/)
      await app.tap('#toast button')
      assert.match(await app.sum('s3'), /3 × 8–12/)
      assert.deepEqual((await app.plan()).days[0].steps.map((s) => [s.sets, s.lo, s.hi, s.rest]), [[4, 9, 15, 75], [3, 8, 12, 90]])
      await app.type('n-sets', '200')
      await app.type('n-lo', '5')
      assert.equal(await app.page.inputValue('#n-sets'), '12')
    }),

    t.test('a superset, a drop set, seconds and a note', async (t) => {
      const app = await edit(t, { data: following() })
      await app.tap('#part-1-head')
      await app.tap('#part-s2-head')
      await app.tap('#more summary')
      await app.page.locator('#pair').check()
      await app.page.locator('#drop').check()
      await app.type('note', 'نزول بطيء')
      assert.deepEqual(await app.page.locator('.part.open .item b i').allInnerTexts(), ['1أ', '1ب'])
      assert.equal(await app.page.locator('#n-rest').count(), 0)
      await app.tap('#part-s3-head')
      await app.tap('#more summary')
      assert.match(await app.text('#more'), /سوبر ست مع التمرين اللي قبله/)
      await app.tap('#unit-s')
      assert.match(await app.sum('s3'), /3 × 30 ثانية/)
      await app.tap('#tabs [data-tab=today]')
      assert.match(await app.text('.card dl'), /بدون راحة، على طول للتمرين ب[^]*نزول بطيء/)
      await app.type('weight', '60')
      await app.tap('#save')
      assert.equal(await app.page.locator('.step.open').getAttribute('id'), 'step-s3')
      assert.equal(await app.page.locator('#rest').isVisible(), false)
      assert.match(await app.text('label[for=reps]'), /الثواني/)
    }),

    t.test('another exercise, another order, and taking things out', async (t) => {
      const app = await edit(t, { data: following() })
      const names = () => app.page.locator('.part.open .item .names > b').allInnerTexts()
      await app.tap('#part-1-head')
      await app.tap('#part-s2-head')
      await app.tap('#step-down')
      assert.deepEqual(await names(), ['1 تفتيح صدر بالدمبل', '2 بنش برس بالبار'])
      assert.equal(await app.page.locator('#step-down').isDisabled(), true)
      await app.tap('.item.open [data-do=find]')
      await app.type('search', 'بنش دمبل')
      await app.tap('#take-db-bench')
      assert.deepEqual(await names(), ['1 تفتيح صدر بالدمبل', '2 ضغط صدر بالدمبل'])
      await app.tap('[data-do=step-remove]')
      assert.deepEqual(await names(), ['1 تفتيح صدر بالدمبل'])
      await app.tap('#toast button')
      assert.deepEqual(await names(), ['1 تفتيح صدر بالدمبل', '2 ضغط صدر بالدمبل'])

      const days = () => app.page.locator('.part h2 b').allInnerTexts()
      await app.tap('[data-do=day-copy]')
      assert.deepEqual(await days(), ['يوم الصدر', 'يوم الصدر', 'يوم الظهر'])
      await app.type('day-name', 'صدر خفيف')
      await app.tap('#day-down')
      assert.deepEqual(await days(), ['يوم الصدر', 'يوم الظهر', 'صدر خفيف'])
      await app.tap('[data-do=day-remove]')
      assert.deepEqual(await days(), ['يوم الصدر', 'يوم الظهر'])
      await app.tap('[data-do=day-add]')
      assert.deepEqual(await days(), ['يوم الصدر', 'يوم الظهر', 'اليوم 3'])
    }),

    t.test('a weekday moves from one day to the other', async (t) => {
      const app = await edit(t, { data: following(mine([['يوم الصدر', [6], 'barbell-bench'], ['يوم الظهر', [], 'pull-ups']])) })
      await app.tap('#part-3-head')
      assert.match(await app.text('.part.open .note'), /ما يطلع لحاله/)
      await app.tap('#on-6')
      assert.match(await app.text('#toast'), /السبت كان على «يوم الصدر»/)
      assert.deepEqual((await app.plan()).days.map((day) => day.on), [[], [6]])
      await app.tap('#toast button')
      assert.deepEqual((await app.plan()).days.map((day) => day.on), [[6], []])
    }),

    t.test('exercises are found by typing, and what is not there is added by its name', async (t) => {
      const app = await edit(t, { data: following() })
      await app.tap('#part-1-head')
      await app.tap('.add[data-do=find]')
      await app.type('search', 'رفرفه')
      assert.match(await app.text('#found'), /رفرفة جانبي بالدمبل/)
      assert.equal(await app.page.locator('#groups [aria-pressed=true]').count(), 0)
      await app.tap('#groups [data-name="كارديو"]')
      assert.equal(await app.page.inputValue('#search'), '')
      await app.tap('#take-treadmill-run')
      await app.type('search', 'تمرين اخترعته')
      assert.match(await app.text('#found'), /ما لقينا تمرين بهالاسم/)
      await app.tap('[data-do=name-it]')
      assert.equal(await app.text('#groups [aria-pressed=true]'), 'تمارينك')
      await app.tap('#picked')
      assert.match(plain(await app.text('.part.open .items')), /جري على السير[^]*20 دقيقة[^]*بدون راحة[^]*تمرين اخترعته/)
      await app.tap('#tabs [data-tab=today]')
      // Running has no weight, and an exercise of one's own may have one.
      const { steps } = (await app.saved()).plans[0].days[0]
      await app.tap(`#open-${steps[2].key}`)
      assert.equal(await app.page.locator('#weight').count(), 0)
      await app.type('reps', '25')
      await app.tap('#save')
      assert.equal(await app.page.locator('.step.open').getAttribute('id'), `step-${steps[3].key}`)
      assert.match(await app.text('#stage-note'), /ما في حركة/)
      await app.type('reps', '12')
      await app.tap('#save')
      const { sets } = (await app.saved()).sessions[0]
      assert.deepEqual(sets.map((s) => [s.x.slice(0, 2), s.w, s.r, s.unit]), [['tr', null, 25, 'min'], ['x-', null, 12, undefined]])
    }),

    t.test('changing the schedule never loses what was logged', async (t) => {
      const sets = [{ step: 's2', x: 'barbell-bench', w: 60, r: 10, time: 1 }]
      const app = await edit(t, { data: following(two(), [{ id: 'a', plan: 'my-1', week: 1, at: 1, day: '2026-12-31', sets }]) })
      await app.tap('#part-1-head')
      await app.tap('[data-do=day-remove]')
      await app.tap('#tabs [data-tab=today]')
      assert.equal(await app.title(), 'يوم الصدر') // it was started today
      assert.equal(await app.count(), 1)
      await app.tap('#tabs [data-tab=week]')
      await app.tap('[data-do=write][data-id]')
      await app.tap('[data-do=plan-remove]')
      await app.tap('#tabs [data-tab=log]')
      await app.tap('.sessions summary')
      assert.match(plain(await app.text('.sessions')), /يوم الصدر[^]*جدول سالم، الأسبوع 1[^]*بنش برس بالبار[^]*60 × 10/)
      await app.tap('.sessions [data-do=session]')
      assert.equal(await app.title(), 'يوم الصدر')
      await app.tap('[data-do=back]')
      assert.equal(await app.title(), 'أي برنامج ماشي عليه الحين؟')
    }),

    t.test('a schedule that was taken out comes back with one tap, and is followed again', async (t) => {
      const app = await edit(t, { data: following() })
      await app.tap('[data-do=plan-remove]')
      assert.equal(await app.page.locator('#week [data-do=look]').count(), 3)
      assert.equal((await app.saved()).plan, null)
      await app.tap('#toast button')
      assert.equal(await app.page.locator('#week [data-do=look]').count(), 4)
      assert.equal((await app.saved()).plan, 'my-1')
    }),

    t.test('nothing stays of a schedule that was not written', async (t) => {
      const app = await open(t, { data: state('year') })
      await app.tap('#tabs [data-tab=week]')
      await app.tap('.new')
      await app.tap('#edit .back')
      assert.deepEqual((await app.saved()).plans, [])
      await app.tap('.new')
      await app.page.reload()
      assert.equal(await app.text('#edit h1'), 'اكتب جدولك')
      await app.tap('#tabs [data-tab=today]')
      assert.deepEqual((await app.saved()).plans, [])
      assert.equal(await app.title(), 'يوم السفلي')
    }),

    t.test('it opens again where it was left, when the phone closed it meanwhile', async (t) => {
      const app = await edit(t, { data: following() })
      await app.tap('#part-1-head')
      await app.tap('#part-s3-head')
      await app.page.clock.setFixedTime(new Date('2026-12-31T19:30:00+04:00'))
      await app.page.reload()
      assert.equal(await app.page.locator('.item.open').getAttribute('id'), 'part-s3')
      // Hours later, the exercises of the day are more important.
      await app.page.clock.setFixedTime(new Date('2027-01-01T18:00:00+04:00'))
      await app.page.reload()
      assert.equal(await app.title(), 'يوم الصدر')
      assert.equal(await app.page.locator('#edit').isVisible(), false)
    }),

    t.test('the schedule shows the week of its first day, with what was done', async (t) => {
      const sets = [{ step: 's2', x: 'barbell-bench', w: 60, r: 10, time: 1 }]
      const plan = mine([['يوم الصدر', [6, 4], 'barbell-bench'], ['', [1], 'pull-ups']], { start: '2026-12-23' })
      const app = await open(t, { data: following(plan, [{ id: 'a', plan: 'my-1', week: 1, at: 1, day: '2026-12-26', sets }]) })
      assert.equal(await app.title(), 'يوم الصدر')
      await app.tap('#tabs [data-tab=week]')
      const rows = async () => (await app.page.locator('.days > li').allInnerTexts()).map((row) => row.split('\n').map((part) => part.trim()).filter(Boolean).slice(0, 4).join(' | '))
      assert.deepEqual(await rows(), [
        'الأربعاء | راحة', 'الخميس | يوم الصدر | الصدر | اليوم', 'الجمعة | راحة', 'السبت | يوم الصدر | الصدر | تمرين واحد', 'الأحد | راحة', 'الاثنين | اليوم 2 | الظهر | تمرين واحد', 'الثلاثاء | راحة',
      ])
      assert.equal(await app.page.locator('[data-do=turn][data-by="1"]').isDisabled(), true)
      await app.tap('[data-do=turn][data-by="-1"]')
      assert.match((await rows())[3], /السبت \| يوم الصدر \| الصدر \| 26 ديسمبر/)
      assert.match((await rows())[1], /تمرين واحد/)
      await app.tap('.days > li:nth-child(6) summary')
      await app.tap('.days > li:nth-child(6) [data-do=day][data-key]')
      assert.equal(await app.title(), 'اليوم 2')
    }),

    t.test('one of the three plans is one tap away, and so is the way back', async (t) => {
      const app = await open(t, { data: following() })
      for (const [id, title] of [['front-back', 'يوم الأمامي'], ['my-1', 'يوم الصدر']]) {
        await app.tap('#tabs [data-tab=week]')
        await app.tap(`[data-do=look][data-id=${id}]`)
        await app.tap('[data-do=follow]')
        await app.tap('#tabs [data-tab=today]')
        assert.equal(await app.title(), title)
      }
    }),

    t.test('schedules and first days move to another phone with the backup', async (t) => {
      const app = await open(t, { data: { ...following(), starts: { year: { day: '2027-01-02', set: 5 } } } })
      const text = await app.page.evaluate(() => localStorage.getItem('tamarini'))
      const other = await open(t)
      await other.tap('#tabs [data-tab=log]')
      await other.tap('[data-id=settings]')
      await other.page.fill('#paste', JSON.stringify({ app: 'tamarini', ...JSON.parse(text) }))
      await other.tap('[data-do=restore]')
      assert.equal(await other.text('#toast'), 'رجع لك: جدول واحد')
      await other.tap('#tabs [data-tab=today]')
      assert.equal(await other.title(), 'يوم الصدر')
      assert.equal((await other.saved()).starts.year.day, '2027-01-02')
    }),

    t.test('nothing is wider than the screen, and everything is big enough to tap', async (t) => {
      const plan = mine([['يوم الصدر والكتف والتراي مع البطن', [6, 0, 1, 2, 3, 4, 5], ['dumbbell-neutral-high-incline-bench-press', { pair: true, note: 'و'.repeat(200) }], 'barbell-bench'], ['', [], 'pull-ups']], { name: 'جدول باسم طويل مرة على الشاشة' })
      for (const [width, height] of [[320, 568], [360, 640], [430, 932], [720, 900], [1100, 760]]) {
        const app = await open(t, { data: { ...following(plan), plans: [plan, { ...plan, id: 'my-2' }, { ...plan, id: 'my-3', name: '' }] }, width, height })
        for (const [name, steps] of Object.entries({
          today: [], schedule: ['#tabs [data-tab=week]', '.days summary'], date: ['[data-do=starting]'], editor: ['[data-do=write][data-id=my-1]'], day: ['#part-1-head'],
          exercise: ['#part-s2-head', '#more summary'], message: ['#part-4-head', '#on-6'], choosing: ['.add[data-do=find]'],
        })) {
          for (const step of steps) await app.tap(step)
          await app.fits(name)
        }
      }
      const start = await open(t, { data: { ...state(null), plans: [plan] }, width: 320, height: 568 })
      await start.fits('the start')
      await start.tap('[data-do=choose][data-id=year]')
      await start.fits('the first day')
    }),
  ])
})
