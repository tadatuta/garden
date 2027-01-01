import { Model, ivory, gold, ink } from '../../world/art.js'
import { color } from '../../paint.js'
import { rings, sweep } from '../../world/sculpt.js'

// Fit the garment in the posed actor’s axes. Undoing the socket transform
// once preserves that fit as the chest, head or hips move.
export function tailor(w, g, label) {
  const m = new Model(w, 1551, 524, label)
  const p = (name) => g.worldToLocal(g.userData.joint(name))
  const wear = (bone = 'Chest') => {
    const o = m.place(1, 0, 0, 0)
    const joint = g.userData.attach(bone, o)
    o.quaternion.copy(joint.quaternion).invert()
    o.position.copy(joint.position).negate().applyQuaternion(o.quaternion)
  }
  return { m, p, wear }
}

const linen =
  (c, n = 14) =>
  (x, y, z) =>
    color(c).multiplyScalar(
      0.918 +
        0.089 * Math.sin(283 * x + 58 * z) +
        0.056 * Math.sin(271 * y + 84 * x) +
        0.093 * Math.cos(n * Math.atan2(x, z) + 1.86 * y)
    )
const at = (p, q, t, r) => [...p.clone().lerp(q, t).toArray(), r]
function sleeve(m, p, a, b, w, c) {
  const first = p(a),
    last = p(b)
  sweep(
    m,
    [
      at(first, last, -0.136, 0.36 * w),
      at(first, last, 0.026, 0.823 * w),
      at(first, last, 0.31, w),
      at(first, last, 0.7, 0.976 * w),
      at(first, last, 0.936, 0.799 * w),
      at(first, last, 1.07, 0.49 * w),
    ],
    linen(c),
    15
  )
}
function panels(m, rows, c, folds = 13, shade) {
  const point = (i, a) => {
    const [y, rx, rz, z = 0, x = 0] = rows[i]
    const pleat = 1 + 0.038 * Math.sin(folds * a + 0.87 * y) + 0.015 * Math.cos(2 * folds * a + y)
    return [x + rx * Math.sin(a) * pleat, y, z + rz * Math.cos(a) * pleat]
  }
  rings(m, rows.length, 56, point, shade ?? linen(c, folds))
  for (const i of [0, rows.length - 1]) {
    const hem = Array.from({ length: 57 }, (_, j) => point(i, (Math.PI * j) / 28))
    m.curl(
      hem,
      hem.map(() => 0.007),
      color(c).multiplyScalar(0.69).getHex(),
      58,
      5
    )
  }
}

