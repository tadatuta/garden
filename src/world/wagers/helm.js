import { nativePad } from '../nativeHand.js'
import { deferSpan, tubeDigit } from '../nativeSpan.js'
import { nativeHead } from '../nativeHead.js'
import { supporting } from '../cast.js'
import { CatmullRomCurve3, Object3D, Vector3 } from 'three'
import { TAU, clamp, color, fb, mix } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse, random } from '../rig.js'
import { join, rings, sweep } from '../sculpt.js'

const catches = [0.961, 6.041, 12.691, 15.891]
const bell = (x) => Math.exp(-x * x)

function hide(x, y, z) {
  const fibre = fb(22 * x + 9 * y, 48 * z - 19 * y)
  const folds = 0.046 * Math.sin(84 * x - 17 * y + 44 * z)
  const warm = bell((x + 1.93) / 0.28) * bell((y - 1.08) / 0.36)
  return color(0x201a19).lerp(color(0x6e5244), clamp(0.16 + 0.19 * fibre + folds + 0.18 * warm))
}

function limb(m, stops, pigment, sides = m.world.cpu ? 12 : 22) {
  const spine = new CatmullRomCurve3(stops.map(([x, y, z]) => new Vector3(x, y, z)))
  const widths = new CatmullRomCurve3(stops.map(([, , , a, b = a]) => new Vector3(a, b, 0)))
  const steps = (stops.length - 1) * (m.world.cpu ? 3 : 5)
  return sweep(
    m,
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps
      const { x: a, y: b } = widths.getPoint(t)
      return [...spine.getPoint(t).toArray(), Math.max(0.002, a), Math.max(0.002, b)]
    }),
    pigment,
    sides
  )
}

function feet(m) {
  const soles = [
    {
      leg: [
        [-2.09, 0.89, -2.22, 0.112, 0.097],
        [-2.24, 0.67, -2.28, 0.092, 0.078],
        [-2.3, 0.47, -2.18, 0.063, 0.061],
        [-2.29, 0.24, -2.25, 0.049, 0.047],
        [-2.29, 0.101, -2.29, 0.038, 0.043],
        [-2.28, 0.045, -2.25, 0.045, 0.047],
      ],
      foot: [-2.28, -2.25],
      slant: -0.24,
    },
    {
      leg: [
        [-1.93, 0.89, -2.2, 0.107, 0.089],
        [-1.78, 0.65, -2.01, 0.089, 0.078],
        [-1.75, 0.52, -2.0, 0.075, 0.062],
        [-1.77, 0.27, -2.049, 0.052, 0.052],
        [-1.84, 0.115, -2.023, 0.038, 0.046],
        [-1.82, 0.045, -1.986, 0.05, 0.052],
      ],
      foot: [-1.82, -1.986],
      slant: 0.36,
    },
  ]
  for (const {
    leg,
    foot: [x, z],
    slant,
  } of soles) {
    deferSpan(limb(m, leg, hide), supporting(), 2, m.world.cpu ? 12 : 22)
    m.oval([x + 0.016 * slant, 0.056, z + 0.038], [0.064, 0.056, 0.107], hide, [0.04, slant, 0], 20)
    for (const d of [-1, 0, 1]) {
      const toeX = x + slant * 0.165 + d * 0.041
      const tipZ = z + 0.213 - (d === 0 ? 0 : 0.041 - 0.01 * d)
      m.curl(
        [
          [x + d * 0.034, 0.046, z + 0.083],
          [toeX - 0.012 * slant, 0.032, tipZ - 0.05],
          [toeX, 0.022, tipZ - 0.017],
          [toeX - 0.008, 0.011, tipZ],
        ],
        [0.029, 0.024, 0.019, 0.008],
        hide,
        14,
        10
      )
      m.curl(
        [
          [toeX, 0.028, tipZ - 0.03],
          [toeX - 0.006, 0.022, tipZ - 0.003],
          [toeX - 0.011, 0.003, tipZ + 0.012],
        ],
        [0.01, 0.008, 0.001],
        0x625342,
        9,
        6
      )
    }
  }
}

