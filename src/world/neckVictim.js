import { BufferGeometry, CatmullRomCurve3, MathUtils, Matrix4, Vector3 } from 'three'
import { color } from '../paint.js'
import { Model } from './art.js'
import { expression } from './acting.js'
import { mount, resonator } from './chorus.js'
import { base } from './map.js'
import { person } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'

const breathPeriod = 12.8
const breathAt = 4.28
const point = (p) => new Vector3(...p)

// The bindings have a flattened, almost black cross-section. The small
// streaks of brown follow the turns on the lit side of each ribbon.
function binding(m, path, width, depth, sides) {
  const line = new CatmullRomCurve3(path.map(point))
  const rows = line.getPoints((m.world.cpu ? 3 : 5) * (path.length - 1))
  sweep(
    m,
    rows.map((p, i) => {
      const t = i / (rows.length - 1)
      const r = width * (0.025 + 0.975 * Math.sin(Math.PI * t) ** 0.48) * (1 + 0.08 * Math.sin(19 * t))
      return [...p, r, r * depth]
    }),
    (x, y, z, i) => {
      const rim = Math.max(0, Math.cos((2 * Math.PI * i) / sides)) ** 13
      const warp = 0.5 + 0.5 * Math.sin(25 * y - 14 * x + 23 * z)
      return color(0x211a15).lerp(color(0x71503a), rim * (0.16 + 0.66 * warp ** 2))
    },
    sides
  )
}

function bindings(w, parent) {
  const m = new Model(w, 1414, 757, 'Чёрные путы на грифе лютни')
  const sides = w.cpu ? 8 : 14
  // The high loose end returns over the left edge. The near strand passes
  // ahead of the courses. Its return is behind the neck and the pegs.
  binding(
    m,
    [
      [1.28, 8.71, 1.38],
      [1.56, 9.04, 1.55],
      [1.87, 9.44, 1.59],
      [2.29, 9.69, 1.53],
      [2.58, 9.56, 1.46],
      [2.77, 9.25, 1.45],
      [2.77, 8.92, 1.55],
      [2.58, 8.58, 1.63],
      [2.27, 8.29, 1.62],
      [1.97, 8.05, 1.6],
      [1.68, 7.8, 1.63],
      [1.32, 7.49, 1.47],
      [1.23, 7.18, 1.15],
      [1.35, 7.22, 0.83],
      [1.69, 7.53, 0.86],
      [1.81, 8.09, 0.84],
      [1.76, 8.73, 0.8],
      [1.87, 9.26, 0.84],
      [1.88, 9.74, 0.94],
      [1.77, 10.03, 1.02],
    ],
    0.094,
    0.38,
    sides
  )
  // The small spiral is cinched on the near arm above the wrist, then
  // turns up again under it. Below the courses the loop is open.
  binding(
    m,
    [
      [1.54, 7.07, 1.59],
      [1.57, 6.88, 1.6],
      [1.78, 6.82, 1.61],
      [2.03, 6.88, 1.6],
      [2.18, 7.08, 1.7],
      [2.14, 7.35, 1.73],
      [2.04, 7.53, 1.76],
      [1.94, 7.46, 1.89],
      [1.93, 7.34, 1.88],
      [2.02, 7.29, 1.78],
      [2.06, 7.38, 1.69],
      [2.0, 7.48, 1.67],
    ],
    0.059,
    0.53,
    sides
  )
  binding(
    m,
    [
      [1.43, 7.71, 0.94],
      [1.63, 7.61, 0.86],
      [1.94, 7.51, 0.8],
      [2.19, 7.47, 0.75],
      [2.32, 7.57, 0.69],
      [2.27, 7.69, 0.61],
      [2.16, 7.71, 0.67],
      [2.16, 7.61, 0.8],
      [2.26, 7.57, 0.82],
    ],
    0.047,
    0.65,
    sides
  )
  // Ankle loops carry the hanging weight into the flank of the neck.
  binding(
    m,
    [
      [-0.69, 4.38, 0.94],
      [-0.24, 4.7, 1.19],
      [0.18, 5.06, 1.45],
      [0.47, 5.36, 1.52],
      [0.58, 5.47, 1.56],
      [0.73, 5.51, 1.51],
      [0.73, 5.52, 1.36],
      [0.6, 5.54, 1.32],
      [0.55, 5.54, 1.45],
      [0.68, 5.64, 1.54],
      [0.85, 5.81, 1.56],
      [1.22, 6.05, 1.62],
      [1.5, 6.26, 1.62],
      [1.81, 6.5, 1.58],
      [1.9, 6.65, 1.29],
      [1.85, 6.69, 0.9],
      [1.38, 6.54, 0.83],
      [0.96, 6.08, 0.85],
      [0.76, 5.86, 0.79],
      [0.64, 5.77, 0.83],
      [0.65, 5.78, 0.97],
      [0.78, 5.8, 1],
      [0.84, 5.89, 0.92],
    ],
    0.065,
    0.46,
    sides
  )
  return mount(m, parent, [0, 0, 0])
}

