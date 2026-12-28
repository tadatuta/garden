import { DynamicDrawUsage, CatmullRomCurve3, Group, MathUtils, Object3D, Vector3 } from 'three'
import { clamp, color, fb, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const period = 21.8
const headPivot = [-0.445, 0.598, 0]
const jawPivot = [-0.597, 0.553, 0]
const soot = color(0x171916)
const umber = color(0x4b3b2c)
const shale = color(0x555951)
const silver = color(0xb6bcb1)
const chalk = color(0xe2ddc6)
const bell = (x) => Math.exp(-(x ** 2))
const ease = MathUtils.smoothstep

// Upper and lower contours of the beast left of the bridge (1435, 215).
// Width tapers through the unseen flank, with the withers above the ribs.
const profile = [
  [-0.944, 0.609, 0.597, 0.001],
  [-0.922, 0.638, 0.581, 0.044],
  [-0.848, 0.662, 0.581, 0.057],
  [-0.771, 0.694, 0.564, 0.073],
  [-0.687, 0.675, 0.546, 0.093],
  [-0.593, 0.665, 0.51, 0.106],
  [-0.485, 0.683, 0.451, 0.131],
  [-0.372, 0.742, 0.36, 0.174],
  [-0.265, 0.775, 0.294, 0.211],
  [-0.164, 0.775, 0.263, 0.222],
  [0.02, 0.76, 0.242, 0.219],
  [0.19, 0.766, 0.231, 0.228],
  [0.31, 0.75, 0.227, 0.219],
  [0.438, 0.704, 0.24, 0.205],
  [0.549, 0.637, 0.266, 0.185],
  [0.651, 0.586, 0.337, 0.142],
  [0.721, 0.564, 0.435, 0.078],
  [0.752, 0.549, 0.477, 0.021],
  [0.765, 0.525, 0.521, 0.001],
]

function bodyCoat(x, y, z) {
  const withers = bell((x + 0.33) / 0.22) * bell((y + 0.19 * z - 0.733) / 0.046)
  const blaze = bell((x + 0.833) / 0.121) * bell((y - 0.652) / 0.034)
  const throat = bell((x + 0.49 + 0.45 * (y - 0.45)) / 0.18) * bell((y - 0.55) / 0.14)
  const ribs = bell((x - 0.04) / 0.35) * bell((y - 0.43) / 0.15)
  const haunch = bell((x - 0.49) / 0.17) * bell((y - 0.51) / 0.13)
  const stroke = Math.sin(79 * z - 29 * y + 4.2 * x + 1.9 * Math.sin(18 * y + 4 * x))
  const varnish = 0.83 + 0.12 * stroke + 0.19 * fb(29 * x + 12 * y, 52 * y + 29 * z)
  const light = clamp((0.98 * withers + 1.48 * blaze) * varnish * (z > 0 ? 1 : 0.77))
  return soot
    .clone()
    .lerp(umber, 0.09 + 0.17 * ribs + 0.15 * haunch)
    .lerp(shale, 0.36 * throat + 0.21 * haunch + 0.14 * ribs * (0.6 + 0.4 * stroke))
    .lerp(silver, light)
    .lerp(chalk, 0.66 * blaze * ease(y, 0.609, 0.655))
    .multiplyScalar(0.89 + 0.23 * y + 0.055 * stroke)
}

// Interpolate the cross sections by length along x. The wither and hip
// rise through the same surface as the neck and the seated part of the back.
function body(m) {
  const steps = m.world.cpu ? 3 : 6
  const rows = (profile.length - 1) * steps + 1
  const sections = Array.from({ length: rows }, (_, j) => {
    const lower = Math.min(profile.length - 2, Math.floor(j / steps))
    const t = j / steps - lower
    const a = profile[Math.max(0, lower - 1)]
    const b = profile[lower]
    const c = profile[lower + 1]
    const d = profile[Math.min(profile.length - 1, lower + 2)]
    const dx = c[0] - b[0]
    return b.map((start, i) => {
      const end = c[i]
      const rise = (dx * (end - a[i])) / (c[0] - a[0])
      const fall = (dx * (d[i] - start)) / (d[0] - b[0])
      return mix(start, end, t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * rise - t * fall)
    })
  })
  rings(
    m,
    rows,
    m.world.cpu ? 26 : 54,
    (j, a) => {
      const [x, top, bottom, width] = sections[j]
      const up = Math.cos(a)
      const side = Math.sin(a)
      const blade = bell((x + 0.25 + 0.14 * up) / 0.115) * bell((up - 0.32) / 0.57)
      const ribs = bell((x - 0.018) / 0.35) * bell((up + 0.18) / 0.67)
      const hollow = bell((x - 0.34) / 0.14) * bell((up + 0.41) / 0.43)
      const hip = bell((x - 0.51) / 0.16) * bell((up - 0.17) / 0.52)
      const roll = (top + bottom) / 2 + ((top - bottom) * up) / 2
      const depth = 0.91 + 0.14 * up + 0.16 * blade + 0.16 * hip - 0.13 * hollow
      return [x, roll, width * side * (depth + 0.024 * ribs * Math.cos(43 * x - 1.8 * up))]
    },
    bodyCoat
  )
}

function taper(m, stations, dye, axis, sides = 22, density = 5) {
  const curve = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)))
  const count = density * (stations.length - 1)
  const sections = Array.from({ length: count + 1 }, (_, i) => {
    const j = Math.min(stations.length - 2, Math.floor(i / density))
    const t = i / density - j
    const a = stations[j]
    const b = stations[j + 1]
    return [...curve.getPoint(i / count).toArray(), mix(a[3], b[3], t), mix(a[4], b[4], t)]
  })
  return sweep(m, sections, dye, m.world.cpu ? Math.ceil(sides / 2) : sides, axis)
}

