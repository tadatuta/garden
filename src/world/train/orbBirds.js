import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { Model } from '../art.js'
import { bind, blink, drift, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert, animateModel } from '../wildlife.js'

// Two near-black silhouettes on the pale fruit. The nearer bird has a
// rounder crop and a raised bill. A third, russet bird grips the right fork.
const period = 24.8
const parts = [
  ['Чёрная птица у края шара', 0x29271c, 0x4f4833, 0x1d1c17, 14.31, 1.22],
  ['Птица с бурым крылом на шаре', 0x302b21, 0x534f3d, 0x24231b, 16.04, 0.97],
  ['Рыжая птица на правом сучке', 0x813618, 0xe28636, 0x462c21, 11.23, 1.34],
]
const ease = MathUtils.smoothstep
function bird(w, index) {
  const [name, base, bib, cap, cue, pitch] = parts[index],
    red = index === 2
  const m = new Model(w, 990, 325, name)
  const sides = w.cpu ? 12 : 24
  const sections = [
    [0.031, -0.062, -0.04, 0.006],
    [0.039, -0.085, 0.013, 0.024],
    [0.049, -0.084, 0.043, 0.039],
    [0.065, -0.074, 0.068, 0.05],
    [0.093, -0.059, 0.088, 0.055],
    [0.115, -0.038, 0.098, 0.053],
    [0.139, -0.009, 0.101, 0.044],
    [0.157, 0.013, 0.109, 0.037],
    [0.181, 0.035, 0.128, 0.042],
    [0.204, 0.053, 0.137, 0.039],
    [0.219, 0.064, 0.13, 0.031],
    [0.229, 0.081, 0.119, 0.019],
    [0.233, 0.096, 0.097, 0.001],
  ]
  const g = rings(
    m,
    sections.length,
    sides,
    (i, a) => {
      const [y, lo, hi, r] = sections[i]
      return [mix(lo, hi, 0.5 + 0.5 * Math.cos(a)), y, -r * Math.sin(a)]
    },
    (x, y, z, i) => {
      const sun = 0.72 + 0.19 * Math.sin(5.7 * y) + 0.16 * Math.cos((i * 2 * Math.PI) / sides)
      return color(base)
        .lerp(color(bib), ease(x - 0.46 * y, -0.028, 0.034))
        .lerp(color(cap), ease(y - 0.24 * x, 0.115, 0.158))
        .multiplyScalar(sun + 0.08 * Math.cos(370 * z + 24 * y))
    }
  )
  bind(g, 1, 2, (x, y) => ease(y, 0.125, 0.18))
  for (const d of [-1, 1]) {
    const joint = d === 1 ? 5 : 6
    const wing = red ? 0x9a401c : 0x25231e
    bind(m.oval([-0.007, 0.093, 0.037 * d], [0.089, 0.04, 0.019], wing, [0, 0, 0.62], 14), joint)
    for (let j = 0; j < 7; j++) {
      const f = j / 6,
        end = -0.13 + 0.058 * f
      bind(
        sweep(
          m,
          [
            [0.053, 0.141 - 0.043 * f, 0.033 * d, 0.001],
            [0.021, 0.142 - 0.067 * f, 0.05 * d, 0.011, 0.006],
            [-0.039, 0.099 - 0.06 * f, 0.05 * d, 0.011, 0.005],
            [end + 0.021, 0.031 - 0.021 * f, 0.029 * d, 0.006, 0.003],
            [end, 0.016 - (red ? 0.026 : 0.012) * f, 0.021 * d, 0.0004],
          ],
          (x, y, z, k) =>
            color(wing).lerp(
              color(red ? 0xffba66 : 0x917150),
              0.025 + 0.082 * (k % 7 === 1) + 0.07 * f + 0.18 * ease(y, 0.114, 0.146)
            ),
          7
        ),
        joint
      )
    }
    const z = d * 0.034
    bind(m.oval([0.109, 0.205, z], [0.009, 0.009, 0.0045], 0x795639, [], 12), 3)
    bind(m.oval([0.11, 0.206, z * 1.05], [0.0077, 0.0076, 0.004], 0x0f100f, [], 12), 3)
    bind(m.oval([0.113, 0.209, z * 1.16], [0.0019, 0.0016, 0.0014], 0xffefcc, [], 8), 3)
    bind(m.rod([-0.008, 0.058, d * 0.013], [0, 0, d * 0.017], 0.006, 0.003, 0x544132), 0, 1, (x, y) =>
      ease(y, 0.009, 0.045)
    )
    for (const sign of [-1, 1]) {
      const v = d * 0.017
      m.curl(
        [
          [0, 0.003, v],
          [sign * 0.009, 0.002, v],
          [sign * 0.016, red ? -0.006 : 0, v + 0.003 * d],
          [sign * 0.018, red ? -0.015 : -0.003, v + 0.004 * d],
        ],
        [0.003, 0.0028, 0.002, 0.0004],
        0x564533,
        7,
        5
      )
    }
  }
  for (const d of [-1, 1]) {
    bind(
      sweep(
        m,
        [
          [0.121, 0.196 + 0.006 * d, 0, 0.011, 0.014],
          [0.137, 0.196 + 0.006 * d, 0, 0.007, 0.011],
          [0.157, 0.194 + 0.004 * d, 0, 0.004, 0.006],
          [0.185, 0.193 + 0.008 * (index === 0) + 0.0008 * d, 0, 0.0005],
        ],
        (x, y) => color(0x191814).lerp(color(0xc49851), 0.25 * ease(y, 0.19, 0.21)),
        9
      ),
      d > 0 ? 2 : 4
    )
  }
  for (let i = -2; i <= 2; i++) {
    const length = (red ? 0.196 : 0.157) - 0.012 * Math.abs(i)
    bind(
      sweep(
        m,
        [
          [-0.042, 0.061, 0, 0.003],
          [-0.081, 0.033, i * 0.009, 0.009, 0.006],
          [-length + 0.017, red ? -0.07 : -0.007, i * 0.011, 0.007, 0.005],
          [-length, red ? -0.088 : -0.024, i * 0.01, 0.0005],
        ],
        (x, y, z, k) => color(cap).lerp(color(red ? 0xbb5024 : 0x635840), 0.08 + 0.22 * (k % 6 === 1)),
        6
      ),
      7
    )
  }
  animateModel(
    m,
    (a, t, visitor) => {
      const { id, b } = a,
        u = t % period,
        free = ease(Math.min(u, period - u), 0, 0.74)
      const f = (u - cue) * 20 * pitch * cueSpeed(id, Math.floor(t / period))
      const env = cuts.warble[2],
        j = Math.floor(f)
      const call = mix(env[j] ?? 0, env[j + 1] ?? 0, f - j)
      const sing = pulse(u, cue - 0.38, cue, cue + 1.01, cue + 1.6)
      const listen = pulse(u, cue - 2.1, cue - 1.72, cue - 1.02, cue - 0.46)
      const ruffle = pulse(u, cue + 2.81, cue + 3.06, cue + 3.33, cue + 3.76)
      const yaw = free * (0.36 * drift(t, id, 4, 1.88, 0.19) + (visitor ? alert(a, t, visitor) : 0))
      pivot(
        b[1],
        b[0],
        [0, 0.04, 0],
        0,
        0,
        0.087 * sing - 0.071 * listen,
        0,
        0.002 * free * Math.sin(5 * t + a.phase)
      )
      pivot(
        b[2],
        b[1],
        [0.064, 0.158, 0],
        0.16 * listen,
        yaw * (1 - sing) + 0.32 * listen,
        0.16 * sing + 0.061 * call - 0.27 * listen
      )
      const shut = 0.94 * blink(t, id) * free
      b[3]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 0.205 * shut, 0)
        .premultiply(b[2])
      pivot(b[4], b[2], [0.128, 0.194, 0], 0, 0, -0.46 * call)
      for (const d of [-1, 1])
        pivot(b[d > 0 ? 5 : 6], b[1], [0.04, 0.122, d * 0.038], -d * ruffle * 0.24, 0, -0.1 * ruffle)
      pivot(b[7], b[1], [-0.049, 0.056, 0], 0, -yaw * 0.12, (red ? 0.14 : -0.095) * ruffle - 0.095 * sing)
    },
    {
      additional: true,
      trackMount: true,
      beast: {
        kind: 'bird',
        eye: 0,
        reach: 0,
        voice: ['warble', 8.2, 0.081, period, pitch],
        voiceCue: [period, cue],
        voicePoint: [0.164, 0.196, 0],
        voiceJoint: 2,
      },
    }
  )
  return m.place(1, 0, 0, 0)
}

export function perch(w, tree, centre, radius, at) {
  for (let i = 0; i < 2; i++) {
    const o = bird(w, i),
      x = i ? -0.086 : 0.084,
      z = i ? 0.055 : -0.055
    const y = Math.sqrt(radius ** 2 - x * x - z * z)
    o.position.set(centre[0] + x, centre[1] + y, centre[2] + z)
    o.rotation.set(Math.atan2(z, y), i ? -0.22 : 0.12, -Math.asin(x / radius), 'XZY')
    o.scale.setScalar(i ? 1.07 : 0.98)
    tree.add(o)
  }
  const rust = bird(w, 2)
  rust.position.set(...at(477, 309, -0.003))
  rust.rotation.set(0.04, 0.11, -0.17)
  rust.scale.setScalar(0.91)
  tree.add(rust)
}
