import { MathUtils, Sphere, Vector3 } from 'three'
import { color } from '../paint.js'
import { Model } from './art.js'
import { birdRig } from './fauna.js'
import { assign, bind, blink, pivot, pulse } from './rig.js'
import { rings, sweep, tone } from './sculpt.js'

const crown = [0.223, 0.398, 0]
const beak = [0.41, 0.29, 0]
const eye = [0.272, 0.4, 0.071]
const perchHalfWidth = 0.034
const dark = 0x142530
const cobalt = 0x2e5572
const coverts = 0x224058
const bill = 0x192527
const scaleGrey = 0x48565a

function feather(m, start, tip, width, depth, arch, pigment) {
  const dx = tip[0] - start[0]
  const dy = tip[1] - start[1]
  const length = Math.hypot(dx, dy)
  return rings(
    m,
    m.world.cpu ? 8 : 15,
    m.world.cpu ? 6 : 8,
    (i, a) => {
      const t = i / (m.world.cpu ? 7 : 14)
      const edge = t === 1 ? 0.002 : Math.sin(Math.PI * (0.104 + 0.896 * t)) ** 0.69
      const ridge = Math.sin(a) * width * edge + arch * Math.sin(Math.PI * t)
      return [
        start[0] + dx * t + (dy / length) * ridge,
        start[1] + dy * t - (dx / length) * ridge,
        MathUtils.lerp(start[2], tip[2], t) + Math.cos(a) * depth * edge,
      ]
    },
    pigment
  )
}

function wings(m, d) {
  const root = d < 0 ? 4 : 5
  const tip = d < 0 ? 7 : 8
  const wing = m.oval([-0.062, 0.237, d * 0.089], [0.219, 0.077, 0.05], coverts, [0, 0, 0.71], 19)
  bind(wing, root, tip, (x) => MathUtils.smoothstep(-x, 0.015, 0.24))
  for (let i = 0; i < 8; i++) {
    const t = i / 7
    const primary = feather(
      m,
      [0.076 - 0.17 * t, 0.283 - 0.124 * t, d * (0.106 + 0.019 * Math.sin(Math.PI * t))],
      [-0.28 - 0.048 * t, 0.13 - 0.09 * t, d * (0.046 - 0.018 * t)],
      0.016,
      0.009,
      0.012,
      tone(i % 3 ? coverts : dark, 0.81 + 0.17 * t)
    )
    bind(primary, root, tip, (x) => MathUtils.smoothstep(-x, 0.015, 0.24))
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    const edge = feather(
      m,
      [0.1 - 0.161 * t, 0.304 - 0.121 * t, d * (0.103 + 0.015 * t)],
      [-0.069 - 0.139 * t, 0.246 - 0.117 * t, d * (0.133 - 0.052 * t)],
      0.018,
      0.012,
      0.014,
      tone(cobalt, 0.92 - 0.2 * t)
    )
    bind(edge, root, tip, (x) => MathUtils.smoothstep(-x, 0.015, 0.24))
  }
}

