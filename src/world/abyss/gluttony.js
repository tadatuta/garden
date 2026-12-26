import { MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { expression } from '../acting.js'
import { Model } from '../art.js'
import { heaveAt, heaves, period } from '../cycle.js'
import { terrainY } from '../grove.js'
import { X, Z, base } from '../map.js'
import { portrait } from '../portrait.js'
import { assign, attach, bind, chain, pivot, pulse } from '../rig.js'
import { join } from '../sculpt.js'

const { smoothstep } = MathUtils
const bell = (x, width) => Math.exp(-((x / width) ** 2))

function torso(m, limb, skin) {
  // Retain the dorsal profile under the helper's palm. Model the lower
  // ribs and the slack belly on the underside of that same surface.
  const back = limb(
    m,
    [
      [1.165, 0.914, 0.038, 0.121],
      [1.427, 1.066, -0.112, 0.256, 0.331],
      [1.594, 1.122, -0.187, 0.258, 0.34],
      [1.882, 1.203, -0.243, 0.216, 0.263],
      [2.104, 1.257, -0.275, 0.199, 0.257],
      [2.344, 1.244, -0.265, 0.244, 0.306],
      [2.474, 1.153, -0.259, 0.129, 0.22],
    ],
    skin
  )
  const { position: p, color: tint } = back.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const mid = z + 0.26 - 0.15 * (1 - smoothstep(x, 1.34, 1.94))
    const dorsal = smoothstep(y, 1.16, 1.34)
    const groove = bell(mid, 0.047) * dorsal
    const blade = bell(Math.abs(mid) - 0.158, 0.102) * bell(x - 1.632, 0.174) * dorsal
    const rib = bell(x - 1.77 - 0.45 * (y - 1.02), 0.076) * bell(y - 1.055, 0.141)
    const belly = bell(x - 1.96, 0.17) * (1 - smoothstep(y, 0.98, 1.15))
    const hollow = bell(x - 1.443, 0.144) * bell(y - 0.958, 0.17)
    p.setY(i, y + 0.013 * rib - 0.054 * belly)
    p.setZ(i, z + mid * (0.064 * rib + 0.047 * belly))
    const light = 0.815 + 0.226 * dorsal + 0.087 * blade - 0.142 * groove - 0.148 * hollow + 0.079 * rib
    tint.setXYZ(i, tint.getX(i) * light, tint.getY(i) * light, tint.getZ(i) * (light + 0.047))
  }
  back.computeVertexNormals()
  bind(back, 13, 3, (x) => 1 - smoothstep(x, 1.176, 1.434))
  return back
}

// Heights at the contact surfaces are measured above a flat plane, then
// fitted to the actual triangles of the bank, including the fingertip pads.
function settle(parts, floor) {
  for (const g of parts) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      p.setY(i, y + floor(p.getX(i), p.getZ(i)))
    }
    g.computeVertexNormals()
  }
}

function kneel(m, limb, back, d, floor, skin) {
  const z = -0.25 + d * 0.187
  const x = 2.056 - d * 0.056
  const knee = floor(x, z)
  const shin = (a, h, b, r, w) => [a, floor(a, b) + h, b, r, w]
  const leg = limb(
    m,
    [
      [2.32, 1.379, z, 0.066, 0.078],
      [2.362, 1.292, z, 0.172, 0.163],
      [2.375, 1.169, z, 0.191, 0.179],
      [2.317, 1.013, z, 0.178, 0.169],
      [x + 0.131, 0.744, z, 0.145, 0.141],
      [x + 0.046, knee + 0.301, z, 0.108, 0.12],
      [x, knee + 0.172, z, 0.107, 0.109],
      [x + 0.02, knee + 0.103, z, 0.108, 0.102],
      shin(x + 0.108, 0.092, z, 0.093, 0.096),
      shin(x + 0.301, 0.103, z, 0.107, 0.098),
      shin(x + 0.46, 0.098, z + d * 0.016, 0.091, 0.086),
      shin(x + 0.644, 0.083, z + d * 0.029, 0.055, 0.054),
      shin(x + 0.721, 0.092, z + d * 0.042, 0.068, 0.061),
      shin(x + 0.788, 0.075, z + d * 0.058, 0.067, 0.066),
      shin(x + 0.932, 0.042, z + d * 0.093, 0.044, 0.095),
      shin(x + 0.966, 0.038, z + d * 0.104, 0.027, 0.079),
      shin(x + 0.987, 0.032, z + d * 0.11, 0.002, 0.022),
    ],
    (a, y, b) => {
      const flush = bell(a - x, 0.164) * bell(y - knee - 0.144, 0.126)
      const shadow = bell(b + 0.25, 0.112)
      return color(skin)
        .lerp(color(0xb36947), 0.263 * flush)
        .multiplyScalar(0.91 + 0.102 * smoothstep(y, 0.41, 1.17) - 0.215 * shadow)
    }
  )
  // Flatten the kneecap and the top of the foot where they carry weight.
  const p = leg.attributes.position
  for (let i = 0; i < p.count; i++) {
    const level = floor(p.getX(i), p.getZ(i))
    const gap = p.getY(i) - level
    if (gap < 0.004) p.setY(i, level + 0.005 * Math.exp((gap - 0.004) / 0.005) - 0.001)
  }
  leg.computeVertexNormals()
  bind(leg, 0, 13, (_, y) => smoothstep(y, 0.69, 1.125))
  const hip = [2.319, 1.203, z]
  join(back, hip, [0.281, 0.281, 0.242])
  join(leg, hip, [0.281, 0.281, 0.242])
  const start = m.shapes.length
  for (let j = 0; j < 5; j++) {
    const b = z + d * (0.035 + 0.034 * j)
    const a = x + 1.044 - 0.013 * j
    const r = 0.022 - 0.002 * j
    m.curl(
      [
        [x + 0.924, 0.046, b],
        [a - 0.032, r + 0.008, b + 0.013 * d],
        [a, r - 0.002, b + 0.02 * d],
        [a + 0.012, r, b + 0.024 * d],
      ],
      [r, r, r, 0.002],
      0xd29d76,
      9,
      7
    )
  }
  settle(m.shapes.slice(start), floor)
}

