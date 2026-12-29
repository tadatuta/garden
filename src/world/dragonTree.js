import * as T from 'three'
import { StrokePath } from '../strokePath.js'
import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { sceneRandom } from './identity.js'
import { meetingScale } from './map.js'
import { rings } from './sculpt.js'
import { vineBirds } from './pond/bank.js'
import { lamina } from './botany.js'

// Atlas stations (u, v, depth towards the viewer, radius). The trunk
// stands on the old walking cylinder. Use the sitters' scale for its drawing.
const scale = 0.94
const unit = meetingScale / scale
const p = (u, v, z) => [(u - 71) * unit, (810 - v) * unit, z * unit]

// Carry the irregular transverse leaf scars around each bend of the bark.
// The last section closes inside a tuft or another limb.
function limb(m, stations, shade = 1) {
  const path = new StrokePath(stations.map((q) => new T.Vector3(...p(...q))))
  const n = Math.ceil(path.getLength() * (m.world.cpu ? 12 : 24))
  const sides = m.world.cpu ? 16 : 28
  const axes = path.computeFrenetFrames(n, false)
  const centres = path.getSpacedPoints(n)
  const points = centres.map((c, j) => {
    const k = path.getUtoTmapping(j / n) * (stations.length - 1),
      i = Math.min(Math.floor(k), stations.length - 2)
    return [
      c,
      axes.normals[j],
      axes.binormals[j],
      unit * T.MathUtils.lerp(stations[i][3], stations[i + 1][3], k - i),
    ]
  })
  const surface = (j, a, extra = 0) => {
    const [c, normal, across, r] = points[j]
    const d =
      r *
        (1 +
          0.041 * Math.cos(5 * a + c.y) +
          0.026 * Math.sin(9 * a - 1.7 * c.y) +
          0.025 * Math.cos(12 * c.y + Math.sin(3 * a))) +
      extra
    return c
      .clone()
      .addScaledVector(normal, d * Math.cos(a))
      .addScaledVector(across, d * Math.sin(a))
      .toArray()
  }
  const pale = color(0xe5cc92),
    shadow = color(0x81643f)
  rings(m, n + 1, sides, surface, (x, y, z, i) => {
    const a = (TAU * (i % sides)) / sides
    return shadow
      .clone()
      .lerp(
        pale,
        0.66 +
          0.16 * Math.cos(a * 5 + y) +
          0.09 * Math.sin(x * 51 + z * 32 + y * 4) +
          0.09 * Math.sin(y * 11 + Math.cos(a * 3))
      )
      .multiplyScalar(shade)
  })
  const r = sceneRandom('creation/bark/' + stations[0].join('/'), m.world.cpu)
  for (let t = 0.12; t < 0.95; t += r(0.22, 0.39) / path.getLength()) {
    const a = r(0, TAU),
      arc = r(2.9, 6)
    const crease = Array.from({ length: 15 }, (_, i) => {
      const b = a + (arc * i) / 14
      const row = n * (t + (0.057 * Math.sin(b * 3 + a)) / path.getLength())
      const j = Math.floor(row)
      const l = surface(j, b, 0.002),
        u = surface(j + 1, b, 0.002)
      return l.map((v, k) => T.MathUtils.lerp(v, u[k], row - j))
    })
    m.curl(crease, [0.001, 0.009, 0.006, 0.012, 0.001], 0x695136, 20, 5)
  }
  return (v, a) => {
    const h = (810 - v) * unit
    const j = centres.findIndex((c) => c.y >= h)
    const angle = Math.atan2(axes.binormals[j].z, axes.normals[j].z) + a
    const l = surface(j - 1, angle, 0.006),
      u = surface(j, angle, 0.006)
    return l.map((x, k) => T.MathUtils.lerp(x, u[k], (h - l[1]) / (u[1] - l[1])))
  }
}

