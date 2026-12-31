import { BufferGeometry, MathUtils, Matrix4, Vector3 } from 'three'
import { color } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { base } from './map.js'
import { person } from './people.js'
import { blink, pivot, pulse } from './rig.js'

const point = (p) => new Vector3(...p)
const period = 9.6
const sigh = 3.65
const frameSide = new Vector3()
const frameFront = new Vector3()
const shawmAxis = point([4.46, 6, -0.08]).normalize()
const handTurn = 0.56

function basis(m, axis, front) {
  frameSide.crossVectors(axis, front).normalize()
  return m.makeBasis(frameSide, axis, frameFront.crossVectors(frameSide, axis))
}

// Orient the cross-sections with the bend, preserving the muscle relief
// and the orientation of the patella as the weight shifts.
function segment(start, end, front) {
  const axis = end.clone().sub(start)
  const length = axis.length()
  const bind = basis(new Matrix4(), axis.normalize(), front).transpose()
  const line = new Vector3()
  const offset = new Vector3()
  const scale = new Vector3(1, 1, 1)
  return (m, root, tip, normal) => {
    line.subVectors(tip, root)
    scale.y = line.length() / length
    basis(m, line.normalize(), normal).scale(scale).multiply(bind)
    m.setPosition(offset.copy(start).applyMatrix4(m).negate().add(root))
  }
}

function extremity(from, axis, front, to, direction, normal) {
  const bind = basis(new Matrix4(), axis, front).transpose()
  const m = basis(new Matrix4(), direction, normal).multiply(bind)
  return m.setPosition(from.clone().applyMatrix4(m).negate().add(to))
}

function pipe(w, parent, u, v) {
  const m = new Model(w, u, v, 'Малая золотая дудка за спиной')
  const top = point([1.055, 2.68, 0.28])
  const bell = point([0.1, 1.62, 1.64])
  const axis = bell.clone().sub(top)
  const length = axis.length()
  const sides = w.cpu ? 15 : 24
  const brass = (x, y, z) => {
    const streak = 0.16 * Math.sin(74 * x + 89 * z + 1.6 * y)
    const grain = 0.087 * Math.cos(13 * x + 16 * z + 10 * y)
    return color(0xb78632)
      .lerp(color(0xe7c883), 0.22 + 0.2 * Math.sin(Math.atan2(x, z) - 0.6))
      .multiplyScalar(0.95 + streak + grain)
  }
  m.lathe(
    [0, 0, 0],
    [
      [0, 0],
      [0.035, 0.026],
      [0.043, 0.098],
      [0.05, 0.32],
      [0.053, 0.67],
      [0.058, length - 0.28],
      [0.066, length - 0.105],
      [0.084, length - 0.034],
      [0.081, length + 0.001],
      [0.063, length + 0.004],
    ],
    brass,
    sides
  )
  m.lathe(
    [0, 0, 0],
    [
      [0.063, length + 0.005],
      [0.053, length - 0.039],
      [0.045, length - 0.116],
      [0.033, length - 0.214],
      [0, length - 0.227],
    ],
    (x, y, z) =>
      color(0x1d1511).lerp(brass(x, y, z), MathUtils.smoothstep(y, length - 0.08, length) * 0.6),
    sides
  )
  // The notch and three stops are on the visible face, with the field
  // of yellow running unbroken down to the small open end.
  m.ring([0, length - 0.018, 0], 0.078, 0.008, brass, undefined, sides)
  for (const [y, radius, depth] of [
    [0.16, 0.029, 0.039],
    [0.34, 0.019, 0.049],
    [0.54, 0.016, 0.052],
  ])
    m.oval([0, y, depth], [radius, radius * 1.34, 0.006], 0x37271a, undefined, 12)
  const o = mount(m, parent, top.toArray())
  basis(o.matrix, axis.normalize(), point([0, 0, 1]))
  o.quaternion.setFromRotationMatrix(o.matrix)
}

