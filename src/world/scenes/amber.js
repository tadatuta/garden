import { Vector3 } from 'three'
import { Model, cream, ink } from '../art.js'
import { clamp, color } from '../../paint.js'
import { actorAt, breathCue, study } from '../acting.js'
import { pulse } from '../rig.js'

function goldRibbon(m, points, radii, rows, sides) {
  const shadow = color(0x504529),
    faceGold = color(0xab8d43),
    edgeGold = color(0xe8cc78),
    tint = color(0)
  const g = m.curl(points, radii, 0x504529, rows, sides)
  const { path, tubularSegments, radialSegments } = g.parameters
  const { position, normal, color: pigment } = g.attributes
  const centre = new Vector3(),
    across = new Vector3(),
    face = new Vector3(),
    p = new Vector3(),
    n = new Vector3()
  const depth = 0.47
  for (let row = 0; row <= tubularSegments; row++) {
    const t = row / tubularSegments,
      tangent = g.tangents[row]
    path.getPointAt(t, centre)
    across.set(tangent.y, -tangent.x, 0).normalize()
    face.crossVectors(across, tangent)
    for (let side = 0; side <= radialSegments; side++) {
      const i = row * (radialSegments + 1) + side
      p.fromBufferAttribute(position, i).sub(centre)
      p.addScaledVector(face, (depth - 1) * p.dot(face)).add(centre)
      position.setXYZ(i, p.x, p.y, p.z)
      n.fromBufferAttribute(normal, i)
      const front = n.dot(face),
        edge = n.dot(across)
      n.addScaledVector(face, front * (1 / depth - 1)).normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
      // The painted gold gathers at one lip and turns olive in the overlap.
      const light = clamp(0.39 + 0.46 * front + 0.22 * edge)
      const rim = clamp((edge + 0.28) * 0.72) * clamp((front + 0.12) * 1.47)
      tint
        .copy(shadow)
        .lerp(faceGold, light)
        .lerp(edgeGold, rim * 0.66)
      pigment.setXYZ(i, tint.r, tint.g, tint.b)
    }
  }
}