// Fold the two margins away from the highlighted midrib and twist the
// section towards the tip. Wind is zero inside the socket.
function sword(m, [x, y, z], angle, reach, height, bow, width, twist, dye) {
  const n = m.world.cpu ? 9 : 15,
    sides = m.world.cpu ? 8 : 12
  const c = Math.cos(angle),
    s = Math.sin(angle),
    base = color(dye)
  const blade = rings(
    m,
    n + 1,
    sides,
    (j, a) => {
      const t = j / n,
        arc = Math.sin(Math.PI * t),
        roll = twist * t
      const edge = width * (0.012 + 0.36 * (1 - t) + 0.85 * arc ** 0.83)
      const u = edge * Math.cos(a),
        v = edge * (0.103 * Math.sin(a) - 0.42 * Math.abs(Math.cos(a)))
      const lateral = u * Math.cos(roll) - v * Math.sin(roll) + width * twist * t * t
      const fold = v * Math.cos(roll) + u * Math.sin(roll)
      const incline = Math.atan2(
        height + Math.PI * bow * Math.cos(t * Math.PI),
        reach * (0.53 + 0.94 * t)
      )
      const d = reach * t * (0.53 + 0.47 * t) - fold * Math.sin(incline)
      return [
        x + d * c - lateral * s,
        y + t * height + arc * bow + fold * Math.cos(incline),
        z + d * s + lateral * c,
      ]
    },
    (_, y, z, i) => {
      const a = (TAU * (i % sides)) / sides,
        t = Math.floor(i / sides) / n
      return base
        .clone()
        .multiplyScalar(
          (0.46 + 0.72 * Math.sqrt(t)) *
            (1 + 0.21 * Math.sin(a) + 0.22 * (1 - Math.abs(Math.cos(a))) ** 4)
        )
    }
  )
  const wind = blade.attributes.wind
  for (let i = 0; i < wind.count; i++) wind.setX(i, 0.068 * (Math.floor(i / sides) / n) ** 2)
}

function rosette(m, station, size, lean) {
  const centre = p(...station),
    [x, y, z] = centre
  const r = sceneRandom('creation/tuft/' + station.join('/'), m.world.cpu)
  const dyes = [0x434518, 0x616422, 0x797625, 0x918833, 0xa69b38]
  for (let i = 0; i < 29; i++) {
    const t = i / 28,
      a = 2.4 * i + r(-0.17, 0.17)
    const h = size * (0.34 + 1.99 * t ** 0.79) * r(0.83, 1.16)
    const d = size * (0.15 + 1.54 * (1 - t ** 1.47)) * r(0.79, 1.1)
    const dx = d * Math.cos(a) + lean * h,
      dz = d * Math.sin(a)
    sword(
      m,
      centre,
      Math.atan2(dz, dx),
      Math.hypot(dx, dz),
      h,
      size * r(0.11, 0.38),
      size * r(0.102, 0.174),
      r(-1.08, 1.08),
      dyes[Math.floor(t * 3 + r(0, 1.96))]
    )
  }
  // Each tiny blue or pearl bud has a branchlet back to the panicle.
  for (const dir of [-1, 1]) {
    const reach = size * r(0.31, 0.87) * dir
    const tip = [x + reach + lean * size, y + size * r(2.04, 2.52), z + size * r(-0.53, 0.65)]
    const mid = [x + 0.29 * (tip[0] - x), y + size * 1.42, z + 0.68 * (tip[2] - z)]
    m.curl([centre, mid], [0.023, 0.014], 0x76662a, 10, 6)
    m.rod(mid, tip, 0.014, 0.005, 0x76662a, 6)
    for (let i = 0; i < 11; i++) {
      const t = i / 11,
        a = i * 2.4,
        d = size * (0.17 - 0.12 * t)
      const q = mid.map((v, k) => v + t * (tip[k] - v))
      const bud = [q[0] + d * Math.cos(a), q[1] + 0.13 * size, q[2] + d * Math.sin(a)]
      m.rod(q, bud, 0.008, 0.004, 0x777436, 5)
      const b = size * r(0.021, 0.038)
      m.oval(bud, [b, b * 1.25, b], i % 3 ? 0x96babb : 0xe2dfa7, [], 7)
    }
  }
}

