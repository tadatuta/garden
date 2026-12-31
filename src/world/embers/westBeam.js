// Yellow gap above the round window, crop (32360, 1120, 980, 880).
// The bowed head, bent back and forward reach read against the smoke.
// The far arm, cut of the clothes and shoes are inferred. The thin
// stroke beyond the hand is too faint to identify as a held object.
import { BufferAttribute, MathUtils } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { expression } from '../acting.js'
import { Model } from '../art.js'
import { hand } from '../extremities.js'
import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { assign, attach, bind, chain, pivot, pulse } from '../rig.js'
import { blend, join, rings, sweep } from '../sculpt.js'
import { sitter } from '../sitter.js'

const { sin, cos } = Math
const { smoothstep } = MathUtils
const soot = color(0x100f10)
const wool = color(0x302925)
const glint = color(0x674428)
const skin = 0x95684b
const hip = [0, 0.566, -0.069]
const nape = [0, 0.927, 0.166]
const head = [-0.009, 1.028, 0.232]
const arms = [
  {
    id: 13,
    shoulder: [-0.141, 0.857, 0.095],
    elbow: [-0.189, 0.634, 0.14],
    wrist: [-0.155, 0.532, 0.334],
  },
  { id: 16, shoulder: [0.137, 0.872, 0.085], elbow: [0.196, 0.648, 0.098], wrist: [0.171, 0.586, 0.306] },
]

function cloth(x, y, z) {
  const stroke = 0.5 + 0.37 * fb(x * 50 - 19 * y, z * 72 + 15 * y)
  const shine = smoothstep(z, 0.054, 0.35)
  return soot
    .clone()
    .lerp(wool, 0.06 + 0.42 * stroke)
    .lerp(glint, 0.17 * shine * stroke)
}

// The weave follows the cloth as the shoulders turn.
function weave(g, count = g.attributes.position.count) {
  const p = g.attributes.position
  const art = new BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < count; i++) art.setXYZ(i, p.getX(i) + 0.61 * p.getZ(i), p.getY(i), -0.38)
  g.setAttribute('art', art)
}

// Subdue even the whites of the eyes and nails against the yellow gap.
function backlight(g) {
  const { color: c, position: p } = g.attributes
  for (let j = 0; j < c.count; j++) {
    const light = 0.16 + 0.11 * smoothstep(p.getZ(j), 0.18, 0.36)
    c.setXYZ(j, c.getX(j) * light, c.getY(j) * light, c.getZ(j) * light)
  }
}

// Keep the broad plane across the shoulder blades, then turn the collar
// forward under the nape. The hem hangs lower over the trailing thigh.
function coat(m) {
  const rows = [
    [0.493, -0.062, 0, 0],
    [0.457, -0.046, 0.146, 0.113],
    [0.453, -0.044, 0.167, 0.143],
    [0.467, -0.046, 0.164, 0.144],
    [0.502, -0.056, 0.161, 0.143],
    [0.554, -0.069, 0.153, 0.135],
    [0.607, -0.067, 0.142, 0.119],
    [0.641, -0.052, 0.129, 0.111],
    [0.668, -0.046, 0.124, 0.109],
    [0.709, -0.031, 0.132, 0.123],
    [0.747, -0.012, 0.145, 0.138],
    [0.788, 0.007, 0.151, 0.145],
    [0.822, 0.031, 0.154, 0.142],
    [0.854, 0.057, 0.159, 0.136],
    [0.881, 0.077, 0.164, 0.13],
    [0.905, 0.095, 0.142, 0.111],
    [0.925, 0.121, 0.091, 0.085],
    [0.938, 0.135, 0.078, 0.073],
    [0.946, 0.14, 0.074, 0.072],
    [0.946, 0.146, 0.056, 0.058],
    [0.965, 0.166, 0.054, 0.061],
    [1.009, 0.213, 0.049, 0.051],
  ]
  const sides = m.world.cpu ? 32 : 56
  const g = rings(
    m,
    rows.length,
    sides,
    (i, a) => {
      const [y, z, width, depth] = rows[i]
      const s = sin(a),
        f = cos(a)
      const skirt = 1 - smoothstep(y, 0.46, 0.638)
      const pleat = sin(9 * a + 7 * y) + 0.48 * cos(15 * a - 11 * y)
      const radius = 1 + (0.012 + 0.045 * skirt) * pleat
      const lift = skirt * (0.012 * f - 0.027 * s + 0.005 * pleat)
      const reach = -0.039 * s * skirt
      return [s * width * radius, y + lift, z + f * depth * radius + reach]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      if (row > 18) return color(skin).multiplyScalar(0.16)
      const trim = row === 3 || row === 18
      const light = smoothstep(y, 0.801, 0.912) * (1 - smoothstep(z, 0.024, 0.141))
      return cloth(x, y, z)
        .lerp(glint, (trim ? 0.09 : 0) + 0.09 * light)
        .multiplyScalar(row < 2 || row === 7 ? 0.46 : 1)
    }
  )
  modelTrunk(g, sides, { hip: 5, chest: 13, strength: 0.66, reach: 0.042 })
  weave(g, 19 * sides)
  chain(g, sides, [0, 2, 3], [6 / 21, 16 / 21, 1])
}

