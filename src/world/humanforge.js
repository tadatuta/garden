// Both sitters use the same welded MPFB2 topology. Only their rest shapes
// and occlusion differ. See tools/humanforge for the offline pose solve.
import * as T from 'three'
import { color, fb } from '../paint.js'
import { refine } from './anatomy.js'
import * as data from './humanforgeData.js'

const bytes = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0))
const { smoothstep } = T.MathUtils
const bell = (x) => Math.exp(-x * x)
export function forgedBody(f, eve) {
  const mesh = new T.BufferGeometry()
  const xyz = new Int16Array(bytes(eve ? data.eve : data.adam).buffer)
  const shade = bytes(eve ? data.eveShade : data.adamShade)
  mesh.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Float32Array.from(xyz, (x) => x / 128),
      3
    )
  )
  mesh.setIndex(new T.BufferAttribute(new Uint16Array(bytes(data.triangles).buffer), 1))
  mesh.computeVertexNormals()
  const n = mesh.attributes.normal
  const ivory = color(eve ? 0xefe0bd : 0xe7d2a6),
    chalk = color(0xfff5d6),
    ochre = color(0xb17954),
    green = color(0x83907c),
    rose = color(0xe18b70),
    dye = new T.Color()
  f.ink(mesh, (x, y, z, i) => {
    const v = f.oy - y,
      u = x + f.ox
    const depth = shade[i] / 255
    const wash = fb(0.13 * x + 0.068 * z, 0.098 * y - 0.027 * z)
    const light = smoothstep(0.68 * n.getZ(i) + 0.64 * n.getY(i) - 0.32 * n.getX(i), 0.1, 1)
    const neck = 1 - smoothstep(v, eve ? 696 : 727, eve ? 708 : 740)
    const knee = bell((v - (eve ? 798 : 805)) / 5) * bell((u - (eve ? 311 : 183)) / 9)
    const elbow = bell((v - (eve ? 738 : 768)) / 5) * smoothstep(Math.abs(u - (eve ? 310 : 139)), 11, 18)
    const half = smoothstep(-n.getX(i), -0.3, 0.94) * (1 - light)
    return dye
      .copy(ivory)
      .lerp(chalk, 0.08 + 0.31 * light)
      .lerp(green, 0.14 * half)
      .lerp(rose, 0.17 * knee + 0.14 * elbow)
      .lerp(ochre, 0.32 * depth + 0.11 * neck)
      .multiplyScalar(1 + 0.049 * wash - 0.26 * depth - 0.084 * neck)
  })
  // skinCage puts the body first in both cases. Keep the same layout so
  // the original hands, portrait and ground fitting can work unchanged.
  f.shapes.unshift(f.shapes.pop())
  refine(mesh)
  f.surface(mesh, eve ? 0.18 : 0.22)
  mesh.userData.humanforge = true
}

// Transfer facial relief onto the animated portrait. The new depth field
// lives in local head coordinates. The eye margins, lashes, nostrils and
// lips need the same falloff as the skin beneath them.
export function forgedPortrait(f, first, eve) {
  const field = bytes(eve ? data.eveFace : data.adamFace)
  const face = f.faces.at(-1)
  const pt = new T.Vector3()
  for (const g of f.shapes.slice(first)) {
    const { position: p, color: c, joints } = g.attributes
    if (joints.getY(0) === 0) continue
    for (let i = 0; i < p.count; i++) {
      pt.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = pt,
        u = Math.abs(x)
      if (u >= 0.66 || y <= -0.94 || y >= 0.57 || z < 0.15) continue
      const a = u * 40,
        b = (1 + y) * 40,
        k = Math.floor(a) + 29 * Math.floor(b)
      const value = (j) => T.MathUtils.lerp(field[j], field[j + 1], a % 1)
      const depth = T.MathUtils.lerp(value(k), value(k + 29), b % 1) / 255
      const front =
        smoothstep(z, 0.15, 0.51) *
        (1 - smoothstep(u, 0.49, 0.66)) *
        smoothstep(y, -0.94, -0.76) *
        (1 - smoothstep(y, 0.36, 0.57))
      const eye = bell((u - 0.26) / 0.23) * bell(y / 0.125)
      // Pin the blink pivot. Soften the hard transition from nose to cheek.
      const gain = front * (1 - 0.99 * eye)
      pt.z += gain * T.MathUtils.clamp(depth - z, -0.15, 0.15) * (eve ? 0.47 : 0.39)
      pt.x *= 1 + gain * (eve ? 0.038 : 0.02) * bell((y + 0.33) / 0.25)
      pt.multiplyScalar(face.h).applyMatrix4(face.frame)
      p.setXYZ(i, pt.x, pt.y, pt.z)
      if (c.getX(i) > 0.52) {
        const glaze = front * (0.08 + 0.19 * eye + 0.09 * bell((y + 0.28) / 0.15))
        c.setXYZ(
          i,
          T.MathUtils.lerp(c.getX(i), 0.97, glaze),
          T.MathUtils.lerp(c.getY(i), 0.89, glaze),
          T.MathUtils.lerp(c.getZ(i), 0.72, glaze)
        )
      }
    }
    g.computeVertexNormals()
  }
}
