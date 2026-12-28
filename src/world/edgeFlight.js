import { BufferGeometry, Float32BufferAttribute, MathUtils, Sphere, Vector3 } from 'three'
import { cuts } from '../foley.js'
import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { bind, blink, pivot, pulse } from './rig.js'
import { animateModel } from './wildlife.js'

const period = 12.6
const callAt = 4.26
const pitch = 1.52
const home = [-32.63, 6.12, 41.98]
const neck = [0.113, 0.082, 0]
const eye = [0.248, 0.157, 0.055]
const bill = [0.298, 0.143, 0]
const shoulderX = 0.014
const shoulderY = 0.047
const shoulderZ = 0.084
const wristZ = 0.396
const { clamp, lerp, smoothstep: ease } = MathUtils

const blue = color(0x315269)
const slate = color(0x567684)
const silver = color(0xaabcb6)
const throat = color(0xd0d6be)
const crown = color(0x192631)
const dark = color(0x244656)
const featherDark = color(0x2c4b5e)
const featherLight = color(0x648795)
const shaft = color(0x97b0b4)

function shell(m, rows, sides, point, dye, flip = false) {
  const points = []
  const index = []
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j < sides; j++) {
      points.push(...point(i / rows, (j * TAU) / sides))
      if (!i) continue
      const first = (i - 1) * sides + j
      const next = (i - 1) * sides + ((j + 1) % sides)
      index.push(first, next, first + sides, next, next + sides, first + sides)
    }
  }
  const last = rows * sides
  for (let j = 1; j < sides - 1; j++) index.push(0, j + 1, j, last, last + j, last + j + 1)
  if (flip) index.reverse()
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return m.ink(g, dye)
}

function feather(m, start, tip, width, depth, camber, dye, joint, tuft = false) {
  const dx = tip[0] - start[0]
  const dz = tip[2] - start[2]
  const length = Math.hypot(dx, dz)
  const acrossX = dz / length
  const acrossZ = -dx / length
  const rows = m.world.cpu ? 7 : 12
  const sides = m.world.cpu ? 6 : 10
  const g = shell(
    m,
    rows,
    sides,
    (t, a) => {
      const s = Math.sin(a)
      const taper = (0.036 + 0.964 * Math.sin(Math.PI * t) ** 0.77) * (1.16 - 0.36 * t)
      const vane = width * taper * s * (s < 0 ? 0.69 : 1)
      const raised = camber * Math.sin(Math.PI * t)
      return [
        lerp(start[0], tip[0], t) + vane * acrossX,
        lerp(start[1], tip[1], t) + raised + depth * taper * Math.cos(a) - 0.17 * Math.abs(vane),
        lerp(start[2], tip[2], t) + vane * acrossZ,
      ]
    },
    (_x, _y, _z, i) => {
      const t = Math.floor(i / sides) / rows
      const angle = ((i % sides) * TAU) / sides
      const ridge = Math.abs(Math.sin(angle)) ** 0.46
      const barbs = 0.9 + 0.1 * Math.cos(43 * t + 3.1 * ridge)
      const rim = tuft ? 0.58 * pulse(t, 0.49, 0.67, 0.84, 1.025) : 0
      return dye
        .clone()
        .lerp(shaft, rim + 0.18 * (1 - ridge) * (1 - t))
        .multiplyScalar(barbs)
    },
    true
  )
  bind(g, joint)
}

