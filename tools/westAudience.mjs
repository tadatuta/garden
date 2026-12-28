import { checkSpectators } from './lib/motion-check.mjs'
// Spectators between the west horizon and the first riders.
import assert from 'node:assert/strict'
import * as T from 'three'
import { arrange } from '../src/world/arrangement.js'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { terrain } from './lib/terrain.mjs'
import { westernSpectators } from './lib/west-audience.mjs'
import { assertClear, failPose, surface, partition } from './lib/contacts.mjs'
import { terrainY } from '../src/world/grove.js'
import { height } from '../src/world/map.js'
import { perform } from '../src/world/rig.js'
import { gap, shoulderContact } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    height,
    scene: new T.Scene(),
    cast: [],
    paints: [],
    animate: [],
    blocks: [],
    ground: terrain(),
    block(...args) {
      this.blocks.push(args)
    },
  }
  const people = westernSpectators(w).map((o) => {
    const a = o.actor
    assert(a.carrier)
    assert.deepEqual(w.blocks[a.collider].slice(0, 2), [o.position.x, o.position.z])
    const mesh = surface(o, a.b)
    const hit = partition(mesh)
    return { a, mesh, hit, fold: shoulderContact(mesh), origin: new T.Vector3(), travel: 0 }
  })
  checkSpectators(w, true)
  arrange(w)
  const eye = new T.Vector3(-32, 2.8, -19),
    point = new T.Vector3()
  const sounds = voices(w)
  for (const { a } of people) {
    const voice = sounds.find((s) => s.actor === a),
      face = a.body.face
    assert.equal(voice.bone, a.b[face.slot])
    assert.deepEqual(voice.cue, [face.breathPeriod, face.breathAt - 0.29])
    assert.equal(a.study(0).fix, 0)
    assert.equal(a.study(face.breathPeriod).fix, 0)
  }
  // A tight bend can put the calf through the thigh even when both
  // feet are grounded and the leg clears the neighbouring spectator.
  const bent = people[1].mesh
  const segment = (bone) => ({ tris: bent.tris.filter((t) => t.bone === bone), skin() {} })
  const thigh = segment(19)
  const calf = segment(20)
  const insideKnee = partition(thigh, true)
  partition(calf)
  const first = people[0].mesh
  const knee = { tris: first.tris.filter((t) => t.bone === 19 || t.bone === 20), skin() {} }
  partition(knee)
  const cycle = Math.max(...people.map(({ a }) => a.body.face.breathPeriod))
  w.scene.updateMatrixWorld()
  let palm = 0
  for (let i = 0; i <= 72; i++) {
    const t = (i * cycle) / 36
    if (i === 23) eye.set(-35.4, 2.59, -18.73)
    if (i === 46) eye.set(-34.04, 2.58, -22.61)
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    for (const { mesh } of people) mesh.skin()
    thigh.skin()
    calf.skin()
    assertClear(insideKnee(calf), t)
    knee.skin()
    for (const [j, part] of people.entries()) {
      const { a, mesh, hit, fold, origin } = part
      assertClear(fold(), t)
      for (const other of people.slice(j + 1)) assertClear(hit(other.mesh), t)
      locate(
        sounds.find((s) => s.actor === a),
        point
      )
      if (i === 0) origin.copy(point)
      part.travel = Math.max(part.travel, point.distanceTo(origin))
      if (i % 6) continue
      const lows = new Map()
      for (const { tri, bone } of mesh.tris)
        for (const q of [tri.a, tri.b, tri.c]) {
          const low = q.y - terrainY(w.ground, q.x, q.z)
          if (low <= 0) failPose('Spectator below ground', t, [a.key, bone], q)
          if (low < (lows.get(bone) ?? Infinity)) lows.set(bone, low)
        }
      for (const bone of [1, 21, 24])
        if (!(lows.get(bone) < 0.009))
          failPose('Unsupported spectator ' + lows.get(bone), t, [a.key, bone], a.o.position)
    }
    if (i % 6 === 0) palm = Math.max(palm, Math.min(gap(first, 15, knee), gap(first, 25, knee)))
  }
  for (const part of people) assert(part.travel > 0.002, part.a.o.name)
  assert(palm < 0.005, 'palm to knee ' + palm)
  console.log(cpu ? 'lite' : 'full', people.length, 'spectators', cycle * 2, 'seconds', palm)
}
