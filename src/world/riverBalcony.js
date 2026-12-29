import { Vector3 } from 'three'
import { color, clamp } from '../paint.js'
import { Model } from './art.js'
import { blend, sweep } from './sculpt.js'

// Positions along the gilded ring are arc lengths, measured from the front.
// A local point gives distance along the parapet, height above it and
// displacement outwards. The concealed limbs follow its curvature.
const radius = 3.96
const deck = 2.008
const point = ([s, h, z = 0]) => {
  const a = s / radius
  return [(radius + z) * Math.sin(a), h + deck, (radius + z) * Math.cos(a)]
}
const shift = (p, a, b, c) => [p[0] + a, p[1] + b, (p[2] || 0) + c]

function miniature(w, name, arc, skin, hair, phase) {
  const m = new Model(w, 907, 313, name)
  const local = ([s, h, z = 0]) => point([arc + s, h, z])
  const angle = arc / radius
  const n = w.cpu ? 8 : 14
  const flesh = (x, y, z) =>
    color(skin).lerp(
      color(0x97735e),
      clamp(0.105 + 0.12 * Math.sin(9 * y + 3 * x - z) + 0.48 * (4 - Math.hypot(x, z)))
    )
  function tube(path, axis) {
    return sweep(
      m,
      path.map(([p, a, b]) => [...local(p), a, b]),
      flesh,
      n,
      axis
    )
  }

  function head(body, at, yaw, pitch, roll = 0) {
    const f = new Model(w, 907, 313, name + ' · лицо')
    const lip = 0x98573f
    const shade = color(skin).lerp(color(0x9c4830), 0.28)
    sweep(
      f,
      [
        [0, -0.125, 0.038, 0.003],
        [0, -0.117, 0.038, 0.038, 0.043],
        [0, -0.088, 0.018, 0.065, 0.071],
        [0, -0.049, 0.005, 0.084, 0.089],
        [0, 0.012, -0.004, 0.091, 0.099],
        [0, 0.072, -0.006, 0.087, 0.09],
        [0, 0.111, -0.011, 0.064, 0.061],
        [0, 0.126, -0.009, 0.003],
      ],
      (x, y, z) => color(skin).lerp(shade, clamp(0.28 - y * 2 + 3 * Math.abs(x))),
      w.cpu ? 12 : 20
    )
    f.oval([0, 0.042, -0.032], [0.099, 0.102, 0.102], hair, [0.2], 20)
    for (const d of [-1, 1]) {
      f.oval([d * 0.081, -0.002, -0.043], [0.022, 0.061, 0.063], hair, [0.34], 12)
      f.oval([d * 0.088, -0.023, -0.003], [0.013, 0.024, 0.018], shade, [], 10)
      f.oval([d * 0.038, -0.009, 0.084], [0.017, 0.006, 0.006], 0xffedcd, [0, 0.38 * d, 0.06 * d], 10)
      f.oval([d * 0.036, -0.009, 0.09], [0.006, 0.006, 0.004], 0x3b2a20, [], 9)
      f.curl(
        [
          [d * 0.014, 0.012, 0.093],
          [d * 0.04, 0.018, 0.084],
          [d * 0.068, 0.014, 0.066],
        ],
        [0.002, 0.005, 0.001],
        hair,
        7,
        5
      )
      f.curl(
        [
          [d * 0.016, 0.091, 0.068],
          [d * 0.069, 0.067, 0.06],
          [d * 0.088, 0.031, 0.026],
        ],
        [0.005, 0.017, 0.002],
        hair,
        8,
        6
      )
    }
    f.curl(
      [
        [0, 0.016, 0.089],
        [0, -0.038, 0.108],
        [0, -0.047, 0.09],
      ],
      [0.006, 0.014, 0.012],
      shade,
      9,
      8
    )
    f.curl(
      [
        [-0.024, -0.065, 0.086],
        [0, -0.067, 0.096],
        [0.025, -0.065, 0.086],
      ],
      [0.001, 0.005, 0.001],
      lip,
      8,
      5
    )
    const o = f.place()
    body.add(o)
    o.position.set(...local(at))
    o.rotation.set(pitch, angle + yaw, roll, 'YXZ')
    // Only the unladen heads can turn. Both inverted crowns stay planted.
    if (!roll)
      w.animate.push((t) => {
        const a = t * (0.58 + 0.03 * phase) + phase
        o.rotation.y = angle + yaw + 0.067 * Math.sin(a)
        o.rotation.x = pitch + 0.031 * Math.sin(2 * a + 0.4)
      })
  }

  function torso(hip, chest, face, yaw = 0) {
    const axis = [Math.sin(angle + yaw), 0, Math.cos(angle + yaw)]
    const along = (t) => blend(hip, chest, t)
    const stations = [
      [along(-0.2), 0.008],
      [along(-0.155), 0.119, 0.109],
      [along(-0.06), 0.158, 0.133],
      [hip, 0.167, 0.14],
      [along(0.14), 0.157, 0.124],
      [along(0.32), 0.129, 0.108],
      [along(0.5), 0.137, 0.122],
      [along(0.68), 0.163, 0.137],
      [along(0.84), 0.18, 0.127],
      [chest, 0.185, 0.094],
      [along(1.065), 0.128, 0.079],
      [along(1.11), 0.056, 0.052],
    ]
    const trunk = tube(stations, axis)
    // Model the lumbar groove, shoulder blades and paired haunches directly on
    // the section rings. The near acrobat turns his back to the viewer.
    const p = trunk.attributes.position
    for (let i = 0; i < p.count; i++) {
      const j = Math.floor(i / n),
        t = (2 * Math.PI * (i % n)) / n
      const back = Math.max(0, -Math.cos(t))
      const lobe = Math.sin(2 * t) ** 2
      const relief = [0, 0.04, 0.13, 0.14, 0.063, -0.011, -0.02, 0.036, 0.072, 0.031, 0, 0][j]
      const gain = 1 + back * (relief * lobe - 0.057 * back ** 7)
      const c = local(stations[j][0])
      p.setXYZ(
        i,
        c[0] + (p.getX(i) - c[0]) * gain,
        c[1] + (p.getY(i) - c[1]) * gain,
        c[2] + (p.getZ(i) - c[2]) * gain
      )
    }
    trunk.computeVertexNormals()
    tube([
      [chest, 0.09],
      [blend(chest, face, 0.46), 0.058],
      [face, 0.063],
    ])
  }

  function leg(hip, knee, ankle, toe) {
    const thigh = (t) => blend(hip, knee, t),
      shin = (t) => blend(knee, ankle, t)
    tube([
      [thigh(-0.09), 0.055],
      [hip, 0.094],
      [thigh(0.18), 0.102],
      [thigh(0.45), 0.091],
      [thigh(0.75), 0.068],
      [thigh(0.93), 0.062],
      [knee, 0.057],
      [thigh(1.09), 0.018],
    ])
    tube([
      [shin(-0.07), 0.033],
      [knee, 0.057],
      [shin(0.21), 0.071],
      [shin(0.37), 0.073],
      [shin(0.62), 0.051],
      [shin(0.86), 0.035],
      [ankle, 0.037],
      [shin(1.07), 0.015],
    ])
    const sole = (t) => blend(ankle, toe, t)
    tube([
      [sole(-0.19), 0.008],
      [sole(-0.13), 0.042],
      [ankle, 0.053],
      [sole(0.32), 0.047],
      [sole(0.65), 0.041],
      [sole(0.89), 0.03],
      [toe, 0.002],
    ])
  }

  function arm(shoulder, elbow, wrist, tips) {
    const a = (t) => blend(shoulder, elbow, t),
      b = (t) => blend(elbow, wrist, t)
    tube([
      [a(-0.145), 0.006],
      [a(-0.06), 0.05],
      [shoulder, 0.065],
      [a(0.22), 0.064],
      [a(0.53), 0.053],
      [a(0.87), 0.042],
      [elbow, 0.042],
      [a(1.105), 0.01],
    ])
    tube([
      [b(-0.087), 0.017],
      [elbow, 0.041],
      [b(0.23), 0.048],
      [b(0.5), 0.041],
      [b(0.84), 0.029],
      [wrist, 0.026],
      [b(1.074), 0.011],
    ])
    const planted = Math.abs(wrist[1]) < 0.08
    const p = (t) => blend(wrist, tips, t)
    const dir = new Vector3(...tips).sub(new Vector3(...wrist)).normalize()
    const across = dir
      .clone()
      .cross(planted ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1))
      .normalize()
    const finger = (t, offset) => shift(p(t), ...across.clone().multiplyScalar(offset).toArray())
    tube([
      [p(-0.08), 0.017],
      [wrist, 0.027],
      [p(0.32), 0.032],
      [p(0.53), 0.023],
      [p(0.63), 0.006],
    ])
    for (const k of [-1.5, -0.5, 0.5, 1.5]) {
      tube([
        [finger(0.39, k * 0.013), 0.009],
        [finger(0.68, k * 0.015), 0.008],
        [finger(0.985 - 0.07 * Math.abs(k), k * 0.017), 0.007],
        [finger(1.035 - 0.07 * Math.abs(k), k * 0.018), 0.001],
      ])
    }
    tube([
      [finger(0.15, -0.012), 0.014],
      [finger(0.36, -0.037), 0.013],
      [finger(0.61, -0.055), 0.003],
    ])
  }

  // Place the head under the same anchor, so the motion is independent
  // of the height of the surrounding banks.
  function finish(at, ...angles) {
    const body = m.place(1.06, 0, 0, 0)
    head(body, at, ...angles)
  }
  return { torso, leg, arm, finish }
}