function body(m) {
  // One continuous volume runs from the tail coverts to the short brow.
  const rows = [
    [-0.248, -0.058, 0.023, 0.026],
    [-0.188, -0.028, 0.064, 0.061],
    [-0.105, -0.012, 0.089, 0.091],
    [-0.03, 0.004, 0.101, 0.106],
    [0.045, 0.026, 0.1, 0.104],
    [0.102, 0.065, 0.083, 0.088],
    [0.144, 0.107, 0.066, 0.069],
    [0.186, 0.139, 0.06, 0.063],
    [0.227, 0.148, 0.056, 0.061],
    [0.271, 0.145, 0.043, 0.052],
    [0.302, 0.143, 0.022, 0.031],
    [0.319, 0.143, 0.007, 0.012],
  ]
  const g = shell(
    m,
    m.world.cpu ? 33 : 55,
    m.world.cpu ? 16 : 30,
    (t, a) => {
      const step = t * (rows.length - 1)
      const i = Math.min(Math.floor(step), rows.length - 2)
      const u = step - i
      const [x, y, h, width] = rows[i].map((v, j) => lerp(v, rows[i + 1][j], u))
      return [x, y + h * Math.cos(a), width * Math.sin(a)]
    },
    (x, y, z) => {
      const scallop = 0.5 + 0.5 * Math.cos(79 * x - 59 * y + 3 * Math.sin(89 * z + 29 * x))
      const belly = (1 - ease(y, -0.087, -0.028)) * (0.3 + 0.25 * scallop)
      const bib = ease(x, 0.022, 0.142) * (1 - ease(y, 0.022 + 0.46 * x, 0.043 + 0.46 * x))
      const mask = ease(x, 0.146, 0.224) * ease(y, 0.114, 0.151)
      const fleck = 0.38 * scallop ** 4 * ease(Math.abs(z), 0.025, 0.086)
      return blue
        .clone()
        .lerp(slate, 0.17 + belly + fleck)
        .lerp(throat, bib * (0.67 + 0.29 * scallop))
        .lerp(crown, 0.92 * mask)
    }
  )
  bind(g, 1, 3, (x) => ease(x, 0.077, 0.199))
  for (let i = -3; i <= 3; i++) {
    const d = Math.abs(i) / 3
    feather(
      m,
      [-0.166, -0.032, 0.013 * i],
      [-0.479 - 0.083 * d, -0.193 + 0.015 * d, 0.035 * i],
      0.041 - 0.006 * d,
      0.0057,
      0.014,
      dark.clone().lerp(slate, 0.07 + 0.13 * (1 - d)),
      9
    )
  }
}

function head(m) {
  const beak = (lower) => {
    const shape = shell(
      m,
      m.world.cpu ? 6 : 9,
      m.world.cpu ? 8 : 14,
      (t, a) => {
        const taper = Math.max(0.035, (1 - t) ** 0.72)
        const y = Math.cos(a)
        return [
          bill[0] + (lower ? 0.098 : 0.107) * t,
          bill[1] + 0.009 * t + taper * y * (lower ? 0.0075 : 0.012) - (lower ? 0.0055 : 0),
          Math.sin(a) * taper * 0.021,
        ]
      },
      (x, y) =>
        crown
          .clone()
          .lerp(
            color(0x75675a),
            ease(x, 0.3, 0.369) * (lower ? 0.49 : 0.32) + 0.19 * ease(y, 0.145, 0.157)
          )
    )
    bind(shape, lower ? 10 : 3)
  }
  beak(false)
  beak(true)
  for (const d of [-1, 1]) {
    const x = eye[0]
    const y = eye[1]
    const z = d * eye[2]
    bind(m.oval([x, y, z], [0.021, 0.013, 0.008], 0x536369, [0, 0, 0.13], 13), 3)
    bind(m.oval([x + 0.001, y, z + d * 0.004], [0.014, 0.009, 0.007], 0x171a1b, [], 12), 6)
    bind(m.oval([x + 0.004, y + 0.003, z + d * 0.009], [0.005, 0.0029, 0.003], 0x6d6250, [], 9), 6)
    bind(m.oval([x + 0.007, y + 0.004, z + d * 0.0115], [0.0018, 0.0018, 0.0017], 0xc5c7b6, [], 7), 6)
  }
}

