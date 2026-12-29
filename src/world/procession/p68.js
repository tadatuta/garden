import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { Forms } from '../../forms.js'
import { clamp, color, fb } from '../../paint.js'
import { eyes } from '../acting.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'
import { setHair } from './portrait.js'

export default {
  name: 'Отставший углежог',
  build: [0.23, -0.65, -0.27, 0.54],
  face: [-0.61, 0.32, 0.87, -0.21, -0.64, 0.48, -0.88, 0.73],
  tones: [-0.93, -0.45, 0.19, 0.74, 0.42],
  look: 1,
  pitch: -0.61,
  brace: 0.94,
  voice: 'sigh',
  rate: 1.23,
  breath: 2.83,
}

const smooth = MathUtils.smoothstep
const stroke = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const charcoalBlack = color(0x25211d)
const umber = color(0x574032)
const ochre = color(0xa77b54)
const reflectedLight = color(0xba9272)

function crown(w, frame) {
  const ridges = []
  const rows = w.cpu ? 25 : 37
  const sides = w.cpu ? 56 : 93
  const paint = charcoalBlack.clone()
  const scalp = rings(
    new Forms(),
    rows,
    sides,
    (i, angle) => {
      const t = Math.max(0, i - 1) / (rows - 2)
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const temple = stroke(Math.abs(side) - 0.93, front - 0.36, 0.15, 0.17)
      const wave = Math.sin(6 * angle + 2.3 * t) + 0.53 * Math.sin(9 * angle - 4 * t)
      const ridge = 0.5 + 0.5 * Math.cos(17 * angle + 1.45 * wave - 4.2 * t)
      ridges.push(ridge)
      // Low, uneven fringe, broken at each temple. Let the grooves
      // dwindle into the crown so the tips meet in a single point.
      const hairline =
        0.205 +
        0.367 * Math.max(0, front) +
        0.697 * Math.min(0, front) -
        0.154 * temple +
        0.044 * wave -
        0.046 * ridge +
        0.06 * side * front
      const arc = Math.acos((hairline - 0.14) / 0.95) * (1 - t)
      const sweep = angle + 0.27 * Math.sin(3.1 * t) * (0.6 + 0.4 * front)
      const furrow = 0.029 * ridge + 0.016 * wave
      const r = Math.sin(arc) * (i ? 1 : 0.78)
      return [
        (0.755 + furrow) * r * Math.sin(sweep) - 0.034 * t,
        0.14 + 0.955 * Math.cos(arc) + (0.037 * side + furrow) * r - (i ? 0 : 0.052),
        -0.06 + (0.883 + furrow) * r * Math.cos(sweep) - 0.039 * t,
      ]
    },
    (x, y, z, i) => {
      const wash = stroke(x + 0.24, y - 0.84 + 0.12 * z, 0.41, 0.23)
      const grain = fb(13 * x - 5 * z, 7 * y + 8 * z)
      const ridge = ridges[i] * (1 - smooth(y, 0.87, 1.09))
      return paint
        .copy(charcoalBlack)
        .lerp(umber, 0.08 + 0.18 * wash + 0.24 * ridge)
        .multiplyScalar((i < sides ? 0.56 : 0.81) + 0.29 * grain)
    }
  )
  bind(scalp, 3, 2)
  scalp.setAttribute('art', new BufferAttribute(new Float32Array(3 * scalp.attributes.position.count), 3))
  return scalp.applyMatrix4(frame)
}