const legs = [
  // Raked leading foreleg, close foreleg, diagonally tucked hind foot, close hind foot.
  [
    [-0.334, 0.47, -0.125, 0.092, 0.072],
    [-0.389, 0.365, -0.143, 0.074, 0.054],
    [-0.396, 0.234, -0.143, 0.042, 0.035],
    [-0.468, 0.119, -0.15, 0.034, 0.028],
    [-0.494, 0.039, -0.16, 0.032, 0.023],
    [-0.535, 0.022, -0.16, 0.021, 0.038],
  ],
  [
    [-0.24, 0.515, 0.103, 0.112, 0.102],
    [-0.207, 0.402, 0.153, 0.094, 0.075],
    [-0.203, 0.298, 0.162, 0.062, 0.052],
    [-0.239, 0.186, 0.166, 0.046, 0.036],
    [-0.242, 0.064, 0.18, 0.032, 0.03],
    [-0.281, 0.024, 0.182, 0.022, 0.038],
  ],
  [
    [0.49, 0.437, -0.108, 0.127, 0.091],
    [0.397, 0.34, -0.137, 0.093, 0.061],
    [0.38, 0.255, -0.155, 0.068, 0.048],
    [0.45, 0.132, -0.173, 0.031, 0.031],
    [0.398, 0.063, -0.168, 0.025, 0.026],
    [0.339, 0.022, -0.164, 0.022, 0.038],
  ],
  [
    [0.553, 0.545, 0.095, 0.127, 0.084],
    [0.518, 0.405, 0.137, 0.115, 0.084],
    [0.512, 0.304, 0.157, 0.079, 0.061],
    [0.643, 0.207, 0.172, 0.053, 0.044],
    [0.721, 0.099, 0.162, 0.036, 0.032],
    [0.707, 0.049, 0.158, 0.03, 0.027],
    [0.692, 0.024, 0.16, 0.023, 0.037],
  ],
]

