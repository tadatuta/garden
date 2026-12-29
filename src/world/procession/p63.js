import { Color, MathUtils, Quaternion, Vector3 } from 'three'
import { clamp, color, fb } from '../../paint.js'
import { eyes } from '../acting.js'
import { pulse } from '../rig.js'

export default {
  name: 'Согбенный паломник',
  build: [0.43, -0.58, -0.58, 0.1],
  face: [-0.28, -0.56, 0.5, -0.19, 0.58, 0.39, -0.34, 0.36],
  tones: [-0.77, -0.37, -0.72, 0.21, -0.4],
  look: 0.04,
  pitch: 0.56,
  brace: 0.61,
  voice: 'sigh',
  rate: 0.83,
  breath: 4.36,
}

const smooth = MathUtils.smoothstep
const spot = (x, y, rx, ry) => Math.exp(-((x / rx) ** 2) - (y / ry) ** 2)
const shadow = color(0x271e1c)
const ash = color(0x302b25)
const ember = color(0x9c542f)
const ochre = color(0xf1cb79)
const scumble = color(0x6d5140)
const umber = color(0x392721)
const slate = color(0x454747)

function portrait(a) {
  const { o, b, body } = a
  const g = o.geometry.clone()
  const headScale = 0.82
  const face = { ...body.face, h: body.face.h * headScale }
  a.body = { ...body, face }
  g.sitter = a.body
  const { position, normal, joints, color: pigment } = g.attributes
  const { theta, dip, yaw, pelvis, arms } = body
  const c = Math.cos(theta),
    s = Math.sin(theta)
  const crown = new Vector3(...face.origin)
  const wrist = new Vector3(...arms[1].wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...arms[1].elbow))
    .normalize()
  // Match the slight inward roll of the open hand in extremities.js.
  const across = new Vector3()
    .crossVectors(along, new Vector3(-1, 0, 0.18))
    .normalize()
    .applyAxisAngle(along, -0.07)
  const palm = new Vector3().crossVectors(across, along)
  const p = new Vector3(),
    q = new Vector3(),
    n = new Vector3(),
    dye = new Color()
  let inLocks = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const other = joints.getY(i)
    const { x, y, z } = p.fromBufferAttribute(position, i)
    const brush = fb(45 * x + 13 * z, 26 * y - 11 * z)
    n.fromBufferAttribute(normal, i)
    dye.fromBufferAttribute(pigment, i)
    // The neck precedes the portrait in the merged mesh. The locks at
    // the nape also share some chest weight, right down to their ends.
    const hair = joint === 3 && other === 2 && (inLocks || joints.getZ(i) === 0)
    inLocks ||= hair
    const neck = (joint === 2 && other === 3) || (joint === 3 && other === 2 && !hair)
    if (joint >= 3 && joint <= 12 && !neck) {
      const { x: u, y: h, z: v } = q.copy(p).applyMatrix4(b[29])
      const temple = Math.abs(u)
      const front = smooth(v, 0.19, 0.68)
      // Round the occiput into the nape and draw the cheeks in below
      // the arch. Keep the lips and eyelids in their expression frame.
      const vault = smooth(h, 0.31, 1.08)
      const hollow = front * spot(temple - 0.43, h + 0.36, 0.113, 0.128)
      q.x *= 1 + 0.025 * vault - 0.061 * hollow
      q.y -= 0.032 * vault
      q.z -= 0.052 * spot(v + 0.75, h - 0.24, 0.43, 0.47) + 0.036 * hollow
      p.copy(q).multiplyScalar(face.h).applyMatrix4(face.frame)
      if (hair) {
        const grain = fb(12 * u + 5 * v, 3 * h - 7 * v)
        const ridge = spot(u - 0.38 + 0.29 * h, h - 0.67, 0.49, 0.41)
        dye
          .lerp(ash, 0.67)
          .lerp(slate, ridge * 0.26)
          .multiplyScalar(0.57 + 0.23 * grain)
      } else {
        const cheek = spot(temple - 0.41, h + 0.16 + 0.32 * (temple - 0.41), 0.19, 0.12) * front
        const socket = spot(temple - 0.26, h + 0.033, 0.2, 0.089) * front
        const rim = spot(u - 0.067, h + 0.14, 0.054, 0.183) * front
        if (joint === 4) dye.lerp(ash, 0.76)
        if (joint === 5 || joint === 6) dye.lerp(ash, 0.42)
        if (joint === 3 || joint >= 7)
          dye
            .lerp(shadow, 0.57)
            .lerp(umber, 0.38 * socket + 0.35 * hollow)
            .lerp(scumble, 0.25 * cheek)
        dye.multiplyScalar(0.74 + 0.14 * brush + 0.15 * cheek + 0.19 * rim)
      }
    } else {
      const h = c * (y - pelvis) + s * z - x * dip
      const front = c * z - s * (y - pelvis) + x * Math.sin(yaw)
      const side = Math.abs(x)
      const rear = 1 - smooth(front, -0.097, -0.024)
      const anterior = smooth(front, 0.018, 0.11)
      const raised = smooth(x, -0.04, 0.064)
      const blade = side - (0.08 + 0.23 * (h - 0.41) + 0.019 * raised)
      const scapula = rear * spot(blade, h - 0.398 - 0.031 * raised, 0.053, 0.097)
      const crest = rear * spot(blade, h - 0.437 - 0.029 * raised - 0.44 * blade, 0.054, 0.02)
      const channel = rear * spot(side, h - 0.32, 0.024, 0.22)
      const rib = anterior * spot(side - 0.078, h - 0.329 + 0.63 * side, 0.088, 0.05)
      const slope = rear * spot(side - 0.045, h - 0.56 + 0.59 * (side - 0.05), 0.067, 0.083)
      const tendon =
        smooth(front, -0.03, 0.067) * spot(side - 0.031 - 0.33 * (h - 0.584), h - 0.604, 0.017, 0.08)
      if (joint <= 2 || neck) {
        // Carry the extended side of the neck over the lifted blade.
        // Continue the same section through the blended shoulder rings.
        const depth =
          -0.008 * scapula -
          0.004 * crest +
          0.004 * channel +
          0.005 * rib -
          (0.009 + 0.005 * raised) * slope +
          0.004 * tendon
        p.y -= s * depth
        p.z += c * depth
      }
      if (neck) p.lerp(crown, 0.16 * smooth(h, 0.605, 0.714))
      const plane = 0.21 * scapula + 0.13 * rib + 0.1 * smooth(n.x, 0.1, 0.9) + 0.18 * tendon
      dye
        .lerp(shadow, 0.55)
        .lerp(ash, 0.11 * rear)
        .lerp(scumble, plane)
      dye.multiplyScalar(0.81 + 0.15 * brush - 0.13 * channel + 0.14 * crest + 0.08 * slope)
      if ((joint >= 16 && joint <= 18) || joint === 26) {
        q.set(x, y, z).sub(wrist)
        const length = q.dot(along)
        const width = q.dot(across)
        const outward = smooth(-n.dot(palm), 0.03, 0.72)
        const cord = spot(length + 0.024, width - 0.007 + 0.29 * (length + 0.024), 0.043, 0.015)
        const ridge = spot(length - 0.081 - 0.47 * width, width + 0.005, 0.022, 0.036)
        // Cup the palm, flexing the shorter fingers more than the index.
        const cup = smooth(length, 0.036, 0.157) * smooth(width, -0.035, 0.036)
        p.addScaledVector(palm, 0.017 * cup - 0.0024 * outward * (cord + ridge))
        p.addScaledVector(along, -0.008 * cup * cup)
        // Two distinct oblique strokes with dry edges across the relief.
        const bristle = fb(39 * length, 157 * width + 33 * length)
        const gold = clamp(outward * (cord + ridge) * (1.06 + 0.39 * bristle))
        dye
          .lerp(ember, gold * 0.86)
          .lerp(ochre, gold * gold * 0.91)
          .multiplyScalar(1 + 2.49 * gold ** 2)
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  b[28].copy(face.frame).scale(p.setScalar(face.h))
  b[29].copy(b[28]).invert()
  o.geometry = g
  g.computeVertexNormals()
  g.computeBoundingSphere()
}

export function pilgrim(w, o, ahead) {
  const a = o.actor
  const { b, character } = a
  portrait(a)
  o.material = w.flesh ?? o.material
  const { body } = a
  const [period, exhale] = character.cue
  const call = ahead?.character?.cue?.[1] ?? 13.04
  a.restBend = 0.23
  a.restPitch = 0.056
  a.restYaw = 0.072
  a.restTilt = -0.051
  a.pitch = 0.67
  a.yaw = 0.23
  character.clutch = 0.39
  b[27].elements.splice(12, 4, 0.47, 0.4, 0.24, 8.53)
  b[30].elements.splice(8, 4, -0.68, -0.53, -0.31, 0.24)

  let draw = 0,
    cup = 0,
    recoil = 0,
    follow = 0,
    lower = 0
  const sight = new Vector3(),
    seat = new Vector3(),
    aim = new Vector3()
  const nearHand = () => {
    seat.set(
      0.196 - 0.066 * draw + 0.014 * follow,
      0.984 + 0.044 * draw - 0.04 * lower - 0.009 * recoil,
      0.664 + 0.032 * draw + 0.013 * recoil
    )
    aim.set(-0.19 - 0.16 * cup + 0.13 * follow, 0.49 + 0.26 * cup, 0.85 - 0.19 * cup).normalize()
  }
  a.focusTarget = () => {
    if (follow) return eyes(ahead, sight)
    nearHand()
    return sight.copy(seat).addScaledVector(aim, 0.088).applyMatrix4(b[2]).applyMatrix4(o.matrixWorld)
  }
  a.elbowDirection = { '-1': [-0.81, -0.17, -0.5], 1: [0.38, -0.81, -0.45] }
  const rest = body.arms.map(({ knuckle, wrist }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const turn = new Quaternion(),
    roll = new Quaternion(),
    offset = new Vector3()
  a.carry = (side, wrist, target) => {
    const near = side > 0
    if (near) nearHand()
    else {
      // Let the trailing fingers pass outside the bent knee on the drop.
      seat.set(-0.27 - 0.008 * lower, 0.58 + 0.013 * draw, 0.23 - 0.032 * follow - 0.023 * recoil)
      aim.set(-0.046, -0.96, 0.062 - 0.13 * follow - 0.12 * recoil).normalize()
    }
    turn.setFromUnitVectors(rest[Number(near)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, near ? 0.46 + 0.15 * cup - 0.18 * lower : -0.17))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  const cue = {}
  a.study = (t) => {
    const time = MathUtils.euclideanModulo(t, period)
    const local = time - exhale
    const glance = pulse(local, -1.72, -1.03, 0.56, 1.48)
    const gather = pulse(local, -1.11, -0.46, 0.28, 0.93)
    const release = pulse(local, 0, 0.38, 0.77, 1.73)
    // The wrist comes in first. The palm turns after it and stays
    // cupped through the last crest of the sigh, just before the drop.
    draw = pulse(local, -1.11, -0.29, 0.73, 1.52)
    cup = pulse(local, -0.88, 0.02, 0.94, 1.68)
    recoil = pulse(local, 0.48, 0.93, 1.03, 1.51)
    lower = pulse(local, 0.97, 1.61, 1.94, 2.82)
    const answer = MathUtils.euclideanModulo(t - call, period)
    follow = ahead ? pulse(answer, 0.27, 0.83, 1.38, 2.38) : 0
    cue.fix = 0.67 * glance + 0.52 * follow
    cue.pitch = 0.089 * glance - 0.097 * follow + 0.052 * lower
    cue.yaw = 0.103 * glance - 0.114 * follow - 0.033 * lower
    cue.tilt = -0.053 * gather + 0.044 * follow
    cue.incline = 0.037 * gather - 0.032 * lower + 0.014 * recoil
    cue.brow = -0.22 * glance + 0.24 * follow
    cue.blink = 0.53 * pulse(local, -0.57, -0.2, -0.1, 0.27)
    cue.squint = 0.23 * gather + 0.11 * follow
    cue.smile = -0.24 * release - 0.14 * follow
    cue.breath = 0.35 * gather - 0.37 * release
    cue.part = 0.13 * gather
    cue.leftCurl = 0.11 * follow + 0.14 * recoil
    cue.rightCurl = 0.2 * release - 0.13 * gather + 0.04 * recoil
    return cue
  }
}
