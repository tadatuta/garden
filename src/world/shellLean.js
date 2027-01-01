import { shoulderTurn } from './shoulderTurn.js'
import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { fairShoulders } from './fairShoulders.js'
import { Euler, Matrix4, Raycaster, Vector3 } from 'three'
import { clamp, TAU } from '../paint.js'
import { actorAt, expression, eyes, plant } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { bind, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const scale = 2.95,
  yaw = 1.89,
  skin = 0xe8d2ae,
  period = 16.2,
  breathAt = 6.82,
  lipWorld = new Vector3(-23.03, 3.78, 42.28),
  identity = new Matrix4()

function handFrame(wrist, along, normal) {
  const across = new Vector3().crossVectors(along, normal).normalize()
  return new Matrix4()
    .makeBasis(across, along, new Vector3().crossVectors(across, along))
    .setPosition(wrist)
}

// The palm follows the curve of the pink plate, with the fingers running
// downward across the seam. Lift the wrist so the pads carry the load.
function bracingHand(w, model, arm, shell) {
  const ray = new Raycaster(),
    centre = new Vector3(-23.007, 2.563, 42.4),
    normal = new Vector3(-0.288, -0.032, 0.957).normalize(),
    depth = new Vector3(0, 0, -1)
  if (shell) {
    shell.updateWorldMatrix(true, false)
    ray.set(centre.clone().setZ(46), depth)
    const hit = ray.intersectObject(shell)[0]
    if (hit) centre.copy(hit.point)
  }
  const forward = new Vector3(0.78, -0.58, 0).projectOnPlane(normal).normalize(),
    across = new Vector3().crossVectors(forward, normal),
    outward = normal,
    wrist = centre.clone().addScaledVector(outward, 0.108),
    target = handFrame(wrist, forward, outward)
  const along = new Vector3(...arm.wrist).sub(new Vector3(...arm.elbow)).normalize()
  const dorsal = new Vector3(-1, 0, -0.18).projectOnPlane(along).normalize()
  const rest = handFrame(new Vector3(...arm.wrist), along, dorsal)
  const first = model.shapes.length
  const contact = (x, y) => {
    const p = centre
      .clone()
      .addScaledVector(across, scale * x)
      .addScaledVector(forward, scale * y)
    if (shell) {
      ray.set(p.clone().addScaledVector(outward, 0.35), outward.clone().negate())
      const hit = ray.intersectObject(shell)[0]
      if (hit) return hit.point.sub(p).dot(outward) / scale - 0.108 / scale
    }
    return -0.108 / scale - 0.31 * (x * x + y * y)
  }

  // Sample the actual plate at the knuckles and finger pads, then let
  // their rounded sections follow the concavity at the edge of the palm.
  const saddle = contact(0, 0.071)
  const palm = [
    [0, -0.021, 0.001, 0.021, 0.018],
    [0, 0, 0, 0.025, 0.021],
    [0.001, 0.025, -0.003, 0.03, 0.021],
    [0, 0.045, saddle + 0.023, 0.036, 0.02],
    [0.001, 0.071, saddle + 0.019, 0.039, 0.017],
    [0.002, 0.087, saddle + 0.022, 0.036, 0.014],
    [0.001, 0.098, saddle + 0.021, 0.0315, 0.012],
    [0.002, 0.107, saddle + 0.021, 0.017, 0.007],
  ]
  sweep(model, palm, skin, w.cpu ? 14 : 18, [0, 0, 1])
  nativePalm(model.shapes[first], casting(model), w.cpu ? 14 : 18, arm.d)
  const lengths = [0.078, 0.085, 0.08, 0.063]
  for (let i = 0; i < lengths.length; i++) {
    const x = (i - 1.57) * 0.0187
    const start = 0.091 - 0.0043 * (i - 1.2) ** 2
    const pathX = (t) => x * (1 + 0.21 * t) - 0.0044 * t * t
    const pathY = (t) => start + lengths[i] * t
    const pad = contact(pathX(0.89), pathY(0.89))
    const knuckle = contact(x, start)
    digit(
      model,
      (t) => [
        pathX(t),
        pathY(t),
        knuckle * (1 - t) + pad * t + 0.013 * (1 - t) + 0.0047 + 0.006 * Math.sin(Math.PI * t),
      ],
      0.0108 - 0.00068 * i,
      skin,
      [0, 0, 1],
      0.86,
      1,
      i + 1
    )
  }
  const thumb = (t) => [-0.023 - 0.043 * Math.sin(1.12 * t), 0.037 + 0.073 * t]
  const thumbPad = contact(...thumb(0.89))
  const thumbPoint = (t) => [
    ...thumb(t),
    (saddle + 0.026) * (1 - t) + (thumbPad + 0.009) * t + 0.004 * Math.sin(Math.PI * t),
  ]
  sweep(
    model,
    [
      [0, 0.017, 0.013],
      [0.22, 0.017, 0.014],
      [0.43, 0.012, 0.01],
    ].map(([t, r, h]) => [...thumbPoint(t), r, h]),
    skin,
    12,
    [0, 0, 1]
  )
  digit(model, (t) => thumbPoint(0.31 + 0.69 * t), 0.013, skin, [0, 0, 1], 0.86, 1, 0)
  arm.knuckle = new Vector3(0, 0.089, saddle + 0.02).applyMatrix4(rest).toArray()
  for (const g of model.shapes.slice(first)) {
    g.applyMatrix4(rest)
    bind(g, arm.id + 2)
  }
  return { target, rest: rest.invert() }
}

export function shellLean(w, o, shell) {
  const a = o.actor
  const reference = portraitRig(w, a, 0, false)
  const body = {
    ...reference.actor.body,
    arms: reference.actor.body.arms.map((arm) => ({ ...arm })),
  }
  const [brace, far] = body.arms
  const turnShoulder = shoulderTurn(brace)
  const b = a.b
  const { origin } = body.face
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.136, origin[2] - 0.025]
  const model = new Model(w, a.u, a.v, 'Розовая скорлупа · человек над проломом')
  portrait(model, origin, 0, [0, 0, 0], {
    size: 0.128,
    length: 0.66,
    wig: 0x95774f,
    skin,
    sitter: true,
  })
  model.wash(model.shapes[0], [589, 881, 16.5, 23.8], 0.052)
  const face = model.faces[0]
  Object.assign(face, {
    voice: ['sigh', 4.7, 0.058, period, 1.03],
    breathPeriod: period,
    breathAt,
  })

  const support = bracingHand(w, model, brace, shell)
  replacePortrait(w, o, model, body, {
    reference,
    arm: brace,
    skin,
    margin: 0.37,
  })
  o.rotation.set(0, yaw, 0, 'YXZ')
  o.scale.setScalar(scale)

  const lip = new Vector3(0, -0.49, 0.73).multiplyScalar(face.h).applyMatrix4(face.frame)
  const p = new Vector3(),
    q = new Vector3(),
    target = new Vector3(),
    visitorRay = new Vector3(),
    inverse = new Matrix4(),
    head = new Matrix4(),
    relative = new Matrix4(),
    angle = new Euler(0, 0, 0, 'YXZ'),
    headAngle = new Euler(0, 0, 0, 'YXZ'),
    farHand = new Matrix4()
  const headTilt = 0.744,
    headTurn = -0.074,
    headRoll = -0.111,
    foot = body.legs.map(() => new Matrix4()),
    ankles = [
      [-24.84, 43.02],
      [-24.5, 42.25],
    ]
  const { position, joints } = o.geometry.attributes
  const soles = foot.map((_, i) => {
    const id = body.legs[i].thigh + 2
    const vertices = []
    for (let j = 0; j < position.count; j++) {
      if (joints.getX(j) === id && position.getY(j) < 0.07) vertices.push(j)
    }
    return vertices
  })
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const defaultLook = new Vector3(-22.63, 3.53, 41.94)
  a.focusTarget = () => actorAt(w, 617, 942) ?? defaultLook

  function alignHead(pitch, turn, roll) {
    head.makeRotationFromEuler(headAngle.set(pitch, turn, roll))
    angle.setFromRotationMatrix(relative.copy(b[2]).invert().multiply(head), 'YXZ')
    pivot(b[3], b[2], neck, angle.x, angle.y, angle.z)
  }

  function chest(load, inhaled, approach) {
    pivot(
      b[1],
      identity,
      pelvis,
      0.485 + 0.018 * load,
      -0.058,
      -0.022 - 0.006 * load,
      -0.006 * load,
      -0.005 * load,
      0.005 * load
    )
    pivot(
      b[2],
      b[1],
      pelvis,
      0.573 + 0.011 * approach - 0.012 * inhaled,
      0.004 - 0.013 * load,
      0.078 - 0.009 * approach,
      0,
      0.005 * inhaled
    )
    // Weight goes toward the planted palm, opening a little room for the
    // other shoulder above the curved plate.
    b[2].elements[12] -= 0.017 * load
    b[2].elements[14] -= 0.006 * load
  }

  chest(0, 0, 0)
  alignHead(headTilt, headTurn, headRoll)
  o.position.set(0, 0, 0)
  o.updateWorldMatrix(true, false)
  o.position.copy(lipWorld).sub(p.copy(lip).applyMatrix4(b[3]).applyMatrix4(o.matrixWorld))
  o.updateWorldMatrix(true, false)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = (ankles[0][0] + ankles[1][0]) * 0.5 + 0.13
    block[1] = (ankles[0][1] + ankles[1][1]) * 0.5
    block[2] = 0.52
  }

  function fitGround() {
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    for (const [i, { d, ankle }] of body.legs.entries()) {
      const [x, z] = ankles[i]
      p.set(x, ground(x, z), z).applyMatrix4(inverse)
      const toeYaw = d < 0 ? 0.106 : -0.249
      const ahead = q.set(Math.sin(yaw + toeYaw), 0, Math.cos(yaw + toeYaw))
      const pitch = Math.atan2(
        ground(x - 0.12 * ahead.x, z - 0.12 * ahead.z) - ground(x + 0.12 * ahead.x, z + 0.12 * ahead.z),
        0.24
      )
      const roll = Math.atan2(
        ground(x + 0.095 * ahead.z, z - 0.095 * ahead.x) -
          ground(x - 0.095 * ahead.z, z + 0.095 * ahead.x),
        0.19
      )
      const matrix = foot[i]
      pivot(matrix, identity, ankle, pitch, toeYaw, roll, p.x - ankle[0], 0, p.z - ankle[2])
      let gap = Infinity
      for (const j of soles[i]) {
        p.fromBufferAttribute(position, j).applyMatrix4(matrix).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - ground(p.x, p.z))
      }
      matrix.elements[13] += (0.002 - gap) / scale
    }
  }

  const bracePole = [-0.593, -0.801, -0.077]
  const farPole = [0.61, 0.245, -0.701]
  const kneePoles = [
    [-0.06, 0, 1],
    [0.17, 0, 1],
  ]
  const farWrist = [-24.43, 2.511, 41.837]
  function pose(actor, t, visitor) {
    const time = t % period
    const listen = pulse(time, 1.44, 2.32, 4.4, 5.63)
    const approach = pulse(time, 5.64, 6.51, 7.11, 8.49)
    const load = pulse(time, 9.19, 10.71, 11.89, 13.57)
    const out = pulse(time, 6.6, 6.91, 7.11, 7.73)
    const inhale =
      0.44 * Math.sin((3 * TAU * time) / period) + 0.31 * pulse(time, 5.21, 5.91, 6.32, 6.82) - 0.33 * out
    b[31].elements[7] = inhale
    chest(load, inhale, approach)

    const noticed = visitor && actor.noticedAt != null ? t - actor.noticedAt : -1
    const eyeLead = pulse(noticed, 0.021, 0.23, 1.22, 1.88)
    const turn = pulse(noticed, 0.16, 0.49, 1.34, 2.02)
    const partner = a.focusTarget()
    if (partner.isVector3) target.copy(partner)
    else eyes(partner, target)
    inverse.copy(o.matrixWorld).invert()
    target.applyMatrix4(inverse).sub(p.fromArray(origin).applyMatrix4(b[2]))
    const gazeYaw = clamp(Math.atan2(target.x, target.z) - headTurn, -0.46, 0.42)
    const gazePitch = clamp(-Math.atan2(target.y, Math.hypot(target.x, target.z)) - headTilt, -0.45, 0.36)
    let glanceYaw = 0
    let glancePitch = 0
    if (eyeLead || turn) {
      visitorRay.copy(visitor).applyMatrix4(inverse).sub(p)
      glanceYaw = clamp(Math.atan2(visitorRay.x, visitorRay.z) - headTurn, -0.67, 0.48)
      glancePitch = clamp(
        -Math.atan2(visitorRay.y, Math.hypot(visitorRay.x, visitorRay.z)) - headTilt,
        -0.76,
        0.31
      )
    }
    alignHead(
      headTilt + 0.021 * approach + 0.055 * listen * gazePitch + 0.23 * turn * glancePitch,
      headTurn + 0.093 * listen * gazeYaw + 0.22 * turn * glanceYaw,
      headRoll + 0.028 * listen - 0.045 * turn
    )
    const blinkAt = (at) => pulse(time, at, at + 0.079, at + 0.128, at + 0.281)
    expression(
      b,
      face,
      Math.max(blinkAt(2.41), blinkAt(5.07), blinkAt(7.41), 0.78 * blinkAt(7.76), blinkAt(13.13)),
      clamp(1.32 * gazeYaw * (0.87 + 0.13 * listen) * (1 - eyeLead) + 1.21 * glanceYaw * eyeLead, -1, 1),
      clamp(-1.24 * gazePitch * (1 - eyeLead) - 1.08 * glancePitch * eyeLead, -1, 1),
      0.1 + 0.19 * listen + 0.2 * eyeLead,
      0.054 + 0.13 * listen,
      0.23 + 0.45 * out + 0.08 * approach,
      0.104 + 0.15 * approach,
      -0.064 + 0.13 * listen
    )
    actor.fixation = (0.73 + 0.19 * listen) * (1 - eyeLead)

    // Settle into the hand by bending the elbow, while the pads stay put.
    b[brace.id + 2]
      .multiplyMatrices(inverse, support.target)
      .scale(p.setScalar(scale))
      .multiply(support.rest)
    bracePole[0] = -0.593 - 0.042 * load
    plant(b, brace.id, brace.shoulder, brace.elbow, brace.wrist, b[2], b[brace.id + 2], bracePole)
    b[brace.id].multiply(turnShoulder(-0.038 * load))
    b[brace.finger].copy(b[brace.id + 2])

    // The partly hidden hand lifts a little on the exhale.
    p.set(
      farWrist[0] + 0.025 * approach,
      farWrist[1] + 0.055 * out,
      farWrist[2] + 0.031 * out
    ).applyMatrix4(inverse)
    pivot(
      farHand,
      identity,
      far.wrist,
      -0.77 - 0.18 * out,
      -0.77,
      -0.69,
      p.x - far.wrist[0],
      p.y - far.wrist[1],
      p.z - far.wrist[2]
    )
    b[far.id + 2].copy(farHand)
    plant(b, far.id, far.shoulder, far.elbow, far.wrist, b[2], farHand, farPole)
    pivot(b[far.finger], farHand, far.knuckle, 0.077 * out, 0, 0.058 * listen)
    for (const [i, { thigh, hip, knee, ankle }] of body.legs.entries()) {
      b[thigh + 2].copy(foot[i])
      plant(b, thigh, hip, knee, ankle, b[1], foot[i], kneePoles[i])
    }
  }

  a.fitGround = fitGround
  a.update = pose
  fitGround()
  pose(a, 0)
  fairShoulders(o, 16, null, 'axilla')
  supportedPose(w, a, () => {})
  return o
}
