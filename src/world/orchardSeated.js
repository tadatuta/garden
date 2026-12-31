import { BufferGeometry, Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { armRoll, fairShoulders } from './fairShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { X, Z, height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const period = 19
const breathAt = 6.19
const skin = 0xe9ddc3
const yaw = 1.02
const { clamp, lerp, smoothstep } = MathUtils
const bell = (u) => Math.exp(-u * u)
const local = (x, y, z) => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), -yaw).toArray()

// Tiles 139 and 155. The hair falls on both sides of the far shoulder,
// beneath a high pale brow. Carry the hidden locks back down the spine.
function sitter(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 0, true, 'sit')
  const body = reference.actor.body
  const model = new Model(w, a.u, a.v, 'У колпака · сидящая в траве перед земляникой')
  portrait(model, body.face.origin, 0, [-0.571, -1.264, -0.135], {
    size: 0.132,
    length: 2.6,
    wig: 0x9e7742,
    skin,
    sitter: true,
  })
  replacePortrait(w, o, model, body, { reference, skin })
  const { face } = body
  Object.assign(face, {
    voice: ['sigh', 5.2, 0.056, period, 1.04],
    breathAt,
    breathPeriod: period,
  })
  const { position, color, joints } = o.geometry.attributes
  const p = new Vector3()
  const chest = new Matrix4().makeRotationFromEuler(new Euler(0.192, yaw - 1.204, 0.046, 'YXZ'))
  const backToBind = chest.invert().setPosition(...face.origin)
  const strand = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    let r = 1,
      g = 1,
      b = 1
    p.fromBufferAttribute(position, i)
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      if (bone === 3 && joints.getY(i) === 2) {
        const fall = smoothstep(-y, 0.1, 2.21)
        const grain = Math.sin(x * 33 + z * 12 + 3.1 * y + 1.9 * Math.sin(2.6 * y - x))
        const gold = 1.09 + 0.13 * grain - 0.38 * fall + 0.19 * bell((y - 0.47) / 0.28)
        p.x *= 1 + 0.1 * fall
        p.y -= 0.13 * fall * Math.sin(6 * x + z * 7)
        r = gold
        g = gold * 1.04
        b = gold * 0.99
      } else {
        const front = smoothstep(z, 0.25, 0.57)
        const eye = front * bell((Math.abs(x) - 0.24) / 0.16) * bell((y - 0.07) / 0.081)
        const cheek = front * bell((Math.abs(x) - 0.34) / 0.24) * bell((y + 0.205) / 0.17)
        const lip = front * bell(x / 0.18) * bell((y + 0.49) / 0.07)
        const ridge = front * bell(x / 0.077) * bell((y + 0.19) / 0.195)
        p.z += 0.031 * cheek + 0.037 * ridge
        p.x *= 1 - 0.076 * smoothstep(-y, 0.27, 0.8)
        r += 0.094 * cheek + 0.136 * lip - 0.149 * eye
        g += 0.069 * ridge - 0.1 * lip - 0.103 * eye
        b += 0.054 * ridge - 0.093 * cheek - 0.087 * lip
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      if (bone === 3 && joints.getY(i) === 2 && y < 0) {
        const fall = smoothstep(-y, 0, 2.27)
        const wave = Math.sin(8 * x + 2.9 * y + z * 5)
        const fan = lerp(1.48 + Math.atan2(x, -z), 0.97 * x - 0.04, fall)
        const arc = lerp(Math.hypot(x, z), 1.35 - 0.14 * z, smoothstep(-y, 0.35, 1.97))
        strand.set(arc * Math.sin(fan), y + 0.052 * wave, -arc * Math.cos(fan))
        strand.multiplyScalar(face.h).applyMatrix4(backToBind)
        p.lerp(strand, smoothstep(-y, 0, 1.21))
        joints.setZ(i, Math.round(243 * smoothstep(-y, 0.34, 1.83)))
      }
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const h = p.y - body.pelvis
      // Soften the dark resting fold as it stretches round the sacrum.
      if (bone === 1 && p.z < 0) {
        const reflected =
          0.81 * bell(p.x / 0.053) * bell((h + 0.038) / 0.114) * smoothstep(-p.z, 0.015, 0.075)
        color.setXYZ(
          i,
          lerp(color.getX(i), 0.88, reflected),
          lerp(color.getY(i), 0.81, reflected),
          lerp(color.getZ(i), 0.711, reflected)
        )
      }
      const fold = bell((h - 0.152) / 0.043) * bell((p.x + 0.118) / 0.042)
      const cool = smoothstep(-p.z, 0.023, 0.12)
      const light = 0.085 * bell((p.x - 0.036) / 0.076) * smoothstep(p.z, 0.01, 0.125)
      const stroke = 0.023 * Math.sin(114 * p.x + 23 * p.y - 17 * p.z + Math.sin(39 * p.y))
      r += light + stroke - 0.138 * cool - 0.062 * fold
      g += light + stroke - 0.076 * cool - 0.105 * fold
      b += light + stroke + 0.024 * cool - 0.129 * fold
    }
    color.setXYZ(i, color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b)
  }
  a.b[27].elements.splice(0, 8, 0.14, 0.13, 0.08, -0.12, 0.17, -0.22, 0.01, 0.14)
  a.b[30].fromArray([
    0.18, -0.12, 0.21, 0.11, -0.02, 0.14, 0.174, 0.16, -0.035, -0.11, -0.04, 0.24, 0.12, 0.21, 0.36, 0.14,
  ])
  a.b[31].elements.splice(0, 7, -0.14, -0.19, 0.02, 0.04, -0.08, 0.03, -0.19)
}

