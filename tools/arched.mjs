import { voices, billClatter } from '../src/acoustics.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height } from '../src/world/map.js'
import { race } from '../src/world/carousel.js'
import { perform } from '../src/world/rig.js'
import { groundAnimals } from '../src/world/footing.js'
import { surfaceSampler } from '../src/world/sculpt.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  cpu,
  ground,
  scene: new T.Scene(),
  height,
  animate: [],
  mounts: [],
  r: randomSeed(254),
  paints: [],
  cast: Array(246),
  block() {},
}
// The first three groups include the preceding fish and its rider.
race(w, 1, 3)
w.cast = w.cast.slice(246)
w.scene.updateMatrixWorld()
groundAnimals(w)
const [, , cat, rider, boar, partner, lead] = w.cast
assert.deepEqual(
  w.cast.map((a) => a.id),
  [247, 248, 249, 250, 251, 252, 253]
)
const tracks = voices(w).filter((s) => s.actor?.id >= 249)
assert.deepEqual(
  tracks.map((s) => s.name),
  ['purr', 'sigh', 'grunt', 'silk', 'croak']
)
assert(tracks.every((s) => s.cue && s.event))
const tail = cat.o.parent.children.find((o) => o.name.startsWith('Полосатый хвост')).geometry.attributes
  .position
const sides = cpu ? 10 : 16
const step = (tail.count / sides - 1) / 10
const eye = new T.Vector3(),
  centre = eye.clone(),
  v = eye.clone(),
  q = eye.clone()
const relative = new T.Matrix4()
const rows = [partner, lead].map(({ o }) => {
  const pos = o.geometry.attributes.position
  const contacts = []
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.023) contacts.push(i)
  assert(contacts.length > 24)
  return { o, pos, contacts }
})
const back = boar.o.geometry.clone().rotateX(Math.PI / 2)
const top = surfaceSampler(back, -0.21, 0.21)
let slip = 0,
  clearance = 9,
  loss = 0,
  needle = 0
const marks = lead.beast.clacks
const [period, cue] = lead.beast.voiceCue
const hz = 48000
const pcm = billClatter(
  {
    sampleRate: hz,
    createBuffer(_, n) {
      const data = new Float32Array(n)
      return { getChannelData: () => data }
    },
  },
  marks
).getChannelData(0)
assert(pcm.every((x) => Math.abs(x) < 1))
const times = Array.from({ length: 275 }, (_, i) => i / 10)
  .concat(marks.map((t) => t + cue))
  .sort((a, b) => a - b)
for (const t of times) {
  for (const update of w.animate) update(t)
  w.scene.updateMatrixWorld()
  perform(w, t, eye)
  for (const [k, { id }] of rider.body.arms.entries()) {
    centre.setScalar(0)
    for (let i = 0; i < sides; i++) centre.add(v.fromBufferAttribute(tail, (3 + k) * step * sides + i))
    centre.multiplyScalar(1 / sides)
    q.copy(rider.tailHands[k])
      .applyMatrix4(rider.b[id + 2])
      .applyMatrix4(rider.o.matrix)
    slip = Math.max(slip, q.distanceTo(centre))
    const face = v.fromArray(rider.body.face.origin).applyMatrix4(rider.b[3]).applyMatrix4(rider.o.matrix)
    clearance = Math.min(clearance, face.distanceTo(centre))
  }
  for (const { o, pos, contacts } of rows) {
    relative.copy(boar.b[1]).invert().multiply(o.matrix)
    const minima = [1, 1]
    for (const index of contacts) {
      const d = pos.getZ(index) > 0 ? 1 : 0
      v.fromBufferAttribute(pos, index).applyMatrix4(relative)
      const gap = v.y - top(v.x, -v.z)
      minima[d] = Math.min(minima[d], gap)
    }
    loss = Math.max(loss, ...minima.map(Math.abs))
  }
  if (marks.some((x) => x + cue === t)) {
    relative.copy(lead.b[4]).invert().multiply(lead.b[10])
    assert(relative.elements.every((x, i) => Math.abs(x - (i % 5 === 0 ? 1 : 0)) < 1e-6))
    const at = Math.round((t - cue) * hz)
    assert(pcm.subarray(at, at + 220).some((x) => Math.abs(x) > 0.16))
    if (at > 0) assert(pcm.subarray(at - 500, at).every((x) => x === 0))
    needle++
  }
}
console.log('Tail drift, distance to head, toe error, clicks', slip, clearance, loss, needle)
assert(slip < 0.00001 && clearance > 0.265)
assert(loss < 0.007)
assert.equal(needle, 7)
assert(period > 27)
