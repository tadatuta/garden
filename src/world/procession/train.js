import { DynamicDrawUsage, MathUtils, Object3D, Vector3 } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { rings } from '../sculpt.js'
import { pulse } from '../rig.js'

const bell = (x) => Math.exp(-x * x)
const smooth = MathUtils.smoothstep
const dark = color(0x232017)
const green = color(0x695f32)
const lemon = color(0xf7e877)
const period = 21.8

// The bright band breaks off at the shoulder, then falls in a diagonal
// before running level along the front of the crowd. A folded train is
// one reading of that stroke. Its far side turns back under the hem.
export function train(w, parent, clasp) {
  const m = new Model(w, 1478, 213, 'Золотая кромка над мостом')
  const n = w.cpu ? 40 : 84,
    sides = w.cpu ? 20 : 44
  const length = 1.421
  const restLine = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const depth = smooth(u, 0, 0.21)
    const fan = (1 - Math.exp(-u * 10.8)) * (1 - smooth(u, 0.69, 1))
    const y =
      -0.369 * depth -
      0.063 * smooth(u, 0.77, 1) -
      0.052 * bell((u - 0.061) / 0.054) * smooth(u, 0, 0.035) +
      0.066 * fan +
      0.021 * fan * Math.cos(8.2 * u + 1.08)
    const z =
      0.067 * (1 - Math.exp(-u * 41)) + 0.035 * Math.sin(10.6 * u) * fan - 0.087 * smooth(u, 0.64, 1)
    restLine.push(new Vector3(length * u, y, z))
  }
  rings(
    m,
    n + 1,
    sides,
    (i, a) => {
      const u = i / n
      const { x, y, z } = restLine[i]
      const v = Math.cos(a),
        f = Math.sin(a)
      const fan = (0.018 + 0.131 * (1 - Math.exp(-u * 10.7))) * (0.012 + 0.988 * (1 - smooth(u, 0.72, 1)))
      const fold = 0.021 * Math.sin(8.8 * v - 5.7 * u) + 0.007 * Math.cos(14 * v - 8 * u) + 0.009 * v
      const seam = 0.0045 * (bell((v + 0.87) / 0.075) + 0.57 * bell((v - 0.917) / 0.055))
      const curl = 0.046 * Math.sin(6.8 * u + 0.37) * v + seam
      return [x, y + fan * v, z + ((fold + curl) * fan) / 0.149 + f * (0.001 + fan * 0.056)]
    },
    (x, y, z, k) => {
      const u = x / length
      const a = (TAU * (k % sides)) / sides,
        v = Math.cos(a)
      const crest = 0.55 + 0.45 * Math.cos(8.8 * v - 5.7 * u)
      const grain = fb(41 * u + 2.9 * v, 6 * v + 3 * u)
      const nap = 0.092 * Math.cos(55 * v + 21 * u + 4 * grain)
      const border = 0.81 * bell((v + 0.91) / 0.182) + 0.19 * bell((v - 0.96) / 0.06)
      const highlight = bell((u - 0.164) / 0.188) * (0.12 + 0.93 * smooth(-v, -0.18, 0.95))
      const shine =
        (border * (1 - 0.82 * smooth(u, 0.17, 0.88)) + 0.96 * highlight) *
        (0.8 + 0.19 * crest + 0.15 * grain)
      return dark
        .clone()
        .lerp(green, 0.18 + 0.31 * crest + 0.08 * grain + 0.27 * highlight)
        .lerp(lemon, Math.min(0.94, shine) * (Math.sin(a) < 0 ? 0.52 : 1))
        .multiplyScalar(0.95 + nap + 0.16 * grain + 0.76 * shine)
    }
  )
  const cloth = mount(m, parent, [0, 0, 0])
  const edge = new Object3D()
  edge.name = 'Шорох по нижней кромке'
  cloth.add(edge)
  const g = cloth.geometry
  const p = g.attributes.position.setUsage(DynamicDrawUsage)
  const rest = p.array.slice()
  g.computeBoundingSphere()
  g.boundingSphere.radius += 0.19
  const anchor = new Vector3()
  const wave = new Vector3()
  const previous = new Vector3()
  // The ridges displace the centre of a cross section. Use the finished
  // surface as the neutral line, so the folded hem keeps its length.
  const sample = new Vector3()
  for (const [i, centre] of restLine.entries()) {
    centre.set(0, 0, 0)
    for (let j = 0; j < sides; j++) centre.add(sample.fromBufferAttribute(p, i * sides + j))
    centre.multiplyScalar(1 / sides)
  }
  const lengths = restLine.map((v, i) => (i ? v.distanceToSquared(restLine[i - 1]) : 0))
  let last = -Infinity
  function follow(t, eye) {
    parent.worldToLocal(clasp.getWorldPosition(anchor))
    cloth.position.copy(anchor)
    if (
      last === t ||
      (eye && t > last && t - last < 0.125 && eye.distanceToSquared(parent.getWorldPosition(wave)) > 256)
    )
      return
    last = t
    const time = MathUtils.euclideanModulo(t, period)
    const phase = (TAU * time) / period
    // Carry the gust from the fastening to the loose end. Solve the
    // remaining forward displacement from the fixed span of each row.
    previous.copy(restLine[0])
    for (let i = 1; i <= n; i++) {
      const u = i / n
      const gust = pulse(time - 1.45 * u, 1.83, 2.35, 2.54, 3.59)
      const slack = u * u * (3 - 2 * u)
      const ripple = Math.sin(5 * phase - 9 * u) - Math.sin(-9 * u)
      const lift = slack * (0.079 * gust + 0.013 * ripple)
      const drift = slack * (0.046 * gust + 0.023 * (Math.sin(4 * phase - 6 * u) + Math.sin(6 * u)))
      const angle = slack * (0.187 * gust + 0.072 * ripple)
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const base = restLine[i]
      wave.set(0, base.y + lift, base.z + drift)
      const dy = wave.y - previous.y,
        dz = wave.z - previous.z
      wave.x = previous.x + Math.sqrt(Math.max(0, lengths[i] - dy * dy - dz * dz))
      for (let j = 0; j < sides; j++) {
        const k = i * sides + j
        const y = rest[3 * k + 1] - base.y,
          z = rest[3 * k + 2] - base.z
        p.setXYZ(k, wave.x, wave.y + c * y - s * z, wave.z + s * y + c * z)
      }
      previous.copy(wave)
    }
    edge.position.fromBufferAttribute(p, Math.round(0.73 * n) * sides + sides / 2)
    p.needsUpdate = true
    g.computeVertexNormals()
  }
  follow(0)
  w.animate.push(follow)
  return { cloth, edge, n, sides }
}
