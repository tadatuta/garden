import * as T from 'three'
import { detail } from '../src/forms.js'
import { X, Z } from '../src/world/map.js'
import { circleOfPipes } from '../src/world/pipers/index.js'
import { perform } from '../src/world/rig.js'
import { voices, locate } from '../src/acoustics.js'
import { cuts } from '../src/foley.js'
import assert from 'node:assert/strict'
const centre = new T.Vector3(X(1551) + 0.95, 0.95 * 11.72, Z(524))
const p = new T.Vector3(),
  q = p.clone(),
  eye = p.clone()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new T.Scene(), paints: [], cast: Array(93), animate: [], block() {} }
  circleOfPipes(w)
  w.cast = w.cast.slice(93)
  assert.equal(w.cast.length, 10)
  const streams = voices(w).filter((s) => s.actor)
  assert.equal(new Set(streams.map((s) => s.cue[1])).size, 10)
  const stats = w.cast.map((a) => {
    const s = streams.find((s) => s.actor === a)
    assert(s.event && cuts[s.name])
    const { position, joints } = a.o.geometry.attributes
    const points = []
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i)
      if (y < 0.068 || i % 29 === 0)
        points.push([
          new T.Vector3().fromBufferAttribute(position, i),
          joints.getX(i),
          joints.getY(i),
          joints.getZ(i) / 255,
        ])
    }
    return {
      s,
      points,
      low: 100,
      radius: 0,
      pipe: 100,
      slip: 0,
      foot: [null, null],
      box: new T.Box3(),
      touches: 0,
    }
  })
  const line = new T.Line3(
    new T.Vector3(X(1551) - 1.73 * 0.95, 15.84 * 0.95, Z(524) + 0.12 * 0.95),
    new T.Vector3(X(1551) - 3.33 * 0.95, 11.39 * 0.95, Z(524) + 3.17 * 0.95)
  )
  // Just over one full circuit of the ivory plate.
  for (let j = 0; j <= 675; j++) {
    const t = 0.096 * j
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
    eye.copy(centre).add(new T.Vector3(6 * sin(t * 0.66), 1, 6 * cos(t * 0.66)))
    perform(w, t, eye)
    for (const [i, a] of w.cast.entries()) {
      const r = stats[i]
      r.box.makeEmpty()
      assert(Number.isFinite(locate(r.s, p).length()))
      for (const [v, k, l, f] of r.points) {
        p.copy(v).applyMatrix4(a.b[k])
        if (f > 0) p.lerp(q.copy(v).applyMatrix4(a.b[l]), f)
        p.applyMatrix4(a.o.matrixWorld)
        r.box.expandByPoint(p)
        const h = p.y - centre.y
        r.low = Math.min(r.low, h)
        if (h < 0.095) r.radius = Math.max(r.radius, Math.hypot(p.x - centre.x, p.z - centre.z))
        const u = line.closestPointToPointParameter(p, true)
        line.at(u, q)
        r.pipe = Math.min(r.pipe, p.distanceTo(q) - 0.95 * (0.171 + 0.27 * u))
      }
      for (const foot of [0, 1]) {
        if ((a.beat + foot) % 2 >= 1) {
          r.foot[foot] = null
          continue
        }
        const bone = a.b[(a.dance ? 21 : 19) + 3 * foot]
        p.set(foot ? 0.139 : -0.139, 0.09, 0)
          .applyMatrix4(bone)
          .applyMatrix4(a.o.matrixWorld)
        if (r.foot[foot]) r.slip = Math.max(r.slip, r.foot[foot].distanceTo(p))
        r.foot[foot] = p.clone()
      }
    }
    for (let i = 0; i < 10; i += 2) if (stats[i].box.intersectsBox(stats[i + 1].box)) stats[i].touches++
  }
  for (const [i, s] of stats.entries())
    console.log(
      cpu ? 'lite' : 'full',
      w.cast[i].id,
      ...[s.low, s.radius, s.pipe, s.slip].map((y) => y.toFixed(5)),
      s.touches
    )
  assert(stats.every((s) => s.low > -0.003 && s.radius < 6.19 && s.pipe >= 0 && s.slip < 0.0001))
}
function sin(x) {
  return Math.sin(x)
}
function cos(x) {
  return Math.cos(x)
}
