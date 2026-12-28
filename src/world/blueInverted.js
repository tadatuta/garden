import { MathUtils, Matrix4, Quaternion, Sphere, Vector3 } from 'three'
import { Model } from './art.js'
import { sitterPigment } from './people.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { pivot, pulse, random } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'
import { TAU, clamp, color } from '../paint.js'

const x = -0.1,
  z = 37.48,
  scale = 3.2,
  period = 12.8
const vector = (p) => new Vector3(...p)
const up = new Vector3(0, 1, 0)

function frame(origin, along, across) {
  const y = along.clone().normalize()
  const z = new Vector3().crossVectors(across, y).normalize()
  const x = new Vector3().crossVectors(y, z)
  return new Matrix4().makeBasis(x, y, z).setPosition(origin)
}

function jointPlane(start, joint, end) {
  return joint.clone().sub(start).cross(end.clone().sub(joint)).normalize()
}

function segment(start, end, across) {
  return frame(start, end.clone().sub(start), across)
}

function bend(start, end, pole, upper, lower) {
  const axis = end.clone().sub(start)
  const span = axis.length()
  axis.divideScalar(span)
  const along = (upper ** 2 + span ** 2 - lower ** 2) / (2 * span)
  const perpendicular = pole.clone().addScaledVector(axis, -axis.dot(pole)).normalize()
  return start
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(perpendicular, Math.sqrt(Math.max(0, upper ** 2 - along ** 2)))
}

// Intersect the two bone spheres at the painted knee height. Opposite
// sides of the resulting chord keep the overlapping shins apart in depth.
function raisedKnee(hip, ankle, y, upper, lower, side) {
  const atHip = upper ** 2 - (y - hip.y) ** 2
  const atAnkle = lower ** 2 - (y - ankle.y) ** 2
  const axis = ankle.clone().sub(hip).setY(0)
  const span = axis.length()
  axis.divideScalar(span)
  const along = (atHip + span ** 2 - atAnkle) / (2 * span)
  const across = side * Math.sqrt(Math.max(0, atHip - along ** 2))
  return hip
    .clone()
    .setY(y)
    .addScaledVector(axis, along)
    .addScaledVector(new Vector3(-axis.z, 0, axis.x), across)
}

function footFrame(ankle, toe, instep) {
  const z = toe.clone().normalize().negate()
  const x = new Vector3().crossVectors(instep, z).normalize()
  const y = new Vector3().crossVectors(z, x)
  return new Matrix4().makeBasis(x, y, z).setPosition(ankle)
}