// The second axis is the length of the bone. Build the transverse axes
// from the visible front of the limb so the knee always bends at the patella.
function frame(out, axis, front) {
  const right = new Vector3().crossVectors(axis, front).normalize()
  return out.makeBasis(right, axis, new Vector3().crossVectors(right, axis))
}

function segment(from, to, front) {
  const axis = to.clone().sub(from)
  const length = axis.length()
  const inverse = frame(new Matrix4(), axis.normalize(), front).transpose()
  const next = new Vector3(),
    offset = new Vector3(),
    stretch = new Vector3(1, 1, 1)
  return (out, start, end, normal) => {
    next.subVectors(end, start)
    stretch.y = next.length() / length
    frame(out, next.normalize(), normal).scale(stretch).multiply(inverse)
    out.setPosition(offset.copy(from).applyMatrix4(out).negate().add(start))
  }
}

function extremity(from, axis, front, at, direction, normal) {
  const inverse = frame(new Matrix4(), axis, front).transpose()
  const fixed = frame(new Matrix4(), direction, normal).multiply(inverse)
  fixed.setPosition(from.clone().applyMatrix4(fixed).negate().add(at))
  return fixed
}

function fitShoulders(o, body, bones) {
  const source = o.geometry
  const g = new BufferGeometry().setIndex(source.index)
  g.sitter = source.sitter
  for (const [name, attr] of Object.entries(source.attributes))
    g.setAttribute(name, ['position', 'normal', 'joints'].includes(name) ? attr.clone() : attr)
  const { position, normal, joints } = g.attributes
  const posed = position.clone()
  const transforms = new Map()
  const v = new Vector3(),
    p = new Vector3()
  const skin = new Matrix4()
  const shoulders = body.arms.map(({ id, shoulder, elbow }) => ({
    id,
    centre: point(shoulder),
    axis: point(elbow).sub(point(shoulder)).normalize(),
  }))
  const smooth = MathUtils.smoothstep
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const lo = Math.min(joints.getX(i), joints.getY(i))
    const hi = Math.max(joints.getX(i), joints.getY(i))
    const h = p.y - body.pelvis
    let gain = 0
    if (lo <= 2 && hi <= 3 && h > 0.538 && Math.abs(p.x) < 0.122) {
      // The top ring follows the lower skull while the base stays with
      // the clavicle. This keeps the nape closed when the chin drops.
      joints.setXYZ(i, 2, 3, 255 * smooth(h, 0.54, 0.682))
      gain = 0.76 * (1 - smooth(Math.abs(p.x), 0.05, 0.122))
    }
    for (const { id, centre, axis } of shoulders) {
      if (hi > 2 && lo !== id && hi !== id) continue
      const delta = v.copy(p).sub(centre)
      const distance = delta.length()
      if (distance > 0.184) continue
      const along = delta.dot(axis)
      if (hi === id && lo <= 2) {
        const existing = joints.getX(i) === id ? 1 - joints.getZ(i) / 255 : joints.getZ(i) / 255
        const pull = smooth(along, -0.058, 0.076) * smooth(Math.abs(p.x), 0.079, 0.155)
        joints.setXYZ(i, 2, id, 255 * MathUtils.lerp(existing, pull, 0.72))
      }
      gain = Math.max(gain, 1 - smooth(distance, 0.092, 0.184))
    }
    const a = bones[joints.getX(i)]
    const b = bones[joints.getY(i)]
    const mix = joints.getZ(i) / 255
    for (let j = 0; j < 16; j++) skin.elements[j] = MathUtils.lerp(a.elements[j], b.elements[j], mix)
    posed.setXYZ(i, ...p.applyMatrix4(skin))
    if (gain > 0)
      transforms.set(i, {
        gain,
        inverse: skin.clone().invert(),
        neighbours: new Set(),
        average: new Vector3(),
      })
  }
  const triangles = source.index.array
  for (let i = 0; i < triangles.length; i += 3)
    for (let corner = 0; corner < 3; corner++) {
      const node = transforms.get(triangles[i + corner])
      node?.neighbours.add(triangles[i + ((corner + 1) % 3)]).add(triangles[i + ((corner + 2) % 3)])
    }
  // Fair the bent surface in posed space. The alternating passes round
  // the stretched deltoid without shrinking the whole shoulder socket.
  for (const step of [0.69, -0.31, 0.69, -0.31, 0.61, -0.26, 0.51]) {
    for (const [i, { gain, neighbours, average }] of transforms) {
      average.set(0, 0, 0)
      for (const j of neighbours) average.add(v.fromBufferAttribute(posed, j))
      if (neighbours.size) average.divideScalar(neighbours.size)
      else average.fromBufferAttribute(posed, i)
      average.lerp(v.fromBufferAttribute(posed, i), 1 - gain * step)
    }
    for (const [i, { average }] of transforms) posed.setXYZ(i, ...average)
  }
  const surface = new BufferGeometry().setIndex(source.index).setAttribute('position', posed)
  surface.computeVertexNormals()
  for (const [i, { gain, inverse }] of transforms) {
    position.setXYZ(i, ...v.fromBufferAttribute(posed, i).applyMatrix4(inverse))
    v.fromBufferAttribute(surface.attributes.normal, i).transformDirection(inverse)
    normal.setXYZ(
      i,
      ...p
        .fromBufferAttribute(normal, i)
        .lerp(v, smooth(gain, 0, 0.49))
        .normalize()
    )
  }
  o.geometry = g
}

