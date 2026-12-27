import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { locate } from '../src/acoustics.js'
import { bridge } from '../src/world/city.js'
import { perform } from '../src/world/rig.js'
import { X, Z } from '../src/world/map.js'
import { partition, surface } from './mesh-contact.mjs'

export const position = (o) => o.getWorldPosition(new T.Vector3())

// The two mounted groups share the same deck, coordinate system and clock.
export function mounted(build, u, lengthAtRest, sources) {
  const cpu = !process.argv.includes('--full')
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    cast: Array(53),
    animate: [],
    paints: [],
    r: randomSeed(2143019306),
    block() {},
  }
  bridge(w)
  w.cast = w.cast.slice(53)
  const { root, horse, rider, walker, rein } = build(w)
  const { seat, feet, mouth, harness, ears } = horse.userData
  const eye = new T.Vector3()

  function pose(t, full = false) {
    eye.set(X(u) + 2 * Math.cos(t), 2.84, Z(225) + 2 * Math.sin(t))
    for (const update of w.animate) update(t, eye)
    w.scene.updateMatrixWorld()
    if (full) perform(w, t, eye)
  }
  pose(0, true)
  const supports = [...feet, ...walker.feet]
  const emitters = new Map(sources(rider, walker, harness, mouth))
  const markers = [
    ...supports,
    ...emitters.values(),
    ...(rider.objectTip ? [rider.objectTip] : []),
    rider.rein,
    ...ears,
  ]
  const rest = markers.map(position)
  const deck = w.scene.getObjectByName('Мост и ворота')
  const down = new T.Vector3(0, -1, 0)
  for (const o of supports) {
    const hit = new T.Raycaster(position(o).addScaledVector(down, -0.1), down).intersectObject(
      deck,
      false
    )[0]
    assert(hit && Math.abs(hit.distance - 0.1) < 1e-5, o.name)
  }
  const events = []
  w.cue = (key, part, emitter) => {
    if (!emitters.has(key)) return
    assert.equal(emitters.get(key), part)
    assert(locate(emitter, new T.Vector3()).distanceTo(position(part)) < 1e-6)
    events.push(key)
  }
  const travel = markers.map(() => 0)
  let error = 0
  for (let i = 0; i <= 436; i++) {
    pose(i / 20)
    assert(position(seat).distanceTo(position(rider.seat)) < 1e-6)
    for (const [j, m] of markers.entries())
      travel[j] = Math.max(travel[j], position(m).distanceTo(rest[j]))
    const { line, path } = rein
    let length = 0
    for (let k = 1; k < path.length; k++) length += path[k].distanceTo(path[k - 1])
    error = Math.max(error, Math.abs(length - lengthAtRest))
    assert(line.localToWorld(path.at(-1).clone()).distanceTo(position(rider.rein)) < 1e-6)
  }
  assert.deepEqual(events, [...emitters.keys()])
  w.cue = null
  assert(error < 0.0001, 'rein length error ' + error)
  assert(travel.slice(0, supports.length).every((v) => v < 1e-6))
  if (rider.objectTip) assert(travel[markers.indexOf(rider.objectTip)] > 0.025)
  assert(travel[markers.indexOf(walker.hand)] > 0.01)
  assert(travel[markers.indexOf(rider.rein)] > 0.003)
  for (const [j, m] of markers.entries()) assert(position(m).distanceTo(rest[j]) < 1e-6, m.name)

  return { cpu, w, root, rider, walker, horse, seat, feet, ears, pose, events, error }
}

export function parts(o, bones) {
  const surfaces = []
  o.traverse((m) => {
    if (!m.isMesh) return
    const s = surface(m, m.geometry.attributes.joints ? bones : null)
    s.skin()
    s.hit = partition(s)
    s.name = m.name
    surfaces.push(s)
  })
  return surfaces
}

export function joints(group) {
  const connections = new Map()
  function connect(name, ...others) {
    const get = (n) => {
      const s = group.find((o) => o.name === n)
      assert(s, n)
      return s
    }
    const a = get(name)
    for (const b of others.map(get)) {
      if (!connections.has(a)) connections.set(a, new Set())
      connections.get(a).add(b)
    }
  }
  return { connections, connect }
}
