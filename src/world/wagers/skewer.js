import { Vector3 } from 'three'
import { color, fb, clamp, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { rings } from '../sculpt.js'

// The panel shows a pale point passing through an ochre, lobed
// form. Its identity is uncertain. The little crescent under the
// upper claw and the ladder of light strokes are visible in the paint.
const axis = new Vector3(0.55, 0.835, 0).normalize()
const centre = new Vector3(0.619, 2.188, 0.296)
const bell = (x) => Math.exp(-x * x)
function tine(m) {
  const n = m.world.cpu ? 16 : 32
  const profile = [
    [-0.27, 0.001],
    [-0.269, 0.026],
    [-0.26, 0.03],
    [-0.075, 0.031],
    [0.085, 0.031],
    [0.229, 0.031],
    [0.422, 0.031],
    [0.601, 0.031],
    [0.694, 0.031],
    [0.768, 0.026],
    [0.855, 0.014],
    [0.913, 0.002],
    [0.914, 0.0001],
  ]
  rings(
    m,
    profile.length,
    n,
    (i, a) => {
      const [t, r] = profile[i]
      const d = r * Math.sin(a)
      return [
        centre.x + axis.x * t + axis.y * d,
        centre.y + axis.y * t - axis.x * d,
        centre.z + r * Math.cos(a),
      ]
    },
    (x, y, z, i) => {
      const a = ((i % n) * TAU) / n
      const t = (x - centre.x) * axis.x + (y - centre.y) * axis.y
      const patina = 0.21 * fb(65 * x, 106 * y) + 0.14 * Math.cos(14 * a + 0.64 * y)
      const glint = bell((Math.sin(a) + 0.56) * 6)
      const shade = 0.81 * bell((t - 0.524) * 7.6) + 0.42 * bell(t * 10)
      return color(0x746345)
        .lerp(color(0xfff5cd), clamp(0.56 + patina + glint * 0.52 - shade))
        .multiplyScalar(1 - 0.44 * shade)
    }
  )
}

function form(m) {
  const n = m.world.cpu ? 42 : 88,
    rows = m.world.cpu ? 42 : 86
  const shape = (t, a) => {
    const v = 2 * t - 1,
      s = Math.sqrt(Math.max(0.000001, 1 - v * v))
    const lobe = bell((v + 0.056) / 0.42) * bell((Math.sin(a) + 1) * 3.7)
    const notch = bell((v - 0.418) / 0.175) * bell((Math.sin(a) + 1) * 6)
    const ridge = 0.0036 * Math.sin(36 * v + 0.6 * Math.cos(4 * a)) * bell((v - 0.22) / 0.58)
    const r =
      s * (0.105 + 0.008 * v + ridge + 0.003 * Math.sin(3 * a - 0.6 * v) + 0.052 * lobe - 0.015 * notch)
    return [
      0.925 - 0.032 * v + r * Math.sin(a),
      2.615 + 0.174 * v - 0.009 * s * Math.sin(a),
      0.296 + 0.87 * r * Math.cos(a),
    ]
  }
  rings(
    m,
    rows,
    n,
    (j, a) => shape(j / (rows - 1), a),
    (x, y, z, i) => {
      const a = ((i % n) * TAU) / n
      const v = y - 2.615
      const light = bell((x - 0.873) / 0.068) * bell((v - 0.067) / 0.115)
      const stain = 0.15 * fb(52 * x + 14 * z, 116 * y) + 0.088 * fb(183 * x, 99 * z - 136 * y)
      const cross = bell((Math.cos(416 * y + 18 * x - 35 * z) - 1) * 2.6)
      const folds = bell((v - 0.064) * 10) * (0.14 + 0.4 * light) * cross
      const dark = 0.52 * bell((v + 0.137) * 22) + 0.17 * Math.sin(a + 0.4)
      return color(0x452417)
        .lerp(color(0xd69a70), clamp(0.39 + stain + 0.28 * light - dark))
        .lerp(color(0xffe7be), clamp(0.18 * light + folds))
    }
  )
  for (let i = 0; i < 9; i++) {
    const a = 5.81 + i * 0.012,
      t = 0.487 + 0.043 * i
    const line = Array.from({ length: 10 }, (_, j) => {
      const pt = shape(t + 0.009 * Math.sin(j * 0.33), a - 0.19 + 0.045 * j)
      pt[2] += 0.0004
      return pt
    })
    m.curl(line, [0.0001, 0.0011, 0.0017, 0.0006, 0.00008], i % 3 === 1 ? 0xffdfb4 : 0xdaa879, 13, 5)
  }
}
export function skewer(w, root) {
  const m = new Model(w, 1439, 787, 'Светлое остриё')
  tine(m)
  form(m)
  return mount(m, root, [0, 0, 0])
}
