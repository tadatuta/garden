import { nativeSpan, tubeDigit } from '../nativeSpan.js'
import { nativePad } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { fitProfile } from '../cast.js'
import { CatmullRomCurve3, DynamicDrawUsage, Group, MathUtils, Object3D, Vector3 } from 'three'
import { TAU, clamp, color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

const period = 21.8
const saddle = [0, 0.8, 0]
const bell = (x) => Math.exp(-x * x)
const smooth = MathUtils.smoothstep
const umber = color(0x2b211c)
const soot = color(0x191b19)
const ash = color(0x626a5c)
const oxide = color(0x674937)
const ochre = color(0xf98b36)
const firelight = color(0xffb655)
const bronze = color(0x9a7856)
const skin = color(0x8d6b50)
const shadow = color(0x372821)

function weave(x, y, z) {
  return 0.92 + 0.12 * fb(167 * x + 41 * z, 62 * y - 31 * z) + 0.07 * Math.sin(141 * x + 73 * y)
}

function wool(x, y, z) {
  const nap = 0.22 + 0.14 * fb(36 * x + 20 * z, 24 * y) + 0.06 * Math.sin(94 * x - 71 * y + 21 * z)
  return soot
    .clone()
    .lerp(umber, 0.55)
    .lerp(ash, nap)
    .multiplyScalar(weave(x, y, z))
}

function iron(x, y, z, edge = 0) {
  const glaze = 0.12 + 0.07 * fb(58 * x - 15 * z, 38 * y) + 0.03 * Math.sin(93 * y + 68 * x)
  return soot
    .clone()
    .lerp(ash, glaze + edge)
    .lerp(oxide, 0.16)
    .multiplyScalar(weave(x, y, z))
}

function flesh(x, y, z) {
  const cheek = bell((x + 0.039) / 0.036) * bell((y + 0.026) / 0.035)
  const ridge = bell((x + 0.081) / 0.025) * bell((z - 0.012) / 0.025)
  return shadow
    .clone()
    .lerp(
      skin,
      0.29 +
        0.43 * cheek +
        0.17 * ridge +
        0.13 * bell((Math.abs(z) - 0.045) / 0.017) * bell((y + 0.019) / 0.009)
    )
    .multiplyScalar(weave(x, y, z))
}

function stations(m, rows) {
  const count = (rows.length - 1) * (m.world.cpu ? 2 : 4)
  const path = new CatmullRomCurve3(rows.map(([x, y, z]) => new Vector3(x, y, z)))
  const girth = new CatmullRomCurve3(
    rows.map(([, , , r, d], i) => new Vector3(r, d, i / rows.length)),
    false,
    'catmullrom',
    0.32
  )
  return Array.from({ length: count + 1 }, (_, i) => {
    const u = i / count
    const { x: r, y: d } = girth.getPoint(u)
    return [...path.getPoint(u).toArray(), Math.max(0.001, r), Math.max(0.001, d)]
  })
}

function shape(m, rows, dye, sides) {
  return sweep(m, stations(m, rows), dye, sides)
}

function coat(m, sides) {
  const rows = stations(m, [
    [0.014, 0.001, 0, 0.013, 0.01],
    [0.019, 0.009, 0, 0.062, 0.049],
    [0.013, 0.048, 0, 0.133, 0.111],
    [0.006, 0.106, 0, 0.142, 0.143],
    [0.009, 0.177, 0, 0.117, 0.126],
    [0.006, 0.244, 0, 0.114, 0.111],
    [-0.008, 0.326, 0, 0.119, 0.124],
    [-0.021, 0.402, -0.004, 0.116, 0.143],
    [-0.039, 0.465, -0.006, 0.105, 0.151],
    [-0.055, 0.502, -0.007, 0.074, 0.093],
    [-0.067, 0.531, -0.007, 0.049, 0.051],
    [-0.086, 0.564, -0.006, 0.047, 0.047],
    [-0.093, 0.587, -0.004, 0.036, 0.034],
  ])
  const g = rings(
    m,
    rows.length,
    sides,
    (i, a) => {
      const [x, y, z, width, depth] = rows[i]
      const c = Math.cos(a),
        s = Math.sin(a)
      const folds =
        bell((y - 0.126) / 0.086) * (0.03 * Math.sin(11 * a - 19 * y) + 0.025 * Math.sin(7 * a + 22 * y))
      const shoulder = 0.012 * bell((y - 0.446) / 0.06) * bell((c - 0.49) / 0.37)
      const chest = 0.01 * bell((y - 0.382) / 0.068) * bell((c + 0.68) / 0.26)
      return [x + (width * (1 + folds) + shoulder + chest) * c, y, z - depth * (1 + folds) * s]
    },
    (x, y, z) => {
      const crest = bell((y - 0.468 + 0.32 * x) / 0.023) * bell((z - 0.093) / 0.078)
      const seam = bell((y - 0.196 + 0.16 * x + 0.25 * z) / 0.008)
      const brocade = 0.51 + 0.31 * fb(127 * x - 73 * z, 130 * y)
      return wool(x, y, z).lerp(iron(x, y, z, 0.28 * crest + 0.17 * seam), brocade)
    }
  )
  nativeSpan(g, supporting(), 4, sides, 0, undefined, null, Math.PI)
  const surface = surfaceSampler(g, 0.15, 0.54)
  const p = (x, y, lift) => [x, y, surface(x, y, 0.075) + lift]
  m.curl(
    [p(-0.076, 0.481, 0.001), p(-0.021, 0.482, 0.002), p(0.027, 0.465, 0.004), p(0.059, 0.432, 0.002)],
    [0.001, 0.004, 0.0045, 0.001],
    (x, y, z) => iron(x, y, z, 0.22 + 0.1 * Math.sin(137 * x + 78 * y)),
    20,
    7
  )
}

function thighs(m, sides) {
  for (const side of [1, -1]) {
    const shift = side < 0 ? 0.044 : 0
    const p = (x, y, z, r, d) => [x + shift, y, side * z, r, d]
    shape(
      m,
      [
        p(0.047, 0.91, 0.055, 0.009, 0.009),
        p(0.063, 0.866, 0.139, 0.073, 0.058),
        p(0.064, 0.807, 0.221, 0.074, 0.049),
        p(0.054, 0.752, 0.263, 0.066, 0.044),
        p(0.048, 0.69, 0.303, 0.058, 0.043),
        p(0.042, 0.625, 0.328, 0.049, 0.041),
        p(0.029, 0.569, 0.336, 0.049, 0.04),
        p(0.004, 0.524, 0.339, 0.035, 0.035),
        p(-0.047, 0.469, 0.342, 0.034, 0.032),
        p(-0.081, 0.419, 0.342, 0.032, 0.029),
        p(-0.108, 0.369, 0.346, 0.025, 0.025),
        p(-0.13, 0.333, 0.348, 0.024, 0.027),
        p(-0.163, 0.312, 0.349, 0.022, 0.025),
        p(-0.21, 0.3, 0.347, 0.015, 0.021),
        p(-0.239, 0.294, 0.345, 0.004, 0.004),
      ],
      (x, y, z) => {
        const knee = bell((y - 0.576) / 0.055) * bell((x - shift - 0.017 - 0.4 * (y - 0.576)) / 0.035)
        const shin = bell((y - 0.431) / 0.026) * bell((x - shift + 0.081 - 0.76 * (y - 0.431)) / 0.022)
        const front = smooth(z, 0.322, 0.366)
        const brush = 1.43 + 0.27 * fb(132 * x + 43 * y, 69 * y) + 0.1 * Math.sin(236 * x - 113 * y)
        const stroke = clamp((knee + 0.86 * shin) * front * brush)
        const toe = bell((x + 0.216 - shift) / 0.031) * bell((y - 0.309) / 0.023)
        return iron(x, y, z, 0.28 * toe)
          .lerp(ochre, stroke)
          .lerp(firelight, 0.46 * stroke ** 4)
      },
      sides
    )
    const steps = m.world.cpu ? 2 : 4
    nativeSpan(m.shapes.at(-1), supporting(), 2, sides, 0, 11 * steps, 6 * steps)
    const thread = (x, y, z) => wool(x, y, z).lerp(oxide, 0.15)
    m.curl(
      [
        [0.085 + shift, 0.777, side * 0.278],
        [0.083 + shift, 0.706, side * 0.329],
        [0.067 + shift, 0.634, side * 0.349],
        [0.036 + shift, 0.556, side * 0.359],
        [0.001 + shift, 0.504, side * 0.365],
      ],
      [0.001, 0.002, 0.0024, 0.002, 0.001],
      thread,
      19,
      7
    )
  }
}

function features(m, sides) {
  const rows = stations(m, [
    [-0.047, -0.09, 0, 0.015, 0.018],
    [-0.046, -0.078, 0, 0.035, 0.032],
    [-0.04, -0.057, 0, 0.047, 0.043],
    [-0.036, -0.039, 0, 0.052, 0.052],
    [-0.026, -0.019, 0, 0.062, 0.056],
    [-0.018, 0.003, 0, 0.063, 0.058],
    [-0.012, 0.022, 0, 0.067, 0.056],
    [-0.006, 0.041, 0, 0.065, 0.053],
    [0.002, 0.062, 0, 0.05, 0.042],
    [0.007, 0.08, 0, 0.022, 0.024],
    [0.007, 0.087, 0, 0.002, 0.002],
  ])
  const g = rings(
    m,
    rows.length,
    sides,
    (i, a) => {
      const [x, y, , r, d] = rows[i]
      const c = Math.cos(a),
        s = Math.sin(a)
      const nose = bell((y + 0.027) / 0.011) * 0.028 + bell((y + 0.009) / 0.027) * 0.013
      const sockets = 0.011 * bell((y - 0.004) / 0.013) * bell((c + 0.8) / 0.16)
      const cheek =
        0.009 * bell((y + 0.021) / 0.017) * bell((c + 0.54) / 0.25) -
        0.004 * bell((y + 0.044) / 0.012) * bell((c + 0.45) / 0.27)
      const lips = 0.006 * bell((y + 0.052) / 0.009) * Math.max(0, -c) ** 15
      return [x + r * c - nose * Math.max(0, -c) ** 20 + sockets - lips, y, -(d + cheek - sockets) * s]
    },
    flesh
  )
  fitProfile(g, 0.096, 0.004, -0.016)
  const surface = surfaceSampler(g, -0.087, 0.029)
  for (const side of [-1, 1]) {
    const p = (x, y, rise = 0) => [x, y, side * (surface(x, y, 0.009) + rise)]
    m.curl(
      [p(-0.08, 0.012), p(-0.068, 0.015, 0.003), p(-0.056, 0.018, 0.002), p(-0.044, 0.015)],
      [0.0016, 0.0041, 0.004, 0.001],
      (x, y, z) => flesh(x, y, z).lerp(skin, 0.23),
      16,
      7
    )
    m.oval(p(-0.104, -0.032, 0.001), [0.006, 0.0027, 0.0015], 0x39271d, [0, side * 0.8, -0.28], 12)
    m.curl(
      [
        p(-0.092, -0.053, -0.0006),
        p(-0.088, -0.054, 0.0003),
        p(-0.078, -0.056, 0.0003),
        p(-0.066, -0.055, -0.001),
      ],
      [0.0012, 0.00115, 0.0015, 0.0006],
      0x332019,
      13,
      7
    )
    m.curl(
      [p(-0.087, -0.058, -0.001), p(-0.082, -0.06, -0.0005), p(-0.072, -0.06, -0.001)],
      [0.001, 0.0016, 0.0006],
      0x64412e,
      11,
      6
    )
  }
  return surface
}

function eyelids(m, surface) {
  for (const side of [-1, 1]) {
    const p = (x, y, rise = 0) => [x, y, side * (surface(x, y, 0.009) + rise)]
    const eye = p(-0.064, 0.003, 0.001)
    m.oval(eye, [0.0145, 0.0041, 0.004], 0x3b3026, [0, side * 0.65, -0.09], 15)
    m.oval(p(-0.07, 0.003, 0.004), [0.005, 0.0038, 0.0028], 0x211914, [0, side * 0.68, 0], 12)
    m.oval(p(-0.072, 0.004, 0.0058), [0.00165, 0.0014, 0.0012], 0xa68d67)
    m.curl(
      [p(-0.077, 0.002), p(-0.068, 0.007, 0.003), p(-0.057, 0.007, 0.003), p(-0.05, 0.003)],
      [0.001, 0.0027, 0.0023, 0.001],
      0x4b372a,
      13,
      7
    )
  }
  for (const g of m.shapes) g.translate(0, -0.003, 0)
}

function cap(m, sides) {
  const rows = stations(m, [
    [0.008, 0.02, 0.069, 0.062, 0.052],
    [0.004, 0.027, 0.067, 0.081, 0.063],
    [0.003, 0.033, 0.059, 0.082, 0.064],
    [0.003, 0.051, 0.041, 0.078, 0.063],
    [0.005, 0.071, 0.026, 0.067, 0.055],
    [0.006, 0.089, 0.01, 0.049, 0.043],
    [0.005, 0.103, 0.005, 0.028, 0.027],
    [0.004, 0.109, 0, 0.002, 0.002],
  ])
  rings(
    m,
    rows.length,
    sides,
    (i, a) => {
      const [x, y, skirt, width, depth] = rows[i]
      const c = Math.cos(a)
      return [x + width * c, y - skirt * smooth(c, -0.27, 0.79), -depth * Math.sin(a)]
    },
    (x, y, z, i) => {
      const shine = bell((x + 0.053 - 0.3 * y) / 0.027) * bell((y - 0.062) / 0.036)
      const lip = bell((Math.floor(i / sides) - (m.world.cpu ? 2 : 4)) / 1.6) * bell((z - 0.042) / 0.025)
      return iron(x, y, z, 0.18 * shine + 0.15 * lip)
    }
  )
}

function arm(m, end, sleeve, sides) {
  const p = (t, r, d) => [end[0] * t, end[1] * t, end[2] * t, r, d]
  const profile = sleeve
    ? [
        p(-0.157, 0.01, 0.012),
        p(-0.04, 0.042, 0.041),
        p(0.16, 0.051, 0.048),
        p(0.36, 0.048, 0.043),
        p(0.55, 0.041, 0.037),
        p(0.77, 0.034, 0.034),
        p(1.07, 0.033, 0.028),
        p(1.14, 0.015, 0.015),
      ]
    : [
        p(-0.12, 0.014, 0.014),
        p(0.03, 0.031, 0.029),
        p(0.25, 0.038, 0.031),
        p(0.47, 0.033, 0.028),
        p(0.73, 0.026, 0.024),
        p(0.9, 0.022, 0.019),
        p(1.05, 0.021, 0.018),
      ]
  shape(
    m,
    profile,
    (x, y, z) => {
      const ridge = bell((y - 0.025 - 0.12 * x) / 0.013)
      const stitch = 0.27 * ridge * (0.55 + 0.27 * Math.sin(151 * x + 31 * z))
      return sleeve ? wool(x, y, z) : iron(x, y, z, stitch)
    },
    sides
  )
  nativeSpan(m.shapes.at(-1), supporting(), sleeve ? 7 : 8, sides)
  if (!sleeve) {
    const [x, y, z] = end
    m.oval([0.86 * x, 0.86 * y + 0.015, 0.86 * z], [0.009, 0.0045, 0.007], bronze, [0, 0, 0], 13)
  }
}

function hands(part, forearm, wrist, near) {
  const palm = part(
    near ? 'Ближняя кисть тёмного всадника' : 'Дальняя кисть тёмного всадника',
    (m) => {
      m.oval([-0.02, -0.002, 0], [0.036, 0.022, 0.026], flesh, [0, 0.065, -0.15], 20)
      nativePad(m.shapes[0], supporting())
      m.curl(
        [
          [-0.008, 0.008, 0.016],
          [-0.022, 0.026, 0.025],
          [-0.041, 0.02, 0.022],
          [-0.053, 0.011, 0.017],
        ],
        [0.007, 0.009, 0.008, 0.004],
        flesh,
        15,
        8
      )
      tubeDigit(m.shapes.at(-1), supporting(), 0)
    },
    forearm,
    wrist
  )
  const fingers = Array.from({ length: 4 }, (_, i) => {
    const reach = [0.036, 0.04, 0.037, 0.028][i]
    const spread = (1.5 - i) * (near ? 0.003 : 0.0018)
    return part(
      `Тёмный всадник, ${near ? 'ближний' : 'дальний'} палец ${i + 1}`,
      (m) => {
        const bend = near ? 1 : 1.4
        m.curl(
          [
            [0.006, 0, 0],
            [-0.01, 0.001, 0.35 * spread],
            [-0.68 * reach, -0.007 * bend, 0.78 * spread],
            [-reach, -0.022 * bend, spread],
            [-0.86 * reach, -0.027 * bend, spread],
          ],
          [0.0048, 0.0058, 0.0056, 0.0048, 0.0021],
          flesh,
          13,
          7
        )
        tubeDigit(m.shapes.at(-1), supporting(), i + 1)
        m.oval(
          [-0.93 * reach, -0.022 * bend, spread + 0.003],
          [0.0042, 0.0026, 0.0027],
          0x80614b,
          [0, 0, -0.55],
          10
        )
      },
      palm,
      [-0.038 + 0.003 * i, -0.002 - 0.002 * i, 0.0205 - 0.013 * i]
    )
  })
  return { palm, fingers }
}

function anchor(parent, name, p) {
  const point = new Object3D()
  point.name = name
  point.position.fromArray(p)
  parent.add(point)
  return point
}

function jaw(mesh) {
  const { position } = mesh.geometry.attributes
  const profile = []
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i)
    const weight = smooth(-y, 0.054, 0.071) * smooth(-x, 0.024, 0.09)
    if (weight > 0.001) profile.push([i, x, y, weight])
  }
  position.setUsage(DynamicDrawUsage)
  mesh.geometry.computeBoundingSphere()
  mesh.geometry.boundingSphere.radius += 0.014
  return (air) => {
    for (const [i, x, y, weight] of profile) {
      position.setX(i, x + 0.0019 * weight * air)
      position.setY(i, y - 0.0085 * weight * air)
    }
    position.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }
}