function underpaint(w, o, a) {
  const { b, body } = a
  const skin = o.geometry.clone()
  const { position, color: pigment, joints, normal } = skin.attributes
  const { theta, pelvis, dip, yaw, hips, face } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const twist = Math.sin(yaw)
  const head = new Vector3(...face.origin)
  const point = new Vector3()
  const direction = new Vector3()
  const paint = umber.clone()
  const hand = body.arms[1]
  const wrist = new Vector3(...hand.wrist)
  const along = new Vector3(...hand.knuckle).sub(wrist).normalize()
  const acrossPalm = new Vector3().crossVectors(along, new Vector3(1, 0, 0)).normalize()
  let portrait = false
  for (let i = 0; i < position.count; i++) {
    const slot = joints.getX(i)
    const other = joints.getY(i)
    portrait ||= slot === 4
    if (portrait && slot === 3 && other === 2) continue
    const nape = (slot === 2 && other === 3) || (slot === 3 && other === 2)
    point.fromBufferAttribute(position, i)
    paint.fromBufferAttribute(pigment, i)
    if (slot >= 3 && slot <= 12 && !nape) {
      const { x, y, z } = point.applyMatrix4(b[29])
      const u = Math.abs(x)
      const relief = direction.fromBufferAttribute(normal, i).transformDirection(b[29])
      const plane = smooth(z, 0.37, 0.68) * (0.3 + 0.7 * smooth(relief.y + relief.x * 0.48, -0.41, 0.6))
      const bridge = stroke(x + 0.021 + 0.08 * y, y + 0.079, 0.083, 0.27)
      const temple = stroke(x - 0.39 + 0.19 * y, y - 0.27, 0.171, 0.23)
      const cheek = stroke(x - 0.33 + 0.43 * (y + 0.19), y + 0.188, 0.26, 0.137)
      const orbit = stroke(u - 0.259, y - 0.045 + 0.16 * (u - 0.26), 0.19, 0.1)
      const underlip = stroke(x - 0.021, y + 0.58, 0.23, 0.1)
      const grain = 0.86 + 0.32 * fb(19 * x + 5 * z, 13 * y - 3 * z)
      const front = smooth(z, 0.21, 0.69)
      const arch = stroke(u - 0.373, y + 0.14 + 0.25 * (u - 0.39), 0.16, 0.105)
      const hollow = stroke(u - 0.412, y + 0.346, 0.137, 0.154)
      const chin = stroke(x + 0.03, y + 0.735, 0.18, 0.115)
      // Carry the bend of the nose through the tip. The jaw, mouth and
      // hollow under the cheek move in the same frame as the eye sockets.
      point.x *= 1 - 0.063 * smooth(-y, 0.34, 0.84)
      point.z += front * (0.033 * bridge + 0.022 * arch - 0.032 * hollow + 0.031 * chin)
      point.y -= front * (0.017 * chin + 0.022 * bridge)
      point.applyMatrix4(b[28])
      const fire = plane * clamp(0.79 * bridge + 0.49 * temple + 0.65 * cheek - 0.3 * orbit)
      if (slot >= 4 && slot <= 6) {
        // The sclera takes the shadow too. Keep the existing iris glint.
        paint.lerp(umber, slot === 4 ? 0.83 : 0.26).multiplyScalar(0.52 + 0.26 * plane)
      } else {
        paint
          .lerp(umber, 0.42)
          .lerp(charcoalBlack, 0.43 + 0.21 * orbit + 0.11 * underlip)
          .lerp(ochre, clamp(fire * grain))
          .lerp(reflectedLight, 0.4 * smooth(fire, 0.39, 0.85))
          .multiplyScalar(0.97 + 0.29 * fire - 0.17 * front * hollow + 0.23 * (grain - 0.86))
      }
    } else {
      const { x, y, z } = point
      const rise = (y - pelvis) * c + z * s
      const rib = clamp(rise / 0.53)
      const across = x - hips * (1 - 1.44 * rib) - 0.007 * Math.sin(6.1 * rib)
      const height = rise - across * dip * rib
      const depth = z * c - (y - pelvis) * s + across * twist * rib + 0.022 * Math.sin(5.31 * rib)
      const back = smooth(-depth, 0.022, 0.095)
      const near = smooth(across, -0.082, 0.124)
      const side = Math.abs(across)
      const blade = stroke(side - 0.092 - 0.38 * (height - 0.43), height - 0.42, 0.037, 0.099)
      const furrow = stroke(across, height - 0.3, 0.023, 0.183)
      const waist = stroke(side - 0.117, height - 0.236, 0.043, 0.082)
      const sacrum = stroke(across - 0.018, height - 0.104, 0.052, 0.082)
      const crest = stroke(side - 0.085, y - pelvis - 0.086 + 0.46 * side, 0.085, 0.034)
      const hip = stroke(side - 0.093, y - pelvis - 0.004, 0.053, 0.099)
      const hamstring = stroke(side - 0.106, y - pelvis + 0.113, 0.045, 0.083)
      const shoulder = stroke(across - 0.125 + 0.24 * (height - 0.49), height - 0.504, 0.069, 0.084)
      const trapezius = stroke(across + 0.031 + 0.34 * (height - 0.546), height - 0.564, 0.072, 0.1)
      const stain =
        back * (0.32 * near * blade + 0.29 * shoulder + 0.29 * trapezius + 0.13 * crest + 0.11 * hip) +
        0.11 * back * hamstring * near
      const grain = 0.88 + 0.23 * fb(35 * across + 9 * depth, 19 * height - 14 * depth)
      paint
        .lerp(umber, 0.54)
        .lerp(charcoalBlack, 0.44 + 0.19 * back * furrow + 0.11 * back * waist)
        .lerp(ochre, clamp(stain * grain))
        .multiplyScalar(grain)
      if (slot === 17 || slot === 18) {
        // The tendon runs into a pair of broken highlights on the
        // knuckles. Keep the dark palm as the wrist turns inwards.
        direction.subVectors(point, wrist)
        const length = direction.dot(along)
        const span = direction.dot(acrossPalm)
        const dorsal = smooth(direction.x - along.x * length, 0, 0.013)
        const tendon = stroke(length - 0.024, span + 0.21 * length, 0.057, 0.009)
        const knuckle = stroke(length - 0.078 + 0.14 * span, span, 0.014, 0.025)
        const edge = dorsal * (0.37 * tendon + 0.56 * knuckle)
        point.x += 0.004 * edge
        paint.lerp(ochre, edge * grain).lerp(charcoalBlack, 0.18 * (1 - dorsal))
      }
      // Follow the loaded back from the blade to the crest without
      // altering the position of the shoulder socket or knee.
      if (slot <= 2 || slot === 19 || slot === 22) {
        const width = 1 - smooth(side, 0.116, 0.173)
        const volume =
          0.008 * blade -
          0.003 * furrow -
          0.004 * waist +
          0.0035 * sacrum +
          0.005 * crest +
          0.004 * hip +
          0.004 * hamstring
        const front = smooth(depth, 0.026, 0.089)
        const collar = stroke(side - 0.083, height - 0.494 - 0.24 * side, 0.07, 0.021)
        const ribEdge = stroke(side - 0.08, height - 0.295 + 0.51 * side, 0.065, 0.046)
        const relief = width * (back * volume - front * (0.004 * collar + 0.006 * ribEdge))
        point.y += s * relief
        point.z -= c * relief
        paint.lerp(umber, front * width * (0.31 * collar + 0.18 * ribEdge))
        // Some vertices above the groin still have an unused thigh
        // influence. Blend them into the chest before the deep bow.
        if (slot === 1 && (other === 19 || other === 22) && !joints.getZ(i) && depth > 0 && height > 0.09)
          joints.setXYZ(i, 1, 2, Math.round(255 * smooth(height, 0.09, 0.328)))
      }
      if (nape) {
        const join = smooth(height, 0.563, 0.719)
        point.lerp(head, 0.33 * join)
        // Only the cropped hair should receive the shader's (3,2) tint.
        const weight = slot === 2 ? joints.getZ(i) : 255 - joints.getZ(i)
        joints.setXYZ(i, 2, 3, Math.round(MathUtils.lerp(weight, 255, join)))
      }
    }
    position.setXYZ(i, point.x, point.y, point.z)
    pigment.setXYZ(i, paint.r, paint.g, paint.b)
  }
  setHair(a, skin, crown(w, b[28]))
}

