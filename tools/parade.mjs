import assert from 'node:assert/strict'
import * as T from 'three'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height } from '../src/world/map.js'
import { race } from '../src/world/carousel.js'
import { train } from '../src/world/train/index.js'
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
  cast: Array(190),
  block() {},
}
race(w, 0, train[0].length)
w.cast = w.cast.slice(190)
const people = w.cast.filter((a) => a.seat)
assert.equal(people.length, train[0].length + train[0].filter((role) => role.behind).length)
assert(people.every((a) => a.character?.cue && a.body.feminine === false))
const [cherry, mallow, sloe] = people.slice(5)
assert.equal(mallow.mount, sloe.mount)
assert.equal(mallow.mount.beast.kind, 'boar')
assert(cherry.character.cue[1] > cherry.mount.beast.voiceCue[1])
assert(mallow.character.cue[1] > mallow.mount.beast.voiceCue[1])
assert(sloe.character.cue[1] > mallow.character.cue[1])
assert(sloe.character.cue[1] < mallow.character.cue[0])
const leaf = cherry.o.getObjectByName('Вишня на шёлковом валике')
assert(leaf)
const shader = { defines: { ARTICULATED: true }, uniforms: { bones: {} } }
const jay = w.cast.find((a) => a.beast?.kind === 'bird')
const peacock = w.resonators.peacock.parent
function support(fowler, bird, size) {
  const plumage = bird.geometry.attributes.position
  const toes = []
  for (let i = 0; i < plumage.count; i++)
    if (plumage.getY(i) < 0.0002) toes.push(new T.Vector3().fromBufferAttribute(plumage, i))
  assert(toes.length > 3)
  const head = fowler.body.face
  const radius = size * head.h
  const perch = new T.Matrix4()
  return () => {
    perch
      .multiplyMatrices(fowler.o.matrix, fowler.b[head.slot])
      .multiply(head.frame)
      .invert()
      .multiply(bird.matrix)
    for (const foot of toes) {
      vec.copy(foot).applyMatrix4(perch)
      assert(Math.abs(vec.y - 1.19 * head.h) < 0.00016, bird.name + ' detached foot')
      assert(Math.hypot(vec.x, vec.z + 0.057 * head.h) < radius, bird.name + ' outside the rush ring')
    }
  }
}
const ivoryFeet = support(people[3], jay.o, 0.68)
const fisher = w.cast.find((a) => a !== jay && a.beast?.kind === 'bird')
assert(fisher)
const roller = w.cast.find((a) => a.id === 226)
assert.equal(roller.beast.kind, 'bird')
const grainFeet = support(people[17], roller.o, 0.73)
const divingFeet = support(people[12], fisher.o, 0.73)
const blueFeet = support(people[8], peacock, 0.79)
let cries = 0
const carrier = people[2]
const fish = carrier.o.getObjectByName('Тёмный линь')
assert(fish)
const silk = people[10]
const pike = silk.o.getObjectByName('Серебряная щука')
assert(pike)
const loads = [
  [carrier, fish],
  [silk, pike],
]
let slaps = 0
let snaps = 0
w.cue = (name, at) => {
  if (name === 'peacock') {
    assert.equal(at.parent, peacock)
    cries++
    return
  }
  if (name === 'pike') {
    assert.equal(at.parent, pike.getObjectByName('Хвост щуки'))
    assert(at.parent.rotation.y > 0.22)
    slaps++
    return
  }
  assert.equal(name, 'tench')
  assert.equal(at.parent, fish)
  snaps++
}
w.scene.updateMatrixWorld()
groundAnimals(w)
const sounds = voices(w).filter((s) => s.actor)
assert.equal(sounds.length, w.cast.length)
assert.equal(sounds[0].name, 'whinny')
assert(sounds.every((s) => s.cue && s.event))
console.log(people.map((a) => [a.o.name, a.seat.y]))
function sampler(horse) {
  const rotated = new T.BufferGeometry()
    .setAttribute('position', horse.attributes.position.clone())
    .setIndex(horse.index)
  const support = []
  const all = horse.index.array
  for (let i = 0; i < all.length; i += 3) {
    if (horse.attributes.position.getY(all[i]) < 1.99) support.push(all[i], all[i + 1], all[i + 2])
  }
  rotated.setIndex(support).rotateX(Math.PI / 2)
  return surfaceSampler(rotated, -0.535, 0.535)
}
const eye = new T.Vector3(),
  vec = eye.clone(),
  vec2 = eye.clone(),
  undo = new T.Matrix4()
