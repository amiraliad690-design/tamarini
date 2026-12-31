import { test } from 'node:test'
import { assert, open, state } from './open.mjs'

const set = (step, x, w, r, more) => ({ step, x, w, r, time: 1, ...more })
const parallel = { concurrency: 4 }

test('today', parallel, async (t) => {
  await Promise.all([
    t.test('the first start asks for the plan and the first day, and remembers them', async (t) => {
      const app = await open(t)
      assert.equal(await app.title(), 'أي برنامج ماشي عليه الحين؟')
      assert.equal(await app.page.locator('.plans [data-do=choose]').count(), 3)
      await app.tap('[data-do=choose][data-id=year]')
      assert.equal(await app.title(), 'متى تبدأ؟')
      await app.tap('[data-do=begin]')
      assert.equal(await app.title(), 'يوم السفلي')
      assert.match(await app.text('.when'), /خطة السنة، \u2066?الأسبوع 1\u2069?/)
      await app.ready()
      await app.page.reload()
      assert.equal(await app.title(), 'يوم السفلي')
      assert.match(await app.text('.when'), /الأسبوع 1\u2069?/)
      const { plan, starts } = await app.saved()
      assert.deepEqual([plan, Object.keys(starts), starts.year.day], ['year', ['year'], '2026-12-31'])
    }),

    t.test('a plan can begin on the date it was written with, on another day, or later', async (t) => {
      const app = await open(t)
      await app.tap('[data-do=choose][data-id=year]')
      assert.match(await app.text('.plans button:nth-child(2)'), /من 5 سبتمبر 2026[^]*اليوم بالأسبوع 17 من 52/)
      await app.tap('.plans button:nth-child(2)')
      assert.match(await app.text('.when'), /الأسبوع 17/)
      assert.deepEqual((await app.saved()).starts, {})

      const later = await open(t)
      await later.tap('[data-do=choose][data-id=front-back]')
      await later.page.fill('#begin-day', '2026-12-05')
      assert.equal(await later.text('#begin-note'), 'اليوم بالأسبوع 4 من 6.')
      await later.page.fill('#begin-day', '2027-01-02')
      assert.equal(await later.text('#begin-note'), 'يبدأ السبت 2 يناير.')
      await later.tap('[data-do=unchoose]')
      assert.equal(await later.title(), 'أي برنامج ماشي عليه الحين؟')
      await later.tap('[data-do=choose][data-id=front-back]')
      await later.page.fill('#begin-day', '2027-01-02')
      await later.tap('[data-do=begin-other]')
      assert.equal(await later.title(), 'يبدأ السبت')
      assert.match(await later.text('.band'), /أول تمرين: يوم الأمامي، السبت 2 يناير/)
    }),

    t.test('a logged set stays after the app is closed, with the rest that is running', async (t) => {
      const app = await open(t, { data: state('front-back') })
      assert.equal(await app.title(), 'يوم الأمامي')
      assert.match(await app.text('#save'), /الثقيلة، 1 من 4/)
      await app.tap('#save')
      assert.match(await app.text('#toast'), /اكتب الوزن/)
      assert.equal((await app.saved()).sessions.length, 0)
      await app.type('weight', '112.5')
      await app.type('reps', '7')
      await app.tap('#save')
      assert.equal(await app.count(), 1)
      assert.equal(await app.text('#rest-time'), '2:00')
      assert.equal(await app.page.inputValue('#weight'), '100') // a tenth less after the heavy set
      await app.page.clock.setFixedTime(new Date('2026-12-31T18:00:30+04:00'))
      await app.page.reload()
      assert.equal(await app.count(), 1)
      assert.equal(await app.text('#rest-time'), '1:30')
      const [{ plan, week, at, day, sets }] = (await app.saved()).sessions
      assert.deepEqual({ plan, week, at, day }, { plan: 'front-back', week: 1, at: 0, day: '2026-12-31' })
      assert.deepEqual([sets[0].x, sets[0].w, sets[0].r, sets[0].heavy], ['hack-squat', 112.5, 7, true])
    }),

    t.test('a slow press on the button right after typing is not lost', async (t) => {
      const app = await open(t, { data: state('front-back') })
      for (const [count, weight] of [[1, '80'], [2, '75']]) {
        await app.type('weight', weight)
        const { x, y, width, height } = await app.page.locator('#save').boundingBox()
        await app.page.mouse.move(x + width / 2, y + height / 2)
        await app.page.mouse.down()
        await app.page.waitForTimeout(400)
        await app.page.mouse.up()
        assert.equal(await app.count(), count)
      }
    }),

    t.test('two quick taps log one set', async (t) => {
      const app = await open(t, { data: state('front-back'), quick: false })
      await app.type('weight', '80')
      await app.page.locator('#save').dblclick()
      assert.equal(await app.count(), 1)
      await app.page.waitForTimeout(450)
      await app.tap('#save')
      assert.equal(await app.count(), 2)
    }),

    t.test('the rest goes on while another day is open', async (t) => {
      const app = await open(t, { data: state('front-back') })
      await app.type('weight', '80')
      await app.tap('#save')
      await app.tap('#tabs [data-tab=week]')
      await app.tap('.days > li:nth-child(2) summary')
      await app.tap('.days > li:nth-child(2) [data-do=day]')
      assert.equal(await app.title(), 'يوم الخلفي')
      assert.match(await app.text('#rest-text'), /بعدها المجموعة 2/)
    }),

    t.test('the rest counts down, then says to start, and can be longer or skipped', async (t) => {
      const app = await open(t, { data: state('front-back'), day: null, before: (page) => page.clock.install({ time: new Date('2026-12-31T18:00:00+04:00') }) })
      await app.type('weight', '100')
      await app.tap('#save')
      await app.page.clock.runFor(20_000)
      assert.match(await app.text('#rest-time'), /1:(39|40)/)
      await app.tap('#rest-more')
      await app.page.clock.runFor(1000)
      assert.match(await app.text('#rest-time'), /1:5[34]/)
      await app.page.clock.runFor(120_000)
      assert.match(await app.text('#rest-text'), /تقدر تبدأ، ولك لين\s*\u2066?3:00/)
      await app.tap('#rest-skip')
      assert.equal(await app.page.locator('#rest').isVisible(), false)
    }),

    t.test('a superset goes from one exercise to the other without rest', async (t) => {
      const app = await open(t, { data: state('front-back'), live: { day: '2026-12-31', picks: {}, draft: {}, open: '5' } })
      await app.type('weight', '10')
      await app.tap('#save')
      assert.equal(await app.page.locator('.step.open').getAttribute('id'), 'step-6')
      assert.equal(await app.page.locator('#rest').isVisible(), false)
      await app.type('weight', '20')
      await app.tap('#save')
      assert.equal(await app.page.locator('.step.open').getAttribute('id'), 'step-5')
      assert.equal(await app.text('#rest-time'), '1:30')
    }),

    t.test('a set can be changed, removed and brought back', async (t) => {
      const day = '2026-12-31'
      const app = await open(t, { data: state('front-back', [{ id: 'a', plan: 'front-back', week: 1, at: 0, day, sets: [set('0', 'hack-squat', 100, 7, { heavy: true }), set('0', 'hack-squat', 90, 9)] }]) })
      assert.equal(await app.count(), 2)
      await app.tap('[data-do=edit][data-i="1"]')
      assert.equal(await app.page.inputValue('#weight'), '90')
      await app.type('weight', '92.5')
      await app.tap('.card .go')
      assert.equal((await app.saved()).sessions[0].sets[1].w, 92.5)
      assert.equal(await app.count(), 2)
      await app.tap('[data-do=edit][data-i="0"]')
      await app.tap('[data-do=remove]')
      assert.deepEqual((await app.saved()).sessions[0].sets.map((s) => s.w), [92.5])
      await app.tap('#toast button')
      assert.deepEqual((await app.saved()).sessions[0].sets.map((s) => s.w), [100, 92.5])
      assert.equal(await app.count(), 2)
    }),

    t.test('the alternative shows its own motion and is marked in the log', async (t) => {
      const app = await open(t, { data: state('year') })
      await app.ready()
      assert.equal(await app.text('.step.open .en'), 'Leg Press')
      await app.tap('.choices button:nth-child(2)')
      assert.equal(await app.text('.step.open .en'), 'Smith Machine Squat')
      await app.ready()
      await app.type('weight', '80')
      await app.tap('#save')
      const [session] = (await app.saved()).sessions
      assert.equal(session.sets[0].x, 'smith-squat')
      assert.equal(session.sets[0].alt, true)
      assert.equal(await app.text('.step.open .en'), 'Smith Machine Squat') // it stays for the next set
    }),

    t.test('last time comes back, and says when it is time for more', async (t) => {
      const last = { id: 'a', plan: 'year', week: 17, at: 0, day: '2026-12-26', sets: [set('0', 'barbell-bench', 100, 6, { heavy: true }), ...[8, 8, 8].map((r) => set('0', 'barbell-bench', 87.5, r))] }
      const app = await open(t, { data: state('year', [last]), live: { day: '2026-12-31', view: { plan: 'year', week: 18, at: 0 }, picks: {}, draft: {} } })
      assert.equal(await app.page.inputValue('#weight'), '100')
      assert.match(await app.text('.card dl'), /السبت 26 ديسمبر/)
      assert.match(await app.text('.raise'), /زِد الوزن/)
      await app.tap('.raise button')
      assert.equal(await app.page.inputValue('#weight'), '102.5')
      assert.equal(await app.page.inputValue('#reps'), '4')
      await app.tap('#save')
      assert.equal(await app.page.inputValue('#weight'), '87.5')
      assert.match(await app.text('.raise'), /بكل المجموعات/)
      const { sessions } = await app.saved()
      assert.deepEqual([sessions[1].week, sessions[1].at, sessions[1].day], [18, 0, '2026-12-31'])
    }),

    t.test('plus and minus, a long press, and Arabic digits', async (t) => {
      const app = await open(t, { data: state('year'), day: null, before: (page) => page.clock.install({ time: new Date('2026-12-31T18:00:00+04:00') }) })
      await app.type('weight', '٦٢٫٥')
      const plus = app.page.locator('[data-for=weight][data-by="1"]')
      await plus.click()
      assert.equal(await app.page.inputValue('#weight'), '65')
      await app.tap('[data-for=weight][data-by="-1"]')
      assert.equal(await app.page.inputValue('#weight'), '62.5')
      await plus.dispatchEvent('pointerdown')
      await app.page.clock.runFor(420 + 5 * 110 + 20)
      await plus.dispatchEvent('pointerup')
      await plus.dispatchEvent('click')
      assert.equal(await app.page.inputValue('#weight'), '75')
      await app.tap('#save')
      assert.equal((await app.saved()).sessions[0].sets[0].w, 75)
    }),

    t.test('a day of rest says so, and still lets you train', async (t) => {
      const app = await open(t, { data: state('year'), day: '2027-01-01T18:00:00' })
      assert.equal(await app.title(), 'اليوم راحة')
      assert.match(await app.text('.band'), /الجاية: يوم البوش، السبت 2 يناير/)
      assert.equal(await app.page.locator('.step.open').count(), 0)
      await app.tap('#open-0')
      await app.type('weight', '80')
      await app.tap('#save')
      assert.equal(await app.title(), 'يوم البوش')
      assert.equal(await app.count(), 1)
    }),

    t.test('the week of rest at the end of the year', async (t) => {
      const app = await open(t, { data: state('year'), day: '2027-08-30T18:00:00' })
      assert.equal(await app.title(), 'اليوم راحة')
      assert.match(await app.text('#head'), /مشي وسباحة/)
      await app.tap('#tabs [data-tab=week]')
      assert.match(await app.text('.weeks'), /الأسبوع/)
    }),

    t.test('muscles and mistakes show on the figure', async (t) => {
      const app = await open(t, { data: state('year') })
      await app.ready()
      await app.page.waitForSelector('[data-do=mistake]')
      await app.tap('[data-do=mistake]')
      assert.equal(await app.text('#stage-name span'), 'ركبك تدخل لداخل')
      await app.tap('[data-form=right]')
      assert.equal(await app.text('#stage-name span'), 'الأداء الصح')
      await app.tap('[data-form=off]')
      assert.equal(await app.page.locator('#form').isVisible(), false)
      await app.tap('[data-do=muscle]')
      assert.equal(await app.text('#stage-name span'), 'مقدمة الفخذ')
    }),

    t.test('it works without 3D, and says so', async (t) => {
      const app = await open(t, {
        data: state('year'),
        before: (page) => page.addInitScript(() => (HTMLCanvasElement.prototype.getContext = () => null)),
      })
      await app.page.waitForSelector('#stage[data-state=none]')
      assert.match(await app.text('#stage-note'), /التسجيل يشتغل عادي/)
      await app.type('weight', '80')
      await app.tap('#save')
      assert.equal(await app.count(), 1)
    }),

    t.test('a motion that does not download can be tried again', async (t) => {
      let broken = true
      const app = await open(t, {
        data: state('year'),
        before: (page, context) => context.route('**/motion/clips/**', (route) => (broken ? route.abort() : route.continue())),
      })
      await app.page.waitForSelector('#stage[data-state=failed]')
      broken = false
      await app.tap('#retry')
      await app.ready()
    }),

    t.test('it still logs where the browser keeps nothing', async (t) => {
      const app = await open(t, {
        before: (page) => page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('SecurityError') } })),
      })
      await app.tap('[data-do=choose][data-id=year]')
      await app.tap('[data-do=begin]')
      assert.match(await app.text('.band'), /ما ينحفظ/)
      await app.type('weight', '80')
      await app.tap('#save')
      assert.equal(await app.count(), 1)
    }),
  ])
})
