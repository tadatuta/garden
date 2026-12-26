import { MathUtils } from 'three'
import { color } from '../../paint.js'
import { expression } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { foot, hand } from '../extremities.js'
import { portrait } from '../portrait.js'
import { assign, bind, blink, chain, palette, pivot, pulse } from '../rig.js'
import { blend, placeParts, rings, sweep } from '../sculpt.js'

const skin = 0xe2bf9d
const row = (a, b, t, r, h = r) => [...blend(a, b, t), r, h]
const bell = (x, width) => Math.exp(-((x / width) ** 2))
const neck = [0.035, 1.545, 0.044]

// Model upright, with the origin at the pole. A single turn of the
// whole figure then puts the weight on the loop above the ankles.
function trunk(m) {
  const sections = [
    [0.985, 0.181, 0.132, 0.031],
    [1.043, 0.173, 0.125, 0.035],
    [1.103, 0.146, 0.117, 0.041],
    [1.151, 0.137, 0.103, 0.042],
    [1.212, 0.148, 0.109, 0.038],
    [1.265, 0.165, 0.115, 0.034],
    [1.306, 0.179, 0.128, 0.032],
    [1.356, 0.193, 0.128, 0.029],
    [1.396, 0.196, 0.116, 0.028],
    [1.425, 0.193, 0.104, 0.03],
    [1.45, 0.188, 0.092, 0.032],
    [1.473, 0.179, 0.084, 0.035],
    [1.494, 0.156, 0.077, 0.037],
    [1.511, 0.121, 0.073, 0.038],
    [1.526, 0.082, 0.069, 0.041],
    [1.553, 0.061, 0.062, 0.045],
    [1.594, 0.057, 0.055, 0.052],
    [1.636, 0.042, 0.043, 0.063],
  ]
  const g = rings(
    m,
    sections.length,
    24,
    (i, a) => {
      const [y, width, depth, z] = sections[i]
      const u = Math.sin(a),
        f = Math.cos(a),
        x = width * u
      const turn = MathUtils.smoothstep(y, 0.985, 1.5)
      const ribs = 0.009 * bell(y - 1.272 + Math.abs(x) * 0.47, 0.024)
      const chest = 0.015 * bell(Math.abs(x) - 0.09, 0.067) * bell(y - 1.34, 0.052)
      const collar = 0.009 * bell(y - 1.435 - u * u * 0.046, 0.012)
      const spine = 0.014 * bell(x, 0.019)
      return [
        x + 0.035 * turn,
        y + 0.089 * x * turn,
        z - 0.19 * turn * x + f * (depth + (f > 0 ? chest + ribs + collar : -spine)),
      ]
    },
    skin
  )
  chain(g, 24, [1, 2, 3], [0.11, 0.77, 1.03])
  return g
}

const saddle = [
  [0, 0.945, 0.146],
  [0, 0.877, 0.118],
  [0, 0.834, 0.069],
  [0, 0.835, -0.009],
  [0, 0.883, -0.071],
  [0, 0.948, -0.102],
]

function leg(m, d) {
  const hip = [0.09 * d, 0.947, 0.032]
  const knee = [0.102 * d + 0.029, 0.549, 0.163 + 0.046 * d]
  const ankle = [0.045 * d, 0.158 - 0.005 * d, 0]
  const calf = row(knee, ankle, 0.346, 0.061, 0.064)
  calf[2] -= 0.014
  const g = sweep(
    m,
    [
      row(hip, knee, 0.21, 0.096, 0.115),
      row(hip, knee, 0.4, 0.091, 0.101),
      row(hip, knee, 0.65, 0.078, 0.082),
      row(hip, knee, 0.84, 0.067, 0.073),
      row(hip, knee, 0.94, 0.061, 0.069),
      [...knee, 0.062, 0.07],
      row(knee, ankle, 0.11, 0.053, 0.059),
      row(knee, ankle, 0.22, 0.059, 0.063),
      calf,
      row(knee, ankle, 0.51, 0.054, 0.056),
      row(knee, ankle, 0.78, 0.036, 0.041),
      row(knee, ankle, 0.917, 0.03, 0.034),
      [...ankle, 0.034, 0.038],
      row(knee, ankle, 1.072, 0.022),
    ],
    skin,
    18
  )
  bind(g, 1)
  const start = m.shapes.length
  foot(m, [0, 0, 0], false, d, skin, false)
  placeParts(m, start, ankle, [-0.23, 0.22 * d, 0])
  assign(m, start, 1)
  return { g, n: 18, cut: 0, side: d, curve: saddle }
}

// One hand turns towards the cheek, the other reaches past the crown.
function arm(m, d) {
  const left = d < 0
  const id = left ? 13 : 16
  const shoulder = [0.035 + 0.174 * d, 1.434 + 0.018 * d, 0.034 - 0.032 * d]
  const elbow = left ? [-0.378, 1.571, 0.22] : [0.309, 1.743, 0.008]
  const wrist = left ? [-0.164, 1.699, 0.321] : [0.273, 2.005, 0.097]
  const g = sweep(
    m,
    [
      row(shoulder, elbow, 0.08, 0.08, 0.075),
      row(shoulder, elbow, 0.225, 0.074, 0.072),
      row(shoulder, elbow, 0.409, 0.061, 0.063),
      row(shoulder, elbow, 0.59, 0.052, 0.058),
      row(shoulder, elbow, 0.854, 0.043, 0.046),
      [...elbow, 0.045, 0.047],
      row(elbow, wrist, 0.14, 0.049, 0.052),
      row(elbow, wrist, 0.33, 0.049, 0.048),
      row(elbow, wrist, 0.6, 0.037, 0.038),
      row(elbow, wrist, 0.86, 0.028, 0.028),
      [...wrist, 0.026, 0.023],
      row(elbow, wrist, 1.04, 0.02),
    ],
    skin,
    20
  )
  chain(g, 20, [id, id + 1, id + 2], [0.318, 0.531, 0.975])
  const start = m.shapes.length
  hand(m, elbow, wrist, d, skin, false, left ? 1.43 : 1.08, left ? -0.86 : 0.94)
  const finger = left ? 25 : 26
  for (const part of m.shapes.slice(start)) {
    bind(part, id + 2, finger, (x, y, z) =>
      MathUtils.smoothstep(Math.hypot(x - wrist[0], y - wrist[1], z - wrist[2]), 0.072, 0.119)
    )
  }
  m.body.arms.push({ shoulder, elbow, wrist, knuckle: blend(wrist, elbow, -0.295), id, finger, d })
  return { g, n: 20, cut: 0, port: left ? 0 : 1 }
}

