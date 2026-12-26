import { MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { portrait } from '../portrait.js'
import { expression } from '../acting.js'
import { assign, bind, pivot, pulse } from '../rig.js'
import { rings, join, sweep, blend } from '../sculpt.js'
import { period } from '../cycle.js'

const { smoothstep } = MathUtils
const bell = (x, w) => Math.exp(-((x / w) ** 2))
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
  const sides = 48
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
      const chest = bell(q - 0.148, 0.107) * bell(y - 4.004, 0.084)
      const notch = bell(q, 0.039) * bell(y - 4.097, 0.161)
      const collar = bell(y - 4.112 - 0.25 * q, 0.023) * bell(q - 0.154, 0.124)
      const rib = bell(y - 3.894 + 0.41 * q, 0.037) * bell(q - 0.116, 0.107)
      const hollow = bell(u + 0.009, 0.026) * bell(y - 3.559, 0.023)
      const blade = bell(q - 0.148, 0.103) * bell(y - 4.023, 0.161)
      const relief =
        f > 0
          ? 0.033 * chest - 0.018 * notch + 0.017 * collar + 0.012 * rib - 0.016 * hollow
          : 0.024 * blade - 0.016 * bell(u, 0.038)
      tones.push(
        1 +
          (f > 0
            ? f * (0.075 * chest + 0.11 * collar - 0.127 * notch - 0.28 * hollow - 0.086 * rib)
            : -0.11 + 0.1 * blade) -
          0.144 * bell(y - 4.242, 0.069)
      )
      const v = (h + relief) * f
      return [
        x + u * Math.cos(turn) + v * Math.sin(turn),
        y - 0.16 * u * smoothstep(y, 3.75, 4.06),
        z + v * Math.cos(turn) - u * Math.sin(turn),
      ]
    },
    (x, y, z, i) => color(skin).multiplyScalar(tones[i])
  )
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
      [...blend(a, b, 0.21), 0.122],
      [...blend(a, b, 0.42), 0.097, 0.106],
      [...blend(a, b, 0.76), 0.079],
      [...blend(a, b, 0.94), 0.076],
      [...b, 0.082],
      [...blend(b, c, 0.12), 0.086],
      [...blend(b, c, 0.28), 0.09, 0.084],
      [...blend(b, c, 0.63), 0.067, 0.059],
      [...blend(b, c, 0.9), 0.049, 0.042],
      [...c, 0.053, 0.042],
      [...blend(b, c, 1.046), 0.033],
    ],
    (x, y, z) =>
      color(skin)
        .lerp(color(0xa55135), 0.27 * bell(x - b[0], 0.129) * bell(y - b[1], 0.121))
        .multiplyScalar(0.94 + 0.082 * Math.cos(15 * (z - b[2])))
  )
  join(fore, a, [0.19, 0.18, 0.17])
  bind(fore, arm, palm, (_, y) => smoothstep(y, c[1] - 0.065, c[1] + 0.034))

  // Fingertips curl back inside the narrowing wall. The near hand opens
  // towards the other captive while the far thumb folds across its palm.
  const first = m.shapes.length
  const p = (u, v, h) => [c[0] + d * (u - 0.19 * v), c[1] + v, c[2] + h - 0.073 * v]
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
    skin,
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
    skin,
    16,
    9
  )
  assign(m, first, palm)
  for (const [i, length] of [0.146, 0.17, 0.153, 0.113].entries()) {
    const u = (i - 1.5) * 0.038
    const curl = 0.035 + 0.013 * i + (d > 0 ? 0.017 : 0)
    const y = 0.145 + length
    const digit = m.curl(
      [
        p(u, 0.133, 0.005),
        p(u * 1.19, 0.179, 0.018),
        p(u * 1.46, y - 0.052, curl * 0.5),
        p(u * 1.6, y - 0.014, curl),
        p(u * 1.56, y, curl + 0.012),
      ],
      [0.021, 0.017, 0.016, 0.013, 0.003],
      (x, y, z) => color(skin).lerp(color(0xb95e43), 0.4 * smoothstep(y - c[1], 0.19, 0.32)),
      15,
      9
    )
    bind(digit, palm, tips, (_, y) => smoothstep(y - c[1], 0.154, 0.219))
  }
}

