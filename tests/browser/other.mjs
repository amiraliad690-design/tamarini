import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { PLANS } from '../../js/plans.js'
import { assert, open, state } from './open.mjs'

const set = (step, x, w, r, more) => ({ step, x, w, r, time: 1, ...more })
const sessions = [
  { id: 'a', plan: 'year', week: 17, at: 0, day: '2026-12-26', sets: [set('0', 'barbell-bench', 100, 5, { heavy: true }), set('0', 'barbell-bench', 87.5, 8), set('1', 'smith-shoulder-press', 50, 8, { alt: true })] },
  { id: 'b', plan: 'year', week: 17, at: 4, day: '2026-12-31', sets: [set('0', 'leg-press', 200, 7, { heavy: true }), set('5b', 'farmers-carry', 30, 30, { unit: 'm' })] },
]

test('other screens', { concurrency: 4 }, async (t) => {
  await Promise.all([
    ...PLANS.map((plan) =>
      t.test(`the schedule of ${plan.id}, every week`, async (t) => {
        const app = await open(t, { data: state('year'), width: 360, height: 640 })
        await app.tap('#tabs [data-tab=week]')
        await app.tap(`[data-do=look][data-id=${plan.id}]`)
        while (await app.page.locator('[data-do=turn][data-by="-1"]').isEnabled()) await app.tap('[data-do=turn][data-by="-1"]')
        for (let week = 1; week <= plan.weeks; week++) {
          assert.match(await app.text('.weeks h2'), new RegExp(`الأسبوع ${week}\\s`))
          await app.page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
          assert.ok((await app.wide()) <= 0, `week ${week} is too wide`)
          if (week < plan.weeks) await app.tap('[data-do=turn][data-by="1"]')
        }
      }),
    ),

    t.test('another plan is followed from today, and a day of any plan can be opened', async (t) => {
      const app = await open(t, { data: state('year') })
      await app.tap('#tabs [data-tab=week]')
      await app.tap('[data-do=look][data-id=front-back]')
      await app.tap('.days > li:nth-child(2) summary')
      await app.tap('.days > li:nth-child(2) .items li:nth-child(3) button')
      assert.equal(await app.title(), 'يوم الخلفي')
      assert.equal(await app.page.locator('.step.open').getAttribute('id'), 'step-2')
      await app.tap('[data-do=back]')
      assert.equal(await app.title(), 'يوم السفلي')
      await app.tap('#tabs [data-tab=week]')
      await app.tap('[data-do=look][data-id=front-back]')
      await app.tap('[data-do=follow]')
      await app.tap('#tabs [data-tab=today]')
      assert.equal(await app.title(), 'يوم الأمامي')
      assert.deepEqual(((s) => [s.plan, s.since])(await app.saved()), ['front-back', '2026-12-31'])
    }),

    t.test('the first day of a plan can be changed, and taken back', async (t) => {
      const app = await open(t, { data: state('year') })
      const week = async () => (await app.text('.weeks h2')).trim()
      await app.tap('#tabs [data-tab=week]')
      assert.match(await app.text('.begin'), /البداية: السبت 5 سبتمبر 2026/)
      assert.match(await week(), /الأسبوع 17/)
      await app.tap('[data-do=starting]')
      await app.page.fill('#start-day', '2026-12-19')
      assert.equal(await app.text('#start-note'), 'اليوم بالأسبوع 2 من 52.')
      await app.tap('[data-do=save-start]')
      assert.match(await app.text('.begin'), /السبت 19 ديسمبر 2026/)
      assert.match(await week(), /الأسبوع 2/)
      await app.tap('#toast button')
      assert.match(await week(), /الأسبوع 17/)
      assert.deepEqual((await app.saved()).starts, {})
      // A plan that goes by the log has no first day until one is set.
      await app.tap('[data-do=look][data-id=front-back]')
      assert.match(await app.text('.begin'), /من أول تمرين تسجّله/)
    }),

    t.test('whoever never followed the plan of the year is asked when to begin', async (t) => {
      const app = await open(t, { data: state('front-back') })
      await app.tap('#tabs [data-tab=week]')
      await app.tap('[data-do=look][data-id=year]')
      await app.tap('[data-do=follow]')
      assert.equal(await app.title(), 'متى تبدأ؟')
      await app.tap('[data-do=unchoose]')
      assert.equal((await app.saved()).plan, 'front-back')
      await app.tap('[data-do=look][data-id=year]')
      await app.tap('[data-do=follow]')
      await app.tap('[data-do=begin]')
      assert.match(await app.text('.when'), /خطة السنة، \u2066?الأسبوع 1\u2069?/)
    }),

    t.test('the log: summary, date, delete and undo', async (t) => {
      const app = await open(t, { data: state('year', sessions) })
      await app.tap('#tabs [data-tab=log]')
      assert.equal(await app.page.locator('.sessions > li').count(), 2)
      await app.tap('.sessions > li:nth-child(2) summary')
      await app.tap('.sessions > li:nth-child(2) [data-do=copy]')
      const text = (await app.page.evaluate(() => navigator.clipboard.readText())).replace(/[\u2066-\u2069]/g, '')
      assert.equal(text, [
        'يوم البوش', 'السبت 26 ديسمبر 2026', 'خطة السنة، الأسبوع 17', '3 مجموعات', '',
        'بنش برس بالبار', 'Flat Barbell Bench Press', '100 × 5 ثقيلة، 87.5 × 8', '',
        'ضغط كتف جالس بجهاز السميث (ب)', 'Smith Seated Shoulder Press', '50 × 8',
      ].join('\n'))
      await app.tap('.sessions > li:nth-child(2) [data-do=date]')
      await app.page.locator('.sessions > li:nth-child(2) input[type=date]').fill('2026-12-27')
      assert.equal((await app.saved()).sessions[0].day, '2026-12-26')
      await app.tap('.sessions > li:nth-child(2) [data-do=move]')
      assert.deepEqual((await app.saved()).sessions.map((s) => s.day), ['2026-12-27', '2026-12-31'])
      await app.tap('.sessions summary')
      await app.tap('.sessions [data-do=delete]')
      assert.equal((await app.saved()).sessions.length, 1)
      await app.tap('#toast button')
      assert.equal((await app.saved()).sessions.length, 2)
    }),

    t.test('a session of another day can be opened and added to, without a timer', async (t) => {
      const app = await open(t, { data: state('year', sessions) })
      await app.tap('#tabs [data-tab=log]')
      await app.tap('.sessions > li:nth-child(2) summary')
      await app.tap('.sessions > li:nth-child(2) [data-do=session]')
      assert.equal(await app.title(), 'يوم البوش')
      assert.match(await app.text('.focus'), /26 ديسمبر 2026/)
      await app.tap('#save')
      assert.equal(await app.page.locator('#rest').isVisible(), false)
      const saved = (await app.saved()).sessions
      assert.deepEqual(saved.map((s) => [s.day, s.sets.length]), [['2026-12-26', 4], ['2026-12-31', 2]])
      await app.tap('[data-do=back]')
      assert.equal(await app.title(), 'يوم السفلي')
    }),

    t.test('on an iPhone it says first that it belongs on the home screen', async (t) => {
      for (const standalone of [false, true]) {
        const app = await open(t, { before: (page) => page.addInitScript((standalone) => Object.defineProperty(navigator, 'standalone', { value: standalone }), standalone) })
        const hint = app.page.getByText('ضيفه لشاشتك الرئيسية').locator('visible=true')
        assert.equal(await hint.count(), standalone ? 0 : 1)
        await app.tap('#tabs [data-tab=log]')
        await app.tap('[data-id=settings]')
        assert.equal(await hint.count(), standalone ? 0 : 1)
        await app.tap('#tabs [data-tab=week]')
        await app.tap('.new')
        assert.equal(await hint.count(), standalone ? 0 : 1)
      }
    }),

    t.test('the weights of every exercise', async (t) => {
      const app = await open(t, { data: state('year', sessions) })
      await app.tap('#tabs [data-tab=log]')
      await app.tap('[data-id=weights]')
      assert.equal(await app.page.locator('.weights > li').count(), 4)
      assert.match((await app.text('.weights')).replace(/[\u2066-\u2069]/g, ''), /أحسن مجموعة: 200 × 7/)
    }),

    t.test('a backup can be saved, and restored on another phone', async (t) => {
      const app = await open(t, { data: state('year', sessions) })
      await app.tap('#tabs [data-tab=log]')
      await app.tap('[data-id=settings]')
      const [download] = await Promise.all([app.page.waitForEvent('download'), app.tap('[data-do=backup]')])
      assert.match(download.suggestedFilename(), /^tamarini-\d{4}-\d\d-\d\d\.json$/)
      const path = await download.path()
      const other = await open(t)
      await other.tap('#tabs [data-tab=log]')
      await other.tap('[data-id=settings]')
      await other.page.setInputFiles('#file', path)
      await other.page.waitForFunction(() => JSON.parse(localStorage.getItem('tamarini')).sessions.length === 2)
      assert.equal((await other.saved()).plan, 'year')
      const third = await open(t)
      await third.tap('#tabs [data-tab=log]')
      await third.tap('[data-id=settings]')
      await third.page.fill('#paste', 'something else')
      await third.tap('[data-do=restore]')
      assert.match(await third.text('#toast'), /مو نسخة/)
      await third.page.fill('#paste', await readFile(path, 'utf8'))
      await third.tap('[data-do=restore]')
      assert.equal((await third.saved()).sessions.length, 2)
    }),

    t.test('nothing is wider than the screen, and everything is big enough to tap', async (t) => {
      for (const [width, height] of [[320, 568], [360, 640], [430, 932], [720, 900], [1100, 760]]) {
        const app = await open(t, { data: state('year', sessions), width, height })
        for (const [name, steps] of Object.entries({
          today: [], schedule: ['#tabs [data-tab=week]', '.days summary'], log: ['#tabs [data-tab=log]', '.sessions summary'],
          weights: ['[data-id=weights]', '.weights summary'], settings: ['[data-id=settings]'],
        })) {
          for (const step of steps) await app.tap(step)
          await app.fits(name)
        }
      }
    }),
  ])
})
