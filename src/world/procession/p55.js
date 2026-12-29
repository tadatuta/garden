import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { setHair } from './portrait.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Сутулый канатчик',
  build: [0.79, -0.47, 0.43, -0.63],
  face: [-0.38, 0.22, 0.81, 0.57, 0.46, 0.75, -0.36, -0.51],
  tones: [0.58, -0.36, 0.67, 0.29, -0.18],
  look: 0.68,
  pitch: 0.73,
  brace: 0.87,
  voice: 'sigh',
  rate: 0.81,
  breath: 3.16,
}

const { smoothstep, euclideanModulo } = MathUtils
const dab = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const soot = color(0x1c1a16)
const umber = color(0x574336)
const grey = color(0x494b42)
const reflection = color(0x947c56)

function croppedHair(w, frame) {
  const rows = w.cpu ? 19 : 31
  const sides = w.cpu ? 60 : 96
  const pigment = soot.clone()
  // Follow the same curling locks from the low nape up to the off-centre
  // whorl for the relief and the broken streaks of reflected light.
  const lock = (angle, t) =>
    13 * angle + 1.35 * Math.sin(4 * angle - 3 * t) + 1.6 * Math.sin(6 * t + 2 * angle)
  const hair = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const temple = Math.exp(-(((front - 0.28) / 0.13) ** 2))
      const hairline = 0.058 + 0.466 * front + 0.14 * side * Math.max(0, front) - 0.22 * temple
      const uneven = 0.049 * Math.sin(5 * angle) - 0.057 * Math.cos(lock(angle, 0))
      const arc = (1 - t) * Math.acos((hairline + uneven - 0.14) / 0.934)
      const sweep = angle - 0.32 * Math.sin(2.76 * t) * (0.65 + 0.35 * front) - 0.52 * t * t
      const wave = lock(angle, t)
      const ridge = 0.011 + 0.023 * Math.cos(wave) + 0.008 * Math.sin(2 * wave + 5 * t)
      const radius = Math.sin(arc) * (row ? 1 : 0.92)
      return [
        (0.742 + ridge) * radius * Math.sin(sweep) + 0.031 * t,
        0.14 + (0.932 + 0.039 * radius) * Math.cos(arc) + (ridge + 0.029 * side) * radius,
        -0.064 + (0.854 + ridge) * radius * Math.cos(sweep) - 0.029 * t,
      ]
    },
    (x, y, z, i) => {
      const t = Math.max(0, Math.floor(i / sides) - 1) / (rows - 2)
      const wave = lock(((i % sides) * Math.PI * 2) / sides, t)
      const rough = smoothstep(fb(11 * x - 6 * z, 23 * y + 7 * z), -0.75, 0.75)
      const comb = (0.5 + 0.5 * Math.cos(wave - 0.62)) * (1 - t * t)
      const wash = dab(x + 0.49, y - 0.57 - 0.51 * x, 0.27, 0.14) * smoothstep(z, -0.12, 0.35)
      return pigment
        .copy(soot)
        .lerp(grey, 0.06 * rough + comb * (0.14 + 0.24 * rough))
        .lerp(reflection, wash * (0.07 + 0.37 * rough * comb))
    }
  )
  bind(hair, 3, 3)
  hair.setAttribute('art', new BufferAttribute(new Float32Array(hair.attributes.position.count * 3), 3))
  return hair.applyMatrix4(frame)
}

// Measure along the actual flexed limb. The two shins have quite
// different slopes, and the palms turn independently of the forearms.
function lowerLimb(start, end, side, arm) {
  const origin = new Vector3(...start)
  const axis = new Vector3(...end).sub(origin)
  const length = axis.length()
  axis.normalize()
  const delta = new Vector3()
  return (p, dye, grain) => {
    delta.subVectors(p, origin)
    const projection = delta.dot(axis)
    const u = projection / length
    if (u <= -0.18 || u >= 0.91) return
    delta.addScaledVector(axis, -projection).normalize()
    const outer = delta.x * side
    const mask = smoothstep(u, -0.18, -0.04) * (1 - smoothstep(u, 0.72, 0.91))
    const joint = dab(outer - 0.12, u, 0.72, 0.134) * (arm ? -delta.z : delta.z)
    const muscle = arm
      ? dab(outer - 0.6 + 0.68 * u, u - 0.36, 0.33, 0.31)
      : dab(outer + 0.28, u - 0.37, 0.78, 0.23) * Math.max(0, -delta.z)
    const tendon = dab(outer - 0.22, u - 0.57, 0.22, 0.38) * Math.max(0, delta.z)
    p.addScaledVector(delta, mask * (0.006 * muscle + 0.003 * tendon + 0.005 * joint))
    dye
      .lerp(umber, mask * Math.max(0, joint) * 0.56)
      .lerp(grey, mask * muscle * 0.32)
      .multiplyScalar(1 + mask * (0.19 * tendon + 0.09 * muscle) * (1 + grain))
  }
}