// Model the patella, the front edge of the tibia and both calf bellies
// directly in the continuous leg surface. Keep the water contacts in place.
function fallingLegs(m, legs) {
  const first = m.shapes.length
  legs(m)
  for (const g of m.shapes.slice(first)) {
    const { position: p, color: c, joints } = g.attributes
    const d = joints.getY(0) === 14 ? -1 : 1
    const baseX = d * 0.118,
      baseZ = 0.068 - d * 0.146
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - baseX,
        y = p.getY(i) - 0.041 * d,
        z = p.getZ(i) - baseZ
      const knee = bell(y - 2.402, 0.106) * bell(z, 0.086) * smoothstep(x, 0.21, 0.308)
      const shin =
        bell(y - 1.91, 0.34) * bell(z + 0.054, 0.044) * smoothstep(x - 0.32 * (y - 1.78), 0.014, 0.09)
      const calf = bell(y - 2.065 + 0.49 * d * z, 0.191) * (1 - smoothstep(x, -0.021, 0.076))
      const thigh = bell(y - 2.89, 0.24) * bell(z - d * 0.053, 0.13)
      const ankle = bell(y - 1.338, 0.042) * bell(x + 0.133, 0.04)
      p.setX(i, p.getX(i) + 0.021 * knee + 0.013 * shin - 0.024 * calf + 0.012 * thigh)
      p.setZ(i, p.getZ(i) + 0.012 * ankle * Math.sign(z + 0.086))
      // Tuck the two exposed rims inside the rotating pelvic section.
      // The taper ends above the knees, retaining both water contacts.
      const hip = smoothstep(p.getY(i), 3.004, 3.54)
      p.setX(i, p.getX(i) * (1 - hip * 0.93) - 0.122 * hip)
      p.setZ(i, p.getZ(i) * (1 - hip * 0.93) + 0.164 * hip)
      const warm = 0.28 * bell(y - 2.37, 0.114) + 0.26 * ankle + 0.16 * bell(y - 1.115, 0.119)
      const light =
        (d < 0 ? 1.018 : 0.84) +
        0.108 * shin +
        0.119 * knee +
        0.061 * thigh -
        0.135 * calf -
        0.12 * bell(y - 3.16, 0.106) +
        0.025 * Math.cos(49 * z + 13 * x - 6 * y)
      c.setXYZ(
        i,
        c.getX(i) * light,
        c.getY(i) * light * (1 - warm * 0.47),
        c.getZ(i) * light * (1 - warm * 0.6)
      )
    }
    if (g.type !== 'TubeGeometry') {
      g.computeVertexNormals()
      join(g, [-0.149, 3.233, 0.095], [0.566, 0.428, 0.478])
    }
  }
  for (const d of [-1, 1]) {
    const start = m.shapes.length
    for (let j = -2; j <= 2; j++) {
      const x = 0.118 * d + 0.139 - 0.009 * Math.abs(j),
        y = 1.018 + 0.041 * d,
        z = 0.068 - 0.146 * d + 0.078 + 0.043 * j
      const size = 1 + 0.085 * d * j
      m.oval([x, y, z], [0.019 * size, 0.007, 0.012 * size], 0xecc291, [0, 0, -0.25], 9)
    }
    assign(m, start, d < 0 ? 14 : 15)
  }
}

export function lower(m, { limb, legs, skin }) {
  trunk(m, skin)
  for (const hand of hands) reach(m, limb, skin, hand)
  fallingLegs(m, legs)
  const head = m.shapes.length
  portrait(m, [0.423, 4.478, 0.749], 1, [0.231, -0.354, -0.36], {
    size: 0.279,
    skin: 0xe6bf90,
    wig: 0x2a1f18,
    length: 0.81,
  })
  const face = m.faces[0]
  face.voice = ['groan', 10, 0.143, period, 0.91, 'sigh']
  face.breathAt = 13.29
  face.breathPeriod = period

  // Hollow cheeks under the eyes and a long, slightly off-centre chin.
  const v = new Vector3()
  for (const g of m.shapes.slice(head)) {
    const { position: p, color: c } = g.attributes
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = v
      const hollow = bell(Math.abs(x) - 0.411, 0.147) * bell(y + 0.341, 0.14) * smoothstep(z, 0.15, 0.52)
      const chin = smoothstep(-y, 0.551, 0.967)
      v.x += 0.027 * chin - 0.031 * hollow * Math.sign(x)
      v.y -= 0.047 * chin
      v.z -= 0.029 * hollow
      v.multiplyScalar(face.h).applyMatrix4(face.frame)
      p.setXYZ(i, v.x, v.y, v.z)
      const tint =
        1 -
        0.12 * hollow -
        0.157 * bell(y + 0.062, 0.06) * bell(Math.abs(x) - 0.27, 0.181) * smoothstep(z, 0.41, 0.57)
      c.setXYZ(i, c.getX(i) * tint, c.getY(i) * tint, c.getZ(i) * tint)
    }
  }
  m.shapes[head].computeVertexNormals()

  function animate({ b }, { t, reach, release, slip, gather, shiver }) {
    const draw = pulse(t, 11.73, face.breathAt, 13.45, 14.92)
    const inhale = 0.56 * pulse(t, 4.63, 6.07, 6.33, 8.27) + draw
    const gasp = pulse(t, 13.04, 13.48, 13.93, 14.85)
    const shut = pulse(t, 6.64, 6.72, 6.78, 6.94) + pulse(t, 12.51, 12.59, 12.64, 12.83)
    pivot(
      b[2],
      b[0],
      [-0.044, 3.657, 0.281],
      -0.038 * inhale,
      0.019 * shiver,
      0.023 * inhale,
      0,
      0.025 * inhale,
      0.027 * inhale
    )
    b[face.slot].premultiply(b[2])
    for (const { d, wrist, arm, palm, tips } of hands) {
      const grasp = pulse(t, 9.51 + 0.28 * d, 11.75, 12.24, 13.59) + 0.53 * gather
      b[arm].premultiply(b[2])
      pivot(b[palm], b[arm], wrist, 0.14 * draw - 0.15 * grasp, 0.097 * d * grasp, -d * 0.093 * release)
      pivot(
        b[tips],
        b[palm],
        [wrist[0] - 0.033 * d, wrist[1] + 0.173, wrist[2]],
        0.49 * grasp + 0.071 * shiver
      )
    }
    expression(
      b,
      face,
      Math.max(shut, 0.526 * release),
      0.17 - 0.81 * reach,
      0.68 - 0.97 * release,
      -0.9 + 0.53 * reach + 0.33 * draw,
      -0.48,
      0.61 + 0.33 * slip + 0.84 * gasp
    )
  }
  return { neck, animate }
}
