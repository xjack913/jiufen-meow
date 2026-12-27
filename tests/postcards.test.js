import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cards, collected, createAlbum, picture } from '../src/postcards.js'
import { heroVisible, hurtDuration } from '../src/pace.js'

test('ten illustrated postcards each have a title, message and local WebP', () => {
  assert.equal(cards.length, 10)
  assert.equal(new Set(cards.map((c) => c[0])).size, 10)
  const files = new Set()
  cards.forEach(([title, note], i) => {
    assert.ok(title && note && note.length <= 32)
    const file = readFileSync(new URL('../docs/' + picture(i + 1), import.meta.url))
    assert.equal(file.toString('ascii', 8, 12), 'WEBP')
    files.add(file.toString('base64'))
  })
  assert.equal(files.size, 10)
})
test('a reunion always adds exactly one card until full, ordinary endings never add one', () => {
  const data = new Map()
  const store = () => ({ getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) })
  for (let n = 1; n <= 10; n++) {
    const album = createAlbum(store, n > 1)
    assert.equal(album.finish(false).count, n - 1)
    assert.deepEqual(album.finish(true), { count: n, added: true, persisted: true })
  }
  assert.deepEqual(createAlbum(store, true).finish(true), { count: 10, added: false, persisted: true })
})
test('returning players get one retrospective card and blocked storage keeps session progress', () => {
  for (const bad of [null, {}, [], true, -1, 11, Infinity, '8', 0.5]) assert.equal(collected(bad, false), 0)
  const album = createAlbum(() => {
    throw new Error('Storage unavailable')
  }, true)
  assert.equal(album.sync(), 1)
  assert.deepEqual(album.finish(true), { count: 2, added: true, persisted: false })
  assert.equal(album.sync(), 2)
})
test('three hit blinks remain visible at different render rates and offsets', () => {
  for (const dt of [0.091, 1 / 30, 1 / 60])
    for (const offset of [0, 0.25, 0.5, 0.75]) {
      let blinks = 0,
        was = true
      for (let t = dt * offset; t < hurtDuration; t += dt) {
        const now = heroVisible(true, hurtDuration - t, false)
        if (was && !now) blinks++
        was = now
        assert.ok(heroVisible(false, hurtDuration - t, false))
        assert.ok(heroVisible(true, hurtDuration - t, true))
      }
      assert.equal(blinks, 3)
      assert.ok(heroVisible(true, 0, false))
    }
})