function crown(m) {
  const fork = [70, 688, 0, 7.4]
  const left = [50, 666, -3, 5.1],
    right = [93, 667, 0, 5.8]
  const high = [68, 646, 4, 6.1],
    elbow = [83, 618, 3, 4]
  limb(m, [fork, [64, 672, -6, 6.4], [65, 633, -20, 5], [63, 590, -19, 1.7]], 0.64)
  limb(
    m,
    [
      [65, 634, -20, 4.7],
      [47, 623, -27, 3.4],
      [40, 596, -23, 1.5],
    ],
    0.64
  )
  limb(m, [fork, [56, 679, -2, 6.4], left, [48, 642, -5, 4.6], [39, 616, -5, 4], [19, 598, -3, 1.8]])
  limb(m, [left, [41, 662, 5, 4.4], [34, 651, 11, 3.6], [30, 638, 14, 1.5]])
  limb(m, [fork, [84, 674, -2, 6.2], right, [95, 643, -2, 4.5], [98, 609, 0, 1.7]])
  limb(m, [right, [100, 654, -5, 4.3], [111, 645, -6, 3.7], [121, 632, -6, 1.6]])
  limb(m, [fork, [70, 666, 3, 6.8], high, [56, 624, 7, 5.2], [50, 606, 9, 4.1], [49, 579, 10, 1.4]])
  limb(m, [high, [77, 634, 4, 5], elbow, [76, 602, 4, 3.9], [74, 577, 5, 1.5]])
  limb(m, [elbow, [90, 619, 7, 3.2], [96, 615, 5, 2.3], [98, 609, 0, 1.4]])
  for (const [u, v, z, size, lean] of [
    [40, 596, -23, 0.92, -0.13],
    [63, 590, -19, 1.02, 0.04],
    [19, 598, -3, 0.89, -0.23],
    [30, 638, 14, 0.77, -0.18],
    [49, 579, 10, 0.98, -0.14],
    [74, 577, 5, 1.09, 0.07],
    [98, 609, 0, 0.88, 0.22],
    [121, 632, -6, 0.76, 0.37],
  ])
    rosette(m, [u, v, z], size, lean)
}

// Nearly circular leaves, bright rims and a shallow cup on a short petiole.
function disk(m, node, a, size, r) {
  const [x, y, z] = node
  const c = Math.cos(a),
    s = Math.sin(a),
    tilt = r(-0.95, 0.95)
  const h = size * r(-0.75, 0.79)
  const q = [x + size * c, y + h, z + size * s]
  m.rod(node, q, 0.013, 0.007, 0x918634, 6)
  const n = m.world.cpu ? 10 : 18
  const dye = color(r() > 0.47 ? 0xa5a440 : 0x6b7024)
  rings(
    m,
    9,
    n,
    (j, b) => {
      const d = Math.sin(0.013 + ((Math.PI - 0.026) * j) / 8)
      const u = d * Math.cos(b),
        v = 1.08 * d * Math.sin(b)
      const w = 0.1 * Math.cos((Math.PI * j) / 8) + 0.29 * u * u + 0.1 * v
      return [
        q[0] + size * (s * u + c * (v * Math.sin(tilt) + w * Math.cos(tilt))),
        q[1] + size * (v * Math.cos(tilt) - w * Math.sin(tilt)),
        q[2] + size * (-c * u + s * (v * Math.sin(tilt) + w * Math.cos(tilt))),
      ]
    },
    (_, y, z, i) => {
      const j = Math.floor(i / n)
      return j === 4 ? color(0xe3ce67) : dye.clone().multiplyScalar(0.87 + 0.2 * Math.sin((TAU * i) / n))
    }
  )
}

