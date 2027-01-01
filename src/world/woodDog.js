import { cueSpeed } from './events.js'
import { MathUtils } from 'three'
import { calls } from './calls.js'
import { clamp, color, mix, TAU } from '../paint.js'
import { clearHead } from './footing.js'
import { assign, bind, blink, drift, pivot, pulse, random } from './rig.js'
import { rings } from './sculpt.js'
import { alert, animalMotion } from './wildlife.js'

const bell = (q) => Math.exp(-q * q)
const ease = MathUtils.smoothstep
const stance = (d, fore) => mix(-0.705 - 0.188 * d, 0.849 - 0.125 * d, fore)

// At the foot of the elephant the back is almost level with the brow.
// Keep the joined leg roots but fill out the low round brisket.
function coat(m, beast) {
  const skin = m.shapes[0]
  m.shapes = [skin]
  const { position: p, color: c, normal: n, joints: j } = skin.attributes
  const soot = color(0x29251c),
    fur = color(0x756f54),
    glint = color(0xb7ae8b),
    dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const d = Math.sign(z)
    const leg = 1 - ease(y, 0.1, 0.62),
      fore = ease(x, -0.28, 0.24)
    const hip = bell((x + 0.716 - 0.49 * (y - 0.814)) / 0.238) * bell((y - 0.837) / 0.28)
    const ribs = bell((x + 0.053) / 0.528)
    const neck = ease(x, 0.68, 1.024) * ease(y, 0.49, 0.85)
    const spine = ease(y, 0.79, 1.14)
    const pastern = bell((y - 0.254) / 0.214) * ease(Math.abs(x), 0.29, 0.56)
    const knee = bell((y - 0.31) / 0.157) * ease(x, 0.26, 0.46)
    const poll = j.getX(i) === 3 ? 1 - j.getZ(i) / 255 : j.getY(i) === 3 ? j.getZ(i) / 255 : 0
    const nap =
      Math.cos(47 * y - 29 * x + 14 * z + 1.7 * Math.sin(11 * x + 7 * y)) * Math.sin(52 * z + 28 * y)
    const shin = leg * (stance(d, fore) - mix(-0.696 - 0.117 * d, 0.669 + 0.124 * d, fore))
    const raised = spine * (0.029 + 0.126 * bell((x + 0.254) / 0.587))
    const low = y + raised - 0.111 * ribs * bell((y - 0.51) / 0.16) - 0.117 * neck
    // Gather the last rings inside the cheek, where the neck turns forward.
    p.setXYZ(
      i,
      mix(x + shin + 0.036 * pastern * n.getX(i) - 0.086 * knee, 1.104, poll),
      mix(low, 0.906, poll * 0.778),
      z * (1 + 0.18 * leg + 0.105 * ribs + 0.07 * hip - 0.57 * poll) + 0.023 * pastern * n.getZ(i)
    )
    const silver = 0.441 * hip + 0.246 * ribs * bell((y - 0.711) / 0.153) + 0.075 * spine
    dye
      .copy(soot)
      .lerp(fur, clamp(0.339 + 0.259 * ribs - 0.34 * leg - 0.275 * neck - 0.23 * spine))
      .lerp(glint, silver)
      .multiplyScalar(1 + 0.119 * nap)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  skin.computeVertexNormals()

  // Short, oblique silver strokes catch the light on the hip and last rib.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (
      y < 0.603 ||
      n.getY(i) < -0.33 ||
      x > 0.665 ||
      Math.abs(n.getZ(i)) < 0.62 ||
      random(i, 27) > (m.world.cpu ? 0.071 : 0.14)
    )
      continue
    const d = Math.sign(z),
      length = 0.036 + 0.063 * random(i, 38)
    dye.fromBufferAttribute(c, i).multiplyScalar(0.76 + 0.72 * random(i, 42))
    const lock = m.curl(
      [
        [x, y, z - d * 0.012],
        [x - length * 0.31, y - length * 0.41, z + d * 0.009],
        [x - length * 0.57, y - length, z + d * 0.006],
      ],
      [0.002, 0.005, 0.0002],
      () => dye,
      5,
      4
    )
    bind(lock, j.getX(i), j.getY(i), j.getZ(i) / 255)
  }
  for (const foot of beast.feet) {
    const { d, hind } = foot
    const x = stance(d, hind ? 0 : 1),
      z = 0.218 * d
    foot.x = x
    foot.z = z
    const start = m.shapes.length
    m.oval([x, 0.069, z], [0.107, 0.071, 0.079], 0x372f23, [0, 0, -0.23], 14)
    for (const k of [-1.5, -0.5, 0.5, 1.5]) {
      const toe = x + 0.092 - 0.027 * Math.abs(k)
      const side = z + 0.038 * k
      m.oval([toe, 0.041, side], [0.069, 0.041, 0.028], 0x453b2c, [0, -0.118 * k, -0.073], 12)
      m.curl(
        [
          [toe + 0.04, 0.042, side],
          [toe + 0.065, 0.034, side + 0.004 * k],
          [toe + 0.086, 0.013, side + 0.009 * k],
        ],
        [0.012, 0.011, 0.001],
        0x241e18,
        6,
        5
      )
    }
    assign(m, start, foot.i + 2)
  }
}

