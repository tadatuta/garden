import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { expression } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { foot, hand } from '../extremities.js'
import { sitter as studyHead } from '../sitter.js'
import { assign, bind, blink, chain, palette, pivot, pulse } from '../rig.js'
import { blend, placeParts, rings, sweep } from '../sculpt.js'

const skin = 0xe2bf9d
const row = (a, b, t, r, h = r) => [...blend(a, b, t), r, h]
const bell = (x, width) => Math.exp(-((x / width) ** 2))
const neck = [0.035, 1.545, 0.044]
const sacrum = [0, 0.992, -0.109]
const mountPoint = [0.21, 1.64298, 0.71714]

// Work head-up in bind space. The ankles bracket the origin and keep
// their hold when the body hangs inverted and the hips recoil.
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
      const iliac = 0.011 * bell(y - 1.045, 0.041) * bell(Math.abs(x) - 0.132, 0.042)
      const glute = 0.027 * bell(y - 0.994, 0.067) * bell(Math.abs(x) - 0.079, 0.06)
      const blade = 0.013 * bell(y - 1.37 - 0.19 * Math.abs(x), 0.058) * bell(Math.abs(x) - 0.112, 0.04)
      return [
        x + 0.035 * turn,
        y + 0.089 * x * turn,
        z -
          0.19 * turn * x +
          f * (depth + iliac + (f > 0 ? chest + ribs + collar : glute + blade - spine)),
      ]
    },
    skin
  )
  modelTrunk(g, 24, { hip: 0, chest: 7, reach: 0.062, strength: 0.47 })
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
  const near = d < 0
  const hip = [0.094 * d, 0.95, 0.024]
  const knee = [0.117 * d, near ? 0.466 : 0.481, near ? 0.223 : 0.154]
  const ankle = [d * (near ? 0.0775 : 0.073), near ? 0.007 : 0.042, near ? 0.023 : -0.029]
  const calf = row(knee, ankle, 0.295, 0.062, 0.071)
  const tendon = row(knee, ankle, 0.81, 0.033, 0.04)
  calf[0] += 0.008 * d
  calf[2] -= 0.032
  tendon[2] -= 0.015
  const n = m.world?.cpu ? 18 : 24
  const dye = color(skin)
  const shadow = color(0xa86d53)
  const light = color(0xf3d4b6)
  const g = sweep(
    m,
    [
      row(hip, knee, 0.145, 0.097, 0.113),
      row(hip, knee, 0.285, 0.095, 0.107),
      row(hip, knee, 0.46, 0.084, 0.093),
      row(hip, knee, 0.63, 0.075, 0.079),
      row(hip, knee, 0.81, 0.061, 0.069),
      row(hip, knee, 0.94, 0.056, 0.066),
      [...knee, 0.06, 0.069],
      row(knee, ankle, 0.084, 0.055, 0.063),
      calf,
      row(knee, ankle, 0.645, 0.04, 0.049),
      tendon,
      row(knee, ankle, 0.908, 0.029, 0.033),
      row(knee, ankle, 0.982, 0.031, 0.032),
    ],
    (x, y, z, i) => {
      const facing = Math.cos((i % n) * ((2 * Math.PI) / n))
      const inside = MathUtils.smoothstep(-d * x, -0.16, -0.025)
      const kneeWarmth = bell(y - knee[1], 0.052) * Math.max(0, facing)
      const heelWarmth = 0.48 * bell(y - ankle[1], 0.065)
      const stroke = Math.sin(61 * x + 22 * y - 53 * z) * Math.sin(14 * y + 23 * z)
      return dye
        .clone()
        .lerp(shadow, 0.19 * inside + 0.17 * (kneeWarmth + heelWarmth))
        .lerp(light, 0.09 * (1 + facing))
        .multiplyScalar(1 + 0.025 * stroke)
    },
    n
  )
  modelJoint(g, n, 6, true)
  const id = near ? 19 : 20
  chain(g, n, [1, id, 0], [0.04, 0.44, 0.925])
  const start = m.shapes.length
  foot(m, [0, 0, 0], false, d, skin, false)
  placeParts(m, start, ankle, [near ? 1.69 : 2.055, -0.09 * d, 0.055 * d], [0.94, 0.92, 0.97])
  assign(m, start, 0)
  m.body.legs.push({ id, ankle, d })
  return { g, n, cut: 0, side: d, curve: saddle, foot: m.shapes[start] }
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
  modelJoint(g, 20, 5)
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
  m.body = { arms: [], legs: [] }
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
      const ridge =
        bell(p.x, 0.018) * bell(p.y - 1.075, 0.09) * (1 - MathUtils.smoothstep(p.z, -0.12, -0.059))
      p.z -= 0.008 * navel
      c.multiplyScalar(1 - 0.21 * navel - 0.14 * throat - 0.12 * ridge)
    }
  )
  studyHead(
    m,
    [0.049, 1.684, 0.078],
    1,
    [0.149, 0.376, -0.146],
    {
      skin,
      wig: 0x4b2f21,
      size: 0.129,
      length: 0.34,
    },
    { tension: 0.78, lean: 0.14, flush: 0.5 }
  )
}