function support(m, limb, back, d, floor, skin) {
  const x = 1.682 - 0.042 * d
  const z = -0.051 + d * 0.447
  const wrist = [x, floor(x, z) + 0.075, z]
  const shoulder = [1.476, 1.061, -0.106 + d * 0.263]
  const elbow = [1.687, 0.681, -0.127 + d * 0.384]
  const arm = limb(
    m,
    [
      [1.438, 1.149, shoulder[2] - d * 0.031, 0.039],
      [...shoulder, 0.116, 0.112],
      [1.519, 0.965, shoulder[2] + d * 0.045, 0.101, 0.094],
      [1.623, 0.805, elbow[2] - d * 0.028, 0.079, 0.07],
      [...elbow, 0.065, 0.067],
      [1.691, 0.614, elbow[2] + d * 0.022, 0.072, 0.075],
      [1.68, 0.516, elbow[2] + d * 0.059, 0.065, 0.061],
      [x, wrist[1] + 0.074, z - d * 0.026, 0.041, 0.046],
      [...wrist, 0.04, 0.05],
      [x + 0.023, wrist[1] - 0.034, z + d * 0.003, 0.027, 0.032],
    ],
    (a, y, b) => {
      const fold = bell(y - elbow[1], 0.083)
      const shadow = bell(y - 0.99, 0.166) * bell(b + 0.106, 0.22)
      return color(skin)
        .lerp(color(0xbb724d), 0.27 * fold)
        .multiplyScalar(1.014 - 0.224 * shadow)
    }
  )
  join(back, shoulder, [0.194, 0.222, 0.196])
  join(arm, shoulder, [0.194, 0.222, 0.196])
  const slot = d < 0 ? 16 : 17
  chain(arm, 21, [13, slot, 0], [0.25, 4 / 9, 0.86])

  const first = m.shapes.length
  const pad = (a, h, b, ...r) => [x + a, h, z + d * b, ...r]
  limb(
    m,
    [
      pad(-0.036, 0.043, 0, 0.005, 0.024),
      pad(-0.013, 0.047, 0, 0.044, 0.051),
      pad(0.038, 0.037, 0.009, 0.038, 0.067),
      pad(0.087, 0.031, 0.018, 0.032, 0.074),
      pad(0.106, 0.03, 0.022, 0.018, 0.064),
      pad(0.117, 0.028, 0.024, 0.004, 0.033),
    ],
    skin
  )
  for (const [j, reach] of [0.227, 0.241, 0.224, 0.193].entries()) {
    const b = -0.031 + j * 0.033
    const fan = 0.038 * (j - 0.9)
    m.curl(
      [
        pad(0.076, 0.034, b),
        pad(0.115, 0.032, b + fan * 0.17),
        pad(reach - 0.063, 0.025, b + fan * 0.58),
        pad(reach - 0.023, 0.016, b + fan * 0.9),
        pad(reach - 0.006, 0.012, b + fan),
        pad(reach, 0.014, b + fan),
      ],
      [0.019, 0.018, 0.015, 0.014, 0.013, 0.002],
      0xe4b78a,
      14,
      8
    )
  }
  m.curl(
    [
      pad(0.004, 0.041, -0.019),
      pad(0.049, 0.032, -0.064),
      pad(0.082, 0.021, -0.099),
      pad(0.131, 0.015, -0.127),
      pad(0.139, 0.017, -0.128),
    ],
    [0.032, 0.029, 0.019, 0.017, 0.003],
    skin,
    14,
    8
  )
  settle(m.shapes.slice(first), floor)
  // As his weight descends the elbow yields outwards. The wrist and
  // the entire fan of fingers stay fixed on the bank.
  return (b, draw, effort) => {
    const load = effort - 0.58 * draw
    pivot(b[slot], b[0], elbow, 0, 0, 0, 0.057 * load, -0.039 * load, d * 0.031 * load)
  }
}

