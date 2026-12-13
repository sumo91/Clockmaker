import { test } from 'node:test'
import assert from 'node:assert/strict'
import { opening, rounds, swap, timeline } from '../src/rules.js'

const win = swap(opening(), 10, 9)

test('one beat changes the outcome, including a same-beat pickup and block', () => {
  const layout = opening()
  const fail = timeline(layout, rounds[0])
  assert.deepEqual(
    fail.map((s) => s.stage),
    [1, 1, 1, 2, 2, 2, 3, 3, 3, 3],
  )
  assert.equal(fail.at(-1).failed, true)
  assert.equal(fail.at(-1).tick, 9)
  assert.equal(layout[10], 'gear')
  const frames = timeline(win, rounds[0])
  assert.equal(frames.length, 12)
  assert.equal(frames[9].beforeAttack, 1)
  assert.equal(frames[9].defended, 1)
  assert.equal(frames[9].shields, 0)
  assert.deepEqual(frames[8].worms, [2])
  assert.deepEqual(frames[9].worms, [-1])
  assert.deepEqual(timeline(layout, rounds[0]), fail)
})

test('a broken link prevents collection, a single shield fails against armor', () => {
  const noRain = timeline(swap(win, 0, 3), rounds[0])
  assert.equal(noRain[3].stage, 1)
  assert.equal(noRain[6].ok, false)
  assert.equal(noRain[9].failed, true)
  const heavy = timeline(swap(win, 9, 7), rounds[1]).at(-1)
  assert.equal(heavy.beforeAttack, 1)
  assert.equal(heavy.failed, true)
})

for (const choice of ['echo', 'glass']) {
  test(choice + ' can handle armor and both final attacks through legal swaps', () => {
    const second = swap(win, 9, 7)
    second[8] = choice
    assert.equal(timeline(second, rounds[1])[8].defended, 2)
    assert.equal(timeline(second, rounds[2]).at(-1).failed, true)
    const final = swap(swap(swap(second, 6, 5), 7, 6), 8, choice === 'echo' ? 7 : 10)
    const frames = timeline(final, rounds[2])
    assert.deepEqual(
      frames.filter((s) => s.defended).map((s) => s.tick),
      [6, 10],
    )
    assert.equal(frames[6].light, choice === 'glass')
    assert.equal(frames[7].shields, choice === 'echo' ? 1 : 0)
    assert.equal(frames[10].light, false)
    assert.equal(frames[11].failed, false)
  })
}

test('no free echo across a gap and no stockpiling for the second attack', () => {
  const layout = swap(swap(win, 6, 4), 9, 5)
  layout[7] = 'echo'
  assert.equal(timeline(layout, rounds[2])[7].ok, false)
  const early = timeline(swap(layout, 7, 6), rounds[2])
  assert.equal(early[6].defended, 2)
  assert.equal(early[10].failed, true)
})

test('stored sunlight can also defend first and leave the fruit for the second impact', () => {
  const layout = swap(swap(win, 6, 5), 9, 10)
  layout[6] = 'glass'
  const frames = timeline(layout, rounds[2])
  assert.equal(frames[6].defended, 1)
  assert.equal(frames[6].stage, 3)
  assert.equal(frames[6].light, false)
  assert.equal(frames[10].defended, 1)
  assert.equal(frames[10].stage, 4)
  assert.equal(frames[11].failed, false)
})
