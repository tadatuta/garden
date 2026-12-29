import { BufferAttribute, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, fb } from '../../paint.js'
import { eyes } from '../acting.js'
import { Forms } from '../../forms.js'
import { rings } from '../sculpt.js'
import { setHair } from './portrait.js'
import { bind, pulse } from '../rig.js'

const at = 14.31

export default {
  name: 'Опалённый стеклодув',
  build: [0.31, -0.86, -0.51, -0.72],
  face: [-0.86, -0.77, 0.72, 0.96, 0.44, 0.57, 0.48, -0.34],
  tones: [-0.83, -0.35, -0.43, -0.47, 0.4],
  look: -0.27,
  pitch: 0.09,
  brace: 0.48,
  voice: 'groan',
  rate: 0.89,
  breath: 3.76,
}

const smooth = MathUtils.smoothstep
const wash = (x, y, w, h) => Math.exp(-((x / w) ** 2) - (y / h) ** 2)
const soot = color(0x211e1c)
const ash = color(0xa4a99d)
const copper = color(0x815138)

const slate = color(0x54564f)
const umber = color(0x473128)

// Short swept locks. Both the relief and the broken grey strokes turn
// into the same off-centre whorl. The first row closes inside the skull.
function crop(cpu, frame) {
  const sides = cpu ? 56 : 96
  const rows = cpu ? 18 : 32
  const dye = soot.clone()
  const lock = (a, t) => 12 * a + 1.3 * Math.sin(5 * a + 4 * t) + 0.76 * Math.cos(3 * a - 7 * t)
  const hair = rings(
    new Forms(),
    rows,
    sides,
    (i, a) => {
      const t = Math.max(0, i - 1) / (rows - 2)
      const f = Math.cos(a),
        side = Math.sin(a)
      const temple = wash(f - 0.28, side, 0.125, 2)
      const edge = 0.107 + 0.494 * f - 0.224 * temple + 0.072 * side - 0.049 * Math.cos(lock(a, 0))
      const arc = (1 - t) * Math.acos((edge - 0.16) / 0.99)
      const sweep = a + 0.83 * t * t + 0.24 * Math.sin(4.1 * t + 0.6 * side)
      const r = Math.sin(arc) * (i ? 1 : 0.84)
      const wave = lock(a, t)
      const ridge = 0.023 * Math.cos(wave) + 0.009 * Math.sin(2 * wave + 3 * t)
      return [
        (0.747 + ridge) * r * Math.sin(sweep) - 0.066 * t * t,
        0.16 + 0.997 * Math.cos(arc) + (ridge - 0.043 * side) * r,
        -0.041 + (0.876 + ridge) * r * Math.cos(sweep) - 0.051 * t,
      ]
    },
    (x, y, z, i) => {
      const t = Math.max(0, Math.floor(i / sides) - 1) / (rows - 2)
      const ridge =
        (0.5 + 0.5 * Math.cos(lock((2 * Math.PI * (i % sides)) / sides, t) - 0.53)) * (1 - t * t)
      const streak = clamp(0.46 + fb(17 * x - 8 * z, 9 * y + 7 * z))
      const edge = wash(x - 0.59, y - 0.29 - 0.58 * z, 0.18, 0.36)
      return dye
        .copy(soot)
        .lerp(slate, (0.11 + 0.38 * streak) * ridge)
        .lerp(umber, 0.28 * edge * streak)
    }
  )
  bind(hair, 3)
  hair.setAttribute('art', new BufferAttribute(new Float32Array(3 * hair.attributes.position.count), 3))
  return hair.applyMatrix4(frame)
}