// The two heads are seen from opposite sides. Two parallel pairs of
// shins rise to an arch where the toes nearly meet.
function headstands(w) {
  for (const d of [-1, 1]) {
    const a = miniature(
      w,
      d < 0 ? 'Стойка спиной к реке' : 'Стойка лицом к реке',
      -0.47 + d * 0.209,
      d < 0 ? 0xedd9b5 : 0xf1dbb8,
      d < 0 ? 0x343027 : 0x795a38,
      0
    )
    const face = [0, 0.144, -0.012 * d]
    a.torso([0.002 * d, 1.021, 0], [0, 0.391, 0], face, d < 0 ? Math.PI : 0)
    for (const k of [-1, 1]) {
      a.leg(
        [k * 0.086, 1.018, 0],
        [k * 0.082, 1.568, 0.044 * d],
        [d * -0.029 + k * 0.042, 2.086, k * 0.056],
        [d * -0.181 + k * 0.045, 2.19, k * 0.063]
      )
    }
    a.arm(
      [d * 0.161, 0.39, 0],
      [d * 0.489, 0.493, 0.054 * d],
      [d * 0.366, 0.04, 0.095 * d],
      [d * 0.218, 0.017, 0.143 * d]
    )
    a.arm(
      [-d * 0.139, 0.39, 0.067 * d],
      [-d * 0.263, 0.429, d > 0 ? 0.348 : -0.146],
      [-d * 0.168, 0.039, 0.158 * d],
      [-d * 0.01, 0.016, 0.174 * d]
    )
    a.finish(face, d < 0 ? Math.PI - 0.1 : -0.09, 0, Math.PI)
  }
}