// Use a narrow relaxation around the sockets where the deltoids roll
// back. The rest of the original sculpture and its pigment stay intact.
function roundShoulders(o, body, b) {
  const source = o.geometry
  const g = new BufferGeometry().setIndex(source.index)
  g.sitter = body
  for (const [name, attr] of Object.entries(source.attributes))
    g.setAttribute(name, name === 'position' || name === 'normal' ? attr.clone() : attr)
  const { position, normal, joints } = g.attributes
  const shoulders = body.arms.map((arm) => point(arm.shoulder))
  const posed = position.clone()
  const patch = new Map()
  const p = new Vector3()
  const q = new Vector3()
  const a = new Vector3()
  const skin = new Matrix4()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const distance = Math.min(p.distanceTo(shoulders[0]), p.distanceTo(shoulders[1]))
    const first = b[joints.getX(i)]
    const second = b[joints.getY(i)]
    const weight = joints.getZ(i) / 255
    for (let j = 0; j < 16; j++)
      skin.elements[j] = MathUtils.lerp(first.elements[j], second.elements[j], weight)
    posed.setXYZ(i, ...p.applyMatrix4(skin))
    if (distance < 0.177) {
      patch.set(i, {
        gain: 1 - MathUtils.smoothstep(distance, 0.07, 0.177),
        inverse: skin.clone().invert(),
        ring: new Set(),
        next: new Vector3(),
      })
    }
  }
  const indices = source.index.array
  for (let i = 0; i < indices.length; i += 3)
    for (let j = 0; j < 3; j++)
      patch
        .get(indices[i + j])
        ?.ring.add(indices[i + ((j + 1) % 3)])
        .add(indices[i + ((j + 2) % 3)])
  for (const step of [0.66, -0.31, 0.66, -0.31, 0.55]) {
    for (const [i, { gain, ring, next }] of patch) {
      next.set(0, 0, 0)
      for (const j of ring) next.add(p.fromBufferAttribute(posed, j))
      a.fromBufferAttribute(posed, i)
      if (ring.size) next.divideScalar(ring.size).lerp(a, 1 - step * gain)
      else next.copy(a)
    }
    for (const [i, { next }] of patch) posed.setXYZ(i, ...next)
  }
  const surface = new BufferGeometry().setIndex(source.index).setAttribute('position', posed)
  surface.computeVertexNormals()
  for (const [i, { gain, inverse }] of patch) {
    position.setXYZ(i, ...p.fromBufferAttribute(posed, i).applyMatrix4(inverse))
    q.fromBufferAttribute(surface.attributes.normal, i).transformDirection(inverse)
    normal.setXYZ(i, ...p.fromBufferAttribute(normal, i).lerp(q, gain).normalize())
  }
  g.computeBoundingSphere()
  surface.computeBoundingSphere()
  g.boundingSphere.union(surface.boundingSphere).radius += 0.07
  o.geometry = g
}

