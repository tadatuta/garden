import { CatmullRomCurve3, DynamicDrawUsage, Group, MathUtils, Object3D, Vector3 } from 'three'
import { color, fb, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

const period = 21.8
const smooth = MathUtils.smoothstep
const bell = (x) => Math.exp(-(x ** 2))
const soot = color(0x282a24)
const ash = color(0x777d74)
const light = color(0xc0c3aa)
const plate = color(0xa0a99e)
const ember = color(0xcf6c25)
const poll = new Vector3(-0.765, 0.946, 0)

// The profile runs from the lowered upper lip through the poll and withers.
// The withers give way to the same saddle height as the leading mount.
const profile = [
  [-1.021, 0.613, 0.609, 0.002],
  [-1.015, 0.659, 0.575, 0.035],
  [-0.988, 0.711, 0.557, 0.055],
  [-0.953, 0.765, 0.57, 0.06],
  [-0.913, 0.834, 0.606, 0.065],
  [-0.871, 0.911, 0.646, 0.079],
  [-0.822, 0.967, 0.658, 0.097],
  [-0.768, 0.987, 0.673, 0.108],
  [-0.707, 0.982, 0.645, 0.109],
  [-0.627, 0.959, 0.576, 0.124],
  [-0.533, 0.929, 0.491, 0.151],
  [-0.434, 0.895, 0.401, 0.174],
  [-0.338, 0.863, 0.338, 0.187],
  [-0.23, 0.822, 0.29, 0.217],
  [-0.122, 0.8, 0.305, 0.24],
  [0, 0.8, 0.298, 0.249],
  [0.159, 0.812, 0.306, 0.253],
  [0.296, 0.837, 0.343, 0.229],
  [0.41, 0.846, 0.321, 0.228],
  [0.533, 0.818, 0.359, 0.216],
  [0.634, 0.763, 0.413, 0.169],
  [0.704, 0.686, 0.458, 0.105],
  [0.739, 0.594, 0.52, 0.058],
  [0.753, 0.549, 0.547, 0.002],
]

function coat(x, y, z) {
  const stroke = Math.sin(141 * x + 230 * y + 39 * z + 2.5 * Math.sin(19 * y - 11 * x))
  const patches = fb(21 * x + 9 * y, 29 * y + 19 * z)
  const mottles = smooth(patches + 0.05 * stroke, 0.2, 0.74)
  const crest = bell((x + 0.53) / 0.26) * bell((y - 0.856 + 0.28 * (x + 0.53)) / 0.065)
  const rump = bell((x - 0.461) / 0.265) * smooth(y, 0.43, 0.83)
  const muzzle = bell((x + 1.005) / 0.078) * bell((y - 0.612) / 0.087)
  const blaze = bell((x + 0.859 + 0.49 * (0.903 - y)) / 0.026) * bell((y - 0.913) / 0.104)
  return soot
    .clone()
    .lerp(ash, 0.1 + 0.31 * mottles + 0.19 * crest + 0.29 * rump)
    .lerp(light, (0.59 * rump + 0.42 * blaze + 0.12 * crest) * (0.66 + 0.23 * patches + 0.11 * stroke))
    .lerp(soot, 0.32 * muzzle)
    .multiplyScalar(0.88 + 0.11 * y + 0.08 * stroke)
}

function skin(m) {
  const path = new CatmullRomCurve3(
    profile.map(([x, hi, lo]) => new Vector3(x, hi, lo)),
    false,
    'catmullrom'
  )
  const steps = m.world.cpu ? 3 : 7
  const rows = (profile.length - 1) * steps + 1
  const sections = Array.from({ length: rows }, (_, i) => {
    const k = Math.min(profile.length - 2, Math.floor(i / steps))
    const [x, top, bottom] = path.getPoint(i / (rows - 1)).toArray()
    return [x, top, bottom, mix(profile[k][3], profile[k + 1][3], i / steps - k)]
  })
  return rings(
    m,
    rows,
    m.world.cpu ? 32 : 64,
    (i, a) => {
      const [x, top, bottom, width] = sections[i]
      const c = Math.cos(a)
      const y = (top + bottom + (top - bottom) * c) / 2
      const jaw = bell((x + 0.79) / 0.071) * bell((y - 0.739) / 0.076)
      const throat = bell((x + 0.658) / 0.079) * bell((y - 0.662) / 0.098)
      const blade = bell((x + 0.292 - 0.29 * (y - 0.564)) / 0.107) * bell((y - 0.58) / 0.164)
      const girth = bell((x + 0.025) / 0.25) * bell((y - 0.453) / 0.12)
      const hip = bell((x - 0.455) / 0.14) * bell((y - 0.599) / 0.143)
      const tuck = bell((x - 0.294) / 0.08) * bell((y - 0.376) / 0.1)
      const bulge = 0.18 * jaw - 0.18 * throat + 0.11 * blade + 0.14 * hip - 0.17 * tuck
      return [
        x,
        y,
        width * Math.sin(a) * (1 + 0.047 * c + bulge + 0.027 * girth * Math.cos(44 * x + 8 * y)),
      ]
    },
    coat
  )
}

function taper(m, stations, dye, sides = 22) {
  const steps = m.world.cpu ? 3 : 6
  const count = (stations.length - 1) * steps
  const path = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)))
  return sweep(
    m,
    Array.from({ length: count + 1 }, (_, i) => {
      const k = Math.min(stations.length - 2, Math.floor(i / steps))
      const t = i / steps - k
      return [
        ...path.getPoint(i / count).toArray(),
        mix(stations[k][3], stations[k + 1][3], t),
        mix(stations[k][4], stations[k + 1][4], t),
      ]
    }),
    dye,
    m.world.cpu ? Math.ceil(sides / 2) : sides
  )
}

