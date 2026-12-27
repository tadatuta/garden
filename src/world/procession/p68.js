import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { clamp, color } from '../../paint.js'
import { eyes } from '../acting.js'
import { bind, pulse } from '../rig.js'
import { placeParts, rings } from '../sculpt.js'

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

function crown(w, a) {
  const { face } = a.body
  const form = new Forms()
  const rows = w.cpu ? 25 : 37
  const sides = w.cpu ? 56 : 93
  const paint = charcoalBlack.clone()
  const scalp = rings(
    form,
    rows,
    sides,
    (i, angle) => {
      const t = Math.max(0, i - 1) / (rows - 2)
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const hairline = 0.21 + 0.34 * Math.max(0, front) + 0.75 * Math.min(0, front)
      const edge = 0.022 * Math.sin(11 * angle) + 0.012 * Math.cos(23 * angle - 1)
      const arc = Math.acos((hairline + edge - 0.14) / 0.95) * (1 - t)
      const sweep = angle + 0.19 * t * Math.sin(angle - 0.68)
      const furrow = 0.013 * Math.sin(26 * angle + 4.1 * t + 1.4 * Math.cos(t * 8 - 3 * angle))
      const r = Math.max(0.001, Math.sin(arc)) * (i ? 1 + furrow : 0.89)
      return [
        0.746 * r * Math.sin(sweep) - 0.034 * t,
        0.14 + 0.964 * Math.cos(arc) + 0.037 * side * r - (i ? 0 : 0.025),
        -0.06 + 0.876 * r * Math.cos(sweep) - 0.039 * t,
      ]
    },
    (x, y, z) => {
      const wash = stroke(x + 0.24, y - 0.84 + 0.12 * z, 0.41, 0.23)
      const grain = 0.12 * Math.sin(46 * x - 33 * z + 7 * y) + 0.064 * Math.cos(57 * y + 32 * z)
      return paint
        .copy(charcoalBlack)
        .lerp(umber, 0.13 + 0.24 * wash)
        .multiplyScalar(0.85 + grain)
    }
  )
  bind(scalp, face.slot)
  const art = new BufferAttribute(new Float32Array(3 * scalp.attributes.position.count), 3)
  scalp.setAttribute('art', art)
  placeParts(form, 0, face.origin, face.angles, [face.h * 1.014, face.h, face.h])
  return scalp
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
  const hair = (i) => joints.getX(i) === 3 && joints.getY(i) === 2 && joints.getZ(i) === 0
  const index = skin.index.array
  const visible = []
  for (let i = 0; i < index.length; i += 3) {
    const first = index[i],
      second = index[i + 1],
      third = index[i + 2]
    if (!(hair(first) && hair(second) && hair(third))) visible.push(first, second, third)
  }
  skin.setIndex(visible)
  for (let i = 0; i < position.count; i++) {
    if (hair(i)) continue
    const slot = joints.getX(i)
    const other = joints.getY(i)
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
      const grain = 0.83 + 0.14 * Math.sin(37 * y + 12 * x) + 0.087 * Math.cos(52 * z - 36 * x)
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
          .multiplyScalar(0.97 + 0.29 * fire)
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
      const grain = 0.88 + 0.11 * Math.sin(64 * height + 22 * across) + 0.072 * Math.cos(93 * z - 15 * x)
      paint
        .lerp(umber, 0.54)
        .lerp(charcoalBlack, 0.44 + 0.19 * back * furrow + 0.11 * back * waist)
        .lerp(ochre, clamp(stain * grain))
        .multiplyScalar(grain)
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
        point.y += s * width * back * volume
        point.z -= c * width * back * volume
      }
      if (nape) {
        const join = smooth(height, 0.64, 0.719)
        point.lerp(head, 0.33 * join)
        joints.setZ(i, Math.round(MathUtils.lerp(joints.getZ(i), slot === 2 ? 255 : 0, join)))
      }
      position.setXYZ(i, point.x, point.y, point.z)
    }
    pigment.setXYZ(i, paint.r, paint.g, paint.b)
  }
  skin.computeVertexNormals()
  const scalp = crown(w, a)
  o.geometry = mergeGeometries([skin, scalp])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  skin.dispose()
  scalp.dispose()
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
  const targetFace = new Vector3()
  if (ahead) {
    a.focusTarget = () => {
      eyes(ahead, targetFace)
      targetFace.y -= 0.08
      return targetFace
    }
  }

  let gather = 0
  let loosen = 0
  const cue = {}
  a.study = (t) => {
    const phase = MathUtils.euclideanModulo(t, period)
    const call = MathUtils.euclideanModulo(t - (ahead?.character?.cue?.[1] ?? 2.88), period)
    const notice = pulse(call, 0.18, 0.73, 1.24, 2.56)
    const lift = pulse(call, 0.43, 1.02, 1.6, 2.87)
    const inhale = pulse(phase, exhale - 1.18, exhale - 0.47, exhale - 0.14, exhale + 0.19)
    const strain = pulse(phase, exhale - 0.55, exhale + 0.01, exhale + 0.44, exhale + 1.36)
    const release = pulse(phase, exhale + 0.17, exhale + 0.57, exhale + 0.94, exhale + 1.85)
    gather = 0.78 * strain + 0.26 * lift
    loosen = release
    cue.fix = ahead ? 0.62 * notice : 0
    cue.yaw = -0.056 * lift + 0.041 * strain
    cue.pitch = -0.096 * lift + 0.091 * strain - 0.044 * release
    cue.tilt = -0.057 * lift + 0.032 * release
    cue.incline = -0.042 * lift + 0.031 * strain
    cue.brow = 0.23 * notice + 0.09 * inhale - 0.24 * strain
    cue.squint = 0.24 * strain + 0.07 * lift
    cue.blink = 0.56 * pulse(call, 1.41, 1.82, 1.91, 2.32)
    cue.smile = -0.18 * strain + 0.08 * release
    cue.breath = 0.39 * inhale - 0.38 * release
    cue.part = 0.14 * inhale + 0.068 * strain
    cue.leftCurl = 0.19 * strain - 0.1 * release
    cue.rightCurl = 0.23 * strain - 0.16 * release
    return cue
  }

  a.elbowDirection = { '-1': [-0.72, -0.79, -0.25], 1: [0.58, -0.91, -0.29] }
  const fingers = body.arms.map(({ knuckle, wrist }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const position = new Vector3()
  const direction = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  // Draw the hand nearest the horse back during the sigh. The far arm
  // hangs below the tilted shoulder and opens again after the release.
  a.carry = (side, wrist, target) => {
    const near = side > 0
    if (near) {
      position.set(0.276 - 0.013 * gather, 0.476 + 0.081 * gather, 0.539 - 0.089 * gather)
      direction.set(-0.11, -0.78 + 0.37 * gather, 0.61)
    } else {
      position.set(-0.26 - 0.024 * loosen, 0.418 + 0.035 * gather, 0.46 + 0.024 * loosen)
      direction.set(-0.19, -0.95, 0.23 + 0.14 * loosen)
    }
    direction.normalize()
    turn.setFromUnitVectors(fingers[Number(near)], direction)
    turn.premultiply(roll.setFromAxisAngle(direction, near ? -0.58 - 0.28 * gather : 0.33))
    position.sub(direction.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(position).premultiply(b[2])
  }
}