export function reedFold(w, parent) {
  const u = 1621
  const v = 677
  const scale = 3.2
  const o = person(w, u, v, scale, Math.PI / 2, 'bend', 1, base(u, v) + 5, 0, 0, false, true)
  if (w.poses.get('bend1m') === o) w.poses.set('bend1m', o.clone(false))
  const actor = o.actor
  const { b, body, id } = actor
  const { face } = body
  const support = [body.hips, body.pelvis, 0]
  o.name = 'Согнувшийся человек под шалмеем'
  actor.trackMount = true
  o.scale.setScalar(scale)
  o.position
    .copy(point([1.09, 2.655, -0.485]))
    .sub(point(support).applyQuaternion(o.quaternion).multiplyScalar(scale))
  parent.add(o)
  o.updateMatrix()
  const inverse = o.matrix.clone().invert()
  const local = (p) => point(p).applyMatrix4(inverse)
  const direction = (p) => point(p).transformDirection(inverse)
  const forward = point([0, 0, 1])
  const up = point([0, 1, 0])

  pipe(w, parent, u, v)
  const lips = point([0, -0.494 * face.h, 0.725 * face.h]).applyMatrix4(face.frame)
  const voice = resonator(w, 'foldBreath', o, lips.toArray())
  const neck = [face.origin[0], face.origin[1] - 0.07, face.origin[2] - 0.052]

  const arms = body.arms.map(({ shoulder, elbow, wrist, knuckle, id, finger, d }) => {
    const near = d < 0
    const start = point(shoulder)
    const joint = local(near ? [1.34, 3.03, 0.69] : [2.29, 2.94, -1.01])
    // Turn the near palm around the wooden shaft so its inside edge
    // can rest alongside the raised rims of the finger holes.
    const wristOnShawm = point([0.634, 2.61, 0.524])
      .sub(point([-1.31, 0, 0.31]))
      .applyAxisAngle(shawmAxis, handTurn)
      .add(point([-1.31, 0, 0.31]))
    const end = near ? wristOnShawm.applyMatrix4(inverse) : local([1.66, 2.39, -1.14])
    const forearm = point(wrist).sub(point(elbow)).normalize()
    const inward = point([-d, 0, 0.18])
    inward
      .addScaledVector(forearm, -inward.dot(forearm))
      .normalize()
      .applyAxisAngle(forearm, -0.07 * d)
    const palm = near
      ? point([-0.594, -0.804, -0.035]).applyAxisAngle(shawmAxis, handTurn).transformDirection(inverse)
      : direction([-0.54, -0.78, -0.23])
    const contactNormal = near
      ? point([0, 0, -1]).applyAxisAngle(shawmAxis, handTurn).transformDirection(inverse)
      : direction([0, 0, 1])
    const hand = extremity(point(wrist), forearm, inward, end, palm, contactNormal)
    const hinge = point(knuckle).applyMatrix4(hand)
    const upper = segment(start, point(elbow), forward)
    const lower = segment(point(elbow), point(wrist), forward)
    const outside = direction(near ? [0.14, 0.06, 1] : [0.08, 0, -1])
    const root = new Vector3()
    const angle = new Vector3().crossVectors(palm, contactNormal).normalize()
    const position = new Vector3()
    const bent = new Matrix4()
    return (air) => {
      root.copy(start).applyMatrix4(b[2])
      upper(b[id], root, joint, outside)
      lower(b[id + 1], joint, end, outside)
      b[id + 2].copy(hand)
      bent.makeRotationAxis(angle, near ? -0.15 + 0.04 * air : 0.12 + 0.08 * air)
      bent.setPosition(position.copy(hinge).negate().applyMatrix4(bent).add(hinge))
      b[finger].multiplyMatrices(bent, hand)
    }
  })

  const legs = body.legs.map(({ hip, knee, ankle, thigh, d }) => {
    const near = d < 0
    const start = point(hip)
    const stock = local(near ? [2.64, 1.35, 0.24] : [2.43, 1.48, -0.43])
    const sway = direction(near ? [0.1, 0, 1] : [-0.03, 0.05, -1])
    const footing = w.resonators.trumpetBow.parent.userData.footing
    const end = point(near ? [2.01, 0.288, 0.27] : [1.93, 0.288, -0.31])
      .applyMatrix4(footing)
      .applyMatrix4(inverse)
    const toe = direction(near ? [1, 0, -0.12] : [1, 0, 0.13])
    const relative = inverse.clone().multiply(footing).multiply(o.matrix)
    toe.transformDirection(relative)
    const foot = extremity(point(ankle), forward, up, end, toe, up.clone().transformDirection(relative))
    const upper = segment(start, point(knee), forward)
    const lower = segment(point(knee), point(ankle), forward)
    const root = new Vector3()
    const joint = new Vector3()
    const a = new Vector3()
    const c = new Vector3()
    const plane = new Vector3()
    const normal = new Vector3()
    b[thigh + 2].copy(foot)
    return (air) => {
      root.copy(start).applyMatrix4(b[1])
      joint.copy(stock).addScaledVector(sway, 0.008 * air)
      a.subVectors(joint, root).normalize()
      c.subVectors(end, joint).normalize()
      plane.crossVectors(a, c).normalize()
      upper(b[thigh], root, joint, normal.crossVectors(a, plane))
      lower(b[thigh + 1], joint, end, normal.crossVectors(c, plane))
    }
  })

  // A lean face, short brown hair and a shadow across the cheek.
  b[27].elements.splice(0, 4, 0.49, -0.14, -0.17, -0.06)
  b[27].elements[11] = -2
  b[30].elements.splice(0, 8, -0.15, -0.19, -0.21, 0.12, 0.22, 0.19, -0.2, -0.23)
  b[30].elements[9] = 0.37
  pivot(b[1], b[0], support, 0.15)
  function pose(t) {
    const beat = MathUtils.euclideanModulo(t, period)
    const inhale = pulse(beat, sigh - 0.97, sigh - 0.29, sigh - 0.12, sigh + 0.12)
    const exhale = pulse(beat, sigh - 0.13, sigh, sigh + 0.28, sigh + 1.17)
    const air = 0.18 * Math.sin(1.53 * t) + 0.72 * inhale - 0.46 * exhale
    const strain = 0.21 + 0.49 * inhale + 0.28 * exhale
    b[31].elements[7] = air
    b[27].elements[10] = strain
    pivot(b[2], b[1], support, -0.208 + 0.022 * air, 0.008 * air, 0.012, -0.08)
    pivot(b[3], b[2], neck, 0.19 + 0.074 * exhale - 0.032 * inhale, -0.48 + 0.076 * inhale, 0.016)
    expression(
      b,
      face,
      Math.max(blink(t, id), 0.34 * inhale),
      -0.12,
      -0.67,
      -0.34 - 0.26 * strain,
      -0.31,
      0.097 + 0.26 * inhale + 0.58 * exhale,
      0.17 + 0.31 * strain,
      0.16
    )
    for (const arm of arms) arm(air)
    for (const leg of legs) leg(air)
    voice.position.copy(lips).applyMatrix4(b[3])
  }
  actor.update = (_, t) => pose(t)
  // Restore the hand and the feet after the general crowd clearance pass.
  ;(w.afterHands ??= []).push(pose)
  pose(0)
  roundShoulders(o, body, b)
  return o
}
