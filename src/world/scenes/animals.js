import { Model, ivory } from '../art.js'
import { color, clamp } from '../../paint.js'
import { pivot } from '../rig.js'

// The ivory loop above the bank and the dark brush behind the elephant.
// Keep the roots inside the existing skin. The loose ends trail the joint.
function brush(w, actor, bone, root, pale) {
  const m = new Model(w, pale ? 81 : 148, pale ? 382 : 333, pale ? 'Завиток единорога' : 'Кисточка слона')
  for (let i = -7; i <= 7; i++) {
    const a = i / 7,
      d = Math.cos(i * 4.71),
      z = a * 0.058
    const points = pale
      ? [
          [0.017, 0.016, z * 0.23],
          [-0.039 + d * 0.023, -0.095, z],
          [-0.186, -0.156 + 0.054 * d, z * 1.26],
          [-0.274 + 0.032 * d, -0.073, z * 1.02],
          [-0.287 + 0.032 * d, 0.064, z * 0.89],
          [-0.415 + a * 0.069, 0.16 + d * 0.042, z + 0.019],
        ]
      : [
          [0, 0.057, z * 0.22],
          [0.012, -0.046, z * 0.72],
          [0.017 + d * 0.039, -0.184, z],
          [0.006 + d * 0.042, -0.331 - d * 0.054, z * 0.86],
          [-0.043 + a * 0.071, -0.449 + d * 0.032, z * 0.62],
        ]
    const base = color(pale ? 0xb09b6d : 0x645338)
    const tip = color(pale ? ivory : 0x271c14)
    m.curl(
      points,
      [0.012, 0.023, 0.028, 0.022, 0.011, 0.0005],
      (x, y) =>
        base
          .clone()
          .lerp(tip, clamp(pale ? -x * 4 : -y * 3))
          .multiplyScalar(0.97 + 0.13 * d + 0.045 * a),
      20,
      6
    )
  }
  const tuft = m.place()
  actor.o.add(tuft)
  tuft.position.set(...root)
  const move = actor.update
  actor.update = (a, t, ...rest) => {
    move(a, t, ...rest)
    tuft.position.set(...root).applyMatrix4(bone)
    tuft.quaternion.setFromRotationMatrix(bone)
    if (pale) {
      tuft.rotateY(0.14 * Math.sin(2.89 * t + a.phase - 0.77))
      tuft.rotateZ(0.095 * Math.sin(1.7 * t - 0.52))
    } else {
      tuft.rotateX(0.23 * Math.sin(1.8 * t - 1.21))
      tuft.rotateZ(-0.067 * Math.cos(t * 1.315))
    }
  }
  return tuft
}

// A thin ivory stroke crosses the bank, with a warmer edge inside the bend.
// Flatten the bundle between its two attachments and carry the colour along the strands.
function shapeTail(arc) {
  const { path, tubularSegments: rows, radialSegments: sides } = arc.parameters
  const { position, normal, color: pigment } = arc.attributes
  for (let row = 0; row <= rows; row++) {
    const t = row / rows
    const centre = path.getPointAt(t)
    const depth = 1 - 0.38 * Math.sin(Math.PI * t)
    for (let side = 0; side <= sides; side++) {
      const i = row * (sides + 1) + side
      const z = normal.getZ(i) / depth
      const length = Math.hypot(normal.getX(i), normal.getY(i), z)
      position.setZ(i, centre.z + (position.getZ(i) - centre.z) * depth)
      normal.setXYZ(i, normal.getX(i) / length, normal.getY(i) / length, z / length)
      const fibre = Math.cos((side * 6 * Math.PI) / sides + 0.65 * Math.sin(5 * t))
      const light = 0.11 * normal.getY(i) + 0.095 * fibre
      pigment.setXYZ(
        i,
        pigment.getX(i) * (1 + light),
        pigment.getY(i) * (1 + light),
        pigment.getZ(i) * (1 + light)
      )
    }
  }
}

export default function animals(w) {
  const elephant = w.cast.find((a) => a.beast?.kind === 'elephant')
  if (elephant) brush(w, elephant, elephant.b[23], [-2.31, 1.07, 0.07], false)
  const u = w.cast.find((a) => a.u === 81 && a.beast?.kind === 'unicorn')
  if (!u) return
  // Only the stock horse tail is bound to this pair of joints.
  const g = u.o.geometry,
    joints = g.attributes.joints
  g.setIndex(Array.from(g.index.array).filter((i) => joints.getX(i) !== 10 || joints.getY(i) !== 11))
  const m = new Model(w, 81, 382, 'Белая дуга над берегом')
  const root = [-0.94, 1.55, 0],
    turn = [-1.757, 1.489, -0.174],
    end = [-1.677, 1.201, -0.247]
  const arc = m.curl(
    [root, [-1.29, 1.677, -0.092], [-1.56, 1.669, -0.142], turn, [-1.749, 1.367, -0.208], end],
    [0.069, 0.044, 0.032, 0.024, 0.021, 0.029],
    (x, y, z) => color(0xb7a47b).lerp(color(0xfff2d4), clamp((y - 1.16) * 2.15 - 0.4 * z)),
    44,
    12
  )
  shapeTail(arc)
  m.wash(arc, [93, 370, 11, 1.3], 0.17)
  const stem = m.place()
  u.o.add(stem)
  stem.position.set(0, 0, 0)
  stem.matrixAutoUpdate = false
  stem.matrix.identity()
  const motion = u.update
  u.update = (a, t, ...rest) => {
    motion(a, t, ...rest)
    pivot(stem.matrix, a.b[10], root, 0, 0, 0.043 * Math.sin(t * 1.7))
    stem.matrixWorldNeedsUpdate = true
  }
  const tuft = brush(w, u, stem.matrix, end, true)
  tuft.userData.foley = { profile: ['silk', 7.7, 0.073, 9, 1.29, 'brush'], point: [-0.19, -0.11, 0] }
}
