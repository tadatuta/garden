import { Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { portrait } from './portrait.js'
import { perchPortrait, portraitRig } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { settleSeat, paleSeat } from './blueSeat.js'
import { supportedPose } from './supportedPose.js'

export const bluePalePeriod = 20.6
export const bluePaleBreathAt = 15.27

const scale = 2.04
const rootYaw = -0.37
const headYaw = 0.79
const skin = 0xf0e6ce
const headAt = new Vector3(-9.14, 6.56, 33.15)
const pastProfile = new Vector3(-5.01, 6.37, 37.48)
const identity = new Matrix4()
const point = (p) => new Vector3(...p)
const bell = (x) => Math.exp(-x * x)

function finishPortrait(model, face) {
  const centre = point(face.origin)
  const p = new Vector3()
  const flax = color(0xb9aa81)
  const umber = color(0x71624a)
  const olive = color(0x868371)
  const rose = color(0x9b736f)
  const pigment = flax.clone()
  for (const [j, shape] of model.shapes.entries()) {
    const { position, color: tint, joints } = shape.attributes
    const hair = joints.getX(0) === face.slot && joints.getY(0) === 2
    const iris = [face.slot + 2, face.slot + 3].includes(joints.getX(0))
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).sub(centre).divideScalar(face.h)
      pigment.fromBufferAttribute(tint, i)
      if (hair) {
        const temple = bell((p.x + 0.57) / 0.25) * clamp((p.z + 0.15) * 2.1)
        const sweep = clamp((p.y + 0.45) * 0.81)
        p.x *= 1 + 0.045 * sweep + 0.034 * temple
        p.z *= 1 + 0.018 * sweep
        p.y -= 0.148 * temple + 0.1 * clamp(-p.x) * clamp(-p.y)
        pigment.lerp(umber, 0.11 + 0.28 * temple + 0.15 * clamp(-p.z))
        pigment.lerp(flax, 0.24 * sweep * clamp(p.z + 0.37))
      } else {
        const front = clamp((p.z - 0.12) * 2.55)
        const jaw = front * bell((p.y + 0.67) / 0.24)
        const brow = front * bell((Math.abs(p.x) - 0.3) / 0.22) * bell((p.y - 0.13) / 0.15)
        const bridge = front * bell(p.x / 0.12) * bell((p.y + 0.1) / 0.27)
        const mouth = front * bell(p.x / 0.23) * bell((p.y + 0.5) / 0.1)
        p.x *= 1 - 0.067 * jaw - 0.08 * mouth
        p.y -= 0.036 * jaw
        p.z += 0.027 * bridge - 0.02 * jaw + 0.009 * brow
        if (j === 0) {
          const cheek = front * bell((Math.abs(p.x) - 0.4) / 0.24) * bell((p.y + 0.23) / 0.27)
          pigment.lerp(olive, 0.22 * brow + 0.19 * cheek)
        } else if (!iris) {
          pigment.lerp(rose, 0.31 * mouth)
        }
        if (iris && pigment.b > pigment.r)
          pigment.setRGB(1.04 * pigment.r, 0.7 * pigment.g, 0.45 * pigment.b)
      }
      position.setXYZ(i, ...p.multiplyScalar(face.h).add(centre))
      tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    shape.computeVertexNormals()
  }
}

function palmFrame(at, along, back) {
  const across = new Vector3().crossVectors(along, back).normalize()
  const normal = new Vector3().crossVectors(across, along)
  return new Matrix4().makeBasis(across, along, normal).setPosition(at)
}

