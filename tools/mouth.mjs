// Project both edges of the oral lining through the ten expression
// joints. A smiling mouth still has to open on an intake of breath.
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { Model } from '../src/world/art.js'
import { portrait } from '../src/world/portrait.js'
import { expression } from '../src/world/acting.js'
import { palette } from '../src/world/rig.js'
let samples = 0
for (const cpu of [true, false]) {
  detail(cpu)
  for (let k = 0; k < 6; k++) {
    const m = new Model({ cpu }, 1450, 870, 'Портрет')
    portrait(m, [0, 1.6, 0.06], k, [0.23, 0.54, -0.16], { sitter: true })
    const face = m.faces[0]
    const b = palette()
    const lining = m.shapes.findIndex((g) => g.name === 'Mouth lining')
    assert(lining >= 0)
    const sample = (index, i) => {
      const { position, joints } = m.shapes[lining + index].attributes
      const p = new T.Vector3().fromBufferAttribute(position, i)
      const q = p.clone().applyMatrix4(b[joints.getY(i)])
      return p
        .applyMatrix4(b[joints.getX(i)])
        .lerp(q, joints.getZ(i) / 255)
        .applyMatrix4(face.inverse)
    }
    for (const smile of [-0.7, 0, 0.85])
      for (const part of [0, 0.3, 0.72, 1]) {
        expression(b, face, 0, 0, 0, 0, smile, part, 0, 0.36)
        const gap = sample(0, 14).y - sample(0, 43).y
        assert(gap > face.h * (0.008 + 0.04 * part))
        for (let i = 0; i <= 28; i++) {
          const top = sample(0, i),
            bottom = sample(0, i + 29)
          const upper = sample(1, i),
            lower = sample(2, i)
          assert(top.distanceTo(upper) < 0.001 && bottom.distanceTo(lower) < 0.001)
          assert(top.y >= upper.y - 1e-6 && bottom.y <= lower.y + 1e-6)
          assert(top.z < upper.z && bottom.z < lower.z)
          samples++
        }
      }
  }
}
console.log(samples, 'lip pairs in both detail settings')
