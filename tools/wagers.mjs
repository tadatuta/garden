import assert from 'node:assert/strict'
import * as T from 'three'
import { bettors } from '../src/world/bettors/index.js'
import { perform } from '../src/world/rig.js'
import { detail } from '../src/forms.js'
import { voices } from '../src/acoustics.js'
import { X, Z } from '../src/world/map.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const taps = []
let draws = 0
const w = {
  cpu,
  scene: new T.Scene(),
  paints: [],
  cast: Array(171),
  animate: [],
  block() {},
  r(low) {
    // Exercise both paths of the old placement filter. Terrain detail
    // changes how many positions the original shared generator rejected.
    draws++
    if (low === 1391) return draws <= (cpu ? 14 : 6) ? 1483 : 1391
    if (low === 838) return 926
    return low
  },
  cue(name, o) {
    assert.equal(name, 'catch')
    taps.push(o.position.clone())
  },
}
const die = new T.Object3D()
die.scale.setScalar(0.89)
w.scene.add(die)
w.cast = bettors(w, die)
assert.equal(draws, cpu ? 82 : 90)
const count = cpu ? 17 : 21
assert.equal(w.cast.length, count)
assert.equal(new Set(w.cast.map((a) => a.character.name)).size, count)
const sounds = voices(w).filter((s) => s.actor)
assert.equal(new Set(sounds.map((s) => s.cue[1])).size, count)
assert(sounds.every((s) => s.event && s.cue[0] === 21))
w.scene.updateMatrixWorld()
const eye = new T.Vector3(X(1540), 2, Z(938))
const hand = new T.Vector3(),
  dir = new T.Vector3(),
  last = new T.Vector3(),
  inverse = new T.Matrix4()
const pads = [w.cast[1], w.cast[5]].map((a) =>
  a.body.arms.map(({ finger }) => {
    const { position: p, joints: j } = a.o.geometry.attributes
    const tips = []
    for (let i = 0; i < p.count; i++)
      if (j.getY(i) === finger && j.getZ(i) === 255) tips.push(new T.Vector3().fromBufferAttribute(p, i))
    assert(tips.length)
    const world = new T.Matrix4()
    return () => {
      world.multiplyMatrices(a.o.matrixWorld, a.b[finger]).premultiply(inverse)
      let gap = Infinity
      for (const point of tips) {
        hand.copy(point).applyMatrix4(world)
        if (Math.abs(hand.x) < 0.47 && Math.abs(hand.z) < 0.47) gap = Math.min(gap, -0.5 - hand.y)
      }
      return gap
    }
  })
)
let low = Infinity,
  high = -Infinity,
  speed = 0,
  rise = 0
const track = w.cast.filter((a) => a.study)
assert.equal(track.length, 4)
const peaks = track.map(() => 0)
for (let i = 0; i <= 1260; i++) {
  const t = i / 30
  perform(w, t, eye)
  track.forEach((a, k) => {
    peaks[k] = Math.max(peaks[k], a.fixation)
  })
  w.throwDie(t)
  die.updateMatrixWorld()
  assert(die.matrixWorld.elements.every(Number.isFinite))
  if (i) speed = Math.max(speed, die.position.distanceTo(last) * 30)
  last.copy(die.position)
  rise = Math.max(rise, die.position.y)
  const u = (t + 0.529) % 21
  const index =
    (u >= 1.49 && u <= 5.12) || (u >= 13.22 && u <= 15)
      ? 1
      : (u >= 6.57 && u <= 11.68) || u >= 16.42
        ? 0
        : -1
  if (index < 0) continue
  inverse.copy(die.matrixWorld).invert()
  for (const getGap of pads[index]) {
    const mm = getGap() * 0.89 * 1000
    low = Math.min(low, mm)
    high = Math.max(high, mm)
  }
}
assert.equal(taps.length, 8)
assert(taps.every((p, i) => !i || p.distanceTo(taps[i - 1]) > 7))
console.log({ low, high, speed, rise, peaks })
assert(peaks.every((v) => v > 0.2))
assert(low >= -1 && high <= 16 && speed < 13 && rise > 5)
