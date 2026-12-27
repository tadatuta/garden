import * as T from 'three'
import assert from 'node:assert/strict'
import { detail } from '../src/forms.js'
import { Model } from '../src/world/art.js'
import { stageAt, period, catches, plunges } from '../src/world/cycle.js'
import { palette } from '../src/world/rig.js'
import { furniture } from '../src/world/prince.js'
import { restingArm, brace, pad } from '../src/world/abyss/brace.js'
import { parts } from './mounted.mjs'
for (const cpu of [true, false]) {
  detail(cpu)
  const bones = palette()
  const arm = new Model({ cpu }, 1718, 835, 'Опора')
  restingArm(arm, () => new T.Color(0x888888))
  function assemble(m) {
    const root = new T.Group()
    for (const [i, g] of m.shapes.entries()) {
      const mesh = new T.Mesh(g)
      mesh.name = String(i)
      root.add(mesh)
    }
    root.updateMatrixWorld()
    return parts(root, bones)
  }
  const [sleeve, ...fingers] = assemble(arm)
  const plate = new Model({ cpu }, 1718, 835, 'Трон')
  furniture(plate, { block() {} }, 1718, 835)
  const seat = assemble(plate)
  const failures = new Map()
  const pin = new T.Vector3()
  let gap = 0
  const spread = fingers.map(() => 0)
  const neutral = bones.slice(3, 9).map((b) => b.clone())
  const rest = fingers.map((f) => f.points.at(-1).clone())
  for (let step = 0; step <= period * 30; step++) {
    const t = step / 30
    const pose = stageAt(t)
    brace(bones, pose)
    if (t === 0 || t === period)
      for (const [i, base] of neutral.entries()) assert(bones[i + 3].equals(base))
    assert(
      pin
        .fromArray(pad)
        .applyMatrix4(bones[4])
        .distanceTo(new T.Vector3(...pad)) < 1e-6
    )
    if (step % 10 && ![...catches, plunges[0].t, plunges[4].t].some((at) => Math.abs(t - at) < 0.54))
      continue
    for (const piece of [sleeve, ...fingers]) {
      piece.skin()
      for (const part of seat) {
        const contact = piece.hit(part)
        if (contact && !failures.has(piece.name + '/' + part.name))
          failures.set(piece.name + '/' + part.name, [t, contact.point.toArray()])
      }
    }
    for (const [i, f] of fingers.entries()) {
      const tip = f.points.at(-1)
      spread[i] = Math.max(spread[i], tip.distanceTo(rest[i]))
      if (!sleeve.hit(f)) failures.set('separated ' + i, t)
      for (const g of fingers.slice(i + 1)) if (f.hit(g)) failures.set('self ' + i + ' ' + g.name, t)
    }
    const distances = sleeve.points
      .filter(
        (p) => p.x < -0.75 && p.y < 9.27 && Math.hypot(p.x, p.z) > 1.85 && Math.hypot(p.x, p.z) < 2.04
      )
      .map((p) => p.y - pad[1])
    gap = Math.max(gap, Math.min(...distances))
  }
  console.log({ cpu, spread, gap }, failures)
  assert.equal(failures.size, 0)
  assert(gap < 0.002 && spread.every((v) => v > 0.022))
}