// Bank rises towards the tree. Ground the seat and each heel separately.
function stretch(w, o) {
  const { actor: a } = o
  const { b, body } = a
  const { position, joints } = o.geometry.attributes
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const fixed = b.slice(0, 25).map(() => new Matrix4())
  const supports = [[], [], []]
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone === 1 && position.getY(i) < body.pelvis) supports[0].push(i)
    if (bone === 21 || bone === 24) supports[(bone - 18) / 3].push(i)
  }
  const p = new Vector3()
  const q = new Vector3()
  function gap(group) {
    let low = Infinity
    for (const i of supports[group]) {
      p.fromBufferAttribute(position, i)
      q.copy(p).applyMatrix4(fixed[joints.getY(i)])
      p.applyMatrix4(fixed[joints.getX(i)])
        .lerp(q, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      low = Math.min(low, p.y - ground(p.x, p.z))
    }
    return low
  }
  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z)
    o.updateWorldMatrix(true, false)
    for (let j = 19; j <= 24; j++) fixed[j].identity()
    for (let pass = 0; pass < 2; pass++) {
      o.position.y += 0.003 - gap(0)
      o.updateWorldMatrix(true, false)
      for (const [i, { thigh, d, hip, knee, ankle }] of body.legs.entries()) {
        const foot = fixed[thigh + 2]
        const x = i ? 0.304 : 0.103
        const z = i ? 0.827 : 0.925
        pivot(foot, fixed[0], ankle, i ? -0.89 : -0.71, 0.253, 0.09 * d, x - ankle[0], 0, z - ankle[2])
        foot.elements[13] += (0.003 - gap(i + 1)) / o.scale.y
        plant(fixed, thigh, hip, knee, ankle, fixed[1], foot, [0.08 * d, 1, 0], true)
      }
    }
  }
  a.fitGround()
  return fixed
}