function leftCouple(w) {
  const standing = miniature(w, 'У струи слева', -4.235, 0xcfa87f, 0x4d3527, 1)
  const face = [0.137, 1.715, 0.038]
  standing.torso([0, 0.913, 0.012], [0.061, 1.496, 0], face, 0.53)
  standing.leg([-0.074, 0.927, 0.056], [-0.069, 0.49, 0.093], [-0.053, 0.053, 0.091], [0.13, 0.04, 0.168])
  standing.leg(
    [0.065, 0.929, -0.057],
    [0.174, 0.494, -0.085],
    [0.13, 0.104, -0.112],
    [0.289, 0.014, -0.058]
  )
  standing.arm(
    [-0.089, 1.474, 0.077],
    [-0.319, 1.305, 0.285],
    [-0.594, 1.26, 0.47],
    [-0.742, 1.205, 0.56]
  )
  standing.arm([0.195, 1.481, -0.08], [0.415, 1.195, -0.14], [0.257, 1.064, 0.091], [0.135, 0.94, 0.174])
  standing.finish(face, 2.305, 0.38)

  const seated = miniature(w, 'Сидящий с раскрытой ладонью', -2.632, 0xe7cba4, 0x65432e, 2)
  const up = [0.137, 0.965, 0.027]
  seated.torso([0, 0.13, 0], [0.127, 0.732, 0], up, -0.79)
  seated.leg(
    [-0.044, 0.15, -0.074],
    [-0.488, 0.399, -0.114],
    [-0.942, 0.167, -0.138],
    [-1.127, 0.19, -0.108]
  )
  seated.leg([-0.012, 0.127, 0.08], [-0.54, 0.071, 0.103], [-1.071, 0.078, 0.11], [-1.188, 0.233, 0.138])
  seated.arm(
    [-0.007, 0.736, -0.103],
    [-0.265, 0.491, -0.116],
    [-0.482, 0.761, -0.072],
    [-0.661, 0.828, -0.021]
  )
  seated.arm([0.244, 0.719, 0.09], [0.397, 0.403, 0.117], [0.427, 0.04, 0.104], [0.602, 0.019, 0.131])
  seated.finish(up, -0.85, -0.39)
}