const stats = people.map((a) => {
  const { position: p, joints: j } = a.o.geometry.attributes
  const samples = []
  for (let i = 0; i < p.count; i++) {
    if (![1, 19, 22].includes(j.getX(i)) || p.getY(i) > 0.09 || p.getY(i) < -0.31) continue
    samples.push({
      v: new T.Vector3().fromBufferAttribute(p, i),
      b: a.b[j.getX(i)],
      c: a.b[j.getY(i)],
      f: j.getZ(i) / 255,
    })
  }
  return { coat: sampler(a.mount.o.geometry), samples, low: Infinity, high: -Infinity }
})
// The lateral coat envelope stops short of the antlers. Sample high
// points in the animated head frame of every horned mount, including
// the backward sweep of the goat's horns next to the blackberry.
const horns = people
  .filter((a) => ['goat', 'stag', 'unicorn'].includes(a.mount.beast.kind))
  .map((a) => {
    const { position: p, joints: j } = a.mount.o.geometry.attributes
    const tips = []
    for (let i = 0; i < p.count; i++) {
      if (j.getX(i) === 4 && p.getY(i) > a.mount.beast.eye + 0.071)
        tips.push(new T.Vector3().fromBufferAttribute(p, i))
    }
    assert(tips.length > 0)
    return { a, tips, head: Infinity, fruit: Infinity }
  })
const holder = people.find((a) => a.tailGrip)
const pilot = people.find((a) => a.pillion?.additional)
assert(holder && pilot)
assert.equal(holder.mount.beast.kind, 'chimera')
assert.equal(sounds.find((s) => s.actor === holder).id, 56)
assert.equal(sounds.at(-1).actor, pilot.pillion)
assert.equal(holder.id, 246, 'Do not shift later portraits when adding a passenger')
assert.equal(new Set(w.cast.map((a) => a.id)).size, w.cast.length)
const tail = holder.o.parent.getObjectByName('Хвост с петлёй в ладони')
const stalk = pilot.o.parent.getObjectByName('Усик с поникшей кистью')
const bell = pilot.o.parent.getObjectByName('Пять лепестков над двумя всадниками')
const { position: plume, joints: feather } = holder.mount.o.geometry.attributes
const feelers = []
for (let k = 0; k < plume.count; k++) {
  if (feather.getX(k) !== 4 || ![6, 7].includes(feather.getY(k))) continue
  if (plume.getY(k) < holder.mount.beast.eye + 0.123) continue
  feelers.push([new T.Vector3().fromBufferAttribute(plume, k), feather.getY(k), feather.getZ(k) / 255])
}
assert(feelers.length)
let clearance = Infinity,
  opening = 0,
  contact = 0