// Relax the folds left by the lifted knee, in the stretched pose. Keep
// the planted heel, toes and the contour under the palm at full relief.
function fairSeat(o, passes) {
  const {
    geometry,
    actor: { b },
  } = o
  const { position, joints, normal } = geometry.attributes
  const posed = position.clone()
  const p = new Vector3()
  const skinning = new Matrix4()
  const patch = new Map()
  const normals = new Map()
  for (let i = 0; i < joints.count; i++) {
    const bone = joints.getX(i)
    if (bone >= 3 && bone <= 12) continue
    const a = b[bone].elements,
      c = b[joints.getY(i)].elements
    const w = joints.getZ(i) / 255
    for (let j = 0; j < 16; j++) skinning.elements[j] = lerp(a[j], c[j], w)
    p.fromBufferAttribute(position, i).applyMatrix4(skinning)
    posed.setXYZ(i, p.x, p.y, p.z)
    if (p.z > 0.84 || bone === 15 || bone === 18) continue
    const weight =
      (bone === 1 || bone === 19 || bone === 22 ? 1 : 0) *
      (1 - smoothstep(p.y, 0.24, 0.435)) *
      (1 - smoothstep(p.z, 0.14, 0.327))
    normals.set(i, skinning.clone().invert())
    if (weight) patch.set(i, { weight, edges: new Set(), next: new Vector3() })
  }
  const index = geometry.index.array
  for (let i = 0; i < index.length; i += 3)
    for (let j = 0; j < 3; j++) {
      const node = patch.get(index[i + j])
      if (node) node.edges.add(index[i + ((j + 1) % 3)]).add(index[i + ((j + 2) % 3)])
    }
  for (let pass = 0; pass < passes; pass++) {
    for (const [i, { next, edges, weight }] of patch) {
      if (!edges.size) continue
      next.set(0, 0, 0)
      for (const j of edges) next.add(p.fromBufferAttribute(posed, j))
      next.divideScalar(edges.size).lerp(p.fromBufferAttribute(posed, i), 1 - 0.7 * weight)
    }
    for (const [i, { next, edges }] of patch) if (edges.size) posed.setXYZ(i, next.x, next.y, next.z)
  }
  const surface = new BufferGeometry().setIndex(geometry.index).setAttribute('position', posed)
  surface.computeVertexNormals()
  for (const [i, inverse] of normals) {
    if (patch.has(i)) {
      p.fromBufferAttribute(posed, i).applyMatrix4(inverse)
      position.setXYZ(i, p.x, p.y, p.z)
    }
    p.fromBufferAttribute(surface.attributes.normal, i).transformDirection(inverse)
    normal.setXYZ(i, p.x, p.y, p.z)
  }
}