// The near pinna leans back. The far one is upright, with the tip hooked
// forward. Roll the rim around a concave inner surface.
function ear(m, d) {
  const start = m.shapes.length
  const edge = (t, a) => {
    const height = d > 0 ? 0.354 : 0.418
    const r = (0.053 + 0.031 * Math.sin(4.6 * t)) * (1 - t ** 1.5) + 0.001
    const side = Math.sin(a),
      front = Math.cos(a)
    const cup = front > 0 ? 0.48 * side * side - 0.12 * front : 0.58 * front + 0.48 * side * side
    return [
      1.133 -
        0.054 * d +
        (d > 0 ? -0.166 * t : 0.102 * t * t) -
        0.034 * Math.sin(Math.PI * t) +
        r * (cup + 0.63 * side),
      1.028 + height * t,
      d * (0.133 + 0.087 * t + r * (side - 0.49 * cup)),
    ]
  }
  const count = m.world.cpu ? 14 : 24
  rings(
    m,
    19,
    count,
    (i, a) => edge(i / 18, -d * a),
    (x, y, z, i) => {
      const a = (TAU * (i % count)) / count
      return color(0x30291e)
        .lerp(color(0x825035), 0.61 * clamp(Math.cos(a) * 1.4))
        .multiplyScalar(1 + 0.078 * Math.sin(58 * y + 9 * z))
    }
  )
  for (const k of [-1, 1]) {
    const rim = Array.from({ length: 13 }, (_, i) => edge(i / 12, k * 1.39))
    m.curl(rim, [0.007, 0.012, 0.008, 0.001], k === 1 ? 0x766445 : 0x493923, 17, 5)
  }
  assign(m, start, d > 0 ? 7 : 6)
}