function cluster(m, [x, y, z], r, light) {
  m.rod([x, y, z], [x, y - 0.39, z], 0.017, 0.007, 0x77662c, 6)
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    m.oval(
      [x + 0.055 * Math.sin(a), y - 0.035, z + 0.055 * Math.cos(a)],
      [0.021, 0.078, 0.019],
      0xb0a039,
      [0.91, a, 0],
      7
    )
  }
  for (let i = 0; i < 25; i++) {
    const t = i / 24,
      a = i * 2.4,
      d = 0.105 * (1 - t * t)
    const b = r(0.042, 0.061) * (1 - 0.33 * t)
    const q = [x + d * Math.sin(a), y - 0.105 - 0.35 * t, z + d * Math.cos(a)]
    const tint = color(light ? 0xa86838 : 0x552d26).multiplyScalar(r(0.66, 1.18))
    m.oval(q, [b, b * 1.18, b], (_, y) => tint.clone().multiplyScalar(1 + (0.31 * (y - q[1])) / b), [], 9)
    if (i % 3 === 0 || t > 0.86)
      m.oval([q[0] - 0.27 * b, q[1] + 0.47 * b, q[2] + 0.81 * b], [0.012, 0.014, 0.012], 0xf2d18a, [], 6)
  }
}

// The vine sends two long loops sideways. The red wound on the trunk
// remains separate from the amber bunches growing on these runners.
function vine(m) {
  const r = sceneRandom('creation/dragon/vine', m.world.cpu)
  const stems = [
    [
      [70, 815, 9],
      [61, 794, 11],
      [62, 766, 14],
      [77, 734, 15],
      [81, 714, 12],
      [76, 685, 9],
      [83, 660, 10],
      [103, 660, 9],
      [110, 651, 2],
    ],
    [
      [62, 766, 14],
      [66, 782, 16],
      [85, 773, 13],
      [95, 753, 12],
      [85, 747, 13],
      [70, 752, 15],
    ],
    [
      [77, 734, 15],
      [67, 729, 14],
      [61, 715, 13],
      [50, 700, 12],
      [46, 684, 13],
      [57, 671, 12],
      [68, 676, 11],
    ],
    [
      [46, 684, 13],
      [44, 663, 11],
      [51, 651, 6],
      [57, 659, 8],
    ],
    [
      [71, 811, -8],
      [82, 792, -10],
      [78, 765, -13],
      [60, 743, -11],
      [68, 710, -13],
      [61, 671, -14],
      [52, 659, -8],
    ],
  ]
  for (const stations of stems) {
    const nodes = stations.map((q) => p(...q))
    m.curl(nodes, [0.033, 0.021, 0.017, 0.009], 0x8b792b, stations.length * 10, 7)
    const stem = new StrokePath(nodes.map((q) => new T.Vector3(...q)))
    const count = Math.ceil(stem.getLength() / 0.27)
    for (let i = 1; i <= count; i++) {
      const q = stem.getPointAt(i / count).toArray()
      const a = Math.atan2(q[2], q[0]) + (i % 2 ? 1 : -1) * r(0.65, 1.54)
      const size = q[1] < 2.9 ? 0.164 : 0.112
      disk(m, q, a, size * r(0.73, 1.09), r)
    }
  }
  for (const [root, end, light] of [
    [[61, 794, 11], [76, 778, 19], true],
    [
      [62, 766, 14],
      [56, 754, 18],
    ],
    [[70, 752, 15], [63, 731, 19], true],
    [
      [81, 714, 12],
      [88, 722, 16],
    ],
    [[81, 714, 12], [73, 695, 16], true],
    [
      [76, 685, 9],
      [84, 683, 13],
    ],
    [
      [46, 684, 13],
      [49, 695, 17],
    ],
    [[57, 671, 12], [62, 673, 18], true],
    [
      [83, 660, 10],
      [93, 654, 14],
    ],
    [
      [78, 765, -13],
      [84, 761, -16],
    ],
    [[68, 710, -13], [59, 704, -15], true],
  ]) {
    const q = p(...root),
      tip = p(...end)
    const mid = q.map((v, i) => (v + tip[i]) * 0.5 + (i === 1 ? 0.16 : 0))
    m.curl([q, mid, tip], [0.016, 0.012, 0.008], 0xac963d, 15, 5)
    cluster(m, tip, r, light)
  }
  for (const [root, dir] of [
    [[81, 714, 12], 1],
    [[57, 671, 12], -1],
    [[95, 753, 12], 1],
    [[61, 794, 11], -1],
  ]) {
    const [x, y, z] = p(...root)
    const loop = Array.from({ length: 32 }, (_, i) => {
      const t = i / 31,
        a = 8.7 * t,
        d = 0.46 * (1 - 0.77 * t)
      return [x + dir * (0.46 - d * Math.cos(a)), y + 0.23 * t + d * Math.sin(a), z + 0.15 * t]
    })
    m.curl(loop, [0.012, 0.009, 0.002], 0xa69942, 44, 5)
  }
}

