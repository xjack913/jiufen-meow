import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const site = new URL('../docs/', import.meta.url)
const read = (name) => readFileSync(new URL(name, site), 'utf8')

test('every local texture is available under the game path', () => {
  const textures = JSON.parse(read('../src/textures.json'))
  const assets = readdirSync(new URL('assets/', site)).map((name) => 'assets/' + name)
  assert.equal(assets.length, 23)
  assert.deepEqual(Object.values(textures).sort(), assets.sort())
  const js = read('game.js')
  for (const path of assets) assert.ok(js.includes(path))
})

test('page uses local scripts and styles with no inline handlers', () => {
  const html = read('index.html')
  assert.match(html, /Content-Security-Policy/)
  assert.match(html, /script-src 'self'/)
  assert.doesNotMatch(html, /unsafe-inline|unsafe-eval|\son\w+=|\sstyle=|<style\b/i)
  assert.deepEqual(
    [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]),
    ['./boot.js', './game.js?v=3'],
  )
  assert.match(html, /href="\.\/style\.css\?v=3"/)
  for (const file of [
    'boot.js',
    '../src/game.js',
    '../src/save.js',
    '../src/pace.js',
    '../src/postcards.js',
    '../src/post-office.js',
    '../src/courier.js',
    '../src/neighbors.js',
  ]) {
    assert.doesNotMatch(read(file), /innerHTML|outerHTML|insertAdjacentHTML|document\.write\(/)
  }
})
