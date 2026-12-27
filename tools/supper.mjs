import * as T from 'three'
import assert from 'node:assert/strict'
import { Model } from '../src/world/art.js'
import { supper } from '../src/world/tavern/index.js'
import { detail } from '../src/forms.js'
import { perform } from '../src/world/rig.js'
import { voices, locate } from '../src/acoustics.js'
import { conversations } from '../src/world/acting.js'
import { X, Z } from '../src/world/map.js'

for (const cpu of [true, false]) {
  const w = { cpu, scene: new T.Scene(), animate: [], paints: [], cast: Array(89), block() {} }
  detail(cpu)
  const m = new Model(w, 1551, 524, 'Таверна')
  supper(w, m)
  const table = m.place(0.95, 0, 0, 0)
  w.cast = w.cast.slice(89)
  w.scene.updateMatrixWorld()
  const inv = table.matrixWorld.clone().invert()
  const eye = new T.Vector3(X(1543), 7.16, Z(580))
  const point = eye.clone(),
    from = eye.clone(),
    to = eye.clone()
  const voicesHere = voices(w).filter((s) => s.actor)
  assert.equal(voicesHere.length, 4)
  assert.equal(new Set(voicesHere.map((v) => v.gain)).size, 4)
  conversations(w)
  const probes = w.cast.map((a) => {
    const { position: p, joints: j } = a.o.geometry.attributes
    const points = []
    for (let i = 0; i < p.count; i++) {
      const first = j.getX(i)
      if (first >= 13)
        points.push([new T.Vector3().fromBufferAttribute(p, i), first, j.getY(i), j.getZ(i) / 255])
    }
    return {
      points,
      neighbour: 0,
      light: 0,
      lip: 0,
      palm: -Infinity,
      world: inv.clone().multiply(a.o.matrixWorld),
      sole: 10,
      top: 10,
      wall: 10,
      glass: 10,
      left: Infinity,
      right: -Infinity,
    }
  })
  for (let frame = 0; frame <= 200; frame++) {
    const t = frame * 0.113
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    for (const [i, a] of w.cast.entries()) {
      const r = probes[i]
      const source = voicesHere.find((s) => s.actor === a)
      const f = a.body.face
      assert(source.bone === a.b[f.slot])
      point
        .set(0, -0.49, 0.73)
        .multiplyScalar(f.h)
        .applyMatrix4(f.frame)
        .applyMatrix4(a.b[f.slot])
        .applyMatrix4(a.o.matrixWorld)
      assert(point.distanceTo(locate(source, to)) < 0.00001)
      r.lip = Math.max(r.lip, a.character.lip)
      const aim = a.focusTarget === w.cast[i ^ 1] ? 'neighbour' : 'light'
      if (aim === 'light') assert.equal(a.focusTarget.name, 'Огонь свечи')
      r[aim] = Math.max(r[aim], a.fixation)
      let palm = Infinity
      for (const [v, j, k, f] of r.points) {
        from.copy(v).applyMatrix4(a.b[j])
        to.copy(v).applyMatrix4(a.b[k])
        point.copy(from).lerp(to, f).applyMatrix4(r.world)
        const { x, y, z } = point
        if (j >= 19 && j <= 24) {
          r.left = Math.min(r.left, x)
          r.right = Math.max(r.right, x)
        }
        if (j === 18) palm = Math.min(palm, y - 6.412)
        r.sole = Math.min(r.sole, y - 6.412)
        r.top = Math.min(r.top, Math.max(Math.abs(y - 7.125) - 0.0435, Math.abs(z - 5.072) - 0.3665))
        r.wall = Math.min(
          r.wall,
          z -
            3.357 -
            0.243 * Math.sqrt(Math.max(0, 1 - ((x + 0.661) / 2.675) ** 2 - ((y - 7.965) / 1.734) ** 2))
        )
        if (y > 7.16 && y < 7.53)
          r.glass = Math.min(r.glass, Math.hypot(x + 1.88 - 0.843 * i, z - 5.106) - 0.126)
      }
      r.palm = Math.max(r.palm, palm)
    }
  }
  for (const r of probes) {
    assert(r.lip > 0.02 && r.neighbour > 0.46 && r.light > 0.46, [r.neighbour, r.light, r.lip])
    assert(r.palm < 0.009, r.palm)
  }
  for (let i = 1; i < 4; i++) {
    const clearance = (probes[i].left - probes[i - 1].right) * 0.95
    console.log('leg clearance', i, clearance)
    assert(clearance > 0.015)
  }
  for (const { sole, top, wall, glass } of probes)
    console.log(cpu, ...[sole, top, wall, glass].map((d) => Math.round(d * 950)))
  assert(
    probes.every((r) => r.sole >= -0.004 && r.sole < 0.01 && r.top >= 0 && r.wall >= 0 && r.glass >= 0)
  )
}
