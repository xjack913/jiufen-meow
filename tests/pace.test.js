import test from 'node:test'
import assert from 'node:assert/strict'
import { targetPace, nextPace, impactPace, maxBoost, visibleOnRoute, crossRow } from '../src/pace.js'

test('fish build a capped bonus, even when several are collected in quick succession', () => {
  let pace = 1
  for (let streak = 1; streak <= 12; ++streak) {
    assert.equal(targetPace(streak), 1 + Math.min(streak, 8) * 0.05)
    const next = nextPace(pace, streak, 1 / 30)
    assert.ok(next > pace && next <= maxBoost)
    pace = next
  }
  assert.equal(nextPace(pace, 12, 1), 1.4)
})

test('a crash costs speed immediately, then recovers without restoring the streak', () => {
  for (const fps of [12, 30, 60, 120]) {
    let pace = impactPace
    assert.equal(pace, 0.62)
    for (let i = 0; i < 2 * fps; i++) {
      const next = nextPace(pace, 0, 1 / fps)
      assert.ok(next >= pace && next <= 1)
      pace = next
      if (i === Math.floor(0.25 * fps)) assert.ok(pace < 0.91)
    }
    assert.equal(pace, 1)
    assert.ok(nextPace(pace, 1, 0.1) > 1)
  }
})

test('only a collected fish disappears in view, and passed objects outlive the chase camera', () => {
  for (const type of ['fish', 'film', 'crate', 'rail', 'parcel']) {
    for (const collected of [true, false]) {
      const item = { type, collected, resolved: true }
      for (const ahead of [0.05, -0.42, -1, -2.5]) {
        assert.equal(visibleOnRoute(item, ahead), !(type === 'fish' && collected))
      }
      assert.equal(visibleOnRoute(item, -4), false)
    }
  }
})

test('mirrored double crates leave one lane, a rail needs a jump in every lane', () => {
  for (const side of [1, -1]) {
    const crates = [
      { type: 'crate', lane: 0 },
      { type: 'crate', lane: side },
    ]
    assert.ok(crossRow(crates, -side, 0))
    assert.ok(!crossRow(crates, side / 2, 0))
    assert.ok(!crossRow(crates, side, 0))
    assert.ok(crossRow(crates, side, 0.5))
  }
  for (const lane of [-1, 0, 1]) {
    assert.ok(!crossRow([{ type: 'rail' }], lane, 0))
    assert.ok(crossRow([{ type: 'rail' }], lane, 0.78))
  }
})
