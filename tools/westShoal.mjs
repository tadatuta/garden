import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { voices, bearing, locate } from '../src/acoustics.js'
import { crossedCue } from '../src/world/events.js'
import { terrainY } from '../src/world/grove.js'
import { X, Z } from '../src/world/map.js'
import { createScene } from './lib/scene.js'
import { assertClear, failPose, surface, partition } from './lib/contacts.mjs'
import { gap } from './mesh-contact.mjs'

// The apple is carried on the same rigid joint as the fingertips. Check
// skin vertices against the analytical sphere on both levels of detail.
function support(a, joint, centre, radius) {
  const { position, joints, color } = a.o.geometry.attributes
  const p = new Vector3()
  let closest = Infinity,
    points = 0
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) !== joint) continue
    p.fromBufferAttribute(position, i)
    // Exclude the red skin of the fruit itself. Its spherical surface
    // must surround the point that is being checked above the hand.
    if (color.getX(i) > color.getY(i) * 1.35) {
      if (Math.abs(p.distanceTo(centre) - radius) < 1e-5) points++
      continue
    }
    if (p.y > centre.y - 0.019) continue
    closest = Math.min(closest, p.distanceTo(centre) - radius)
  }
  assert(points > 48, a.key + ' missing the fruit')
  assert(closest > -0.004 && closest < 0.003, a.key + ' lost the fruit')
}

function verify(cpu) {
  const w = createScene('crystal', { cpu })
  const plate = w.scene.getObjectByName('Полый розовый дворец')
  const walls = surface(plate)
  const stone = partition(walls)
  walls.skin()
  const sources = voices(w)
  const shoal = w.cast
    .filter((a) => a.key.startsWith('scenes/crystal/shoal-'))
    .map((a) => {
      const mesh = surface(a.o, a.b)
      const source = sources.find((s) => s.actor === a)
      assert(source?.event && source.cue, a.key)
      const [period, at] = source.cue
      assert.equal(crossedCue(at - 0.01, at, period, at), 0)
      assert.equal(crossedCue(at, at, period, at), null)
      assert.equal(crossedCue(at + 0.1, at, period, at), null)
      return { a, mesh, hit: partition(mesh), source, initial: new Vector3(), travel: 0 }
    })
  assert.equal(shoal.length, 18)
  const get = (key) => shoal.find((s) => s.a.key === 'scenes/crystal/shoal-' + key)
  const arm = get('offer'),
    fish = get('gold')
  support(get('1').a, 2, new Vector3(-0.021, 1.068, 0), 0.144)
  support(arm.a, 4, new Vector3(0.586, 0.7435, -0.217), 0.119)
  support(get('12').a, 4, new Vector3(0.586, 0.9785, -0.217), 0.119)
  const [period, cue] = fish.source.cue
  const samples = Array.from({ length: 49 }, (_, i) => (2 * period * i) / 48)
  for (const at of [cue, cue + period]) for (const dt of [-0.15, 0, 0.25, 0.5]) samples.push(at + dt)
  let bed = Infinity,
    minimum = Infinity
  const point = new Vector3(),
    eye = new Vector3(X(610), 1.62, Z(343))
  for (const t of samples.sort((a, b) => a - b)) {
    w.pose(t, eye)
    for (const [i, s] of shoal.entries()) {
      const { a, mesh, source } = s
      mesh.skin()
      assertClear(stone(mesh), t)
      for (let j = 0; j < i; j++) assertClear(shoal[j].hit(mesh), t)
      for (const p of mesh.points) {
        if (p.y > 0.06) continue
        const d = p.y - terrainY(w.ground, p.x, p.z)
        if (d <= 0) failPose('Fin below river bottom', t, [a.key], p)
        bed = Math.min(bed, d)
      }
      locate(source, point)
      if (!t) s.initial.copy(point)
      s.travel = Math.max(s.travel, point.distanceTo(s.initial))
      if (t === 2 * period && point.distanceTo(s.initial) > 0.000001)
        failPose('Audio loop slipped', t, [a.key], point)
      if (mesh.box.distanceToPoint(point) > 0.03) failPose('Voice outside mouth', t, [a.key], point)
    }
    const reach = gap(arm.mesh, 4, fish.mesh)
    minimum = Math.min(minimum, reach)
    if (t === cue || t === cue + period)
      assert(reach > 0.015 && reach < 0.064, 'Distance to apple ' + reach)
    if (t === 0) assert(reach > 0.2, 'Fish is already at the hand')
  }
  for (const { a, source, travel } of shoal) {
    assert(travel > 0.018, a.key)
    const p = locate(source, point)
    assert(
      bearing(
        { position: p.clone().add(new Vector3(0, 0, 1)), quaternion: plate.quaternion },
        p,
        source.range
      ).gain > 0
    )
    assert.equal(
      bearing(
        { position: p.clone().add(new Vector3(0, 0, 12)), quaternion: plate.quaternion },
        p,
        source.range
      ).gain,
      0
    )
  }
  // Move the listener close to the feeding fish. A change in direction
  // of the peduncle must produce sound and a ring at one water contact.
  const splashes = []
  w.pitSound = (x, z, kind) => {
    if (kind === 'fin') splashes.push([x, z])
  }
  eye.copy(fish.a.o.position).add(new Vector3(1.7, 1.2, 0.52))
  for (let k = 0; k < 142; k++) w.pose(2 * period + k / 22, eye)
  assert(
    splashes.some(
      ([x, z]) =>
        Math.abs(x - fish.a.o.position.x - 1.731) < 0.21 && Math.abs(z - fish.a.o.position.z) < 0.34
    )
  )
  console.log(
    cpu ? 'lite' : 'full',
    shoal.length,
    'voices,',
    samples.length,
    'poses, bed and fruit gaps in mm',
    Math.round(bed * 1000),
    Math.round(minimum * 1000)
  )
  w.dispose()
}
for (const cpu of [true, false]) verify(cpu)
