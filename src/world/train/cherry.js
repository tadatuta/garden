import { BufferAttribute, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { bind, pivot } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

function headroll(m, slot) {
  // An S-shaped forelock slips out of the roll and doubles back on the brow.
  for (let j = 0; j < 3; j++) {
    const path = [
      [0.37, 0.79, 0.26],
      [0.26, 0.69, 0.641],
      [0.04, 0.559, 0.744],
      [-0.191, 0.493, 0.732],
      [-0.32, 0.357, 0.702],
      [-0.258, 0.269, 0.734],
      [-0.171, 0.349, 0.706],
    ].map(([x, y, z]) => [x - 0.031 * j, y + 0.042 * j, z - 0.028 * j])
    const lock = m.curl(
      path,
      [0.021, 0.061, 0.052, 0.033, 0.004],
      [0x472720, 0x855135, 0x59341e][j],
      32,
      8
    )
    bind(lock, slot, 2)
  }

  // A roll of watered green silk, gathered up under a fine gold cord.
  const point = (t, turn, r) => {
    const radius = 0.512 + r * Math.cos(turn)
    return [radius * Math.sin(t), 1.005 + r * Math.sin(turn), 1.09 * radius * Math.cos(t) - 0.057]
  }
  const dark = color(0x1a3934),
    silk = color(0x65968a)
  rings(
    m,
    17,
    112,
    (j, t) => {
      const turn = (TAU * j) / 16
      return point(t, turn, 0.185 - 0.017 * Math.cos(14 * t - turn))
    },
    (x, y, z, i) => {
      const fold = Math.cos((TAU * (i % 112)) / 8 - (Math.floor(i / 112) * TAU) / 16)
      return dark
        .clone()
        .lerp(silk, 0.54 - 0.34 * fold)
        .multiplyScalar(1 - 5 * (y - 0.948) ** 2)
    }
  )
  const cord = Array.from({ length: 225 }, (_, i) => point((TAU * i) / 224, (TAU * i) / 16, 0.17))
  m.curl(cord, [0.015, 0.016, 0.015], 0xd5ab53, 282, 6)
  // A drop pearl in a scalloped socket hangs over the left temple.
  const [x, y, z] = cord[208]
  m.oval([x, y, z], [0.082, 0.079, 0.065], 0x986123, [], 12)
  for (let k = 0; k < 6; k++) {
    const t = (TAU * k) / 6
    m.oval(
      [x + 0.065 * Math.sin(t), y + 0.067 * Math.cos(t), z + 0.046],
      [0.026, 0.026, 0.025],
      0xe7ba61,
      [],
      8
    )
  }
  m.oval([x - 0.024, y, z + 0.064], [0.048, 0.048, 0.038], 0xa32c1b, [], 12)
  m.oval([x - 0.044, y - 0.134, z + 0.082], [0.052, 0.087, 0.049], 0xe8d8af, [-0.42, 0, -0.26], 14)
  m.oval([x - 0.071, y - 0.115, z + 0.117], [0.013, 0.019, 0.012], 0xfffae0, [], 7)
}

function fruit(m) {
  // Broader across the shoulders, divided by a shallow suture. The last
  // rings turn down into the stalk socket, which is slightly off centre.
  const point = (t, a) => {
    const h = Math.sin(t),
      c = Math.cos(t)
    const seam = Math.exp(-68 * Math.sin(a - 0.19 + h * 0.13) ** 2)
    const r = 1.48 * c * (1 + 0.102 * h - 0.043 * seam * (1 + 0.69 * h))
    const pit = Math.exp(-8 * (1 - h))
    return [
      r * Math.sin(a) + 0.105 * pit,
      2.42 + 1.37 * h - 0.406 * pit + 0.04 * r * Math.sin(a),
      0.934 * r * Math.cos(a) - 0.057,
    ]
  }
  const wine = color(0x58182a),
    red = color(0xb02a19),
    orange = color(0xea6636),
    cream = color(0xffdeab)
  const sides = 80
  rings(
    m,
    45,
    sides,
    (j, a) => point(Math.PI * (j / 44 - 0.5), a),
    (x, y, z, i) => {
      const t = Math.PI * (Math.floor(i / sides) / 44 - 0.5)
      const a = (TAU * (i % sides)) / sides
      const seam = Math.exp(-95 * Math.sin(a - 0.19 + Math.sin(t) * 0.13) ** 2)
      const light = clamp(0.52 + 0.3 * (y - 2.42) - 0.16 * x + 0.093 * z - 0.12 * seam)
      const plane = Math.floor(light * 8) / 8
      const base = wine
        .clone()
        .lerp(red, clamp(1.56 * light))
        .lerp(orange, clamp(1.81 * (plane - 0.5)))
      const brush = Math.cos(31 * a + 3 * t + 1.5 * Math.sin(5 * t))
      const gleam = Math.exp(-18 * ((x + 0.85) ** 2 + (y - 3.03) ** 2 + (z - 0.916) ** 2))
      return base
        .multiplyScalar((1 + 0.042 * brush) * (1 - 0.58 * Math.exp(-48 * (1 - Math.sin(t)))))
        .lerp(cream, 0.69 * gleam)
    }
  )
  // Both glints sit on the cheek itself so their edges follow its curvature.
  for (const d of [0, 1]) {
    const stroke = Array.from({ length: 9 }, (_, i) =>
      point(0.365 + 0.029 * i - 0.17 * d, -0.81 + 0.012 * i + 0.11 * d)
    )
    m.curl(stroke, [0.004, 0.031 - d * 0.016, 0.023 - d * 0.011, 0.002], 0xffe4b9, 15, 6)
  }
  const stalk = m.shapes.length
  const fork = [0.037, 4.666, -0.469]
  sweep(
    m,
    [
      [0.105, 3.32, -0.057, 0.149],
      [0.161, 3.486, -0.084, 0.091],
      [0.181, 3.662, -0.116, 0.071],
      [0.192, 3.952, -0.174, 0.064],
      [0.172, 4.201, -0.234, 0.054],
      [0.123, 4.446, -0.341, 0.049],
      [...fork, 0.065],
      [-0.098, 4.861, -0.673, 0.042],
      [-0.269, 4.981, -0.883, 0.036],
      [-0.391, 5.011, -1.079, 0.029],
      [-0.487, 4.966, -1.268, 0.022],
      [-0.499, 4.963, -1.284, 0.001],
    ],
    (x, y, z, i) => color([0xc19c45, 0x887631, 0x635522, 0x442f19, 0x725527][Math.floor((i % 10) / 2)]),
    10
  )
  const bladeStart = m.shapes.length
  const leaf = [
    [...fork, 0.021, 0.008],
    [0.305, 4.791, -0.493, 0.115, 0.041],
    [0.604, 4.841, -0.598, 0.311, 0.079],
    [0.971, 4.778, -0.708, 0.391, 0.091],
    [1.288, 4.587, -0.785, 0.344, 0.074],
    [1.554, 4.342, -0.819, 0.227, 0.058],
    [1.768, 4.107, -0.79, 0.099, 0.024],
    [1.923, 3.848, -0.637, 0.001, 0.001],
  ]
  const blade = sweep(
    m,
    leaf,
    (x, y, z, i) =>
      color([0xb9b451, 0x89963d, 0x536128, 0x405325, 0x283e24, 0x374823, 0x5e702c, 0x6b8337][i % 8]),
    8,
    [0, 0.71, 0.7]
  )
  const p = blade.attributes.position
  const vein = (j, offset = 0) => {
    const i = 8 * j + offset
    return [p.getX(i), p.getY(i), p.getZ(i)]
  }
  const rib = leaf.map((_, j) => vein(j))
  m.curl(rib, [0.028, 0.021, 0.014, 0.002], 0xd3b756, 27, 6)
  // Keep the same face-space displacement on both sides of the fork.
  // Only this separate mesh reuses two slots from the rider's arms.
  for (let i = stalk; i < m.shapes.length; i++) bind(m.shapes[i], 3, i < bladeStart ? 13 : 14, 1)
  return fork
  for (const side of [1, 7]) {
    for (let j = 1; j < 5; j++) {
      m.curl(
        [rib[j], vein(j + 1, side), vein(j + 1, side === 1 ? 2 : 6)],
        [0.011, 0.009, 0.001],
        0xa8a042,
        9,
        5
      )
    }
  }
}

export function cherry(w, a) {
  a.o.name = 'Всадник с вишней на голове'
  const { b } = a
  // Full cheeks, a short bridge, a cleft of shadow over the chin and copper curls.
  b[27].elements.splice(0, 8, 0.41, 0.24, -0.13, 0.63, -0.29, 0.43, -0.44, -0.13)
  b[30].fromArray([
    0.64, -0.31, 0.77, -0.14, 0.43, -0.7, -0.39, 0.37, 0.14, -0.48, -0.57, -0.39, 0.2, 0.87, -0.51, 0.44,
  ])
  b[31].elements.splice(0, 7, -0.43, 0.69, 0.38, -0.56, -0.19, -0.57, 0.72)
  // He looks down towards the pool, settling both hands as the whinny fades.
  const [period, call] = a.mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 1.87],
    voice: 'sigh',
    rate: 1.11,
    look: 0.98,
    pitch: 0.71,
    brace: 0.83,
    clutch: 0.96,
    breath: 3.94,
  }
  // The left shoulder passes over the wrist on the answering turn.
  // Keep the elbow behind the hand, even at the bottom of the stride.
  a.elbowDirection = { [-1]: [-0.59, -1, -0.12] }
  const m = new Model(w, a.u, a.v, 'Вишня на шёлковом валике')
  const { slot } = a.body.face
  headroll(m, slot)
  const fork = fruit(m)
  for (const g of m.shapes) if (!g.hasAttribute('joints')) bind(g, slot)
  const crown = m.mesh(w.flesh)
  const g = crown.geometry.applyMatrix4(b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  crown.name = m.name
  const palette = b.slice()
  const stem = (palette[13] = new Matrix4())
  const blade = (palette[14] = new Matrix4())
  const joint = new Vector3(...fork).applyMatrix4(b[28]).toArray()
  const pit = new Vector3(0.105, 3.32, -0.057).applyMatrix4(b[28]).toArray()
  const act = a.update
  a.update = (actor, t, eye, d) => {
    act(actor, t, eye, d)
    const gait = (a.mount.rideTime ?? t) * a.mount.pace + a.mount.phase
    const strength = a.mount.gaitWeight ?? 1
    const wind = Math.sin(1.72 * t + 0.53 * Math.sin(3.74 * t))
    const dip = strength * Math.sin(2 * gait - 0.61)
    pivot(stem, b[slot], pit, 0.102 * dip, 0.062 * wind, 0.068 * wind)
    pivot(
      blade,
      stem,
      joint,
      0.145 * wind,
      0.132 * dip,
      0.139 * strength * Math.sin(2 * gait - 1.32) + 0.064 * wind
    )
  }
  stem.copy(b[slot])
  blade.copy(b[slot])
  crown.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = palette
    material.uniformsNeedUpdate = true
  }
  a.o.add(crown)
}
