// Middle figure at the foot of the ladder (stair crop, 194,142).
// The head stays over the narrow legs. A broken diagonal leads from
// the bright shoulder down towards the pale figure to the right.
// The far side of the coat, the shoes and the fingers are inferred.
import { BufferAttribute, MathUtils } from 'three'
import { clamp, color, fb, TAU } from '../../paint.js'
import { expression } from '../acting.js'
import { Model } from '../art.js'
import { hand } from '../extremities.js'
import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { U, V } from '../map.js'
import { attach, bind, chain, pivot, pulse } from '../rig.js'
import { blend, join, rings, sweep } from '../sculpt.js'
import { sitter } from '../sitter.js'

const { sin, cos } = Math
const { smoothstep } = MathUtils
const soot = color(0x0c0d0c)
const wool = color(0x38372e)
const ash = color(0x958d65)
const skin = 0x987553
const hip = [-0.009, 0.23, 0]
const neck = [-0.007, 0.383, 0.003]
const head = [-0.002, 0.42, 0.009]
const arms = [
  {
    id: 13,
    shoulder: [-0.041, 0.349, 0.029],
    elbow: [-0.061, 0.274, 0.047],
    wrist: [-0.053, 0.215, 0.077],
  },
  {
    id: 16,
    shoulder: [0.021, 0.351, -0.03],
    elbow: [0.059, 0.288, -0.012],
    wrist: [0.109, 0.248, 0.009],
  },
]

function cloth(x, y, z) {
  const stroke = fb(137 * x - 36 * y, 108 * z + 33 * y)
  return soot.clone().lerp(wool, 0.28 + 0.19 * stroke + 0.09 * sin(175 * x + 67 * z + 17 * y + stroke))
}

// Catch the same high oblique beam on the crown, shoulder seam and
// leading edge of the sleeve. Break up its reflection along the weave.
function glaze(g, fabric, strength) {
  const { position: p, normal: n, color: c } = g.attributes
  const art = new BufferAttribute(new Float32Array(3 * p.count), 3)
  const hair = g.attributes.joints?.getX(0) === 3 && g.attributes.joints.getY(0) === 2
  const dye = soot.clone()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const nap = fb(165 * x + 51 * y, 122 * z - 34 * y)
    // The tiny pale stroke over the temple belongs to the contour
    // of the whole head. Avoid a separate sparkle on every strand.
    const edge = hair
      ? clamp((0.42 * (x - head[0]) + y - head[1]) / 0.036)
      : clamp(0.61 * n.getX(i) + 0.76 * n.getY(i) + 0.21 * n.getZ(i))
    const light = strength * (0.4 + 0.28 * nap) * edge ** 5
    dye.fromBufferAttribute(c, i)
    if (fabric) art.setXYZ(i, 4 * x + 2.3 * z, 4 * y, -0.38)
    else dye.lerp(soot, 0.81 - 0.063 * nap)
    dye.lerp(ash, light)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.setAttribute('art', art)
}

function coat(m) {
  // The lower edge stays over the planted thighs while the shoulder
  // line turns. Roll the collar into the sloping sides of the neck.
  const rows = [
    [0.203, 0, 0],
    [0.197, 0.043, 0.034],
    [0.197, 0.049, 0.04],
    [0.204, 0.048, 0.039],
    [0.219, 0.047, 0.038],
    [0.23, 0.046, 0.036],
    [0.25, 0.042, 0.033],
    [0.263, 0.038, 0.03],
    [0.271, 0.037, 0.031],
    [0.284, 0.04, 0.034],
    [0.303, 0.043, 0.036],
    [0.322, 0.047, 0.037],
    [0.34, 0.05, 0.035],
    [0.351, 0.052, 0.034],
    [0.362, 0.046, 0.03],
    [0.371, 0.032, 0.022],
    [0.375, 0.024, 0.021],
    [0.38, 0.023, 0.02],
    [0.381, 0.017, 0.016],
    [0.393, 0.015, 0.016],
    [0.411, 0.014, 0.014],
  ]
  const n = m.world.cpu ? 26 : 46
  const g = rings(
    m,
    rows.length,
    n,
    (row, a) => {
      const [y, w, d] = rows[row]
      const h = smoothstep(y, 0.24, 0.36)
      const skirt = 1 - smoothstep(y, 0.2, 0.268)
      const ridge = sin(10 * a + 23 * y + 0.65 * sin(3 * a)) + 0.47 * sin(17 * a - 42 * y)
      const r = 1 + (0.018 + 0.041 * skirt) * ridge
      const twist = 0.46 + 0.37 * h
      const u = w * r * sin(a),
        f = d * r * cos(a)
      const high = smoothstep(y, 0.363, 0.411)
      return [
        hip[0] - 0.003 * h + 0.008 * high + u * cos(twist) + f * sin(twist),
        y + skirt * (0.004 * cos(a) - 0.006 * sin(a) + 0.001 * ridge) + 0.002 * h * sin(a),
        0.006 * high - u * sin(twist) + f * cos(twist),
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / n)
      if (row > 17) return color(skin).lerp(soot, 0.85)
      const seam = row === 3 || row === 17
      return cloth(x, y, z)
        .lerp(ash, seam ? 0.095 : 0)
        .multiplyScalar(row < 2 || row === 7 ? 0.54 : 1)
    }
  )
  modelTrunk(g, n, { hip: 5, chest: 13, strength: 0.62, reach: 0.084 })
  glaze(g, true, 0.94)
  chain(g, n, [0, 2, 3], [6 / 20, 15 / 20, 1])
  return g
}