export function emberRider(w, parent) {
  const root = new Group()
  root.name = 'Тёмный всадник замыкает мост'
  parent.add(root)
  const sides = w.cpu ? 14 : 30
  const part = (name, draw, on, p) => {
    const m = new Model(w, 1569, 211, name)
    draw(m)
    return mount(m, on, p)
  }
  const seat = anchor(root, 'Опора тёмного всадника', saddle)
  part('Посадка тёмного всадника, колено и поножи', (m) => thighs(m, sides), root, [0, 0, 0])
  const trunk = part('Тёмный кафтан и плечи всадника', (m) => coat(m, 2 * sides), seat, [0, 0, 0])
  const head = anchor(trunk, 'Наклон головы тёмного всадника', [-0.101, 0.615, -0.003])
  let faceSurface
  const face = part(
    'Лицо тёмного всадника',
    (m) => {
      faceSurface = features(m, 2 * sides)
    },
    head,
    [0, 0, 0]
  )
  const eyes = part('Глаза и веки тёмного всадника', (m) => eyelids(m, faceSurface), head, [0, 0.003, 0])
  part('Воронёное наголовье тёмного всадника', (m) => cap(m, sides), head, [0, 0, 0])
  const mouth = anchor(head, 'Выдох тёмного всадника', [-0.101, -0.055, 0])
  const breathe = jaw(face)

  const arms = [1, -1].map((side) => {
    const near = side > 0
    const [shoulder, elbow, wrist] = near
      ? [
          [-0.019, 0.443, 0.122],
          [0.036, -0.209, 0.06],
          [-0.195, 0.014, 0.02],
        ]
      : [
          [-0.049, 0.437, -0.11],
          [0.019, -0.217, -0.072],
          [-0.199, -0.007, 0.01],
        ]
    const sleeve = part(
      near ? 'Ближний рукав тёмного всадника' : 'Дальний рукав тёмного всадника',
      (m) => arm(m, elbow, true, sides),
      trunk,
      shoulder
    )
    const forearm = part(
      near ? 'Ближний тёмный наруч' : 'Дальний тёмный наруч',
      (m) => arm(m, wrist, false, sides),
      sleeve,
      elbow
    )
    return { sleeve, forearm, ...hands(part, forearm, wrist, near) }
  })
  const [near, far] = arms
  const rein = anchor(far.palm, 'Повод в дальней кисти тёмного всадника', [-0.063, -0.015, -0.004])
  const metal = anchor(far.forearm, 'Крепление тёмного наруча', [-0.171, 0.009, 0.008])
  const cue = [period, 1.95]
  const metalCue = [period, 3.3]

  let lastAir = 0
  w.animate.push((time) => {
    const t = MathUtils.euclideanModulo(time, period)
    const breath = 0.65 * Math.sin((TAU * 4 * t) / period) + 0.35 * Math.sin((TAU * 5 * t) / period)
    const notice = pulse(t, 0.68, 1.36, 2.01, 2.47)
    const air = pulse(t, 1.65, 1.95, 2.07, 2.4)
    const draw = pulse(t, 2.63, 3.3, 3.53, 4.33)
    const listen = pulse(t, 4.35, 4.62, 5.08, 6.13)
    const glance = pulse(t, 12.35, 13.18, 13.53, 15.09)
    const blink = Math.max(pulse(t, 1.33, 1.46, 1.49, 1.63), pulse(t, 4.49, 4.57, 4.61, 4.82))
    eyes.scale.y = 1 - 0.78 * blink - 0.16 * notice
    trunk.rotation.set(
      0.009 * breath - 0.022 * draw,
      0.025 * notice - 0.016 * listen,
      0.008 * breath + 0.029 * draw
    )
    head.rotation.set(
      0.039 * listen - 0.02 * air,
      0.12 * notice + 0.16 * glance,
      0.075 * notice - 0.066 * listen + 0.041 * glance
    )
    if (air !== lastAir) {
      breathe(air)
      mouth.position.y = -0.055 - 0.003 * air
      lastAir = air
    }
    far.sleeve.rotation.set(-0.06 * draw, 0.017 * listen, 0.124 * draw)
    far.forearm.rotation.set(0.045 * draw, -0.079 * draw, -0.051 * draw)
    far.palm.rotation.set(0.064 * draw, 0.03 * listen, 0.097 * draw)
    near.sleeve.rotation.set(0.026 * listen, -0.012 * notice, 0.022 * breath)
    near.forearm.rotation.set(-0.027 * air, 0.046 * listen, -0.118 * listen + 0.02 * breath)
    near.palm.rotation.set(-0.07 * listen, -0.035 * notice, 0.093 * listen)
    for (let i = 0; i < far.fingers.length; i++) {
      far.fingers[i].rotation.z = (0.08 + 0.017 * i) * draw
      near.fingers[i].rotation.z = (0.15 + 0.036 * i) * listen
    }
  })

  return { root, seat, rein, mouth, metal, cue, metalCue }
}
