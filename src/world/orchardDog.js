import { cueSpeed } from './events.js'
import { MathUtils } from 'three'
import { calls } from './calls.js'
import { clamp, color } from '../paint.js'
import { clearHead } from './footing.js'
import { assign, bind, blink, drift, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'
import { alert, animalMotion } from './wildlife.js'

const bell = (x) => Math.exp(-x * x)
const ease = MathUtils.smoothstep

// In the panel a pair of little paws hangs under the breast. Only the
// two long legs bear weight. Preserve the continuous skin at all four hips.
function haunches(m, beast) {
  const body = m.shapes[0]
  m.shapes = m.shapes.filter((g) => g === body || g.attributes.joints.getX(0) >= 12)
  const gold = color(0xb2854d),
    umber = color(0x4e311f),
    glint = color(0xd8ac72),
    dye = color(0)
  for (const g of m.shapes) {
    const { position: p, color: c } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const side = Math.sign(z),
        leg = 1 - ease(y, 0.13, 0.68),
        fore = ease(x, -0.25, 0.27)
      const tuck = fore * (1 - ease(y, 0.09, 0.73))
      const thigh = bell((x + 0.7 - 0.41 * (y - 0.59)) / 0.29) * bell((y - 0.66) / 0.25)
      const arch = bell((x - 0.03) / 0.47) * ease(y, 0.62, 1)
      const fleck = Math.sin(65 * z + 52 * y) * Math.cos(28 * x - 47 * y + 3 * Math.sin(12 * x))
      const light = bell((x + 0.23) / 0.37) * bell((y - 0.93) / 0.13)
      // Sweep the far shin forward, keeping the nearer hock behind it.
      const shin = x + 0.696 + 0.117 * side * clamp(1 - y / 0.765)
      const heel = 0.02 + side * 0.315 + shin * 0.81
      const folded = 0.24 + 0.51 * (x - 0.669) - 0.067 * side + 0.19 * y
      const wide = 0.58 * x + 0.041 + 0.084 * thigh
      const low = y * 1.52
      p.setXYZ(
        i,
        wide + (heel - wide) * leg * (1 - fore) + tuck * (folded - wide),
        low + 0.11 * arch - 0.31 * ease(y, 0.87, 1.26) * fore + tuck * (0.606 - 0.522 * y),
        z * (1 + 0.24 * thigh + 0.124 * leg - 0.301 * tuck)
      )
      dye
        .copy(umber)
        .lerp(gold, clamp(0.26 + 0.35 * thigh + 0.32 * light + 0.22 * fore + 0.18 * arch - 0.25 * leg))
        .lerp(glint, 0.15 * thigh + 0.069 * clamp(fleck) * fore)
        .multiplyScalar(1 + 0.105 * fleck)
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    g.computeVertexNormals()
  }
  beast.feet = beast.feet.filter((f) => f.hind)
  for (const f of beast.feet) {
    f.x = 0.02 + f.d * 0.315
    f.z = 0.225 * f.d
  }
  beast.h = 1.16
  beast.reach = 0.765
  beast.eye = 1.444
}

// The light edge runs around the rounded lower lobe of each hanging ear.
// Let the tip trail the fold at the temple when the animal turns.
function ear(m, d) {
  const start = m.shapes.length
  const path = (t, k) => [
    0.68 + 0.027 * Math.sin(t * 5.8) + 0.154 * k * (0.63 + 0.37 * t),
    1.554 - (0.848 + d * 0.026) * t,
    d *
      (0.169 +
        0.113 * (1 - Math.exp(-t * 18)) +
        0.036 * Math.sin(3 * t) +
        0.016 * Math.cos(k * 3 + t * 3)),
  ]
  const sections = Array.from({ length: 29 }, (_, i) => {
    const t = i / 28
    const r = Math.sqrt(clamp(1 - (Math.max(0, t - 0.76) / 0.241) ** 2))
    const lobe = 0.113 - 0.025 * bell((t - 0.4) / 0.23) + 0.053 * ease(t, 0.46, 0.77)
    return [...path(t, 0), lobe * r, (0.07 - 0.024 * t) * r]
  })
  sweep(
    m,
    sections,
    (x, y, z) =>
      color(0x79502d)
        .lerp(
          color(0xd6ac73),
          clamp(0.23 + 0.42 * bell((x - 0.735) / 0.053) + 0.3 * bell((y - 0.77) / 0.081))
        )
        .multiplyScalar(0.925 + 0.087 * Math.sin(87 * x + 6 * y) + 0.045 * Math.cos(143 * z)),
    m.world.cpu ? 12 : 20
  )
  for (let j = -4; j <= 4; j++) {
    const t0 = 0.015 + 0.02 * Math.abs(j),
      k = j / 5
    const edge = Array.from({ length: 10 }, (_, i) => {
      const t = t0 + (i * (0.921 - t0 - 0.076 * Math.abs(k))) / 9
      const pt = path(t, k)
      pt[2] += d * (0.059 - 0.02 * t) * Math.sqrt(1 - k * k)
      return pt
    })
    m.curl(edge, [0.002, 0.005, 0.003, 0.001], j % 2 ? 0x9e7347 : 0xd5ac77, 15, 4)
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 6 : 7, d < 0 ? 24 : 25, (_, y) => ease(1.54 - y, 0.24, 0.69))
}

function portrait(m) {
  const start = m.shapes.length
  sweep(
    m,
    [
      [0.47, 1.429, 0, 0.074, 0.082],
      [0.54, 1.438, 0, 0.179, 0.184],
      [0.641, 1.444, 0, 0.225, 0.224],
      [0.755, 1.43, 0, 0.219, 0.219],
      [0.848, 1.399, 0, 0.183, 0.185],
      [0.907, 1.361, 0, 0.144, 0.134],
      [0.951, 1.34, 0, 0.11, 0.081],
      [1.02, 1.334, 0, 0.094, 0.068],
      [1.096, 1.342, 0, 0.071, 0.05],
      [1.134, 1.35, 0, 0.021, 0.023],
    ],
    (x, y, z) =>
      color(0x714523).lerp(
        color(0xb98a55),
        clamp(0.46 + 1.1 * (y - 1.398) + 0.18 * bell(z / 0.12) + 0.07 * Math.sin(53 * y + 27 * x))
      ),
    m.world.cpu ? 24 : 40,
    [0, 1, 0]
  )
  const jaw = m.oval([0.944, 1.279, 0], [0.178, 0.053, 0.094], 0x624029, [0, 0, 0.12], 21)
  bind(jaw, 5)
  bind(m.oval([0.982, 1.314, 0], [0.117, 0.02, 0.068], 0x653632, [0, 0, 0.129], 17), 5)
  m.oval([1.114, 1.37, 0], [0.046, 0.042, 0.071], 0x301e16, [], 17)
  for (const d of [-1, 1]) {
    m.oval([1.143, 1.381, d * 0.032], [0.016, 0.01, 0.019], 0x130f0d, [0, 0.41 * d, 0], 11)
    m.curl(
      [
        [0.837, 1.25, 0.143 * d],
        [0.962, 1.268, 0.092 * d],
        [1.064, 1.289, 0.064 * d],
        [1.126, 1.316, 0.025 * d],
      ],
      [0.001, 0.009, 0.006, 0.001],
      0x321d15,
      12,
      5
    )
    // A round, almost black iris with a single impasto catchlight.
    const eye = m.shapes.length
    m.oval([0.849, 1.445, d * 0.144], [0.042, 0.088, 0.091], 0x684021, [0, -0.73 * d, 0], 19)
    m.oval([0.863, 1.444, d * 0.161], [0.044, 0.069, 0.072], 0x261915, [0, -0.73 * d, 0], 20)
    m.oval([0.877, 1.446, d * 0.175], [0.033, 0.056, 0.059], 0x110f0f, [0, -0.73 * d, 0], 21)
    m.oval([0.889, 1.472, d * 0.2], [0.011, 0.015, 0.011], 0xfff6db, [], 10)
    assign(m, eye, d < 0 ? 8 : 9)
    ear(m, d)
  }
  assign(m, start, 4)
}

function brush(m) {
  const start = m.shapes.length
  m.curl(
    [
      [-0.431, 1.346, 0],
      [-0.672, 1.265, 0],
      [-0.876, 0.986, 0.038],
      [-1.101, 0.474, 0.079],
      [-1.245, 0.324, 0.107],
    ],
    [0.044, 0.024, 0.018, 0.016, 0.012],
    0x59341f,
    31,
    9
  )
  for (let k = -8; k <= 8; k++) {
    const f = k / 8
    m.curl(
      [
        [-1.073, 0.521, 0.071],
        [-1.201, 0.346 + 0.035 * f, 0.096],
        [-1.357, 0.268 + 0.063 * f, 0.1 + 0.04 * Math.sin(5 * k)],
        [-1.507, 0.245 + 0.036 * f, 0.132 + 0.026 * Math.cos(k)],
        [-1.617 - 0.121 * Math.sin(5 * k), 0.29 + 0.042 * f, 0.161],
      ],
      [0.002, 0.017, 0.013, 0.006, 0.0005],
      k % 4 ? 0x4d2f1b : 0x93602a,
      15,
      5
    )
  }
  for (const g of m.shapes.slice(start)) bind(g, 10, 11, (_, y) => ease(1.14 - y, 0.07, 0.54))
}

export function orchardDog(m, beast) {
  haunches(m, beast)
  portrait(m)
  brush(m)
  const period = 16.34,
    startAt = 4.38,
    pitch = 1.23
  beast.voice = ['bark', 10.6, 0.175, period, pitch, 'huff']
  beast.voiceCue = [period, startAt]
  beast.voicePoint = [1.041, 1.291, 0]
  beast.voiceJoint = 5
  return (a, t, eye) => {
    a.fixed = true
    // Use the shared stride and plantHoof on the two weight-bearing limbs.
    animalMotion(a, t, eye)
    const { b, id, stride } = a
    const walk = stride?.weight ?? 0,
      step = stride?.angle ?? 0
    const cycle = Math.floor((t - startAt) / period)
    const u = (t - startAt - cycle * period) * pitch * cueSpeed(id, cycle)
    const air = cycle % 3 === 1
    const f = u * 20,
      k = Math.floor(f),
      env = calls.bark.samples
    const bark = air
      ? pulse(u, 0.81, 1, 1.18, 1.54) * 0.38
      : MathUtils.lerp(env[k] ?? 0, env[k + 1] ?? 0, f - k)
    const notice = pulse(t - (a.noticedAt ?? -99), 0, 0.34, 1.68, 2.47)
    const phase = t % period
    const listen = pulse(phase, startAt - 0.91, startAt - 0.34, startAt + 0.9, startAt + 1.83)
    const sniff =
      (1 - walk) *
      (1 - notice) *
      (0.077 * pulse(phase, 2.48, 2.73, 2.8, 2.99) + 0.112 * pulse(phase, 3.03, 3.23, 3.33, 3.61))
    const tilt = 0.16 * drift(t, id, 36, 2.19) + 0.16 * notice - 0.12 * listen
    const turn = (0.46 + 0.16 * drift(t, id, 65, 3.38)) * (1 - walk) * (1 - notice) + alert(a, t, eye)
    const nod = 0.092 * drift(t, id, 22, 2.61) + 0.044 * walk * Math.sin(step * 2) + 0.108 * bark + sniff
    pivot(b[2], b[1], [0.304, 1.207, 0], 0, 0.213 * turn, 0.32 * nod)
    pivot(b[3], b[2], [0.468, 1.349, 0], 0, 0.284 * turn, 0.42 * nod)
    pivot(b[4], b[3], [0.611, 1.413, 0], tilt, 0.503 * turn, 0.71 * nod)
    pivot(b[5], b[4], [0.835, 1.259, 0], 0, 0, -0.389 * bark)
    const shut = 0.951 * blink(t, id + 33)
    for (const d of [-1, 1]) {
      b[d < 0 ? 8 : 9]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.444 * shut, -0.012 * d * shut)
        .premultiply(b[4])
      const lag = 0.074 * walk * Math.sin(step - d * 0.5) + 0.049 * Math.sin(t * 2.16 + d)
      const flick = pulse(phase - d * 0.087, 3.52, 3.82, 4.32, 5.05)
      const ear = d < 0 ? 6 : 7
      pivot(
        b[ear],
        b[4],
        [0.68, 1.534, d * 0.165],
        -0.81 * tilt - d * (0.155 * flick + 0.041 * bark),
        0,
        lag - nod
      )
      pivot(b[d < 0 ? 24 : 25], b[ear], [0.688, 1.123, d * 0.302], -0.15 * tilt, 0, lag - 0.042 * bark)
      const paw = d < 0 ? 12 : 18
      pivot(
        b[paw],
        b[1],
        [0.364, 1.056, d * 0.134],
        0,
        0,
        0.201 * listen + 0.112 * d * walk * Math.cos(step)
      )
      pivot(b[paw + 1], b[paw], [0.322, 0.866, d * 0.135], 0, 0, -0.303 - 0.227 * listen)
      b[paw + 2].copy(b[paw + 1])
    }
    const wag = 0.113 + 0.29 * notice + 0.28 * listen + 0.109 * walk
    pivot(b[10], b[1], [-0.454, 1.339, 0], 0, wag * Math.sin(5.19 * t), -0.11 * listen)
    pivot(b[11], b[10], [-0.932, 0.887, 0.047], 0, wag * Math.sin(5.19 * t - 0.88), -0.119 * walk)
    clearHead(a)
  }
}