function body(m) {
  const n = m.world.cpu ? 28 : 48
  const rows = m.world.cpu ? 27 : 53
  const center = new CatmullRomCurve3(
    [
      [-2.042, 0.73, -2.21],
      [-2.044, 0.83, -2.225],
      [-2.048, 0.978, -2.218],
      [-2.051, 1.16, -2.17],
      [-2.051, 1.34, -2.1],
      [-2.017, 1.478, -2.053],
      [-1.969, 1.552, -1.995],
    ].map((p) => new Vector3(...p))
  )
  const contour = new CatmullRomCurve3(
    [
      [0.087, 0.083],
      [0.169, 0.118],
      [0.168, 0.13],
      [0.151, 0.143],
      [0.189, 0.166],
      [0.178, 0.13],
      [0.09, 0.084],
    ].map(([a, b]) => new Vector3(a, b, 0))
  )
  const torso = rings(
    m,
    rows,
    n,
    (j, a) => {
      const t = j / (rows - 1)
      const p = center.getPoint(t)
      const { x: width, y: depth } = contour.getPoint(t)
      const c = Math.cos(a),
        s = Math.sin(a)
      const spine = bell((a - Math.PI) / 0.2)
      const cloth = 0.012 * Math.sin(7 * a - t * 4.1) + 0.008 * Math.sin(13 * a + 5.3 * t)
      const blade = 0.018 * (1 - spine) * bell((t - 0.77) / 0.21) * Math.max(0, -c)
      return [
        p.x + s * (width + cloth),
        p.y + 0.032 * s * t + 0.039 * (1 - t) ** 4 * Math.sin(3 * a + 0.6),
        p.z + c * (depth + cloth + blade),
      ]
    },
    hide
  )
  deferSpan(torso, supporting(), 4, n)
  const forearms = [
    [
      [-2.112, 1.457, -2.074, 0.066, 0.063],
      [-2.25, 1.378, -2.155, 0.068, 0.068],
      [-2.337, 1.191, -2.156, 0.051, 0.05],
      [-2.354, 1.04, -2.126, 0.048, 0.043],
      [-2.331, 0.897, -2.089, 0.041, 0.034],
      [-2.274, 0.775, -2.078, 0.023, 0.026],
      [-2.255, 0.734, -2.077, 0.026, 0.025],
    ],
    [
      [-1.972, 1.449, -2.024, 0.065, 0.064],
      [-1.852, 1.36, -2.055, 0.071, 0.063],
      [-1.782, 1.215, -2.038, 0.054, 0.055],
      [-1.741, 1.105, -1.994, 0.046, 0.048],
      [-1.822, 1.09, -1.93, 0.045, 0.044],
      [-1.931, 1.116, -1.899, 0.027, 0.031],
      [-1.971, 1.113, -1.918, 0.028, 0.031],
    ],
  ]
  for (const [side, stations] of forearms.entries()) {
    const shoulder = stations[0].slice(0, 3)
    const arm = limb(m, stations, hide)
    deferSpan(arm, supporting(), 0, m.world.cpu ? 12 : 22)
    join(arm, shoulder, [0.107, 0.14, 0.119])
    join(torso, shoulder, [0.113, 0.138, 0.125])
    const [x, y, z] = stations.at(-1)
    const reach = side ? -1 : 0.38
    const drop = side ? -0.35 : -1
    const skin = (a, b, c) => hide(a, b, c).lerp(color(0x746258), clamp(0.12 + 0.24 * fb(68 * b, 89 * a)))
    m.oval(
      [x + 0.024 * reach, y + 0.031 * drop, z + 0.005],
      [0.035, 0.049, 0.021],
      skin,
      [0, 0, side ? -0.91 : 0.23],
      17
    )
    nativePad(m.shapes.at(-1), supporting())
    for (const d of [-1, 0, 1, 2]) {
      const s = 0.023 * d
      const length = 0.09 - 0.014 * Math.abs(d)
      m.curl(
        [
          [x + 0.032 * reach + s * drop, y + 0.044 * drop - s * reach, z + 0.005],
          [x + length * reach + s * drop, y + length * drop - s * reach, z + 0.011],
          [
            x + (length + 0.019) * reach + 0.8 * s * drop,
            y + (length + 0.014) * drop - s * reach,
            z - 0.017,
          ],
          [x + length * reach + 0.62 * s * drop, y + (length + 0.013) * drop - s * reach, z - 0.036],
        ],
        [0.0145, 0.011, 0.009, 0.003],
        skin,
        12,
        9
      )
      tubeDigit(m.shapes.at(-1), supporting(), d + 2)
    }
    m.curl(
      [
        [x + 0.005 * reach, y + 0.021 * drop, z + 0.021],
        [x + 0.026 * reach + 0.025, y + 0.039 * drop, z + 0.037],
        [x + 0.045 * reach + 0.023, y + 0.055 * drop, z + 0.025],
        [x + 0.057 * reach + 0.017, y + 0.064 * drop, z + 0.012],
      ],
      [0.019, 0.016, 0.013, 0.004],
      skin,
      12,
      9
    )
    tubeDigit(m.shapes.at(-1), supporting(), 0)
  }
}

