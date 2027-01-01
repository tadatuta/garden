import { supporting } from './cast.js'
import { deferSpan, tubeDigit } from './nativeSpan.js'
import { nativePalm } from './nativeHand.js'
import * as T from 'three'
import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { terrainY } from './grove.js'
import { pulse } from './rig.js'
import { blend, join, sweep } from './sculpt.js'

const period = 9.6
const growlAt = 6.53
const smooth = T.MathUtils.smoothstep
const slate = color(0x131a1d)
const cobalt = color(0x315e79)
const glaze = color(0x537b8d)
const talon = color(0x26282b)

function skin(x, y, z, blue = 0) {
  const broken = Math.sin(57 * x + 91 * z + 3 * Math.sin(24 * y)) * Math.sin(63 * y - 22 * z)
  const dabs = Math.max(0, Math.sin(19 * x - 31 * y + 22 * z) * Math.cos(33 * x + 49 * y)) ** 2
  const light = Math.sin(5.3 * x + 6.9 * y - 3.7 * z) ** 2
  return slate
    .clone()
    .lerp(cobalt, 0.035 + 0.2 * light + 0.32 * dabs + 0.09 * broken + 0.52 * blue)
    .lerp(glaze, dabs * (0.06 + 0.14 * blue))
}

const blueHide = (x, y, z) => skin(x, y, z, 0.72)
const point = (p) => new T.Vector3(...p)
const part = (w, name) => new Model(w, 1585, 715, name)

function flesh(m, path, dye = skin, sides = m.world.cpu ? 13 : 24, axis) {
  const stations = path.flatMap((p, i) => (i ? [blend(path[i - 1], p, 0.5), p] : [p]))
  // Forms passes a vertex index as the fourth argument.
  return sweep(m, stations, (x, y, z) => dye(x, y, z), sides, axis)
}

function body(w, figure) {
  const m = part(w, 'Спина синего демона')
  flesh(m, [
    [-0.73, 2.41, -2.74, 0.025, 0.046],
    [-0.7, 2.53, -2.69, 0.246, 0.217],
    [-0.64, 2.78, -2.54, 0.297, 0.272],
    [-0.63, 3.05, -2.38, 0.217, 0.229],
    [-0.62, 3.28, -2.17, 0.265, 0.246],
    [-0.56, 3.5, -1.93, 0.397, 0.299],
    [-0.48, 3.65, -1.79, 0.387, 0.278],
    [-0.35, 3.83, -1.67, 0.254, 0.198],
    [-0.18, 4.03, -1.54, 0.155, 0.142],
    [-0.06, 4.19, -1.44, 0.126, 0.114],
  ])
  deferSpan(m.shapes.at(-1), supporting(), 4, w.cpu ? 13 : 24)
  for (const side of [-1, 1]) {
    m.curl(
      [
        [-0.69 + side * 0.11, 2.75, -2.74],
        [-0.66 + side * 0.1, 3.02, -2.59],
        [-0.56 + side * 0.15, 3.31, -2.38],
        [-0.49 + side * 0.18, 3.56, -2.15],
        [-0.38 + side * 0.075, 3.75, -1.9],
      ],
      [0.008, 0.027, 0.039, 0.042, 0.004],
      blueHide,
      24,
      8
    )
  }
  const mesh = mount(m, figure, [-0.64, 2.74, -2.6])
  mesh.geometry.translate(0.64, -2.74, 2.6)
  return mesh
}