function offerings() {
  const p = tail.geometry.attributes.position
  const row = cpu ? 9 : 14
  const at = (cpu ? 5 : 8) * 7 * row
  vec.set(0, 0, 0)
  for (let k = at; k < at + row; k++) vec.add(vec2.fromBufferAttribute(p, k))
  vec2.copy(holder.tailGrip).applyMatrix4(holder.b[15]).applyMatrix4(holder.o.matrix)
  contact = Math.max(contact, vec.multiplyScalar(1 / row).distanceTo(vec2))
  undo.multiplyMatrices(holder.o.matrix, holder.b[holder.body.face.slot]).multiply(holder.b[28]).invert()
  for (const [point, bone, weight] of feelers) {
    vec
      .copy(point)
      .applyMatrix4(holder.mount.b[4])
      .lerp(vec2.copy(point).applyMatrix4(holder.mount.b[bone]), weight)
      .applyMatrix4(undo)
    clearance = Math.min(clearance, vec.length())
  }
  bell.updateMatrix()
  for (const a of [pilot, pilot.pillion]) {
    undo.copy(bell.matrix).invert().multiply(a.o.matrix)
    for (const { wrist, elbow, knuckle, id } of a.body.arms) {
      vec
        .fromArray(wrist)
        .applyMatrix4(a.b[id + 1])
        .applyMatrix4(undo)
      vec2.fromArray(elbow).applyMatrix4(a.b[id]).applyMatrix4(undo)
      // Project the forearm to the narrowest ring, allowing for its radius.
      vec.lerp(vec2, T.MathUtils.clamp(vec.y / (vec.y - vec2.y), 0, 1))
      opening = Math.max(opening, Math.hypot(vec.x / 0.62, vec.z / 0.394))
      if (a === pilot.pillion)
        assert(
          vec
            .fromArray(knuckle)
            .applyMatrix4(a.b[id + 2])
            .applyMatrix4(a.o.matrix)
            .distanceTo(stalk.position) < 0.119
        )
    }
  }
}
const exchanges = new Set()
const noticed = new Set()
const guide = people[0]
for (let i = 0; i <= 540; i++) {
  const t = i / 15
  for (const update of w.animate) update(t)
  w.scene.updateMatrixWorld()
  // Cross the lead rider’s sightline once and then allow the gaze to return.
  if (t < 2)
    eye
      .fromArray(guide.body.face.origin)
      .add(vec.set(0.54, -0.28, 0.61))
      .applyMatrix4(guide.o.matrixWorld)
  else eye.set(1.24, 1.82, -16.8)
  perform(w, t, eye)
  offerings()
  for (const a of people) {
    if (a.listening > 0.8) exchanges.add(a)
    if (a.noticedAt !== undefined) noticed.add(a)
  }
  for (const a of w.cast)
    assert(
      a.b.every((mat) => mat.elements.every(Number.isFinite)),
      a.o.name
    )
  for (const s of sounds) assert(locate(s, vec).distanceTo(s.actor.o.parent.position) < 6)
  leaf.onBeforeRender(null, null, null, null, shader)
  const joints = shader.uniforms.bones.value
  assert.notEqual(joints[13], cherry.b[13])
  assert(joints[14].elements.every(Number.isFinite))
  for (const [parent, tip, knot] of [
    [3, 13, [0.105, 3.32, -0.057]],
    [13, 14, [0.037, 4.666, -0.469]],
  ]) {
    vec.fromArray(knot).applyMatrix4(cherry.b[28])
    vec2.copy(vec).applyMatrix4(joints[parent])
    assert(vec.applyMatrix4(joints[tip]).distanceTo(vec2) < 0.00001, 'Detached cherry stalk')
  }
  for (const [carrier, fish] of loads) {
    const { face } = carrier.body
    vec
      .set(0, 1.13 * face.h, -0.065 * face.h)
      .applyMatrix4(face.frame)
      .applyMatrix4(carrier.b[face.slot])
    assert(vec.distanceTo(fish.position) < 0.0001)
    for (const arm of carrier.body.arms) {
      vec.fromArray(arm.wrist).applyMatrix4(carrier.b[arm.id + 2])
      vec2.fromArray(arm.shoulder).applyMatrix4(carrier.b[2])
      assert(vec.distanceTo(vec2) < 0.632, 'Arm extended beyond reach')
    }
  }
  for (const a of people)
    for (const { thigh, ankle } of a.body.legs) {
      vec.fromArray(ankle).applyMatrix4(a.b[thigh + 1])
      vec2.fromArray(ankle).applyMatrix4(a.b[thigh + 2])
      assert(vec.distanceTo(vec2) < 0.00001, 'ankle detached')
      assert(vec2.applyMatrix4(a.o.matrix).y > 0.45, 'foot below belly')
    }
  grainFeet()
  divingFeet()
  ivoryFeet()
  blueFeet()
  if (i % 3 !== 0) continue
  for (const stat of horns) {
    const { a, tips } = stat
    undo
      .multiplyMatrices(a.o.matrix, a.b[a.body.face.slot])
      .multiply(a.b[28])
      .invert()
      .multiply(a.mount.b[4])
    for (const tip of tips) {
      vec.copy(tip).applyMatrix4(undo)
      stat.head = Math.min(stat.head, vec.lengthSq())
      if (a.id === 209) {
        vec.y -= 2.387
        vec.z += 0.057
        stat.fruit = Math.min(stat.fruit, vec.lengthSq())
      }
    }
  }
  for (const [index, a] of people.entries()) {
    const stat = stats[index]
    undo.copy(a.mount.b[1]).invert().multiply(a.o.matrix)
    let gap = Infinity
    for (const { v, b, c, f } of stat.samples) {
      vec.copy(v).applyMatrix4(b).lerp(vec2.copy(v).applyMatrix4(c), f).applyMatrix4(undo)
      if (Math.abs(vec.z) > 0.48 || vec.x > 0.38) continue
      gap = Math.min(gap, vec.y - stat.coat(vec.x, -vec.z, -Infinity))
    }
    stat.low = Math.min(stat.low, gap)
    stat.high = Math.max(stat.high, gap)
  }
}
console.log(
  'Saddle gaps, mm',
  stats.map(({ low, high }) => [1000 * low, 1000 * high])
)
for (const stat of stats) assert(stat.low >= 0 && stat.high < 0.014)
console.log('Feather clearance, wrist offset, grip error', clearance, opening, contact)
assert(clearance > 1, 'Feather touched face')
assert(opening < 1, 'Forearm touches the petals')
assert(contact < 0.00001, 'Tail left the hand')
assert.equal(snaps, 3)
assert.equal(cries, 2)
assert.equal(slaps, 2)

const paired = people.filter((a) => a.pilot || a.pillion)
assert(paired.length > 0 && paired.every((a) => exchanges.has(a)), 'Missing response in a pair')
assert(noticed.has(guide), 'No glance at the visitor')
assert(
  [...noticed].every((a) => a.freeLook),
  'Rider turned under a heavy offering'
)
console.log(exchanges.size, 'listening riders,', noticed.size, 'riders acknowledged the visitor')
for (const { a, head, fruit } of horns) {
  console.log(a.o.name, 'horn clearance in head radii', Math.sqrt(head), Math.sqrt(fruit))
  assert(head > 1, 'Horn touched forehead of ' + a.o.name)
  assert(fruit > 1.48 ** 2, 'Horn touched berry')
}