// The long bill opens around the torch. The feathers fall over the collar.
function pipingBird(w, g) {
  const { m, p, wear } = tailor(w, g, 'Предводитель с раздвоенным клювом')
  const h = p('Head')
  const xyz = (x, y, z) => [h.x + x, h.y + y, h.z + z]
  const umber = 0x372b20
  m.oval(xyz(0, 0.041, 0), [0.156, 0.176, 0.195], linen(umber), [0.04, 0, 0], 22)
  m.oval(xyz(0, -0.069, 0.054), [0.104, 0.169, 0.128], 0x655236, [0.41, 0, 0], 18)
  for (const d of [-1, 1]) {
    m.oval(xyz(d * 0.131, 0.089, 0.072), [0.034, 0.037, 0.037], ink, [], 11)
    m.oval(xyz(d * 0.161, 0.101, 0.077), [0.008, 0.009, 0.008], ivory, [], 8)
    m.rod(
      xyz(0, 0.084 + d * 0.059, 0.121),
      xyz(0, 0.332 + d * 0.102, 0.702),
      d > 0 ? 0.052 : 0.039,
      0.004,
      0x271916,
      9
    )
  }
  for (let j = -4; j <= 4; j++) {
    const x = 0.029 * j
    m.curl(
      [
        xyz(x, 0.13, -0.07),
        xyz(x, 0.061, -0.224),
        xyz(0.91 * x, -0.171, -0.28),
        xyz(0.6 * x, -0.38 + 0.042 * Math.abs(j), -0.314),
      ],
      [0.021, 0.029, 0.014, 0.001],
      j % 3 ? ink : 0x624531,
      16,
      5
    )
  }
  wear('Head')
}
export function leader(w, g, i) {
  const { m, p, wear } = tailor(w, g, 'Одеяние на блюде ' + (i + 1))
  if (i === 0) {
    pipingBird(w, g)
    const buff = 0xdcc894
    panels(
      m,
      [
        [-0.257, 0.324, 0.267],
        [-0.217, 0.329, 0.267],
        [0.024, 0.373, 0.324],
        [0.227, 0.319, 0.282],
        [0.394, 0.301, 0.25],
        [0.51, 0.226, 0.172],
        [0.578, 0.136, 0.119],
      ],
      buff
    )
    for (let k = 0; k < 5; k++) {
      const x = 0.017 + 0.013 * k,
        y = 0.252 + 0.045 * k,
        z = 0.284 - 0.01 * k
      m.rod([-x, y, z], [x, y, z], 0.005, 0.006, ivory, 6)
      for (const d of [-1, 1]) m.oval([x * d, y, z], [0.009, 0.012, 0.007], gold)
    }
    m.rod([0, 0.225, 0.291], [-0.081, 0.479, 0.218], 0.005, 0.014, 0x57422e)
    m.rod([0, 0.225, 0.291], [0.081, 0.479, 0.218], 0.005, 0.014, 0x57422e)
    for (const s of ['Left', 'Right']) {
      sleeve(m, p, s + 'Arm', s + 'ForeArm', 0.147, buff)
      sleeve(m, p, s + 'ForeArm', s + 'Hand', 0.115, buff)
      sleeve(m, p, s + 'Leg', s + 'Shin', 0.135, 0x19466c)
      sleeve(m, p, s + 'Shin', s + 'Foot', 0.112, 0x183c58)
      const ank = p(s + 'Foot'),
        toe = p(s + 'ToeBase')
      sweep(
        m,
        [
          at(ank, toe, -0.22, 0.038),
          at(ank, toe, 0.01, 0.092),
          at(ank, toe, 0.43, 0.094),
          at(ank, toe, 1.22, 0.061),
          at(ank, toe, 1.54, 0.019),
        ],
        0x18191c,
        13,
        [1, 0, 0]
      )
    }
    m.curl(
      [
        [0, 0.565, -0.113],
        [0.105, 0.312, -0.31],
        [0.119, -0.26, -0.385],
        [0.142, -0.876, -0.51],
        [0.154, -0.947, -0.698],
      ],
      [0.031, 0.022, 0.017, 0.011, 0.002],
      0x3e271d,
      24,
      7
    )
  } else if (i === 4) {
    const white = 0xe3d8b5
    panels(
      m,
      [
        [-0.766, 0.28, 0.298],
        [-0.682, 0.216, 0.201],
        [-0.609, 0.186, 0.172],
        [-0.497, 0.331, 0.312],
        [-0.266, 0.453, 0.418],
        [0.002, 0.474, 0.439],
        [0.27, 0.377, 0.344],
        [0.509, 0.201, 0.205],
        [0.582, 0.114, 0.122],
      ],
      white,
      11,
      (x, y, z) =>
        linen(z > 0 && Math.abs(x) < 0.196 * (1 - 0.97 * y * y) && y > -0.618 ? 0x143656 : white)(x, y, z)
    )
    for (const d of [-1, 1]) {
      const head = p('Head')
      m.curl(
        [
          [0, head.y + 0.146, head.z],
          [0.114 * d, head.y + 0.092, head.z + 0.037],
          [0.166 * d, 0.472, 0.118],
          [0.269 * d, 0.286, 0.158],
        ],
        [0.077, 0.058, 0.064, 0.041],
        white,
        14,
        8
      )
    }
  } else {
    const c = [0, 0x77722f, 0x582f22, 0x887439][i]
    panels(
      m,
      [
        [-0.193, 0.324, 0.257],
        [-0.112, 0.259, 0.228],
        [0.124, 0.233, 0.198],
        [0.24, 0.247, 0.19],
        [0.441, 0.241, 0.191],
        [0.491, 0.146, 0.131],
      ],
      c
    )
    if (i === 1) {
      // A long ochre train rests on the plate behind the second pair.
      const floor = 11.72 * 0.95 - g.position.y
      panels(
        m,
        [
          [floor + 0.011, 0.231, 0.416, -0.459],
          [floor + 0.04, 0.267, 0.413, -0.431],
          [-0.64, 0.232, 0.316, -0.298],
          [-0.376, 0.259, 0.289, -0.115],
          [-0.12, 0.246, 0.225],
        ],
        0x746b29
      )
    }
  }
  wear()
}

