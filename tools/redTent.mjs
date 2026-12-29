import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { ready, walker } from '../src/walker.js'
import { bearing, locate, voices } from '../src/acoustics.js'
import { checkStudy } from './lib/study.mjs'
import { tent } from '../src/world/redTent.js'
import { terrainY } from '../src/world/grove.js'
import { height, bounds } from '../src/world/map.js'
import { beginScene, resumeCast, sceneRandom } from '../src/world/identity.js'
import { perform } from '../src/world/rig.js'
import { arrange } from '../src/world/arrangement.js'
import { conversations } from '../src/world/acting.js'
import { terrain } from './lib/terrain.mjs'
import { failPose, partition, surface, assertClear } from './lib/contacts.mjs'

function stage(cpu) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    ground: terrain(),
    height,
    bounds,
    cast: [],
    paints: [],
    blocks: [],
    animate: [],
    block(...args) {
      this.blocks.push(args)
    },
  }
  beginScene(w, 'garden')
  resumeCast(w, cpu ? 437 : 439, 28)
  tent(w)
  const draw = sceneRandom('garden', cpu)
  for (let i = 0; i < 11; i++) draw(-0.86, 0.86)
  assert.equal(w.r(0, 1), draw(0, 1))
  assert.equal(w.cast.length, 12)
  assert.equal(w.cast[0].id, cpu ? 438 : 440)
  for (const { o, collider } of w.cast.slice(1)) {
    assert.deepEqual(w.blocks[collider].slice(0, 2), [o.position.x, o.position.z])
  }
  const guests = w.cast.filter((a) => a.tentCue)
  assert.equal(guests.length, 11)
  for (const guest of guests) checkStudy(guest)
  arrange(w)
  // At 3.43 s in the roam tour the outer guest turns to leave. Check
  // the separation of the two starting positions on both meshes.
  const row = [1009, 1020].map((u) => w.cast.find((a) => a.u === u && a.v === 650))
  const [inside, outside] = row.map((a) => a.o.position)
  if (outside.x - inside.x < 1.35)
    failPose(
      'No room to turn in the back row',
      3.43,
      row.map((a) => a.key),
      outside
    )
  w.scene.updateMatrixWorld()
  conversations(w)
  return w
}

// Use the same Rapier hull as a standing walker, including the two rows
// behind the entrance. At either jamb the hull has to stop or slide around the edge.
function passage(w, origin) {
  const camera = new T.PerspectiveCamera()
  const start = (x) => ({ x: origin.x + x, z: origin.z + 4 })
  const motor = walker(w, camera, start(0))
  try {
    for (const dx of [0, -1.46, 1.46]) {
      motor.arrive(start(dx))
      motor.keys.add('KeyW')
      for (let i = 0; i < (dx ? 85 : 180); i++) {
        motor.tick(1 / 60)
        const x = Math.abs(camera.position.x - origin.x)
        const z = camera.position.z - origin.z
        if (z > 0.95 && z < 1.92 && x > 0.59 && x < 2.27)
          failPose('Walked through a jamb', 0, ['Красный шатёр'], camera.position)
      }
      if (!dx && camera.position.z > origin.z - 4)
        failPose('Blocked arch', 0, ['Красный шатёр'], camera.position)
    }
  } finally {
    motor.dispose()
  }
}

// The standing soles and the swept hands are tested on the skinned mesh.
// A separating plane suffices if all triangles stay behind the wall.
function human(a, w, wall, origin) {
  const { position, joints } = a.o.geometry.attributes
  const p = new T.Vector3(),
    q = new T.Vector3()
  let check
  return (t) => {
    const gaps = [Infinity, Infinity]
    let front = -Infinity,
      top = -Infinity
    for (let i = 0; i < position.count; i++) {
      const joint = joints.getX(i)
      p.fromBufferAttribute(position, i)
      p.applyMatrix4(a.b[joint])
        .lerp(q.fromBufferAttribute(position, i).applyMatrix4(a.b[joints.getY(i)]), joints.getZ(i) / 255)
        .applyMatrix4(a.o.matrixWorld)
      front = Math.max(front, p.z)
      top = Math.max(top, p.y)
      if (p.y < origin.y + 1.8 && Math.abs(p.x - origin.x) < 0.31)
        failPose('Aisle obstructed', t, [a.key], p)
      if (joint !== 21 && joint !== 24) continue
      const j = joint === 21 ? 0 : 1
      gaps[j] = Math.min(gaps[j], p.y - terrainY(w.ground, p.x, p.z))
    }
    if (gaps.some((v) => Math.abs(v) > 0.008))
      failPose('Unplanted foot ' + gaps, t, [a.key], a.o.position)
    if (top > origin.y + 4.33) failPose('Hand reached the crosspiece', t, [a.key], a.o.position)
    if (front >= wall.box.min.z) {
      check ??= surface(a.o, a.b)
      check.skin()
      if (!check.tree) partition(check)
      assertClear(wall.test(check), t)
    }
  }
}

