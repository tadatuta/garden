import { nativeTrunk } from '../nativeSpan.js'
import { supporting } from '../cast.js'
import { MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { expression } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model } from '../art.js'
import { heaveAt, heaves, period } from '../cycle.js'
import { terrainY } from '../grove.js'
import { X, Z, base } from '../map.js'
import { sitter } from '../sitter.js'
import { assign, attach, bind, chain, pivot, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

const { smoothstep } = MathUtils
const bell = (x, width) => Math.exp(-((x / width) ** 2))
const ash = color(0x8e8070)
const chalk = color(0xe8daba)
const rawUmber = color(0x846049)
const redOchre = color(0xab684b)
const bodyPigment = color(0)

function paintFlesh(pigment, x, y, z, shadow, light, flush) {
  const stroke = fb(14 * x - 5 * y, 21 * z + 9 * y)
  return pigment
    .lerp(ash, 0.064 + 0.045 * stroke)
    .lerp(rawUmber, shadow)
    .lerp(redOchre, flush)
    .lerp(chalk, light)
    .multiplyScalar(1 + 0.065 * stroke)
}

// The axis of the trunk turns through almost a right angle. At each
// station the first radius points towards the back, the second across
// the shoulders. Roll both axes with the turn of the bowed head.
const stations = [
  [2.37, 1.115, -0.25, 0.211, 0.083, 0, 0, 0, -0.37],
  [2.364, 1.151, -0.251, 0.213, 0.111, -0.002, 0, -0.002, -0.373],
  [2.35, 1.184, -0.253, 0.201, 0.15, -0.005, 0, -0.006, -0.371],
  [2.325, 1.215, -0.256, 0.18, 0.176, -0.008, 0, -0.011, -0.356],
  [2.29, 1.237, -0.259, 0.143, 0.205, -0.012, 0, -0.016, -0.335],
  [2.25, 1.25, -0.262, 0.097, 0.218, -0.017, 0, -0.022, -0.312],
  [2.205, 1.257, -0.267, 0.053, 0.223, -0.022, 0, -0.028, -0.292],
  [2.156, 1.259, -0.273, 0.012, 0.21, -0.026, -0.004, -0.033, -0.27],
  [2.104, 1.255, -0.275, -0.02, 0.2, -0.027, -0.008, -0.037, -0.254],
  [2.03, 1.241, -0.268, -0.045, 0.201, -0.025, -0.024, -0.039, -0.25],
  [1.958, 1.216, -0.257, -0.06, 0.212, -0.023, -0.031, -0.042, -0.251],
  [1.882, 1.191, -0.244, -0.062, 0.228, -0.025, -0.032, -0.043, -0.262],
  [1.785, 1.17, -0.227, -0.065, 0.233, -0.027, -0.035, -0.044, -0.288],
  [1.685, 1.148, -0.208, -0.073, 0.236, -0.03, -0.051, -0.053, -0.314],
  [1.594, 1.122, -0.186, -0.081, 0.244, -0.029, -0.081, -0.064, -0.326],
  [1.535, 1.105, -0.165, -0.087, 0.249, -0.027, -0.113, -0.074, -0.325],
  [1.483, 1.088, -0.14, -0.099, 0.248, -0.022, -0.128, -0.079, -0.319],
  [1.427, 1.066, -0.112, -0.112, 0.23, -0.012, -0.123, -0.075, -0.298],
  [1.343, 1.022, -0.066, -0.11, 0.192, -0.003, -0.104, -0.063, -0.248],
  [1.254, 0.968, -0.014, -0.089, 0.146, 0, -0.076, -0.046, -0.177],
  [1.165, 0.914, 0.038, -0.063, 0.103, 0, -0.046, -0.028, -0.108],
]

const saddle = [
  [2.505, 1.112, -0.25],
  [2.432, 1.043, -0.25],
  [2.36, 1.004, -0.25],
  [2.282, 0.991, -0.25],
  [2.211, 1.004, -0.25],
]

// Keep the cool, broad light on the bent back. The short strokes on
// the compressed underside run across the longer light on the thigh.
function modelBackAndThighs(p, c) {
  const { x, y, z } = p
  if (y < 0.56) return
  const mid = z + 0.25 - 0.146 * (1 - smoothstep(x, 1.32, 1.91))
  const side = Math.abs(mid)
  const dorsal = smoothstep(y, 1.137, 1.335)
  const blade = dorsal * bell(side - 0.169 + 0.3 * (x - 1.58), 0.092) * bell(x - 1.578, 0.172)
  const spine = dorsal * bell(mid, 0.045) * bell(x - 1.853, 0.45)
  const rib = bell(x - 1.77 - 0.45 * (y - 1.02), 0.076) * bell(y - 1.055, 0.141)
  const waist = bell(x - 1.969, 0.138) * bell(y - 1.069, 0.139)
  const hollow = bell(x - 1.443, 0.144) * bell(y - 0.958, 0.17)
  const flank = bell(side - 0.237, 0.084)
  const fold = flank * waist * (0.55 + 0.45 * Math.sin(91 * x - 58 * y))
  const high = bell(x - 2.214, 0.18) * bell(y - 1.37, 0.111) * bell(side - 0.201, 0.121)
  // Leave the entire pad of the helper's hand on its reference plane.
  const palm =
    smoothstep(x, 1.48, 1.594) *
    (1 - smoothstep(x, 1.975, 2.061)) *
    smoothstep(z, -0.362, -0.302) *
    (1 - smoothstep(z, 0.016, 0.103)) *
    dorsal
  p.y += (1 - palm) * (0.022 * blade - 0.011 * spine) - 0.006 * palm
  p.z += mid * (0.039 * blade + 0.071 * rib - 0.041 * waist - 0.021 * fold + 0.038 * high)
  const rear = smoothstep(x, 2.32, 2.534)
  const split = bell(mid, 0.046) * bell(y - 1.13, 0.172) * rear
  const haunch = bell(side - 0.159, 0.118) * bell(y - 1.204, 0.198) * rear
  const turn = bell(y - 1.026 - 0.21 * side, 0.046) * rear
  const outerHip = bell(side - 0.22, 0.12) * bell(y - 1.17, 0.17) * smoothstep(x, 2.39, 2.57)
  // Follow the torsion of the back to the sacrum. Break the
  // underside of the seat into two rolls above the flexed knees.
  const lumbar = bell(side - 0.071, 0.057) * bell(x - 2.12, 0.195) * smoothstep(y, 1.309, 1.446)
  const dimple =
    bell(side - 0.106, 0.041) * bell(x - 2.314 - 0.092 * mid, 0.067) * smoothstep(y, 1.293, 1.407)
  const returnFold =
    bell(y - 0.982 - 0.14 * mid + 0.76 * (side - 0.139) ** 2, 0.036) *
    bell(side - 0.143, 0.087) *
    smoothstep(x, 2.271, 2.482)
  p.y += (1 - palm) * (0.012 * lumbar - 0.01 * dimple)
  p.x -= 0.012 * returnFold
  p.x += 0.035 * haunch - 0.066 * split - 0.009 * turn
  p.y += 0.023 * haunch + 0.013 * outerHip
  const thigh = bell(y - 0.79, 0.226) * smoothstep(y, 0.566, 0.758) * smoothstep(x, 1.913, 2.085)
  const ridge = bell(x - 2.087 - 0.462 * (y - 0.796), 0.07) * thigh
  const outside = bell(side - 0.321, 0.087)
  // The long outer thigh catches the same light as the rounded haunch.
  // Its opposite edge turns into the shadow of the folded trunk.
  const outerThigh = thigh * bell(side - 0.319 - 0.12 * (y - 0.79), 0.084)
  const innerThigh = thigh * bell(side - 0.135, 0.061)
  const undercut = innerThigh * bell(y - 0.959 - 0.23 * (x - 2.15), 0.065)
  const edge =
    bell(y - 0.963 + 0.18 * (x - 2.04), 0.084) * bell(x - 2.154, 0.211) * bell(side - 0.172, 0.111)
  p.z += mid * (0.047 * thigh + 0.031 * ridge + 0.04 * outerThigh - 0.025 * undercut)
  p.x -= 0.012 * ridge
  const shade =
    0.166 * returnFold +
    0.135 * dimple +
    0.149 * spine +
    0.14 * hollow +
    0.113 * waist +
    0.111 * fold +
    0.223 * split +
    0.089 * turn +
    0.111 * bell(side, 0.115) * thigh +
    0.138 * undercut +
    0.083 * edge
  const light =
    0.083 * lumbar +
    0.118 * blade +
    0.067 * rib +
    0.141 * high +
    0.115 * haunch +
    0.177 * ridge * outside +
    0.097 * outerThigh
  const flesh = smoothstep(y, 0.616, 0.92)
  const fade = smoothstep(y, 0.56, 0.67)
  bodyPigment.setRGB(c.x, c.y, c.z)
  paintFlesh(bodyPigment, x, y, z, fade * shade, fade * (light + 0.17 * dorsal), 0.089 * fold * fade)
  const value = 1 + fade * (-0.022 - 0.125 * flesh + 0.179 * dorsal + 0.45 * light - 0.47 * shade)
  c.set(
    bodyPigment.r * value * (1 - 0.033 * flesh),
    bodyPigment.g * value,
    bodyPigment.b * value * (1 + 0.049 * flesh)
  )
}

function torso(m, skin, legs, arms, floor) {
  const back = rings(
    m,
    stations.length,
    24,
    (j, a) => {
      const [x, y, z, dx, dy, dz, tx, ty, tz] = stations[j]
      const s = Math.sin(a),
        c = Math.cos(a)
      return [x + dx * c + tx * s, y + dy * c + ty * s, z + dz * c + tz * s]
    },
    skin
  )
  bind(back, 13, 3, (x) => 1 - smoothstep(x, 1.176, 1.434))
  // The bowed trunk rolls towards the left. Stagger the two sockets
  // along the spine so the upper arms meet the load at the wrists.
  const sockets = [
    [5, 12, 5, 4],
    [14, 15, 5, 4],
  ]
  m.body = { arms }
  return skinCage(
    m,
    nativeTrunk(back, supporting()),
    24,
    0,
    stations.length - 1,
    sockets,
    [...legs, ...arms],
    (p, c, bones) => {
      modelBackAndThighs(p, c)
      // This figure's pelvic pivot is the heave joint.
      for (const bone of bones) if (bone[0] === 1) bone[0] = 13
      // Only the free abdominal wall breathes. Fade out before the ribs,
      // thighs, and the part of the back bearing the helper's palm.
      if (bones.every(([joint, weight]) => joint === 13 || weight === 0)) {
        const belly =
          smoothstep(p.x, 1.57, 1.83) *
          (1 - smoothstep(p.x, 1.93, 2.059)) *
          smoothstep(p.y, 0.85, 0.924) *
          (1 - smoothstep(p.y, 0.956, 1.075)) *
          (1 - smoothstep(Math.abs(p.z + 0.127), 0.078, 0.213))
        if (belly > 0) {
          bones[0] = [13, 1 - belly]
          bones[1] = [18, belly]
        }
      }
      if (p.y < 0.69) {
        const level = floor(p.x, p.z)
        const gap = p.y - level
        if (gap < 0.004) p.y = level + 0.004 * Math.exp((gap - 0.004) / 0.004)
      }
    }
  )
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

function kneel(m, limb, d, floor, skin) {
  const z = -0.25 + d * 0.187
  const x = 2.056 - d * 0.056
  const knee = floor(x, z)
  const shin = (a, h, b, r, w) => [a, floor(a, b) + h, b, r, w]
  const leg = limb(
    m,
    [
      [2.317, 1.013, z, 0.18, 0.169],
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
      const outer = smoothstep(d * (b - z), -0.029, 0.102)
      const strip = outer * bell(a - x - 0.18 - 0.276 * (y - 0.68), 0.12) * bell(y - 0.62, 0.36)
      const ankle = bell(a - x - 0.732, 0.065) * outer
      return paintFlesh(
        color(skin),
        a,
        y,
        b,
        0.22 * shadow,
        0.36 * strip,
        0.24 * flush + 0.1 * ankle
      ).multiplyScalar(0.91 + 0.102 * smoothstep(y, 0.41, 1.17) - 0.13 * shadow)
    }
  )
  // Shorten the inner arc where the thigh folds against the belly.
  const p = leg.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    p.setY(i, y - 0.137 * smoothstep(y, 0.76, 1.099) * (1 - smoothstep(p.getX(i), 2.101, 2.33)))
  }
  bind(leg, 0, 13, (_, y) => smoothstep(y, 0.69, 1.125))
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
  return { g: leg, n: 21, cut: 0, side: -d, curve: saddle }
}

function support(m, limb, d, floor, skin) {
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
      [1.519, 0.965, shoulder[2] + (d < 0 ? -0.14 : 0.065), 0.101, 0.094],
      [1.623, 0.805, elbow[2] + (d < 0 ? -0.049 : -0.026), 0.079, 0.07],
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
      const ridge = bell(a - x + 0.027 * (y - 0.31), 0.051) * bell(y - 0.38, 0.21)
      const outside = smoothstep(d * (b - elbow[2]), -0.032, 0.085)
      return paintFlesh(color(skin), a, y, b, 0.36 * shadow, 0.34 * ridge * outside, 0.22 * fold)
    }
  )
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
    (a, y, b) => {
      const cord = bell(d * (b - z) - 0.019, 0.026) * smoothstep(y, 0.04, 0.07)
      const heel = bell(a - x - 0.017, 0.044) * (1 - smoothstep(y, 0.024, 0.061))
      return paintFlesh(color(skin), a, y, b, 0.26 * heel, 0.3 * cord, 0.16 * heel)
    }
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
      (a, y, b) => {
        const knuckle = bell(a - x - 0.118, 0.028) * smoothstep(y, 0.026, 0.048)
        const tip = bell(a - x - reach, 0.019)
        return paintFlesh(color(0xe4b78a), a, y, b, 0.084 * tip, 0.22 * knuckle, 0.15 * tip)
      },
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
  function brace(b, draw, effort) {
    const load = effort - 0.58 * draw
    pivot(b[slot], b[0], elbow, 0, 0, 0, 0.057 * load, -0.039 * load, d * 0.031 * load)
  }
  return { g: arm, n: 21, cut: 6, port: d < 0 ? 0 : 1, shoulder, brace }
}

