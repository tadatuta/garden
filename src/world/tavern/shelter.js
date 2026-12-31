import { modelTrunk, modelJoint } from '../figurePlanes.js'
import { Vector3 } from 'three'
import { clamp, color, TAU } from '../../paint.js'
import { expression } from '../acting.js'
import { Model } from '../art.js'
import { hand, foot } from '../extremities.js'
import { sitter as studyHead } from '../sitter.js'
import { assign, bind, blink, palette, pivot, pulse } from '../rig.js'
import { blend, join, placeParts, rings, sweep } from '../sculpt.js'

const period = 23
const { sin, cos } = Math

// These figures never leave their vessel. Keep a local palette so their
// eye and mouth animation doesn't change the seeds of the walkers.
function animate(m, parent, anchor, pose, marks) {
  const w = m.world
  assign(m, 0, 0)
  // Set every seat and tucked foot just above the floor planks. Sweep
  // end planes follow the spine, so trim only their lowest fold.
  if (anchor[1] > 0)
    for (const g of m.shapes) {
      const p = g.attributes.position
      for (let j = 0; j < p.count; j++) if (p.getY(j) + anchor[1] < -0.089) p.setY(j, -0.089 - anchor[1])
    }
  const b = palette()
  const o = m.place(1, 0, 0, 0)
  parent.add(o)
  o.position.set(...anchor)
  const paint = w.flesh ?? w.tableau
  if (paint) {
    o.material = paint
    o.onBeforeRender = (_r, _s, _c, _g, material) => {
      if (material !== paint) return
      material.uniforms.bones.value = b
      material.uniformsNeedUpdate = true
    }
  }
  const pt = new Vector3()
  let last
  function frame(seconds) {
    const still = w.motion === 'still'
    const t = still ? 0 : seconds % period
    pose(b, t)
    if (!still && w.pitSound && seconds > last && seconds - last < 0.45) {
      for (const [time, kind, joint, point] of marks) {
        if (last >= seconds - t + time || t < time) continue
        o.updateWorldMatrix(true, false)
        pt.fromArray(point).applyMatrix4(b[joint]).applyMatrix4(o.matrixWorld)
        w.pitSound(pt.x, pt.z, kind, pt.y)
      }
    }
    last = seconds
  }
  frame(0)
  w.animate.push(frame)
  return o
}

function profile(m, origin, angles, k, skin, wig) {
  studyHead(
    m,
    origin,
    k,
    angles,
    { skin, wig, length: 0.38, size: 0.129 },
    { tension: 0.18 + 0.11 * k, lean: angles[1] * 0.24, flush: k === 4 ? 0.56 : 0.23 }
  )
  // Keep only the close cap on uncovered heads. Locks below the hood are hidden.
  const hair = m.shapes.findIndex((g) => g.attributes.joints?.getY(0) === 2)
  if (hair > 0) for (const g of m.shapes.splice(hair + (skin === 0x5a2916 ? 0 : 1))) g.dispose()
  return m.faces[0]
}

const gold = (x, y, z) =>
  color(0xb79531).multiplyScalar(
    0.77 + 0.17 * cos(56 * x + 19 * y + 37 * z) + 0.058 * sin(114 * x + 141 * z)
  )
const linen = (x, y, z) =>
  color(0xc3c0a6).multiplyScalar(
    0.8 + 0.121 * sin(71 * x + 38 * z - 27 * y) + 0.036 * cos(194 * y - 126 * z)
  )