// The high forehead, little closed mouth and rightward gaze are visible in
// atlas 183/199. The skin of the fruit hides the seat, lowered hands and hanging feet.
export function bluePale(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 2, true, 'sit')
  const body = { ...reference.actor.body, arms: reference.actor.body.arms.map((arm) => ({ ...arm })) }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'Синий плод · светлое лицо у вишен')
  portrait(model, origin, 2, [0, 0, 0], { skin, wig: 0xa69571, size: 0.131, length: 1.55, sitter: true })
  const face = model.faces[0]
  face.voice = ['sigh', 4.8, 0.038, bluePalePeriod, 1.02]
  face.breathPeriod = bluePalePeriod
  face.breathAt = bluePaleBreathAt
  finishPortrait(model, face)
  perchPortrait(w, o, reference, model, body, { skin, margin: 0.21 })
  a.focusTarget = pastProfile

  const { b } = a
  const hips = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.118, origin[2] - 0.027]
  const centre = point(origin)
  for (const { d, thigh, hip, knee, ankle } of body.legs) {
    pivot(b[thigh], identity, hip, d < 0 ? 0.42 : 0.19, d < 0 ? -0.07 : -0.12)
    pivot(b[thigh + 1], b[thigh], knee, d < 0 ? 0.24 : 0.47)
    pivot(b[thigh + 2], b[thigh + 1], ankle, d < 0 ? -0.54 : -0.5)
  }

  const palms = [
    { at: [-0.241, 0.365, 0.248], along: [0.08, -0.12, 0.99], pole: [-0.84, -0.44, -0.31] },
    { at: [0.21, 0.315, 0.25], along: [-0.15, -0.09, 0.985], pole: [0.64, -0.62, -0.57] },
  ]
  const hands = body.arms.map((arm, i) => {
    const { d, elbow, wrist } = arm
    const flat = wrist[1] < 0.095
    const along = (flat ? new Vector3(0.26, -0.172, 0.95) : point(wrist).sub(point(elbow))).normalize()
    if (flat) arm.knuckle = point(wrist).addScaledVector(along, 0.076).toArray()
    const back = flat ? new Vector3(0, 1, 0) : new Vector3(d, 0, -0.18)
    back
      .addScaledVector(along, -back.dot(along))
      .normalize()
      .applyAxisAngle(along, flat ? -0.07 : -1.48)
    const bind = palmFrame(point(wrist), along, back).invert()
    const home = palms[i]
    const rest = palmFrame(point(home.at), point(home.along).normalize(), new Vector3(0, 1, 0)).multiply(
      bind
    )
    return { arm, rest, pole: home.pole }
  })

  const worldHead = new Matrix4()
  const inverse = new Matrix4()
  const target = new Vector3()
  const blink = (phase, at) => pulse(phase, at, at + 0.074, at + 0.121, at + 0.296)

  a.update = (actor, t, eye) => {
    const phase = t % bluePalePeriod
    const eyesLead = pulse(phase, 1.53, 2.16, 5.67, 7.38)
    const follow = pulse(phase, 1.88, 2.83, 5.86, 7.58)
    const settle = pulse(phase, 8.5, 9.44, 11.81, 13.12)
    const exhale = pulse(
      phase,
      bluePaleBreathAt - 0.23,
      bluePaleBreathAt + 0.16,
      bluePaleBreathAt + 0.46,
      bluePaleBreathAt + 1.19
    )
    const breath = 0.3 * Math.sin((3 * TAU * phase) / bluePalePeriod) - 0.34 * exhale
    const noticed = eye ? t - (actor.noticedAt ?? -50) : -1
    const notice = pulse(noticed, 0.08, 0.3, 1.02, 1.92)
    const turn = pulse(noticed, 0.26, 0.66, 1.26, 2.12)
    if (turn) target.copy(eye).applyMatrix4(inverse.copy(o.matrixWorld).invert()).sub(centre)
    const toward = turn ? clamp(Math.atan2(target.x, target.z) - headYaw, -0.24, 0.2) : 0
    const lift = turn ? clamp(-Math.atan2(target.y, Math.hypot(target.x, target.z)), -0.16, 0.14) : 0

    pivot(b[2], identity, hips, 0.045 + 0.017 * breath + 0.021 * settle, 0.048 + 0.019 * follow, 0.022)
    pivot(
      b[3],
      b[2],
      neck,
      0.04 + 0.045 * settle - 0.019 * follow + 0.62 * lift * turn,
      headYaw + 0.071 * follow - 0.042 * settle + toward * turn,
      0.049 + 0.028 * follow - 0.021 * settle
    )
    for (const { arm, rest, pole } of hands) {
      b[arm.id + 2].copy(rest)
      b[arm.finger].copy(rest)
      plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], rest, pole)
    }

    worldHead.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame)
    target.copy(pastProfile)
    target.x += 0.69 * eyesLead
    target.y -= 0.2 * settle
    if (notice) target.lerp(eye, 0.86 * notice)
    target.applyMatrix4(inverse.copy(worldHead).invert())
    const lookX = clamp(0.13 + (1.57 * target.x) / Math.max(0.18, target.z), -0.86, 0.87)
    const lookY = clamp((1.46 * target.y) / Math.max(0.18, target.z), -0.79, 0.79)
    const lids = Math.max(
      blink(phase, 0.64),
      blink(phase, 4.28),
      blink(phase, 8.18),
      0.7 * blink(phase, 8.51),
      blink(phase, 12.28),
      blink(phase, 15.79),
      blink(phase, 18.91)
    )
    actor.fixation = (0.63 + 0.16 * eyesLead) * (1 - notice)
    b[31].elements[7] = breath
    expression(
      b,
      face,
      lids,
      lookX,
      lookY,
      0.042 + 0.11 * eyesLead,
      -0.085,
      0.008 + 0.14 * exhale,
      0.215,
      0.04
    )
  }

  o.scale.setScalar(scale)
  o.rotation.set(0, rootYaw, 0, 'YXZ')
  a.update(a, 0)
  o.position
    .copy(headAt)
    .sub(centre.clone().applyMatrix4(b[3]).multiplyScalar(scale).applyQuaternion(o.quaternion))
  o.updateWorldMatrix(true, false)
  supportedPose(w, a, () => {})
  a.update(a, 0)
  settleSeat(o, paleSeat)
  return a
}