function paws(m) {
  for (const stations of legs) {
    const [x, y, z] = stations.at(-1)
    const coat = (u, v, d) => {
      const shin = bell((u - x - 0.15 * v) / 0.046) * bell((v - 0.14) / 0.13)
      const warm = 0.18 + 0.18 * Math.sin(23 * u - 12 * v + 19 * d) ** 2
      return bodyCoat(u, v, d)
        .lerp(umber, warm)
        .lerp(shale, 0.31 * shin)
    }
    const g = taper(m, stations, coat, [0, 0, 1], 22, m.world.cpu ? 3 : 5)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0.003, p.getY(i)))
    g.computeVertexNormals()
    m.oval([x + 0.004, y, z], [0.054, y, 0.041], coat, [0, 0, 0], 22)
    for (const digit of [-1, 0, 1]) {
      const offset = 0.023 * digit
      const tip = x - 0.037 + 0.008 * Math.abs(digit)
      m.oval([tip, 0.013, z + offset], [0.028, 0.013, 0.014], coat, [0, 0.14 * digit, 0], 14)
    }
  }
}

function face(m) {
  for (const side of [-1, 1]) {
    const z = side * 0.082
    m.oval([-0.708, 0.628, z], [0.028, 0.013, 0.008], 0x211f19, [0, 0, -0.12], 18)
    m.oval([-0.714, 0.628, z + 0.005 * side], [0.011, 0.008, 0.004], 0x68523b, [0, 0, 0], 18)
    m.oval([-0.717, 0.628, z + 0.009 * side], [0.005, 0.007, 0.002], 0x171613)
    m.curl(
      [
        [-0.734, 0.627, z],
        [-0.719, 0.641, z + 0.006 * side],
        [-0.697, 0.638, z],
        [-0.686, 0.631, z],
      ],
      [0.002, 0.005, 0.003, 0.001],
      0x8b8b7a,
      16
    )
    m.oval([-0.915, 0.612, 0.043 * side], [0.019, 0.007, 0.006], 0x24231d, [0, 0, 0.48], 18)
    m.curl(
      [
        [-0.599, 0.646, 0.086 * side],
        [-0.575, 0.678, 0.103 * side],
        [-0.546, 0.698, 0.095 * side],
        [-0.539, 0.688, 0.086 * side],
      ],
      [0.022, 0.018, 0.009, 0.001],
      bodyCoat,
      18,
      10
    )
  }
}

function lowerJaw(m) {
  taper(
    m,
    [
      [-0.924, 0.58, 0, 0.002, 0.005],
      [-0.891, 0.571, 0, 0.016, 0.044],
      [-0.795, 0.568, 0, 0.022, 0.052],
      [-0.705, 0.549, 0, 0.03, 0.067],
      [-0.613, 0.53, 0, 0.034, 0.086],
      [-0.552, 0.536, 0, 0.024, 0.064],
      [-0.524, 0.539, 0, 0.001, 0.001],
    ],
    (x, y, z) => bodyCoat(x, y, z).lerp(color(0x30231e), ease(y, 0.551, 0.588) * 0.53),
    [0, 0, 1]
  )
}

function tail(m) {
  taper(
    m,
    [
      [0.658, 0.524, -0.008, 0.058, 0.067],
      [0.765, 0.537, -0.007, 0.044, 0.043],
      [0.881, 0.559, -0.016, 0.026, 0.031],
      [1.016, 0.579, -0.011, 0.019, 0.023],
      [1.18, 0.575, 0.009, 0.014, 0.017],
      [1.338, 0.546, 0.033, 0.011, 0.013],
      [1.51, 0.486, 0.063, 0.009, 0.009],
      [1.659, 0.424, 0.082, 0.006, 0.007],
      [1.795, 0.383, 0.094, 0.001, 0.001],
    ],
    (x, y, z) => soot.clone().lerp(umber, 0.28 + 0.13 * Math.sin(23 * x + 38 * z) + 0.12 * y),
    [0, 0, 1],
    18,
    m.world.cpu ? 5 : 8
  )
}

function anchor(parent, name, point) {
  const o = new Object3D()
  o.name = name
  o.position.set(...point)
  parent.add(o)
  return o
}