function portrait(p, ink, joint) {
  const { x, y, z } = p
  const side = Math.abs(x)
  const grain = fb(x * 19 + 2.3 * z, y * 13 - 1.7 * z)
  const front = smooth(z, 0.33, 0.72)
  const bank = smooth(x, -0.25, 0.36)
  const brow = wash(x - 0.31, y - 0.161 - 0.16 * x, 0.222, 0.059)
  const bridge = wash(x - 0.056, y + 0.173 - 0.9 * x, 0.071, 0.128)
  const glint = Math.max(brow * (0.53 + 0.47 * bank), bridge * 0.9) * front
  const stroke = clamp(1.47 * glint * (0.92 + 0.49 * grain + 0.14 * Math.sin(31 * x + 11 * y)))
  if (joint >= 4 && joint <= 6) {
    ink.lerp(soot, joint === 4 ? 0.79 : 0.22).multiplyScalar(0.73 + 0.14 * bank)
    return
  }
  // Carry the two narrow lights on the brow and the ridge of the nose.
  // Hollow the plane below the cheekbone, leaving the moving lips clear.
  const ridge = front * wash(side - 0.263, y - 0.206 - 0.14 * x, 0.246, 0.067)
  const nose = smooth(z, 0.65, 0.815) * wash(x + 0.021, y + 0.131, 0.097, 0.181)
  const cheek = front * wash(side - 0.421, y + 0.186 - 0.49 * (side - 0.43), 0.154, 0.096)
  const hollow = front * wash(side - 0.426, y + 0.369 + 0.21 * x, 0.151, 0.148)
  const jaw = smooth(z, -0.4, 0.2) * wash(side - 0.426, y + 0.564, 0.17, 0.161)
  const vault = smooth(y, 0.33, 1.08)
  p.x *= 1 - 0.061 * vault - 0.057 * hollow + 0.048 * jaw
  p.y += vault * (0.077 - 0.037 * x)
  p.z += 0.039 * nose + 0.019 * ridge + 0.034 * cheek - 0.027 * hollow
  ink
    .lerp(soot, 0.61 + 0.13 * (1 - front))
    .lerp(slate, 0.26 * jaw)
    .multiplyScalar(0.81 + 0.16 * grain - 0.19 * hollow)
    .lerp(copper, (0.1 + 0.17 * bank) * cheek + 0.11 * ridge)
    .lerp(ash, stroke)
}

function sculpt(w, a) {
  const { o, b, body } = a
  const { theta, pelvis, face } = body
  const skin = o.geometry.clone()
  const { position, joints, color: pigment } = skin.attributes
  const p = new Vector3()
  const crown = new Vector3(...face.origin)
  const ink = soot.clone()
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const turn = Math.sin(body.yaw)
  let eyesSeen = false
  for (let i = 0; i < position.count; i++) {
    let joint = joints.getX(i)
    eyesSeen ||= joint === 4
    // Keep the entire neck on the torso side of the shape shader. The
    // old locks also use this joint pair, but come after the eyes.
    if (joint === 3 && joints.getY(i) === 2) {
      if (eyesSeen) continue
      joints.setXYZ(i, 2, 3, 255 - joints.getZ(i))
      joint = 2
    }
    p.fromBufferAttribute(position, i)
    ink.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12) {
      portrait(p.applyMatrix4(b[29]), ink, joint)
      p.applyMatrix4(b[28])
    } else {
      const { x, y, z } = p
      const side = Math.abs(x)
      const h = (y - pelvis) * c + z * s - x * body.dip
      const depth = z * c - (y - pelvis) * s + x * turn
      const grain = fb(52 * x + 8 * depth, 24 * h - 19 * depth)
      ink.lerp(soot, 0.64).multiplyScalar(0.81 + 0.2 * grain)
      if (joint <= 2) {
        const rear = 1 - smooth(depth, -0.094, -0.018)
        const front = smooth(depth, 0.015, 0.094)
        const blade = rear * wash(side - 0.084 - 0.28 * (h - 0.4), h - 0.416 - 0.072 * x, 0.057, 0.108)
        const channel = rear * wash(x, h - 0.334, 0.024, 0.24)
        const tendon = front * wash(side - 0.032 - 0.29 * (h - 0.6), h - 0.606, 0.018, 0.074)
        const collar = front * wash(side - 0.08, h - 0.509 - 0.184 * side, 0.073, 0.029)
        const nape = rear * wash(x + 0.034, h - 0.559 + 0.39 * x, 0.079, 0.073)
        // The bend template has been straightened almost to vertical.
        // Fill the lumbar hollow where the chest pivots above the pelvis.
        const loin = rear * wash(y - pelvis - 0.212, z - 0.079, 0.078, 0.123)
        const crest = rear * wash(side - 0.101, h - 0.074 + 0.32 * side, 0.058, 0.058)
        const relief =
          0.011 * blade - 0.005 * channel + 0.009 * nape + 0.005 * crest - 0.004 * tendon - 0.003 * collar
        p.y += s * relief + 0.012 * loin
        p.z -= c * relief + 0.042 * loin
        ink
          .lerp(slate, 0.22 * blade + 0.19 * nape)
          .lerp(umber, 0.23 * crest + 0.13 * loin)
          .lerp(copper, 0.16 * tendon + 0.12 * collar)
          .multiplyScalar(1 - 0.23 * channel + 0.09 * blade)
        if (joints.getY(i) === 3) {
          const join = smooth(h, 0.603, 0.722)
          p.x *= 1 - 0.097 * join
          p.lerp(crown, 0.33 * join)
          joints.setZ(i, Math.round(MathUtils.lerp(joints.getZ(i), 255, join)))
        }
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, ink.r, ink.g, ink.b)
  }
  setHair(a, skin, crop(w.cpu, b[28]))
}