export default function (w) {
  // The upper pair follows the reaction below as a glance crosses the doorway.
  const period = 23
  const beat = (t, ...times) => pulse(t % period, ...times)
  for (const [u, v, at, rate] of [
    [1065, 764, 5.4, 1.05],
    [1076, 764, 5.7, 0.92],
    [1057, 772, 5.87, 0.87],
    [1079, 776, 6.2, 1.12],
    [1068, 772, 7.3, 0.97],
  ])
    breathCue(w, u, v, period, at, 'sigh', rate, 0.064)
  const lower = actorAt(w, 1079, 776)
  study(
    w,
    1076,
    764,
    (t) => {
      const down = beat(t, 2.8, 3.7, 5.5, 6.8)
      const reply = beat(t, 4.9, 5.7, 6.5, 7.8)
      return {
        fix: 0.4 * down,
        pitch: 0.054 * down,
        brow: 0.11 * down,
        smile: 0.17 * reply,
        breath: 0.15 * reply,
      }
    },
    lower
  )
  study(
    w,
    1079,
    776,
    (t) => {
      const up = beat(t, 3.6, 4.4, 6.5, 8.2)
      const sigh = beat(t, 5.5, 6.2, 6.8, 8.4)
      return {
        fix: 0.43 * up,
        pitch: -0.082 * up,
        brow: 0.22 * up,
        smile: 0.13 * sigh,
        breath: 0.27 * sigh,
        part: 0.16 * sigh,
      }
    },
    actorAt(w, 1087, 764)
  )
  study(
    w,
    1068,
    772,
    (t) => {
      const aside = beat(t, 5.5, 6.2, 6.8, 7.9)
      const up = beat(t, 6.4, 7.3, 8.2, 9.4)
      return {
        fix: 0.34 * aside,
        yaw: -0.045 * aside,
        pitch: -0.047 * up,
        brow: 0.14 * up,
        breath: 0.18 * up,
      }
    },
    lower
  )
  study(
    w,
    1065,
    764,
    (t) => {
      const listen = beat(t, 4.6, 5.4, 6.3, 7.6)
      return { fix: 0.36 * listen, brow: 0.15 * listen, breath: 0.19 * listen }
    },
    actorAt(w, 1068, 772)
  )

  const m = new Model(w, 1077, 745, 'Полумесяц и золотые усики янтарного дома')
  const horn = (x, y, z) => color(0x261e1a).multiplyScalar(0.73 + 0.55 * Math.cos(9 * z - 4 * y))
  // The white stipple fans out across the curved wall on either side of the door.
  for (let row = 0; row < 7; row++) {
    const n = 20 + row * 2
    for (let j = 0; j < n; j++) {
      const a = 0.11 + ((Math.PI - 0.22) * (j + 0.5 * (row % 2))) / (n - 0.5)
      const x = -0.87 + (1.43 + row * 0.108) * Math.cos(a)
      const y = 3.74 + (1.47 + row * 0.166) * Math.sin(a)
      const r = 3.11 - (y > 4.69 ? 0.23 / 1.62 : -0.24 / 3.36) * (y - 4.69)
      const s = 0.038 - 0.0028 * row + 0.004 * Math.sin(j * 5 + row)
      m.oval([x, y, Math.sqrt(r * r - x * x)], [s, 1.14 * s, s], j % 4 ? cream : 0xffefce, [], 6)
    }
  }
  m.curl(
    [
      [-2.23, 5.11, 2.29],
      [-2.27, 5.41, 2.24],
      [-1.79, 5.99, 2.38],
      [-1.14, 6.186, 2.73],
      [-0.39, 5.94, 2.99],
      [-0.08, 5.43, 3.08],
      [-0.22, 5.07, 3.11],
    ],
    [0.009, 0.069, 0.116, 0.172, 0.157, 0.082, 0.009],
    horn,
    40,
    10
  )
  for (const side of [-1, 1]) {
    const end = [side * 3.92, 4.74 + 0.31 * side, 2.21]
    m.rod([side * 1.79, 7.42, 1.39], end, 0.13, 0.009, horn, 10)
    m.rod([side * 1.79, 7.44, 1.52], end, 0.017, 0.002, 0x815435, 5)
  }

  // Side branch crosses behind one turn and in front of the other.
  const gold = (x, y, z) => color(0xd9ab4e).multiplyScalar(0.84 + 0.38 * Math.cos(11 * z - 3 * y))
  const pin = [2.66, 6.71, 2.62],
    pivot = [1.8, 4.82, 3.24]
  m.curl(
    [[0.23, 3.42, 2.89], [0.61, 4.41, 3.09], [1.55, 5.44, 3.21], pin],
    [0.12, 0.097, 0.074, 0.031],
    (x, y, z) => color(0xb5713a).multiplyScalar(0.85 + 0.32 * Math.cos(20 * z)),
    26,
    9
  )
  goldRibbon(
    m,
    [
      pin,
      [2.7, 5.65, 2.94],
      [2.37, 5.03, 3.14],
      pivot,
      [1.11, 5.13, 3.33],
      [1.19, 5.8, 3.37],
      [1.62, 5.86, 3.35],
      [1.52, 5.49, 3.33],
    ],
    [0.051, 0.044, 0.094, 0.051, 0.028, 0.044, 0.024, 0.004],
    50,
    9
  )
  goldRibbon(
    m,
    [
      [2.47, 5.17, 3.13],
      [1.88, 4.99, 3.08],
      [1.32, 5.33, 3.02],
      [1.4, 6.04, 2.96],
      [1.87, 6.25, 2.91],
      [2.17, 6.03, 2.89],
    ],
    [0.009, 0.043, 0.024, 0.032, 0.006],
    28,
    7
  )
  m.oval(pin, [0.22, 0.221, 0.197], ink, [], 14)
  m.oval([2.6, 6.8, 2.79], [0.039, 0.041, 0.022], cream, [], 7)
  m.ring(pivot, 0.085, 0.021, gold, [0, 1.57, 0], 16)
  m.place()

  const d = new Model(w, 1077, 745, 'Чёрная капля на золотой петле')
  d.ring([0, -0.09, 0], 0.06, 0.018, ink, [0, 0, 0], 14)
  d.rod([0, -0.13, 0], [0, -0.56, 0], 0.016, 0.023, ink)
  const drop = d.lathe(
    [0, 0, 0],
    [
      [0, -1.06],
      [0.054, -1.04],
      [0.067, -0.97],
      [0.186, -0.87],
      [0.221, -0.73],
      [0.2, -0.62],
      [0.13, -0.535],
      [0.054, -0.51],
      [0, -0.51],
    ],
    (x, y) => color(0x211d18).multiplyScalar(1.36 + y - 0.54 * x),
    20
  )
  d.wash(drop, [1099.4, 685.4, 7.1, 8.6], 0.77)
  d.oval([-0.064, -0.65, 0.19], [0.024, 0.036, 0.017], cream, [], 8)
  const bead = d.place()
  bead.position.add({ x: pivot[0], y: pivot[1], z: pivot[2] })
  // A chain creaks at the change of direction of the largest swing.
  bead.userData.foley = {
    profile: ['chain', 12.7, 0.038, period / 2, 1.38],
    point: [0, -0.08, 0],
    cue: [period / 2, period / 48],
  }
  w.animate.push((t) => {
    const phase = ((t % period) * 2 * Math.PI) / period
    const swing = 0.037 + 0.106 * (0.5 + 0.5 * Math.cos(2 * phase)) ** 4
    bead.rotation.z = swing * Math.sin(12 * phase)
    bead.rotation.x = 0.32 * swing * Math.cos(12 * phase)
  })
}