const darkSteel = 0x1a1817
function steel(x, y, z) {
  const hammered = 0.22 * fb(11 * x + 5 * z, 34 * y - 3 * z)
  const temper = clamp(0.13 + hammered + 0.05 * Math.sin(89 * y + 37 * x - 69 * z))
  return color(darkSteel).lerp(color(0x666763), temper)
}

function helmet(m) {
  // The crown leans to the right. Its brow is dropped on the same side.
  const sections = [
    [0.103, 0.091, 0.018, 0.126, 0.134, 0.47],
    [0.077, 0.081, 0.021, 0.214, 0.174, 0.91],
    [0.071, 0.076, 0.022, 0.248, 0.195, 1],
    [0.079, 0.075, 0.022, 0.256, 0.206, 1],
    [0.09, 0.072, 0.02, 0.249, 0.204, 0.98],
    [0.133, 0.078, 0.011, 0.233, 0.197, 0.85],
    [0.19, 0.083, 0.001, 0.209, 0.178, 0.7],
    [0.242, 0.087, -0.011, 0.171, 0.154, 0.51],
    [0.281, 0.081, -0.018, 0.126, 0.117, 0.3],
    [0.307, 0.072, -0.021, 0.072, 0.078, 0.11],
    [0.316, 0.067, -0.022, 0.006, 0.008, 0.01],
  ]
  const at = (t, a) => {
    const j = Math.floor(t)
    const [y, x, z, width, depth, lip] = sections[j].map((v, i) =>
      mix(v, sections[Math.min(j + 1, sections.length - 1)][i], t - j)
    )
    const c = Math.cos(a),
      s = Math.sin(a)
    const warp = 1 + 0.029 * Math.sin(3 * a + 0.38) + 0.017 * Math.sin(5 * a - 0.1 * t)
    const slope = 0.023 * c - 0.078 * s + 0.02 * Math.sin(2 * a + 0.25)
    return [x + width * s * warp, y - lip * slope, z + depth * c * warp]
  }
  const stride = m.world.cpu ? 3 : 5
  const n = m.world.cpu ? 76 : 136
  const count = (sections.length - 1) * stride + 1
  rings(
    m,
    count,
    n,
    (j, a) => at(j / stride, a),
    (x, y, z, i) => {
      const t = Math.floor(i / n) / stride
      const a = (TAU * (i % n)) / n
      const glancing = bell((x + 0.026 + 0.47 * (y - 0.12)) / 0.063) * bell((y - 0.114) / 0.1)
      const fire = bell((a - 5.72) / 0.56) * bell((t - 4.7) / 2.0)
      const stria =
        0.53 + 0.47 * Math.sin((m.world.cpu ? 29 : 57) * a + 3.2 * t + 0.4 * Math.sin(2.9 * t + a))
      const brushed = stria * (0.053 + 0.15 * glancing) + 0.11 * fb(24 * x + 8 * y, 7 * z - 9 * y)
      const shimmer = Math.max(0, Math.cos(a)) ** 1.8 * glancing
      const rim = bell((t - 3.2) / 0.7) * shimmer
      const oxide = clamp(0.091 + 0.32 * fire + 0.16 * fb(23 * x, 43 * z + 14 * y))
      return steel(x, y, z)
        .lerp(color(0x523b2b), oxide)
        .lerp(color(0xa8aaa2), clamp(0.06 * fire + 0.46 * shimmer + 0.25 * rim + brushed))
        .multiplyScalar(mix(0.56, 1, clamp((t - 1.65) / 1.02)))
    }
  )
  // Dim fastening heads across the unseen edge of the rolled rim.
  for (const a of [1.9, 2.45, 3.15, 3.84, 4.5]) {
    const p = at(4.65, a)
    p[0] += 0.004 * Math.sin(a)
    p[2] += 0.004 * Math.cos(a)
    m.oval(p, [0.007, 0.008, 0.007], steel, [0, a, 0], 12)
  }
  const crest = (x, y, z) => {
    const spark = bell((x - 0.042) / 0.009) * bell((y - 0.352) / 0.013) * bell((z - 0.022) / 0.019)
    return steel(x, y, z).lerp(color(0xbab8a9), clamp(0.72 * spark + 0.12 * fb(58 * x, 59 * y)))
  }
  m.oval([0.066, 0.312, -0.024], [0.055, 0.015, 0.057], steel, [0.08, 0, -0.09], 30)
  m.oval([0.062, 0.343, -0.023], [0.048, 0.043, 0.044], crest, [-0.12, 0, -0.34], 42)
  m.curl(
    [
      [0.073, 0.354, -0.03],
      [0.089, 0.381, -0.038],
      [0.101, 0.409, -0.047],
      [0.12, 0.431, -0.052],
      [0.128, 0.435, -0.053],
    ],
    [0.023, 0.017, 0.009, 0.006, 0.002],
    steel,
    24,
    12
  )
}