function leg(m, d) {
  const seat = [hip[0] + 0.021 * d, 0.23, -0.011 * d]
  const knee = [0.006 + 0.017 * d, 0.132, -0.006 * d + 0.014]
  const ankle = [-0.006 + 0.026 * d, 0.019, -0.027 * d]
  const n = m.world.cpu ? 12 : 20
  const g = sweep(
    m,
    [
      [...seat, 0.021, 0.023],
      [...blend(seat, knee, 0.29), 0.022, 0.024],
      [...blend(seat, knee, 0.58), 0.018, 0.02],
      [...blend(seat, knee, 0.82), 0.014, 0.016],
      [...knee, 0.013, 0.015],
      [...blend(knee, ankle, 0.11), 0.012, 0.013],
      [...blend(knee, ankle, 0.31), 0.014, 0.015],
      [...blend(knee, ankle, 0.5), 0.013, 0.014],
      [...blend(knee, ankle, 0.81), 0.009, 0.01],
      [...ankle, 0.008, 0.009],
    ],
    cloth,
    n
  )
  bind(modelJoint(g, n, 4, true), 0)
  glaze(g, true, 0.42)
  // The two narrow marks below the hem break off at the knees.
  const { position: p, color: dye } = g.attributes
  const tint = wool.clone()
  for (let i = 0; i < p.count; i++) {
    const h = smoothstep(p.getY(i), 0.109, 0.15)
    const ridge = Math.max(0, cos((TAU * i) / n - 0.42 + 4 * p.getY(i)))
    tint
      .fromBufferAttribute(dye, i)
      .lerp(ash, h * ridge ** 8 * (0.13 + 0.09 * fb(175 * p.getX(i), 82 * p.getY(i))))
    dye.setXYZ(i, tint.r, tint.g, tint.b)
  }

  const rows = [
    [0, 0.011, 0, 0],
    [0, 0.011, 0.01, 0.026],
    [0.003, 0.011, 0.011, 0.027],
    [0.008, 0.012, 0.011, 0.026],
    [0.012, 0.009, 0.01, 0.022],
    [0.016, 0.003, 0.009, 0.016],
    [0.022, 0, 0.009, 0.011],
    [0.025, 0, 0.007, 0.008],
  ]
  const angle = 0.82 + 0.19 * d
  const shoe = rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [y, c, w, l] = rows[i]
      const u = w * sin(a) * (1 + 0.17 * cos(a)),
        f = c + l * cos(a)
      return [ankle[0] + u * cos(angle) + f * sin(angle), y, ankle[2] - u * sin(angle) + f * cos(angle)]
    },
    (x, y, z, i) => cloth(x, y, z).multiplyScalar(i < 3 * n ? 0.42 : 0.74)
  )
  bind(shoe, 0)
  glaze(shoe, true, 0.18)
}

