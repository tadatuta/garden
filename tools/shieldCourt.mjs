import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { voices } from '../src/acoustics.js'
import { shieldCourt } from '../src/world/shieldCourt.js'

const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
for (const cpu of [true, false]) {
  detail(cpu)
  const paint = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  const w = {
    cpu,
    ground,
    scene: new T.Scene(),
    animate: [],
    paints: [paint, paint, paint],
    flesh: paint,
  }
  const root = shieldCourt(w)
  const cast = w.cast
  assert.equal(cast.length, 7)
  assert(cast.every((a) => a.additional))
  const calls = voices(w).filter((s) => s.actor)
  assert.equal(calls.length, cast.length)
  assert.equal(new Set(calls.map((s) => s.cue[1])).size, 7)
  w.scene.updateMatrixWorld()
  const bounds = new T.Box3()
  const v = new T.Vector3(),
    point = new T.Vector3(),
    other = new T.Vector3()
  const inv = root.matrixWorld.clone().invert()
  let runway = Infinity
  const measure = (p) => {
    bounds.expandByPoint(p)
    runway = Math.min(runway, p.y - terrainY(ground, p.x, p.z))
  }
  const pos = root.geometry.attributes.position
  for (let i = 0; i < pos.count; i++)
    measure(v.fromBufferAttribute(pos, i).applyMatrix4(root.matrixWorld))
  for (const [k, a] of cast.entries()) {
    const { position: p, joints: j } = a.o.geometry.attributes
    const rest = a.b.map((m) => m.clone())
    a.update(a, 0)
    a.b.forEach((m, i) => rest[i].copy(m))
    for (let q = 0; q <= 510; q++) {
      a.update(a, q / 30)
      for (const m of a.b) assert(m.elements.every(Number.isFinite))
    }
    a.b.forEach((m, i) => assert(m.equals(rest[i])))
    const probes =
      k === 0
        ? [0, 2.98, 7.19, 9]
        : [0, a.masque.cue[1] - 0.25, a.masque.cue[1] + 0.11, a.masque.cue[1] + 0.65]
    const feet = new Map()
    let worst = 0,
      radius = 0,
      leg = Infinity
    for (const t of probes) {
      a.update(a, t)
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i)
        point
          .copy(v)
          .applyMatrix4(a.b[j.getX(i)])
          .lerp(other.copy(v).applyMatrix4(a.b[j.getY(i)]), j.getZ(i) / 255)
        const foot = k && v.x < 1.412 && v.y < 0.0021
        if (foot) {
          const name = (v.x < 0.9 ? 'front' : 'hind') + (v.z > 0 ? 'a' : 'b')
          feet.set(name, Math.min(feet.get(name) ?? 100, point.y))
        }
        point.applyMatrix4(a.o.matrixWorld)
        measure(point)
        const { x, y, z } = point.applyMatrix4(inv)
        if (foot) {
          radius = Math.max(radius, Math.hypot(x / 1.697, z / 1.635))
        }
        if (y < 0 && k === 0 && x > -0.9) leg = Math.min(leg, z)
        if (
          y < -0.0005 &&
          y > -0.076 &&
          Math.hypot(x / 1.69, z / 1.63) < 0.99 &&
          Math.hypot((x + 0.17) / 0.184, (z - 0.172) / 0.154) > 1
        ) {
          worst = Math.max(worst, Math.min(-y, 0.077 + y))
        }
      }
    }
    assert(worst < 0.001, 'through the wafer ' + a.o.name + ' ' + worst)
    if (k) {
      assert.equal(feet.size, 4, a.o.name)
      assert(radius < 1, 'paw hanging over the edge')
      assert(
        [...feet.values()].every((y) => Math.abs(y) < 0.0001),
        'paw / wafer'
      )
    } else assert(leg > 0, 'ankle reached the knife')
  }
  bounds.translate(root.position.clone().negate())
  console.log({ cpu, runway, bounds })
  assert(bounds.min.x > -2.35 && bounds.max.x < 3.9)
  assert(bounds.min.z > -1.94 && bounds.max.z < 2)
  assert(bounds.max.y < 0.92)
  assert(runway > 2.21)
}