function reach(w) {
  const upper = miniature(w, 'Склонившийся с галереи', 1.395, 0xe7d3b0, 0x382d23, 3)
  const low = [0.88, 0.217, 0.076]
  upper.torso([0, 0.535, 0], [0.637, 0.27, 0.066], low, 1.57)
  upper.leg(
    [-0.031, 0.509, -0.084],
    [-0.31, 0.1, -0.095],
    [-0.825, 0.084, -0.086],
    [-0.989, 0.027, -0.061]
  )
  upper.leg([0.018, 0.53, 0.097], [0.197, 0.066, 0.1], [-0.336, 0.076, 0.126], [-0.535, 0.033, 0.138])
  upper.arm([0.634, 0.246, -0.056], [0.353, 0.153, -0.143], [0.63, 0.04, -0.128], [0.809, 0.018, -0.105])
  upper.arm([0.59, 0.229, 0.21], [0.806, -0.06, 0.35], [0.989, -0.39, 0.403], [1.031, -0.607, 0.421])
  upper.finish(low, 1.14, 0.26)

  const lower = miniature(w, 'Пловец под галереей', 2.205, 0xd7bc96, 0x604732, 4)
  const up = [-0.179, -1.514, -0.193]
  lower.torso([0.029, -2.302, -0.198], [-0.027, -1.69, -0.141], up, 1.26)
  for (const d of [-1, 1]) {
    lower.leg(
      [0.03, -2.303, -0.19 + d * 0.09],
      [0.266, -2.729, -0.095 + d * 0.11],
      [-0.157, -3.014, 0.01 + d * 0.126],
      [-0.323, -3.119, 0.035 + d * 0.13]
    )
  }
  lower.arm(
    [0.027, -1.668, -0.292],
    [0.11, -1.289, -0.079],
    [0.12, -0.965, 0.123],
    [0.107, -0.797, 0.176]
  )
  lower.arm(
    [-0.077, -1.664, 0.015],
    [0.093, -1.275, 0.123],
    [0.201, -0.898, 0.318],
    [0.228, -0.668, 0.398]
  )
  lower.finish(up, 1.04, -0.98)
}

function onlooker(w) {
  // The right-hand head and one outstretched arm clear the contour.
  // The feet on the far part of the ring are hidden in the painting.
  const a = miniature(w, 'Выглянувший из-за сферы', 5.468, 0xe8cda5, 0x795737, 6)
  const head = [-0.524, 1.395, 0.113]
  a.torso([0, 0.82, -0.025], [-0.344, 1.236, 0.061], head, -1.22)
  a.leg([-0.022, 0.82, -0.101], [-0.327, 0.49, -0.108], [-0.229, 0.056, -0.119], [-0.43, 0.037, -0.12])
  a.leg([0.025, 0.82, 0.064], [0.04, 0.423, 0.053], [0.318, 0.053, 0.094], [0.116, 0.033, 0.097])
  a.arm(
    [-0.399, 1.233, -0.098],
    [-0.725, 1.053, -0.114],
    [-1.021, 0.906, -0.133],
    [-1.177, 0.802, -0.139]
  )
  a.arm([-0.293, 1.235, 0.188], [-0.027, 1.103, 0.193], [0.162, 0.884, 0.133], [0.134, 0.716, 0.185])
  a.finish(head, -1.552, 0.51)
}

export function riverBalcony(w) {
  leftCouple(w)
  headstands(w)
  reach(w)
  onlooker(w)
}