function palm(wrist, knuckle, side) {
  const origin = new Vector3(...wrist)
  const along = new Vector3(...knuckle).sub(origin).normalize()
  const inward = new Vector3(-side, 0, 0.18)
  inward
    .addScaledVector(along, -inward.dot(along))
    .normalize()
    .applyAxisAngle(along, -0.07 * side)
  const across = new Vector3().crossVectors(inward, along).multiplyScalar(-side)
  const v = new Vector3()
  return (p, dye, grain) => {
    v.subVectors(p, origin)
    const u = v.dot(along)
    const x = v.dot(across)
    const pad = dab(x + 0.023, u - 0.045, 0.016, 0.027)
    const hollow = dab(x - 0.006, u - 0.049 + 0.24 * x, 0.019, 0.012)
    const ridge = dab(x, u - 0.079 + 0.17 * x, 0.036, 0.014)
    const inside = smoothstep(v.dot(inward), -0.009, 0.012)
    p.addScaledVector(inward, inside * (0.003 * pad - 0.002 * hollow) + (inside - 0.5) * 0.004 * ridge)
    dye
      .lerp(umber, inside * (0.42 * pad + 0.33 * ridge))
      .multiplyScalar(1 - 0.23 * inside * hollow + (0.18 + 0.1 * grain) * ridge)
  }
}

