import { Group, Vector3 } from 'three'
import { detail, Forms } from '../src/forms.js'
import { X, Z } from '../src/world/map.js'
import { riverGlass } from '../src/world/riverGlass.js'
import { riverBalcony } from '../src/world/riverBalcony.js'
import { surface, crossing, assertClear, failPose } from './lib/contacts.mjs'

const origin = new Vector3(X(907), 0, Z(313))
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new Group(), paints: [], animate: [] }
  riverBalcony(w)
  // The pair on the left, two inverted acrobats, kneeling adult,
  // swimmer and onlooker, each with a separately posed head.
  const group = w.scene.children.map((o) => [surface(o), surface(o.children[0])])
  const f = new Forms()
  riverGlass(f, cpu)
  const o = f.mesh()
  o.name = 'Синяя сфера'
  o.position.copy(origin)
  o.scale.setScalar(1.06)
  o.updateMatrixWorld()
  // Allow compression of skin on the gilt top, but reject the underside
  // of the sill, its lip and the curved glass over and under the water.
  const shell = surface(o, undefined, (a, b, c) => [a, b, c].some((p) => p.y < 1.985 || p.y > 2.02))
  shell.skin()
  // The feet almost touch in two separate planes. By contrast the
  // hands below the rim must leave a sliver of blue between the tips.
  // Keep this independent of vertex order, including in lite.
  function checkGesture(i, j, pickLeft, pickRight, low, high) {
    const select = (index, predicate) =>
      group[index][0].points.filter((p) => predicate(o.worldToLocal(p.clone())))
    const left = select(i, pickLeft)
    const right = select(j, pickRight)
    let distance = Infinity,
      point
    for (const p of left)
      for (const q of right) {
        const gap = p.distanceTo(q) / 1.06
        if (gap < distance) {
          distance = gap
          point = p
        }
      }
    if (distance < low || distance > high)
      failPose(
        'Gallery gesture gap ' + distance,
        0,
        [w.scene.children[i].name, w.scene.children[j].name],
        point
      )
  }
  for (let k = 0; k < 12; k++) {
    const t = k * 0.89
    for (const update of w.animate) update(t)
    w.scene.updateMatrixWorld()
    for (const [body, head] of group) {
      if (!k) body.skin()
      head.skin()
    }
    if (!k) {
      for (const side of [-1, 1]) {
        const toes = (p) => p.y > 4.14 && (p.z - 3.93) * side > 0
        checkGesture(2, 3, toes, toes, 0, 0.006)
      }
      checkGesture(
        4,
        5,
        (p) => p.y < 1.6,
        (p) => p.y > 1.19,
        0.015,
        0.076
      )
    }
    for (const [i, pair] of group.entries()) {
      for (const [j, part] of pair.entries()) {
        if (k && !j) continue
        assertClear(crossing(part, shell), t)
        for (const [h, other] of group.entries()) {
          if (h === i) continue
          if (!k && i > h) continue
          for (const mesh of other) assertClear(crossing(part, mesh), t)
        }
        if (i === 5 || (j && i !== 2 && i !== 3)) continue
        const contacts = part.points.filter(
          (p) => Math.hypot(p.x - origin.x, p.z - origin.z) / 1.06 < 4.18
        )
        const foot = contacts.reduce((a, b) => (a.y < b.y ? a : b))
        if (Math.abs(foot.y / 1.06 - 2.01) > 0.008)
          failPose('Missing gallery support', t, [w.scene.children[i].name], foot)
      }
    }
  }
  console.log('rivers gallery', cpu ? 'lite' : 'full', group.length, 'figures, 12 poses')
}