function cowl(m, cloth, origin, tilt) {
  // The two hoods have a dark lining and a turned edge around the eyes.
  const start = m.shapes.length
  const rows = [
    [-0.172, 0.005, 0.01, -0.05],
    [-0.146, 0.082, 0.117, -0.021],
    [-0.091, 0.122, 0.152, -0.014],
    [-0.017, 0.127, 0.165, -0.01],
    [0.074, 0.122, 0.153, -0.01],
    [0.118, 0.108, 0.139, -0.012],
    [0.131, 0.093, 0.121, -0.016],
    [0.126, 0.089, 0.117, -0.016],
    [0.093, 0.102, 0.13, -0.01],
    [0.031, 0.105, 0.143, -0.001],
    [-0.098, 0.076, 0.112, -0.008],
    [-0.121, 0.002, 0.002, 0],
  ]
  const n = m.world.cpu ? 21 : 36
  rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [z, rx, ry, y] = rows[i]
      const u = 1 + 0.042 * sin(7 * a + z * 6) + 0.034 * cos(9 * a - z * 13)
      return [rx * cos(a) * u, ry * sin(a) * u + y, z + 0.01 * sin(a + 0.74)]
    },
    (x, y, z, k) => (k > n * 7 ? color(0x261b11) : cloth(x, y, z))
  )
  placeParts(m, start, origin, tilt)
  assign(m, start, 3)
}

function watch(w, parent, hull) {
  const left = !hull.right
  const x = left ? -1.22 : -1.45
  const z = hull.width(x / hull.length) * 0.986
  const y = hull.sheer(x / hull.length) + 0.041
  const cloth = left ? gold : linen
  const m = new Model(w, 1551, 524, left ? 'Золотой рукав у румпеля' : 'Белый капюшон над бортом')
  const origin = [0, left ? 0.188 : 0.103, left ? 0.058 : -0.217]
  const tilt = left ? [0.33, -0.09, -0.267] : [0.214, -0.43, 0.042]
  const face = profile(m, origin, tilt, left ? 4 : 3, 0x5a2916, 0x1f180e)
  // Red fire catches a nose in each opening, the rest is almost black.
  for (const g of m.shapes) {
    const { position: p, color: c } = g.attributes
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k) - origin[0],
        v = p.getZ(k) - origin[2]
      const hit = Math.exp(-((x + 0.012) ** 2 * 2012 + (v - 0.097) ** 2 * 960))
      c.setXYZ(k, 0.43 * c.getX(k) + 0.691 * hit, 0.34 * c.getY(k) + 0.211 * hit, 0.28 * c.getZ(k))
    }
  }
  cowl(m, cloth, origin, tilt)
  const bend = left ? 0.064 : 0
  const coat = sweep(
    m,
    [
      [0, -y - 0.09, -0.675, 0.174, 0.117],
      [0, -y - 0.053, -0.672, 0.237, 0.153],
      [0, -0.362, -0.564, 0.236, 0.183],
      [0, -0.211, -0.521, 0.18, 0.164],
      [0, -0.081, -0.389, 0.207, 0.158],
      [0, -0.024, -0.312 + bend, 0.216, 0.113],
      [0, left ? 0.052 : -0.018, -0.265 + bend, 0.131, 0.088],
      [0, left ? 0.152 : 0.054, -0.182 + bend, 0.091, 0.077],
      [0, left ? 0.171 : 0.073, left ? -0.037 : -0.204, 0.079, 0.069],
    ],
    cloth,
    m.world.cpu ? 16 : 26,
    [0, 0, 1]
  )
  bind(coat, 0, 1, (_, h) => Math.max(0, 1 + 2.1 * h))
  const arm = m.shapes.length
  m.curl(
    [
      [0.093, -0.074, -0.327 + bend],
      [0.157, -0.057, -0.312 + bend],
      [0.204, -0.137, -0.463],
      [0.214, -0.293, -0.432],
      [0.194, -0.426, -0.378],
    ],
    [0.036, 0.102, 0.084, 0.072, 0.042],
    cloth,
    16,
    9
  )
  // The hidden hands point down into the boat, behind the gunwale.
  // Build at a positive height so these wrists do not take the palm-down pose.
  function tuckedHand(d, wrist) {
    const start = m.shapes.length
    hand(m, [0.032 * d, 0.76, -0.052], [0, 0.5, 0], d, 0x67462e, true, 0.57)
    placeParts(m, start, [wrist[0], wrist[1] - 0.42, wrist[2]], [0, 0, 0], [0.84, 0.84, 0.84])
    assign(m, start, 0)
  }
  tuckedHand(1, [0.194, -0.422, -0.378])
  if (left) {
    // Elbow on the rail, dark fingers reaching down over the water.
    sweep(
      m,
      [
        [-0.068, -0.061, -0.283, 0.046],
        [-0.141, -0.023, -0.225, 0.098],
        [-0.226, 0.102, -0.146, 0.095],
        [-0.26, 0.153, 0.005, 0.094],
        [-0.253, 0.105, 0.104, 0.087],
        [-0.234, 0.019, 0.153, 0.09],
        [-0.182, -0.123, 0.191, 0.078],
        [-0.137, -0.222, 0.211, 0.055],
        [-0.124, -0.276, 0.22, 0.042],
      ],
      gold,
      18,
      [0, 0, 1]
    )
    const wrist = m.shapes.length
    hand(m, [-0.25, 0.597, 0.12], [-0.125, 0.224, 0.22], -1, 0x644316, false, 2.69, -0.31)
    placeParts(m, wrist, [0, -0.5, 0], [0, 0, 0])
    assign(m, wrist, 2)
  } else {
    m.curl(
      [
        [-0.066, -0.071, -0.314],
        [-0.139, -0.022, -0.261],
        [-0.228, -0.092, -0.341],
        [-0.242, -0.226, -0.419],
        [-0.193, -0.412, -0.383],
      ],
      [0.043, 0.106, 0.097, 0.078, 0.051],
      cloth,
      22,
      11
    )
    tuckedHand(-1, [-0.193, -0.408, -0.383])
  }
  // Follow the coat at the shoulder and keep the cuffs planted at the rail.
  for (const g of m.shapes.slice(arm)) {
    if (g.hasAttribute('joints')) continue
    bind(g, 0, 1, (_, h, z) => clamp(1 + 2.1 * h) * clamp(-5 * z) * clamp(1 + 4 * (h + 0.08)))
  }
  const at = left ? 4.3 : 10.1
  animate(
    m,
    parent,
    [x, y, z],
    (b, t) => {
      const watch = pulse(t, at - 1.41, at, at + 1.6, at + 3.97)
      const lift = pulse(t, at - 0.74, at, at + 0.4, at + 1.821)
      pivot(b[1], b[0], [0, -0.314, -0.466], -0.052 * lift)
      pivot(b[2], b[0], [-0.124, -0.276, 0.22], 0.07 * watch, 0.068 * lift, -0.09 * lift)
      pivot(b[3], b[1], [0, -0.017, -0.201 + bend], -0.101 * watch, 0.227 * watch, 0.055 * lift)
      expression(
        b,
        face,
        blink(t, left ? 13 : 19),
        0.36 + 0.28 * watch,
        -0.37 + 0.5 * lift,
        0.41 * lift,
        -0.43,
        0.069 + lift * 0.26,
        0.18
      )
    },
    [[at, left ? 'rub' : 'linen', 1, [-0.148, 0, -0.12]]]
  )
}

