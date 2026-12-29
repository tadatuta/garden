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
  for (let k = 0; k < 12; k++) {
    const t = k * 0.89
    for (const update of w.animate) update(t)
    w.scene.updateMatrixWorld()
    for (const [body, head] of group) {
      if (!k) body.skin()
      head.skin()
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