await ready
for (const cpu of [true, false]) {
  const w = stage(cpu)
  const wall = w.scene.getObjectByName('Красный шатёр')
  const twig = w.scene.getObjectByName('Развилка красного шатра')
  const origin = wall.position
  passage(w, origin)
  const skin = surface(wall)
  skin.skin()
  const test = partition(skin)
  for (const sign of [-1, 1]) {
    const feet = skin.points.filter((p) => sign * (p.x - origin.x) > 0 && p.y < origin.y)
    assert(feet.length > 5 && feet.every((p) => p.y < terrainY(w.ground, p.x, p.z)))
  }
  const branch = surface(twig)
  partition(branch)
  const jay = w.cast[0]
  const grip = [-1, 1].map((d) =>
    surface(jay.o, jay.b, (a, b, c) => [a, b, c].every((p) => d * p.z > 0 && p.y < 0.08))
  )
  for (const toes of grip) {
    toes.skin()
    partition(toes)
    assert(test(toes), 'unsupported jay')
  }
  const body = surface(jay.o, jay.b, (a, b, c) => [a, b, c].every((p) => p.y > 0.08))
  body.skin()
  partition(body)
  // The whole fork is above the tallest hand. Test the lower structure
  // separately to keep the triangle checks local on the portrait mesh.
  const lower = {
    tris: skin.tris.filter(({ tri }) => Math.min(tri.a.y, tri.b.y, tri.c.y) < origin.y + 4.33),
  }
  lower.box = new T.Box3()
  for (const { tri } of lower.tris) for (const p of [tri.a, tri.b, tri.c]) lower.box.expandByPoint(p)
  lower.test = partition(lower)
  const crowd = w.cast.slice(1).map((a) => human(a, w, lower, origin))
  const voice = voices(w).find((v) => v.object === twig)
  assert(voice.event && voice.name === 'creak' && voice.detailKey === 'blue/fork')
  const [period, at] = voice.cue
  const camera = new T.PerspectiveCamera()
  camera.position.copy(origin).add(new T.Vector3(0.32, 1.6, 2.65))
  const start = locate(voice, new T.Vector3())
  let travel = 0
  for (const t of [
    0,
    0.35,
    1.2,
    2.6,
    at,
    at + 0.16,
    3.43,
    at + 1.23,
    6.7,
    9.2,
    13.8,
    period - 0.001,
    period,
    period + 0.001,
    period + at,
    19,
    25.45,
    32,
  ]) {
    for (const fn of w.animate) fn(t)
    w.scene.updateMatrixWorld()
    perform(w, t, camera.position)
    w.scene.updateMatrixWorld()
    branch.skin()
    if (branch.box.min.z < origin.z + 0.9)
      failPose('Twig too close to figures', t, [twig.name], twig.position)
    if (!test(branch)) failPose('Detached branch', t, [twig.name], twig.position)
    body.skin()
    assertClear(test(body), t)
    for (const check of crowd) check(t)
    const point = locate(voice, new T.Vector3())
    assert(branch.box.containsPoint(point))
    assert(bearing(camera, point, voice.range).gain > 0.1)
    travel = Math.max(travel, point.distanceTo(start))
    if (Math.abs(t - period) < 0.01) assert(point.distanceTo(start) < 1e-6)
  }
  assert(travel > 0.015)
  console.log(cpu ? 'lite' : 'full', 'passage, two walls, jay grip, eleven figures, local creak OK')
}
