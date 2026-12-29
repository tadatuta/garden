import assert from 'node:assert/strict'
import { terrain } from './lib/terrain.mjs'
import { Mesh, Matrix4, Vector3, Scene, Raycaster, PerspectiveCamera } from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { fountainForms, riverFountain } from '../src/towers.js'
import { voices, locate, bearing } from '../src/acoustics.js'
import birds, { riverCups } from '../src/world/scenes/rivers.js'
import { failPose, partition, surface, crossing, assertClear } from './lib/contacts.mjs'
import { closeUps } from '../src/world/map.js'
import { framing } from '../src/world/framing.js'

// A narrow lens uses the eye height even at a walking entrance. A missing
// height can give a valid first projection but a NaN on the first step.
for (const [key, point] of Object.entries(closeUps.rivers)) {
  for (const aspect of [390 / 844, 16 / 9]) {
    const lens = framing('rivers', point)
    if (!lens.active) continue
    const eye = new Vector3(point.x, point.y, point.z)
    const opening = lens.angle(aspect)
    lens.move(eye, 1 / 60)
    assert.equal(lens.angle(aspect), opening, key)
    eye.z += 3
    for (let i = 0; i < 60; i++) lens.move(eye, 1 / 60)
    assert.equal(lens.angle(aspect), aspect < 1 ? 81 : 62, key)
  }
}

// Include the pale balls from the finishing pass. Each one closes the
// gap between a lower arm and the cup supporting a small red spire.
function joints(w) {
  const parts = [...fountainForms(w).shapes, ...riverCups(w).shapes].map((g) => {
    const mesh = surface(new Mesh(g))
    const hit = partition(mesh)
    mesh.skin()
    return { mesh, hit, adj: [] }
  })
  for (const [i, a] of parts.entries())
    for (let j = 0; j < i; j++) {
      const b = parts[j]
      if (!a.mesh.box.intersectsBox(b.mesh.box) || !a.hit(b.mesh)) continue
      a.adj.push(j)
      b.adj.push(i)
    }
  const connected = new Set([0])
  for (const i of connected) for (const j of parts[i].adj) connected.add(j)
  for (const [i, part] of parts.entries())
    if (!connected.has(i))
      failPose('Disconnected part of the river fountain', 0, [i], part.mesh.box.getCenter(new Vector3()))
  return parts.length
}

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    ground: terrain(),
    cast: [],
    paints: [],
    r: randomSeed(736),
    scene: new Scene(),
    after: [],
    animate: [],
    uniforms: { time: { value: 0 } },
    block() {},
  }
  const count = joints(w)
  riverFountain(w)
  birds(w)
  for (const apply of w.after) apply()
  const body = w.scene.getObjectByName('Фонтан четырёх рек')
  w.scene.updateMatrixWorld()
  const front = new Vector3(0, 0, -1)
  function depth(x, y) {
    const eye = body.localToWorld(new Vector3(x, y, 6))
    return new Raycaster(eye, front).intersectObject(body)[0]?.distance
  }
  // Recess above the waterline, with a projecting narrow rim above it.
  assert(depth(0, 0.86) > depth(1.16, 0.86) + 0.75)
  assert(depth(0, 1.91) < depth(0, 2.14))
  const bathers = w.scene.children.filter((o) => o.name.startsWith('В проёме синей сферы'))
  assert.equal(bathers.length, 4)
  const globe = surface(body, null, (a, b, c) => [a, b, c].some((p) => p.y < 1.7 && p.z > 1))
  globe.skin()
  for (const bather of bathers)
    for (const o of [bather, ...bather.children]) {
      const part = surface(o)
      part.skin()
      assertClear(crossing(part, globe), 0)
    }
  const jet = w.scene.getObjectByName('Падающая вода')
  const [drops, ...rings] = jet.children
  const pos = jet.geometry.attributes.position
  const flow = jet.geometry.attributes.flow
  for (const [id, d] of [-1, 1].entries()) {
    const centre = new Vector3()
    let n = 0
    for (let i = 0; i < pos.count; i++)
      if (flow.getW(i) === 0 && Math.sign(pos.getX(i)) === d) {
        centre.add(new Vector3().fromBufferAttribute(pos, i))
        n++
      }
    centre.divideScalar(n)
    const nozzle = new Raycaster(
      body.localToWorld(centre.clone().add(new Vector3(d, 0, 0))),
      new Vector3(-d, 0, 0)
    ).intersectObject(body)[0]
    assert(Math.abs(nozzle.distance - 1.06) < 0.019)
    assert(d * rings[3 * id].position.x > 4.16)
  }
  // Install the callback after construction, like the game. A strike
  // must come from the first ring, on the same frame as the lead drop.
  const events = []
  w.pitSound = (x, z, kind, y) => events.push({ point: new Vector3(x, y, z), kind })
  const sample = (t) => {
    for (const update of w.animate) update(t)
  }
  const last = [],
    hits = [0, 0]
  const matrix = new Matrix4()
  for (let k = 0; k < 1000; k++) {
    const t = k / 100
    sample(t)
    for (const { point, kind } of events) {
      const i = rings.findIndex((r) => r.getWorldPosition(new Vector3()).distanceTo(point) < 1e-6)
      assert(i === 0 || i === 3)
      assert(rings[i].visible && !rings[i + 1].visible)
      assert.equal(kind, i === 0 ? 'web' : 'fin')
      assert(last[i / 3].distanceTo(rings[i].position) < 0.21)
      hits[i / 3]++
    }
    events.length = 0
    for (const i of [0, 1]) {
      drops.getMatrixAt((i * drops.count) / 2 + 1, matrix)
      last[i] = new Vector3().setFromMatrixPosition(matrix)
    }
    sample(t)
    assert.equal(events.length, 0)
  }
  assert(hits.every((n) => n >= 4))
  for (const t of [0, 0.7, 0.17, 4.34, 0]) sample(t)
  assert.equal(events.length, 0)
  // The right bird calls from its moving beak. The zero frame, pausing,
  // skipping backwards and jumping across a cycle are all silent.
  const song = voices(w).filter((s) => s.detail && s.name === 'warble')
  assert.equal(song.length, 1)
  const [singer] = song
  const camera = new PerspectiveCamera()
  body.getWorldPosition(camera.position).y += 9
  const calls = []
  w.cue = (name, object) => {
    assert.equal(name, 'detail')
    assert.equal(object, singer.object)
    calls.push(object)
  }
  for (const t of [0, 5.69, 5.7, 5.7, 5.78]) sample(t)
  assert.equal(calls.length, 1)
  w.scene.updateMatrixWorld()
  const position = locate(singer, new Vector3())
  const { side, gain } = bearing(camera, position, singer.range)
  assert(side > 0.5 && gain > 0.5)
  assert(singer.object.getObjectByName('Нижняя половина клюва').rotation.z < 0)
  camera.position.z += singer.range + 2
  assert.equal(bearing(camera, position, singer.range).gain, 0)
  for (const t of [0, 11, 25, 24.79]) sample(t)
  assert.equal(calls.length, 1)
  sample(24.8)
  assert.equal(calls.length, 2)
  console.log(
    cpu ? 'lite' : 'full',
    count,
    'connected parts, opening, gallery, two outlets, impacts',
    hits,
    'pause and seek'
  )
}
