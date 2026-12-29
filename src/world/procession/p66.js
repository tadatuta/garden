import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { Forms } from '../../forms.js'
import { clamp, color, fb } from '../../paint.js'
import { eyes } from '../acting.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'
import { setHair } from './portrait.js'

const period = 21.8
const exhale = 13.04

export default {
  feminine: true,
  name: 'Понурая мельничиха',
  build: [0.29, -0.38, 0.31, -0.41],
  face: [0.17, -0.49, 0.46, 0.32, -0.54, 0.68, -0.39, -0.35],
  tones: [-0.89, -0.38, -0.93, 0.34, -0.46],
  look: -0.25,
  pitch: -0.31,
  brace: 0.48,
  voice: 'sigh',
  rate: 0.94,
  breath: period / 5,
  cue: exhale,
}

const smooth = MathUtils.smoothstep
const wash = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const umber = color(0x30291d)
const olive = color(0x6a5938)
const ochre = color(0xc8aa4b)
const light = color(0xffe792)
const soot = color(0x241f1a)
const capDye = color(0x40352a)

function cap(w, { body: { face }, b }) {
  const form = new Forms()
  const rows = w.cpu ? 17 : 28
  const sides = w.cpu ? 42 : 72
  const ridge = []
  const dye = soot.clone()
  const cloth = rings(
    form,
    rows + 2,
    sides,
    (row, angle) => {
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const t = Math.max(0, row - 1) / rows
      // Turn the dark rim under at the temples, with more slack over the nape.
      const fold = 6 * angle + 2.8 * t + 0.56 * Math.sin(3 * angle - 5 * t)
      const hem =
        0.12 +
        0.27 * Math.max(0, front) +
        0.32 * Math.min(0, front) +
        0.052 * side +
        0.014 * Math.sin(fold)
      const arc = (1 - t) * Math.acos((hem - 0.18) / 1.02)
      const turn = angle + 0.13 * t * side
      const cuff = row === 1 ? 0.039 : row === 2 ? 0.022 : 0
      const pleat =
        cuff +
        (Math.sin(fold) + 0.25 * Math.sin(2 * fold - 0.4)) * (0.019 + 0.032 * Math.sin(Math.PI * t))
      ridge.push((0.5 + 0.5 * Math.sin(fold + 0.62)) * Math.sin(arc))
      const cloth = Math.sin(arc) * (row ? 1 + pleat : 0.75)
      return [
        0.742 * cloth * Math.sin(turn) - 0.12 * t,
        0.18 +
          1.02 * Math.cos(arc) -
          (row ? 0 : 0.024) +
          0.046 * side * Math.sin(Math.PI * t) +
          0.06 * t * t,
        -0.066 + 0.908 * cloth * Math.cos(turn) + 0.04 * t,
      ]
    },
    (x, y, z, i) => {
      const seam = i < sides ? -0.17 : i < sides * 3 ? 0.21 : 0
      const glint = wash(x - 0.53, y - 0.4 - 0.2 * z, 0.22, 0.1) * smooth(z, 0.1, 0.56)
      const grain = fb(19 * y - 5 * x, 13 * x + 9 * z)
      return dye
        .copy(soot)
        .lerp(capDye, clamp(0.17 + 0.42 * ridge[i] + seam + 0.16 * grain))
        .lerp(olive, glint * (0.13 + 0.17 * ridge[i]))
        .multiplyScalar(0.9 + 0.16 * grain + 0.08 * ridge[i])
    }
  )
  bind(cloth, face.slot)
  cloth.setAttribute('art', new BufferAttribute(new Float32Array(3 * cloth.attributes.position.count), 3))
  return cloth.applyMatrix4(b[28])
}