function foot(m) {
  const r = sceneRandom('creation/dragon/roots', m.world.cpu)
  for (let i = 0; i < 13; i++) {
    const a = (TAU * i) / 13,
      c = Math.cos(a),
      s = Math.sin(a)
    m.curl(
      [
        [0, 1, 0],
        [0.43 * c, 0.38, 0.43 * s],
        [0.7 * c, 0.1, 0.7 * s],
        [1.16 * c, -0.23, 1.16 * s],
      ],
      [0.18, 0.19, 0.116, 0.01],
      0xa68c56,
      18,
      9
    )
    const q = [c * 0.65, -0.08, s * 0.65]
    for (let k = 0; k < 7; k++)
      lamina(
        m,
        ...q,
        a + k * 2.4,
        r(0.25, 0.54),
        r(0.15, 0.69),
        r(0.057, 0.099),
        0.144,
        r(-0.9, 0.9),
        k % 2 ? 0x464c1f : 0x63651e,
        false,
        0.035
      )
    const h = r(0.34, 0.9)
    const rachis = (t) => [
      c * (0.65 + 0.73 * t),
      h * t + 0.25 * Math.sin(Math.PI * t) - 0.04,
      s * (0.65 + 0.73 * t),
    ]
    const nodes = Array.from({ length: 16 }, (_, k) => rachis(k / 15))
    m.curl(nodes, [0.017, 0.009, 0.002], 0x938533, 24, 5)
    for (let k = 4; k < 16; k++)
      for (const d of [-1, 1]) {
        const size = 0.29 - 0.012 * k
        lamina(
          m,
          ...nodes[k],
          a + d * 0.97,
          size,
          size * 0.55,
          size * 0.16,
          0.017,
          0.16,
          i % 4 ? 0x85812a : 0xb39a36,
          false,
          0.022
        )
      }
  }
}

export function dragonTree(w) {
  const m = new Model(w, 78, 814, 'Драконово дерево')
  // Keep the draws of the old twelve randomly placed tufts out of the
  // adjacent orchard's stream. All new samples are local.
  for (let i = 0; i < 12 * (2 + 13 * 3 + 9); i++) w.r()
  const trunk = limb(m, [
    [71, 819, 0, 17],
    [72, 801, 0, 12],
    [73, 773, -1, 10],
    [71, 743, 0, 10],
    [70, 716, 1, 8],
    [70, 688, 0, 7.4],
    [70, 682, 0, 4],
  ])
  const crack = Array.from({ length: 17 }, (_, i) =>
    trunk(755 + i * 0.74, 0.28 + 0.028 * Math.sin(i * 0.7))
  )
  m.curl(crack, [0.008, 0.047, 0.027, 0.035, 0.002], 0x5c3622, 24, 7)
  for (const i of [4, 7, 11]) {
    const [x, y, z] = crack[i]
    m.oval([x, y, z + 0.024], [0.029, 0.065, 0.027], 0x932d18, [], 12)
    m.oval([x, y + 0.016, z + 0.05], [0.008, 0.012, 0.004], 0xffb956, [], 8)
  }
  crown(m)
  vine(m)
  foot(m)
  vineBirds(w, m.place(scale, 0, 0.68), (y) => [0, y, 0])
}
