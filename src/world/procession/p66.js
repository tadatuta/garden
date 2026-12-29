import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { clamp, color } from '../../paint.js'
import { eyes } from '../acting.js'
import { bind, pulse } from '../rig.js'
import { placeParts, rings } from '../sculpt.js'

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

function cap(w, { body: { face }, k }) {
  const form = new Forms()
  const rows = w.cpu ? 17 : 28
  const sides = w.cpu ? 42 : 72
  const cloth = rings(
    form,
    rows + 2,
    sides,
    (row, angle) => {
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const t = Math.max(0, row - 1) / rows
      const hem = 0.12 + 0.27 * Math.max(0, front) + 0.23 * Math.min(0, front) + 0.052 * side
      const arc = (1 - t) * Math.acos((hem - 0.18) / 1.02)
      const turn = angle + 0.13 * t * side
      const pleat = Math.sin(6 * angle + 2.8 * t) * (0.021 + 0.025 * Math.sin(Math.PI * t))
      const cloth = Math.sin(arc) * (row ? 1 + pleat : 0.85)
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
      const seam = i < sides * 3 ? 0.11 : 0
      const grain = 0.08 * Math.sin(44 * y - 27 * x + 13 * z) + 0.05 * Math.cos(83 * z + 38 * x)
      return soot.clone().lerp(capDye, clamp(0.2 + 0.16 * y + seam + grain))
    }
  )
  bind(cloth, face.slot)
  cloth.setAttribute('art', new BufferAttribute(new Float32Array(3 * cloth.attributes.position.count), 3))
  placeParts(form, 0, face.origin, face.angles, [face.h * (k % 2 ? 1.014 : 0.975), face.h, face.h])
  return cloth
}

