import { supporting } from '../cast.js'
import { nativePalm } from '../nativeHand.js'
import { deferSpan,tubeDigit } from '../nativeSpan.js'
import { MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { sitter } from '../sitter.js'
import { expression } from '../acting.js'
import { assign, bind, pivot, pulse } from '../rig.js'
import { rings, join, sweep, blend } from '../sculpt.js'
import { period } from '../cycle.js'

const { smoothstep } = MathUtils
const bell = (x, w) => Math.exp(-((x / w) ** 2))
const ochre = color(0xb36543)
const umber = color(0x785544)
const ground = color(0xa78a70)
const ivory = color(0xffe5b6)
// Long strokes in the figure's own frame, so that the pigment travels
// with the skin. Leave the blue cast to the translucent shell.
function glaze(base, x, y, z, flush, shadow, light) {
  const underpaint = fb(4 * x - 2 * y + 3 * z, 3 * y + 2 * z)
  const stroke = fb(19 * x + 7 * y - 13 * z, 2 * y + 4 * z)
  return base
    .lerp(ground, 0.055 + 0.047 * underpaint)
    .lerp(ochre, flush)
    .lerp(umber, shadow)
    .lerp(ivory, light)
    .multiplyScalar(1 + 0.044 * stroke + 0.052 * underpaint)
}
const neck = [0.318, 4.277, 0.667]
const hands = [
  {
    d: -1,
    shoulder: [-0.116, 4.131, 0.547],
    elbow: [-0.706, 4.265, 0.668],
    wrist: [-0.882, 4.787, 0.846],
    arm: 16,
    palm: 17,
    tips: 18,
  },
  {
    d: 1,
    shoulder: [0.43, 4.031, 0.494],
    elbow: [0.96, 4.209, 0.434],
    wrist: [1.16, 4.914, 0.485],
    arm: 13,
    palm: 19,
    tips: 20,
  },
]

// The pelvis turns almost in profile as it squeezes through the lip.
// The upper ribs turn back towards us, the left shoulder a little higher.
function trunk(m, skin) {
  const stations = [
    [-0.18, 3.048, 0.064, 0.021, 0.026, 0.76],
    [-0.179, 3.112, 0.068, 0.246, 0.169, 0.71],
    [-0.174, 3.26, 0.104, 0.327, 0.247, 0.65],
    [-0.143, 3.454, 0.164, 0.293, 0.205, 0.53],
    [-0.044, 3.657, 0.281, 0.227, 0.191, 0.37],
    [0.053, 3.838, 0.393, 0.265, 0.201, 0.27],
    [0.093, 3.933, 0.458, 0.31, 0.211, 0.22],
    [0.147, 4.035, 0.501, 0.343, 0.215, 0.18],
    [0.171, 4.124, 0.531, 0.37, 0.208, 0.16],
    [0.204, 4.186, 0.571, 0.353, 0.17, 0.15],
    [0.263, 4.226, 0.609, 0.176, 0.135, 0.15],
    [0.318, 4.302, 0.652, 0.116, 0.113, 0.18],
    [0.357, 4.399, 0.69, 0.118, 0.106, 0.24],
  ]
  const rows = stations.flatMap((p, i) => {
    const a = stations[i - 1] || p,
      b = stations[i + 1] || p
    return [0, 0.25, 0.5, 0.75].map((t) =>
      p.map((v, k) => v + 0.5 * ((a[k] - v) * (1 - t) ** 2 + (b[k] - v) * t * t))
    )
  })
  const sides = m.world?.cpu ? 40 : 56
  const tones = []
  const torso = rings(
    m,
    rows.length,
    sides,
    (j, a) => {
      const [x, y, z, w, h, turn] = rows[j]
      const u = Math.sin(a) * w,
        q = Math.abs(u),
        f = Math.cos(a)
      // The lit shoulder opens towards the viewer while the other recedes.
      const ribsY = y + 0.16 * u
      const chest = bell(q - 0.145, 0.118) * bell(ribsY - 4.006 - 0.18 * (q - 0.14), 0.096)
      const underarm = bell(q - 0.265, 0.068) * bell(ribsY - 4.024, 0.061)
      const fold = bell(q - 0.151, 0.115) * bell(ribsY - 3.927 - 0.57 * (q - 0.13) ** 2, 0.035)
      const notch = bell(q, 0.039) * bell(y - 4.097, 0.161)
      const collar = bell(ribsY - 4.112 - 0.25 * q, 0.028) * bell(q - 0.154, 0.124)
      const rib = bell(ribsY - 3.894 + 0.41 * q, 0.056) * bell(q - 0.142, 0.116)
      const tendon = bell(q - 0.046 - 0.32 * (y - 4.242), 0.022) * bell(y - 4.282, 0.098)
      const flank = bell(q - 0.163 + 0.19 * (y - 3.65), 0.084) * bell(y - 3.688, 0.231)
      const hollow = bell(u + 0.009, 0.026) * bell(y - 3.559, 0.023)
      // The raised arms pull the shoulder blades outwards. Continue
      // their inner edges down into the two long planes beside the spine.
      const blade = bell(q - 0.164 - 0.33 * (y - 4), 0.097) * bell(ribsY - 4.027, 0.147)
      const ridge = bell(q - 0.177, 0.127) * bell(ribsY - 4.008 - 0.43 * q, 0.047)
      const lumbar = bell(q - 0.074 + 0.044 * (y - 3.67), 0.067) * bell(y - 3.666, 0.325)
      const spine = bell(u + 0.021 * (y - 3.76), 0.037) * bell(y - 3.87, 0.447)
      // Below the waist, turn both masses with the pelvis. The near
      // thigh hangs a little lower than the far one.
      const seatY = y - 3.245 - 0.164 * u
      const seat = bell(q - 0.14, 0.116) * bell(seatY, 0.145)
      const cleft = bell(q, 0.037) * bell(seatY, 0.119)
      const crease = bell(seatY + 0.106 - 0.92 * (q - 0.106) ** 2, 0.031) * bell(q - 0.14, 0.092)
      const groin = bell(y - 3.297 - 0.63 * q + 0.097 * u, 0.034) * bell(q - 0.145, 0.082)
      const crest = bell(y - 3.512 + 0.12 * q + 0.146 * u, 0.043) * bell(q - 0.193, 0.078)
      const abdomen = bell(y - 3.475, 0.142) * bell(u, 0.118)
      const rear = Math.max(0, -f)
      const front = Math.max(0, f)
      const relief =
        f > 0
          ? 0.042 * chest -
            0.008 * fold -
            0.012 * underarm -
            0.018 * notch +
            0.017 * collar +
            0.012 * rib +
            0.011 * tendon +
            0.012 * flank -
            0.016 * hollow +
            0.011 * abdomen +
            0.008 * crest -
            0.011 * groin
          : 0.029 * blade +
            0.012 * ridge +
            0.017 * lumbar -
            0.013 * spine +
            0.046 * seat -
            0.021 * cleft -
            0.008 * crease
      const lit = 1 - 0.62 * smoothstep(u, -0.146, 0.221)
      const shadow =
        front * (0.159 * groin + 0.16 * fold + 0.19 * notch + 0.31 * hollow + 0.14 * flank * (1 - lit)) +
        rear * (0.14 * crease + 0.12 + 0.15 * spine + 0.22 * cleft) +
        0.18 * underarm +
        0.19 * bell(y - 4.242, 0.069) +
        0.11 * (1 - lit)
      const light =
        front *
          lit *
          (0.143 * crest +
            0.114 * abdomen +
            0.35 * chest +
            0.38 * collar +
            0.22 * rib +
            0.18 * tendon +
            0.11 * flank) +
        rear * (0.2 * blade + 0.24 * ridge + 0.16 * seat + 0.14 * lumbar)
      const v = (h + relief) * f
      const px = x + u * Math.cos(turn) + v * Math.sin(turn)
      const py = y - 0.16 * u * smoothstep(y, 3.75, 4.06)
      const pz = z + v * Math.cos(turn) - u * Math.sin(turn)
      tones.push(
        glaze(color(skin), px, py, pz, 0.09 * (chest + seat), shadow, light).multiplyScalar(
          1 - 0.11 * shadow
        )
      )
      return [px, py, pz]
    },
    (x, y, z, i) => tones[i]
  )
  deferSpan(torso,supporting(),4,sides)
  bind(torso, 0, 2, (_, y) => smoothstep(y, 3.37, 4.018))
  for (const { shoulder } of hands) join(torso, shoulder, [0.19, 0.18, 0.17])
  join(torso, [-0.149, 3.233, 0.095], [0.566, 0.428, 0.478])
}

function reach(m, limb, skin, { d, shoulder: a, elbow: b, wrist: c, arm, palm, tips }) {
  const fore = limb(
    m,
    [
      [...blend(a, b, -0.13), 0.029],
      [...a, 0.129, 0.122],
      [...blend(a, b, 0.16), 0.126, 0.126],
      [...blend(a, b, 0.31), 0.112, 0.111],
      [...blend(a, b, 0.48), 0.099, 0.104],
      [...blend(a, b, 0.76), 0.079],
      [...blend(a, b, 0.92), 0.073, 0.079],
      [...b, 0.078, 0.086],
      [...blend(b, c, 0.12), 0.086],
      [...blend(b, c, 0.28), 0.094, 0.084],
      [...blend(b, c, 0.63), 0.065, 0.061],
      [...blend(b, c, 0.9), 0.049, 0.042],
      [...c, 0.053, 0.042],
      [...blend(b, c, 1.046), 0.033],
    ],
    (x, y, z) => {
      const elbow = bell(Math.hypot(x - b[0], y - b[1], z - b[2]), 0.138)
      const crease = elbow * smoothstep(d * (b[0] - x) + y - b[1], 0.013, 0.094)
      const wrist = bell(y - c[1] + 0.055, 0.036)
      const front = smoothstep(z - b[2] + 0.145 * (1 - d), -0.044, 0.151)
      const cap = bell(d * (x - a[0]) - 0.062, 0.177) * bell(y - a[1] - 0.067, 0.091)
      const centerY = a[1] + (b[1] - a[1]) * ((x - a[0]) / (b[0] - a[0]))
      const hollow = bell(x - (0.66 * a[0] + 0.34 * b[0]), 0.139) * bell(y - centerY + 0.067, 0.058)
      const along = (y - b[1]) / (c[1] - b[1])
      const tendonX = b[0] + along * (c[0] - b[0]) - d * 0.025
      const tendon = bell(x - tendonX, 0.026) * bell(along - 0.75, 0.23)
      return glaze(
        color(skin),
        x,
        y,
        z,
        0.21 * elbow + 0.096 * wrist,
        0.27 * crease + 0.18 * hollow + 0.093 * (1 - front),
        front * (cap * (d < 0 ? 0.4 : 0.23) + 0.22 * tendon)
      )
    }
  )
  join(fore, a, [0.19, 0.18, 0.17])
  deferSpan(fore,supporting(),0,21,0,39,21)
  bind(fore, arm, palm, (_, y) => smoothstep(y, c[1] - 0.065, c[1] + 0.034))
  const { position, joints } = fore.attributes
  for (let i = 0; i < position.count; i++) {
    const out = d * (position.getX(i) - a[0])
    // Keep the buried end of the deltoid with the chest through the reach.
    if (out < 0.094) joints.setXYZ(i, 2, arm, Math.round(255 * smoothstep(out, -0.061, 0.094)))
  }

  // Fingertips curl back inside the narrowing wall. The near hand opens
  // towards the other captive while the far thumb folds across its palm.
  const first = m.shapes.length
  const p = (u, v, h) => [c[0] + d * (u - 0.19 * v), c[1] + v, c[2] + h - 0.073 * v]
  const palmGlaze = (x, y, z) => {
    const v = y - c[1]
    const u = d * (x - c[0]) + 0.19 * v
    const pad = bell(u + 0.049, 0.05) * bell(v - 0.064, 0.066)
    const crease =
      bell(v - 0.099 + 0.48 * u, 0.023) * bell(u + 0.01, 0.059) * smoothstep(z - c[2], 0, 0.025)
    return glaze(color(skin), x, y, z, 0.15 * pad, 0.27 * crease, 0.21 * pad)
  }
  sweep(
    m,
    [
      [...p(0, -0.025, 0), 0.042, 0.034],
      [...p(0, 0.038, 0), 0.057, 0.039],
      [...p(0, 0.095, 0), 0.076, 0.036],
      [...p(0, 0.142, 0.005), 0.081, 0.029],
      [...p(0, 0.16, 0.009), 0.071, 0.018],
      [...p(0, 0.166, 0.01), 0.045, 0.005],
    ],
    palmGlaze,
    18
  )
  m.curl(
    [
      p(-0.026, 0.037, 0.012),
      p(-0.073, 0.081, 0.031),
      p(-0.108, 0.118, 0.054),
      p(-0.116, 0.16, 0.07),
      p(-0.113, 0.17, 0.066),
    ],
    [0.032, 0.026, 0.019, 0.016, 0.003],
    palmGlaze,
    16,
    9
  )
  nativePalm(m.shapes[first],supporting(),18,d)
  tubeDigit(m.shapes[first+1],supporting(),0)
  assign(m, first, palm)
  for (const [i, length] of [0.146, 0.17, 0.153, 0.113].entries()) {
    const u = (i - 1.5) * 0.038
    const curl = 0.035 + 0.013 * i + (d > 0 ? 0.017 : 0)
    const y = 0.145 + length
    const end = p(u * 1.56, y, curl + 0.012)
    const digit = m.curl(
      [
        p(u, 0.133, 0.005),
        p(u * 1.19, 0.179, 0.018),
        p(u * 1.46, y - 0.052, curl * 0.5),
        p(u * 1.6, y - 0.014, curl),
        end,
      ],
      [0.021, 0.017, 0.016, 0.013, 0.003],
      (x, height, z) => {
        const v = height - c[1]
        const middle = bell(v - 0.196, 0.021)
        const tip = bell(v - y + 0.015, 0.025)
        const light = 1 - smoothstep(z - end[2], -0.024, 0.002)
        return glaze(
          color(skin),
          x,
          height,
          z,
          0.24 * tip,
          0.16 * middle,
          light * (0.18 * middle + 0.2 * tip)
        )
      },
      15,
      9
    )
    tubeDigit(digit,supporting(),i+1)
    bind(digit, palm, tips, (_, y) => smoothstep(y - c[1], 0.154, 0.219))
  }
}

// Medial distance, half width, reach, flexion of the distal joint.
// Paint the nail and its narrow rim directly across the dorsal arc.
const digits = [
  [0.078, 0.031, 0.172, 0.016],
  [0.022, 0.0225, 0.166, 0.023],
  [-0.022, 0.0205, 0.153, 0.025],
  [-0.062, 0.018, 0.142, 0.023],
  [-0.097, 0.0155, 0.123, 0.019],
]
function toes(m, d, x, dy, z) {
  const sides = m.world.cpu ? 12 : 20
  for (const [medial, width, tip, curl] of digits) {
    const bend = curl * (d < 0 ? 0.87 : 1.22)
    const profile = [
      [0, 0.38],
      [0.21, 1.1],
      [0.43, 1.04],
      [0.55, 0.92],
      [0.64, 0.99],
      [0.72, 0.94],
      [0.81, 0.94],
      [0.88, 0.87],
      [0.945, 0.68],
      [0.986, 0.38],
      [1, 0],
    ]
    const root = 0.047 - 0.068 * medial
    const base = z + 0.064 + medial * d
    const paint = color(0)
    rings(
      m,
      profile.length,
      sides,
      (j, theta) => {
        const [t, r] = profile[j]
        const h = -Math.sin(theta)
        const pad = Math.max(0, -h) * bell(t - 0.81, 0.124)
        const height = width * r * (0.94 + 0.18 * pad)
        return [
          x + root + (tip - root) * t + h * height * (0.66 - 0.41 * t),
          dy +
            1.059 -
            0.055 * t -
            bend * smoothstep(t, 0.52, 1) +
            0.005 * bell(t - 0.51, 0.16) +
            h * height,
          base +
            0.009 * (t - 0.46) +
            d * medial * (0.066 * t - 0.26 * (1 - smoothstep(t, 0, 0.48))) +
            width * r * Math.cos(theta),
        ]
      },
      (_, __, ___, i) => {
        const t = profile[Math.floor(i / sides)][0]
        const h = -Math.sin((2 * Math.PI * (i % sides)) / sides)
        const nail = bell(t - 0.818, 0.123) * smoothstep(h, 0.59, 0.86)
        const fold = bell(t - 0.565, 0.049) * smoothstep(h, 0, 1)
        return paint
          .copy(ochre)
          .lerp(ground, 0.4)
          .lerp(ivory, 0.37 + 0.08 * h)
          .lerp(umber, 0.52 * fold + 0.42 * bell(t - 0.64, 0.049))
          .lerp(ivory, 0.96 * nail)
      }
    )
  }
}
function legs(m, limb) {
  for (const d of [-1, 1]) {
    const x = d * 0.118,
      z = 0.068 - d * 0.146,
      dy = d * 0.041
    const first = m.shapes.length
    const g = limb(m, [
      [x - 0.153, 3.532, z, 0.139, 0.162],
      [x - 0.166, 3.365, z, 0.207, 0.199],
      [x - 0.116, 3.14, z, 0.221, 0.215],
      [x - 0.013, 2.839, z, 0.192, 0.189],
      [x + 0.131, 2.565, z, 0.142, 0.147],
      [x + 0.195, 2.431 + dy, z, 0.133, 0.132],
      [x + 0.206, 2.365 + dy, z, 0.127, 0.125],
      [x + 0.176, 2.286 + dy, z, 0.114, 0.112],
      [x + 0.094, 2.091 + dy, z, 0.131, 0.133],
      [x + 0.041, 1.936 + dy, z, 0.124, 0.127],
      [x - 0.023, 1.723 + dy, z, 0.094, 0.086],
      [x - 0.103, 1.473 + dy, z, 0.069, 0.066],
      [x - 0.137, 1.35 + dy, z, 0.074, 0.068],
      [x - 0.143, 1.282 + dy, z, 0.08, 0.07],
      [x - 0.121, 1.215 + dy, z, 0.087, 0.077],
      [x - 0.081, 1.166 + dy, z, 0.078, 0.078],
      [x - 0.03, 1.127 + dy, z, 0.07, 0.093],
      [x + 0.019, 1.087 + dy, z, 0.071, 0.113],
      [x + 0.056, 1.055 + dy, z, 0.06, 0.118],
      [x + 0.082, 1.036 + dy, z, 0.042, 0.107],
      [x + 0.098, 1.024 + dy, z, 0.021, 0.078],
      [x + 0.107, 1.016 + dy, z, 0.001, 0.001],
    ])
    deferSpan(g,supporting(),2,21,0,39,18)
    toes(m, d, x, dy, z)
    for (const part of m.shapes.slice(first))
      bind(part, 0, d < 0 ? 14 : 15, (_, y) => 1 - smoothstep(y, 2.27, 2.49))
    const c = g.attributes.color,
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      // Curve the foot across the leg after the sweep. Parallel transport
      // through a sideways bend would turn the ball away from the toes.
      const h = p.getY(i) - dy
      const along = (p.getX(i) - x) * 0.78 - (h - 1.1) * 0.62
      const lateral = -0.086 * (1 - smoothstep(h, 1.53, 2.33)) + 0.155 * smoothstep(along, -0.188, 0.101)
      p.setZ(i, p.getZ(i) + lateral)
      const shade = 0.98 - 0.128 * Math.exp(-((p.getY(i) - 2.347) ** 2) / 0.018)
      c.setXYZ(i, c.getX(i) * shade, c.getY(i) * shade, c.getZ(i) * shade)
    }
  }
}
// Model the patella, the front edge of the tibia and both calf bellies
// directly in the continuous leg surface. Keep the water contacts in place.
function fallingLegs(m, limb) {
  const first = m.shapes.length
  const pigment = color(0)
  legs(m, limb)
  for (const g of m.shapes.slice(first)) {
    const { position: p, color: c, joints } = g.attributes
    const d = joints.getY(0) === 14 ? -1 : 1
    const baseX = d * 0.118,
      baseZ = 0.068 - d * 0.146
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - baseX,
        y = p.getY(i) - 0.041 * d,
        z = p.getZ(i) - baseZ
      // Follow the oblique shin. Positive medial points towards the
      // other leg on both sides, independent of the bend of the knee.
      const sag = x - 0.34 * (y - 1.78)
      const medial = d * (z + 0.087 * (1 - smoothstep(y, 1.47, 2.37)))
      const front = smoothstep(sag, 0.005, 0.084)
      const back = 1 - smoothstep(sag, -0.067, 0.008)
      const knee = bell(y - 2.402, 0.084) * bell(z, 0.077) * smoothstep(x, 0.21, 0.308)
      const hollow = bell(y - 2.334 + 0.14 * medial, 0.054) * back
      const shin = bell(y - 1.91, 0.34) * bell(medial - 0.014, 0.043) * front
      const shinShade = bell(y - 1.91, 0.39) * bell(medial - 0.079, 0.041) * front
      const calf =
        back *
        (bell(medial - 0.061, 0.075) * bell(y - 2.012, 0.184) +
          0.81 * bell(medial + 0.064, 0.082) * bell(y - 2.091, 0.149))
      const heelCord = back * bell(y - 1.521, 0.149) * bell(medial, 0.039)
      const thigh = bell(y - 2.861, 0.27) * bell(z + d * (0.064 - 0.11 * (y - 2.8)), 0.101)
      const inner = bell(y - 2.542, 0.115) * bell(medial - 0.097, 0.057) * smoothstep(x, 0.126, 0.24)
      const ankle = bell(y - 1.338 - 0.19 * medial, 0.043) * bell(x + 0.133, 0.041)
      const instep = bell(y - 1.119, 0.133) * bell(z - 0.042, 0.103) * smoothstep(x, -0.092, 0.134)
      const sculpt = smoothstep(y, 1.208, 1.277) * (1 - smoothstep(y, 2.99, 3.17))
      const arch = bell(y - 1.134, 0.078) * bell(x + 0.098, 0.066) * smoothstep(medial, 0.011, 0.096)
      const heel = bell(y - 1.244, 0.059) * bell(x + 0.206, 0.047)
      const cords =
        instep *
        (bell(z - 0.082 + 0.58 * (y - 1.09), 0.015) + 0.65 * bell(z - 0.025 + 0.58 * (y - 1.09), 0.012))
      const depth =
        0.021 * knee +
        0.018 * shin -
        0.007 * shinShade -
        0.024 * calf +
        0.009 * hollow -
        0.01 * heelCord +
        0.012 * thigh +
        0.009 * inner
      const width = 0.012 * ankle + 0.009 * calf - 0.006 * hollow
      p.setX(i, p.getX(i) + sculpt * depth + 0.019 * arch + 0.005 * cords)
      p.setZ(i, p.getZ(i) + d * sculpt * (0.011 * inner + width * Math.tanh(23 * medial)))
      // Tuck the two exposed rims inside the rotating pelvic section.
      // The taper ends above the knees, retaining both water contacts.
      const hip = smoothstep(p.getY(i), 3.004, 3.54)
      p.setX(i, p.getX(i) * (1 - hip * 0.93) - 0.122 * hip)
      p.setZ(i, p.getZ(i) * (1 - hip * 0.93) + 0.164 * hip)
      const warm = 0.23 * heel + 0.19 * knee + 0.19 * ankle + 0.12 * bell(y - 1.069, 0.112)
      const shadow =
        0.34 * arch +
        0.22 * hollow +
        0.17 * calf +
        0.13 * shinShade +
        0.21 * bell(y - 3.16, 0.106) +
        0.19 * smoothstep(medial, 0.052, 0.139) * smoothstep(y, 2.22, 2.75) +
        0.15 * smoothstep(medial, -0.018, 0.075) * bell(y - 2.74, 0.45)
      const light =
        0.34 * shin +
        0.22 * knee +
        0.29 * thigh +
        0.18 * inner +
        0.13 * heelCord +
        0.21 * instep +
        0.27 * cords
      pigment.fromBufferAttribute(c, i)
      glaze(pigment, p.getX(i), p.getY(i), p.getZ(i), warm, shadow, light).multiplyScalar(
        (d < 0 ? 1.018 : 0.81) + 0.124 * light - 0.1 * shadow
      )
      c.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    g.computeVertexNormals()
    join(g, [-0.149, 3.233, 0.095], [0.566, 0.428, 0.478])
  }
}