function complexion(x, y, z) {
  const cheek = bell((x + 0.071) / 0.062) * bell((y + 0.094) / 0.071)
  const socket = bell(x / 0.058) * bell(y / 0.057)
  const grain = 0.15 * fb(43 * x + 13 * z, 56 * y) + 0.04 * Math.sin(162 * y - 70 * z)
  return color(0x211818)
    .lerp(color(0x6a493f), clamp(0.12 + 0.31 * cheek + grain))
    .lerp(color(0x130e0e), socket * 0.54)
}

function face(m) {
  limb(
    m,
    [
      [-0.071, -0.269, -0.114, 0.082, 0.079],
      [-0.069, -0.194, -0.096, 0.082, 0.081],
      [-0.04, -0.119, -0.053, 0.092, 0.085],
      [0.012, -0.042, 0.007, 0.105, 0.101],
    ],
    complexion
  )
  const rows = m.world.cpu ? 25 : 47
  const skull = rings(
    m,
    rows,
    m.world.cpu ? 38 : 74,
    (j, a) => {
      const t = (Math.PI * j) / (rows - 1)
      const w = 0.135 * Math.sin(t) * (0.94 - 0.12 * Math.cos(t))
      const x = 0.027 + w * Math.sin(a)
      const y = -0.042 - 0.182 * Math.cos(t)
      const c = Math.cos(a)
      const f = Math.max(0, c)
      const pocket = bell((x + 0.006) / 0.036) * bell((y - 0.004) / 0.045)
      const cheek = bell((x + 0.068) / 0.037) * bell((y + 0.074) / 0.061)
      const brow = bell((x + 0.017) / 0.073) * bell((y - 0.048) / 0.025)
      return [
        x + 0.013 * Math.cos(t),
        y - 0.096 * x,
        0.078 + c * 0.146 * Math.sin(t) + f ** 2 * (0.022 * cheek + 0.013 * brow - 0.045 * pocket),
      ]
    },
    complexion
  )
  nativeHead(skull, supporting(), [0.027, -0.042, 0.078])
  m.curl(
    [
      [-0.055, -0.119, 0.183],
      [-0.032, -0.124, 0.204],
      [0.005, -0.123, 0.215],
      [0.044, -0.131, 0.199],
      [0.055, -0.144, 0.192],
    ],
    [0.001, 0.005, 0.007, 0.003, 0.001],
    0x1b1010,
    19,
    8
  )
}

function aperture(m) {
  const profile = [
    [1.42, -0.019, 0x261c19],
    [1.09, 0.002, 0x32251f],
    [0.95, 0.01, 0x483a30],
    [0.81, 0.011, 0x3c2e27],
    [0.73, 0.011, 0x1b1714],
  ]
  const n = m.world.cpu ? 22 : 48
  rings(
    m,
    profile.length,
    n,
    (j, a) => {
      const [size, depth] = profile[j]
      const x = -Math.sin(a) * 0.051 * size
      const y = Math.cos(a) * 0.04 * size * (1 - 4 * x) + 0.2 * x
      return [x, y, depth - 4.2 * x * x - 6.1 * y * y]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      const wet = bell((x + 0.02) / 0.022) * bell((y + 0.023) / 0.009)
      const crease = 0.088 * fb(86 * x, 49 * y)
      return color(profile[j][2]).lerp(color(0xa69276), clamp(0.24 * wet * (j === 2 ? 1 : 0.22) + crease))
    }
  )
}

