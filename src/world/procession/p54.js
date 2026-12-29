import { BufferAttribute, MathUtils, Matrix3, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { setHair } from './portrait.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { eyes } from '../acting.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Седой бурлак',
  build: [0.91, -0.57, 0.47, -0.61],
  face: [-0.32, 0.41, 0.86, 0.74, 0.66, 0.83, -0.34, -0.56],
  tones: [0.76, -0.51, 0.39, 0.53, 0.22],
  look: -0.46,
  pitch: 0.88,
  brace: 0.37,
  voice: 'groan',
  rate: 0.74,
  breath: 5.23,
}

const { smoothstep: smooth, euclideanModulo: modulo } = MathUtils
const patch = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const soot = color(0x27251e)
const clay = color(0x765d48)
const slate = color(0x666558)
const ash = color(0xb2b0a0)

function crown(w, head) {
  const rows = w.cpu ? 22 : 32
  const sides = w.cpu ? 48 : 88
  const dye = soot.clone()
  const hair = new Forms()
  // The little light mark over the rear rank is all that survives at
  // panel scale. Continue its sweep into the shadow behind the ear.
  function scalp(angle, t, lift) {
    const front = Math.cos(angle)
    const side = Math.sin(angle)
    const temple = smooth(front, 0.1, 0.51) * Math.exp(-(((Math.abs(side) - 0.63) / 0.21) ** 2))
    const edge =
      0.11 +
      0.5 * Math.max(0, front) +
      0.56 * Math.min(0, front) +
      0.16 * temple +
      0.022 * Math.sin(9 * angle) +
      0.013 * Math.sin(17 * angle + 0.9)
    const arc = (1 - t) * Math.acos((edge - 0.14) / 0.934)
    const sweep = angle + 0.14 * Math.sin(Math.PI * t) * (0.7 + 0.3 * front)
    const r = Math.max(0.001, Math.sin(arc))
    const hairline = smooth(front, 0.29, 0.94) * (1 - smooth(t, 0, 0.14))
    const ridge =
      0.017 * Math.sin(16 * angle + 7 * t + 1.3 * Math.sin(5 * angle)) * r + lift - 0.037 * hairline
    return [
      (0.747 + ridge) * r * Math.sin(sweep) - 0.032 * t,
      0.14 + (0.947 + ridge) * Math.cos(arc),
      -0.067 + (0.861 + ridge) * r * Math.cos(sweep),
    ]
  }
  rings(
    hair,
    rows,
    sides,
    (row, angle) => scalp(angle, Math.max(0, row - 1) / (rows - 2), row ? 0 : -0.092),
    (x, y, z) => {
      const line = 15 * Math.atan2(x, z) - 8 * y + 1.2 * Math.sin(6 * x + 4 * y)
      const fiber = 0.5 + 0.5 * Math.sin(line)
      const fleck = fb(13 * x + 5 * z, 18 * y - 7 * z)
      const temple = patch(x + 0.56, y - 0.49, 0.25, 0.27) * smooth(z, -0.34, 0.28)
      const edge = patch(x + 0.21, y - 0.97, 0.38, 0.17) * smooth(z, -0.49, 0.12)
      const silver = smooth(fleck + 0.31 * fiber, 0.08, 0.71) * (0.61 * temple + 0.52 * edge)
      return dye
        .copy(soot)
        .lerp(slate, 0.15 + 0.31 * fiber)
        .lerp(ash, silver)
    }
  )
  // Flattened locks, with both ends tucked into the scalp. The tips
  // follow the hairline while the roots turn towards the crown.
  const steps = w.cpu ? 10 : 17
  const facets = w.cpu ? 6 : 10
  for (const [angle, length, width, light] of [
    [-0.18, 0.72, 0.136, 0.46],
    [-0.57, 0.58, 0.111, 0.68],
    [-0.96, 0.62, 0.134, 0.56],
    [-1.32, 0.48, 0.115, 0.39],
    [-1.93, 0.45, 0.094, 0.17],
    [-2.47, 0.53, 0.134, 0.12],
    [3.05, 0.38, 0.139, 0.13],
    [2.37, 0.54, 0.127, 0.08],
    [1.86, 0.49, 0.104, 0.11],
    [1.18, 0.51, 0.13, 0.19],
    [0.58, 0.61, 0.107, 0.21],
  ]) {
    rings(
      hair,
      steps,
      facets,
      (row, arc) => {
        const u = row / (steps - 1)
        const swell = 0.07 + 0.93 * Math.sin(Math.PI * u)
        const bend = -0.19 * u + 0.055 * Math.sin(5 * u + angle)
        const azimuth = angle + bend + width * Math.sin(arc) * Math.sqrt(swell)
        const lift = (0.033 * Math.cos(arc) + 0.013) * swell - 0.02
        return scalp(azimuth, 0.006 + length * u, lift)
      },
      (x, y, z, i) => {
        const crest = Math.max(0, Math.cos((2 * Math.PI * (i % facets)) / facets))
        const drag = fb(9 * x - 5 * y, 12 * z + 3 * y)
        return dye
          .copy(soot)
          .lerp(slate, 0.18 + 0.14 * crest)
          .lerp(ash, light * crest * (0.57 + 0.37 * drag))
      }
    )
  }
  const g = mergeGeometries(hair.shapes)
  bind(g, 3)
  g.setAttribute('art', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  return g.applyMatrix4(head)
}

function portrait(w, a) {
  const { o, b, body } = a
  const skin = o.geometry.clone()
  const { position, joints, color: pigment } = skin.attributes
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  const turn = Math.sin(body.yaw)
  const p = new Vector3()
  const dye = soot.clone()
  const forearms = []
  for (const { id, elbow, wrist } of body.arms) {
    const start = new Vector3(...elbow)
    const axis = new Vector3(...wrist).sub(start)
    const across = new Vector3(0, 0, 1).cross(axis).normalize()
    const front = axis.clone().cross(across).normalize()
    forearms[id + 1] = { start, axis, across, front }
  }
  const local = new Vector3()
  let face = false
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const link = joints.getY(i)
    const weight = joints.getZ(i) / 255
    face ||= bone === 3 && link === 3
    // The hair follows the face. The neck also blends bones 3 and 2.
    if (face && bone === 3 && link === 2) continue
    if (!face && bone === 3 && link === 2) joints.setXYZ(i, 2, 3, 255 - joints.getZ(i))
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (face && bone >= 3 && bone <= 12) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const lit = smooth(z, 0.13, 0.67)
      const temple = patch(x + 0.51, y - 0.22, 0.13, 0.19) * lit
      const bridge = patch(x + 0.021, y + 0.08, 0.09, 0.24) * smooth(z, 0.59, 0.84)
      const socket = patch(Math.abs(x) - 0.26, y - 0.016, 0.15, 0.103) * lit
      const cheek = patch(Math.abs(x) - 0.39, y + 0.23, 0.16, 0.107) * lit
      const hollow = patch(Math.abs(x) - 0.39, y + 0.39, 0.16, 0.084) * lit
      const brow = patch(x + 0.26, y - 0.15 + 0.2 * (x + 0.23), 0.18, 0.043) * lit
      const orbit = Math.abs(x) - 0.26
      const bag = patch(orbit, y + 0.101 - 1.32 * orbit * orbit, 0.147, 0.048) * lit
      const furrow = patch(x - 0.016, y - 0.34 + 0.3 * x * x + 0.039 * x, 0.34, 0.026) * lit
      const jowl = patch(Math.abs(x) - 0.32, y + 0.535 + 0.22 * x, 0.12, 0.137) * lit
      const grain = fb(15 * x + 8 * z, 18 * y - 5 * z)
      const eye = bone >= 4 && bone <= 6
      const highlight = (0.67 * temple + 0.44 * brow + 0.37 * bridge) * (0.61 + 0.4 * grain)
      p.x *= 1 - 0.067 * smooth(-y, 0.22, 0.84)
      p.z += 0.04 * bridge + 0.037 * cheek - 0.041 * hollow + 0.02 * bag - 0.014 * furrow
      p.x += Math.sign(x) * 0.029 * jowl
      p.y -= 0.021 * jowl
      p.applyMatrix4(b[28])
      dye
        .lerp(soot, eye ? (bone === 4 ? 0.75 : 0.34) : 0.5)
        .lerp(clay, eye ? 0 : 0.22 * cheek)
        .lerp(slate, eye ? 0 : 0.24 * bag + 0.13 * jowl)
        .lerp(ash, eye ? 0 : highlight)
        .multiplyScalar(0.82 + 0.23 * grain - 0.21 * socket - 0.1 * hollow - 0.19 * furrow)
    } else {
      const { x, y, z } = p
      const h = c * (y - body.pelvis) + s * z - x * body.dip
      const depth = c * z - s * (y - body.pelvis) + x * turn
      const back = 1 - smooth(depth, -0.096, -0.026)
      const side = Math.abs(x)
      const blade = back * patch(side - 0.092 - 0.3 * (h - 0.4), h - 0.411, 0.056, 0.103)
      const spine = back * patch(x, h - 0.298, 0.025, 0.212)
      const loins = back * patch(side - 0.076, h - 0.205, 0.083, 0.111)
      const crest = back * patch(side - 0.104, h - 0.087 + 0.27 * side, 0.071, 0.051)
      const grain = fb(34 * x + 17 * depth, 32 * h - 6 * depth)
      // Keep the relief continuous where subdivision swaps the two joints.
      const trunk = MathUtils.lerp(Number(bone <= 2), Number(link <= 2), weight)
      const collar =
        trunk * smooth(depth, 0.014, 0.08) * patch(side - 0.085, h - 0.458 - 0.29 * side, 0.079, 0.022)
      const tendon = back * trunk * patch(side - 0.04 - 0.11 * h, h - 0.305, 0.033, 0.134)
      if (trunk) {
        // The medial edge of the blade eases into the waist above the pelvis.
        const relief =
          trunk * (0.012 * blade - 0.005 * spine - 0.007 * loins + 0.006 * crest) +
          0.005 * tendon -
          0.004 * collar
        p.y += s * relief
        p.z -= c * relief
      }
      const upper = smooth(depth, -0.07, 0.034) * patch(x + 0.104, h - 0.442 + 0.28 * x, 0.05, 0.067)
      const shoulder = upper * (0.23 + 0.77 * trunk)
      dye
        .lerp(soot, 0.59)
        .lerp(clay, 0.19 * blade + 0.22 * crest + 0.19 * tendon)
        .lerp(slate, (0.45 + 0.39 * grain) * shoulder + 0.16 * collar)
        .multiplyScalar(0.86 + 0.22 * grain - 0.14 * spine)
      const forearm = forearms[bone] ?? forearms[link]
      if (forearm) {
        // A narrow raised stroke over the forearm tapers before the wrist.
        const { start, axis, across, front } = forearm
        local.copy(p).sub(start)
        const u = local.dot(axis) / axis.lengthSq()
        const ridge =
          smooth(local.dot(front), 0.01, 0.037) *
          patch(local.dot(across) - 0.021 * (u - 0.54), u - 0.56, 0.015, 0.25)
        p.addScaledVector(front, 0.0035 * ridge)
        dye.lerp(clay, ridge * (0.33 + 0.17 * grain))
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }

  setHair(a, skin, crown(w, b[28]))
}

export function hauler(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  const answer = ahead?.character.cue[1]
  for (const [key, template] of w.poses) {
    if (template === o) w.poses.set(key, o.clone(false))
  }
  portrait(w, a)

  // Keep the rear row clear of the other man's near shoulder through his
  // answering gesture. The stagger still falls within the last paving bay.
  o.position.x -= 0.215
  o.position.z -= 0.067
  if (a.collider != null) {
    w.blocks[a.collider][0] = o.position.x
    w.blocks[a.collider][1] = o.position.z
  }
  o.rotation.y = 1.42
  const aimFrame = new Matrix3()
  const focus = new Vector3()
  const displacement = new Vector3()
  const bindFace = new Vector3(...body.face.origin)
  // Sight measures the ray from the bind pose. At this distance, the
  // movement of his own head can put the other man's face behind that point.
  a.focusTarget =
    ahead &&
    (() => {
      aimFrame.setFromMatrix4(o.matrixWorld)
      displacement
        .copy(bindFace)
        .sub(a.headPoint ?? bindFace)
        .applyMatrix3(aimFrame)
      return eyes(ahead, focus).add(displacement)
    })
  a.restBend = -0.48
  a.restPitch = -0.207
  a.restYaw = -0.86
  a.restTilt = -0.039
  a.yaw = -0.66
  a.pitch = 0.35
  character.clutch = 0.31
  character.breath = period / 3
  b[27].elements.splice(12, 4, 0.42, 0.41, 0.33, 8.44)
  b[30].elements.splice(8, 4, -0.42, -0.24, -0.31, -0.08)

  const rest = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const seat = new Vector3()
  const aim = new Vector3()
  const offset = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  let draw = 0
  let fall = 0
  let lift = 0
  a.elbowDirection = { '-1': [-0.58, -0.69, -0.42], 1: [0.7, -0.63, -0.36] }
  a.carry = (side, wrist, target) => {
    const left = side < 0
    if (left) {
      seat.set(-0.248 + 0.014 * draw, 0.56 + 0.044 * draw - 0.027 * fall, 0.483 + 0.029 * draw)
      aim.set(0.071 - 0.093 * draw, -0.99, 0.14 + 0.16 * draw)
    } else {
      seat.set(
        0.227 - 0.012 * draw,
        0.603 + 0.03 * draw - 0.028 * fall + 0.043 * lift,
        0.386 - 0.036 * fall + 0.024 * lift
      )
      aim.set(-0.096 - 0.12 * draw - 0.14 * lift, -0.94, 0.19 - 0.12 * fall + 0.28 * lift)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(!left)], aim)
    turn.premultiply(
      roll.setFromAxisAngle(aim, left ? -0.18 - 0.19 * draw : 0.16 + 0.26 * fall - 0.33 * lift)
    )
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const phase = modulo(t, period)
    const time = phase - at
    const inhale = pulse(time, -1.28, -0.58, -0.26, 0.14)
    const wait = pulse(time, -0.74, -0.24, 0.27, 0.68)
    const expel = pulse(time, -0.11, 0.31, 0.49, 1.34)
    const watch = pulse(time, -1.35, -0.77, 0.48, 1.72)
    const returnToRest = pulse(time, 0.56, 1.02, 1.33, 2.16)
    // At the roper's sigh he listens, starts to raise one hand, then
    // lets it drop. The fingers uncurl a little later than the wrist.
    const lag = answer == null ? -1 : phase - answer
    const listen = pulse(lag, 0.08, 0.44, 0.72, 1.48)
    lift = pulse(lag, 0.28, 0.87, 1.03, 1.76)
    const loosen = pulse(lag, 0.83, 1.31, 1.58, 2.23)
    draw = 0.84 * inhale + 0.16 * wait
    fall = 0.74 * expel + 0.26 * returnToRest
    a.restYaw = -0.86 * (1 - watch - 0.34 * listen)
    return {
      fix: ahead ? 0.92 * watch + 0.39 * listen : 0,
      yaw: 0.144 * watch - 0.07 * returnToRest,
      pitch: -0.083 * inhale + 0.085 * expel + 0.057 * loosen,
      tilt: 0.039 * wait - 0.053 * returnToRest - 0.065 * listen,
      incline: -0.029 * inhale + 0.036 * expel,
      brow: 0.14 * watch - 0.26 * expel + 0.18 * listen,
      smile: -0.23 * wait + 0.085 * returnToRest,
      squint: 0.16 * wait + 0.21 * expel,
      blink: 0.31 * pulse(time, 0.52, 0.76, 0.81, 1.04),
      breath: 0.38 * inhale - 0.38 * expel + 0.18 * listen - 0.21 * loosen,
      part: 0.065 * wait,
      leftCurl: 0.19 * wait - 0.12 * returnToRest,
      rightCurl: 0.14 * inhale - 0.17 * expel + 0.18 * lift - 0.23 * loosen,
    }
  }
}
