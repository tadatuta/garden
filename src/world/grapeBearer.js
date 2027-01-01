import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitBody, portraitRig, replacePortrait } from './portraitBody.js'
import { assign, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xeed8b2
const hair = 0xb4955a
const scale = 2.1
const yaw = -1.12
const period = 16.74
const sighAt = 8.83
const steadyAt = 4.52
const identity = new Matrix4()
const toPainting = new Matrix4().makeRotationY(yaw)
const toRig = new Matrix4().makeRotationY(-yaw)
const p = (...xyz) => new Vector3(...xyz)
const painting = (x, y, z) => p(x, y, z).applyMatrix4(toRig)

// The large front berries follow the lobes visible around the profile. The
// back row closes the bunch along the same branching stem.
const berries = [
  // Painted x, painted y, depth and three radii.
  [207, 176, -0.081, 0.055, 0.053, 0.061],
  [291, 211, -0.095, 0.043, 0.044, 0.05],
  [369, 168, -0.111, 0.043, 0.057, 0.052],
  [424, 166, -0.135, 0.046, 0.051, 0.051],
  [449, 231, -0.135, 0.041, 0.044, 0.048],
  [478, 264, -0.145, 0.045, 0.053, 0.049],
  [526, 288, -0.151, 0.049, 0.062, 0.052],
  [566, 314, -0.16, 0.047, 0.053, 0.044],
  [493, 318, -0.132, 0.05, 0.046, 0.048],
  [157, 251, -0.047, 0.053, 0.051, 0.056],
  [240, 257, -0.018, 0.05, 0.051, 0.053],
  [118, 313, -0.035, 0.054, 0.051, 0.058],
  [164, 342, 0.022, 0.05, 0.051, 0.064],
  [216, 351, -0.055, 0.049, 0.052, 0.059],
  [99, 410, -0.012, 0.055, 0.065, 0.066],
  [147, 445, 0.072, 0.049, 0.059, 0.063],
  [230, 463, -0.025, 0.046, 0.055, 0.062],
  [145, 493, -0.057, 0.049, 0.057, 0.051],
  [207, 524, -0.045, 0.05, 0.054, 0.055],
  [266, 497, -0.077, 0.045, 0.056, 0.06],
  [310, 505, -0.051, 0.05, 0.052, 0.05],
  [278, 442, -0.085, 0.047, 0.056, 0.051],
  [301, 356, -0.157, 0.056, 0.057, 0.051],
  [345, 292, -0.129, 0.06, 0.059, 0.052],
  [204, 238, -0.167, 0.052, 0.052, 0.057],
  [273, 273, -0.179, 0.067, 0.061, 0.059],
  [350, 231, -0.203, 0.063, 0.057, 0.051],
  [417, 258, -0.207, 0.058, 0.061, 0.055],
  [160, 336, -0.13, 0.059, 0.062, 0.062],
  [230, 392, -0.113, 0.066, 0.063, 0.059],
  [177, 440, -0.094, 0.052, 0.052, 0.053],
  [302, 394, -0.182, 0.055, 0.065, 0.057],
]
const berryPosition = (x, y, z) => p(-0.14 + 0.00102 * (x - 380), 1.637 - 0.00098 * (y - 380), z)

function handFrame(at, axis, palm) {
  const along = axis.clone().normalize()
  const across = p().crossVectors(along, palm).normalize()
  return new Matrix4().makeBasis(across, along, p().crossVectors(across, along)).setPosition(at)
}

function bindHand(arm) {
  return handFrame(p(...arm.wrist), p(...arm.wrist).sub(p(...arm.elbow)), p(-arm.d, 0, 0.18))
}

function fingers(m, arm, frame, gripping) {
  const start = m.shapes.length
  const flesh = color(skin)
  const warm = color(0xba8a61)
  sweep(
    m,
    [
      [0, -0.023, 0, 0.019, 0.017],
      [0, 0, 0, 0.024, 0.02],
      [0.001, 0.02, 0.001, 0.028, 0.02],
      [0.002, 0.044, 0.001, 0.034, 0.02],
      [0.002, 0.065, 0.003, 0.038, 0.017],
      [0, 0.083, 0.004, 0.035, 0.012],
      [0, 0.093, 0.004, 0.019, 0.006],
    ],
    (x, y, z) => flesh.clone().lerp(warm, clamp(0.13 + 3.1 * z + 0.38 * y)),
    m.world.cpu ? 12 : 16,
    [0, 0, -1]
  )
  nativePalm(m.shapes[start], casting(m), m.world.cpu ? 12 : 16, arm.d)
  for (let j = 0; j < 4; j++) {
    const x = arm.d * (j - 1.47) * 0.0189
    const y = 0.079 - 0.003 * (j - 1.2) ** 2
    const length = [0.078, 0.088, 0.081, 0.065][j]
    const knuckle = 0.12 - 0.004 * Math.abs(j - 1)
    const points = gripping
      ? [
          p(x, y, 0.003),
          p(x, knuckle - 0.008, 0.003),
          p(x, knuckle + 0.01, 0.018),
          p(x + 0.001, knuckle + 0.005, 0.043),
          p(x + 0.003, knuckle - 0.017, 0.058),
        ]
      : [
          p(x, y, 0.002),
          p(x * 1.02, y + 0.39 * length, 0.005),
          p(x * 1.065, y + 0.76 * length, 0.009 + 0.002 * j),
          p(x * 1.07, y + length, 0.017 + 0.003 * j),
        ]
    const curve = new CatmullRomCurve3(points)
    digit(m, (t) => curve.getPoint(t).toArray(), 0.0107 - 0.00061 * j, skin, [0, 0, -1], 0.86, 1, j + 1)
  }
  const thumb = new CatmullRomCurve3(
    (gripping
      ? [
          [0.017, 0.025, 0.007],
          [0.036, 0.048, 0.013],
          [0.046, 0.078, 0.027],
          [0.035, 0.095, 0.051],
          [0.023, 0.103, 0.059],
        ]
      : [
          [0.018, 0.023, 0.005],
          [0.037, 0.042, 0.009],
          [0.055, 0.064, 0.014],
          [0.065, 0.091, 0.017],
          [0.067, 0.114, 0.021],
        ]
    ).map(([x, y, z]) => p(-arm.d * x, y, z))
  )
  digit(m, (t) => thumb.getPoint(t).toArray(), 0.0132, skin, [-arm.d * 0.57, 0, -0.82], 0.86, 1, 0)
  for (const shape of m.shapes.slice(start)) shape.applyMatrix4(frame)
  assign(m, start, arm.id + 2)
}

function lightenHair(model, face) {
  const centre = p(...face.origin)
  const q = p()
  const pigment = color(hair)
  const gold = color(0xd1b578)
  const dark = color(0x907347)
  for (const shape of model.shapes) {
    const { position, joints, color: tint } = shape.attributes
    if (joints.getX(0) !== face.slot || joints.getY(0) !== 2) continue
    for (let i = 0; i < position.count; i++) {
      q.fromBufferAttribute(position, i).sub(centre).divideScalar(face.h)
      const crown = clamp((q.y - 0.18) / 0.85)
      const nape = clamp((0.25 - q.y) / 0.84) * clamp((0.15 - q.z) / 0.65)
      const part = Math.sin(13 * q.x + 8 * q.z + 1.2 * Math.sin(8 * q.y))
      q.z -= 0.045 * crown * clamp(q.z + 0.63)
      q.y += 0.13 * nape - 0.027 * crown * Math.max(0, part)
      q.x *= 1 - 0.115 * nape
      q.z *= 1 - 0.077 * nape
      pigment
        .fromBufferAttribute(tint, i)
        .lerp(gold, clamp(0.32 + 0.48 * crown + 0.08 * part))
        .lerp(dark, clamp(0.17 - 0.29 * q.y))
      position.setXYZ(i, ...q.multiplyScalar(face.h).add(centre))
      tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    shape.computeVertexNormals()
  }
}

function berry(m, row, i) {
  const [x, y, z, a, b, c] = row
  const at = berryPosition(x, y, z)
  const sections = m.world.cpu ? 12 : 25
  const ink = color(0x101f33)
  const indigo = color(0x1c3c56)
  const slate = color(0x4b7089)
  const variant = Math.sin(i * 2.72)
  const glaze = (px, py, pz) => {
    const qx = (px - at.x) / a,
      qy = (py - at.y) / b,
      qz = (pz - at.z) / c
    const bloom = Math.max(0, -0.35 * qx + 0.57 * qy + 0.72 * qz)
    const light = Math.exp(-((qx + 0.34) ** 2 / 0.2 + (qy - 0.41) ** 2 / 0.45 + (qz - 0.88) ** 2 / 0.34))
    const grain = 0.046 * Math.sin(19 * qx + 5 * qz + i) * Math.sin(13 * qy - 9 * qz + i)
    const streak = 0.054 * Math.sin(qx * 12 + 0.75 * Math.sin(5 * qy)) * Math.max(0, qz)
    const rim = 0.16 * (1 - Math.abs(qy)) * Math.max(0, qx - qz)
    return ink
      .clone()
      .lerp(indigo, clamp(0.28 + 0.07 * variant + 0.55 * bloom + grain + streak + rim))
      .lerp(slate, clamp(light * (i < 3 || i === 9 ? 0.55 : 0.28) + (0.04 + 0.025 * variant) * bloom))
  }
  const shape = m.oval(
    at.toArray(),
    [a, b, c],
    glaze,
    [0.13 * variant, 0, 0.23 * Math.sin(4.3 * i)],
    sections
  )
  const position = shape.attributes.position
  for (let j = 0; j < position.count; j++) {
    const dx = position.getX(j) - at.x,
      dy = position.getY(j) - at.y,
      dz = position.getZ(j) - at.z
    const n =
      1 +
      0.023 * Math.sin((8 * dy) / b + i) * Math.cos((5 * dx) / a + (4 * dz) / c) +
      (0.019 * variant * dy) / b
    position.setXYZ(j, at.x + n * dx, at.y + n * dy, at.z + n * dz)
  }
  shape.computeVertexNormals()
}

function cluster(w, a, hold) {
  const m = new Model(w, a.u, a.v, 'Луг · тёмно-синяя виноградная гроздь')
  berries.forEach((row, i) => berry(m, row, i))
  const stemDye = (x, y, z) =>
    color(0x566035).lerp(
      color(0xa6a05d),
      clamp(0.33 + 0.28 * Math.sin(108 * z + 38 * x) + 0.13 * Math.sin(195 * y + 41 * x))
    )
  const stemAt = (x, y, z) => p(x, y, z).applyMatrix4(hold).applyMatrix4(toPainting).toArray()
  const branch = (nodes, radii, dye = stemDye, length = 32) => m.curl(nodes, radii, dye, length, 9)
  const fork = berryPosition(207, 94, -0.193)
  branch(
    [
      stemAt(0.139, 0.118, 0.037),
      stemAt(0.125, 0.101, 0.035),
      stemAt(0.098, 0.099, 0.035),
      stemAt(0.066, 0.105, 0.035),
      stemAt(0.033, 0.107, 0.035),
      stemAt(0, 0.107, 0.035),
      stemAt(-0.033, w.cpu ? 0.107 : 0.105, w.cpu ? 0.035 : 0.034),
      stemAt(-0.067, 0.107, 0.035),
    ],
    [0.002, 0.005, 0.006, 0.0065, 0.0065, 0.0075],
    stemDye,
    56
  )
  branch(
    [
      stemAt(-0.065, 0.107, 0.035),
      stemAt(-0.086, 0.112, 0.035),
      fork.toArray(),
      berryPosition(271, 121, -0.15).toArray(),
      berryPosition(305, 193, -0.129).toArray(),
      berryPosition(319, 253, -0.141).toArray(),
    ],
    [0.0068, 0.013, 0.024, 0.026, 0.018, 0.007]
  )
  branch(
    [
      fork.toArray(),
      berryPosition(233, 168, -0.153).toArray(),
      berryPosition(195, 251, -0.121).toArray(),
      berryPosition(176, 362, -0.084).toArray(),
      berryPosition(204, 486, -0.069).toArray(),
    ],
    [0.013, 0.021, 0.016, 0.012, 0.003]
  )
  branch(
    [
      berryPosition(292, 155, -0.158).toArray(),
      berryPosition(363, 183, -0.175).toArray(),
      berryPosition(450, 231, -0.173).toArray(),
      berryPosition(542, 298, -0.164).toArray(),
    ],
    [0.012, 0.013, 0.012, 0.004]
  )
  branch(
    [
      fork.toArray(),
      berryPosition(221, 67, -0.211).toArray(),
      berryPosition(255, 84, -0.193).toArray(),
      berryPosition(302, 104, -0.177).toArray(),
      berryPosition(350, 105, -0.163).toArray(),
      berryPosition(381, 82, -0.154).toArray(),
      berryPosition(388, 55, -0.151).toArray(),
      berryPosition(378, 33, -0.157).toArray(),
      berryPosition(354, 31, -0.16).toArray(),
      berryPosition(341, 47, -0.162).toArray(),
      berryPosition(350, 59, -0.165).toArray(),
      berryPosition(362, 52, -0.167).toArray(),
    ],
    [0.016, 0.009, 0.004, 0.0032, 0.0025, 0.0016, 0.0008],
    stemDye,
    62
  )
  const toHand = hold.clone().invert().multiply(toRig)
  for (const shape of m.shapes) shape.applyMatrix4(toHand)
  const prop = m.place(1, 0, 0, 0)
  prop.matrixAutoUpdate = false
  prop.userData.foley = {
    additional: true,
    profile: ['brush', 4.35, 0.027, period, 1.12],
    point: [-0.051, 0.107, 0.033],
    cue: [period, steadyAt],
  }
  return prop
}

export function grapeBearer(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 5, false)
  const body = { ...reference.actor.body }
  const [grip, brace] = body.arms
  const m = new Model(w, a.u, a.v, 'Луг · носильщик винограда')
  const { origin } = body.face
  portrait(m, origin, 5, [0, 0, 0], {
    size: 0.122,
    length: 0.58,
    wig: hair,
    skin,
    sitter: true,
  })
  const face = m.faces[0]
  lightenHair(m, face)
  Object.assign(face, {
    voice: ['sigh', 5.5, 0.053, period, 0.914],
    breathPeriod: period,
    breathAt: sighAt,
  })
  const bindGrip = bindHand(grip)
  const bindBrace = bindHand(brace)
  fingers(m, grip, bindGrip, true)
  fingers(m, brace, bindBrace, false)
  replacePortrait(w, o, m, body, {
    reference: {
      ...reference,
      geometry: portraitBody(reference.geometry, brace),
    },
    arm: grip,
    skin,
    margin: 0.57,
  })
  o.position.set(-26.04, 0, 34.4)
  o.rotation.set(0, yaw, 0)
  o.scale.setScalar(scale)
  const block = w.blocks?.[a.collider]
  if (block) [block[0], block[1], block[2]] = [-26.19, 34.43, 0.34]

  const footAnchors = [
    [-0.132, -0.085],
    [0.112, 0.095],
  ]
  const feet = body.legs.map(() => new Matrix4())
  const { position, joints } = o.geometry.attributes
  const sole = feet.map(() => [])
  for (let j = 0; j < position.count; j++) {
    const bone = joints.getX(j)
    if ((bone === 21 || bone === 24) && position.getY(j) < 0.052) sole[(bone - 21) / 3].push(j)
  }
  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const at = p()
  function localFloor(x, z) {
    at.set(x, 0, z).applyMatrix4(o.matrixWorld)
    return (floor(at.x, at.z) - o.position.y) / scale
  }
  function fitGround() {
    o.position.y = floor(o.position.x, o.position.z) - 0.106
    o.updateWorldMatrix(true, false)
    for (const [i, { ankle, d }] of body.legs.entries()) {
      const [x, z] = footAnchors[i]
      const pitch = Math.atan2(localFloor(x, z - 0.087) - localFloor(x, z + 0.087), 0.174)
      const roll = Math.atan2(localFloor(x + 0.054, z) - localFloor(x - 0.054, z), 0.108)
      const foot = feet[i]
      pivot(foot, identity, ankle, pitch, 0.11 * d, roll, x - ankle[0], localFloor(x, z), z - ankle[2])
      let gap = Infinity
      for (const j of sole[i]) {
        at.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, at.y - floor(at.x, at.z))
      }
      foot.elements[13] += (0.003 - gap) / scale
    }
  }

  const restGrip = handFrame(
    painting(-0.433, 1.831, -0.239),
    painting(-0.24, 0.96, -0.055),
    painting(0.1, 0, -1)
  )
  const restBrace = handFrame(
    painting(-0.323, 1.531, w.cpu ? 0.151 : 0.157),
    painting(-0.82, 0.56, -0.021),
    painting(0, 0, -1)
  )
  const release = painting(0.011, -0.014, 0.028)
  const gripPole = painting(0.09, 0.07, -1).toArray()
  const bracePole = painting(-0.08, -0.9, 0.64).toArray()
  const undoGrip = bindGrip.clone().invert()
  const undoBrace = bindBrace.clone().invert()
  const prop = cluster(w, a, restGrip)
  o.add(prop)
  const carry = new Matrix4()
  const moved = new Matrix4()
  const gripInverse = restGrip.clone().invert()
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.121, origin[2] - 0.023]
  const headInverse = new Matrix4()
  const v = p()
  const eye = p()
  const bunchGaze = painting(-0.56, 1.39, 0.11)
  const pathGaze = painting(-1.04, 1.18, 0.33)
  const aim = p()

  function pose(actor, t, visitor) {
    const phase = t % period
    const check = pulse(phase, 1.26, 2.25, 3.12, 4.25)
    const nod = pulse(phase, 1.58, 2.72, 3.32, 4.3)
    const steady = pulse(phase, 3.28, 4.56, 5.41, 7.08)
    const relax = pulse(phase, 7.35, 8.28, 9.18, 11.09)
    const exhale = pulse(phase, sighAt - 0.26, sighAt, sighAt + 0.26, sighAt + 1.02)
    const breath = 0.32 * Math.sin((3 * TAU * phase) / period) - 0.33 * exhale
    b[31].elements[7] = breath
    pivot(b[1], identity, pelvis, 0.014, -0.037, -0.035 + 0.024 * steady, 0.012, -0.019, 0.014)
    pivot(
      b[2],
      b[1],
      pelvis,
      0.102 + 0.036 * nod - 0.019 * steady,
      -0.04,
      0.025 + 0.018 * steady,
      0.003,
      0.005 * breath
    )
    for (const [i, { thigh, hip, knee, ankle, d }] of body.legs.entries()) {
      b[thigh + 2].copy(feet[i])
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], [0.21 * d, 0, 1])
    }

    const noticed = visitor && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(noticed, 0.01, 0.15, 1.06, 1.61)
    const turn = pulse(noticed, 0.15, 0.48, 1.1, 1.88)
    v.copy(pathGaze).lerp(bunchGaze, 0.33 + 0.59 * check)
    aim.copy(v).applyMatrix4(o.matrixWorld)
    headInverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    v.copy(aim).applyMatrix4(headInverse).sub(at.fromArray(origin))
    const targetYaw = Math.atan2(v.x, v.z)
    const targetPitch = -Math.atan2(v.y, Math.hypot(v.x, v.z))
    let extraYaw = 0
    let extraPitch = 0
    if (glance || turn) {
      eye.copy(visitor).applyMatrix4(headInverse).sub(at.fromArray(origin))
      extraYaw = clamp(Math.atan2(eye.x, eye.z) - targetYaw, -0.63, 0.72)
      extraPitch = clamp(-Math.atan2(eye.y, Math.hypot(eye.x, eye.z)) - targetPitch, -0.4, 0.38)
    }
    const headYaw = -0.17 + 0.079 * nod + 0.49 * turn * extraYaw
    const headPitch = 0.257 + 0.049 * nod + 0.029 * exhale + 0.55 * turn * extraPitch
    pivot(b[3], b[2], neck, headPitch, headYaw, -0.037 - 0.028 * steady + 0.055 * turn)
    const blinkAt = (s) => pulse(phase, s, s + 0.073, s + 0.126, s + 0.233)
    expression(
      b,
      face,
      Math.max(blinkAt(1.12), blinkAt(4.42), blinkAt(8.67), 0.72 * blinkAt(8.99), blinkAt(13.24)),
      clamp(1.48 * (targetYaw - headYaw + extraYaw * glance), -1, 1),
      clamp(-2.48 * (targetPitch - headPitch + extraPitch * glance), -1, 1),
      0.16 + 0.22 * check + 0.13 * glance - 0.08 * exhale,
      0.072 + 0.051 * relax,
      0.086 + 0.41 * exhale,
      0.18 + 0.15 * check - 0.11 * glance
    )
    actor.fixation = (0.63 + 0.27 * check) * (1 - 0.82 * glance)

    // Rebalance the bunch across the open palm, keeping the upper fingers
    // wrapped around the stalk as the two arms take up the weight.
    pivot(
      moved,
      restGrip,
      [0, 0.104, 0.033],
      0.037 * steady,
      -0.048 * steady,
      0.095 * steady,
      -0.004 * steady,
      0.012 * steady + 0.004 * breath
    )
    b[grip.id + 2].copy(moved).multiply(undoGrip)
    b[grip.finger].copy(b[grip.id + 2])
    carry.multiplyMatrices(moved, gripInverse).multiply(restBrace)
    v.copy(release).multiplyScalar(relax)
    carry.elements[12] += v.x
    carry.elements[13] += v.y
    carry.elements[14] += v.z
    b[brace.id + 2].copy(carry).multiply(undoBrace)
    b[brace.finger].copy(b[brace.id + 2])
    plant(b, grip.id, grip.shoulder, grip.elbow, grip.wrist, b[2], b[grip.id + 2], gripPole)
    plant(b, brace.id, brace.shoulder, brace.elbow, brace.wrist, b[2], b[brace.id + 2], bracePole)
  }

  a.fitGround = fitGround
  a.focusTarget = (out = p()) => out.copy(aim)
  fitGround()
  pose(a, 0)
  a.update = pose
  supportedPose(w, a, () => {})
  const follow = () => {
    prop.matrix.copy(b[grip.id + 2]).multiply(bindGrip)
    prop.matrixWorldNeedsUpdate = true
    prop.updateWorldMatrix(true, false)
  }
  w.afterHands.push(follow)
  follow()
  return o
}