function shelter(w, parent, i) {
  const m = new Model(w, 1551, 524, i ? 'Укрытый у мачты' : 'Лицо у углей')
  const skin = i ? 0xaa7150 : 0x8e5032
  const x = i ? 1.593 : 1.243
  const y = i ? 0.552 : 0.648
  const z = i ? 0.532 : 0.011
  const origin = [-0.107, 0, 0.031]
  const face = profile(
    m,
    origin,
    i ? [-0.039, -1.027, 0.042] : [0.179, -0.81, -0.078],
    i ? 1 : 4,
    skin,
    i ? 0x3c271a : 0x28190e
  )
  const shoulder = sweep(
    m,
    [
      [0.019, -y - 0.089, -0.113, 0.002, 0.002],
      [0.019, -y - 0.078, -0.113, 0.136, 0.121],
      [0.042, -y + 0.023, -0.126, 0.167, 0.154],
      [0.049, -0.336, -0.132, 0.132, 0.111],
      [0.017, -0.219, -0.081, 0.186, 0.134],
      [-0.016, -0.177, -0.062, 0.21, 0.116],
      [-0.052, -0.124, -0.026, 0.106, 0.084],
      [-0.09, -0.059, 0.024, 0.064, 0.068],
    ],
    skin,
    18,
    [0.57, 0, -0.82]
  )
  modelTrunk(shoulder, 18, {
    hip: 2,
    chest: 4.5,
    front: Math.PI,
    reach: i ? 0.158 : -0.12,
    strength: 1,
    support: -1,
  })
  bind(shoulder, 0, 3, (_, y) => Math.max(0, 1 + 6 * y))
  for (const d of [-1, 1]) {
    const knee = [-0.193, -0.307, 0.081 + d * 0.086]
    const ankle = [-0.128, -y - 0.011, -0.178 + d * 0.091]
    // Round the tight fold over the kneecap. The inner thigh and calf
    // converge here, so take the transverse axis across the bent leg.
    const leg = sweep(
      m,
      [
        [0.04, -y + 0.049, -0.08 + d * 0.087, 0.037],
        [0.007, -y + 0.064, -0.063 + d * 0.086, 0.084],
        [-0.067, -y * 0.694 - 0.07, 0.006 + d * 0.091, 0.095],
        [-0.129, -0.359, 0.058 + d * 0.09, 0.077],
        [-0.164, -0.317, 0.078 + d * 0.087, 0.066],
        [...knee, 0.063],
        [-0.213, -0.324, 0.066 + d * 0.087, 0.058],
        [-0.222, -0.357, 0.04 + d * 0.089, 0.056],
        [-0.211, -y * 0.693, 0.018 + d * 0.09, 0.056],
        [-0.173, -y * 0.856, -0.075 + d * 0.09, 0.059],
        [...ankle, 0.036],
      ],
      skin,
      12,
      [-0.45, 0, 1]
    )
    modelJoint(leg, 12, 5, true)
    const j = m.shapes.length
    foot(m, [0, 0, 0], false, d, skin, false)
    placeParts(m, j, ankle, [0, -1.583, 0])
    const socket = [-0.021 + d * 0.118, -0.2, -0.061 + d * 0.126]
    const elbow = d < 0 ? [-0.173, -0.404, -0.215] : [0.201, -0.423, 0.162]
    const wrist = d < 0 ? [-0.301, -0.455, -0.08] : [-0.023, -0.481, 0.257]
    const arm = sweep(
      m,
      [
        [-0.013 + d * 0.065, -0.207, -0.066 + d * 0.071, 0.029],
        [-0.015 + d * 0.098, -0.187, -0.062 + d * 0.103, 0.053],
        [...socket, 0.057],
        [...blend(socket, elbow, 0.09), 0.063],
        [...blend(socket, elbow, 0.25), 0.056],
        [...blend(socket, elbow, 0.72), 0.043],
        [...blend(socket, elbow, 0.885), 0.041],
        [...elbow, 0.037],
        [...blend(elbow, wrist, 0.125), 0.041],
        [...blend(elbow, wrist, 0.27), 0.043],
        [...blend(elbow, wrist, 0.77), 0.029],
        [...wrist, 0.025],
        [...blend(elbow, wrist, 1.054), 0.017],
      ],
      skin,
      12
    )
    modelJoint(arm, 12, 7)
    for (const g of [shoulder, arm]) join(g, socket, [0.087, 0.096, 0.084])
    const start = m.shapes.length
    hand(m, [elbow[0], 1 + elbow[1], elbow[2]], [wrist[0], 1 + wrist[1], wrist[2]], d, skin, true)
    placeParts(m, start, [0, -1, 0], [0, 0, 0])
  }
  for (const g of m.shapes) {
    const { position: p, color: c } = g.attributes
    for (let k = 0; k < p.count; k++) {
      const blend =
        (0.64 + 0.307 * cos(p.getX(k) * 18 + 1.91) + 0.124 * sin(p.getY(k) * 22)) * (i ? 0.79 : 0.91)
      c.setXYZ(k, c.getX(k) * blend, c.getY(k) * blend * 0.861, c.getZ(k) * blend * 0.716)
    }
  }
  const at = i ? 16.7 : 15.12
  animate(
    m,
    parent,
    [x, y, z],
    (b, t) => {
      const breath = pulse(t, at - 0.45, at + 0.05, at + 0.13, at + 0.63)
      const turn = pulse(t, at - 1, at, at + 1.1, at + 2.7)
      pivot(
        b[3],
        b[0],
        [-0.07, -0.117, -0.016],
        -0.108 * turn,
        (i ? -0.166 : 0.186) * turn,
        0.046 * breath,
        0,
        0.012 * breath
      )
      expression(
        b,
        face,
        blink(t, 11 + i),
        -0.57 + 0.18 * turn,
        0.12 + turn * 0.551,
        0.416 * breath,
        -0.383,
        0.044 + 0.47 * breath,
        0.21,
        0.17 * turn
      )
    },
    [[at, i ? 'caughtBreath' : 'shortGasp', 3, [-0.191, -0.061, 0.067]]]
  )
}

