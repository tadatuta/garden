import { Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { ivory } from './art.js'
import { clearHead, plantHoof } from './footing.js'
import { bind, blink, drift, pivot, pulse } from './rig.js'
import { rings, tone } from './sculpt.js'
import { alert, animalMotion } from './wildlife.js'

const bell = (x) => Math.exp(-x * x)

// The painted croup catches a broad light while the throat and the hollow
// behind the ribs pick up the colour of the bank.
export function paleCoat(p, col) {
  const { x, y, z } = p
  const side = clamp(Math.abs(z) * 4)
  const flank = bell((x + 0.34 - (y - 1.3) * 0.18) / 0.112) * bell((y - 1.29) / 0.232)
  const ribs = bell(x / 0.314) * bell((y - 1.38) / 0.264) * Math.cos(36 * x - 12 * y + 9 * y * y)
  const blade = bell((x - 0.56 + 0.47 * (y - 1.35)) / 0.083) * bell((y - 1.4) / 0.3)
  const croup = bell((x + 0.77 + 0.29 * (y - 1.48)) / 0.216) * bell((y - 1.49) / 0.183)
  const stifle = bell((x + 0.57 - 0.37 * (y - 1.18)) / 0.093) * bell((y - 1.16) / 0.182)
  const neck = clamp((x - 0.66) * 2.6) * clamp((y - 1.33) * 2.8)
  const throat = neck * bell((x - 1.07 + 0.21 * (y - 1.72)) / 0.104) * bell((y - 1.71) / 0.225)
  const sheen = 0.023 * Math.sin(24 * y + 12 * x + Math.cos(11 * z)) * Math.cos(17 * x - 7 * z)
  const bankLight = bell((x + 0.49) / 0.74) * bell((y - 1.55) / 0.25)
  const waterShade = bell((x - 0.65) / 0.51) * bell((y - 1.41) / 0.36)
  const wet = clamp((0.77 - y) * 4)
  p.z +=
    Math.sign(z) * side * (0.009 * ribs + 0.025 * blade + 0.015 * croup - 0.02 * flank - 0.012 * stifle)
  p.z *= 1 - 0.14 * neck
  p.x -= 0.119 * bell((x - 1.16) / 0.206) * bell((y - 1.54) / 0.297) + 0.018 * throat
  p.y += 0.054 * bell((x + 0.29) / 0.27) * bell((y - 0.97) / 0.22)
  col.lerp({ x: 0.932, y: 0.942, z: 0.853 }, 0.51 + 0.13 * bankLight)
  col.lerp({ x: 0.443, y: 0.52, z: 0.52 }, 0.32 * clamp((1.36 - y) * 2.8) + wet * 0.23)
  col.lerp({ x: 0.57, y: 0.64, z: 0.59 }, 0.23 * side * waterShade + 0.19 * throat + 0.12 * stifle)
  col.multiplyScalar(0.989 + side * (sheen + 0.028 * ribs + 0.061 * blade + 0.067 * croup - 0.11 * flank))
}

// The slender, pale horn keeps a shallow spiral that tightens at the tip.
export function flutedHorn(m) {
  const n = m.world.cpu ? 14 : 22
  const steps = m.world.cpu ? 124 : 184
  function groove(u, a) {
    const phase = a + TAU * (7.7 + 3.8 * u) * u
    return (0.5 + 0.5 * Math.cos(phase)) ** 3
  }
  rings(
    m,
    steps + 1,
    n,
    (j, a) => {
      const t = j / steps
      const collar = 0.2 * bell((t - 0.046) / 0.024)
      const r = (0.001 + 0.054 * (1 - t) ** 0.94) * (1 - 0.21 * groove(t, a) + collar)
      return [
        0.17 + 0.604 * t + 0.871 * r * Math.sin(a),
        0.051 + 1.057 * t - 0.492 * r * Math.sin(a),
        r * Math.cos(a),
      ]
    },
    (x, y, z, i) => {
      const t = Math.floor(i / n) / steps
      const score = groove(t, ((i % n) * TAU) / n)
      return color(0xf2efda).lerp(color(0x989277), 0.38 * score + 0.22 * bell(t / 0.12) + 0.08 * t)
    }
  )
  // Split the forelock around the horn, leaving the brows in the clear.
  for (const d of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const t = i / 7
      m.curl(
        [
          [-0.151, 0.101, 0.041 * d],
          [-0.049, 0.186 + t * 0.018, 0.057 * t * d],
          [0.071, 0.154 + t * 0.013, (0.029 + 0.072 * t) * d],
          [0.144, 0.108 - t * 0.034, (0.075 + 0.035 * t) * d],
          [0.195 + 0.024 * Math.sin(i * 8), 0.051 - t * 0.069, (0.052 + 0.061 * t) * d],
        ],
        [0.011, 0.017, 0.014, 0.009, 0.0005],
        tone(ivory, 0.956 + 0.082 * Math.sin(i * 4.9)),
        15,
        6
      )
    }
}

// Follow the dorsal seam of the same subdivided cage as the neck.
// Each lock keeps the two weights of its root even during a deep bow.
export function silverMane(m) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const seam = (i) => 24 * i
  for (const d of [-1, 1]) {
    for (let i = 0; i < 32; i++) {
      const u = 10.5 + i / 5
      const row = Math.floor(u),
        a = u - row
      const from = seam(row),
        to = seam(row + 1)
      const x = p.getX(from) + a * (p.getX(to) - p.getX(from)),
        y = p.getY(from) + a * (p.getY(to) - p.getY(from))
      const k = seam(Math.round(u))
      const t = i / 32
      const l = (0.095 + 0.044 * t + 0.024 * Math.sin(i * 3.72)) * (d === 1 ? 1 : 0.82)
      const w = 0.19 - 0.103 * t
      const lock = [
        [x + 0.014, y - 0.018, d * 0.018],
        [x - 0.025, y + 0.019 + 0.011 * Math.sin(i * 0.38), d * w * 0.27],
        [x - 0.042 - 0.016 * Math.cos(i * 0.71), y - 0.008, d * w * 0.59],
        [x - l * 0.48, y - l * 0.55, d * w * 0.82],
        [x - l * 0.62, y - l * 0.96, d * w],
      ]
      const shade = 0.953 + 0.085 * Math.sin(i * 1.788)
      const hair = m.curl(
        lock,
        [0.012, 0.025, 0.022, 0.013, 0.0005],
        (x, v) =>
          color(0xa8aa91)
            .lerp(color(0xf4f5db), clamp(0.66 + (v - y) * 2.6))
            .multiplyScalar(shade),
        17,
        6
      )
      bind(hair, j.getX(k), j.getY(k), j.getZ(k) / 255)
    }
  }
}