function leg(m, hind, side, end, sample) {
  const p = (x, y, z, fore, width) => [x, y, side * z, fore, width]
  const stride = side === 1 ? 0.041 : -0.041
  const stations = hind
    ? [
        p(0.471, 0.724, 0.106, 0.001, 0.002),
        p(0.469, 0.627, 0.132, 0.138, 0.117),
        p(0.45, 0.511, 0.15, 0.127, 0.101),
        p(0.414, 0.404, 0.166, 0.091, 0.071),
        p(0.453 + stride, 0.31, 0.169, 0.055, 0.045),
        p(0.502 + stride, 0.228, 0.169, 0.038, 0.033),
        p(0.494 + stride, 0.183, 0.171, 0.026, 0.026),
        p(end + 0.008, 0.083, 0.175, 0.028, 0.027),
      ]
    : [
        p(-0.241, 0.684, 0.103, 0.003, 0.003),
        p(-0.272, 0.584, 0.137, 0.106, 0.107),
        p(-0.316, 0.464, 0.147, 0.092, 0.073),
        p(-0.317, 0.371, 0.158, 0.065, 0.052),
        p(-0.365 - stride, 0.252, 0.171, 0.042, 0.037),
        p(-0.367 - stride, 0.207, 0.172, 0.034, 0.032),
        p(-0.364 - stride, 0.157, 0.172, 0.024, 0.028),
        p(end + 0.01, 0.083, 0.175, 0.029, 0.027),
      ]
  stations.push(p(end, 0.055, 0.176, 0.032, 0.031), p(end - 0.018, 0.032, 0.176, 0.026, 0.028))
  const limb = taper(m, stations, (x, y, z) =>
    coat(x, y, z).lerp(soot, 0.45 * (1 - smooth(y, 0.07, 0.35)))
  )
  const { position, normal } = limb.attributes
  const n = new Vector3(),
    v = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    if (y < 0.34 || Math.abs(z) < 0.08) continue
    const depth = sample(x, y, NaN)
    const distance = Math.abs(depth - Math.abs(z))
    if (!(distance < 0.047)) continue
    const dx = sample(x + 0.008, y, depth) - sample(x - 0.008, y, depth)
    const dy = sample(x, y + 0.008, depth) - sample(x, y - 0.008, depth)
    n.set(-dx, -dy, side * 0.016).normalize()
    v.fromBufferAttribute(normal, i)
      .lerp(n, 0.95 * (1 - smooth(distance, 0.004, 0.047)))
      .normalize()
    normal.setXYZ(i, v.x, v.y, v.z)
  }
  const hoof = [
    [0, 0.001, 0.001],
    [0, 0.043, 0.033],
    [0.006, 0.047, 0.036],
    [0.017, 0.045, 0.034],
    [0.03, 0.039, 0.031],
    [0.041, 0.029, 0.028],
    [0.043, 0.001, 0.001],
  ]
  rings(
    m,
    hoof.length,
    m.world.cpu ? 18 : 36,
    (i, a) => {
      const [y, rx, rz] = hoof[i]
      const x = end - 0.021 + 0.46 * y + rx * Math.sin(a) * (1 - 0.15 * Math.max(0, Math.sin(a)))
      return [x, y, 0.176 * side + rz * Math.cos(a)]
    },
    (x, y, z) =>
      soot
        .clone()
        .lerp(ash, 0.08 + 0.11 * bell((y - 0.007) / 0.005) + 0.09 * Math.sin(134 * x + 187 * z) ** 2)
  )
}

