// Museum image x 33488–33531, y 2617–2685. The dark arch of the back,
// the hanging hand and the sliver of light in front of the knee survive.
// The far arm, the stagger of the feet and the face in shadow are inferred.
import { Vector3 } from 'three'
import { clamp, color, fb, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { cueOffset } from '../events.js'
import { foot, hand } from '../extremities.js'
import { miniatureTorso } from '../miniatures.js'
import { assign, attach, bind, pivot, pulse } from '../rig.js'
import { riverFace } from '../riverFaces.js'
import { blend, join, placeParts, sweep } from '../sculpt.js'
import { abutment } from '../skyline.js'

const skin = 0x94674b
const hips = [0, 0.76, -0.135]
const nape = [0, 1.148, 0.266]
const effort = [18, 7]

function back(m, n) {
  const rows = [
    [0, 0.616, -0.11, 0.002],
    [0, 0.658, -0.133, 0.134, 0.101],
    [0, 0.707, -0.144, 0.165, 0.136],
    [...hips, 0.173, 0.15],
    [0, 0.828, -0.109, 0.16, 0.146],
    [0, 0.892, -0.071, 0.142, 0.144],
    [0, 0.949, -0.029, 0.144, 0.148],
    [0, 1.003, 0.032, 0.159, 0.15],
    [0, 1.046, 0.093, 0.177, 0.148],
    [0, 1.08, 0.159, 0.184, 0.133],
    [0, 1.102, 0.204, 0.166, 0.111],
    [0, 1.123, 0.237, 0.107, 0.093],
    [...nape, 0.072, 0.08],
    [0, 1.18, 0.304, 0.068, 0.067],
    [0, 1.224, 0.34, 0.069, 0.066],
    [0, 1.263, 0.366, 0.015],
  ]
  const heights = [
    -0.22, -0.16, -0.08, 0, 0.12, 0.24, 0.39, 0.53, 0.66, 0.8, 0.9, 0.97, 1, 1.09, 1.18, 1.26,
  ]
  miniatureTorso(m, rows, skin, n, [0, 0, 1], heights)
  const trunk = m.shapes[0]
  bind(trunk, 0, 1, (_x, _y, _z, i) => (Math.floor(i / n) - 3) / 5)
  const j = trunk.attributes.joints
  for (let i = n * 12; i < j.count; i++) j.setXYZ(i, 1, 2, 85 * (Math.floor(i / n) - 12))
  return trunk
}

function head(m) {
  const start = m.shapes.length
  riverFace(m, skin, 0x201919, -1)
  for (const s of [-1, 1]) {
    bind(m.oval([s * 0.037, -0.009, 0.092], [0.021, 0.009, 0.006], skin, [0, s * 0.4], 12), 7)
  }
  const frame = placeParts(m, start, [-0.017, 1.278, 0.376], [0.48, -0.467, -0.102], [1.17, 1.22, 1.23])
  assign(m, start, 2)
  return new Vector3(0, 0, -1).transformDirection(frame).multiplyScalar(0.018)
}

// The cold darks are broken by ochre flecks facing the light from the
// opening. Paint these in bind space so they turn with the shoulders.
function shadow(m) {
  const black = color(0x0a1014),
    gold = color(0xbb9659),
    dye = color(0)
  for (const g of m.shapes) {
    const { position: p, color: c, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const grain = fb(38 * x + 13 * z, 18 * y + 8 * z)
      const rim = clamp(-0.78 * n.getX(i) - 0.49 * n.getY(i) + 0.42 * n.getZ(i))
      dye
        .fromBufferAttribute(c, i)
        .lerp(black, clamp(0.74 + 0.11 * grain + 0.062 * n.getX(i)))
        .lerp(gold, (0.32 + 0.16 * grain) * rim ** 4)
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
  }
}

export function sillWatch(w, span) {
  const m = new Model(w, span.right, span.v, 'Наблюдатель над светлым окном')
  const n = w.cpu ? 10 : 16
  const torso = back(m, 2 * n)
  const lid = head(m)
  const arms = []

  function limb(a, b, c, leg, id) {
    const row = (p, q, f, r, d = r) => [...blend(p, q, f), r, d]
    const upper = leg ? 0.094 : 0.067
    const bend = leg ? 0.058 : 0.041
    const end = leg ? 0.035 : 0.026
    const arc = (u, r) => [
      ...b.map((v, i) => v + 0.18 * ((1 - u) ** 2 * (a[i] - v) + u * u * (c[i] - v))),
      bend * r,
      bend * (r + 0.033),
    ]
    const g = sweep(
      m,
      [
        row(a, b, -0.17, 0.002),
        row(a, b, -0.11, upper * 0.78),
        row(a, b, 0, upper),
        row(a, b, 0.17, upper * 1.04),
        row(a, b, 0.39, upper * 0.94),
        row(a, b, 0.62, upper * 0.79),
        arc(0, 1.07),
        arc(0.25, 1.01),
        arc(0.5, 0.98),
        arc(0.75, 0.99),
        arc(1, 1.09),
        row(b, c, 0.36, bend * 1.16),
        row(b, c, 0.54, bend),
        row(b, c, 0.77, end * 1.1),
        row(b, c, 0.94, end),
        [...c, end, end * 1.08],
        row(b, c, 1.048, 0.003),
      ],
      skin,
      n
    )
    const r = [upper * 1.55, upper * 1.67, upper * 1.52]
    join(g, a, r)
    join(torso, a, r, 0.54)
    if (leg) {
      bind(g, 0)
      const start = m.shapes.length
      foot(m, c, false, Math.sign(a[0]), skin)
      // Compress the pads on the flat sill, preserving the arch.
      for (const part of m.shapes.slice(start)) {
        const p = part.attributes.position
        for (let i = 0; i < p.count; i++)
          p.setY(i, Math.max(0, p.getY(i) - 0.005 * clamp(1 - p.getY(i) / 0.056)))
        part.computeVertexNormals()
      }
      assign(m, start, 0)
    } else {
      bind(g, 1, id, (_x, _y, _z, i) => (Math.floor(i / n) - 1) / 3)
      const j = g.attributes.joints
      for (let i = 6 * n; i < j.count; i++)
        j.setXYZ(i, id, id + 1, Math.round(255 * clamp((Math.floor(i / n) - 6) / 4)))
      const start = m.shapes.length
      hand(m, b, c, Math.sign(a[0]), skin, false, 0.61, 0.17)
      assign(m, start, id + 1)
      arms.push({ shoulder: a, elbow: b, id })
    }
  }
  limb([0.086, 0.746, -0.139], [0.125, 0.419, -0.065], [0.117, 0.079, -0.151], true)
  limb([-0.086, 0.746, -0.131], [-0.117, 0.438, 0.045], [-0.118, 0.079, 0.014], true)
  limb([0.162, 1.06, 0.181], [0.218, 0.758, 0.226], [0.196, 0.501, 0.231], false, 3)
  limb([-0.161, 1.065, 0.171], [-0.214, 0.756, 0.135], [-0.214, 0.501, 0.179], false, 5)
  shadow(m)
  const o = m.place(0.167, -Math.PI / 2, 0, abutment(span, 1) + 0.78)
  o.position.x -= 0.885
  o.position.z += 0.95
  o.material = w.flesh

  function watch({ b }, time) {
    const t = cueOffset(time, effort, 7)
    const breath = Math.sin((TAU * (t + 7) * 4) / effort[0])
    const lean = pulse(t, -2.15, -0.24, 0.09, 1.41)
    const raise = pulse(t, 0.12, 0.72, 1.31, 3.54)
    const follow = pulse(t, -1.35, -0.18, 0.27, 1.96)
    const turn = pulse(t, 5.2, 6.84, 7.55, 9.8)
    pivot(b[1], b[0], hips, 0.014 * breath + 0.075 * lean - 0.069 * raise, -0.042 * lean)
    pivot(
      b[2],
      b[1],
      nape,
      -0.025 * breath - 0.14 * follow + 0.088 * raise,
      -0.088 * follow + 0.24 * turn,
      0.061 * turn
    )
    const open =
      1 -
      pulse(t, 0.33, 0.42, 0.48, 0.65) -
      pulse(t, 5.3, 5.4, 5.48, 5.69) -
      pulse(t, -3.52, -3.43, -3.39, -3.22)
    pivot(b[7], b[2], nape, 0, 0, 0, lid.x * open, lid.y * open, lid.z * open)
    const swing = pulse(t, 0.14, 0.88, 1.17, 2.46)
    for (const { shoulder, elbow, id } of arms) {
      const near = id === 3
      pivot(b[id], b[1], shoulder, -0.017 * breath - 0.068 * lean + (near ? 0.11 : 0.065) * swing)
      pivot(b[id + 1], b[id], elbow, -0.012 * breath - (near ? 0.21 : 0.09) * swing, 0.097 * follow)
    }
  }
  return attach(w, o, watch, { key: 'sill-watch' })
}
