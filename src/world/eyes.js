import * as T from 'three'
import { color, clamp, TAU } from '../paint.js'
import { rings, tone } from './sculpt.js'
import { assign, bind } from './rig.js'
import { ivory } from './art.js'

// A strip whose two borders both conform to the face. One edge follows
// the mobile rim of a lid or lip and the other disappears into the skin.
export function ribbon(m, n, rows, at, dye) {
  const g = new T.PlaneGeometry(1, 1, n, rows)
  const p = g.attributes.position
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= rows; j++) p.setXYZ(j * (n + 1) + i, ...at((2 * i) / n - 1, j / rows))
  g.computeVertexNormals()
  return m.ink(g, dye)
}
const arch = (t) => Math.max(0, 1 - t * t)
export function eye(m, k, c, wig, slot, d, sample, complexion, sitter, eden) {
  const study = eden && !m.classic
  const n = m.world?.cpu ? 18 : 26
  const x = d * 0.259,
    y = k % 2 ? 0.039 : 0.054
  const width = m.berry
    ? 0.113
    : eden
      ? (study ? [0.1, 0.106, 0.093] : [0.118, 0.128, 0.109])[k]
      : [0.133, 0.142, 0.125, 0.138, 0.148, 0.126][k]
  const tip = [0.009, -0.001, 0.013, 0.014, -0.005, -0.009][k]
  const height = m.berry ? 0.036 : [0.044, 0.04, 0.046, 0.041, 0.036, 0.033][k] + (sitter ? 0.005 : 0)
  const line = (t) => y - 0.008 + tip * t + (eden && k === 2 ? 0.032 * t * t - 0.014 : 0)
  // The bulge continues beneath both rims. This keeps the moving iris
  // behind the upper lid even when the eye turns sideways.
  const surface = (t, v) => 0.648 - (study ? 0.054 : 0.064) * t - 0.04 * t * t - 0.018 * v * v
  const rim = (t, up) => {
    const bow = arch(t) ** 0.8
    const a = d * (0.259 + width * t),
      b = line(t) + bow * (up ? height * (1.06 - 0.15 * t) : -0.032)
    return [a, b, surface(t, bow * (up ? 0.97 : -0.87)) + 0.01]
  }
  const white = ribbon(
    m,
    n,
    7,
    (t, v) => {
      const [a, b] = rim(t, false),
        top = rim(t, true)[1]
      return [a, b + (top - b) * v, surface(t, arch(t) ** 0.8 * (v * 1.84 - 0.87))]
    },
    (px, py) => color(0xeadbbd).lerp(color(0x97523b), clamp(0.12 + 4 * (py - y) + 25 * (px - x) ** 2))
  )
  bind(white, slot + 1)
  const first = m.shapes.length
  const pupil = m.berry ? x - d * 0.009 : x - 0.003 + 0.007 * Math.sin(k * 4.3)
  const iris = color([0x708254, 0x946233, 0x577575, 0x68402e, 0x7c5832, 0x776047][k])
  if (m.berry) iris.copy(color(0x445249))
  else if (sitter) iris.multiplyScalar(0.75)
  const radius = m.berry
    ? 0.047
    : study
      ? [0.062, 0.054, 0.044][k]
      : eden
        ? [0.059, 0.052, 0.048][k]
        : sitter
          ? 0.05
          : 0.046
  const z = 0.655 - 0.45 * d * (pupil - x)
  rings(
    m,
    7,
    24,
    (i, a) => {
      const r = i / 6,
        dx = radius * r * Math.sin(a),
        dy = radius * r * Math.cos(a)
      return [pupil + dx, y + 0.002 + dy, z - 0.44 * d * dx + 0.006 * (1 - r * r) - 0.009 * r * r]
    },
    (px, py, pz, i) => {
      const r = Math.floor(i / 24) / 6,
        grain = Math.sin((i * 11 * TAU) / 24)
      return iris
        .clone()
        .multiplyScalar(
          (0.97 + grain * 0.14 - (py - y) * 6.2) * (r === 1 ? 0.42 : r < 0.51 ? 0.39 : 1.06)
        )
    }
  )
  m.oval([pupil, y + 0.003, z + 0.006], [0.023, 0.025, 0.008], 0x251e18, [0, 0.41 * d, 0], 14)
  m.oval([pupil - 0.011, y + 0.015, z + 0.014 + 0.005 * d], [0.008, 0.009, 0.004], ivory, [], 9)
  m.oval([pupil + 0.009, y - 0.012, z + 0.013 - 0.004 * d], [0.004, 0.003, 0.003], 0xcda973, [], 8)
  // The gaze follows the fruit below the lid. The two eyes converge
  // slightly, with a single dull reflection rather than two bright points.
  if (m.berry) {
    for (const g of m.shapes.slice(first)) g.translate(0, -0.005, 0)
    const wash = m.shapes.at(-1).attributes.color.array
    for (let i = 0; i < wash.length; i++) wash[i] *= 0.45
  }
  assign(m, first, slot + (d < 0 ? 2 : 3))
  for (const up of [false, true]) {
    const joint = up ? slot + 4 : slot + 5
    const weight = (a) => Math.max(0, arch((a * d - 0.259) / width)) ** 0.72
    const rimColor = color(eden ? 0x94704a : up ? 0x8c4a32 : 0xb66348)
    const margin = ribbon(
      m,
      n,
      6,
      (t, v) => {
        const [a, b, z] = rim(t, up),
          extent = arch(t) ** 0.38
        const py = b + extent * (up ? 0.087 : -0.089) * v
        const pz = sample(a, py, z - 0.04) - (study ? 0.022 : 0.006)
        return [a, py, z + (pz - z) * v + extent * 0.007 * Math.sin(Math.PI * v)]
      },
      (a, b, z, i) => {
        const t = Math.floor(i / (n + 1)) / 6
        return complexion(a, b, z)
          .lerp(rimColor, 0.27 * (1 - t) ** 3)
          .multiplyScalar(1 + (up ? 0.05 : -0.074) * Math.sin(t * 3.14))
      }
    )
    // Dissolve the hard edge of the strip into the underlying orbit.
    const { position, normal } = margin.attributes
    const local = new T.Vector3(),
      orbital = new T.Vector3()
    for (let i = 0; i < normal.count; i++) {
      const a = position.getX(i),
        b = position.getY(i),
        r = Math.floor(i / (n + 1)) / 6
      local.fromBufferAttribute(normal, i)
      if (local.z < 0) local.negate()
      orbital
        .set(
          sample(a - 0.013, b, 0.64) - sample(a + 0.013, b, 0.64),
          sample(a, b - 0.013, 0.64) - sample(a, b + 0.013, 0.64),
          0.026
        )
        .normalize()
      local.lerp(orbital, 0.36 + 0.64 * Math.sqrt(r)).normalize()
      normal.setXYZ(i, ...local)
    }
    bind(margin, slot, joint, (a, b, z, i) => weight(a) * (1 - Math.floor(i / (n + 1)) / 6))
    const path = Array.from({ length: n + 1 }, (_, i) => rim((i * 2) / n - 1, up))
    const outline = m.curl(
      path,
      up
        ? eden && k === 2
          ? [0.001, 0.011, 0.016, 0.013, 0.001]
          : [0.001, 0.007, 0.01, 0.008, 0.002]
        : [0.001, 0.004, 0.003, 0.004, 0.001],
      up ? (eden ? 0x614527 : 0x49301f) : tone(c, 0.67),
      n + 4,
      6
    )
    bind(outline, slot, joint, weight)
    if (up) {
      const fold = path.map(([a, b, z]) => {
        const py = b + 0.062 * weight(a)
        if (study) return [a, py, sample(a, py, z) - 0.016 + 0.006 * weight(a)]
        return [a, py, 0.29 * z + 0.71 * sample(a, py, z) + 0.012 * weight(a)]
      })
      bind(
        m.curl(fold, [0.0002, 0.003, 0.004, 0.003, 0.0004], tone(c, study ? 0.79 : 0.68), n, 5),
        slot,
        joint,
        (a) => 0.31 * weight(a)
      )
      for (let j = 0; j < 6; j++) {
        const [a, b, z] = rim(-0.05 + j * 0.146, true)
        const lash = m.curl(
          [
            [a, b, z],
            [a + d * 0.006, b + 0.003, z + 0.01],
            [a + d * 0.017, b + 0.013, z + 0.013],
          ],
          [0.003, 0.002, 0.0001],
          tone(wig, 0.55),
          6,
          4
        )
        bind(lash, slot, joint, weight)
      }
    } else if (!study) {
      const glint = path.slice(3, Math.floor(n * 0.53)).map(([a, b, z]) => [a, b - 0.003, z + 0.003])
      bind(m.curl(glint, [0.0005, 0.0028, 0.001], ivory, 13, 4), slot, joint, weight)
    }
  }
}