function gear(m, sample) {
  for (const side of [-1, 1]) {
    const p = (x, y, lift = 0.002) => [x, y, side * (sample(x, y, 0.065) + lift)]
    const strap = (points, widths) =>
      m.curl(
        points.map(([x, y]) => p(x, y)),
        widths,
        0x37362d,
        21,
        7
      )
    strap(
      [
        [-0.802, 0.947],
        [-0.843, 0.848],
        [-0.87, 0.747],
        [-0.916, 0.642],
      ],
      [0.006, 0.007, 0.007, 0.006]
    )
    strap(
      [
        [-0.901, 0.757],
        [-0.925, 0.743],
        [-0.949, 0.73],
      ],
      [0.007, 0.008, 0.003]
    )
    const bit = p(-0.916, 0.642, 0.006)
    m.curl(
      Array.from({ length: 9 }, (_, i) => {
        const a = (TAU * i) / 8
        return [bit[0] + 0.013 * Math.sin(a), bit[1] + 0.013 * Math.cos(a), bit[2] + side * 0.002]
      }),
      Array(9).fill(0.0022),
      0x746956,
      22,
      6
    )

    const panels = [
      [-0.709, 0.811, 0.064, 0.177, 0.62],
      [-0.633, 0.774, 0.078, 0.173, 0.61],
      [-0.548, 0.733, 0.083, 0.156, 0.57],
      [0.374, 0.722, 0.116, 0.193, -0.2],
      [0.47, 0.723, 0.117, 0.194, -0.15],
      [0.555, 0.695, 0.111, 0.179, -0.12],
      [0.62, 0.657, 0.098, 0.145, -0.1],
    ]
    for (const [cx, cy, width, height, lean] of panels) {
      const rows = m.world.cpu ? 12 : 24
      const sides = m.world.cpu ? 20 : 36
      rings(
        m,
        rows,
        sides,
        (i, a) => {
          const r = i / (rows - 1)
          const warp = (v) => Math.sign(v) * Math.abs(v) ** 0.73 * r
          const v = warp(Math.cos(a)),
            u = side * warp(Math.sin(a))
          const x = cx + 0.5 * width * u - lean * height * v * 0.5
          const y = cy + height * v * 0.5 + 0.011 * u
          const relief =
            (0.0015 + 0.004 * (1 - r * r) + 0.001 * Math.max(0, -u)) * (i === rows - 1 ? 0.4 : 1)
          return p(x, y, relief)
        },
        (x, y, z) => {
          const grain = fb(77 * x, 76 * y + 34 * z)
          const glint = bell((y - cy - 0.32 * height) / 0.037)
          const near = side === 1 ? 1 : 0.72
          return coat(x, y, z).lerp(plate, near * (0.19 + 0.55 * glint + 0.22 * grain))
        }
      )
    }
    if (side < 0) continue
    m.oval(p(-0.581, 0.687, 0.009), [0.049, 0.061, 0.006], 0x493120, [0, -0.17, -0.37], 26)
    m.oval(
      p(-0.585, 0.688, 0.016),
      [0.039, 0.052, 0.007],
      (x, y, z) => ember.clone().lerp(color(0xf3a049), 0.14 + 0.37 * fb(112 * x, 128 * y + 21 * z)),
      [0, -0.17, -0.37],
      24
    )
  }
}

function features(m, sample) {
  for (const side of [-1, 1]) {
    const p = (x, y, lift = 0.002) => [x, y, side * (sample(x, y, 0.058) + lift)]
    m.oval(p(-0.846, 0.852), [0.025, 0.016, 0.01], 0x272a24, [0, 0.2 * side, -0.29], 22)
    m.oval(p(-0.848, 0.853, 0.009), [0.013, 0.009, 0.006], 0x4a3a27, [0, 0.21 * side, -0.3], 17)
    m.oval(p(-0.85, 0.852, 0.013), [0.008, 0.004, 0.003], 0x131511, [0, 0, -0.28], 14)
    m.oval(p(-0.854, 0.857, 0.015), [0.003, 0.0024, 0.001], 0xb3a78d)
    m.curl(
      [p(-0.866, 0.856), p(-0.849, 0.866, 0.008), p(-0.827, 0.856, 0.004)],
      [0.001, 0.005, 0.001],
      coat,
      12,
      7
    )
    m.oval(p(-0.995, 0.634), [0.012, 0.021, 0.009], 0x201f1b, [0, 0.48 * side, -0.44], 20)
    m.curl(
      [p(-1.002, 0.62), p(-1.002, 0.642, 0.006), p(-0.988, 0.652, 0.006)],
      [0.001, 0.004, 0.001],
      coat,
      12,
      7
    )
    m.curl(
      [p(-1.012, 0.586), p(-0.981, 0.575), p(-0.944, 0.602), p(-0.916, 0.642)],
      [0.001, 0.005, 0.003, 0.001],
      0x262823,
      21,
      7
    )
  }
}