function hindfeet(w, figure) {
  const m = part(w, 'Задние перепончатые лапы')
  for (const side of [-1, 1]) {
    const x = side < 0 ? -1.02 : -0.41
    const z = side < 0 ? -3.41 : -3.31
    const knee = side < 0 ? 1.58 : 1.41
    const thigh = flesh(m, [
      [-0.68 + side * 0.125, 2.66, -2.63, 0.136, 0.153],
      [-0.68 + side * 0.216, 2.47, -2.58, 0.176, 0.149],
      [x + side * 0.038, 2.12, -2.6, 0.151, 0.131],
      [x + side * 0.055, knee + 0.18, -2.67, 0.104, 0.105],
      [x + side * 0.045, knee, -2.78, 0.082, 0.072],
      [x + side * 0.02, knee - 0.21, -2.99, 0.109, 0.082],
      [x + side * 0.02, 0.91, -3.29, 0.072, 0.078],
      [x + side * 0.014, 0.55, z - 0.13, 0.056, 0.062],
      [x, 0.26, z - 0.09, 0.048, 0.048],
      [x, 0.198, z + 0.008, 0.096, 0.035],
      [x, 0.173, z + 0.088, 0.067, 0.023],
    ])
    deferSpan(thigh, supporting(), 2, w.cpu ? 13 : 24, 0, 16, 8)
    join(thigh, [-0.68, 2.65, -2.66], [0.3, 0.27, 0.27])
    for (let i = -1; i <= 1; i++) {
      const tip = z + 0.286 - 0.044 * Math.abs(i) + side * i * 0.012
      m.curl(
        [
          [x + i * 0.04, 0.176, z + 0.047],
          [x + i * 0.078, 0.16, z + 0.133],
          [x + i * 0.106, 0.151, tip - 0.057],
          [x + i * 0.118, 0.143, tip],
        ],
        [0.03, 0.026, 0.017, 0.007],
        blueHide,
        14,
        10
      )
      m.curl(
        [
          [x + i * 0.115, 0.148, tip - 0.019],
          [x + i * 0.124, 0.148, tip + 0.022],
          [x + i * 0.134, 0.134, tip + 0.055],
        ],
        [0.016, 0.009, 0.001],
        0x565a54,
        8,
        7
      )
    }
  }
  const mesh = mount(m, figure, [0, 0, 0])
  if (!w.ground) return
  mesh.updateWorldMatrix(true, false)
  const inverse = mesh.matrixWorld.clone().invert()
  const p = mesh.geometry.attributes.position
  const world = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    if (y > 0.64) continue
    world.set(p.getX(i), 0.13, p.getZ(i)).applyMatrix4(mesh.matrixWorld)
    world.y = terrainY(w.ground, world.x, world.z)
    const height = world.applyMatrix4(inverse).y
    p.setY(i, y + (height - 0.13) * (1 - smooth(y, 0.22, 0.64)))
  }
  mesh.geometry.computeVertexNormals()
}

function muzzle(w, figure) {
  const m = part(w, 'Морда с серебристыми усами')
  // Low rounded cheeks taper towards the small, raised nose.
  flesh(
    m,
    [
      [0, -0.043, -0.214, 0.003, 0.004],
      [0, -0.029, -0.177, 0.135, 0.143],
      [-0.005, -0.014, -0.084, 0.185, 0.198],
      [-0.011, 0.004, 0.016, 0.178, 0.174],
      [-0.028, 0.021, 0.123, 0.145, 0.13],
      [-0.049, 0.019, 0.2, 0.101, 0.091],
      [-0.067, 0.025, 0.247, 0.067, 0.049],
      [-0.073, 0.033, 0.264, 0.003, 0.002],
    ],
    (x, y, z) => skin(x, y, z, 0.08 + 0.31 * smooth(z, 0.02, 0.26)),
    w.cpu ? 23 : 40,
    [0, 1, 0]
  )
  m.oval(
    [-0.069, 0.054, 0.256],
    [0.052, 0.024, 0.026],
    (x, y, z) => skin(x, y, z, 0.7).lerp(glaze, 0.48 * smooth(y, 0.057, 0.077)),
    [0.26, -0.23, 0.18],
    23
  )
  m.oval([-0.036, -0.058, 0.197], [0.112, 0.048, 0.061], 0x121117, [0.08, -0.14, -0.077], 23)
  for (const side of [-1, 1]) {
    const x = side < 0 ? -0.128 : 0.082
    const z = side < 0 ? 0.133 : 0.119
    m.oval([x, 0.082, z], [0.045, 0.025, 0.029], 0x101721, [0, side * 0.56, side * 0.15], 22)
    m.oval([x - 0.003, 0.081, z + 0.024], [0.016, 0.013, 0.01], 0x5f6658, [], 14)
    m.oval([x - 0.005, 0.082, z + 0.032], [0.008, 0.01, 0.004], 0x14151a, [], 12)
    m.curl(
      [
        [x - 0.041, 0.089, z + 0.008],
        [x - 0.012, 0.11, z + 0.024],
        [x + 0.024, 0.109, z + 0.017],
        [x + 0.047, 0.083, z - 0.014],
      ],
      [0.003, 0.013, 0.012, 0.002],
      blueHide,
      13,
      8
    )
    m.oval([-0.068 + side * 0.029, 0.056, 0.278], [0.017, 0.008, 0.006], 0x14232c, [], 15)
    for (let i = 0; i < 3; i++) {
      const reach = 0.234 - i * 0.035
      const start = -0.067 + side * 0.045
      m.curl(
        [
          [start, 0.043 - i * 0.013, 0.254],
          [start + side * 0.056, 0.048 - i * 0.022, 0.269],
          [start + side * reach * 0.73, 0.044 - i * 0.039, 0.247 + i * 0.018],
          [start + side * reach, 0.023 - i * 0.049, 0.19 + i * 0.047],
        ],
        [0.0057, 0.0041, 0.0027, 0.0008],
        i === 0 ? 0x819b9b : 0x4d7582,
        18,
        6
      )
    }
  }
  const head = mount(m, figure, [-0.043, 4.2, -1.43])
  const j = part(w, 'Нижняя челюсть синего демона')
  flesh(
    j,
    [
      [0.009, -0.092, -0.04, 0.026, 0.024],
      [-0.001, -0.111, 0.066, 0.115, 0.041],
      [-0.019, -0.107, 0.154, 0.097, 0.027],
      [-0.04, -0.09, 0.221, 0.079, 0.02],
      [-0.059, -0.084, 0.253, 0.034, 0.012],
      [-0.061, -0.08, 0.262, 0.002, 0.002],
    ],
    blueHide,
    w.cpu ? 16 : 24,
    [0, 1, 0]
  )
  for (const side of [-1, 1]) {
    const x = -0.035 + side * 0.055
    j.curl(
      [
        [x, -0.095, 0.22],
        [x, -0.079, 0.224],
        [x - side * 0.005, -0.063, 0.223],
      ],
      [0.01, 0.006, 0.001],
      0x9d947c,
      8,
      7
    )
  }
  const jaw = mount(j, head, [0, -0.065, -0.043])
  jaw.geometry.translate(0, 0.065, 0.043)
  resonator(w, 'reedKeeper', head, [-0.053, -0.065, 0.256])
  return { head, jaw }
}