function arm(m, trunk, { id, shoulder, elbow, wrist }) {
  const n = m.world.cpu ? 14 : 22
  const g = sweep(
    m,
    [
      [...blend(shoulder, elbow, -0.21), 0],
      [...blend(shoulder, elbow, -0.16), 0.012],
      [...shoulder, 0.018],
      [...blend(shoulder, elbow, 0.19), 0.019],
      [...blend(shoulder, elbow, 0.44), 0.017],
      [...blend(shoulder, elbow, 0.79), 0.013],
      [...elbow, 0.013],
      [...blend(elbow, wrist, 0.14), 0.014],
      [...blend(elbow, wrist, 0.39), 0.013],
      [...blend(elbow, wrist, 0.72), 0.01],
      [...blend(elbow, wrist, 0.92), 0.009],
      [...wrist, 0.009],
      [...wrist, 0.005],
    ],
    cloth,
    n,
    [0, 0, 1]
  )
  modelJoint(g, n, 6)
  join(g, shoulder, [0.021, 0.027, 0.02])
  join(trunk, shoulder, [0.023, 0.029, 0.023], 0.53)
  glaze(g, true, id === 16 ? 1 : 0.51)
  chain(g, n, [2, id, id + 1, id + 2], [2 / 12, 4 / 12, 8 / 12, 1])

  const start = m.shapes.length
  const reaching = id === 16
  hand(
    m,
    elbow,
    wrist,
    reaching ? 1 : -1,
    skin,
    !reaching,
    reaching ? 0.64 : 0.19,
    reaching ? -0.82 : 0.21
  )
  for (const part of m.shapes.slice(start)) {
    part
      .translate(...wrist.map((v) => -v))
      .scale(0.25, 0.25, 0.25)
      .translate(...wrist)
    glaze(part, false, reaching ? 0.6 : 0.29)
    if (reaching) {
      bind(part, 18, 19, (x, y, z) =>
        smoothstep(Math.hypot(x - wrist[0], y - wrist[1], z - wrist[2]), 0.021, 0.034)
      )
    } else bind(part, id + 2)
  }
}

const knuckles = blend(arms[1].wrist, arms[1].elbow, -0.29)
function follow({ b, face }, time) {
  const t = time % 19
  const breath = 0.5 - 0.5 * cos((TAU * t * 5) / 19 + 0.24 * sin((TAU * t) / 19))
  const watch = pulse(t, 2.99, 3.53, 4.72, 5.83)
  const lean = pulse(t, 3.34, 4.36, 4.52, 5.86)
  const reach = pulse(t, 3.59, 4.49, 4.83, 6.12)
  const exhale = pulse(t, 4.49, 4.72, 4.98, 5.57)
  const settle = pulse(t, 5.01, 5.76, 6.14, 7.92)
  const glance = pulse(t, 11.6, 12.48, 13.82, 15.66)
  pivot(
    b[2],
    b[0],
    hip,
    0.013 * breath,
    0.08 * lean - 0.059 * glance,
    -0.07 * lean + 0.039 * settle,
    0,
    0.0018 * breath - 0.002 * exhale
  )
  pivot(
    b[3],
    b[2],
    neck,
    0.094 * watch - 0.118 * glance,
    0.13 * watch - 0.24 * glance,
    -0.185 * watch + 0.146 * glance + 0.047 * settle
  )
  const blink =
    pulse(t, 5.15, 5.23, 5.29, 5.48) +
    pulse(t, 10.36, 10.44, 10.49, 10.65) +
    pulse(t, 16.44, 16.54, 16.59, 16.8)
  expression(
    b,
    face,
    blink,
    0.48 * watch - 0.5 * glance,
    -0.13 - 0.71 * watch + 0.49 * glance,
    0.21 * watch,
    -0.13 * lean,
    0.038 * breath + 0.32 * exhale,
    0.12 * reach
  )
  for (const { id, shoulder, elbow, wrist } of arms) {
    const lead = id === 16
    const swing = lead ? reach : -0.52 * lean + 0.32 * settle
    pivot(b[id], b[2], shoulder, 0.044 * swing, 0.023 * breath, 0.139 * swing)
    pivot(b[id + 1], b[id], elbow, 0, -0.088 * swing, 0.059 * swing - 0.048 * settle)
    pivot(b[id + 2], b[id + 1], wrist, 0.037 * breath, 0.051 * swing, -0.082 * swing + 0.12 * settle)
  }
  // Let the fingers open just before the wrist arrives, then curl
  // back towards the palm while the breath dies away.
  const open = pulse(t, 3.79, 4.37, 4.65, 5.19)
  pivot(b[19], b[18], knuckles, 0, 0.14 * open - 0.21 * settle)
}

export function sleeve(w, gable, origin, b) {
  const position = origin.clone().applyQuaternion(gable.quaternion).add(gable.position)
  const m = new Model(w, U(position.x), V(position.z), 'Тянущийся вслед у лестницы')
  sitter(
    m,
    head,
    3,
    [0.105, 1.069, 0.046],
    { skin, wig: 0x484332, size: 0.034, length: 0.41 },
    { tension: 0.68, lean: 0.31, flush: 0.17 }
  )
  for (const g of m.shapes) glaze(g, false, 0.68)
  const trunk = coat(m)
  for (const d of [-1, 1]) leg(m, d)
  for (const side of arms) arm(m, trunk, side)
  const o = m.place(b, gable.rotation.y, 0, 0)
  o.position.copy(position)
  o.material = w.flesh
  o.actor = attach(w, o, follow, { key: 'ladder-sleeve', face: m.faces[0] })
  return o.actor
}