function mane(m) {
  taper(
    m,
    [
      [-0.819, 0.964, 0.003, 0.012, 0.027],
      [-0.765, 0.984, -0.002, 0.019, 0.042],
      [-0.678, 0.973, -0.004, 0.016, 0.042],
      [-0.57, 0.942, -0.006, 0.015, 0.036],
      [-0.465, 0.906, -0.006, 0.016, 0.029],
      [-0.366, 0.875, -0.005, 0.011, 0.023],
      [-0.273, 0.834, -0.001, 0.003, 0.005],
    ],
    (x, y, z) => coat(x, y, z).lerp(soot, 0.53 + 0.23 * Math.sin(182 * x + 130 * z))
  )
  m.curl(
    [
      [-0.772, 0.987, 0.029],
      [-0.812, 0.975, 0.043],
      [-0.847, 0.946, 0.055],
      [-0.865, 0.911, 0.058],
    ],
    [0.005, 0.013, 0.012, 0.001],
    (x, y, z) => coat(x, y, z).lerp(light, 0.53 + 0.18 * Math.sin(161 * x + 127 * z)),
    21,
    10
  )
}

function ear(m, side) {
  const root = side === 1 ? [-0.767, 0.955, 0.056] : [-0.789, 0.958, -0.051]
  const tip = side === 1 ? [-0.831, 1.069, 0.069] : [-0.873, 1.096, -0.07]
  const rows = m.world.cpu ? 10 : 24
  rings(
    m,
    rows,
    m.world.cpu ? 16 : 32,
    (i, a) => {
      const t = i / (rows - 1)
      const taper = Math.sin(t * Math.PI) ** 0.74
      const round = (1 - t) * 0.012 + 0.018 * taper
      const cup = Math.max(0, Math.cos(a) * side) ** 5
      return [
        mix(root[0], tip[0], t ** 1.16) + round * Math.sin(a),
        mix(root[1], tip[1], t),
        mix(root[2], tip[2], t) +
          (0.009 * (1 - t) + 0.012 * taper) * Math.cos(a) -
          side * 0.014 * cup * taper,
      ]
    },
    (x, y, z) =>
      coat(x, y, z).lerp(light, 0.43 * smooth(y, 0.972, 1.088) + 0.19 * Math.sin(86 * x + 121 * z) ** 2)
  )
  return root
}

function tail(m) {
  taper(
    m,
    [
      [0.682, 0.691, -0.017, 0.003, 0.006],
      [0.752, 0.62, -0.031, 0.026, 0.034],
      [0.782, 0.524, -0.035, 0.032, 0.034],
      [0.791, 0.426, -0.039, 0.036, 0.033],
      [0.774, 0.326, -0.055, 0.04, 0.03],
      [0.748, 0.237, -0.066, 0.034, 0.028],
      [0.711, 0.159, -0.073, 0.023, 0.025],
      [0.681, 0.122, -0.078, 0.001, 0.001],
    ],
    (x, y, z) => coat(x, y, z).lerp(soot, 0.62 + 0.24 * Math.sin(194 * x + 161 * z)),
    26
  )
}

function anchor(parent, name, point) {
  const object = new Object3D()
  object.name = name
  object.position.set(...point)
  parent.add(object)
  return object
}

function deform(mesh, weight) {
  const { position } = mesh.geometry.attributes
  const rest = position.array.slice()
  const active = []
  for (let i = 0; i < rest.length; i += 3) {
    const strength = weight(rest[i], rest[i + 1], rest[i + 2])
    if (strength > 0.001) active.push([i, strength])
  }
  position.setUsage(DynamicDrawUsage)
  mesh.geometry.computeBoundingSphere()
  mesh.geometry.boundingSphere.radius += 0.08
  const point = new Vector3()
  return (shape) => {
    for (const [i, strength] of active) {
      point.fromArray(rest, i)
      shape(point, strength)
      point.toArray(position.array, i)
    }
    position.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }
}

