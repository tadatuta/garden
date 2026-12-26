import { BufferAttribute, MathUtils, Matrix4, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { StrokePath } from '../../strokePath.js'
import { Model } from '../art.js'
import { bind, pivot } from '../rig.js'
import { sweep } from '../sculpt.js'

// Slaty vane with paired ivory spots. The barbs curl back on the
// concave side of the shaft and two small notches break the outline.
function feather(m) {
  const rows = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40
    const arch = Math.sin(Math.PI * t)
    const width = 0.001 + 0.154 * arch ** 0.61 * (0.66 + 0.56 * t)
    return [
      -0.808 - 0.079 * arch + 0.076 * t,
      0.34 + 0.515 * t + 0.081 * arch,
      -0.073 - 0.779 * t,
      width,
      0.002 + 0.022 * arch,
    ]
  })
  const umber = color(0x302523),
    blue = color(0x54777a),
    ivory = color(0xffedc3)
  const vane = sweep(
    m,
    rows,
    (x, y, z, i) => {
      const j = Math.floor(i / 24)
      const s = Math.sin((TAU * (i % 24)) / 24)
      const row = j - 2.7 * Math.abs(s)
      const spot = ((Math.abs(s) - 0.53) / 0.28) ** 2 + ((row - 7 * Math.round(row / 7)) / 1.78) ** 2
      const dye = umber.clone().lerp(blue, 0.42 + 0.3 * Math.cos(row * 2.68) + 0.16 * Math.abs(s))
      return dye.lerp(
        ivory,
        j > 5 && j < 36 ? 1 - MathUtils.smoothstep(spot, 0.38, 1.46) : MathUtils.smoothstep(j, 35, 39)
      )
    },
    24,
    [-1, 0, 0]
  )
  const p = vane.attributes.position
  for (const [j, k] of [
    [11, 6],
    [26, 18],
  ]) {
    const i = j * 24 + k
    const v = new Vector3().fromBufferAttribute(p, i).lerp(new Vector3(...rows[j - 2]), 0.43)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  vane.computeVertexNormals()
  const shaft = rows.map((v, j) => new Vector3().fromBufferAttribute(p, j * 24).toArray())
  m.curl([[-0.688, 0.092, 0.121], ...shaft], [0.021, 0.012, 0.008, 0.001], 0xd4a663, 36, 6)
}

// Three locks cross in a figure eight, gathered at the temple and
// tapering into a little fan below two turns of vermilion thread.
function plait(m, slot) {
  const path = new StrokePath(
    [
      [-0.615, 0.487, -0.057],
      [-0.844, 0.176, -0.15],
      [-0.899, -0.365, 0.021],
      [-0.874, -0.913, 0.358],
      [-0.843, -1.554, 0.533],
      [-0.778, -2.121, 0.572],
      [-0.713, -2.804, 0.563],
      [-0.784, -3.394, 0.554],
    ].map((q) => new Vector3(...q))
  )
  for (let k = 0; k < 3; k++) {
    const dye = color([0x432c26, 0x614033, 0x2d2221][k])
    const braid = Array.from({ length: 113 }, (_, i) => {
      const t = i / 112
      const p = path.getPointAt(t)
      const angle = TAU * (4.7 * t + k / 3)
      const spread = (1 - 0.48 * t * t) * (1 - 0.85 * t ** 20)
      const side = 0.131 * spread * Math.sin(angle)
      const lift = 0.069 * spread * Math.sin(angle * 2)
      return [p.x + 0.83 * side - 0.56 * lift, p.y, p.z + 0.56 * side + 0.83 * lift]
    })
    m.curl(
      braid,
      [0.034, 0.092, 0.086, 0.077, 0.061, 0.044],
      (x, y, z) =>
        dye
          .clone()
          .multiplyScalar(0.94 + 0.18 * Math.sin(y * 22 + z * 17) + 0.08 * Math.cos(x * 42 - y * 4)),
      156,
      8
    )
    const [x, y, z] = braid.at(-1)
    const sign = k - 1
    m.curl(
      [
        braid.at(-1),
        [x - 0.035 + 0.049 * sign, y - 0.149, z + 0.036 * sign],
        [x - 0.023 + 0.073 * sign, y - 0.284, z + 0.048 * sign],
        [x + 0.062 + 0.09 * sign, y - 0.488 + 0.075 * sign, z - 0.028],
      ],
      [0.043, 0.064, 0.046, 0.018, 0.001],
      () => dye,
      19,
      7
    )
  }
  const end = path.getPoint(1)
  for (const d of [-1, 1])
    m.ring(
      [end.x, end.y + d * 0.017, end.z],
      0.075,
      0.022,
      d < 0 ? 0x9d2719 : 0xe4502a,
      [1.57, 0, -0.174],
      19
    )
  m.oval([end.x - 0.073, end.y, end.z + 0.043], [0.041, 0.043, 0.036], 0xe4b356, [], 10)
  for (const g of m.shapes) bind(g, slot, 13, (_, y) => MathUtils.smoothstep(-y, 0.286, 1.625))
}

