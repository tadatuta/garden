import { cueSpeed } from './events.js'
import { cuts } from '../foley.js'
import { clamp, color, mix } from '../paint.js'
import { skinCage } from './anatomy.js'
import { clearHead } from './footing.js'
import { assign, bind, blink, chain, drift, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'
import { alert, animalMotion } from './wildlife.js'

const bell = (x) => Math.exp(-x * x)
const soot = 0x221f1b,
  bronze = 0x615238,
  horn = 0x171414

// Four separate hooks, the two middle digits longer than the outer ones.
// The short rear spur on each foot balances the raised fists.
function talons(m, d, x, z, bone) {
  const first = m.shapes.length
  m.oval([x + 0.033, 0.065, z], [0.12, 0.059, 0.087], soot, [], 16)
  for (let k = -1; k <= 1; k++) {
    const tip = 0.287 - 0.056 * k * k
    m.curl(
      [
        [x + 0.024, 0.063, z + 0.036 * k],
        [x + 0.101, 0.067, z + 0.062 * k],
        [x + tip * 0.77, 0.054, z + 0.138 * k],
        [x + tip, 0.008, z + 0.163 * k],
      ],
      [0.037, 0.029, 0.018, 0.001],
      (a) => color(bronze).lerp(color(horn), clamp((a - x) * 5)),
      15,
      7
    )
  }
  m.curl(
    [
      [x, 0.058, z],
      [x - 0.118, 0.051, z + 0.034 * d],
      [x - 0.182, 0.006, z + 0.068 * d],
    ],
    [0.036, 0.022, 0.001],
    horn,
    12,
    7
  )
  assign(m, first, bone + 2)
  const hand = m.shapes.length
  for (let k = -1.5; k <= 1.5; k++) {
    const h = 2.015 - 0.059 * k * k + d * 0.041
    const finger = (x, y, z) => [x, y, d * z]
    m.curl(
      [
        finger(0.105 + 0.034 * k, 1.702 + d * 0.028, 0.492),
        finger(0.115 + 0.071 * k, 1.8 + d * 0.028, 0.532 + 0.011 * k),
        finger(0.131 + 0.105 * k, h - 0.058, 0.532 + 0.015 * k),
        finger(0.103 + 0.106 * k, h, 0.502 + 0.019 * k),
        finger(0.067 + 0.092 * k, h - 0.015, 0.441 + 0.021 * k),
      ],
      [0.037, 0.029, 0.021, 0.013, 0.001],
      (x, y) => color(bronze).lerp(color(horn), clamp((y - 1.723) * 6)),
      19,
      8
    )
  }
  assign(m, hand, bone - 1)
}

function spine(m, beast) {
  // Replace the horizontal small-cat cage with an upright one. The amber
  // stripe is cut along the inside of the S from the pelvis to the throat.
  m.shapes.length = 0
  const back = [
    [-0.071, 0.546, 0, 0.004, 0.004],
    [-0.071, 0.587, 0, 0.129, 0.148],
    [-0.066, 0.633, 0, 0.178, 0.222],
    [-0.058, 0.715, 0, 0.202, 0.238],
    [-0.041, 0.801, 0, 0.209, 0.236],
    [-0.006, 0.889, 0, 0.208, 0.215],
    [0.048, 0.984, 0, 0.221, 0.209],
    [0.104, 1.081, 0, 0.245, 0.219],
    [0.149, 1.204, 0, 0.262, 0.243],
    [0.165, 1.321, 0, 0.252, 0.249],
    [0.157, 1.42, 0, 0.249, 0.241],
    [0.142, 1.506, 0, 0.236, 0.235],
    [0.112, 1.589, 0, 0.213, 0.213],
    [0.083, 1.666, 0, 0.181, 0.183],
    [0.074, 1.748, 0, 0.151, 0.159],
    [0.106, 1.863, 0, 0.117, 0.128],
    [0.18, 1.979, 0, 0.101, 0.11],
    [0.292, 2.068, 0, 0.102, 0.105],
    [0.391, 2.105, 0, 0.099, 0.103],
    [0.504, 2.096, 0, 0.095, 0.097],
    [0.556, 2.06, 0, 0.044, 0.064],
  ]
  const body = sweep(m, back, soot, 24)
  chain(body, 24, [1, 2, 3, 4], [0.36, 0.635, 0.825, 0.989])
  const openings = [],
    limbs = []
  beast.feet = beast.feet.filter((f) => f.hind)
  beast.h = 0.769
  beast.reach = 0.63
  beast.eye = 2.056
  for (const f of beast.feet) {
    const { d, i } = f
    f.x = -0.021 - 0.104 * d
    f.z = 0.342 * d
    const { x, z } = f
    const limb = (rows, row, bones, weights) => {
      const g = sweep(m, rows, soot, 16, [1, 0, 0])
      chain(g, 16, bones, weights)
      limbs.push({ g, n: 16, cut: 0, port: openings.length })
      openings.push([d > 0 ? 21 : 9, row, 6, 4])
    }
    limb(
      [
        [-0.044, 0.719, 0.229 * d, 0.156, 0.149],
        [0.047 - 0.036 * d, 0.654, 0.292 * d, 0.151, 0.136],
        [0.145 - 0.066 * d, 0.587, 0.351 * d, 0.129, 0.138],
        [0.174 - 0.075 * d, 0.52, 0.372 * d, 0.11, 0.113],
        [0.153 - 0.076 * d, 0.445, 0.379 * d, 0.085, 0.093],
        [x + 0.069, 0.355, 0.365 * d, 0.071, 0.087],
        [x - 0.027, 0.269, 0.349 * d, 0.057, 0.074],
        [x - 0.071, 0.231, z, 0.06, 0.066],
        [x - 0.063, 0.181, z, 0.041, 0.053],
        [x - 0.012, 0.091, z, 0.038, 0.044],
        [x, 0.054, z, 0.042, 0.044],
        [x + 0.012, 0.043, z, 0.006, 0.006],
      ],
      1,
      [1, i, i + 1, i + 2],
      [0, 0.253, 0.607, 0.818]
    )
    limb(
      [
        [0.124, 1.478, 0.225 * d, 0.098, 0.104],
        [0.082, 1.424, 0.29 * d, 0.092, 0.105],
        [0.039, 1.396, 0.348 * d, 0.078, 0.081],
        [0.015, 1.41, 0.398 * d, 0.066, 0.08],
        [0.03, 1.49 + 0.024 * d, 0.44 * d, 0.069, 0.082],
        [0.079, 1.57 + 0.028 * d, 0.468 * d, 0.056, 0.064],
        [0.098, 1.643 + 0.028 * d, 0.491 * d, 0.061, 0.073],
        [0.109, 1.713 + 0.028 * d, 0.51 * d, 0.054, 0.105],
        [0.109, 1.751 + 0.028 * d, 0.519 * d, 0.034, 0.089],
        [0.11, 1.761 + 0.028 * d, 0.521 * d, 0.003, 0.005],
      ],
      9,
      [2, i - 3, i - 2, i - 1],
      [0, 0.24, 0.55, 0.738]
    )
    talons(m, d, x, z, i)
  }
  const dark = color(soot),
    olive = color(0x666048),
    amber = color(0xc79144),
    glint = color(0xf8d68c)
  const dye = color(0)
  skinCage(m, body, 24, 0, back.length - 1, openings, limbs, (p, c) => {
    const { x, y, z } = p
    const front = x - 0.16 * bell((y - 1.347) / 0.421) + 0.053
    const bib = clamp((front - 0.029) * 3.87) * bell(z / 0.23) * bell((y - 1.244) / 0.622)
    const ribs = Math.sin(78 * y + 6 * Math.cos(11 * z) + 8 * x)
    const scales = Math.cos(97 * x + 61 * y) * Math.sin(106 * z + 7 * Math.cos(34 * y))
    const sheen = bell((z - 0.05) / 0.11) * bell((y - 1.963) / 0.484) + 0.59 * bell((y - 0.572) / 0.109)
    const knee =
      bell((y - 0.595) / 0.061) * bell((Math.abs(z) - 0.405) / 0.092) * clamp((x + 0.033) * 4.32)
    const nape = bell((x + 0.061 - 0.362 * (y - 1.69)) / 0.035) * bell((y - 1.731) / 0.202)
    dye
      .copy(dark)
      .lerp(olive, 0.175 + 0.33 * sheen)
      .lerp(amber, bib)
      .lerp(glint, 0.59 * bib * bell((y - 1.048) / 0.298) + 0.179 * sheen + 0.296 * knee + 0.244 * nape)
      .multiplyScalar(0.953 + 0.093 * scales + 0.063 * ribs * bib)
    c.set(dye.r, dye.g, dye.b)
    p.x += 0.004 * ribs * bib
  })
}

// The open, needle-like lower mandible is visible against the grass.
// Keep the pale cheek separate from the dark upper ridge of the snout.
function snout(m) {
  const base = m.shapes.length
  sweep(
    m,
    [
      [0.425, 2.099, 0, 0.053, 0.065],
      [0.482, 2.098, 0, 0.107, 0.106],
      [0.533, 2.081, 0, 0.125, 0.133],
      [0.607, 2.055, 0, 0.131, 0.139],
      [0.658, 2.026, 0, 0.122, 0.126],
      [0.716, 1.992, 0, 0.085, 0.093],
      [0.788, 1.941, 0, 0.054, 0.069],
      [0.882, 1.87, 0, 0.037, 0.044],
      [0.956, 1.813, 0, 0.021, 0.025],
      [0.975, 1.792, 0, 0.004, 0.004],
    ],
    (x, y, z) => {
      const cheek = bell((y - 2.432 + 0.676 * x) / 0.036) * bell((x - 0.726) / 0.151)
      const crest = bell(z / 0.067) * bell((x - 0.557) / 0.129) * clamp((y - 2.064) * 11)
      return color(soot).lerp(color(0xc4a372), 0.99 * cheek + 0.93 * crest)
    },
    m.world.cpu ? 22 : 44
  )
  for (const d of [-1, 1]) {
    m.oval([0.901, 1.873, 0.029 * d], [0.018, 0.008, 0.009], horn, [0, 0, -0.45], 11)
    m.curl(
      [
        [0.53, 2.112, 0.069 * d],
        [0.511, 2.207, 0.095 * d],
        [0.469, 2.32, 0.14 * d],
      ],
      [0.061, 0.038, 0.001],
      soot,
      19,
      9
    )
    m.curl(
      [
        [0.57, 2.154, 0.077 * d],
        [0.54, 2.221, 0.097 * d],
        [0.478, 2.302, 0.134 * d],
      ],
      [0.006, 0.014, 0.001],
      0xb69368,
      13,
      6
    )
    const start = m.shapes.length
    m.oval([0.626, 2.058, 0.128 * d], [0.066, 0.039, 0.018], horn, [0, 0.32 * d, -0.314], 21)
    m.oval([0.639, 2.056, 0.142 * d], [0.023, 0.024, 0.01], 0xac833d, [0, 0.31 * d, 0], 17)
    m.oval([0.642, 2.056, 0.15 * d], [0.009, 0.021, 0.006], 0x0f100e, [], 14)
    m.oval([0.65, 2.068, 0.156 * d], [0.005, 0.006, 0.003], 0xffebc1, [], 10)
    assign(m, start, d < 0 ? 8 : 9)
    m.curl(
      [
        [0.544, 2.082, d * 0.112],
        [0.588, 2.109, d * 0.136],
        [0.657, 2.092, d * 0.128],
        [0.699, 2.056, d * 0.098],
      ],
      [0.004, 0.017, 0.013, 0.001],
      bronze,
      18,
      7
    )
  }
  assign(m, base, 4)
  const lower = m.shapes.length
  m.curl(
    [
      [0.506, 2.043, 0],
      [0.58, 1.927, 0],
      [0.675, 1.807, 0],
      [0.782, 1.684, 0],
    ],
    [0.069, 0.039, 0.027, 0.004],
    soot,
    27,
    13
  )
  m.curl(
    [
      [0.569, 1.984, 0],
      [0.617, 1.923, 0],
      [0.709, 1.797, 0],
      [0.776, 1.7, 0],
    ],
    [0.021, 0.026, 0.009, 0.001],
    0x74392c,
    21,
    9
  )
  assign(m, lower, 5)
}

function whip(m) {
  const tail = m.curl(
    [
      [-0.14, 0.761, 0],
      [-0.402, 0.684, 0.019],
      [-0.802, 0.626, 0.086],
      [-1.132, 0.538, 0.16],
      [-1.445, 0.39, 0.242],
      [-1.64, 0.233, 0.407],
      [-1.689, 0.142, 0.609],
    ],
    [0.086, 0.053, 0.034, 0.022, 0.013, 0.008, 0.001],
    (x, y, z) => color(soot).lerp(color(bronze), 0.21 + 0.19 * Math.cos(38 * x - 22 * z)),
    53,
    13
  )
  bind(tail, 10, 11, (x) => clamp((-x - 0.69) * 1.64))
}

export function shadowCat(m, beast) {
  spine(m, beast)
  snout(m)
  whip(m)
  const period = 14.67,
    startAt = 6.23,
    pitch = 0.746
  beast.voice = ['croak', 11.6, 0.208, period, pitch, 'huff']
  beast.voiceCue = [period, startAt]
  beast.voicePoint = [0.805, 1.829, 0]
  beast.voiceJoint = 4
  return (a, t, eye) => {
    a.fixed = true
    // The two hind feet retain the common gait and terrain-aware plantHoof.
    animalMotion(a, t, eye)
    const { b, id, stride } = a
    const walk = stride?.weight ?? 0,
      step = stride?.angle ?? 0
    const cycle = Math.floor((t - startAt) / period)
    const u = (t - startAt - cycle * period) * pitch * cueSpeed(id, cycle)
    const i = Math.floor(u * 20),
      env = cuts.croak[2]
    const voice =
      cycle % 3 === 1
        ? 0.46 * pulse(u, 0.12, 0.44, 0.85, 1.51)
        : mix(env[i] ?? 0, env[i + 1] ?? 0, u * 20 - i)
    const wind = pulse(t % period, startAt - 0.91, startAt - 0.22, startAt + 0.47, startAt + 1.36)
    const notice = pulse(t - (a.noticedAt ?? -99), 0, 0.31, 1.36, 2.226)
    const turn = 0.336 * drift(t, id, 47, 2.97) * (1 - notice) + alert(a, t, eye)
    const sway = 0.051 * walk * Math.cos(step) + 0.033 * Math.sin(t * 1.64)
    const reach = 0.092 * drift(t, id, 17, 3.57) + 0.074 * wind + 0.066 * voice
    pivot(b[2], b[1], [0.094, 1.056, 0], sway, 0.29 * turn, reach)
    pivot(b[3], b[2], [0.114, 1.731, 0], -0.52 * sway, 0.39 * turn, -0.54 * reach + 0.11 * wind)
    pivot(
      b[4],
      b[3],
      [0.477, 2.094, 0],
      0.142 * drift(t, id, 14, 2.42),
      0.32 * turn,
      0.088 * voice - 0.14 * notice + 0.045 * Math.sin(2.331 * t)
    )
    pivot(
      b[5],
      b[4],
      [0.524, 2.02, 0],
      0,
      0,
      0.138 - 0.362 * voice - 0.106 * wind + 0.031 * Math.cos(t * 2.91)
    )
    const shut = 0.961 * blink(t, id + 33)
    for (const d of [-1, 1]) {
      b[d < 0 ? 8 : 9]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 2.057 * shut, -d * 0.009 * shut)
        .premultiply(b[4])
      const arm = d < 0 ? 12 : 18
      // One wrist hooks inward first, and the other follows as the first releases.
      const forepaw = (t + 0.89) % 8.32
      const curl = d < 0 ? pulse(forepaw, 3.11, 3.38, 3.55, 4.23) : pulse(forepaw, 3.73, 4.08, 4.27, 4.93)
      const lift = 0.195 * curl + 0.19 * wind + 0.109 * notice
      pivot(b[arm], b[2], [0.114, 1.477, d * 0.197], -d * lift, 0, 0.23 * walk * d * Math.sin(step))
      pivot(
        b[arm + 1],
        b[arm],
        [0.019, 1.416, d * 0.398],
        0.11 * d * voice,
        0,
        -0.28 * lift + 0.119 * Math.cos(t * 2.61 + d)
      )
      pivot(
        b[arm + 2],
        b[arm + 1],
        [0.099, 1.62, d * 0.487],
        d * (0.25 * lift + 0.113 * Math.sin(t * 2.11 + d)),
        d * (0.19 * wind + 0.119 * curl),
        -0.35 * voice + 0.24 * curl
      )
    }
    pivot(
      b[10],
      b[1],
      [-0.161, 0.748, 0],
      0,
      0.172 * Math.cos(t * 1.58) - 0.14 * turn,
      0.049 * Math.sin(t * 1.26) - 0.12 * wind
    )
    pivot(
      b[11],
      b[10],
      [-1.027, 0.565, 0.146],
      0,
      0.312 * Math.cos(t * 1.58 - 1.14),
      -0.103 * walk - 0.112 * notice
    )
    clearHead(a)
  }
}