function leg(m, d, slope) {
  const leading = d < 0
  const x = d * 0.073
  const z = leading ? 0.13 : -0.237
  const knee = [d * 0.082, leading ? 0.337 : 0.292, leading ? 0.158 : -0.079]
  const seat = [d * 0.067, hip[1] + d * 0.015, hip[2] - d * 0.039]
  const ankle = [x, 0.068 + slope * z, z]
  const sides = m.world.cpu ? 16 : 28
  const g = sweep(
    m,
    [
      [...seat, 0.059, 0.068],
      [...blend(seat, knee, 0.24), 0.066, 0.079],
      [...blend(seat, knee, 0.51), 0.064, 0.074],
      [...blend(seat, knee, 0.78), 0.052, 0.057],
      [...blend(seat, knee, 0.9), 0.049, 0.052],
      [...knee, 0.046, 0.052],
      [...blend(knee, ankle, 0.14), 0.043, 0.045],
      [...blend(knee, ankle, 0.29), 0.046, 0.051],
      [...blend(knee, ankle, 0.48), 0.044, 0.048],
      [...blend(knee, ankle, 0.71), 0.033, 0.034],
      [...blend(knee, ankle, 0.91), 0.029, 0.031],
      [...ankle, 0.028, 0.031],
    ],
    cloth,
    sides
  )
  bind(modelJoint(g, sides, 5, true), 0)
  weave(g)

  // Carry the sole across the full incline, including heel and toe.
  // Each ring is measured up from the exact tread under that vertex.
  const shoe = [
    [0, 0.052, 0, 0],
    [0, 0.052, 0.038, 0.102],
    [0.009, 0.052, 0.041, 0.108],
    [0.017, 0.052, 0.041, 0.108],
    [0.034, 0.048, 0.04, 0.104],
    [0.048, 0.024, 0.037, 0.079],
    [0.062, 0.005, 0.035, 0.052],
    [0.083, leading ? 0.001 : 0.011, 0.034, 0.042],
    [0.093, leading ? 0.002 : 0.017, 0.035, 0.041],
    [0.097, leading ? 0.002 : 0.021, 0.019, 0.023],
  ]
  bind(
    rings(
      m,
      shoe.length,
      sides,
      (i, a) => {
        const [height, centre, width, depth] = shoe[i]
        const f = cos(a)
        const u = centre + depth * f
        const forward = z + u
        return [x + d * 0.061 * u + width * sin(a) * (1 + 0.146 * f), height + slope * forward, forward]
      },
      (x, y, z, i) => cloth(x, y, z).multiplyScalar(i < 3 * sides ? 0.43 : 0.94)
    ),
    0
  )
}