export function passengers(w, boat, hull) {
  watch(w, boat, hull)
  if (hull.right) {
    shelter(w, boat, 0)
    shelter(w, boat, 1)
  }
}

// Beneath the right gunwale only the crown and the arm break through. The
// second head is farther out, beyond a separate pair of inverted legs.
// The short continuations of the bodies are below the opaque lake surface.
function flounder(w, parent, arm) {
  const m = new Model(w, 1551, 524, arm ? 'Кисть у кромки льда' : 'Плывущий за кормой')
  const skin = arm ? 0xd8ac86 : 0xb58062
  const origin = [0, arm ? -0.076 : 0.069, 0]
  const face = profile(
    m,
    origin,
    arm ? [0.329, 0.131, 0.022] : [0.021, -0.394, -0.428],
    arm ? 1 : 4,
    skin,
    arm ? 0x4b291a : 0x48291b
  )
  const neck = sweep(
    m,
    [
      [-0.026, -0.419, -0.162, 0.139, 0.103],
      [-0.036, -0.368, -0.127, 0.185, 0.123],
      [-0.059, -0.244, -0.091, 0.196, 0.126],
      [-0.036, -0.16, -0.059, 0.086, 0.078],
      [0, origin[1] - 0.045, -0.016, 0.069, 0.065],
    ],
    skin,
    16
  )
  modelTrunk(neck, 16, { hip: -2, chest: 1.73, reach: arm ? 0.22 : -0.07, strength: 0.89 })
  bind(neck, 0, 3, (_, y) => (y + 0.226) * 4.4)
  if (arm) {
    const upper = sweep(
      m,
      [
        [-0.149, -0.231, -0.086, 0.073],
        [-0.19, -0.095, -0.061, 0.065],
        [-0.217, -0.036, -0.043, 0.056],
        [-0.25, 0.029, -0.036, 0.061],
        [-0.286, 0.091, -0.014, 0.054],
        [-0.323, 0.164, 0.006, 0.045],
        [-0.345, 0.19, 0.013, 0.042],
        [-0.373, 0.179, 0.021, 0.041],
        [-0.412, 0.15, 0.055, 0.043],
        [-0.472, 0.105, 0.093, 0.04],
        [-0.528, 0.074, 0.135, 0.031],
        [-0.576, 0.043, 0.18, 0.026],
      ],
      skin,
      16
    )
    modelJoint(upper, 16, 6)
    bind(upper, 0, 2, (_, y) => Math.max(0, y * 6))
    const start = m.shapes.length
    hand(m, [0, 0.329, -0.316], [0, 0.249, 0], -1, skin, false, 4.84, 0.03)
    placeParts(m, start, [-0.576, -0.206, 0.18], [0, -0.931, 0])
    assign(m, start, 1)
  }
  const marker = arm ? 8.73 : 18.29
  animate(
    m,
    parent,
    arm ? [4.195, 0, 1.724] : [6.173, 0, 1.572],
    (b, t) => {
      const strain = pulse(t, marker - 1.48, marker - 0.426, marker - 0.217, marker + 0.17)
      const gasping = pulse(t, marker - 0.45, marker, marker + 0.111, marker + 1.226)
      pivot(b[1], b[0], [-0.576, 0.043, 0.18], -0.168 * strain, -0.087 * strain, 0.049 * strain)
      pivot(b[2], b[0], [-0.576, 0.043, 0.18], 0.03 * strain, 0.016 * strain, 0.054 * strain)
      pivot(
        b[3],
        b[0],
        [0, -0.119, -0.083],
        -0.164 * gasping,
        -0.113 * strain,
        0.046 * strain,
        0,
        (arm ? 0.047 : 0.032) * gasping
      )
      expression(
        b,
        face,
        arm ? 1 : blink(t, 9),
        -0.38,
        -0.28 + gasping * 0.747,
        0.46 * gasping,
        -0.326,
        0.119 + gasping * 0.557,
        0.29
      )
    },
    arm ? [[marker, 'paddle', 1, [-0.643, 0.019, 0.237]]] : [[marker, 'sip', 3, [-0.034, 0.016, 0.057]]]
  )
}