function paw(m, d) {
  const joint = d < 0 ? 11 : 12
  const lateral = d * perchHalfWidth
  bind(m.oval([-0.039, 0.201, d * 0.056], [0.038, 0.061, 0.035], dark, [0, 0, 0.21], 14), 1)
  const start = m.shapes.length
  const shin = m.curl(
    [
      [-0.032, 0.21, d * 0.054],
      [0.006, 0.124, d * 0.051],
      [-0.014, 0.083, d * 0.043],
      [0, 0.014, lateral],
    ],
    [0.026, 0.018, 0.011, 0.008],
    scaleGrey,
    14,
    8
  )
  bind(shin, joint, 1, (_, y) => MathUtils.smoothstep(y, 0.023, 0.159))
  m.oval([0, 0.009, lateral], [0.023, 0.009, 0.017], scaleGrey, [], 11)
  for (const finger of [-1, 0, 1]) {
    const length = finger ? 0.077 : 0.091
    const reach = d * (0.012 + 0.027 * finger)
    const z = lateral + reach
    const ends = [
      [0.006, 0.009, lateral + reach * 0.24],
      [0.029, 0.011, lateral + reach * 0.64],
      [length - 0.017, 0.008, z],
      [length, -0.007 - 0.004 * finger, z],
    ]
    m.curl(ends, [0.0078, 0.0068, 0.0048, 0.0033], scaleGrey, 10, 7)
    m.curl(
      [
        ends[3],
        [length + 0.009, -0.015 - 0.004 * finger, z],
        [length + 0.006, -0.026 - 0.004 * finger, z],
      ],
      [0.0041, 0.003, 0.0006],
      bill,
      7,
      6
    )
  }
  const back = [lateral, lateral + 0.022 * d, lateral + 0.041 * d]
  m.curl(
    [
      [-0.01, 0.009, back[0]],
      [-0.039, 0.01, back[1]],
      [-0.06, -0.008, back[2]],
      [-0.062, -0.028, back[2]],
    ],
    [0.008, 0.0062, 0.0041, 0.0006],
    bill,
    11,
    7
  )
  assign(m, start, joint)
}