export function orchardSeated(w, o) {
  sitter(w, o)
  const a = o.actor
  const { body, b } = a
  const { pelvis, arms, face } = body
  o.scale.setScalar(1.70608)
  o.rotation.set(0, yaw, 0, 'YXZ')
  o.position.set(X(1249) - 0.38, 0, Z(620) - 0.18)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
    block[2] = 0.184 * o.scale.x
  }
  const fixed = stretch(w, o)
  const waist = [0, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.109, z - 0.028]
  const right = palmTarget(
    arms[0],
    1.48,
    local(0.003, 0.368, 0.205),
    local(1, -0.37, -0.01),
    local(0, -1, -0.56)
  )
  const left = arms[1]
  // The spare hand in the seated rig was planted flat on the lawn.
  const axis = new Vector3(0.26, -0.172, 0.95).normalize()
  const origin = new Vector3(...left.wrist)
  left.knuckle = origin.clone().addScaledVector(axis, 0.083).toArray()
  const elbow = origin.clone().sub(axis).toArray()
  const inward = new Vector3(-1, 0, 0.18).cross(axis).normalize()
  const down = new Vector3(0, -1, 0).cross(axis).normalize()
  const palmRoll = Math.atan2(new Vector3().crossVectors(inward, down).dot(axis), inward.dot(down))
  // Palm pads sit 3 mm above the sampled knee on each level of detail.
  const rest = palmTarget(
    { ...left, elbow },
    palmRoll,
    [0.208, w.cpu ? 0.2865 : 0.2892, 0.357],
    [0.22, -0.064, 1],
    [0, -1, 0]
  )
  const poles = [local(-0.5, -1, 0.37), local(0.31, -0.42, -1)]
  const rolls = arms.map((arm, i) => [
    armRoll(arm, i ? 0.44 : 0.53),
    armRoll({ shoulder: arm.elbow, elbow: arm.wrist }, i ? 0.47 : 0.62),
  ])
  const visitor = new Vector3()
  const inverse = new Matrix4()
  function pose(actor, t, eye) {
    const s = t % period
    const look = pulse(s, 2.24, 2.56, 6.32, 6.84)
    const nod = pulse(s, 2.48, 3.85, 6.62, 7.96)
    const lift = pulse(s, 4.28, 5.93, 6.37, 8.52)
    const sigh = pulse(s, breathAt - 0.19, breathAt + 0.21, breathAt + 0.59, breathAt + 1.4)
    const away = pulse(s, 11.34, 11.62, 13.86, 14.53)
    const turn = pulse(s, 11.53, 13.28, 14.33, 16.71)
    const air = 0.52 * Math.sin((8 * Math.PI * s) / period) + 0.28 * lift - 0.42 * sigh
    b[31].elements[7] = air
    b[1].copy(fixed[1])
    for (let i = 19; i <= 24; i++) b[i].copy(fixed[i])
    pivot(b[2], b[1], waist, 0.192 + 0.027 * nod - 0.009 * air, -1.204 + 0.076 * turn, 0.046)
    b[15].copy(right)
    b[15].elements[13] += 0.054 * lift + 0.005 * air
    b[15].elements[14] += 0.023 * lift
    b[18].copy(rest)
    for (const [i, arm] of arms.entries()) {
      const { shoulder, elbow, wrist, id, finger, knuckle } = arm
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], poles[i], true)
      b[id].multiply(rolls[i][0])
      b[id + 1].multiply(rolls[i][1])
      pivot(b[finger], b[id + 2], knuckle, 0, i ? 0 : 0.071 * lift, 0)
    }

    const since = t - (actor.noticedAt ?? -20)
    const glance = pulse(since, 0.05, 0.3, 0.97, 1.76)
    const follow = pulse(since, 0.21, 0.75, 1.14, 2.21)
    const pitch = 0.37 * nod + 0.15 * turn + 0.01 * air
    const angle = 0.014 * nod + 0.32 * turn
    const roll = -0.026 * lift
    pivot(b[3], b[2], neck, 0.31 * pitch, angle, 0.95 * pitch + roll)
    let across = 0,
      above = 0
    if (eye && (glance || follow)) {
      inverse.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      across = clamp(Math.atan2(visitor.x, visitor.z), -0.8, 1)
      above = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.82, 0.61)
      pivot(
        b[3],
        b[2],
        neck,
        0.31 * pitch,
        angle + 0.3 * follow * across,
        0.95 * pitch + roll - 0.24 * follow * above
      )
    }
    const blink = (at) => pulse(s, at, at + 0.072, at + 0.114, at + 0.271)
    expression(
      b,
      face,
      Math.max(blink(2.4), blink(6.89), blink(11.54), blink(15.47)),
      lerp(-0.94 + 0.05 * look + 1.43 * away, across, glance),
      lerp(0.704 - 1.06 * look - 1.09 * away, above, glance),
      0.21 + 0.13 * lift + 0.054 * glance,
      0.14 + 0.17 * sigh,
      0.085 + 0.28 * sigh + 0.048 * air,
      0.08 + 0.11 * nod
    )
  }
  supportedPose(w, a, pose, [0, 0.36, -0.088])
  pose(a, 0)
  const { joints, normal } = o.geometry.attributes
  // Keep the hand-painted eyelid normals across the shoulder pass.
  const initial = normal.array.slice()
  fairShoulders(o, w.cpu ? 17 : 26, arms[0])
  for (let i = 0; i < joints.count; i++) {
    const joint = joints.getY(i)
    if (joint >= 4 && joint <= 8) normal.setXYZ(i, initial[i * 3], initial[i * 3 + 1], initial[i * 3 + 2])
  }
  fairSeat(o, w.cpu ? 13 : 22)
  a.fitGround()
  pose(a, 0)
  return o
}