function paintPortrait(w, actor) {
  const { o, b, body } = actor
  const g = o.geometry.clone()
  const { position, joints, normal, color: pigment } = g.attributes
  let eyesSeen = false
  const local = new Vector3()
  const ink = umber.clone()
  const direction = new Vector3()
  const fire = new Vector3(0.57, 0.33, 0.75).normalize()
  const { theta, pelvis, face, dip, yaw } = body
  const spineY = Math.cos(theta)
  const spineZ = Math.sin(theta)
  const crown = new Vector3(...face.origin)
  // The female cage already carries the lower curve of the chest.
  const chestLift = body.feminine ? 0.004 : 0.019
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const other = joints.getY(i)
    // The nape and the old hair share the head/chest joint pair.
    eyesSeen ||= joint === 4
    if (eyesSeen && joint === 3 && other === 2) continue
    const neck = (joint === 2 && other === 3) || (joint === 3 && other === 2)
    local.fromBufferAttribute(position, i)
    ink.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12 && !neck) {
      const { x, y, z } = local.applyMatrix4(b[29])
      // Break the reflection at the orbit and continue it in a finer
      // stroke on the nose and cheek, on the side seen across the deck.
      const side = Math.abs(x)
      // The long-haired template recesses both ears for the locks.
      // Restore the helix below the raised rim of the cap.
      if (body.feminine && eyesSeen && joint === 3 && side > 0.45 && z < 0.15) {
        local.x += Math.sign(x) * 0.065
        local.z += 0.018
      }
      const front = smooth(z, 0.19, 0.68)
      const edge = front * smooth(x, -0.08, 0.22)
      const temple = wash(x - 0.337 + 0.18 * y, y - 0.28, 0.143, 0.35)
      const cheek = wash(side - 0.381, y + 0.146 - 0.27 * (side - 0.36), 0.175, 0.113)
      const hollow = wash(side - 0.424, y + 0.318, 0.162, 0.13)
      const jaw = wash(x - 0.26 - 0.47 * (y + 0.42), y + 0.415, 0.116, 0.265)
      const bridge = wash(x - 0.057, y + 0.143, 0.094, 0.186)
      const socket = wash(side - 0.28, y - 0.025, 0.18, 0.082)
      const chin = wash(x + 0.022, y + 0.738, 0.236, 0.114)
      // Keep the lids and lips in the same frame as the softer jaw.
      local.x *= 1 - 0.083 * smooth(-y, 0.31, 0.86)
      local.z += front * (0.024 * cheek - 0.018 * hollow + 0.028 * chin + 0.019 * bridge)
      local.y -= 0.023 * chin * front
      local.applyMatrix4(b[28])
      const glint = direction.fromBufferAttribute(normal, i).transformDirection(b[29]).dot(fire)
      const grain = fb(21 * x + 8 * y, 9 * y - 6 * z)
      const strokes = 0.78 + 0.23 * grain + 0.093 * Math.sin(42 * x + 11 * y + 2 * grain)
      const gold =
        edge *
          clamp(
            (1.18 * temple + 0.63 * cheek + 0.59 * jaw - 0.64 * socket) *
              (0.76 + 0.49 * Math.max(0, glint))
          ) +
        0.37 * bridge * front
      if (joint === 4) {
        ink.lerp(olive, 0.71).multiplyScalar(0.52 + 0.14 * edge)
      } else if (joint === 5 || joint === 6) {
        // Preserve the pinprick already sculpted onto each moving iris.
        ink.lerp(olive, 0.22 + 0.12 * edge).multiplyScalar(0.57 + 0.26 * edge)
      } else {
        ink
          .lerp(umber, 0.31 + 0.24 * (1 - edge))
          .lerp(ochre, clamp(gold * strokes))
          .lerp(light, clamp((gold - 0.47) * 1.27) * strokes)
          .multiplyScalar(
            0.95 + 0.12 * grain + 1.12 * gold * strokes - front * (0.18 * hollow + 0.15 * socket)
          )
      }
    } else {
      const { x, y, z } = local
      // Follow the changing turn of the spine into the pelvis. The
      // shoulder on the side of the raised hand sits a little higher.
      const height = (y - pelvis) * spineY + z * spineZ
      const twist = clamp(height / (0.528 + x * dip))
      const axis = (x - 0.007 * Math.sin(6.1 * twist)) / Math.cos(yaw * twist)
      const h = height - axis * dip * twist
      const depth =
        z * spineY - (y - pelvis) * spineZ + axis * Math.sin(yaw * twist) + 0.022 * Math.sin(5.31 * twist)
      const grain = fb(39 * x + 17 * depth, 24 * h - 8 * depth)
      ink.lerp(umber, 0.54 + 0.14 * (1 - smooth(y, 0.12, 0.93))).multiplyScalar(0.85 + 0.16 * grain)
      const hip = joint === 19 || joint === 22 || other === 19 || other === 22
      if (joint <= 2 || neck || hip) {
        const side = Math.abs(axis)
        const back = 1 - smooth(depth, -0.101, -0.023)
        const front = smooth(depth, 0.026, 0.084)
        const shoulder = h - 0.416 - 0.087 * axis
        const blade = back * wash(side - 0.088 - 0.25 * shoulder, shoulder, 0.053, 0.115)
        const spine = back * wash(axis, h - 0.311, 0.029, 0.226)
        const lumbar = back * wash(side - 0.075, h - 0.212, 0.063, 0.106)
        const crest = back * wash(side - 0.098, h - 0.071 + 0.18 * side, 0.063, 0.054)
        const throat = front * wash(side - 0.047 - 0.27 * (h - 0.591), h - 0.586, 0.029, 0.064)
        const collar = front * wash(axis - 0.104, h - 0.491 - 0.206 * side, 0.069, 0.027)
        const chest = front * wash(side - 0.083, h - 0.373 - 0.065 * axis, 0.069, 0.083)
        const flank = wash(side - 0.137, h - 0.224, 0.071, 0.131)
        // Carry the planes of the back around the iliac crest into the
        // existing thigh, without changing hip or foot anchors.
        const relief =
          (1 - smooth(side, 0.146, 0.198)) *
          (-0.008 * blade +
            0.004 * spine +
            0.005 * lumbar -
            0.005 * crest +
            0.004 * throat +
            chestLift * chest)
        local.x *= 1 - 0.066 * flank + 0.028 * crest
        local.y -= spineZ * relief + 0.3 * chestLift * chest
        local.z += spineY * relief
        ink
          .lerp(soot, 0.23 * spine + 0.17 * lumbar)
          .lerp(olive, 0.19 * blade + 0.13 * crest + 0.19 * throat + 0.36 * collar)
          .lerp(ochre, collar * (0.089 + 0.042 * grain))
        // At the abdominal fold the thigh can still occupy a slot
        // with zero influence. Blend those vertices into the chest.
        if (hip && joint === 1 && joints.getZ(i) === 0 && h > 0.093 && depth > 0)
          joints.setXYZ(i, 1, 2, Math.round(255 * smooth(h, 0.093, 0.338)))
      }
      if (joint === 18 || joint === 26) {
        const { wrist } = body.arms[1]
        const knuckle = wash(y - wrist[1] + 0.072, z - wrist[2] - 0.019, 0.021, 0.047)
        const tendon = wash(
          z - wrist[2] - 0.014 + 0.23 * (y - wrist[1]),
          y - wrist[1] + 0.038,
          0.012,
          0.036
        )
        const top = smooth(x - wrist[0] - 0.395 * (y - wrist[1]), 0.001, 0.016)
        local.x += 0.0017 * top * tendon
        ink.lerp(olive, 0.3 * top).lerp(ochre, top * (0.081 * knuckle + 0.11 * tendon))
      }
      if (neck) {
        const join = smooth(h, 0.611, 0.717)
        local.lerp(crown, 0.38 * join)
        const weight = joint === 2 ? joints.getZ(i) : 255 - joints.getZ(i)
        joints.setXYZ(i, 2, 3, Math.round(MathUtils.lerp(weight, 255, join)))
      }
    }
    position.setXYZ(i, local.x, local.y, local.z)
    pigment.setXYZ(i, ink.r, ink.g, ink.b)
  }
  setHair(actor, g, cap(w, actor))
  o.material = w.flesh ?? o.material
}