export function footbird(w, grip) {
  const m = new Model(w, 1299, 786, 'Тёмно-синяя птица на ступне')
  const shades = [color(dark), color(cobalt)]
  const mix = shades[0].clone()
  const mantle = sweep(
    m,
    [
      [-0.242, 0.13, 0, 0.005, 0.009],
      [-0.187, 0.194, 0, 0.055, 0.056],
      [-0.114, 0.262, 0, 0.082, 0.094],
      [-0.037, 0.319, 0, 0.099, 0.112],
      [0.047, 0.37, 0, 0.099, 0.105],
      [0.112, 0.398, 0, 0.087, 0.081],
      [0.179, 0.41, 0, 0.068, 0.064],
      [0.229, 0.411, 0, 0.034, 0.032],
    ],
    (x, y, z) =>
      mix
        .copy(shades[0])
        .lerp(
          shades[1],
          0.76 *
            MathUtils.smoothstep(Math.abs(z), 0.022, 0.115) *
            (1 - MathUtils.smoothstep(y, 0.293, 0.429)) *
            (0.82 + 0.18 * Math.sin(15 * x + 23 * y))
        ),
    w.cpu ? 13 : 26
  )
  bind(mantle, 1, 3, (x) => MathUtils.smoothstep(x, 0.047, 0.21))
  bind(m.oval(crown, [0.116, 0.086, 0.078], dark, [0, 0, -0.24], 24), 3)
  const face = m.shapes.length
  m.curl(
    [[0.3, 0.39, 0], [0.343, 0.377, 0], [0.38, 0.347, 0], [0.404, 0.313, 0], beak],
    [0.036, 0.031, 0.021, 0.011, 0.0015],
    bill,
    24,
    10
  )
  m.curl(
    [
      [0.299, 0.362, 0],
      [0.339, 0.346, 0],
      [0.369, 0.322, 0],
      [0.393, 0.303, 0],
    ],
    [0.025, 0.019, 0.011, 0.001],
    0x29383c,
    16,
    9
  )
  for (const d of [-1, 1]) {
    m.oval([0.348, 0.377, d * 0.024], [0.008, 0.004, 0.004], dark, [0, 0, -0.3], 8)
    m.oval([eye[0], eye[1], d * eye[2]], [0.022, 0.017, 0.009], 0x26363a, [0, 0, -0.23], 13)
    m.curl(
      [
        [0.246, 0.419, d * 0.073],
        [0.27, 0.42, d * 0.08],
        [0.294, 0.409, d * 0.068],
      ],
      [0.003, 0.006, 0.003],
      0x2b4048,
      9,
      6
    )
  }
  assign(m, face, 3)
  const eyes = m.shapes.length
  for (const d of [-1, 1]) {
    m.oval([eye[0], eye[1], d * (eye[2] + 0.006)], [0.014, 0.013, 0.007], 0x171f20, [], 12)
    m.oval(
      [eye[0] + 0.004, eye[1] + 0.004, d * (eye[2] + 0.011)],
      [0.0028, 0.0026, 0.0018],
      0x9caaa3,
      [],
      7
    )
  }
  assign(m, eyes, 6)

  for (const d of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const tail = feather(
        m,
        [-0.16 - i * 0.008, 0.177 - i * 0.012, d * (0.019 + 0.012 * i)],
        [-0.48 + i * 0.032, -0.195 + i * 0.046, d * (0.009 + 0.015 * i)],
        0.006,
        0.012,
        0.018,
        tone(dark, 0.9 + i * 0.07)
      )
      bind(tail, 9)
    }
    wings(m, d)
    paw(m, d)
  }

  birdRig(m, 'jay')
  const o = m.place()
  const a = o.actor
  o.boundingSphere = new Sphere(new Vector3(-0.035, 0.14, 0), 0.6)
  const period = 9
  Object.assign(a.beast, {
    reach: eye[0],
    eye: eye[1],
    voicePoint: [0.359, 0.343, 0],
    voiceCue: [period, 3.21],
  })
  const near = new Vector3()
  const far = new Vector3()
  const fruit = new Vector3()
  const local = new Vector3()

  // Both tarsi follow the fitted foot after the human clearance pass.
  // The toes on the outer side turn around the rim of the instep.
  function plant() {
    grip.perch(near, 1)
    grip.perch(far, -1)
    grip.cherry(fruit)
    o.position.copy(near).lerp(far, 0.5)
    o.rotation.y = Math.atan2(o.position.z - fruit.z, fruit.x - o.position.x)
    o.updateMatrixWorld(true)
    for (const d of [-1, 1]) {
      o.worldToLocal(local.copy(d < 0 ? near : far))
      pivot(
        a.b[d < 0 ? 11 : 12],
        a.b[0],
        [0, 0, d * perchHalfWidth],
        0,
        d < 0 ? -0.24 : -0.66,
        0,
        local.x,
        local.y,
        local.z - d * perchHalfWidth
      )
    }
  }

  a.update = (_, t) => {
    const { b, id } = a
    const beat = t % period
    const stoop = pulse(beat, 2.84, 3.56, 3.8, 4.56)
    const breath = pulse(beat, 3.1, 3.46, 3.73, 4.39)
    const flutter = pulse(beat, 3.15, 3.39, 3.53, 3.92)
    const ripple = 0.62 + 0.38 * Math.cos(29 * (beat - 3.39))
    const fan = flutter * (0.115 + 0.22 * ripple)
    a.breath = breath
    a.wing = flutter
    pivot(b[1], b[0], [-0.006, 0.14, 0], 0, 0, -0.1 * stoop, 0, 0.007 * breath)
    pivot(b[3], b[1], [0.149, 0.385, 0], 0, 0.03 * Math.sin(t * 1.42), -0.235 * stoop)
    const shut = 0.89 * blink(t, id)
    b[6]
      .makeScale(1, 1 - shut, 1)
      .setPosition(0, eye[1] * shut, 0)
      .premultiply(b[3])
    for (const d of [-1, 1]) {
      const root = d < 0 ? 4 : 5
      pivot(b[root], b[1], [0.058, 0.291, d * 0.085], d * fan * 0.45, d * fan, -fan * 0.12)
      pivot(b[d < 0 ? 7 : 8], b[root], [-0.102, 0.22, d * 0.095], 0, d * fan * 0.39, 0)
    }
    pivot(b[9], b[1], [-0.165, 0.16, 0], 0.032 * fan, 0, 0.09 * stoop)
  }
  a.update(a, 0)
  plant()
  ;(w.afterHands ??= []).push(plant)
  return o
}
