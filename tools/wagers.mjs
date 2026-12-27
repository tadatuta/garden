import assert from 'node:assert/strict'
import * as T from 'three'
import { diceTable } from '../src/world/hell.js'
import { trestle } from '../src/world/wagers/trestle.js'
import { bettors } from '../src/world/bettors/index.js'
import { perform } from '../src/world/rig.js'
import { detail } from '../src/forms.js'
import { voices } from '../src/acoustics.js'
import { arrange } from '../src/world/arrangement.js'
import { X, Z, height, base } from '../src/world/map.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const taps = []
let draws = 0
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const vertices = ground.attributes.position
for (let i = 0; i < vertices.count; i++) vertices.setY(i, height(vertices.getX(i), vertices.getZ(i)))
const w = {
  ground,
  height,
  blocks: [],
  cpu,
  scene: new T.Scene(),
  paints: [],
  cast: Array(171),
  animate: [],
  block(...ball) {
    this.blocks.push(ball)
  },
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
w.cast = bettors(w, die, trestle(w, diceTable(w)))
arrange(w)
assert.equal(draws, cpu ? 82 : 90)
const count = cpu ? 17 : 21
assert.equal(w.cast.length, count)
assert.equal(new Set(w.cast.map((a) => a.character.name)).size, count)
const sounds = voices(w).filter((s) => s.actor)
assert.equal(new Set(sounds.map((s) => s.cue[1])).size, count)
assert(sounds.every((s) => s.event && s.cue[0] === 21))
for (const { actor, gain, pitch, bone } of sounds) {
  assert.equal(gain, actor.character.gain)
  assert.equal(pitch, actor.character.rate)
  assert.equal(bone, actor.b[actor.body.face.slot])
  assert(actor.b[27].elements[15] > 6.5)
}
w.scene.updateMatrixWorld()
const eye = new T.Vector3(X(1540), 2, Z(938))
const hand = new T.Vector3(),
  last = new T.Vector3(),
  rotation = new T.Quaternion(),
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
assert.equal(track.length, count)
// The neighbouring heads exchange a breath, a turn and an answer.
const speaker = track[9],
  listener = track[6]
assert.equal(speaker.focusTarget, listener)
assert(speaker.study(speaker.character.cue[1]).fix > 0.7)
assert(listener.study(speaker.character.cue[1] + 0.57).yaw < -0.1)
const intake = listener.study(listener.character.cue[1] + 0.24)
assert(intake.part > 0.37 && intake.breath < -0.2)
for (const a of track) {
  const [mark, delay, , power] = a.character.answer
  const t = [0.961, 6.041, 12.691, 15.891][mark] + delay
  assert(a.study(t + 0.22).startle >= 0.75 * power)
  assert(a.study(t + 0.53).reach >= 0.99 * power)
}
// The new figures stand behind the upper edge of the tipped table.
// Sweep a sphere around all eight corners during each of the four throws.
const behind = new T.Box3(new T.Vector3(-1.5, -0.01, -1.9), new T.Vector3(1.35, 3.2, 0.62))
const raised = new T.Box3(new T.Vector3(-2.91, -0.01, -2.7), new T.Vector3(-1.3, 2.53, -0.26))
// The pointed tip and both tufts sit higher than the three small dice.
const endBoard = new T.Box3(new T.Vector3(-6.83, -0.01, -3.035), new T.Vector3(-4.02, 3.08, -1.745))
const axis = new T.Vector3(0, 1, 0)
const table = new T.Vector3(X(1483), base(1483, 936), Z(936))
const centre = new T.Vector3(-0.531, 2.17, 0.64)
const ball = new T.Vector3()
let clearance = Infinity
const peaks = track.map(() => 0)
for (let i = 0; i <= 1260; i++) {
  const t = i / 30
  perform(w, t, eye)
  track.forEach((a, k) => {
    peaks[k] = Math.max(peaks[k], a.fixation)
  })
  w.throwDie(t)
  die.updateMatrixWorld()
  ball.copy(die.position).sub(table).applyAxisAngle(axis, -0.11).sub(centre)
  clearance = Math.min(
    clearance,
    Math.min(raised.distanceToPoint(ball), behind.distanceToPoint(ball), endBoard.distanceToPoint(ball)) -
      die.scale.x * 0.51 * Math.sqrt(3)
  )
  assert(die.matrixWorld.elements.every(Number.isFinite))
  if (i) speed = Math.max(speed, die.position.distanceTo(last) * 30)
  if (i) assert(rotation.angleTo(die.quaternion) < 0.27, 'die snaps in flight')
  rotation.copy(die.quaternion)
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
    const mm = getGap() * die.scale.x * 1000
    low = Math.min(low, mm)
    high = Math.max(high, mm)
  }
}
assert.equal(taps.length, 8)
assert(taps.every((p, i) => !i || p.distanceTo(taps[i - 1]) > 7))
console.log({ low, high, speed, rise, peaks })
assert(peaks.every((v) => v > 0.2))
assert(low >= -1 && high <= 3 && speed < 13 && rise > 5)

assert(clearance > 0.05, 'flight at candle ' + clearance)
console.log('Clearance at candle', clearance)
