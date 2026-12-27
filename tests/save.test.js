import test from 'node:test'
import assert from 'node:assert/strict'
import { readCheckpoint, readProfile } from '../src/save.js'

const saved = {
  level: 2,
  fragments: 3,
  fish: 13,
  score: 808,
  shots: 2,
  hard: false,
  session: 32.25,
  medals: 1,
  errors: 0,
}

test('restore each leg on both shifts, keeping only game data', () => {
  for (const hard of [false, true])
    for (let level = 0; level <= 3; level++) {
      const data = { ...saved, level, hard, shots: level, medals: level, fragments: (1 << level) - 1 }
      assert.deepEqual(readCheckpoint({ ...data, extra: true }), data)
    }
  assert.deepEqual(readCheckpoint({ ...saved, fragments: 0 }), { ...saved, fragments: 0 })
})

test('reject partial, ill-typed and impossible saves', () => {
  for (const bad of [null, [], 0, true, 'test', {}, { level: 0 }]) assert.equal(readCheckpoint(bad), null)
  for (const bad of [
    { level: 4 },
    { shots: 1 },
    { medals: 3 },
    { fragments: 4 },
    { level: 3, shots: 3 },
    { errors: -1 },
    { score: '808' },
    { fish: 1.5 },
    { hard: 1 },
    { session: '32.25' },
    { session: NaN },
    { session: Infinity },
    { session: -1 },
  ]) {
    assert.equal(readCheckpoint({ ...saved, ...bad }), null)
  }
})

test('discard corrupt records independently', () => {
  assert.deepEqual(readProfile(null), { normal: 0, fast: 0, seen: false })
  assert.deepEqual(readProfile({ normal: 42, fast: 'bad', seen: 'false' }), {
    normal: 42,
    fast: 0,
    seen: false,
  })
  assert.deepEqual(readProfile({ normal: -1, fast: 18, seen: true }), { normal: 0, fast: 18, seen: true })
})