export function gluttony(w, u, v, { limb, skin }) {
  const m = new Model(w, u, v, 'У края ямы · чревоугодие')
  const cx = X(u),
    cz = Z(v),
    h = base(u, v)
  const floor = (x, z) => terrainY(w.ground, cx + x, cz + z) - h
  const legs = [-1, 1].map((d) => kneel(m, limb, d, floor, skin))
  const arms = [-1, 1].map((d) => support(m, limb, d, floor, skin))
  torso(m, skin, legs, arms, floor)
  const jaw = m.shapes.length
  sitter(
    m,
    [1.067, 0.819, 0.124],
    3,
    [0.574, -0.975, 0.207],
    {
      size: 0.216,
      wig: 0x241911,
      length: 0.61,
      skin,
    },
    { tension: 1, lean: 0.27, flush: 0.76 }
  )
  const face = m.faces[0]
  const local = new Vector3()
  const paint = color(0)
  const cranium = m.shapes[jaw]
  const { position, color: tint } = cranium.attributes
  bind(cranium, face.slot, 15, (x, y, z, i) => {
    local.set(x, y, z).applyMatrix4(face.inverse).divideScalar(face.h)
    const front = smoothstep(local.z, -0.21, 0.34)
    const u = Math.abs(local.x)
    const flush = front * bell(u - 0.39, 0.18) * bell(local.y + 0.245, 0.163)
    const hollow = front * bell(u - 0.244, 0.189) * bell(local.y + 0.054, 0.055)
    const brow = front * bell(u - 0.27, 0.19) * bell(local.y - 0.18, 0.105)
    const cheek = front * bell(u - 0.39, 0.127) * bell(local.y + 0.126, 0.061)
    const lit = 0.62 + 0.38 * smoothstep(local.x, -0.17, 0.39)
    const jawWeight = smoothstep(-local.y, 0.425, 0.688) * front
    paint.fromBufferAttribute(tint, i)
    paintFlesh(paint, x, y, z, 0.42 * hollow, lit * (0.29 * brow + 0.34 * cheek), 0.19 * flush)
    tint.setXYZ(i, paint.r, paint.g, paint.b)
    // The cheek turns separately above the mouth while the lips stay
    // on the frame used to locate the falling stream.
    const relief = 0.018 * cheek * smoothstep(local.y, -0.31, -0.22)
    if (relief > 0) {
      local.z += relief
      local.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, local.x, local.y, local.z)
    }
    return jawWeight
  })
  cranium.computeVertexNormals()
  const cavity = m.oval([0, -0.513, 0.719], [0.166, 0.024, 0.034], 0x210e0c, [], 23)
  cavity.scale(face.h, face.h, face.h).applyMatrix4(face.frame)
  bind(cavity, 14)
  // The low intake precedes the largest heave. Its liquid sound has
  // a separate cue at the instant the stream leaves the mouth.
  face.voice = ['sigh', 7.4, 0.128, period, 0.703, 'groan']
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
      const strain = open * effort
      for (const { brace } of arms) brace(b, draw, effort)
      b[2].copy(b[13])
      b[18]
        .makeTranslation(
          0.011 * effort,
          0.031 * effort - 0.017 * draw - 0.006 * breath + 0.006 * strain * Math.sin(17.1 * t),
          0
        )
        .premultiply(b[13])
      expression(
        b,
        face,
        Math.min(1, 0.36 * draw + 0.86 * effort),
        -0.36 + 0.29 * draw,
        -0.42 + 0.34 * breath - 0.25 * effort - 0.11 * strain,
        0.43 * draw - 0.59 * effort + 0.19 * open * draw,
        -0.21 - 0.29 * effort,
        5.9 * open + 0.53 * breath * (1 - open),
        0.16 * strain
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
