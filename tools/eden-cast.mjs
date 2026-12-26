import assert from 'node:assert/strict'
import * as T from 'three'
import { bearing, locate, voices } from '../src/acoustics.js'
import { cuts } from '../src/foley.js'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { transplant } from '../src/world/art.js'
import { creation } from '../src/world/creation.js'
import { eden } from '../src/world/eden.js'
import { height } from '../src/world/map.js'
import { tawny } from '../src/world/tawny.js'

// Only the left panel's characters, with the same placement as in towers.js.
const cpu = !process.argv.includes('--full')
detail(cpu)
const w = {
  cpu,
  scene: new T.Scene(),
  paints: [],
  animate: [],
  cast: [],
  r: randomSeed(7934),
  after: [],
  ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  blocks: [],
  block(...args) {
    this.blocks.push(args)
  },
}
const p = w.ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
transplant(w, tawny, 216, 546, 1.07, 0, -10)
creation(w)
eden(w)
for (const fn of w.after) fn()
w.scene.updateMatrixWorld()
const sources = voices(w).filter((s) => s.object)
const beasts = w.cast.filter((a) => a.beast)
const faces = w.cast.find((a) => a.faces)
assert.equal(faces.faces.length, 3)
const trio = sources.filter((s) => s.actor === faces)
assert.deepEqual(
  trio.map((s) => +(s.cue[1] + 0.29).toFixed(2)),
  [2.24, 4.12, 5.84]
)
assert.equal(new Set(trio.map((s) => s.pitch)).size, 3)
for (const [i, s] of trio.entries()) {
  assert(s.event && s.bone === faces.b[faces.faces[i].slot])
  assert(s.point.distanceTo(new T.Vector3(...faces.faces[i].origin)) > 1)
}
const breaths = [32, 33, 34].map((j) => {
  const weights = faces.o.geometry.attributes.joints
  assert(
    weights.array.some((q, k) => k % 3 !== 2 && q === j),
    'unused breathing joint ' + j
  )
  return { j, poses: new Set() }
})
assert.equal(beasts.length, 52)
assert.equal(sources.length, 62)
const hunter = beasts.find((a) => a.beast.passenger)
const pair = sources.filter((s) => s.actor === hunter)
assert.equal(pair.length, 2)
assert.deepEqual(
  pair.map((s) => s.cue),
  [
    [16.42, 5.7],
    [16.42, 10.91],
  ]
)
assert.equal(pair[1].bone, hunter.b[21])
assert.equal(pair[1].name, 'croak')
const anchors = []
w.scene.traverse((o) => {
  if (!o.voiceAnchor) return
  anchors.push(o)
  assert.equal(sources.filter((s) => s.object === o.voiceAnchor).length, 1, o.name)
})
assert.equal(anchors.length, 6)
const joints = { elephant: 19, macaque: 2, porcupine: 1, rabbit: 1, reader: 2, flyingFish: 1, bird: 3 }
for (const a of beasts) {
  const source = sources.find((s) => s.actor === a)
  const j =
    (a.u === 274 && a.v === 373) || (a.u === 178 && a.v === 935)
      ? 5
      : (joints[a.beast.kind] ?? a.beast.voiceJoint ?? 4)
  if (a.beast.voiceCue) {
    assert(source.event && source.cue[0] > source.cue[1] && source.cue[1] >= 0, a.o.name)
    assert.deepEqual(source.cue, a.beast.voiceCue)
  }
  assert.equal(source.bone, a.b[j], a.o.name)
  const attr = a.o.geometry.attributes.joints
  assert(
    attr.array.some((q, i) => i % 3 !== 2 && q === j),
    a.o.name
  )
}
const cat = w.scene.getObjectByName('Добыча кошки')
const tongue = w.scene.getObjectByName('Змея на пальме').voiceAnchor
const tails = w.scene.getObjectsByProperty('name', 'Рулевые перья')
assert.equal(tails.length, 3)
for (const mesh of [cat, tongue, ...tails]) assert(mesh.geometry.index.count < 1152)
const eye = new T.Vector3(-53, 1.7, 30),
  q = new T.Vector3(),
  camera = new T.PerspectiveCamera()
const bounds = sources.map(() => new T.Box3())
let flick = 0,
  hand = 0
for (let i = 0; i <= 420; i++) {
  const t = i / 20
  for (const fn of w.animate) fn(t, eye)
  for (const a of w.cast) a.update(a, t, eye)
  w.scene.updateMatrixWorld()
  assert(cat.position.distanceTo(q.set(1.398, 0.927, 0.058).applyMatrix4(cat.parent.actor.b[5])) < 1e-5)
  flick = Math.max(flick, tongue.scale.z)
  for (const { j, poses } of breaths) {
    const mat = faces.b[j].elements
    assert(mat.every(Number.isFinite))
    poses.add(mat.map((x) => x.toFixed(5)).join(','))
  }
  hand = Math.max(hand, Math.abs(faces.b[31].elements[1]))
  for (const [index, s] of sources.entries()) {
    locate(s, q)
    assert(Number.isFinite(q.lengthSq()))
    bounds[index].expandByPoint(q)
  }
}
for (const { j, poses } of breaths) assert(poses.size > 40, 'static chest ' + j)
assert(flick > 0.95 && hand > 0.1)
for (const [i, s] of sources.entries()) {
  const name = s.actor?.o.name || anchors.find((o) => o.voiceAnchor === s.object)?.name
  assert(cuts[s.name] && (!s.second || cuts[s.second]), name)
  const travel = bounds[i].getSize(q).length()
  assert(travel > 0.01, name + ' displacement ' + travel)
  locate(s, q)
  camera.position.copy(q)
  camera.position.x -= 1
  assert(bearing(camera, q, s.range).side > 0.5)
  camera.position.x += 2
  assert(bearing(camera, q, s.range).side < -0.5)
  camera.position.z += s.range
  assert.equal(bearing(camera, q, s.range).gain, 0)
}
console.log(
  cpu ? 'lite' : 'full',
  sources.length,
  'moving sources, 421 frames, anchors',
  anchors.map((o) => o.name)
)