function figure(m) {
  m.body = { arms: [] }
  skinCage(
    m,
    trunk(m),
    24,
    0,
    17,
    [
      [15, 6, 6, 7],
      [3, 6, 6, 7],
    ],
    [leg(m, -1), leg(m, 1), arm(m, -1), arm(m, 1)],
    (p, c) => {
      const navel =
        bell(p.x - 0.009, 0.012) * bell(p.y - 1.096, 0.016) * MathUtils.smoothstep(p.z, 0.09, 0.138)
      const throat = bell(p.x - 0.035, 0.076) * bell(p.y - 1.527, 0.062)
      const blush = bell(p.y - 0.55, 0.065) + bell(p.y - 0.18, 0.027)
      p.z -= 0.008 * navel
      c.multiplyScalar(1 - 0.21 * navel - 0.14 * throat)
      c.y *= 1 - 0.084 * blush
      c.z *= 1 - 0.143 * blush
    }
  )
  portrait(m, [0.049, 1.684, 0.078], 1, [0.149, 0.376, -0.146], {
    skin,
    wig: 0x4b2f21,
    size: 0.129,
    length: 0.34,
  })
}

function bindings(m) {
  const hemp = (x, y, z) =>
    color(0xba8b56).multiplyScalar(0.78 + 0.18 * Math.sin(540 * x + 387 * y - 355 * z))
  for (let i = -1; i <= 1; i++) {
    m.ring([0, 0, 0], 0.074, 0.009, hemp, undefined, 32)
      .scale(1.18, 1, 0.7)
      .translate(0, 0.195 + i * 0.015, 0.014)
    const start = m.shapes.length
    m.ring([0, 0, 0], 0.032, 0.009, hemp, undefined, 24)
    placeParts(m, start, [0.016 * i, -0.008 * i, -0.0004 * i], [0, 0, -2.017])
  }
  for (const d of [-1, 1]) {
    m.curl(
      [
        [0, -0.011, 0.028 * d],
        [0, 0.042, 0.052 * d],
        [0.005, 0.14, 0.063 * d],
        [0, 0.195, 0.014 + 0.058 * d],
      ],
      [0.011, 0.012, 0.01, 0.012],
      hemp,
      14,
      8
    )
    m.oval([0, 0.193, 0.014 + 0.06 * d], [0.023, 0.023, 0.014], hemp, [], 10)
  }
}

export function game(w, body) {
  const m = new Model(w, 1545, 901, 'Добыча зайца-охотника')
  figure(m)
  bindings(m)
  assign(m, 0, 0)
  const prisoner = mount(m, body, [-1.693, 2.601, 0.457])
  prisoner.scale.setScalar(0.947)
  prisoner.material = w.flesh
  const b = palette()
  prisoner.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = b
    material.uniformsNeedUpdate = true
  }
  const move = (time) => {
    const t = time % 12
    const flinch = pulse(t, 2.126, 2.414, 2.629, 3.64)
    const settle = pulse(t, 2.451, 3.167, 3.633, 5.303)
    const sway = Math.sin(time * 1.966)
    prisoner.rotation.set(
      0.029 * sway + 0.017 * settle,
      0,
      Math.PI - 0.036 + 0.021 * Math.cos(time * 1.966),
      'YXZ'
    )
    pivot(b[2], b[1], [0, 1.137, 0.04], 0.014 * Math.sin(2.74 * time) + 0.042 * flinch, -0.061 * settle)
    pivot(b[3], b[2], neck, 0.104 * flinch - 0.059 * settle, 0.117 * settle, 0.048 * sway)
    for (const { shoulder, elbow, wrist, knuckle, id, finger, d } of m.body.arms) {
      pivot(b[id], b[2], shoulder, 0.045 * sway, 0, -0.034 * d * settle)
      pivot(b[id + 1], b[id], elbow, 0.039 * sway, -0.094 * d * flinch, 0.052 * d * flinch)
      pivot(b[id + 2], b[id + 1], wrist, 0.072 * settle, 0, 0.043 * d * sway)
      pivot(b[finger], b[id + 2], knuckle, 0, -d * 0.31 * flinch, 0.184 * d * settle)
    }
    expression(
      b,
      m.faces[0],
      Math.max(blink(time, 901), pulse(t, 2.126, 2.202, 2.42, 2.664)),
      -0.41 + 0.678 * settle,
      -0.29 - 0.227 * flinch,
      0.53 + 0.27 * settle,
      -0.647,
      0.38 + 0.52 * flinch
    )
  }
  move(0)
  w.animate.push(move)
  return prisoner
}