function face(m) {
  const start = m.shapes.length
  const profile = [
    [0.857, 0.899, 0.104, 0.109],
    [0.942, 0.902, 0.173, 0.175],
    [1.035, 0.911, 0.224, 0.221],
    [1.135, 0.914, 0.243, 0.227],
    [1.226, 0.908, 0.231, 0.206],
    [1.304, 0.894, 0.212, 0.181],
    [1.363, 0.869, 0.164, 0.147],
    [1.409, 0.828, 0.127, 0.118],
    [1.477, 0.796, 0.097, 0.098],
    [1.544, 0.76, 0.074, 0.082],
    [1.601, 0.744, 0.037, 0.055],
    [1.612, 0.739, 0.002, 0.002],
  ]
  const sides = m.world.cpu ? 22 : 36
  const cheek = (x, y) => bell((x - 1.134) / 0.117) * bell((y - 0.845) / 0.081)
  const brow = (x, y) => bell((x - 1.222) / 0.086) * bell((y - 1.011) / 0.054)
  rings(
    m,
    profile.length,
    sides,
    (i, a) => {
      const [x, h, r, w] = profile[i],
        y = h + r * Math.cos(a)
      return [x, y, Math.sin(a) * (w + 0.023 * cheek(x, y) + 0.017 * brow(x, y))]
    },
    (x, y, z) =>
      color(0x332e21)
        .lerp(color(0xb2a789), 0.43 * brow(x, y) + 0.216 * cheek(x, y))
        .multiplyScalar(0.91 + 0.09 * Math.sin(51 * z + 41 * y) + 0.17 * ease(y, 0.76, 1.069))
  )
  m.oval([1.593, 0.743, 0], [0.052, 0.045, 0.071], 0x251e16, [0, 0, -0.614], 18)
  const nose = m.shapes.length
  for (const d of [-1, 1]) {
    m.oval([1.624, 0.755, d * 0.041], [0.016, 0.012, 0.016], 0x110e0a, [0, -0.4 * d, -0.53], 12)
    m.curl(
      [
        [1.637, 0.748, d * 0.036],
        [1.629, 0.768, d * 0.036],
        [1.61, 0.771, d * 0.047],
        [1.595, 0.761, d * 0.066],
      ],
      [0.002, 0.006, 0.004, 0.001],
      0x594b34,
      10,
      5
    )
  }
  assign(m, nose, 24)
  const lower = m.shapes.length
  m.oval([1.386, 0.713, 0], [0.193, 0.061, 0.089], 0x3d3325, [0, 0, -0.163], 20)
  m.oval([1.439, 0.731, 0], [0.127, 0.034, 0.073], 0x65392c, [0, 0, -0.154], 16)
  assign(m, lower, 5)
  for (const d of [-1, 1]) {
    m.curl(
      [
        [1.266, 0.746, d * 0.109],
        [1.369, 0.743, d * 0.085],
        [1.48, 0.728, d * 0.073],
        [1.567, 0.704, d * 0.043],
      ],
      [0.001, 0.009, 0.007, 0.001],
      0x201810,
      15,
      5
    )
    for (let k = 0; k < 4; k++) {
      const x = 1.464 + k * 0.023,
        y = 0.745 + 0.009 * (k % 2),
        z = 0.087 - 0.006 * k
      m.curl(
        [
          [x, y, d * z],
          [x + 0.012, y + 0.004, d * (z + 0.036)],
          [x - 0.023 + 0.011 * k, y - 0.023, d * (z + 0.104)],
        ],
        [0.003, 0.002, 0.0002],
        0x7e704f,
        7,
        4
      )
    }
    m.curl(
      [
        [1.134, 0.99, 0.216 * d],
        [1.217, 1.032, 0.217 * d],
        [1.275, 1.011, 0.18 * d],
        [1.325, 0.964, 0.146 * d],
      ],
      [0.003, 0.019, 0.014, 0.002],
      0x817359,
      14,
      6
    )
    const eye = m.shapes.length
    m.oval([1.258, 0.938, 0.19 * d], [0.074, 0.041, 0.022], 0x201a13, [0, 0.378 * d, -0.132], 18)
    m.oval([1.27, 0.939, 0.202 * d], [0.036, 0.032, 0.017], 0x754b24, [0, 0.368 * d, 0], 15)
    m.oval([1.278, 0.94, 0.213 * d], [0.026, 0.027, 0.012], 0x110f0d, [0, 0.36 * d, 0], 14)
    m.oval([1.289, 0.951, 0.222 * d], [0.006, 0.006, 0.004], 0xf0ddb3, [], 9)
    m.curl(
      [
        [1.179, 0.953, d * 0.216],
        [1.225, 0.975, d * 0.215],
        [1.268, 0.977, d * 0.201],
        [1.32, 0.933, d * 0.17],
      ],
      [0.001, 0.011, 0.009, 0.002],
      0x4b3d29,
      12,
      5
    )
    assign(m, eye, d > 0 ? 9 : 8)
    ear(m, d)
  }
  assign(m, start, 4)
}

function brush(m) {
  const start = m.shapes.length
  m.curl(
    [
      [-0.951, 0.899, 0],
      [-1.116, 0.826, 0],
      [-1.348, 0.776, 0.027],
      [-1.562, 0.713, 0.045],
      [-1.747, 0.646, 0.057],
    ],
    [0.068, 0.051, 0.056, 0.033, 0.002],
    0x493d28,
    24,
    10
  )
  for (let k = 0; k < 26; k++) {
    const angle = 2.4 * k,
      y = 0.042 * Math.sin(angle),
      z = 0.041 * Math.cos(angle)
    const q = random(k, 87)
    m.curl(
      [
        [-1.089, 0.832, 0],
        [-1.318, 0.791 + y, 0.022 + z],
        [-1.494, 0.734 + y, 0.05 + z],
        [-1.554 - 0.202 * q, 0.689 - 0.059 * q + y, 0.048 + z],
      ],
      [0.006, 0.02, 0.023, 0.0002],
      k % 5 === 0 ? 0x86704a : k % 3 ? 0x51462e : 0x382f21,
      11,
      5
    )
  }
  for (const g of m.shapes.slice(start)) bind(g, 10, 11, (x) => ease(-x, 1.129, 1.61))
}