export function lower(m, { limb, skin }) {
  trunk(m, skin)
  for (const hand of hands) reach(m, limb, skin, hand)
  fallingLegs(m, limb)
  const head = m.shapes.length
  sitter(
    m,
    [0.423, 4.478, 0.749],
    1,
    [0.231, -0.354, -0.36],
    {
      size: 0.279,
      skin: 0xe6bf90,
      wig: 0x2a1f18,
      length: 0.81,
    },
    { tension: 0.94, lean: 0.51, flush: 0.55 }
  )
  const face = m.faces[0]
  face.voice = ['groan', 9.2, 0.151, period, 0.81, 'sigh']
  face.breathAt = 13.29
  face.breathPeriod = period

  // Most of the face is lost to the blue. Keep the small brow and
  // cheekbone lights on the turning plane above the hollow cheek.
  const v = new Vector3()
  const pigment = color(0)
  const cranium = m.shapes[head]
  for (const g of m.shapes.slice(head)) {
    const { position: p, color: c } = g.attributes
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = v
      const u = Math.abs(x)
      const front = smoothstep(z, 0.15, 0.57)
      const hollow = bell(u - 0.411, 0.147) * bell(y + 0.341, 0.14) * front
      const malar = bell(u - 0.395, 0.148) * bell(y + 0.138 - 0.19 * (u - 0.34), 0.091) * front
      const socket = bell(y + 0.062, 0.06) * bell(u - 0.27, 0.181) * front
      const chin = smoothstep(-y, 0.551, 0.967)
      v.x += 0.027 * chin - 0.031 * hollow * Math.sign(x)
      v.y -= 0.047 * chin
      v.z -= 0.029 * hollow
      if (g === cranium) v.z += 0.013 * malar
      v.multiplyScalar(face.h).applyMatrix4(face.frame)
      p.setXYZ(i, v.x, v.y, v.z)
      pigment.fromBufferAttribute(c, i)
      if (g === cranium) {
        const brow = bell(y - 0.16, 0.114) * bell(x + 0.078, 0.287) * front
        const nose = bell(x + 0.022, 0.08) * bell(y + 0.151, 0.167) * front
        const light = 1 - 0.71 * smoothstep(x, -0.062, 0.44)
        glaze(
          pigment,
          v.x,
          v.y,
          v.z,
          0.068 * malar,
          0.26 * hollow + 0.21 * socket,
          light * (0.32 * brow + 0.27 * nose + 0.22 * malar)
        )
      }
      pigment.multiplyScalar(1 - 0.091 * hollow - 0.104 * socket)
      c.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
  }
  cranium.computeVertexNormals()

  function animate({ b }, { t, reach, release, slip, gather, shiver }) {
    const draw = pulse(t, 11.73, face.breathAt, 13.45, 14.92)
    const inhale = 0.56 * pulse(t, 4.63, 6.07, 6.33, 8.27) + draw
    const voice = pulse(t, face.breathAt - 0.29, face.breathAt + 0.33, face.breathAt + 0.64, 14.85)
    const clutch = pulse(t, 11.18, 12.15, 12.64, 13.36)
    const wince = pulse(t, 13.92, 14.57, 14.91, 15.68)
    const shut = pulse(t, 6.64, 6.72, 6.78, 6.94) + pulse(t, 12.51, 12.59, 12.64, 12.83)
    pivot(
      b[2],
      b[0],
      [-0.044, 3.657, 0.281],
      -0.038 * inhale + 0.031 * wince,
      0.019 * shiver - 0.024 * clutch,
      0.023 * inhale - 0.022 * voice,
      0,
      0.025 * inhale,
      0.027 * inhale
    )
    b[face.slot].premultiply(b[2])
    for (const { d, wrist, arm, palm, tips } of hands) {
      const grasp = pulse(t, 9.51 + 0.28 * d, 11.75 + 0.11 * d, 12.24, 13.59) + 0.53 * gather
      const curl = pulse(t, 9.78 + 0.28 * d, 11.91 + 0.11 * d, 12.37, 13.59)
      const falter = wince * Math.sin(11.7 * (t - 14.3) + 0.77 * d)
      b[arm].premultiply(b[2])
      pivot(b[palm], b[arm], wrist, 0.14 * draw - 0.15 * grasp, 0.097 * d * grasp, -d * 0.093 * release)
      pivot(
        b[tips],
        b[palm],
        [wrist[0] - 0.033 * d, wrist[1] + 0.173, wrist[2]],
        0.49 * curl + 0.23 * gather + 0.058 * shiver + 0.035 * falter
      )
    }
    expression(
      b,
      face,
      Math.max(shut, 0.526 * release + 0.15 * wince),
      0.17 - 0.81 * reach + 0.29 * slip,
      0.68 - 0.97 * release - 0.52 * slip,
      -0.9 + 0.53 * reach + 0.43 * voice,
      -0.48 - 0.23 * wince,
      0.55 + 0.26 * slip + 0.79 * voice - 0.31 * clutch,
      0.24 * clutch + 0.18 * wince,
      -0.23 * clutch + 0.29 * voice
    )
  }
  return { neck, animate }
}