function wings(m, d) {
  const root = d < 0 ? 4 : 5
  const outer = d < 0 ? 7 : 8
  const rows = [
    [0.059, 0.066, -0.136, 0.046, 0.043],
    [0.119, 0.099, -0.169, 0.054, 0.035],
    [0.214, 0.124, -0.174, 0.057, 0.027],
    [0.305, 0.12, -0.135, 0.059, 0.019],
    [0.396, 0.088, -0.107, 0.064, 0.012],
    [0.484, 0.046, -0.112, 0.066, 0.008],
    [0.579, -0.026, -0.151, 0.075, 0.005],
    [0.662, -0.111, -0.162, 0.078, 0.002],
  ]
  const wing = shell(
    m,
    m.world.cpu ? 14 : 28,
    m.world.cpu ? 12 : 18,
    (t, a) => {
      const step = t * (rows.length - 1)
      const i = Math.min(Math.floor(step), rows.length - 2)
      const [z, lead, trail, y, thick] = rows[i].map((v, k) => lerp(v, rows[i + 1][k], step - i))
      const chord = 0.5 + 0.5 * Math.sin(a)
      return [lerp(trail, lead, chord), y + thick * Math.cos(a) + 0.015 * (1 - chord), d * z]
    },
    (x, y, z) => {
      const line = Math.cos(107 * x + 105 * Math.abs(z) + 2 * Math.sin(67 * y))
      const edge = ease(x, -0.048, 0.095)
      return featherDark.clone().lerp(featherLight, 0.17 + edge * (0.39 + 0.14 * line))
    },
    d > 0
  )
  bind(wing, root, outer, (_x, _y, z) => ease(Math.abs(z), 0.342, 0.453))

  // Each long vane overlaps the next, like the secondary fan in the panel.
  for (let i = 0; i < 8; i++) {
    const t = i / 7
    feather(
      m,
      [0.02 + 0.016 * Math.sin(i * 0.94), 0.057 + 0.008 * t, d * (0.103 + 0.036 * i)],
      [-0.218 + 0.038 * t, 0.074 + 0.004 * i, d * (0.112 + 0.047 * i)],
      0.038 - 0.003 * t,
      0.0065,
      0.018,
      featherDark.clone().lerp(featherLight, 0.21 + 0.05 * (i % 3)),
      root
    )
  }
  for (let i = 0; i < 8; i++) {
    const t = i / 7
    feather(
      m,
      [0.064 - 0.115 * t ** 1.9, 0.052 + 0.025 * t, d * (0.37 + 0.223 * t)],
      [-0.169 - 0.156 * t ** 1.5, 0.078 + 0.02 * t, d * (0.469 + 0.46 * t)],
      0.042 - 0.027 * t,
      0.005 - 0.002 * t,
      0.012,
      featherDark.clone().lerp(blue, 0.28 + 0.29 * t),
      outer
    )
  }
  for (const side of [-1, 1]) {
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 8; i++) {
        const z = 0.119 + i * 0.041 + row * 0.013
        const x = 0.079 - row * 0.064 - 0.05 * ease(z, 0.3, 0.46)
        const y = 0.065 + side * (0.019 + 0.019 * (1 - ease(z, 0.17, 0.43)))
        const variation = 0.5 + 0.5 * Math.cos(i * 1.89 + row)
        const hue =
          side < 0
            ? slate.clone().lerp(silver, 0.13 + 0.22 * variation)
            : featherDark.clone().lerp(slate, 0.35 + 0.22 * variation)
        feather(
          m,
          [x, y, d * z],
          [x - 0.085 + row * 0.013, y + side * 0.003, d * (z + 0.049)],
          0.024 - 0.002 * row,
          0.004,
          side * 0.006,
          hue,
          z > 0.362 ? outer : root,
          side < 0 ? (i + row) % 4 !== 0 : (2 * i + row) % 5 === 0
        )
      }
    }
  }
}

function feet(m, d) {
  const j = d < 0 ? 11 : 12
  const start = m.shapes.length
  const skin = 0xa9a597
  const toes = 0xc1baa0
  const z = d * 0.048
  const ankle = [-0.058, -0.149, z + d * 0.012]
  m.curl(
    [[0.008, -0.064, z], [-0.079, -0.113, z], ankle, [-0.023, -0.17, z + d * 0.018]],
    [0.018, 0.011, 0.007, 0.006],
    skin,
    13,
    8
  )
  for (let i = -1; i <= 1; i++) {
    const toe = [0.038 - 0.013 * Math.abs(i), -0.191 - 0.008 * Math.abs(i), z + d * 0.015 + i * 0.017]
    m.curl(
      [[-0.027, -0.168, z + d * 0.017], [0.005, -0.177, toe[2] - i * 0.006], toe],
      [0.006, 0.0043, 0.0028],
      toes,
      9,
      6
    )
    m.curl(
      [toe, [toe[0] + 0.011, toe[1] - 0.004, toe[2]], [toe[0] + 0.014, toe[1] - 0.012, toe[2]]],
      [0.003, 0.0024, 0.0008],
      0x86816d,
      8,
      6
    )
  }
  m.curl(
    [ankle, [-0.095, -0.164, z + d * 0.018], [-0.113, -0.172, z + d * 0.024]],
    [0.006, 0.0041, 0.0019],
    toes,
    8,
    6
  )
  for (const g of m.shapes.slice(start)) bind(g, j)
}