export function glassblower(w, o, ahead) {
  const a = o.actor
  const [x, y, z] = a.body.face.origin
  a.body = { ...a.body, neck: [x, y - 0.067, z - 0.046] }
  const { body, b, character } = a
  b[27].elements.splice(12, 4, 0.39, 0.28, 0.19, 8.34)
  sculpt(w, a)
  o.material = w.flesh ?? o.material
  a.restBend = -0.835
  a.restYaw = 1.135
  a.restPitch = -0.315
  a.restTilt = 0.13
  a.yaw = 1.07
  a.pitch = 0.251
  const {
    cue: [period],
  } = character
  character.cue = [period, at]
  // The deck uses the short cut of the groan. Release the lips as it fades.
  character.envelope = cuts.groan[2].map((level, i) => level * (1 - smooth(i / 20, 0.714, 0.864)))
  character.clutch = 0.3
  const focus = new Vector3()
  if (ahead)
    a.focusTarget = () => {
      eyes(ahead, focus)
      focus.y -= 0.058
      return focus
    }
  let lift = 0
  let release = 0
  const cue = {}
  a.study = (t) => {
    const local = MathUtils.euclideanModulo(t, period) - at
    const call = MathUtils.euclideanModulo(t - (ahead?.character?.cue[1] ?? 5.42), period)
    // He catches the breath ahead first with his eyes. The nearer hand
    // starts to rise, hesitates, and drops before he looks away.
    const glance = pulse(call, 0.12, 0.45, 1.36, 2.13)
    const listen = pulse(call, 0.26, 0.86, 1.26, 2.57)
    const hesitate = pulse(call, 0.59, 1.08, 1.21, 1.97)
    const inhale = pulse(local, -1.59, -0.74, -0.29, 0.21)
    const hold = pulse(local, -1.16, -0.44, 0.12, 0.71)
    release = pulse(local, 0.12, 0.47, 0.87, 1.66)
    const sink = pulse(local, 0.43, 1.03, 1.12, 2.06)
    const recover = pulse(local, 1.33, 1.97, 2.08, 2.94)
    lift = 0.41 * hesitate + hold - 0.18 * sink
    cue.fix = ahead ? 0.39 * glance : 0
    cue.yaw = -0.146 * listen + 0.074 * inhale - 0.028 * recover
    cue.pitch = 0.082 * listen - 0.07 * inhale + 0.083 * sink - 0.027 * recover
    cue.tilt = -0.049 * listen + 0.035 * sink
    cue.brow = 0.219 * glance + 0.134 * inhale - 0.266 * release
    cue.blink = 0.46 * pulse(local, 0.7, 1.02, 1.08, 1.45)
    cue.squint = 0.243 * release + 0.13 * hesitate
    cue.smile = -0.217 * release - 0.09 * listen
    cue.breath = 0.312 * inhale - 0.347 * release + 0.096 * recover
    cue.part = 0.085 * inhale + 0.053 * recover
    cue.incline = 0.019 * hesitate - 0.039 * inhale + 0.039 * sink
    cue.leftCurl = 0.137 * release + 0.084 * listen
    cue.rightCurl = -0.105 * hesitate + 0.211 * inhale - 0.086 * sink
    return cue
  }
  a.elbowDirection = { '-1': [-0.64, -0.74, -0.3], 1: [0.53, -0.71, -0.46] }
  const rest = body.arms.map(({ knuckle, wrist }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const origin = new Vector3(body.hips, body.pelvis, 0)
  const slope = new Matrix4().makeRotationX(body.theta)
  const seat = new Vector3()
  const direction = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  a.carry = (side, wrist, target) => {
    const near = side > 0
    seat.set(
      near ? 0.223 - 0.015 * lift : -0.269,
      near ? -0.013 + 0.061 * lift : -0.074 + 0.024 * release,
      near ? 0.192 + 0.019 * lift : 0.048
    )
    direction.set(near ? -0.25 - 0.13 * lift : -0.16, -0.97, near ? 0.34 + 0.26 * lift : -0.125)
    direction.transformDirection(slope)
    turn.setFromUnitVectors(rest[Number(near)], direction)
    turn.premultiply(roll.setFromAxisAngle(direction, near ? 0.55 + 0.19 * lift : -0.19))
    seat.applyMatrix4(slope).add(origin).sub(direction.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }
}