export function below(w) {
  const parent = new Model(w, 1551, 524, 'Сколы в полынье')
  for (const [x, z, r] of [
    [4.16, 1.73, 0.263],
    [5.66, 0.98, 0.219],
    [6.171, 1.546, 0.183],
  ]) {
    for (let j = 0; j < 7; j++) {
      const a = j * 0.895
      const path = Array.from({ length: 6 }, (_, i) => {
        const radius = r * (1.21 + 0.2 * cos(j) + 0.061 * sin(3.9 * i))
        return [x + radius * sin(a + i * 0.108), 0.003, z + radius * cos(a + i * 0.108)]
      })
      parent.curl(path, [0.001, 0.004, 0.006, 0.006, 0.004, 0.0004], j % 2 ? 0x534b45 : 0x394345, 8, 5)
    }
  }
  const o = parent.place(0.95, 0, 0, 0)
  flounder(w, o, true)
  flounder(w, o, false)
  const m = new Model(w, 1551, 524, 'Две ноги над чёрным льдом')
  for (const d of [-1, 1]) {
    const start = m.shapes.length
    const offset = d * 0.079
    const x = offset - 0.045
    const ankle = [x + 0.164, 0.424 - 0.012 * d, 0.027 + d * 0.074]
    sweep(
      m,
      [
        [offset + 0.197, -0.312, d * 0.09, 0.092],
        [offset + 0.11, -0.148, d * 0.077, 0.087],
        [offset + 0.024, -0.021, d * 0.067, 0.061],
        [x + 0.017, 0.025, d * 0.064, 0.054],
        [x, 0.069, d * 0.067, 0.056],
        [x + 0.011, 0.102, d * 0.068, 0.054],
        [x + 0.038, 0.156, d * 0.072, 0.062],
        [x + 0.08, 0.233, d * 0.078, 0.064],
        [x + 0.117, 0.301, d * 0.081, 0.052],
        [x + 0.141, 0.36, d * 0.082, 0.039],
        [...ankle, 0.035],
      ],
      d < 0 ? 0xa5765a : 0xc59274,
      16
    )
    const at = m.shapes.length
    foot(m, [0, 0, 0], false, d, 0xcfa281, false)
    placeParts(m, at, ankle, [-0.944, -2.011 + 0.05 * d, 0.26 * d])
    assign(m, start, d < 0 ? 1 : 2)
  }
  animate(
    m,
    o,
    [5.661, 0, 0.977],
    (b, t) => {
      for (const d of [-1, 1]) {
        const kick = pulse(t, 12.4 + 0.205 * d, 12.92 + 0.18 * d, 13.21 + 0.17 * d, 14.71 + 0.2 * d)
        pivot(
          b[d < 0 ? 1 : 2],
          b[0],
          [d * 0.08, -0.147, 0],
          0.101 * d * kick,
          -0.074 * kick,
          0.124 * kick
        )
      }
    },
    [[13.26, 'wash', 1, [0, 0.004, 0]]]
  )
}