function shell(w) {
  const m = new Model(w, 899, 902, 'Чёрная скорлупка с розовыми створками')
  const pitch = w.cpu ? 48 : 84
  const rim = (a) =>
    0.1 * Math.sin(2 * a + 0.3) -
    0.28 * Math.cos(a) +
    0.17 * Math.cos(3 * a - 0.57) +
    0.06 * Math.sin(5 * a + 0.5)
  const point = (a, t, offset = 0) => {
    const scallop =
      0.4 * Math.sin(a) ** 4 +
      0.16 * Math.max(0, -Math.cos(a)) +
      0.62 * Math.exp(-((Math.sin(a + 1.1) / 0.49) ** 2)) * Math.max(0, Math.cos(a + 1.1))
    const y = 2.19 + t * (1.76 + rim(a)) + scallop * (1 - t) ** 3
    const belly = Math.sin(t * 2.27 + 0.64)
    const width =
      0.65 + 0.18 * belly + 0.154 * Math.exp(-(((t - 0.87) / 0.24) ** 2)) * Math.max(0, -Math.sin(a))
    const depth =
      0.44 +
      0.22 * belly +
      (0.28 * Math.exp(-(((t - 0.33) / 0.31) ** 2)) + 0.27 * MathUtils.smoothstep(t, 0.68, 1)) *
        Math.max(0, Math.cos(a)) +
      0.145 * MathUtils.smoothstep(t, 0.36, 0.79) * Math.max(0, -Math.cos(a))
    const ripple = 0.018 * Math.sin(5 * a + t) + 0.012 * Math.sin(9 * a - 3 * t)
    return [
      -0.02 - 0.02 * t + (width + ripple + offset) * Math.sin(a),
      y - 0.1 * Math.sin(a) * (1 - t),
      (0.13 + 0.32 * Math.max(0, Math.cos(a))) * (1 - t) ** 2 -
        0.07 * t +
        (depth + ripple + offset) * Math.cos(a),
    ]
  }
  const coat = color(0x171714),
    olive = color(0x40402b),
    inside = color(0x291a21)
  // A thin, continuous shell with a jagged upper edge and a rolled lower
  // opening. Both sides are visible through the gaps around the sitter.
  const wall = w.cpu ? 15 : 24
  const courses = []
  for (let i = 0; i <= wall; i++) courses.push([i / wall, 0])
  courses.push([1.002, -0.022])
  for (let i = wall; i >= 0; i--) courses.push([i / wall, -0.055])
  courses.push([0, 0])
  rings(
    m,
    courses.length,
    pitch,
    (j, a) => point(a, ...courses[j]),
    (x, y, z, i) => {
      const row = Math.floor(i / pitch)
      const a = (TAU * (i % pitch)) / pitch
      const tone = coat
        .clone()
        .lerp(olive, 0.12 + 0.12 * Math.sin(6 * a + 7 * y) + 0.05 * Math.cos(15 * a - 13 * y))
      if (row > wall) tone.lerp(inside, row === wall + 1 ? 0.14 : 0.58)
      return tone.multiplyScalar(1 + 0.16 * Math.sin(29 * a + y * 33) * Math.sin(y * 12 - a * 28))
    }
  )

  const softPink = color(0xc48b8d),
    fleshPink = color(0x874953),
    violet = color(0x364e66),
    ochre = color(0xc6b878)
  // Lobes grow from the basal cup, each with two thin surfaces that
  // meet at the tips. The rose becomes cool blue at the recurved edges.
  for (const [a, width, rise, curl, tint] of [
    [-0.28, 0.98, 0.87, -0.44, 0.96],
    [0.7, 0.66, 0.7, 0.31, 0.86],
    [-1.36, 0.54, 0.96, -0.41, 0.62],
    [1.83, 0.58, 0.81, 0.42, 0.78],
    [-2.67, 0.61, 0.7, 0.17, 0.53],
    [2.66, 0.59, 0.74, -0.24, 0.58],
  ]) {
    const n = w.cpu ? 12 : 20
    rings(
      m,
      17,
      n,
      (j, b) => {
        const t = j / 16,
          along = width * Math.sin(Math.PI * (0.175 + 0.825 * t)) ** 0.76 * Math.sin(b)
        const angle = a + curl * t * t + along
        const curve = point(
          angle,
          0.075 + rise * t * 0.8,
          0.051 +
            0.122 * Math.sin(Math.PI * t) +
            0.032 * Math.cos(b) * Math.sin(Math.PI * t) +
            0.133 * t ** 4
        )
        curve[1] += -0.23 * Math.max(0, Math.cos(angle)) ** 3 * (1 - t) + 0.14 * t ** 3
        return curve
      },
      (x, y, z, i) => {
        const t = Math.floor(i / n) / 16,
          a = (TAU * (i % n)) / n
        const rim = Math.sin(a) ** 6
        return fleshPink
          .clone()
          .lerp(softPink, tint * (0.25 + 0.51 * Math.sin(Math.PI * t)))
          .lerp(violet, 0.9 * clamp((t - 0.56) * 2.9))
          .lerp(ochre, 0.66 * rim * clamp((t - 0.46) * 1.92))
          .multiplyScalar(1 + 0.075 * Math.cos(7 * a + 13 * t) + 0.08 * Math.cos(29 * t - 2 * a))
      }
    )
  }

  const gold = color(0xcbb77c)
  for (let i = 0; i < (w.cpu ? 84 : 151); i++) {
    const a = i * 2.39996
    const t = 0.25 + 0.735 * random(i, 51)
    const spot = 0.009 + 0.018 * random(i, 53) ** 1.8
    const p = point(a, t, 0.01)
    const tone = gold.clone().multiplyScalar(0.56 + 0.51 * random(i, 55))
    m.oval(p, [spot, spot * 0.96, spot * 0.65], () => tone, [0, a, 0], 6)
  }

  // Short brown pores on the rose-coloured spur, enclosed by fine ochre ribs.
  for (const [a, t, lean] of [
    [-1.67, 0.64, -0.32],
    [-1.59, 0.38, -0.27],

    [1.87, 0.48, 0.24],
    [2.62, 0.61, 0.27],
  ]) {
    const root = point(a, t, 0.12)
    const tip = point(a + lean, Math.min(1, t + 0.43), 0.15)
    const eye = root.map((v, i) => v + (i === 1 ? 0.04 : 0.062 * [Math.sin(a), 0, Math.cos(a)][i]))
    sweep(
      m,
      [
        [...root, 0.041, 0.031],
        [...eye, 0.127, 0.075],
        [...root.map((v, i) => 0.6 * tip[i] + 0.4 * v), 0.073, 0.037],
        [...tip, 0.003, 0.002],
      ],
      (x, y, z, i) => color(0x703745).lerp(ochre, Math.floor(i / 12) / 3),
      12,
      [Math.sin(a), 0, Math.cos(a)]
    )
    m.oval(
      eye.map((v, i) => v + 0.057 * [Math.sin(a), 0, Math.cos(a)][i]),
      [0.046, 0.05, 0.022],
      0x2b1b1b,
      [0.06, a, 0],
      9
    )
    for (let i = -2; i <= 2; i++)
      m.curl(
        [
          [
            eye[0] + 0.064 * Math.sin(a) + i * 0.03 * Math.cos(a),
            eye[1] + 0.061,
            eye[2] + 0.064 * Math.cos(a) - i * 0.03 * Math.sin(a),
          ],
          [
            0.54 * eye[0] + 0.46 * tip[0] + i * 0.022 * Math.cos(a),
            0.54 * eye[1] + 0.46 * tip[1],
            0.54 * eye[2] + 0.46 * tip[2] - i * 0.022 * Math.sin(a),
          ],
          tip,
        ],
        [0.008, 0.008, 0.002],
        i % 2 ? 0x57322b : 0x926d47,
        5,
        5
      )
  }
  const o = m.place(1, 0, 0, 0)
  o.position.set(x, 0, z)
  return o
}

