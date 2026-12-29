import { checkFallingWater, checkRiver, checkSpectators } from './lib/motion-check.mjs'
import { round as choirRound } from '../src/world/choir/response.js'
import { scenes } from '../src/world/scenes/index.js'
import { voices, locate, hoofbeats } from '../src/acoustics.js'
import { cuts } from '../src/foley.js'
import { terrainY } from '../src/world/grove.js'
import { point, project, waterline } from '../src/cove/studio.js'
import { gunzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import { readLevels } from '../src/world/reductions.js'
import { levelCache } from './level-cache.mjs'
import { assemble } from '../src/world/index.js'
import { views, closeUps, entrance } from '../src/world/map.js'
import { ready, walker } from '../src/walker.js'
import * as T from 'three'
import assert from 'node:assert/strict'
await ready
const cpu = !process.argv.includes('--full')
const handheld = process.argv.includes('--phone')
if (handheld)
  assert(cpu && !process.argv.includes('--update'), 'Phone tests use the lite cache read-only')
const refresh = process.argv.includes('--update')
  ? await levelCache(cpu, !process.argv.includes('--fresh'))
  : null
const cache =
  refresh?.cache ??
  (process.argv.includes('--fresh')
    ? undefined
    : readLevels(gunzipSync(await readFile('public/world/' + (cpu ? 'lite' : 'full') + '.idx'))))
const size = cache?.size
console.time('Assemble world')
const options = { handheld }
if (process.argv.includes('--baked')) {
  assert(
    !handheld && !refresh && !process.argv.includes('--fresh'),
    'Use --baked only for read-only desktop runs'
  )
  const { readBaked } = await import('./lib/baked.mjs')
  options.baked = await readBaked(cpu)
  console.log('Prebuilt landscape groups', [...options.baked.keys()])
}
// Time stages in the same pass that exercises the entrances. Node RSS is
// a development diagnostic, not a measurement of the iOS GPU process.
const stages = assemble({ render() {}, setRenderTarget() {} }, cpu, undefined, cache, 'near', options)
const labels =
  'setup light land towers creation eden city hell carousel fruits garden details routes levels shore shadows meadow optics'.split(
    ' '
  )
let state,
  step = 0,
  mark = performance.now()
do {
  state = stages.next()
  if (process.argv.includes('--profile')) {
    const now = performance.now()
    const { rss, arrayBuffers } = process.memoryUsage()
    console.log(
      labels[step++],
      Math.round(now - mark) + ' ms',
      Math.round(rss / 2 ** 20) + ' MiB RSS',
      Math.round(arrayBuffers / 2 ** 20) + ' MiB buffers'
    )
    mark = now
  }
} while (!state.done)
const w = state.value
checkRiver(w)
checkSpectators(w)
console.log('Process peak RSS', Math.round(process.resourceUsage().maxRSS / 1024), 'MiB')
assert.equal(new Set(w.cast.map((a) => a.key)).size, w.cast.length, 'Duplicate actor key')
assert(
  w.cast.some((a) => a.key === 'garden/@1057,780'),
  'Missing flower bearer'
)
options.baked = undefined
console.timeEnd('Assemble world')
if (handheld && cache) assert.equal(cache.size, 0, 'Release the mobile source levels before drawing')
else if (!refresh) assert.equal(cache?.size, size, 'Stale indices, rebuild with npm run levels')
function checkGarden(w) {
  const shells = []
  w.scene.traverse((o) => {
    if (o.name === 'Синяя скорлупа' || o.name === 'Синяя скорлупа за купальщиками') shells.push(o)
  })
  assert.equal(shells.length, 1, 'Blue shell swimmer appears twice')
  assert.ok(shells[0].userData.foley)
  assert.equal(shells[0].children.filter((o) => o.name.endsWith(' · кисть')).length, 2)
  assert.equal(shells[0].children.filter((o) => o.name.endsWith(' · голова')).length, 1)
  const acrobat = w.cast.find((a) => a.pose === 'balance')
  const arch = w.scene.getObjectByName('Полый розовый дворец')
  const close = closeUps.crystal.balance
  assert(acrobat && arch && close.flight)
  const down = new T.Vector3(0, -1, 0)
  for (const { ankle, thigh } of acrobat.body.legs) {
    const foot = new T.Vector3(...ankle).applyMatrix4(acrobat.o.matrixWorld)
    const gap = new T.Raycaster(foot, down).intersectObject(arch, false)[0]?.distance
    assert(gap > 0.048 && gap < 0.113, 'Support for ankle ' + thigh + ' at ' + gap)
  }
  const plants = w.scene.getObjectByName('Растительность склонов')
  assert.equal(plants.children.length, 7)
  let total = 0
  const transform = new T.Matrix4()
  for (const layer of plants.children) {
    assert(layer.isInstancedMesh && layer.count > 0)
    for (let i = 0; i < layer.count; i++) {
      layer.getMatrixAt(i, transform)
      const root = new T.Vector3().setFromMatrixPosition(transform)
      const gap = terrainY(w.ground, root.x, root.z) - root.y
      assert(gap > -0.001 && gap < 0.15, layer.name)
      if (root.z > 52) assert(Math.abs(root.x) > 3.35)
    }
    total += layer.count
  }
  console.log('Hillside plants', total)
  const elephant = w.scene.getObjectByName('Слон в роще')
  w.scene.updateMatrixWorld()
  w.detailAt(elephant.position, 0)
  const far = w.scene.getObjectByName('Дальние склоны')
  const sum = (group) => group.children.reduce((count, o) => count + o.count, 0)
  assert.equal(sum(far) + sum(plants), total)
  assert(sum(far) > sum(plants) && sum(plants) > 0)
  const gaps = []
  for (const fore of [-1, 1])
    for (const side of [-1, 1]) {
      const centre = elephant.localToWorld(new T.Vector3(fore * 1.27 + 0.13 * side, 0, 0.729 * side))
      const y = terrainY(w.ground, centre.x, centre.z)
      const up = new T.Raycaster(new T.Vector3(centre.x, y - 1, centre.z), new T.Vector3(0, 1, 0))
      const sole = up.intersectObject(elephant, false)[0].point.y
      gaps.push([centre.y - 0.038 * elephant.scale.y - y, sole - y].map((x) => Math.round(1000 * x)))
      assert(Math.abs(sole - y) < 0.075 && sole < y)
    }
  console.log('Feet, mm [level stance, fitted]', gaps)
  const flights = w.scene.children.filter((o) => o.material === w.flightPaint)
  assert.equal(
    flights.reduce((n, o) => n + o.count, 0),
    293
  )
  for (const f of w.animate) f(0)
  const falls = w.scene.getObjectsByProperty('name', 'Падающая вода')
  const counts = falls.map((jet) => {
    const { flow } = jet.geometry.attributes
    // All particles from one spout share the nozzle phase.
    return new Set(Array.from({ length: flow.count }, (_, i) => flow.getZ(i))).size
  })
  assert.deepEqual(counts.sort(), [1, 1, 2, 5])
  checkFallingWater(falls, (t) => {
    for (const f of w.animate) f(t)
  })
  for (const f of w.animate) f(0)
  const strokes = flights.map((o) => o.geometry.attributes.stroke.array.slice())
  for (const f of w.animate) f(0.13)
  for (const [i, o] of flights.entries()) {
    const wing = o.geometry.attributes.stroke.array
    assert(wing.every(Number.isFinite))
    for (const j of [0, 1]) {
      const changes = wing.filter((x, k) => k % 2 === j && Math.abs(x - strokes[i][k]) > 0.1)
      assert(changes.length > o.count * 0.34)
    }
  }
}
checkGarden(w)
function countTriangles(name) {
  const { x, z } = views[name]
  w.detailAt(new T.Vector3(x, w.height(x, z) + 1.61, z), 0)
  let total = 0
  w.scene.traverse((o) => {
    const g = o.geometry
    if (!g?.index) return
    const n = g.attributes.position.count
    assert.ok(
      g.index.array.every((i) => i < n),
      o.name
    )
    total += g.index.count / 3
  })
  return total
}
const distant = countTriangles('world')
const close = countTriangles('rookery')
assert.ok(close > distant * 1.15)
assert.equal(countTriangles('world'), distant)
console.log('Distance detail', distant, close)
const sources = voices(w)
const details = sources.filter((s) => s.detail)
// The full crowd includes four more people before the garden.
const cluster = w.scene.getObjectByName('Луг · тёмно-синяя виноградная гроздь')
assert(cluster)
assert.equal(cluster.parent.name, 'Луг · носильщик винограда')
const rustles = details.filter((s) => s.object === cluster)
assert.equal(rustles.length, 1)
assert.equal(rustles[0].name, 'brush')
assert.deepEqual(rustles[0].cue, [16.74, 4.52])
assert.equal(
  rustles[0].id,
  Math.max(...sources.filter((s) => s.id > 0 && s.id < 10001).map((s) => s.id)),
  'Insert the grape rustle after the original sound bank'
)
const keyedDetails = details.filter((s) => s.detailKey)
assert.deepEqual(keyedDetails.map((s) => s.detailKey).sort(), [
  'blue/fork',
  'creation/thicket',
  'crystal/thread',
  'rivers/azure-shoot',
  'rivers/berry-answer',
  'rivers/berry-laugh',
  'rivers/berry-question',
  'rivers/berry-rest',
  'rivers/berry-whisper',
  'rivers/calyx',
  'rivers/east-breath',
  'rivers/east-call',
  'rivers/east-paddle',
  'rivers/east-pearl',
  'rivers/east-reply',
  'rivers/east-visor',
  'rivers/moon-tree',
  'rivers/prone',
  'rivers/ridge-answer',
  'rivers/ridge-call',
  'rivers/sniff',
  'rivers/thorn-hoop',
])
assert.equal(new Set(keyedDetails.map((s) => s.id)).size, keyedDetails.length)
assert.equal(
  details.filter((s) => s.object !== cluster && !s.detailKey).length,
  Object.keys(scenes).length
)
for (const s of details) {
  const centre = locate(s, new T.Vector3())
  assert(centre.toArray().every(Number.isFinite), s.object.name)
  console.log(s.object.name, s.name, ...centre.toArray().map((x) => x.toFixed(1)), s.range)
}
const actors = new Set(sources.map((s) => s.actor))
const pointOfSound = new T.Vector3()
// Most voices use a bone palette. Some are directly attached to a moving
// part of a larger sculpture (the giraffe's muzzle, the snake's tongue).
const owners = new Set(sources.map((s) => s.owner).filter(Boolean))
for (const a of w.cast) {
  assert(
    actors.has(a) || owners.has(a.o.parent) || a.o.children.some((child) => owners.has(child)),
    a.o.name
  )
}
// These cues are authored against coordinates on the panel. Catch a
// moved or dropped actor, a discontinuity at the loop or an invalid channel.
const studies = w.cast.filter((a) => a.study)
assert.equal(
  studies.filter((a) => !a.character?.response && !a.supper && !a.dance && !a.ice && !a.choir && !a.wager)
    .length,
  86
)
assert.equal(studies.filter((a) => a.character?.response).length, 12)
assert.equal(studies.filter((a) => a.supper).length, 4)
assert.equal(studies.filter((a) => a.dance).length, 5)
assert.equal(studies.filter((a) => a.ice).length, 11)
assert.equal(studies.filter((a) => a.choir).length, 28)
assert.equal(studies.filter((a) => a.wager).length, cpu ? 17 : 21)
const limits = {
  reach: 1,
  yaw: 0.15,
  pitch: 0.1,
  tilt: 0.07,
  brow: 0.32,
  smile: 0.32,
  breath: 0.4,
  fix: 1,
  squint: 0.4,
  part: 0.45,
  incline: 0.045,
  leftCurl: 0.24,
  rightCurl: 0.24,
  blink: 1,
  startle: 1,
}
for (const actor of studies) {
  let peak = 0
  let prev = actor.wager
    ? { ...actor.study(21) }
    : actor.choir
      ? { ...actor.study(choirRound) }
      : actor.dance || actor.ice
        ? actor.study(actor.character.cue[0])
        : {}
  const label = [actor.u, actor.v].join(',')
  const fps =
    actor.wager || actor.choir || actor.character?.response || actor.dance || actor.ice ? 160 : 30
  const duration = actor.choir
    ? choirRound
    : actor.wager || actor.character?.response || actor.supper || actor.dance || actor.ice
      ? actor.character.cue[0]
      : Math.max(30, actor.character?.cue?.[0] ?? 0)
  for (let frame = 0; frame <= duration * fps; frame++) {
    const cue = actor.study(frame / fps)
    for (const [field, value] of Object.entries(cue)) {
      assert(Math.abs(value) <= limits[field], label + ' ' + field)
      if (field === 'fix') {
        assert(value >= -1e-12, label + ' negative fixation')
        const target = actor.focusTarget
        if (value > 0.01) {
          const point = typeof target === 'function' ? target() : target
          assert(point?.isObject3D || point?.body?.face || point?.isVector3, label + ' missing target')
          if (point.isVector3) assert(Number.isFinite(point.lengthSq()), label + ' invalid landmark')
        }
      }
      if (frame === 0) assert(Math.abs(value - (prev[field] ?? 0)) < 1e-6, label)
      assert(Math.abs(value - (prev[field] ?? 0)) < 0.1, label + ' ' + field + ' jump')
      peak = Math.max(peak, Math.abs(value))
    }
    prev = { ...cue }
  }
  assert(peak > 0.03, label)
}
// A distinct face and voice should never give an infernal sinner
// the pikemen's shirt, helmet, pin, weapon or clinking sound.
const crowd = w.cast.filter((a) => a.character?.build && a.u > 1376)
const sentries = crowd.filter((a) => a.pose === 'guard')
const condemned = crowd.filter((a) => a.pose !== 'guard')
assert.equal(sentries.length, 15)
assert.equal(condemned.length, cpu ? 98 : 102)
// The distant file is small even beside the gate. A uniform cast
// height flattens the contrast with the choir and the foreground.
const ranks = crowd.filter((a) => a.v < 240)
assert.equal(ranks.length, 15)
for (const a of ranks) assert.equal(a.o.scale.y, 0.64)
assert(crowd.some((a) => a.v > 700 && a.o.scale.y > 1.5))
for (const a of crowd) {
  const size = a.o.getWorldScale(new T.Vector3()).y
  assert(size >= 0.64 && size <= 1.61, a.o.name + ' panel scale ' + size)
  const armed = a.pose === 'guard'
  if (armed) assert(a.v < 360, a.o.name)
  assert.equal(a.b[27].elements[11] > 1.5, armed, a.o.name)
  assert.equal(!!a.character.pin, armed, a.o.name)
  assert.equal(
    a.o.children.some((o) => o.name.startsWith('Застёжка')),
    armed,
    a.o.name
  )
  if (!armed) {
    assert.equal(a.b[27].elements[11], -2, a.o.name)
    assert(a.b[27].elements.every(Number.isFinite), a.o.name)
    assert(!['silk', 'chain'].includes(a.character.voice), a.o.name)
    assert(!('cloth' in a.character), a.o.name)
  }
}
console.log(condemned.length, 'penitents and', sentries.length, 'pikemen')
console.log(w.cast.length, 'actors,', sources.length, 'spatial sources')
for (const s of sources) {
  assert((cuts[s.name] || (s.cue && s.name === 'sluice')) && (!s.second || cuts[s.second]), s.name)
  assert(Number.isFinite(s.pitch) && s.pitch > 0)
  assert(!s.object?.userData.wing)
}
for (const key of ['harp', 'wheel', 'reed', 'bagpipe', 'lute']) {
  assert(w.resonators[key])
  assert.equal(sources.filter((s) => s.object === w.resonators[key]).length, 1, key)
}
const checked = new Set()
for (const t of [0, 1.8, 37.6, 320]) {
  for (const update of w.animate) update(t)
  w.scene.updateMatrixWorld()
  for (const s of sources) assert(locate(s, pointOfSound).toArray().every(Number.isFinite), s.name)
  const camera = new T.PerspectiveCamera()
  camera.position.copy(w.mounts[0].position)
  let strikes = 0
  // A seek sets rideTime for the hands, legs and hooves. Sample a
  // moving second, advancing that same clock before listening each frame.
  for (let n = 0; n < 10; n++) {
    const now = t + (n + 1) * 0.1
    for (const update of w.animate) update(now)
    w.scene.updateMatrixWorld()
    hoofbeats(w.mounts, camera, t + n * 0.1, now, () => {
      strikes++
    })
  }
  assert(strikes >= 2, 'Missing hoofbeats after seek to ' + t)
  w.scene.traverse((o) => {
    assert(o.matrixWorld.elements.every(Number.isFinite), o.name)
    if (!o.geometry || checked.has(o.geometry)) return
    checked.add(o.geometry)
    for (const a of Object.values(o.geometry.attributes))
      assert.ok(a.array.every(Number.isFinite), o.name)
  })
}
assert.ok(w.blocks.every((row) => row.every(Number.isFinite)))
assert.equal(w.banks.glass.children.filter((o) => o.name === 'Хрустальная сфера').length, 1)
for (const [u, v, d] of [
  [349, 447, 9.4],
  [1141, 674, 9.23],
  [99, 1203, 5.02],
]) {
  const p = project(point(u, v, d))
  assert.ok(Math.hypot(u - p[0], v - p[1], d - p[2]) < 1e-7)
  assert.ok(Math.abs(point(u, v + 500, waterline(v + 500)).y) < 1e-6)
}
function checkCove(world) {
  let near = Infinity,
    far = -Infinity
  const sitters = []
  world.cove.updateWorldMatrix(true, true)
  world.cove.traverse((o) => {
    if (o.name.endsWith(' · голова') && o.parent.isMesh && o.material === world.flesh) sitters.push(o)
    if (!o.geometry) return
    o.geometry.computeBoundingBox()
    const box = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
    near = Math.min(near, box.min.z)
    far = Math.max(far, box.max.z)
    for (const attribute of Object.values(o.geometry.attributes))
      assert.ok(attribute.array.every(Number.isFinite), o.name)
  })
  assert.ok(far - near > 10)
  assert.ok(sitters.length >= 24)
  const people = world.cast.filter((a) => a.covePortrait)
  assert.ok(people.length >= 36)
  for (const a of people) {
    assert.ok(a.o.geometry.hasAttribute('joints'))
    assert.equal(a.o.material, world.flesh)
    a.update(a, 1)
    assert.ok(a.b.every((m) => m.elements.every(Number.isFinite)))
  }
  const witness = sitters.find((o) => o.name.startsWith('Слушатель на крыле'))
  const eye = witness.getWorldPosition(new T.Vector3()).add(new T.Vector3(-0.43, 0.02, 0.92))
  for (const time of [0, 1, 1.5, 2.3, 4.4, 8.1]) {
    for (const fn of world.animate) fn(time, eye)
    world.cove.updateMatrixWorld()
    for (const head of sitters) assert.ok(head.matrixWorld.elements.every(Number.isFinite))
  }
  assert.ok(sitters.some((o) => Math.abs(o.rotation.y) > 0.001))
  console.log(sitters.length, 'articulated portraits in the cove')
}
checkCove(w)
for (const bank of [w.cove, w.banks.glass, w.banks.fruit]) {
  let surfaces = 0
  bank.traverse((o) => {
    if (!o.geometry?.hasAttribute('dye')) return
    if (o.material.transparent) {
      assert.ok(o.material.uniforms.sun === w.uniforms.sun, o.name + ' glass')
      return
    }
    surfaces++
    assert.ok(o.material === w.covePaint, o.name)
    for (const key of ['nearShadow', 'shadowMapTex', 'sun', 'sm', 'localMatrix', 'time'])
      assert.ok(o.material.uniforms[key] === w.uniforms[key], o.name + key)
  })
  assert.ok(surfaces > 0)
}
const masks = w.cast.filter((a) => a.o.name === 'Лицо человека-дерева')
assert.equal(masks.length, 1)
assert.equal(masks[0].faces.length, 1)
assert.ok(masks[0].o.material === w.flesh)
for (const name of [
  'Арфа · золочёная рама',
  'Птицеголовый князь · взгляд',
  'Птицеголовый князь на стуле',
]) {
  const mesh = w.scene.getObjectByName(name)
  assert.ok(mesh?.geometry.attributes.position.count > 2000, name)
}
const routes = { ...views }
for (const [name, variants] of Object.entries(closeUps)) {
  assert.equal(entrance(name, 'unknown'), views[name])
  for (const [angle, point] of Object.entries(variants)) {
    assert.equal(entrance(name, angle), point)
    routes[name + '-' + angle] = point
  }
}
const cam = new T.PerspectiveCamera()
let motor
for (const [name, start] of Object.entries(routes)) {
  if (motor) motor.arrive(start)
  else motor = walker(w, cam, start)
  motor.tick(0.25)
  const eye = cam.position
  const gap = () => Math.min(...w.blocks.map(([x, z, r]) => Math.hypot(x - eye.x, z - eye.z) - r))
  const run = (key, n) => {
    motor.keys.add(key)
    for (let i = 0; i < n; i++) {
      motor.tick(1 / 60)
      assert.ok(eye.y > 0.75 && eye.y < 46 && gap() > 0.293, name + ' / ' + key)
    }
    motor.clear()
  }
  assert.ok(gap() > 0.34 && Math.hypot(eye.x - start.x, eye.z - start.z) < 0.03, name)
  if (start.flight) {
    assert.ok(motor.flying && Math.abs(eye.y - start.y) < 0.01, name + ' portrait height')
    motor.toggleFlight()
    for (let j = 0; j < 160; j++) motor.tick(1 / 60)
    assert.ok(!motor.flying && gap() > 0.293 && eye.y < start.y - 1, name + ' landing')
  }
  const origin = eye.clone()
  if (name === 'world') {
    assert.ok(eye.y > 33)
    run('KeyW', 892)
    assert.ok(eye.z < 50 && eye.y < 3)
    run('KeyA', 1260)
    assert.ok(eye.x < -60, 'west bank')
    run('KeyD', 2440)
    assert.ok(eye.x > 60, 'east bank')
  } else {
    if (name.includes('-')) run('KeyS', 65)
    else run('KeyW', 65)
    assert.ok(eye.distanceTo(origin) > 0.55, name + ' blocked')
  }
  console.log(
    name,
    eye
      .toArray()
      .map((n) => n.toFixed(1))
      .join(' ')
  )
}
motor.dispose()
w.dispose()
await refresh?.save()
console.log(Object.keys(routes).length, 'entrances and both crossings ok')