const lip = new Vector3()
function sipBeat(u) {
  return (
    0.73 * pulse(u, 2.75, 2.94, 3.03, 3.25) +
    pulse(u, 3.52, 3.72, 3.82, 4.06) +
    0.86 * pulse(u, 4.63, 4.85, 4.95, 5.21)
  )
}

export function bankMotion(a, t, eye) {
  if (a.stride || a.pace) {
    a.beast.sip = 0
    return animalMotion(a, t, eye)
  }
  const { id, b, phase, beast } = a
  const { h, reach, eye: y, feet } = beast
  const u = t % 15
  const attention = alert(a, t, eye)
  const drink = pulse(u, 0.88, 2.67, 5.022, 6.86) * (1 - 0.78 * Math.abs(attention))
  const listen = pulse(u, 6.96, 7.82, 9.11, 10.09)
  const turn = (0.132 * drift(t, id, 7, 3.53) - 0.29 * listen) * (1 - drink) + 0.61 * attention
  const breath = Math.sin(1.67 * t + phase)
  const sip = sipBeat(u) * drink
  const swallow = sipBeat(u - 0.16) * drink
  const huff = pulse(u, 6.87, 7.02, 7.12, 7.43)
  const stretch = 0.114 * drift(t, id, 3, 2.97) * (1 - drink)
  pivot(b[1], b[0], [0, h, 0], 0.008 * breath, 0, -0.054 * drink, 0, 0.011 * breath)
  pivot(b[2], b[1], [0.528, h + 0.093, 0], 0, 0.44 * turn, -0.66 * drink + stretch)
  pivot(b[3], b[2], [0.89, 1.72, 0], 0, 0.25 * turn, -0.421 * drink + 0.017 * breath + 0.024 * swallow)
  pivot(
    b[4],
    b[3],
    [reach - 0.126, y - 0.049, 0],
    0.045 * breath,
    0.43 * turn,
    -0.292 * drink + 0.021 * sip - 0.079 * listen + 0.027 * huff
  )
  // Keep the lips at the surface of the pool even when the riverbed
  // is lower than the bank. Distribute the reach through the neck.
  lip.fromArray(beast.lip).applyMatrix4(b[4])
  const surface = -a.o.position.y / a.o.scale.y
  const dip = (surface + 0.005 - 0.012 * sip - lip.y) * drink ** 3
  b[2].elements[13] += dip * 0.33
  b[3].elements[13] += dip * 0.85
  b[4].elements[13] += dip
  pivot(b[5], b[4], [reach + 0.087, y - 0.172, 0], 0, 0, -0.042 * sip)
  const shut = blink(t, id + 33)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase + d * 0.25) % (4.17 + d * 0.73), 0.1, 0.188, 0.274, 0.61)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.091, y + 0.103, d * 0.111],
      d * (0.176 * drink + 0.365 * flick),
      d * 0.37 * listen,
      0.21 * flick - 0.34 * listen
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.94 * shut, 1)
      .setPosition(0.005 * turn, y * 0.94 * shut, -d * 0.009 * shut)
      .premultiply(b[4])
  }
  const swish = Math.sin(t * 2.89 + phase) * (0.054 + 0.179 * listen)
  pivot(b[10], b[1], [-0.94, 1.55, 0], 0, swish, 0.032 * breath)
  pivot(b[11], b[10], [-1.261, h - 0.12, 0], swish, swish, 0.06 * breath)
  clearHead(a)
  beast.sip = Math.abs(lip.fromArray(beast.lip).applyMatrix4(b[4]).y - surface) < 0.032 ? sip : 0
  for (const foot of feet) {
    const { i, x, z } = foot
    pivot(b[i], b[1], [x, h * 0.96, z], 0, 0, 0.036 * drink)
    b[i + 1].identity()
    plantHoof(a, foot, 0, 0)
  }
}
