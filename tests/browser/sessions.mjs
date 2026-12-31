// Trains every session of the plans from the first set to the last, and opens every motion.
import { test } from 'node:test'
import { EXERCISES } from '../../js/exercises.js'
import { PLANS } from '../../js/plans.js'
import { phaseOf, sessionOf } from '../../js/schedule.js'
import { assert, open, state } from './open.mjs'

/** The weeks that differ from each other. */
const WEEKS = { 'front-back': [1, 2, 6], 'push-pull-legs': [1, 2, 3, 4], year: [1, 8, 17, 33, 49, 50] }
const all = PLANS.flatMap((plan) =>
  WEEKS[plan.id].flatMap((week) => [...new Set(plan.order)].map((day) => ({ plan, week, at: plan.order.indexOf(day) }))),
)
// Each of the four parts runs in its own process.
const part = Number(process.env.PART ?? 0)
const mine = process.env.PART === undefined ? all : all.filter((_, i) => i % 4 === part)
/** The motions that were seen already. One look at each is enough. */
const shown = new Set()

test(`every session, part ${part}`, async (t) => {
  for (const { plan, week, at } of mine) {
    const session = sessionOf(plan, week, at)
    await t.test(`${plan.id}, week ${week}, ${session.day}`, async (t) => {
      const app = await open(t, { data: state(plan.id), live: { day: '2026-12-31', view: { plan: plan.id, week, at }, picks: {}, draft: {} } })
      const total = session.steps.reduce((n, step) => n + step.sets.length, 0)
      assert.equal(await app.title(), session.title)
      const seen = new Set()
      for (let i = 0; i < total; i++) {
        const key = (await app.page.locator('.step.open').getAttribute('id')).slice(5)
        if (!seen.has(key)) {
          seen.add(key)
          const { id } = session.steps.find((s) => s.key === key).options[0]
          if (!shown.has(id)) await app.page.waitForSelector(`#stage[data-state=${EXERCISES[id].clip ? 'ready' : 'none'}]`)
          shown.add(id)
        }
        if (!(await app.page.inputValue('#weight'))) await app.type('weight', 20)
        if (!(await app.page.inputValue('#reps'))) await app.type('reps', 10)
        await app.tap('#save')
      }
      assert.equal(seen.size, session.steps.length)
      assert.match(await app.text('#finish h2'), /خلّصت/)
      assert.match(await app.text('.count'), /كاملة/)
      const [{ sets }] = (await app.saved()).sessions
      assert.equal(sets.length, total)
      assert.equal(sets.filter((s) => s.heavy).length, session.steps.flatMap((s) => s.sets).filter((s) => s.heavy).length)
      assert.equal(phaseOf(plan, week).light && sets.some((s) => s.heavy) && !phaseOf(plan, week).top, false)
    })
  }
})