export function pilgrim(w, g) {
  const { m, p, wear } = tailor(w, g, 'Серое сукно, обмотки и древко')
  const ash = 0x8a8977
  const h = p('Head')
  panels(
    m,
    [
      [-0.279, 0.193, 0.171],
      [-0.181, 0.321, 0.297],
      [-0.144, 0.347, 0.324],
      [0.009, 0.368, 0.348],
      [0.242, 0.321, 0.324, 0.029],
      [0.596, 0.318, 0.26, 0.089],
      [0.687, 0.241, 0.19, 0.13],
    ],
    ash
  )
  panels(
    m,
    [
      [0.388, 0.494, 0.377, 0.053],
      [0.452, 0.471, 0.356, 0.071],
      [0.653, 0.373, 0.308, 0.11],
      [0.795, 0.211, 0.217, 0.147],
    ],
    0x5a594d
  )
  m.oval([h.x, h.y + 0.049, h.z - 0.034], [0.215, 0.274, 0.245], linen(0x696857), [0.21, 0, 0], 19)
  for (const side of ['Left', 'Right']) {
    sleeve(m, p, side + 'Leg', side + 'Shin', 0.198, ash)
    sleeve(m, p, side + 'Shin', side + 'Foot', 0.138, 0x514e43)
    const a = p(side + 'Shin'),
      b = p(side + 'Foot')
    for (let k = 0; k < 9; k++) {
      const t = 0.122 + 0.078 * k,
        r = 0.145 + 0.018 * Math.sin(t * 4)
      m.rod(
        at(a, b, t).slice(0, 3),
        at(a, b, t + 0.074).slice(0, 3),
        r,
        r - 0.005,
        linen(k % 2 ? 0x96917f : 0xaca795),
        14
      )
    }
    const shoe = b.toArray()
    m.oval(
      [shoe[0], shoe[1] - 0.084, shoe[2] + 0.081],
      [0.114, 0.093, 0.214],
      0x29211a,
      [0.047, 0, 0],
      17
    )
  }
  m.rod([0.106, -0.079, -0.28], [0.343, -0.149, -0.762], 0.014, 0.011, 0x423622)
  for (const d of [-1, 1])
    m.oval([0.306, -0.143 + d * 0.017, -0.696], [0.005, 0.017, 0.089], ivory, [-0.14, -0.45, 0], 9)
  wear('Hips')
}

export function server(w, g) {
  const { m, p, wear } = tailor(w, g, 'Белый убор и передник')
  const h = p('Head')
  for (const d of [-1, 1]) {
    m.curl(
      [
        [h.x + d * 0.089, h.y, h.z - 0.062],
        [h.x + d * 0.108, h.y + 0.117, h.z],
        [h.x + d * 0.116, h.y + 0.247, h.z + 0.063],
        [h.x + d * 0.11, h.y + 0.359, h.z + 0.126],
      ],
      [0.052, 0.084, 0.045, 0.002],
      linen(ivory),
      19,
      10
    )
  }
  m.oval([h.x, h.y + 0.044, h.z - 0.063], [0.137, 0.146, 0.146], linen(ivory), [], 20)
  wear('Head')
  const outfit = tailor(w, g, 'Складки юбки у бочки')
  panels(
    outfit.m,
    [
      [-0.551, 0.291, 0.382, -0.116],
      [-0.456, 0.312, 0.344, -0.107],
      [-0.304, 0.278, 0.274, -0.048],
      [-0.118, 0.242, 0.22],
      [0.046, 0.214, 0.192, 0.043],
      [0.099, 0.151, 0.141, 0.087],
      [0.141, 0.091, 0.107, 0.122],
    ],
    0x8c805a,
    17,
    (x, y, z) => linen(z > 0.109 ? 0xe9d3ab : 0x897451)(x, y, z)
  )
  for (const s of ['Left', 'Right']) {
    sleeve(outfit.m, p, s + 'Arm', s + 'ForeArm', 0.094, 0x6f6648)
    sleeve(outfit.m, p, s + 'ForeArm', s + 'Hand', 0.073, 0x695e42)
  }
  outfit.wear('Hips')
}

export function observer(w, g) {
  const { m, p, wear } = tailor(w, g, 'Короткая куртка у пролома')
  const c = 0x5c6056
  const chest = p('Chest'),
    shoulder = p('LeftArm').lerp(p('RightArm'), 0.5)
  const seam = [
    at(chest, shoulder, -1.58, 0.137),
    at(chest, shoulder, -0.86, 0.156),
    at(chest, shoulder, 0.014, 0.146),
    at(chest, shoulder, 0.67, 0.177),
    at(chest, shoulder, 1.04, 0.171),
    at(chest, shoulder, 1.38, 0.069),
  ]
  sweep(m, seam, linen(c), 23, [1, 0, 0])
  for (const side of ['Left', 'Right']) {
    sleeve(m, p, side + 'Arm', side + 'ForeArm', 0.092, c)
    sleeve(m, p, side + 'ForeArm', side + 'Hand', 0.067, c)
    const wrist = p(side + 'Hand'),
      elbow = p(side + 'ForeArm')
    m.rod(
      at(wrist, elbow, 0.11).slice(0, 3),
      at(wrist, elbow, 0.17).slice(0, 3),
      0.079,
      0.076,
      0x9d9275,
      15
    )
  }
  wear()
}