function deform(object) {
  const g = object.geometry
  const vertices = g.attributes.position
  vertices.setUsage(DynamicDrawUsage)
  const rest = vertices.array.slice()
  g.computeBoundingSphere()
  g.boundingSphere.radius += 0.18
  const p = new Vector3()
  return (shape) => {
    for (let i = 0; i < vertices.count; i++) {
      p.fromArray(rest, 3 * i)
      shape(p)
      vertices.setXYZ(i, p.x, p.y, p.z)
    }
    vertices.needsUpdate = true
    g.computeVertexNormals()
  }
}

export function longtail(w, root) {
  const animal = new Group()
  animal.name = 'Длиннохвостый зверь у колеса'
  root.add(animal)
  const part = (name, sculpt, parent = animal, at = [0, 0, 0]) => {
    const m = new Model(w, 1423, 223, name)
    sculpt(m)
    for (const geometry of m.shapes) geometry.translate(-at[0], -at[1], -at[2])
    return mount(m, parent, at)
  }
  const skin = part('Хребет и лопатки', body)
  part('Стойка лап', paws)
  const head = part('Морда', face, animal, headPivot)
  const jaw = part('Нижняя челюсть', lowerJaw, head, jawPivot)
  jaw.position.sub(new Vector3(...headPivot))
  const whip = part('Тонкий хвост', tail)

  const mouth = anchor(jaw, 'Дыхание зверя', [-0.901 - jawPivot[0], 0.577 - jawPivot[1], 0])
  const seat = anchor(animal, 'Опора всадника', [0.02, 0.76, 0])
  const feet = legs.map((stations, i) => {
    const [x, , z] = stations.at(-1)
    return anchor(animal, `Опора лапы ${i + 1}`, [x, 0, z])
  })
  const settleSkin = deform(skin)
  const flickTail = deform(whip)
  const pivot = new Vector3(...headPivot)
  const bent = new Vector3()

  animal.userData = { mouth, seat, feet, voiceCue: [period, 7.56] }
  let previousPhase = 0
  // The far silhouette only needs occasional updates. Keep the head,
  // jaw and voice on the same tick as the deforming neck.
  const centre = new Vector3()
  let previous = -Infinity
  w.animate.push((t, eye) => {
    if (eye && t > previous && t - previous < 0.16) {
      const d = eye.distanceToSquared(animal.getWorldPosition(centre))
      if (d > 32 ** 2 || (d > 14 ** 2 && t - previous < 0.07)) return
    }
    previous = t
    const phase = MathUtils.euclideanModulo(t, period)
    if (phase === previousPhase) return
    previousPhase = phase
    const listen = pulse(phase, 3.5, 4.66, 5.86, 7.06)
    const snort = pulse(phase, 7.4, 7.61, 7.79, 8.28)
    const glance = pulse(phase, 12.3, 13.73, 14.61, 16.55)
    const flick = pulse(phase, 9.33, 9.73, 9.86, 11.01)
    const breathe = 0.5 * (1 - Math.cos((TAU * 4 * phase) / period))
    head.rotation.set(0.017 * glance, -0.024 * listen + 0.065 * glance, -0.036 * listen + 0.041 * snort)
    jaw.rotation.z = 0.094 * snort + 0.019 * breathe
    settleSkin((p) => {
      const neck = 1 - ease(p.x, -0.645, -0.442)
      const rib = bell((p.x - 0.05) / 0.31) * ease(p.y, 0.27, 0.41) * (1 - ease(p.y, 0.54, 0.71))
      p.z *= 1 + 0.053 * rib * (0.7 * breathe + 0.3 * snort)
      if (neck > 0) p.lerp(bent.copy(p).sub(pivot).applyQuaternion(head.quaternion).add(pivot), neck)
    })
    flickTail((p) => {
      const free = ease(p.x, 0.745, 1.795)
      p.y += free * (0.05 * flick + 0.013 * breathe)
      p.z += free * (0.106 * flick * Math.cos(8 * phase - 5.4 * p.x) + 0.045 * glance)
    })
  })
  return animal
}