function sleeve(m, { id, shoulder, elbow, wrist }) {
  const sides = m.world.cpu ? 16 : 26
  const g = sweep(
    m,
    [
      [...blend(shoulder, elbow, -0.2), 0],
      [...blend(shoulder, elbow, -0.14), 0.04],
      [...shoulder, 0.057],
      [...blend(shoulder, elbow, 0.24), 0.059],
      [...blend(shoulder, elbow, 0.47), 0.051],
      [...blend(shoulder, elbow, 0.78), 0.042],
      [...elbow, 0.04],
      [...blend(elbow, wrist, 0.24), 0.041],
      [...blend(elbow, wrist, 0.43), 0.04],
      [...blend(elbow, wrist, 0.72), 0.03],
      [...blend(elbow, wrist, 0.91), 0.024],
      [...blend(elbow, wrist, 0.98), 0.026],
      [...wrist, 0.024],
      [...wrist, 0.013],
    ],
    cloth,
    sides,
    [1, 0, 0]
  )
  modelJoint(g, sides, 6)
  weave(g)
  join(g, shoulder, [0.076, 0.095, 0.078])
  chain(g, sides, [2, id, id + 1, id + 2], [2 / 13, 4 / 13, 8 / 13, 1])
  const start = m.shapes.length
  hand(m, elbow, wrist, Math.sign(shoulder[0]), skin, false, 0.63, id === 13 ? -0.76 : -0.52)
  for (const part of m.shapes.slice(start)) {
    part.translate(...wrist.map((v) => -v))
    part.scale(0.81, 0.81, 0.81)
    part.translate(...wrist)
    backlight(part)
  }
  assign(m, start, id + 2)
}

function balance({ b, face }, time) {
  const t = time % 16
  const breath = 0.5 - 0.5 * cos((TAU * t) / 4)
  const bend = pulse(t, 2.2, 4.2, 4.56, 6.29)
  const peer = pulse(t, 7.86, 9.36, 10.32, 12.11)
  const reach = pulse(t, 2.72, 4.47, 4.89, 6.85)
  const check = pulse(t, 8.39, 9.57, 9.94, 11.74)
  pivot(
    b[2],
    b[0],
    hip,
    0.064 * bend - 0.038 * check - 0.01 * breath,
    0.052 * peer,
    0.032 * bend - 0.041 * check,
    0,
    0.004 * breath
  )
  pivot(b[3], b[2], nape, 0.107 * bend - 0.17 * peer, -0.154 * peer, 0.042 * check)
  const blink = pulse(t, 4.86, 4.95, 4.99, 5.14) + pulse(t, 11.93, 12.02, 12.06, 12.25)
  expression(
    b,
    face,
    blink,
    -0.36 * peer,
    -0.42 + 0.63 * peer,
    -0.25 * bend,
    -0.12,
    0.046 + 0.08 * breath,
    0.14 * bend
  )
  for (const { id, shoulder, elbow, wrist } of arms) {
    const d = Math.sign(shoulder[0])
    const lift = d < 0 ? reach : check
    pivot(b[id], b[2], shoulder, -0.12 * lift, 0, d * (0.093 * lift + 0.036 * bend))
    pivot(b[id + 1], b[id], elbow, -0.066 * lift, 0.05 * d * lift)
    pivot(b[id + 2], b[id + 1], wrist, 0.117 * lift, d * 0.053 * lift, 0.095 * d * lift)
  }
}

export function westBeam(w, span) {
  const u = (span.left + span.right) / 2
  const m = new Model(w, u, span.v, 'В жёлтом просвете на верхней балке')
  sitter(
    m,
    head,
    5,
    [0.45, -0.083, -0.04],
    { skin, wig: 0x412f23, size: 0.123, length: 0.38 },
    { tension: 0.74, lean: -0.24, flush: 0.27 }
  )
  for (const g of m.shapes) backlight(g)
  coat(m)
  for (const d of [-1, 1]) leg(m, d, span.slope)
  for (const arm of arms) sleeve(m, arm)
  const dx = 0.04
  const o = m.place(1, Math.PI / 2, 0, span.y + span.slope * dx)
  o.position.x += dx
  o.material = w.flesh
  o.actor = attach(w, o, balance, { key: 'west-beam', face: m.faces[0], u, v: span.v })
  return o.actor
}
