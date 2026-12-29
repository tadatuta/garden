import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { thornPalace } from '../src/world/thornPalace.js'
import { framing } from '../src/world/framing.js'
import { X, Z, closeUps } from '../src/world/map.js'
import { bearing, locate, voices } from '../src/acoustics.js'
import { crossedCue } from '../src/world/events.js'
import { terrainY } from '../src/world/grove.js'
import { terrain } from './lib/terrain.mjs'
import { failPose, surface, crossing } from './lib/contacts.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const blocks = []
  const w = {
    cpu,
    scene: new T.Scene(),
    cast: [],
    animate: [],
    paints: [, new T.MeshBasicMaterial({ side: T.DoubleSide })],
    block: (...args) => blocks.push(args),
  }
  thornPalace(w)
  w.scene.updateMatrixWorld()
  assert.deepEqual(blocks, [[X(1206), Z(313), 4.19 * 1.15 * 0.9]])
  const stone = w.scene.getObjectByName('Сфера с шипами')
  assert.equal(stone.scale.y, 0.9)
  const world = (x, y, z) => stone.localToWorld(new T.Vector3(x, y, z))
  // The red needle is at about (899, 77) in the 1100 x 490 detail.
  // Project the highest vertex of the actual stone in both meshes.
  const plate = closeUps.rivers.plate
  const lens = framing('rivers', plate)
  const eye = new T.PerspectiveCamera(lens.angle(1100 / 490), 1100 / 490, 0.04, 320)
  eye.position.copy(plate)
  eye.rotation.set(plate.pitch, plate.yaw, 0, 'YXZ')
  const view = lens.capture(eye)
  view.updateMatrixWorld()
  const vertices = stone.geometry.attributes.position
  let top = 0
  for (let i = 1; i < vertices.count; i++) if (vertices.getY(i) > vertices.getY(top)) top = i
  const tip = new T.Vector3()
    .fromBufferAttribute(vertices, top)
    .applyMatrix4(stone.matrixWorld)
    .project(view)
  assert(Math.abs((1 + tip.x) * 550 - 899) < 9 && Math.abs((1 - tip.y) * 245 - 77) < 8)
  // Keep the lower edge of the socket above water.
  assert(world(1.38, 2.55, 4.46).y > 0.9)
  const ray = new T.Raycaster()
  const hits = (origin, dir, o = stone) => {
    ray.set(origin, dir)
    return ray.intersectObject(o, false)
  }
  const up = new T.Vector3(0, 1, 0),
    front = new T.Vector3(0, 0, 1)
  const bed = terrain()
  for (const x of [-1.5, 1.5]) {
    const p = world(x, -3, 0)
    const underside = hits(p, up)[0]?.point
    if (!underside || underside.y >= terrainY(bed, p.x, p.z))
      failPose('Base above the riverbed', 0, [stone.name], p)
  }
  // A shift of the waterline moves both the keel and the six sockets.
  const localHeight = (hit) => hit && stone.worldToLocal(hit.point.clone()).y
  // Check both ends of each shaft against the actual shell and rock.
  for (const [x, z] of [
    [-2.16, 0.55],
    [-1.33, -1.16],
    [-0.62, 1.65],
    [1.73, 1.25],
    [2.29, -0.07],
    [1.4, -1.42],
  ]) {
    const p = world(x, 10.02, z)
    const above = hits(p, up)
    const below = hits(p, up.clone().negate())
    if (!(
      localHeight(above[0]) < 12.1 &&
      localHeight(above[1]) > 11.64 &&
      localHeight(below[0]) > 8 &&
      localHeight(below[1]) < 7.8
    ))
      failPose('Column misses its footing or hull', 0, [stone.name], p)
    if (!(hits(p, front)[0]?.distance < 0.53)) failPose('Missing shaft', 0, [stone.name], p)
  }
  // A 60 cm wide, 1.9 m high passage under the keel, through both
  // rows of columns. Probe its floor and headroom as well as the opening.
  for (const x of [0.22, 0.52, 0.82]) {
    for (const y of [9.39, 10.29, 11.29]) {
      const p = world(x, y, -3)
      if (hits(p, front)[0]?.distance < 6 * stone.scale.z)
        failPose('Blocked colonnade', 0, [stone.name], p)
    }
    for (const z of [-1, 0, 1]) {
      const p = world(x, 10.29, z)
      const floor = hits(p, up.clone().negate())[0]?.distance
      const roof = hits(p, up)[0]?.distance
      if (!(floor > 0.8 && roof > 0.9 && floor + roof > 1.9 && floor + roof < 2.6))
        failPose('Lost floor or headroom', 0, [stone.name], p)
    }
  }
  const cave = world(1.56, 4.65, 6)
  if (!(hits(cave, front.clone().negate())[0]?.distance > 3.4 * stone.scale.z))
    failPose('Spine socket filled in', 0, [stone.name], cave)
  // Probe the shaft behind the lip. It must already be embedded
  // in the rock here instead of ending in free space inside the socket.
  const seat = world(0.15, 3.4, 1.2)
  for (const direction of [front, front.clone().negate()]) {
    if (!(hits(seat, direction)[0]?.distance < 0.8))
      failPose('Spine misses the socket wall', 0, [stone.name], seat)
  }
  const [source] = voices(w).filter((s) => s.detail)
  assert(source.event && source.name === 'creak' && source.gain < 0.08)
  const ring = source.object
  const rider = stone.getObjectByName('В подвесном кольце')
  assert.equal(rider.parent, ring)
  const hip = surface(rider, null, (p) => p.y < -1.89 && Math.abs(p.x) < 0.35)
  const rim = surface(ring)
  const [period, at] = source.cue
  assert.equal(crossedCue(at - 0.03, at, ...source.cue), 0)
  const visitor = new T.PerspectiveCamera()
  visitor.position.copy(world(-3.58, 21, 7.94))
  assert(bearing(visitor, locate(source, new T.Vector3()), source.range).gain > 0.11)
  const camera = new T.PerspectiveCamera()
  camera.position.copy(world(0, 10, 0))
  let peak = -Infinity,
    peakTime
  // From the spar's axis the two surfaces must meet at the foley
  // marker even at the fastest part of the motion and on the wrap.
  for (const t of [...Array.from({ length: 61 }, (_, i) => (i * period) / 60), at, at + period]) {
    for (const fn of w.animate) fn(t)
    w.scene.updateMatrixWorld()
    hip.skin()
    rim.skin()
    if (!crossing(hip, rim)) failPose('Rider lost contact with ring', t, [rider.name], hip.tris[0].tri.a)
    const p = ring.getWorldPosition(new T.Vector3())
    const contact = locate(source, new T.Vector3())
    const dir = contact.clone().sub(p).normalize()
    for (const o of [stone, ring]) {
      const hit = hits(p, dir, o)[0]
      if (!hit || hit.point.distanceTo(contact) > 0.013)
        failPose('Ring lost contact with spar', t, [ring.name, o.name], contact)
    }
    assert.equal(bearing(camera, contact, source.range).gain, 0)
    if (ring.rotation.z > peak) {
      peak = ring.rotation.z
      peakTime = t
    }
  }
  assert(peak > 0.05 && Math.abs(peakTime - at) < 1e-5)
  console.log(cpu ? 'lite' : 'full', 'six supports, clear passage and local creak at the ring pivot')
}
