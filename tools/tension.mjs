// Measure the skinned figure against the *rendered* string axes, not
// just the wrist pivots. Each ring includes a duplicate seam vertex.
import assert from 'node:assert/strict'
import { Scene, Vector3, Line3 } from 'three'
import { detail } from '../src/forms.js'
import { harp } from '../src/world/instruments.js'
import { harpFigure } from '../src/world/harpFigure.js'
import { perform } from '../src/world/rig.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, cast: [], scene: new Scene(), paints: [], animate: [], block() {} }
  harp(w)
  const o = harpFigure(w)
  w.scene.updateMatrixWorld()
  const source = w.resonators.harp,
    frame = source.parent
  const toFrame = frame.matrixWorld.clone().invert().multiply(o.matrixWorld)
  const { position: p, joints: j } = o.geometry.attributes,
    b = o.actor.b
  const strings = frame.children.find((x) => x.isMesh).geometry.attributes.position
  const at = new Vector3(),
    v = at.clone(),
    near = at.clone(),
    line = new Line3()
  const rest = strings.array.slice()
  const courses = []
  let row = 0
  const sides = cpu ? 4 : 6
  while (row < strings.count) {
    const first = row,
      x = strings.getX(row)
    while (row < strings.count && Math.abs(x - strings.getX(row)) < 0.07) row += sides + 1
    const points = Array.from({ length: (row - first) / (sides + 1) }, () => new Vector3())
    assert(points.length >= 6)
    const r = strings.getZ(first) - strings.getZ(first + sides / 2)
    courses.push({ first, points, r: Math.abs(r) / 2 })
  }
  assert.equal(courses.length, 23)
  let min = 1,
    far = 0
  for (let h = 0; h <= 122; h++) {
    const t = h * 0.197
    source.vibration = h % 3 === 0 ? 0 : 1
    for (const run of w.animate) run(t)
    perform(w, t, o.position)
    for (const { first, points, r } of courses) {
      assert(r > 0.019 && r < 0.025)
      for (let k = 0; k < points.length; k++) {
        const start = first + k * (sides + 1)
        points[k]
          .fromBufferAttribute(strings, start)
          .lerp(v.fromBufferAttribute(strings, start + sides / 2), 0.5)
        if (!k || k === points.length - 1) assert.equal(strings.getX(start), rest[3 * start])
      }
    }
    const grips = [1, 1]
    for (let k = 0; k < p.count; k++) {
      const bone = j.getX(k)
      at.fromBufferAttribute(p, k)
        .applyMatrix4(b[bone])
        .lerp(v.fromBufferAttribute(p, k).applyMatrix4(b[j.getY(k)]), j.getZ(k) / 255)
        .applyMatrix4(toFrame)
      if (at.z < -0.18) continue
      const i = Math.round((at.x + 1.127) / 0.154)
      if (!courses[i]) continue
      const { points, r } = courses[i]
      const n = points.length - 1
      const row = Math.max(
        0,
        Math.min(n - 1, Math.floor((n * (at.y - points[0].y)) / (points[n].y - points[0].y)))
      )
      line.set(points[row], points[row + 1]).closestPointToPoint(at, true, near)
      const gap = near.distanceTo(at) - r
      min = Math.min(min, gap)
      if (i === 7 && bone === 15) grips[0] = Math.min(grips[0], gap)
      if (i === 20 && bone === 18) grips[1] = Math.min(grips[1], gap)
    }
    far = Math.max(far, ...grips)
  }
  source.vibration = 0
  for (const run of w.animate) run(25)
  for (let i = 0; i < strings.array.length; i += 3) assert.equal(strings.array[i], rest[i])
  console.log(cpu ? 'lite' : 'full', { min, far })
  assert(min > 0 && far < 0.015)
}
