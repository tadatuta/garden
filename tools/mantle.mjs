import assert from 'node:assert/strict'
import { Mesh } from 'three'
import { Model } from '../src/world/art.js'
import { palette } from '../src/world/rig.js'
import { stageAt, period } from '../src/world/cycle.js'
import { mantle, passage, gulps } from '../src/world/abyss/mantle.js'
import { surface } from './mesh-contact.mjs'

// Check the actual blended skin, including the three cuts in UV space.
// Under maximum strain the two hems must remain ordered and the seam
// vertices on the reverse must still coincide with the painted face.
for (const cpu of [true, false]) {
  const bones = palette(),
    g = mantle(new Model({ cpu }, 1718, 835, 'Грудь'))
  const mesh = new Mesh(g),
    cloth = surface(mesh, bones)
  const n = cpu ? 60 : 120,
    count = n * 27
  const { points } = cloth
  const { art } = g.attributes
  for (const v of g.index.array) assert(v < points.length)
  for (let i = 0; i < g.index.count; i += 3) {
    const u = [0, 1, 2].map((k) => art.getX(g.index.getX(i + k)))
    assert(Math.max(...u) - Math.min(...u) < 0.014, 'UV crossed the reverse seam')
  }
  const peaks = gulps.map(() => [22, 18, 12, 6].map((row) => ({ row, size: 0, t: 0 })))
  const p = points.map((x) => x.clone())
  let smallest = 1
  for (let k = 0; k <= period * 30; k++) {
    const t = k / 30
    passage(bones, stageAt(t))
    cloth.skin()
    if (t <= 4 || t >= 28) for (const [i, v] of points.entries()) assert(v.equals(p[i]))
    for (let i = n; i < count; i++) smallest = Math.min(smallest, points[i].y - points[i - n].y)
    for (let i = count; i < points.length; i++) assert(points[i].equals(points[((i - count) * n) / 3]))
    for (const [index, at] of gulps.entries()) {
      if (t < at - 0.5 || t > at + 2.1) continue
      for (const a of peaks[index]) {
        const i = a.row * n
        const width = points[i].distanceTo(points[i + n / 2]) / p[i].distanceTo(p[i + n / 2])
        if (width > a.size) Object.assign(a, { size: width, t })
      }
    }
  }
  console.log({ cpu, smallest }, peaks)
  assert(smallest > 0.0001)
  for (const [index, rows] of peaks.entries()) {
    for (const [i, row] of rows.entries()) {
      assert(row.size > 1.06)
      assert(Math.abs(row.t - gulps[index] - 0.365 * i) < 0.16)
    }
  }
}
