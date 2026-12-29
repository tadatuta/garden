import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { clamp, color } from '../../paint.js'
import { bind, pulse } from '../rig.js'
import { placeParts, rings } from '../sculpt.js'

export default {
  feminine: true,
  name: 'Притихшая белошвейка',
  build: [0.46, -0.32, -0.73, -0.18],
  face: [-0.61, -0.47, 0.22, 0.59, -0.36, -0.58, -0.81, 0.43],
  tones: [-0.82, -0.37, -0.87, 0.53, 0.13],
  look: 0.19,
  pitch: -0.16,
  brace: 0.29,
  voice: 'sigh',
  rate: 0.86,
  breath: 5.16,
}

const smooth = MathUtils.smoothstep
const wash = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)

function felt(w, { body: { face }, k }) {
  const form = new Forms()
  const sides = w.cpu ? 48 : 94
  // Rise from beneath the brim, around its edge, then over the low crown.
  // The leading half of the brim falls over the eyes.
  const brim = [
    [0.51, 0.494],
    [0.67, 0.499],
    [0.8, 0.449],
    [0.96, 0.363],
    [1.04, 0.326],
    [1.065, 0.34],
    [1.048, 0.37],
    [0.981, 0.402],
    [0.864, 0.455],
    [0.746, 0.515],
  ]
  const crownRows = w.cpu ? 18 : 32
  const dark = color(0x222018)
  const nap = color(0x41372b)
  const ash = color(0xd2cab5)
  const olive = color(0x97886a)
  const dye = dark.clone()
  const hat = rings(
    form,
    brim.length + crownRows,
    sides,
    (row, angle) => {
      const front = Math.cos(angle)
      const near = Math.sin(angle)
      const ripple = 0.047 * Math.sin(angle * 3 - 0.6) + 0.019 * Math.cos(angle * 7 + 0.4)
      if (row < brim.length) {
        const [r, y] = brim[row]
        return [
          (0.93 + ripple) * r * near - 0.027,
          y - r * r * (0.32 * Math.max(0, front) ** 2 + 0.081 * near + 0.62 * ripple),
          (1.14 + 0.16 * Math.max(0, front) + ripple) * r * front - 0.075,
        ]
      }
      const t = (row - brim.length) / (crownRows - 1)
      const arc = (Math.PI / 2) * t
      const r = Math.max(0.001, Math.cos(arc)) * (1 + 0.16 * Math.sin(arc))
      const crease = 0.083 * Math.sin(2 * arc) * Math.sin(2 * angle + 0.67)
      return [
        (0.719 + ripple + crease) * r * near - 0.027 - 0.086 * t,
        0.515 + 0.594 * Math.sin(arc) ** 0.74 - 0.06 * near * r - 0.063 * front * r + crease,
        (0.914 + ripple) * r * front - 0.075 - 0.062 * t,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const fuzz = 0.11 * Math.sin(89 * x + 61 * y) + 0.08 * Math.cos(57 * z - 22 * x)
      const turn = smooth(x, 0.17, 0.69)
      const frontFleck = wash(z - 0.31 + 0.28 * (y - 0.68), y - 0.68, 0.113, 0.073)
      const rearFleck = wash(z + 0.44 - 0.18 * (y - 0.74), y - 0.74, 0.091, 0.058)
      const edge = row === 5 || row === 6 ? 0.12 : 0
      return dye
        .copy(dark)
        .lerp(nap, clamp(0.2 + 0.17 * y + edge + fuzz))
        .lerp(ash, turn * frontFleck * (0.98 + 0.35 * fuzz))
        .lerp(olive, turn * rearFleck * (0.76 + 0.31 * fuzz))
    }
  )
  bind(hat, face.slot)
  const art = new BufferAttribute(new Float32Array(3 * hat.attributes.position.count), 3)
  const position = hat.attributes.position
  for (let i = 0; i < art.count; i++)
    art.setXYZ(i, 0.12 * position.getX(i), 0.12 * position.getZ(i), -0.38)
  hat.setAttribute('art', art)
  placeParts(form, 0, face.origin, face.angles, [face.h * (k % 2 ? 1.014 : 0.975), face.h, face.h])
  return hat
}

function underpaint(w, o, { b, body }) {
  const skin = o.geometry.clone()
  const { position, joints, color: pigment } = skin.attributes
  const soot = color(0x252421)
  const brown = color(0x503b2c)
  const nape = color(0x9c8a68)
  const cheek = color(0x75613f)
  const ink = soot.clone()
  const point = new Vector3()
  const centre = new Vector3(...body.face.origin)
  const { theta, pelvis } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)

  // The wig and upper neck use the same pair of joints. Remove only the
  // disconnected meshes entirely held by that pair, leaving the neck closed.
  const indices = skin.index.array
  const component = Int32Array.from({ length: position.count }, (_, i) => i)
  function root(i) {
    while (component[i] !== i) {
      component[i] = component[component[i]]
      i = component[i]
    }
    return i
  }
  for (let i = 0; i < indices.length; i += 3) {
    const first = root(indices[i])
    component[root(indices[i + 1])] = first
    component[root(indices[i + 2])] = first
  }
  const headToChest = (i) => joints.getX(i) === 3 && joints.getY(i) === 2
  const skinIsland = new Uint8Array(position.count)
  for (let i = 0; i < position.count; i++) if (!headToChest(i)) skinIsland[root(i)] = 1
  const hair = (i) => !skinIsland[root(i)]
  const triangles = []
  for (let i = 0; i < indices.length; i += 3) {
    if (!hair(indices[i])) triangles.push(indices[i], indices[i + 1], indices[i + 2])
  }
  skin.setIndex(triangles)

  for (let i = 0; i < position.count; i++) {
    if (hair(i)) continue
    const joint = joints.getX(i)
    const upperNeck = headToChest(i)
    point.fromBufferAttribute(position, i)
    ink.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12 && !upperNeck) {
      const { x, y, z } = point.applyMatrix4(b[29])
      const front = smooth(z, 0.24, 0.71)
      const above = smooth(y, -0.25, 0.41)
      const reflected = smooth(x, 0.18, 0.61) * (1 - front)
      const jaw = wash(z - 0.17 + 0.3 * y, y + 0.45, 0.37, 0.28)
      const browShade = 0.42 * front * above
      const fleck = wash(x - 0.29, y + 0.29, 0.17, 0.09) * front
      const scumble = 0.81 + 0.12 * Math.sin(22 * y + 6 * z + 2 * x) + 0.07 * Math.sin(49 * z - 11 * y)
      const eye = joint >= 4 && joint <= 6
      ink
        .lerp(brown, eye ? 0.95 : 0.74)
        .lerp(soot, 0.47 + browShade)
        .lerp(cheek, (eye ? 0.04 : 0.29) * reflected * jaw + 0.18 * fleck)
        .multiplyScalar((1 - browShade) * scumble)
    } else {
      const { x, y, z } = point
      const along = (y - pelvis) * c + z * s - x * body.dip
      const back = (y - pelvis) * s - z * c - x * Math.sin(body.yaw)
      const neck = upperNeck || (joint === 2 && joints.getY(i) === 3)
      const contour = smooth(back, 0.004, 0.064) * smooth(x, -0.023, 0.071)
      const nuchal = wash(x - 0.051 + (along - 0.627) * 0.28, along - 0.63, 0.045, 0.087)
      const scapula = wash(x - 0.113 + 0.25 * (along - 0.448), along - 0.455, 0.057, 0.066)
      const lit = (joint <= 2 ? 0.88 * nuchal + 0.24 * scapula : 0) * contour
      const fingers = (joint === 18 || joint === 26 ? 0.22 : 0) * smooth(x, 0.116, 0.243)
      const scumble = 0.82 + 0.14 * Math.sin(73 * along + 21 * x) + 0.08 * Math.cos(118 * z - 12 * x)
      ink
        .lerp(soot, 0.85)
        .lerp(brown, 0.15 + fingers)
        .lerp(nape, lit * scumble)
        .multiplyScalar(scumble)
      if (neck) {
        // Turn the last ring into the skull to close the nape when the
        // head lifts. The trapezius and lower neck keep their own weights.
        const upper = smooth(along, 0.637, 0.719)
        point.lerp(centre, 0.38 * upper)
        joints.setZ(i, Math.round(MathUtils.lerp(joints.getZ(i), upperNeck ? 0 : 255, upper)))
        position.setXYZ(i, point.x, point.y, point.z)
      }
    }
    pigment.setXYZ(i, ink.r, ink.g, ink.b)
  }

  const hat = felt(w, o.actor)
  o.geometry = mergeGeometries([skin, hat])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  skin.dispose()
  hat.dispose()
}