export function gluttony(w, u, v, { limb, skin }) {
  const m = new Model(w, u, v, 'У края ямы · чревоугодие')
  const cx = X(u),
    cz = Z(v),
    h = base(u, v)
  const floor = (x, z) => terrainY(w.ground, cx + x, cz + z) - h
  const back = torso(m, limb, skin)
  const arms = [-1, 1].map((d) => {
    kneel(m, limb, back, d, floor, skin)
    return support(m, limb, back, d, floor, skin)
  })
  const jaw = m.shapes.length
  portrait(m, [1.067, 0.819, 0.124], 3, [0.574, -0.975, 0.207], {
    size: 0.216,
    wig: 0x241911,
    length: 0.61,
    skin,
  })
  const face = m.faces[0]
  const local = new Vector3()
  const tint = m.shapes[jaw].attributes.color
  bind(m.shapes[jaw], face.slot, 15, (x, y, z, i) => {
    local.set(x, y, z).applyMatrix4(face.inverse).divideScalar(face.h)
    const front = smoothstep(local.z, -0.21, 0.34)
    const u = Math.abs(local.x)
    const flush = front * bell(u - 0.39, 0.18) * bell(local.y + 0.245, 0.163)
    const hollow = front * bell(u - 0.244, 0.189) * bell(local.y + 0.054, 0.055)
    const light = 1 - 0.24 * hollow
    tint.setXYZ(
      i,
      tint.getX(i) * light,
      tint.getY(i) * (light - 0.133 * flush),
      tint.getZ(i) * (light - 0.19 * flush)
    )
    return smoothstep(-local.y, 0.425, 0.688) * front
  })
  const cavity = m.oval([0, -0.513, 0.719], [0.166, 0.024, 0.034], 0x210e0c, [], 23)
  cavity.scale(face.h, face.h, face.h).applyMatrix4(face.frame)
  bind(cavity, 14)
  // The low intake precedes the largest heave. Its liquid sound has
  // a separate cue at the instant the stream leaves the mouth.
  face.voice = ['sigh', 7.4, 0.123, period, 0.754, 'groan']
  face.breathAt = heaves[1][0] - 0.36
  face.breathPeriod = period
  assign(m, 0, 0)
  const right = m.place()
  right.material = w.flesh
  attach(
    w,
    right,
    ({ b }) => {
      const t = w.judgement.pose.beat
      const { draw, effort, open } = heaveAt(t, b[13], b[3])
      const breath = pulse(
        t,
        face.breathAt - 0.81,
        face.breathAt,
        face.breathAt + 0.13,
        face.breathAt + 0.52
      )
      for (const brace of arms) brace(b, draw, effort)
      b[2].copy(b[13])
      expression(
        b,
        face,
        Math.min(1, 0.36 * draw + 0.86 * effort),
        -0.36 + 0.29 * draw,
        -0.42 + 0.34 * breath - 0.25 * effort,
        0.43 * draw - 0.59 * effort,
        -0.21 - 0.29 * effort,
        5.9 * open + 0.53 * breath * (1 - open)
      )
      b[15]
        .makeTranslation(0, -0.195 * face.h * open, -0.024 * face.h * open)
        .premultiply(face.frame)
        .premultiply(b[3])
        .multiply(face.inverse)
      b[14]
        .makeScale(1, 1 + 4.9 * open, 1)
        .setPosition(0, face.h * open * (0.513 * 4.9 - 0.107), 0.041 * face.h * open)
        .premultiply(face.frame)
        .premultiply(b[3])
        .multiply(face.inverse)
    },
    { face, u, v }
  )
  return { right, face }
}