export function charcoal(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, exhale] = character.cue
  a.restBend = 0.115
  a.restPitch = 0.075
  a.restYaw = -0.16
  a.restTilt = -0.054
  a.pitch = 0.62
  a.yaw = 0.14
  underpaint(w, o, a)
  character.clutch = 0.29
  b[27].elements.splice(12, 4, 0.28, 0.22, 0.17, 8.26)
  b[30].elements.splice(8, 4, -0.18, -0.16, -0.26, -0.24)
  const targetFace = new Vector3()
  if (ahead) {
    a.focusTarget = () => {
      eyes(ahead, targetFace)
      targetFace.y -= 0.08
      return targetFace
    }
  }

  let gather = 0
  let turnPalm = 0
  let loosen = 0
  const cue = {}
  a.study = (t) => {
    const sigh = MathUtils.euclideanModulo(t, period) - exhale
    const call = MathUtils.euclideanModulo(t - (ahead?.character?.cue?.[1] ?? 2.88), period)
    const notice = pulse(call, 0.18, 0.73, 1.24, 2.56)
    const lift = pulse(call, 0.43, 1.02, 1.6, 2.87)
    const follow = pulse(call, 0.66, 1.31, 1.74, 3.04)
    const inhale = pulse(sigh, -1.18, -0.47, -0.14, 0.19)
    const strain = pulse(sigh, -0.55, 0.01, 0.44, 1.36)
    const release = pulse(sigh, 0.17, 0.57, 0.94, 1.85)
    // First the fingers tighten. The elbow draws back on the sigh,
    // then the palm rolls open after the shoulders have already sunk.
    const grip = pulse(sigh, -0.79, -0.21, 0.16, 0.75)
    gather = pulse(sigh, -0.46, 0.19, 0.51, 1.48) + 0.23 * follow
    turnPalm = pulse(sigh, -0.21, 0.43, 0.63, 1.63)
    loosen = pulse(sigh, 0.49, 1.02, 1.24, 2.05)
    cue.fix = ahead ? 0.62 * notice : 0
    cue.yaw = -0.056 * lift + 0.041 * strain
    cue.pitch = -0.096 * lift + 0.091 * strain - 0.044 * loosen
    cue.tilt = -0.057 * lift + 0.032 * release
    cue.incline = -0.042 * follow - 0.021 * inhale + 0.039 * release
    cue.brow = 0.23 * notice + 0.09 * inhale - 0.24 * strain
    cue.squint = 0.24 * strain + 0.07 * lift
    cue.blink = 0.49 * pulse(call, 1.41, 1.82, 1.91, 2.32) + 0.55 * pulse(sigh, -0.35, 0.03, 0.14, 0.61)
    cue.smile = -0.18 * strain + 0.08 * release
    cue.breath = 0.39 * inhale - 0.38 * release
    cue.part = 0.14 * inhale + 0.068 * strain
    cue.leftCurl = 0.13 * strain - 0.1 * release
    cue.rightCurl = 0.23 * grip - 0.16 * loosen
    return cue
  }

  a.elbowDirection = { '-1': [-0.51, -0.33, -0.83], 1: [0.61, -0.31, -0.73] }
  const hands = body.arms.map(({ shoulder, elbow, wrist, knuckle }) => {
    const root = new Vector3(...shoulder)
    const bend = new Vector3(...elbow)
    const end = new Vector3(...wrist)
    return {
      root,
      reach: root.distanceTo(bend) + bend.distanceTo(end),
      fingers: new Vector3(...knuckle).sub(end).normalize(),
    }
  })
  const position = new Vector3()
  const direction = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  // Draw the hand nearest the horse back during the sigh. The far arm
  // hangs below the tilted shoulder and opens again after the release.
  a.carry = (side, wrist, target) => {
    const near = side > 0
    const { root, reach, fingers } = hands[Number(near)]
    // Measure the fall from each shoulder. Even at rest, leave a small
    // bend so neither forearm pops straight as the wrist rises.
    if (near) {
      position.set(0.164 - 0.037 * gather, -1, 0.29 - 0.138 * gather)
      position.setLength(reach - 0.011 - 0.062 * gather)
      direction.set(-0.11 - 0.14 * turnPalm, -0.86 + 0.29 * turnPalm, 0.54 + 0.08 * gather)
    } else {
      position.set(-0.126 - 0.037 * loosen, -1, 0.156 + 0.047 * loosen)
      position.setLength(reach - 0.006 - 0.014 * gather)
      direction.set(-0.109, -0.95, 0.27 + 0.14 * loosen)
    }
    position.add(root)
    direction.normalize()
    turn.setFromUnitVectors(fingers, direction)
    turn.premultiply(
      roll.setFromAxisAngle(direction, near ? -0.47 - 0.32 * turnPalm + 0.14 * loosen : 0.31)
    )
    position.sub(direction.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(position).premultiply(b[2])
  }
}