export function sideLight(w, fugitive, ahead) {
  const a = fugitive.actor
  const { b, body, character } = a
  a.restBend = -0.48
  a.restPitch = -0.37
  a.restYaw = -0.115
  a.restTilt = -0.074
  a.pitch = 0.15
  a.yaw = 0.13
  const attention = new Vector3()
  if (ahead) {
    a.focusTarget = () => {
      eyes(ahead, attention)
      attention.y -= 0.158
      return attention
    }
  }
  character.cue = [period, exhale]
  character.clutch = 0.35
  b[27].elements.splice(12, 4, 0.48, 0.28, 0.34, 8.36)
  b[30].elements.splice(8, 4, 0.21, -0.35, -0.11, 0.12)
  paintPortrait(w, a)

  const cue = {}
  let listen = 0
  let settle = 0
  let draw = 0
  let turnPalm = 0
  a.study = (t) => {
    const sigh = MathUtils.euclideanModulo(t, period) - exhale
    const call = MathUtils.euclideanModulo(t - (ahead?.character?.cue?.[1] ?? 4.15) + 1, period) - 1
    const notice = pulse(call, 0.06, 0.43, 1.17, 2.14)
    listen = pulse(call, 0.31, 0.78, 1.53, 2.65)
    const reply = pulse(call, 1.12, 1.55, 1.87, 2.35)
    // First the eyes catch the fastening. The elbow follows, then the
    // palm rolls in. At her own sigh the fingers let go before the wrist.
    const lift = pulse(call, 0.46, 1.01, 1.63, 2.87)
    const grip = pulse(call, 0.69, 1.22, 1.83, 2.54)
    const intake = pulse(sigh, -1.08, -0.53, -0.25, 0.16)
    const hold = pulse(sigh, -0.81, -0.22, 0.04, 0.62)
    const release = pulse(sigh, 0, 0.5, 0.92, 1.72)
    const fall = pulse(sigh, 0.23, 0.82, 1.13, 2.14)
    settle = pulse(sigh, 0.99, 1.44, 2.25, 3.19)
    draw = 0.78 * lift + 0.21 * intake + 0.12 * hold - 0.17 * fall
    turnPalm = 0.67 * grip + 0.25 * hold - 0.24 * release
    cue.fix = ahead ? 0.52 * notice : 0
    cue.yaw = 0.139 * listen - 0.092 * settle
    cue.pitch = -0.058 * listen + 0.071 * reply + 0.089 * fall - 0.033 * intake
    cue.tilt = 0.062 * listen - 0.04 * release
    cue.incline = -0.041 * lift - 0.022 * intake + 0.039 * fall
    cue.brow = 0.31 * notice - 0.27 * release
    cue.blink = 0.58 * pulse(call, 1.61, 2.02, 2.09, 2.57) + 0.47 * pulse(sigh, -0.17, 0.17, 0.28, 0.79)
    cue.squint = 0.22 * listen + 0.16 * release
    cue.smile = -0.18 * listen + 0.1 * reply - 0.25 * release
    cue.breath = 0.33 * intake - 0.38 * release
    cue.part = 0.17 * intake
    cue.leftCurl = 0.173 * release - 0.089 * settle
    cue.rightCurl = 0.213 * grip + 0.16 * hold - 0.12 * fall
    return cue
  }

  // One open hand trails along the far hip. The near hand lifts only
  // to the waist and turns inwards, with the elbow down by the ribs.
  a.elbowDirection = {
    '-1': [-0.68, -0.65, 0.89],
    1: body.feminine ? [0.75, -0.35, -0.08] : [0.75, -0.45, -0.17],
  }
  const rest = body.arms.map(({ knuckle, wrist }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const aim = new Vector3()
  const seat = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  a.carry = (side, wrist, target) => {
    const near = side > 0
    if (near) {
      seat.set(0.243 - 0.048 * draw, 0.853 + 0.106 * draw, 0.347 + 0.04 * listen + 0.012 * turnPalm)
      aim.set(-0.422 - 0.24 * draw, -0.81 + 0.43 * draw, 0.414 + 0.15 * turnPalm)
    } else {
      seat.set(-0.264 - 0.014 * settle, 0.56 + 0.025 * settle, 0.358 - 0.034 * listen + 0.012 * settle)
      aim.set(0.046 + 0.079 * settle, -0.87, -0.46 - 0.04 * settle)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(near)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, near ? 0.55 + 0.4 * turnPalm : -0.22))
    seat.sub(aim.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }
}
