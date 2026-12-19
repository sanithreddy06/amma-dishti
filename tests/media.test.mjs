import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { dimensions, cropBox, trimmed } from '../src/media.ts'
import { script, phase, words, characters, styles } from '../src/dialogue.ts'
test('all 12 combinations have 15 distinct bilingual lines, each with audio', () => {
  for (const c of characters.keys())
    for (const s of styles.keys()) {
      let last
      for (let n = 0; n < 3; n++) {
        const seq = script(c, s)
        assert.equal(seq.length, 15)
        assert.equal(new Set(seq).size, 15)
        assert.notEqual(last, seq[3])
        last = seq[3]
        for (const k of seq) {
          assert.ok(words[k][0].length && words[k][1].length)
          assert.ok(statSync('public/voice/' + k + '.mp3').size > 8000)
        }
      }
    }
  assert.deepEqual(
    Array.from({ length: 15 }, (_, i) => phase(i)),
    [0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 4],
  )
})
test('crop never leaves image', () => {
  for (const [w, h] of [
    [3000, 450],
    [960, 1200],
    [120, 120],
  ])
    for (const z of [1, 1.36, 3])
      for (const shift of [-7, 0, 3]) {
        const [x, y, size] = cropBox(w, h, { x: shift, y: -shift, z })
        assert.ok(x >= 0 && y >= 0 && x + size <= w + 1e-7 && y + size <= h + 1e-7)
      }
})
test('rejects invalid headers and reads WebP with and without alpha', () => {
  assert.throws(() => dimensions(new DataView(new ArrayBuffer(20))))
  const size = (name) =>
    dimensions(new DataView(Uint8Array.from(readFileSync('public/art/' + name + '.webp')).buffer))
  assert.deepEqual(size('amma'), [1254, 1254])
  assert.deepEqual(size('poses'), [1536, 1024])
})
test('silence removal, normalization, and silent clip rejection', () => {
  const a = new Float32Array(4000)
  assert.throws(() => trimmed(a, 1000))
  a.fill(-0.1, 1000, 3000)
  const trimmedClip = trimmed(a, 1000)
  assert.equal(trimmedClip.length, 2160)
  assert.ok(Math.abs(trimmedClip[500] + 0.88) < 0.001)
})