const visitor = new Vector3()
function pose(a, t, eyePoint) {
  const { b, id, o } = a
  const frame = t % period
  const track = (frame * TAU) / period
  const push = pulse(frame, 1.28, 2.99, 4.51, 6.83)
  const bank = pulse(frame, 7.08, 8.91, 9.71, 11.87)
  const beat = 38 * track + 0.9 * Math.sin(3 * track) + 0.45 * Math.sin(7 * track)
  const glide = pulse(frame, 3.16, 3.48, 3.74, 4.03) + 0.81 * pulse(frame, 9.21, 9.55, 9.71, 10.03)
  const lift = lerp((Math.cos(beat) + 1) / 2, 0.41, glide)
  const sound = (frame - callAt) * 20 * pitch
  const sample = Math.floor(sound)
  const env = cuts.warble[2]
  const call = lerp(env[sample] ?? 0, env[sample + 1] ?? 0, sound - sample)
  const notice = pulse(t - (a.noticedAt ?? -100), 0.04, 0.29, 1.02, 1.76)

  // The glide is small enough to keep the raised hand visible from below.
  o.position.set(
    home[0] + 0.23 * Math.sin(track) + 0.065 * push,
    home[1] + 0.086 * push + 0.071 * bank + 0.042 * (lift - 1),
    home[2] - 0.115 * Math.sin(track) + 0.135 * bank
  )
  o.rotation.set(-0.08 * bank, -0.15 - 0.28 * push + 0.25 * bank, 0.038 * (lift - 1) + 0.063 * push)
  o.updateMatrixWorld(true)
  let yaw = 0
  let nod = 0
  if (notice && eyePoint) {
    o.worldToLocal(visitor.copy(eyePoint))
    yaw = clamp(Math.atan2(-visitor.z, visitor.x - eye[0]), -0.74, 0.74) * notice
    nod =
      clamp(Math.atan2(visitor.y - eye[1], Math.hypot(visitor.x - eye[0], visitor.z)), -0.41, 0.34) *
      notice
  }
  pivot(b[1], b[0], [0, 0, 0], -0.08 * bank, 0, -0.028 * Math.sin(beat))
  pivot(b[3], b[1], neck, 0.094 * bank, yaw, nod + 0.044 * push + 0.046 * call)
  pivot(b[10], b[3], bill, 0, 0, -0.31 * call)
  const shut = 0.9 * blink(t, id)
  b[6]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, eye[1] * shut, 0)
    .premultiply(b[3])
  pivot(b[9], b[1], [-0.173, -0.031, 0], 0.08 * bank, 0.12 * bank - 0.075 * push, 0.105 * (lift - 1))

  for (const d of [-1, 1]) {
    const near = d > 0
    const stroke = lerp(0.5 + 0.5 * Math.cos(beat + (near ? 0 : 0.12)), 0.41, glide)
    const flex = Math.sin(beat - 0.43) * (1 - glide)
    const root = near ? 5 : 4
    pivot(
      b[root],
      b[1],
      [shoulderX, shoulderY, d * shoulderZ],
      -d * (lerp(near ? 0.02 : 0.22, near ? 0.74 : 1.04, stroke) + 0.072 * bank),
      -d * (near ? 0.45 : 0.21) - d * 0.16 * (1 - stroke),
      (near ? 0.115 : 0) - 0.054 * flex
    )
    pivot(
      b[near ? 8 : 7],
      b[root],
      [0.012, 0.064, d * wristZ],
      -d * (0.082 * stroke + 0.106 * flex),
      -d * (0.05 + 0.15 * (1 - stroke)),
      0.025 * flex
    )
    pivot(
      b[near ? 12 : 11],
      b[1],
      [0.008, -0.064, d * 0.048],
      d * (0.047 * stroke - 0.027 * bank),
      d * 0.09 * bank,
      -0.16 * (1 - stroke) + 0.08 * push
    )
  }
}

export function edgeFlight(w) {
  const m = new Model(w, 474, 795, 'Летящая синяя птица у поднятой ладони')
  body(m)
  head(m)
  for (const d of [-1, 1]) {
    wings(m, d)
    feet(m, d)
  }
  animateModel(m, pose, {
    beast: {
      kind: 'bird',
      reach: eye[0],
      eye: eye[1],
      voice: ['warble', 6.6, 0.061, period, pitch],
      voiceCue: [period, callAt],
      voiceJoint: 3,
      voicePoint: [0.397, 0.15, 0],
    },
  })
  const o = m.place(1, 0, 0, home[1])
  o.boundingSphere = new Sphere(new Vector3(-0.13, 0.26, 0), 1.18)
  pose(o.actor, 0)
  return o
}