export function neckVictim(w, parent) {
  const u = 1414,
    v = 757,
    scale = 2.45
  const o = person(w, u, v, scale, -1.39, 'neckVictim', 5, base(u, v) + 5, 0, 0, false, true)
  const { b, body, id } = o.actor
  const { hips, pelvis, face } = body
  const support = [hips, pelvis, 0]
  parent.add(o)
  o.name = 'Связанный на грифе лютни'
  o.actor.trackMount = true
  o.scale.setScalar(scale)
  // Lower back and both pairs of bindings stay on the same rests in the
  // lute frame while the head, shoulders, fingers and insteps can give.
  o.position.set(0.855, 6.96, 1.19)
  o.position.sub(point(support).applyQuaternion(o.quaternion).multiplyScalar(scale))
  o.updateMatrix()
  const inverse = o.matrix.clone().invert()
  const local = (p) => point(p).applyMatrix4(inverse)
  const direction = (p) => point(p).transformDirection(inverse)
  const front = new Vector3(0, 0, 1)
  const fixed = bindings(w, parent)
  fixed.add(o)
  const lute = w.resonators?.lute
  const lips = point([0, -0.49 * face.h, 0.69 * face.h]).applyMatrix4(face.frame)
  const source = resonator(w, 'neckBreath', o, lips.toArray())
  const neck = [face.origin[0], face.origin[1] - 0.105, face.origin[2] - 0.036]

  const arms = body.arms.map(({ shoulder, elbow, wrist, knuckle, id, finger, d }) => {
    const near = d > 0
    // Bow the far elbow out behind the neck, leaving the wrist on its loop.
    const start = point(shoulder),
      joint = local(near ? [1.4, 7.7, 1.76] : [1.4, 8.05, 0.398])
    const end = local(near ? [2.12, 7.23, 1.75] : [2.22, 7.56, 0.72])
    const forearm = point(wrist).sub(point(elbow)).normalize()
    const inward = new Vector3(-d, 0, 0.18)
    inward
      .addScaledVector(forearm, -inward.dot(forearm))
      .normalize()
      .applyAxisAngle(forearm, -0.07 * d)
    const upper = segment(start, point(elbow), front)
    const lower = segment(point(elbow), point(wrist), front)
    const palmDirection = direction(near ? [0.37, -1, 0.045] : [0.39, -1, -0.08])
    const palmFront = direction(near ? [0.03, 0, -1] : [-0.49, 0.21, 0.87])
    const hand = extremity(point(wrist), forearm, inward, end, palmDirection, palmFront)
    const hinge = new Vector3().crossVectors(palmDirection, palmFront).normalize().toArray()
    const bend = point(knuckle).applyMatrix4(hand).toArray()
    const forearmFront = direction(near ? [0, 0.01, 1] : [0.11, 0, -1])
    const root = new Vector3()
    return (grip, tremor) => {
      root.copy(start).applyMatrix4(b[2])
      upper(b[id], root, joint, forearmFront)
      lower(b[id + 1], joint, end, forearmFront)
      b[id + 2].copy(hand)
      b[finger].makeRotationAxis(point(hinge), 0.07 + 0.3 * grip + 0.026 * tremor)
      b[finger].setPosition(point(bend).sub(point(bend).applyMatrix4(b[finger]))).multiply(hand)
    }
  })

  const legs = body.legs.map(({ thigh, hip, knee, ankle, d }) => {
    const near = d > 0
    const start = point(hip),
      joint = local(near ? [0.19, 6.33, 1.54] : [0.35, 6.59, 0.89])
    const end = local(near ? [0.64, 5.52, 1.43] : [0.735, 5.82, 0.9])
    const up = new Vector3(0, 1, 0)
    const upper = segment(start, point(knee), front)
    const lower = segment(point(knee), point(ankle), front)
    const toe = direction(near ? [-0.45, -1, 0.08] : [-0.18, -1, -0.18])
    const top = direction([-1, 0, 0.1])
    const foot = extremity(point(ankle), front, up, end, toe, top)
    const bend = end.toArray()
    const root = new Vector3(),
      a = new Vector3(),
      c = new Vector3(),
      plane = new Vector3(),
      side = new Vector3()
    return (air, tremor) => {
      root.copy(start).applyMatrix4(b[1])
      a.subVectors(joint, root).normalize()
      c.subVectors(end, joint).normalize()
      plane.crossVectors(a, c).normalize()
      upper(b[thigh], root, joint, side.crossVectors(a, plane))
      lower(b[thigh + 1], joint, end, side.crossVectors(c, plane))
      pivot(b[thigh + 2], b[0], bend, 0.016 * tremor, 0.027 * air, 0.032 * tremor).multiply(foot)
    }
  })

  // Cropped ash-brown hair, tight cheeks and a drawn upper lip.
  b[27].elements.splice(0, 4, 0.62, -0.18, -0.4, -0.09)
  b[27].elements[11] = -2
  b[30].elements.splice(0, 8, -0.25, -0.34, -0.46, 0.29, 0.32, 0.48, -0.43, -0.41)
  b[30].elements[9] = -0.76

  function pose(t) {
    const at = MathUtils.euclideanModulo(t, breathPeriod)
    const inhale = pulse(at, breathAt - 1.14, breathAt - 0.23, breathAt + 0.03, breathAt + 0.63)
    const exhale = pulse(at, breathAt - 0.04, breathAt + 0.3, breathAt + 0.6, breathAt + 1.32)
    const air = 0.29 * Math.sin(1.76 * t + 0.23 * Math.sin(0.44 * t)) + 0.58 * inhale - 0.31 * exhale
    const ring = MathUtils.smoothstep(lute?.vibration ?? 0, 0.05, 0.74)
    const tremor = (0.15 + 0.85 * ring) * Math.sin(14.8 * t)
    const strain = 0.66 * inhale + 0.32 * exhale + 0.2 * ring
    b[31].elements[7] = air
    b[27].elements[10] = strain
    pivot(b[1], b[0], support, 0.09, -0.06, -0.058)
    pivot(b[2], b[1], support, 0.17 + 0.015 * air, -0.09 + 0.012 * strain, 0.025, 0, 0.004 * air)
    pivot(b[3], b[2], neck, 0.51 - 0.07 * exhale + 0.009 * tremor, -0.04 + 0.065 * exhale, -0.04)
    expression(
      b,
      face,
      Math.max(blink(t, id), 0.3 * inhale),
      0.17 * exhale,
      -0.49,
      -0.51 - 0.29 * strain,
      -0.47,
      0.087 + 0.27 * inhale + 0.45 * exhale,
      0.21 + 0.27 * strain,
      -0.16
    )
    for (const arm of arms) arm(strain, tremor)
    for (const leg of legs) leg(air, tremor)
    source.position.copy(lips).applyMatrix4(b[3])
  }
  o.actor.update = (_, t) => pose(t)
  // The crowd clearance pass can turn a free hand away from a neighbour.
  // Replant this captive's joints after it to keep the wraps under load.
  w.afterHands ??= []
  w.afterHands.push(pose)
  pose(0)
  fitShoulders(o, body, b)
  return fixed
}