function sculpt(w, a) {
  const { o, b, body } = a
  const skin = o.geometry.clone()
  const { position, joints, color: pigment } = skin.attributes
  const p = new Vector3()
  const head = new Vector3(...body.face.origin)
  const dye = soot.clone()
  const { pelvis, hips, theta, yaw, dip } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const twist = Math.sin(yaw)
  const reliefs = []
  for (const { id, elbow, wrist, knuckle, d } of body.arms) {
    reliefs[id] = reliefs[id + 1] = lowerLimb(elbow, wrist, d, true)
    reliefs[id + 2] = palm(wrist, knuckle, d)
  }
  for (const { thigh, knee, ankle, d } of body.legs) {
    reliefs[thigh] = reliefs[thigh + 1] = lowerLimb(knee, ankle, d, false)
  }
  let reachedEyes = false
  for (let i = 0; i < position.count; i++) {
    let joint = joints.getX(i)
    reachedEyes ||= joint === 4
    if (joint === 3 && joints.getY(i) === 2) {
      // The blended neck precedes the eyes. The old hair has the same joints.
      if (reachedEyes) continue
      joints.setXYZ(i, 2, 3, 255 - joints.getZ(i))
      joint = 2
    }
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const front = smoothstep(z, 0.07, 0.65)
      const grain = fb(14 * x + 8 * z, 18 * y - 5 * z)
      const side = Math.abs(x)
      const hollow = front * dab(side - 0.43, y + 0.36 + 0.36 * (side - 0.43), 0.17, 0.13)
      const cheek = front * dab(side - 0.418, y + 0.212 - 0.39 * (side - 0.39), 0.145, 0.079)
      const fold = front * dab(side - 0.205 + 0.48 * (y + 0.38), y + 0.38, 0.036, 0.091)
      const jaw = smoothstep(z, -0.39, 0.16) * dab(side - 0.47, y + 0.532 + 0.34 * z, 0.14, 0.16)
      const ridge = front * dab(side - 0.263, y - 0.216 + 0.22 * (side - 0.263), 0.212, 0.055)
      const bridge = smoothstep(z, 0.58, 0.77) * dab(x + 0.038, y + 0.118, 0.101, 0.24)
      const temple = smoothstep(z, -0.09, 0.32) * dab(x + 0.52, y - 0.12 - 0.8 * (x + 0.52), 0.116, 0.104)
      const orbit = front * dab(side - 0.262, y - 0.02, 0.165, 0.108)
      const eye = joint >= 4 && joint <= 6
      // Lower cheek and jaw recede as the brow turns down into shadow.
      p.z += 0.046 * bridge - 0.037 * hollow + 0.034 * cheek - 0.014 * fold + 0.022 * ridge
      p.x *= 1 - 0.058 * smoothstep(-y, 0.48, 0.94) + 0.053 * jaw - 0.045 * hollow
      p.applyMatrix4(b[28])
      dye
        .lerp(soot, eye ? 0.77 : 0.58)
        .lerp(umber, eye ? 0 : 0.09 + 0.24 * bridge + 0.22 * cheek)
        .lerp(grey, 0.38 * jaw)
        .lerp(reflection, eye ? 0 : temple * (0.26 + 0.28 * grain) + 0.065 * bridge + 0.099 * ridge)
        .multiplyScalar(0.81 + 0.18 * grain - 0.21 * orbit - 0.2 * hollow - 0.22 * fold + 0.14 * cheek)
    } else {
      const { x, y, z } = p
      const h = c * (y - pelvis) + s * z - x * dip
      const depth = c * z - s * (y - pelvis) + x * twist
      const side = Math.abs(x - hips * (1 - 2.3 * h))
      const rear = 1 - smoothstep(depth, -0.084, -0.02)
      const grain = fb(34 * x + 12 * depth, 24 * h - 7 * depth)
      const shoulder = rear * dab(side - 0.089 - 0.52 * (h - 0.42), h - 0.432, 0.064, 0.117)
      const column = rear * dab(side, h - 0.319, 0.027, 0.24)
      const loin = rear * dab(side - 0.081, h - 0.216, 0.073, 0.113)
      const hip = rear * dab(side - 0.103, h - 0.072 + 0.26 * side, 0.078, 0.063)
      const nape =
        (1 - smoothstep(depth, -0.036, 0.012)) * dab(x + 0.021, h - 0.566 + 0.46 * x, 0.084, 0.079)
      const cord = dab(side - 0.047 - 0.22 * (h - 0.58), h - 0.573, 0.02, 0.076)
      const ridge = rear * dab(side - 0.097, h - 0.429 - 0.49 * (side - 0.085), 0.089, 0.027)
      const upper = joint <= 2
      if (upper) {
        // Continue the shoulder blade into the lumbar hollow and pelvic crest.
        const relief =
          0.013 * shoulder - 0.006 * column - 0.008 * loin + 0.007 * hip + 0.009 * nape + 0.005 * ridge
        p.y += s * relief
        p.z -= c * relief
        if (joints.getY(i) === 3) {
          const join = smoothstep(h, 0.617, 0.728)
          p.x *= 1 + 0.072 * cord
          p.lerp(head, 0.27 * join)
          joints.setZ(i, Math.round(MathUtils.lerp(joints.getZ(i), 255, join)))
        }
      }
      dye
        .lerp(soot, 0.61)
        .lerp(grey, upper ? 0.22 * shoulder + 0.25 * nape : 0.12)
        .lerp(umber, 0.16 * hip + 0.11 * shoulder)
        .multiplyScalar(0.79 + 0.23 * grain - 0.16 * column + 0.14 * ridge + 0.11 * cord)
      reliefs[joint]?.(p, dye, grain)
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  setHair(a, skin, croppedHair(w, b[28]))
}

export function roper(w, o, ahead) {
  const a = o.actor
  // Pivot at the base of the skull, in the bent neck. Keep the shared
  // bend template unchanged for everybody else on the bridge.
  const [x, y, z] = a.body.face.origin
  a.body = { ...a.body, neck: [x, y - 0.052, z - 0.074] }
  const { b, body, character } = a
  const [period, at] = character.cue
  sculpt(w, a)
  a.focusTarget = ahead
  a.restBend = -0.044
  a.restPitch = 0.061
  a.restYaw = -0.13
  a.restTilt = -0.036
  character.clutch = 0.33
  b[27].elements.splice(12, 4, 0.29, 0.38, 0.26, 8.36)
  b[30].elements.splice(8, 4, -0.73, -0.55, -0.36, -0.22)

  const fingers = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const seat = new Vector3()
  const aim = new Vector3()
  const offset = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  let draw = 0
  let release = 0
  let slack = 0
  a.elbowDirection = { '-1': [-0.82, -0.23, 0.32], 1: [0.57, -0.82, -0.21] }
  a.carry = (side, wrist, target) => {
    const near = side > 0
    if (near) {
      seat.set(0.235 - 0.018 * draw, 0.646 + 0.039 * draw - 0.023 * release, 0.615 - 0.023 * slack)
      aim.set(0.078 - 0.19 * draw, -0.74 - 0.19 * slack, 0.67 - 0.21 * slack)
    } else {
      seat.set(-0.205 - 0.012 * slack, 0.541 - 0.027 * draw + 0.012 * release, 0.586 + 0.046 * draw)
      aim.set(0.081, -0.98, 0.21 + 0.19 * release + 0.29 * draw)
    }
    aim.normalize()
    turn.setFromUnitVectors(fingers[Number(near)], aim)
    turn.premultiply(
      roll.setFromAxisAngle(aim, near ? -0.27 - 0.24 * draw + 0.21 * slack : 0.24 - 0.16 * release)
    )
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const u = euclideanModulo(t, period) - at
    // The hauler stands higher. Lift the chest under the chin to meet
    // his glance, then let the fingers uncurl after the shoulders fall.
    const fix = pulse(u, -1.53, -0.81, 0.12, 0.97)
    const lift = pulse(u, -1.35, -0.53, 0.05, 0.97)
    draw = pulse(u, -1.13, -0.43, -0.12, 0.46)
    release = pulse(u, 0.1, 0.64, 0.91, 1.76)
    slack = pulse(u, 0.32, 1.1, 1.44, 2.38)
    return {
      fix,
      yaw: -0.032 * fix - 0.034 * release,
      pitch: -0.097 * fix + 0.082 * release,
      tilt: 0.036 * lift + 0.028 * draw - 0.031 * release,
      incline: -0.022 * lift - 0.021 * draw + 0.043 * release,
      brow: 0.16 * fix - 0.24 * release,
      squint: 0.24 * release,
      blink: 0.42 * pulse(u, 0.24, 0.52, 0.57, 0.95),
      smile: -0.096 * draw - 0.164 * release,
      breath: 0.36 * draw - 0.38 * release,
      part: 0.062 * draw,
      leftCurl: 0.095 * lift - 0.115 * release,
      rightCurl: 0.224 * draw - 0.14 * slack,
    }
  }
}