export function blueInverted(w, o) {
  const a = o.actor
  const { b, body } = a
  const fixed = b.slice(0, 27).map((bone) => bone.clone().identity())
  const pelvis = new Vector3(body.hips, body.pelvis, 0)
  const centre = new Vector3(x, 3.97, z)
  const down = new Vector3(-0.08, -0.99, -0.09)
  const front = new Vector3(0.35, 0.08, 0.94)
  o.quaternion.setFromRotationMatrix(frame(centre, down, down.clone().cross(front)))
  o.scale.setScalar(scale)
  o.position.copy(centre).sub(pelvis.clone().multiplyScalar(scale).applyQuaternion(o.quaternion))
  o.updateMatrixWorld(true)

  const inverse = o.matrixWorld.clone().invert()
  const local = (p) => p.clone().applyMatrix4(inverse)
  const world = (p) => p.clone().applyMatrix4(o.matrixWorld)
  const direction = (p) => p.clone().transformDirection(inverse)
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const pigment = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const hair = new Vector3()
  const brown = color(0x362c22)
  for (let i = 0; i < joints.count; i++) {
    if (joints.getX(i) !== 3 || joints.getY(i) !== 2) continue
    hair.fromBufferAttribute(position, i).applyMatrix4(body.face.inverse)
    const shade = 0.85 + 0.45 * pigment.getX(i)
    pigment.setXYZ(i, brown.r * shade, brown.g * shade, brown.b * shade)
    const length = Math.max(0, -hair.y - 0.065)
    hair.y += 0.72 * length
    hair.z -= 0.17 * length
    hair.applyMatrix4(body.face.frame)
    position.setXYZ(i, hair.x, hair.y, hair.z)
  }
  const vertex = new Vector3(),
    other = new Vector3()
  const lowest = (indices) => {
    let gap = Infinity
    for (const i of indices) {
      vertex.fromBufferAttribute(position, i)
      other.copy(vertex).applyMatrix4(fixed[joints.getY(i)])
      vertex
        .applyMatrix4(fixed[joints.getX(i)])
        .lerp(other, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      gap = Math.min(gap, vertex.y - ground(vertex.x, vertex.z))
    }
    return gap
  }

  for (const { d, hip, knee, ankle, thigh } of body.legs) {
    const start = vector(hip),
      joint = vector(knee),
      end = vector(ankle)
    const left = d > 0
    const foot = left ? new Vector3(-1.45, 4.7, 36.88) : new Vector3(-0.24, 4.73, 38.17)
    const raised = raisedKnee(
      world(start),
      foot,
      left ? 5.24 : 5.19,
      start.distanceTo(joint) * scale,
      joint.distanceTo(end) * scale,
      left ? 1 : -1
    )
    const bend = local(raised)
    const planted = local(foot)
    const source = jointPlane(start, joint, end)
    const side = jointPlane(start, bend, planted)
    fixed[thigh].copy(segment(start, bend, side)).multiply(segment(start, joint, source).invert())
    fixed[thigh + 1].copy(segment(bend, planted, side)).multiply(segment(joint, end, source).invert())
    const toes = direction(left ? new Vector3(-0.7, 0.31, 0.64) : new Vector3(-0.55, 0.03, 0.83))
    const trail = new Vector3(0, 0, -1).transformDirection(fixed[thigh + 1])
    const flexion = new Quaternion().setFromUnitVectors(trail, toes)
    const instep = up
      .clone()
      .transformDirection(fixed[thigh + 1])
      .applyQuaternion(flexion)
    fixed[thigh + 2]
      .copy(footFrame(planted, toes, instep))
      .multiply(footFrame(end, new Vector3(0, 0, -1), up).invert())
  }

  // The kneeling bind has one compressed adductor fold. Fair the two
  // surfaces apart where the lifted thighs pull it toward the crotch.
  const blend = new Matrix4()
  for (let i = 0; i < joints.count; i++) {
    const j = joints.getX(i),
      k = joints.getY(i)
    const thigh = j === 19 || k === 19 ? 19 : j === 22 || k === 22 ? 22 : 0
    if (thigh === 0) continue
    vertex.fromBufferAttribute(position, i)
    const h = body.pelvis - vertex.y
    const gain =
      MathUtils.smoothstep(h, 0.025, 0.083) *
      (1 - MathUtils.smoothstep(h, 0.136, 0.235)) *
      (1 - MathUtils.smoothstep(Math.abs(vertex.x), 0.065, 0.186))
    if (!gain) continue
    const weight = joints.getZ(i) / 255
    for (let n = 0; n < 16; n++)
      blend.elements[n] = MathUtils.lerp(fixed[j].elements[n], fixed[k].elements[n], weight)
    vertex.applyMatrix4(blend)
    vertex.x += (thigh === 19 ? -0.044 : 0.044) * gain
    vertex.applyMatrix4(blend.invert())
    position.setXYZ(i, vertex.x, vertex.y, vertex.z)
  }
  o.geometry.computeVertexNormals()

  const arms = body.arms.map(({ d, shoulder, elbow, wrist, id, finger }) => {
    const start = vector(shoulder),
      joint = vector(elbow),
      end = vector(wrist)
    const source = jointPlane(start, joint, end)
    const along = end.clone().sub(joint).normalize()
    const palm = new Vector3(-d, 0, 0.18)
    palm
      .addScaledVector(along, -palm.dot(along))
      .normalize()
      .applyAxisAngle(along, 0.23 * d)
    const left = d > 0
    const target = new Vector3(left ? -0.76 : 0.56, 0, left ? 38.06 : 37.24)
    const facing = new Vector3(left ? -0.52 : -0.26, 0, left ? 0.86 : 0.96)
    const pole = direction(left ? new Vector3(-0.6, -0.12, 0.79) : new Vector3(0.88, -0.08, -0.46))
    const indices = []
    for (let i = 0; i < position.count; i++) {
      const j = joints.getX(i),
        k = joints.getY(i)
      if (j === id + 2 && (k === id + 2 || k === finger)) indices.push(i)
    }
    return {
      id,
      finger,
      start,
      target,
      facing,
      pole,
      indices,
      upper: start.distanceTo(joint),
      lower: joint.distanceTo(end),
      humerus: segment(start, joint, source).invert(),
      forearm: segment(joint, end, source).invert(),
      hand: frame(end, along, palm).invert(),
    }
  })

  const [fx, fy, fz] = body.face.origin
  const neck = [fx, fy - 0.108, fz - 0.018]
  const correction = new Matrix4(),
    chest = new Matrix4(),
    head = new Matrix4()
  const idle = new Quaternion()
  const restricted = new Quaternion()
  const headBase = new Matrix4()
  const neckPivot = vector(neck)
  const focus = new Vector3(x - 0.48, 2.62, z + 0.75)
  const weightShift = (t) => pulse(t % period, 1.1, 3.3, 4.95, 7.2)
  const lookIn = (t) => pulse(t % period, 3.87, 5.4, 7.19, 9.36)
  a.focusTarget = focus
  a.study = (t) => {
    const find = lookIn(t)
    return {
      fix: 0.51 * find,
      brow: -0.14 * find,
      breath: 0.21 * weightShift(t),
      squint: 0.12 * find,
    }
  }
  a.restPitch = 0.46
  a.restYaw = 0.67
  a.carrier = true
  o.name = 'Перевёрнутая фигура в чёрно-розовой скорлупке'
  o.boundingSphere = new Sphere(pelvis, 1)
  const peel = shell(w)

  // Replace the shared pose's ground marker with a marker centered on
  // the pose rather than the original kneeling position.
  if (w.blocks?.[a.collider]) {
    w.blocks[a.collider][0] = x
    w.blocks[a.collider][1] = z
    w.blocks[a.collider][2] = 0.54
  }
  function fitGround() {
    for (const arm of arms) {
      const { id, finger, target, facing, indices } = arm
      const centre = target.clone().addScaledVector(facing, 0.27)
      const slope = 0.08
      const dx = ground(centre.x + slope, centre.z) - ground(centre.x - slope, centre.z)
      const dz = ground(centre.x, centre.z + slope) - ground(centre.x, centre.z - slope)
      const normal = new Vector3(-dx, 2 * slope, -dz).normalize()
      target.y = ground(target.x, target.z) + 0.075
      const along = direction(facing.clone().addScaledVector(normal, -normal.dot(facing) - 0.025))
      const palm = direction(normal.negate())
      for (let i = 0; i < 3; i++) {
        fixed[id + 2].copy(frame(local(target), along, palm)).multiply(arm.hand)
        fixed[finger].copy(fixed[id + 2])
        if (i < 2) target.y += 0.004 - lowest(indices)
      }
      arm.wrist = local(target)
    }
    apply(0, false)
  }

  function apply(t, face = true) {
    const shift = weightShift(t)
    pivot(chest, fixed[1], pelvis.toArray(), 0.017 * shift, 0.29 - 0.012 * shift, 0.012 * shift)
    if (face) {
      // Preserve the sculpted lids and saccades, and restrict the neck
      // excursion beneath the lower edge of the fruit.
      restricted.identity().slerp(idle.setFromRotationMatrix(b[3]), 0.24)
      headBase.makeRotationFromQuaternion(restricted)
      headBase.setPosition(vertex.copy(neckPivot).sub(other.copy(neckPivot).applyMatrix4(headBase)))
      pivot(head, headBase, neck, 0.47 + 0.12 * lookIn(t), 0.96, -0.065)
      head.premultiply(chest)
      correction.copy(b[3]).invert().premultiply(head)
      for (let i = 4; i <= 12; i++) b[i].premultiply(correction)
    } else pivot(head, chest, neck, 0.47, 0.96, -0.065)
    for (const arm of arms) {
      const start = arm.start.clone().applyMatrix4(chest)
      const elbow = bend(start, arm.wrist, arm.pole, arm.upper, arm.lower)
      const side = jointPlane(start, elbow, arm.wrist)
      fixed[arm.id].copy(segment(start, elbow, side)).multiply(arm.humerus)
      fixed[arm.id + 1].copy(segment(elbow, arm.wrist, side)).multiply(arm.forearm)
    }
    for (let i = 1; i <= 26; i++) b[i].copy(fixed[i])
    b[2].copy(chest)
    b[3].copy(head)
  }

  a.fitGround = fitGround
  fitGround()
  supportedPose(w, a, (_, t) => apply(t))
  return peel
}