export function woodDog(m, beast) {
  coat(m, beast)
  face(m)
  brush(m)
  beast.eye = 0.938
  beast.reach = 1.258
  const period = 18.62,
    at = 7.08,
    pitch = 1.08
  beast.voice = ['huff', 8.7, 0.147, period, pitch, 'bark']
  beast.voiceCue = [period, at]
  beast.voicePoint = [1.544, 0.703, 0]
  beast.voiceJoint = 4
  return (a, t, eye) => {
    // Preserve all four plantHoof contacts from the common diagonal gait.
    animalMotion(a, t, eye)
    const { id, b, stride } = a
    const walk = stride?.weight ?? 0,
      step = stride?.angle ?? 0
    const phase = t % period,
      cycle = Math.floor(t / period)
    const s = (phase - at) * pitch * cueSpeed(id, cycle)
    const f = s * 20,
      i = Math.floor(f),
      env = calls.bark.samples
    const bark = cycle % 3 === 1
    const voice = bark
      ? mix(env[i] ?? 0, env[i + 1] ?? 0, f - i)
      : 0.14 * pulse(s, 0.17, 0.34, 0.397, 0.53) +
        0.32 * pulse(s, 0.92, 1.056, 1.153, 1.29) +
        0.1 * pulse(s, 1.28, 1.37, 1.47, 1.54)
    const perk = pulse(phase, at - 0.94, at - 0.37, at + 1.46, at + 2.21)
    const notice = pulse(t - (a.noticedAt ?? -99), 0, 0.27, 1.48, 2.42)
    const scent =
      (pulse(phase, 11.3, 11.91, 12.34, 13.09) + 0.72 * pulse(phase, 13.17, 13.53, 14.33, 15.47)) *
      (1 - walk) *
      (1 - notice)
    const listen = pulse(phase, 12.57, 12.91, 13.11, 13.46) * (1 - walk) * (1 - notice)
    const turn = alert(a, t, eye) + 0.166 * drift(t, id, 63, 3.176) + 0.239 * scent * Math.sin(3.73 * t)
    const lift =
      0.058 * drift(t, id, 49, 2.42) +
      0.043 * walk * Math.sin(2 * step) +
      0.22 * perk +
      0.094 * voice -
      0.582 * scent
    pivot(b[2], b[1], [0.574, 0.827, 0], 0, 0.27 * turn, 0.62 * lift)
    pivot(b[3], b[2], [0.833, 0.878, 0], 0, 0.32 * turn, 0.31 * lift)
    pivot(
      b[4],
      b[3],
      [1.012, 0.894, 0],
      0.121 * notice - 0.061 * perk,
      0.41 * turn,
      0.34 * lift + 0.034 * scent * Math.cos(15 * t)
    )
    pivot(b[5], b[4], [1.231, 0.725, 0], 0, 0, -0.319 * voice)
    const shut = 0.947 * blink(t, id + 19)
    for (const d of [-1, 1]) {
      b[d > 0 ? 9 : 8]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 0.938 * shut, -d * 0.008 * shut)
        .premultiply(b[4])
      const flick = pulse((t + 0.42 * d) % (4.17 + 0.31 * d), 1.67, 1.8, 1.91, 2.182)
      pivot(
        b[d > 0 ? 7 : 6],
        b[4],
        [1.133 - 0.054 * d, 1.028, 0.133 * d],
        d * (0.331 * flick - 0.182 * notice),
        d * (0.24 * perk - 0.5 * flick) + (d > 0 ? 0.27 : 0.08) * listen,
        0.24 * flick + 0.08 * walk * Math.sin(step + 0.44 * d) - 0.21 * d * perk
      )
    }
    const wag = (0.086 + 0.17 * walk + 0.305 * notice + 0.154 * perk) * (1 - 0.62 * listen)
    pivot(b[10], b[1], [-0.968, 0.887, 0], 0, wag * Math.sin(5.41 * t), -0.219 * perk - 0.116 * walk)
    pivot(
      b[11],
      b[10],
      [-1.353, 0.778, 0.023],
      0,
      wag * Math.sin(5.41 * t - 0.88),
      0.078 * Math.cos(3.42 * t)
    )
    clearHead(a)
    const sniff = scent * (0.5 + 0.5 * Math.sin(t * 17.9)) + voice
    b[24]
      .makeScale(1, 1, 1 + 0.158 * sniff)
      .setPosition(0, 0.009 * sniff, 0)
      .premultiply(b[4])
  }
}
