import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { furniture } from '../src/world/prince.js'
import { Model } from '../src/world/art.js'
import { palette } from '../src/world/rig.js'
import { feetInClay, balance } from '../src/world/abyss/ewers.js'
import { catches, period, plunges } from '../src/world/cycle.js'
import { parts } from './mounted.mjs'
import { partition, surface } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const m = new Model({ cpu }, 1718, 835, 'Кувшины')
  const bones = palette()
  feetInClay(m, () => new T.Color(0x678ace))
  const group = new T.Group()
  for (const g of m.shapes) group.add(new T.Mesh(g))
  group.updateMatrixWorld()
  const pieces = parts(group, bones)
  assert.equal(pieces.length, 6)
  const chair = new Model({ cpu }, 1718, 835, 'Трон')
  furniture(chair, { block() {} }, 1718, 835)
  const fixed = new T.Group()
  for (const [i, g] of chair.shapes.entries()) {
    g.computeBoundingBox()
    if (!pieces.some((a) => g.boundingBox.intersectsBox(a.box.clone().expandByScalar(0.11)))) continue
    const mesh = new T.Mesh(g)
    mesh.name = String(i)
    fixed.add(mesh)
  }
  const seat = parts(fixed)
  const rest = []
  for (const i of [0, 3]) {
    const jar = pieces[i + 1]
    const loop = group.children[i + 2]
    const mid = pieces[i + 2].box.getCenter(new T.Vector3()).y
    for (const dir of [-1, 1]) {
      const half = surface(loop, bones, (a, b, c) => [a, b, c].every((p) => dir * (p.y - mid) > 0))
      half.skin()
      partition(half)
      assert(jar.hit(half), 'Detached handle')
    }
    rest.push(jar.box.getCenter(new T.Vector3()))
  }
  let clearance = Infinity
  const peaks = [0, 0]
  const v = new T.Vector3()
  for (let f = 0; f <= period * 60; f++) {
    const t = f / 60
    balance(bones, t)
    for (const i of [0, 1]) {
      const bone = bones[i + 1]
      const dx = v.copy(rest[i]).applyMatrix4(bone).distanceTo(rest[i])
      peaks[i] = Math.max(peaks[i], dx)
      if (t < 4 || t >= 28) assert(dx < 1e-7)
    }
    if (f % 10) continue
    for (const p of pieces) p.skin()
    if (f === 0 || f === 700 || f === 960 || f === 1210 || f === 1410)
      for (const [i, a] of pieces.entries())
        for (const b of seat) {
          const hit = a.hit(b)
          assert(!hit, 'Chair or drape intersects part ' + i + ' at ' + t + 's, geometry ' + b.name)
        }
    for (const a of pieces.slice(0, 3))
      for (const b of pieces.slice(3)) assert(!a.hit(b), 'Legs intersect')
    for (const i of [0, 3]) {
      assert(!pieces[i].hit(pieces[i + 1]), 'Ankle intersects clay')
      assert(!pieces[i].hit(pieces[i + 2]), 'Ankle intersects handle')
    }
    // Distance to the two visible faces of the square upright.
    for (const p of pieces[1].points)
      clearance = Math.min(
        clearance,
        Math.hypot(Math.max(Math.abs(p.x + 1.59) - 0.128, 0), Math.max(Math.abs(p.z - 1.52) - 0.121, 0))
      )
  }
  console.log({ cpu, clearance, peaks })
  assert(clearance > 0.002)
  assert(peaks.every((x) => x > 0.04 && x < 0.095))
  for (const at of [...catches, plunges[0].t, plunges[4].t]) {
    balance(bones, at + 0.32)
    const drift = rest.map((p, i) => v.copy(p).applyMatrix4(bones[i + 1]).x - p.x)
    assert(drift.every((x) => (catches.includes(at) ? x < -0.024 : x > 0.024)))
    assert(Math.abs(drift[0] - drift[1]) > 0.001)
  }
}