function tresses(w, a) {
  const { b, mount } = a
  const { slot } = a.body.face
  const m = new Model(w, a.u, a.v, 'Тёмная коса с пёстрым пером')
  plait(m, slot)
  feather(m)
  for (const g of m.shapes) if (!g.hasAttribute('joints')) bind(g, slot)
  const hair = m.mesh(w.flesh)
  hair.name = m.name
  const g = hair.geometry.applyMatrix4(b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  // Anchor the lower plait at the shoulder when she turns. Only the
  // hair mesh borrows this arm slot, leaving the rider's elbow free.
  const palette = b.slice()
  const fall = (palette[13] = new Matrix4())
  const shoulder = new Vector3(-0.843, -1.554, 0.533).applyMatrix4(b[28]).toArray()
  const act = a.update
  const lift = new Vector3()
  const raise = (bone, distance) => {
    const offset = bone.elements
    offset[12] += lift.x * distance
    offset[13] += lift.y * distance
    offset[14] += lift.z * distance
  }
  a.update = (actor, t, eye, d) => {
    act(actor, t, eye, d)
    const gait = (mount.rideTime ?? t) * mount.pace + mount.phase
    const step = (mount.gaitWeight ?? 1) * Math.sin(2 * gait - 1.18)
    const { glance, braced, lip } = a.character
    pivot(
      fall,
      b[2],
      shoulder,
      0.034 * step - 0.027 * glance,
      0,
      0.061 * Math.sin(gait) * (mount.gaitWeight ?? 1) + 0.051 * braced
    )
    // A questioning brow at the whinny, then the corners of her mouth
    // soften as she exhales. Keep the recorded lip opening intact.
    lift.setFromMatrixColumn(a.body.face.frame, 1).transformDirection(b[slot])
    raise(b[slot + 6], 0.0047 * (glance - 1.27 * braced))
    raise(b[slot + 7], 0.0027 * braced + 0.0014 * lip)
  }
  hair.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = palette
    material.uniformsNeedUpdate = true
  }
  a.o.add(hair)
}

export function petrel(w, a) {
  const { b, mount } = a
  a.o.name = 'Всадница с пёстрым пером в косе'
  // Heart-shaped face, winged brows, long straight bridge and a narrow
  // asymmetric mouth. Darken the chestnut hair and lift the loose ends.
  b[27].elements.splice(0, 8, 0.33, -0.16, -0.23, 0.29, 0.67, -0.46, 0.21, -0.38)
  b[30].fromArray([
    0.27, -0.68, 0.83, 0.26, 0.82, 0.54, -0.52, 0.32, -0.27, 0.96, -0.51, 0.41, -1.65, -0.52, -0.41, 0.57,
  ])
  b[31].elements.splice(0, 7, -0.29, 0.33, -0.44, -0.12, -0.34, -0.46, 0.57)
  const [period, call] = mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 1.16],
    voice: 'sigh',
    rate: 1.076,
    look: -0.23,
    pitch: 1.21,
    brace: 0.53,
    clutch: 0.28,
    breath: 4.46,
  }
  // Float her near palm forward and down beside the horse's neck.
  // The far wrist stays steady as she follows the horse's ears.
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const { glance, braced, lip } = a.character
    const gait = (mount.rideTime ?? 0) * mount.pace + mount.phase
    const rock = (mount.gaitWeight ?? 1) * Math.sin(gait + 0.78 * d)
    const reach = d < 0 ? 0.35 * glance + 1.11 * braced + 0.078 * lip : 0
    pivot(
      target,
      b[1],
      wrist,
      0.38 + 0.27 * reach,
      d * 0.56,
      -0.11 - 0.81 * reach,
      d * (0.295 - 0.003 * reach + 0.009 * rock) - x,
      0.356 + 0.019 * rock - 0.067 * reach + 0.067 * (glance - 1.6 * braced) - y,
      0.367 + 0.138 * reach + 0.013 * d - z
    )
  }
  tresses(w, a)
}