export function game(w, body) {
  const m = new Model(w, 1545, 901, 'Добыча зайца-охотника')
  figure(m)
  assign(m, 0, 0)
  const prisoner = mount(m, body, mountPoint)
  prisoner.scale.setScalar(0.73)
  prisoner.rotation.set(0, -Math.PI / 2 + 0.1, Math.PI, 'YXZ')
  prisoner.material = w.flesh
  const b = palette()
  const face = m.faces[0]
  const lips = new Vector3(0, -0.5 * face.h, 0.755 * face.h).applyMatrix4(face.frame)
  const mouth = (prisoner.userData.mouth = new Vector3())
  const ember = (prisoner.userData.sacrum = new Vector3())
  prisoner.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = b
    material.uniformsNeedUpdate = true
  }
  const move = (time) => {
    const t = time % 12
    const phase = (t * Math.PI) / 6
    const flinch = pulse(t, 2.136, 2.35, 2.592, 3.66)
    const gasp = pulse(t, 2.144, 2.224, 2.394, 2.92)
    const settle = pulse(t, 2.48, 3.16, 3.61, 5.35)
    const sway = Math.sin(phase * 3)
    const breath = Math.sin(phase * 4 + 0.43 * Math.sin(phase))
    // Let the shins take up the first jolt. The contact remains at the
    // heel while the pelvis and ribs respond with different timing.
    for (const { id, ankle, d } of m.body.legs)
      pivot(b[id], b[0], ankle, 0.019 * sway - (0.075 + 0.013 * d) * flinch, 0, 0.022 * d * flinch)
    pivot(b[1], b[0], [0, 0.052, 0], 0.018 * sway - 0.077 * flinch, 0.027 * settle, -0.017 * breath)
    pivot(b[2], b[1], [0, 1.137, 0.04], 0.024 * breath + 0.067 * gasp, -0.061 * settle)
    pivot(b[3], b[2], neck, 0.14 * gasp - 0.059 * settle, 0.117 * settle, 0.048 * sway)
    for (const { shoulder, elbow, wrist, knuckle, id, finger, d } of m.body.arms) {
      pivot(b[id], b[2], shoulder, 0.045 * sway, 0, -0.034 * d * settle)
      pivot(b[id + 1], b[id], elbow, 0.039 * sway, -0.094 * d * flinch, 0.052 * d * flinch)
      pivot(b[id + 2], b[id + 1], wrist, 0.072 * settle, 0, 0.043 * d * sway)
      pivot(b[finger], b[id + 2], knuckle, 0, -d * 0.31 * flinch, 0.184 * d * settle)
    }
    expression(
      b,
      face,
      Math.max(blink(t, 901), pulse(t, 2.126, 2.202, 2.42, 2.664)),
      -0.41 + 0.678 * settle,
      -0.29 - 0.227 * flinch,
      0.53 + 0.27 * settle,
      -0.647,
      0.19 + 0.71 * gasp
    )
    mouth.copy(lips).applyMatrix4(b[face.slot + 9])
    ember.fromArray(sacrum).applyMatrix4(b[1])
  }
  move(0)
  w.animate.push(move)
  return prisoner
}