export function dapple(w, root) {
  const horse = new Group()
  horse.name = 'Серый конь'
  root.add(horse)
  const part = (name, draw, parent = horse, pivot = [0, 0, 0], offset = pivot) => {
    const m = new Model(w, 1490, 223, name)
    draw(m)
    for (const g of m.shapes) g.translate(-pivot[0], -pivot[1], -pivot[2])
    return mount(m, parent, offset)
  }
  let sample
  const body = part('Корпус, грива и сбруя', (m) => {
    sample = surfaceSampler(skin(m), 0.32, 0.99)
    mane(m)
    gear(m, sample)
  })
  const head = anchor(horse, 'Затылок', poll.toArray())
  const relative = (point) => new Vector3(...point).sub(poll).toArray()
  part('Глаза и морда', (m) => features(m, sample), head, poll.toArray(), [0, 0, 0])
  const ears = [-1, 1].map((side) => {
    const m = new Model(w, 1490, 223, side === 1 ? 'Ближнее ухо' : 'Дальнее ухо')
    const pivot = ear(m, side)
    for (const g of m.shapes) g.translate(-pivot[0], -pivot[1], -pivot[2])
    return mount(m, head, relative(pivot))
  })
  const stance = [
    [false, -1, -0.318],
    [false, 1, -0.409],
    [true, -1, 0.426],
    [true, 1, 0.526],
  ]
  part('Четыре опорные ноги', (m) => {
    for (const [hind, side, end] of stance) leg(m, hind, side, end, sample)
  })
  const tailMesh = part('Хвост', tail)
  const bits = [-1, 1].map((side) =>
    anchor(
      head,
      side === 1 ? 'Ближний угол рта' : 'Дальний угол рта',
      relative([-0.916, 0.642, side * (sample(-0.916, 0.642, 0.06) + 0.009)])
    )
  )
  const feet = stance.map(([, side, x], i) =>
    anchor(horse, `Копыто ${i + 1}`, [x - 0.021, 0, 0.176 * side])
  )
  const mouth = anchor(head, 'Конский выдох', relative([-1.006, 0.631, 0.012]))
  const seat = anchor(horse, 'Опора всадника', [0, 0.8, 0])
  const harness = anchor(
    head,
    'Кольцо сбруи',
    relative([-0.916, 0.642, sample(-0.916, 0.642, 0.06) + 0.009])
  )
  horse.userData = {
    mouth,
    seat,
    feet,
    ears,
    bits,
    harness,
    voiceCue: [period, 17.82],
    harnessCue: [period, 16.91],
  }

  const neckWeight = (x) => 1 - smooth(x, -0.755, -0.34)
  const ribWeight = (x, y) =>
    bell((x - 0.046) / 0.18) * smooth(y, 0.3, 0.44) * (1 - smooth(y, 0.56, 0.72))
  const flex = deform(body, (x, y) => neckWeight(x) + ribWeight(x, y))
  const sway = deform(tailMesh, (_, y) => 1 - smooth(y, 0.16, 0.6))
  const bent = new Vector3(),
    centre = new Vector3()
  let previous = -Infinity,
    lastPhase = 0
  w.animate.push((t, eye) => {
    if (eye && t > previous && t - previous < 0.15) {
      const distance = eye.distanceToSquared(horse.getWorldPosition(centre))
      if (distance > 30 ** 2 || (distance > 11 ** 2 && t - previous < 0.055)) return
    }
    previous = t
    const phase = MathUtils.euclideanModulo(t, period)
    if (phase === lastPhase) return
    lastPhase = phase
    const notice = pulse(phase, 6.13, 6.52, 7.24, 8.43)
    const tense = pulse(phase, 16.52, 16.89, 17.29, 18.42)
    const exhale = pulse(phase, 17.63, 17.82, 18.01, 18.52)
    const flick = pulse(phase, 11.1, 11.37, 11.65, 12.42)
    const breath = (1 - Math.cos((TAU * 3 * phase) / period)) / 2
    head.rotation.set(
      0.018 * notice,
      -0.037 * notice + 0.014 * tense,
      -0.052 * tense + 0.027 * exhale + 0.013 * notice
    )
    head.position.copy(poll).add(bent.set(0.017 * tense, 0.013 * tense - 0.009 * exhale, 0.008 * notice))
    ears[0].rotation.set(-0.14 * notice + 0.1 * tense, -0.19 * flick, 0.11 * tense)
    ears[1].rotation.set(0.12 * notice - 0.07 * tense, 0.11 * flick, -0.065 * tense + 0.04 * exhale)
    flex((p) => {
      p.z *= 1 + 0.035 * ribWeight(p.x, p.y) * (0.72 * breath + 0.28 * exhale)
      p.lerp(bent.copy(p).sub(poll).applyQuaternion(head.quaternion).add(head.position), neckWeight(p.x))
    })
    sway((p, weight) => {
      p.z += weight * (0.045 * flick + 0.013 * breath)
      p.y += weight * 0.017 * flick
    })
  })
  return horse
}
