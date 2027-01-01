import * as T from 'three'
import { color, fb } from '../paint.js'
import * as data from './somaBodyData.js'

const bytes = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0))
const { smoothstep } = T.MathUtils
const bell = (x) => Math.exp(-x * x)
export function somaBody(f, eve) {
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
  f.shapes.unshift(f.shapes.pop())
  f.surface(mesh, eve ? 0.18 : 0.22)
  mesh.userData.somaBody = { wrists: data.wrists, toes: data.toes }
}