function eyeball(m) {
  m.oval(
    [0, 0, 0.007],
    [0.041, 0.032, 0.019],
    (x, y, z) => {
      const amber = bell((y + 0.017) / 0.01) * bell((x - 0.023) / 0.028)
      return color(0x171614).lerp(
        color(0x796a4a),
        clamp(0.02 + 0.25 * amber + 0.08 * fb(105 * x, 121 * y))
      )
    },
    [0, -0.08, 0.19],
    36
  )
  m.oval([-0.009, 0.001, 0.017], [0.022, 0.024, 0.012], 0x141412, [0, -0.19, 0.14], 27)
  m.curl(
    [
      [-0.022, 0.008, 0.027],
      [-0.02, 0.015, 0.029],
      [-0.014, 0.021, 0.029],
      [-0.007, 0.023, 0.028],
    ],
    [0.001, 0.0025, 0.0028, 0.0008],
    (x, y, z) => color(0x918574).lerp(color(0xeee4cc), clamp((y - 0.008) * 53)),
    12,
    8
  )
  m.oval([0.013, -0.017, 0.024], [0.009, 0.0015, 0.001], 0x817657, [0, -0.24, 0.13], 11)
}

function anchor(parent, point) {
  const target = new Object3D()
  target.position.set(...point)
  parent.add(target)
  return target
}

export function helm(w, root) {
  const part = (name) => new Model(w, 1469, 840, name)
  const legs = part('Ноги за поднятой доской')
  feet(legs)
  const main = mount(legs, root, [0, 0, 0])
  const cloak = part('Сгорбленная фигура за доской')
  body(cloak)
  const ribs = mount(cloak, main, [0, 0, 0])

  const head = part('Лицо под кромкой шлема')
  face(head)
  const portrait = mount(head, main, [-1.93, 1.755, -1.905])
  const iron = part('Тёмный шлем с навершием')
  helmet(iron)
  const bowl = mount(iron, portrait, [0, 0, 0])
  const socket = part('Веки одного глаза')
  aperture(socket)
  const lids = mount(socket, portrait, [0, 0, 0.217])
  lids.scale.x = 0.89
  const glass = part('Блик под шлемом')
  eyeball(glass)
  const eye = mount(glass, lids, [0, 0, 0])
  main.userData.eye = anchor(portrait, [0, 0, 0.265])
  main.userData.steel = anchor(bowl, [0.065, 0.29, 0.083])

  const move = (t) => {
    const beat = ((t % 21) + 21) % 21
    let flinch = 0
    for (const [i, mark] of catches.entries()) {
      flinch += (0.46 + 0.54 * random(i, 219)) * pulse(beat, mark, mark + 0.13, mark + 0.2, mark + 0.61)
    }
    const awake = pulse(beat, 0.78, 1.38, 19.04, 20.02)
    const breath = awake * Math.sin((TAU * beat) / 4.6)
    const glance = pulse(beat, 6.15, 6.39, 6.92, 7.88)
    const lean = pulse(beat, 12.8, 13.16, 13.82, 14.71)
    const blink =
      pulse(beat, 3.49, 3.56, 3.6, 3.75) +
      pulse(beat, 10.08, 10.14, 10.17, 10.36) +
      pulse(beat, 16.02, 16.09, 16.12, 16.32) +
      pulse(beat, 16.49, 16.56, 16.58, 16.74)
    ribs.scale.y = 1 + 0.006 * breath - 0.0035 * flinch
    ribs.position.z = 0.006 * lean - 0.004 * flinch
    portrait.position.y = 1.755 + 0.008 * breath - 0.016 * flinch
    portrait.position.z = -1.905 + 0.009 * lean - 0.012 * flinch
    portrait.rotation.set(0.044 * flinch - 0.024 * lean, -0.083 * glance + 0.037 * lean, 0.031 * glance)
    bowl.rotation.z = -0.011 * flinch
    lids.scale.y = 1 - 0.82 * blink
    eye.position.x = -0.005 * glance + 0.005 * lean
    eye.scale.y = 1 - 0.91 * blink
  }
  move(0)
  w.animate.push(move)
  return main
}