export function brim(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, exhale] = character.cue
  const call = ahead?.character?.cue[1] ?? 14.31
  a.restBend = -0.16
  a.restPitch = -0.48
  a.restYaw = -0.075
  a.restTilt = -0.039
  a.pitch = 0.13
  a.yaw = 0.21
  a.focusTarget = ahead
  underpaint(w, o, a)

  let draw = 0
  let ease = 0
  const cue = {}
  a.study = (t) => {
    const phase = MathUtils.euclideanModulo(t, period)
    const air = pulse(phase, exhale - 1.35, exhale - 0.55, exhale - 0.28, exhale + 0.22)
    const hold = pulse(phase, exhale - 0.76, exhale - 0.22, exhale + 0.32, exhale + 1.1)
    const breathOut = pulse(phase, exhale, exhale + 0.35, exhale + 0.93, exhale + 1.79)
    const listen = pulse(phase, call + 0.12, call + 0.64, call + 1.13, call + 2.14)
    ease = pulse(phase, exhale + 1.12, exhale + 1.64, exhale + 2.25, exhale + 3.3)
    draw = 0.78 * hold + 0.21 * breathOut + 0.34 * listen
    cue.fix = ahead ? 0.38 * listen + 0.18 * air : 0
    cue.yaw = 0.09 * listen - 0.057 * hold
    cue.pitch = -0.079 * air + 0.082 * breathOut
    cue.tilt = -0.043 * hold + 0.047 * listen
    cue.incline = -0.021 * air + 0.039 * breathOut
    cue.brow = 0.2 * air - 0.26 * hold + 0.16 * listen
    cue.squint = 0.23 * hold + 0.09 * breathOut
    cue.blink = 0.57 * pulse(phase, exhale + 0.12, exhale + 0.56, exhale + 0.62, exhale + 1.11)
    cue.smile = -0.19 * hold - 0.1 * breathOut
    cue.breath = 0.36 * air - 0.37 * breathOut
    cue.part = 0.11 * air
    cue.leftCurl = 0.092 * hold - 0.091 * ease
    cue.rightCurl = 0.203 * hold - 0.125 * ease
    return cue
  }

  // In the dark gap under the brim one forearm draws in towards the ribs.
  // Keep the other wrist down by the far hip when the shoulders contract.
  a.elbowDirection = { '-1': [-0.47, -0.86, -0.14], 1: [0.39, -0.91, -0.47] }
  const straight = body.arms.map(({ knuckle, wrist }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const axis = new Vector3()
  const seat = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  a.carry = (side, wrist, target) => {
    const near = side > 0
    if (near) {
      seat.set(0.237 - 0.024 * draw, 0.823 + 0.123 * draw, 0.399 + 0.038 * draw)
      axis.set(-0.4 - 0.18 * draw, -0.88 + 0.39 * draw, 0.23 + 0.23 * draw)
    } else {
      seat.set(-0.247 - 0.018 * ease, 0.588 + 0.033 * draw, 0.204 - 0.026 * ease)
      axis.set(0.07, -0.96, -0.22 + 0.27 * ease)
    }
    axis.normalize()
    turn.setFromUnitVectors(straight[Number(near)], axis)
    turn.premultiply(roll.setFromAxisAngle(axis, near ? 0.47 + 0.43 * draw : -0.26))
    seat.sub(axis.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }
}