function paintPortrait(w, actor) {
  const { o, b, body } = actor
  const g = o.geometry.clone()
  const { position, joints, normal, color: pigment } = g.attributes
  const indices = []
  // The close-cropped wig is bound to the head. The same joint pair
  // carries the upper neck, but there the chest weight is nonzero.
  const isHair = (i) => joints.getX(i) === 3 && joints.getY(i) === 2 && joints.getZ(i) === 0
  for (let i = 0; i < g.index.count; i += 3) {
    if (!isHair(g.index.getX(i))) indices.push(g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2))
  }
  g.setIndex(indices)

  const local = new Vector3()
  const ink = umber.clone()
  const direction = new Vector3()
  const fire = new Vector3(0.57, 0.33, 0.75).normalize()
  const { theta, pelvis, face } = body
  const spineY = Math.cos(theta)
  const spineZ = Math.sin(theta)
  const crown = new Vector3(...face.origin)
  for (let i = 0; i < position.count; i++) {
    if (isHair(i)) continue
    const joint = joints.getX(i)
    const other = joints.getY(i)
    const neck = (joint === 2 && other === 3) || (joint === 3 && other === 2)
    local.fromBufferAttribute(position, i)
    ink.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12 && !neck) {
      const { x, y, z } = local.applyMatrix4(b[29])
      // Break the reflection at the orbit and continue it in a finer
      // stroke on the nose and cheek, on the side seen across the deck.
      const edge = smooth(z, 0.34, 0.7) * smooth(x, -0.16, 0.17)
      const temple = wash(x - 0.22 + 0.19 * y, y - 0.29, 0.19, 0.47)
      const jaw = wash(x - 0.25 - 0.24 * (y + 0.4), y + 0.38, 0.27, 0.35)
      const bridge = wash(x - 0.07, y + 0.14, 0.14, 0.26)
      const socket = wash(x - 0.28, y - 0.025, 0.18, 0.09)
      const glint = direction.fromBufferAttribute(normal, i).transformDirection(b[29]).dot(fire)
      const strokes =
        0.77 + 0.19 * Math.sin(29 * x + 12 * y + 1.3 * Math.cos(8 * z)) + 0.093 * Math.sin(49 * y)
      const gold =
        edge *
        clamp(
          (0.96 * temple + 0.81 * jaw + 0.71 * bridge - 0.46 * socket) *
            (0.73 + 0.63 * Math.max(0, glint))
        )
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
          .multiplyScalar(1 + 1.58 * gold * strokes)
      }
    } else {
      // Broad dark planes on the lower body, with broken warm traces at
      // the clavicle and on the outside of the near hand.
      const { x, y, z } = local
      const collar = wash(x - 0.116, y - 1.114, 0.103, 0.124) * smooth(z, 0.25, 0.44)
      const hand = smooth(x, 0.11, 0.24) * (joint === 18 || joint === 26 ? 0.29 : 0)
      const scumble = 0.8 + 0.16 * Math.sin(75 * x + 18 * y - 24 * z) + 0.08 * Math.cos(128 * y)
      ink
        .lerp(umber, 0.44 + 0.17 * (1 - smooth(y, 0.12, 0.93)))
        .multiplyScalar(scumble)
        .lerp(olive, clamp(0.34 * collar + hand))
      // Close the open top of the bent neck inside the raised cranium.
      // Leave the lower tendon and clavicle on the old joint weights.
      if (neck) {
        const join = smooth((y - pelvis) * spineY + z * spineZ, 0.637, 0.716)
        local.lerp(crown, 0.38 * join)
        const weight = Math.round(MathUtils.lerp(joints.getZ(i), joint === 2 ? 255 : 0, join))
        if (!weight) joints.setY(i, joint)
        joints.setZ(i, weight)
        position.setXYZ(i, local.x, local.y, local.z)
      }
    }
    pigment.setXYZ(i, ink.r, ink.g, ink.b)
  }
  o.geometry = mergeGeometries([g, cap(w, actor)])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  g.dispose()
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
  a.study = (t) => {
    const cycle = MathUtils.euclideanModulo(t, period)
    const call = MathUtils.euclideanModulo(t - (ahead?.character?.cue?.[1] ?? 4.15) + 1, period) - 1
    const notice = pulse(call, 0.06, 0.43, 1.17, 2.14)
    listen = pulse(call, 0.31, 0.78, 1.53, 2.65)
    const reply = pulse(call, 1.12, 1.55, 1.87, 2.35)
    const intake = pulse(cycle, 11.96, 12.51, 12.79, 13.2)
    const release = pulse(cycle, 13.04, 13.54, 13.96, 14.76)
    settle = pulse(cycle, 14.03, 14.48, 15.29, 16.23)
    draw = 0.78 * listen + 0.22 * intake - 0.18 * settle
    cue.fix = ahead ? 0.52 * notice : 0
    cue.yaw = 0.139 * listen - 0.092 * settle
    cue.pitch = -0.058 * listen + 0.071 * reply + 0.097 * release
    cue.tilt = 0.062 * listen - 0.04 * release
    cue.incline = -0.044 * listen + 0.041 * release
    cue.brow = 0.31 * notice - 0.27 * release
    cue.blink = 0.58 * pulse(call, 1.61, 2.02, 2.09, 2.57)
    cue.squint = 0.22 * listen + 0.16 * release
    cue.smile = -0.18 * listen + 0.1 * reply - 0.25 * release
    cue.breath = 0.33 * intake - 0.38 * release
    cue.part = 0.17 * intake
    cue.leftCurl = 0.221 * release
    cue.rightCurl = 0.281 * draw
    return cue
  }

  // One open hand trails along the far hip. The near hand lifts only
  // to the waist and turns inwards, with the elbow down by the ribs.
  a.elbowDirection = { '-1': [-0.87, -0.71, 0.13], 1: [0.62, -0.73, -0.38] }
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
      seat.set(0.243 - 0.048 * draw, 0.853 + 0.106 * draw, 0.278 + 0.05 * listen)
      aim.set(-0.4 - 0.35 * draw, -0.92 + 0.52 * draw, 0.21)
    } else {
      seat.set(-0.264 + 0.02 * settle, 0.585 + 0.051 * settle, 0.082 - 0.04 * listen)
      aim.set(-0.09, -0.96, -0.22 + 0.16 * settle)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(near)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, near ? 0.61 + 0.39 * draw : -0.22))
    seat.sub(aim.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }
}