function web(m, a, b) {
  const n = 8
  const positions = []
  const indices = []
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 0.69
    const p = blend(a[0], a[2], t)
    const q = blend(b[0], b[2], t)
    for (let j = 0; j <= n; j++) {
      const u = j / n
      const xyz = blend(p, q, u)
      const sag = Math.sin(Math.PI * u) * smooth(t, 0, 0.69)
      xyz[0] -= Math.sign(a[2][0]) * 0.035 * sag
      xyz[2] -= 0.031 * sag
      positions.push(...xyz)
      if (i && j) {
        const k = i * (n + 1) + j
        indices.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  m.ink(g, (x, y, z) => skin(x, y, z, 0.62).multiplyScalar(0.92))
}

function grip(w, figure, victim, side) {
  const left = side < 0
  const inward = -side
  // Seat the two palms on the posed rib cage. The raised side needs more
  // clearance for the claw that curves back towards the armpit on the inhale.
  const contact = left ? [-1.119, 3.733, -0.807] : [-0.386, 3.842, -0.715]
  const wrist = [side * 0.126, -0.095, -0.155]
  const m = part(w, left ? 'Синяя лапа под опущенной рукой' : 'Синяя лапа под поднятой рукой')
  flesh(
    m,
    [
      [...wrist, 0.061, 0.053],
      [side * 0.084, -0.064, -0.071, 0.071, 0.052],
      [side * 0.035, -0.025, 0.001, 0.095, 0.048],
      [inward * 0.041, 0.006, 0.078, 0.095, 0.04],
      [inward * 0.073, 0.011, 0.108, 0.071, 0.028],
    ],
    blueHide,
    w.cpu ? 18 : 27
  )
  nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 18 : 27, side)
  const digits = []
  for (let i = 0; i < 3; i++) {
    const spread = i - 1
    const length = (left ? 0.238 : 0.197) - (i === 1 ? 0 : 0.025)
    const y = (left ? -0.037 : 0.028) + spread * 0.057
    const path = [
      [inward * 0.032, 0.6 * y - 0.016, 0.07],
      [inward * 0.098, y + 0.012, 0.122],
      [inward * (length - 0.052), y + spread * 0.037, 0.163],
      [inward * length, y + spread * 0.044 + 0.017, 0.161],
    ]
    digits.push(path)
    m.curl(path, [0.029, 0.027, 0.02, 0.011], blueHide, 18, 12)
    tubeDigit(m.shapes.at(-1), supporting(), i + 1)
    m.curl(
      [
        path[3],
        [inward * (length + 0.045), y + spread * 0.047 + 0.028, 0.172],
        [inward * (length + 0.073), y + spread * 0.049 + 0.044, 0.16],
      ],
      [0.015, 0.01, 0.001],
      (x, a, z) => talon.clone().lerp(glaze, 0.32 + 0.34 * Math.sin(36 * x - 16 * a + 10 * z) ** 2),
      11,
      8
    )
    m.curl(
      [
        [side * 0.091, -0.061, -0.043],
        [side * 0.004, 0.57 * y - 0.018, 0.093],
        [inward * 0.097, y + 0.014, 0.146],
        [inward * (length - 0.054), y + spread * 0.039, 0.175],
      ],
      [0.002, 0.007, 0.009, 0.002],
      (x, y, z) => blueHide(x, y, z).lerp(glaze, 0.33),
      16,
      7
    )
  }
  for (let i = 1; i < digits.length; i++) web(m, digits[i - 1], digits[i])
  const thumb = [
    [side * 0.049, 0.02, 0.015],
    [side * 0.016, left ? 0.096 : -0.067, 0.079],
    [inward * 0.028, left ? 0.14 : -0.126, 0.114],
    [inward * 0.062, left ? 0.169 : -0.135, 0.129],
  ]
  m.curl(thumb, [0.032, 0.027, 0.019, 0.01], blueHide, 18, 10)
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  m.curl(
    [
      thumb[3],
      [inward * 0.076, left ? 0.196 : -0.132, 0.133],
      [inward * 0.081, left ? 0.211 : -0.117, 0.121],
    ],
    [0.014, 0.009, 0.001],
    0x668087,
    9,
    7
  )
  const paw = mount(m, figure, contact)
  const shoulder = left ? [-0.83, 3.55, -1.89] : [-0.26, 3.6, -1.83]
  const limb = part(w, 'Предплечье под ребрами пленника')
  const end = contact.map((p, i) => p + wrist[i])
  const path = left
    ? [
        [...shoulder, 0.137, 0.127],
        [-1.015, 3.485, -1.759, 0.134, 0.117],
        [-1.2, 3.45, -1.55, 0.089, 0.087],
        [-1.255, 3.48, -1.353, 0.092, 0.077],
        [-1.244, 3.59, -1.207, 0.078, 0.062],
        [...end, 0.059, 0.05],
      ]
    : [
        [...shoulder, 0.126, 0.113],
        [-0.193, 3.542, -1.689, 0.114, 0.106],
        [-0.179, 3.513, -1.515, 0.084, 0.081],
        [-0.18, 3.54, -1.336, 0.092, 0.07],
        [-0.192, 3.641, -1.194, 0.071, 0.062],
        [...end, 0.059, 0.05],
      ]
  const armGeo = flesh(limb, path, (x, y, z) => skin(x, y, z, 0.72 * smooth(z, -1.62, -1.04)))
  join(armGeo, shoulder, [0.173, 0.16, 0.21])
  deferSpan(armGeo, supporting(), 0, w.cpu ? 13 : 24)
  const arm = mount(limb, figure, [0, 0, 0])
  const positions = arm.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const rest = positions.array.slice()
  const relative = new T.Matrix4()
  const bone = victim?.actor?.b?.[2]
  function frame() {
    victim.updateWorldMatrix(true, false)
    figure.updateWorldMatrix(true, false)
    relative.copy(figure.matrixWorld).invert().multiply(victim.matrixWorld)
    if (bone) relative.multiply(bone)
    return relative
  }
  const origin = point(contact)
  const anchor = origin.clone()
  if (victim) anchor.applyMatrix4(frame().invert())
  const shift = new T.Vector3()
  const weight = new Float32Array(positions.count)
  for (let i = 0; i < positions.count; i++) weight[i] = smooth(positions.getZ(i), -1.64, -1.11)
  return () => {
    if (!victim) return
    paw.position.copy(anchor).applyMatrix4(frame())
    shift.copy(paw.position).sub(origin).clampLength(0, 0.12)
    paw.position.copy(origin).add(shift)
    for (let i = 0; i < positions.count; i++) {
      const f = weight[i]
      positions.setXYZ(
        i,
        rest[3 * i] + f * shift.x,
        rest[3 * i + 1] + f * shift.y,
        rest[3 * i + 2] + f * shift.z
      )
    }
    positions.needsUpdate = true
  }
}

export function reedKeeper(w, parent, victim) {
  const figure = new T.Group()
  figure.name = 'Синий демон слева от шалмея'
  parent.add(figure)
  const torso = body(w, figure)
  hindfeet(w, figure)
  const { head, jaw } = muzzle(w, figure)
  const left = grip(w, figure, victim, -1)
  const right = grip(w, figure, victim, 1)
  ;(w.afterHands ??= []).push(() => {
    left()
    right()
  })
  function pose(t) {
    const cycle = T.MathUtils.euclideanModulo(t, period)
    const intake = pulse(cycle, growlAt - 0.87, growlAt - 0.34, growlAt - 0.17, growlAt + 0.08)
    const growl = pulse(cycle, growlAt - 0.14, growlAt, growlAt + 0.29, growlAt + 0.86)
    const tremor = growl * Math.sin((cycle - growlAt) * 31)
    const breath = Math.sin((3 * TAU * cycle) / period)
    torso.rotation.x = -0.018 * intake + 0.009 * growl + 0.004 * breath
    head.rotation.set(
      -0.12 - 0.041 * intake + 0.037 * growl,
      -0.23 - 0.026 * intake,
      -0.31 + 0.027 * growl,
      'YXZ'
    )
    jaw.rotation.x = 0.042 + 0.044 * intake + 0.151 * growl + 0.023 * tremor
  }
  pose(0)
  w.animate.push(pose)
  return figure
}
