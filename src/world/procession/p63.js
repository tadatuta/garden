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
  const across = new Vector3().crossVectors(along, new Vector3(-1, 0, 0.18)).normalize()
  const p = new Vector3(),
    q = new Vector3(),
    n = new Vector3(),
    dye = new Color()
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const other = joints.getY(i)
    const { x, y, z } = p.fromBufferAttribute(position, i)
    const brush = fb(45 * x + 13 * z, 26 * y - 11 * z)
    n.fromBufferAttribute(normal, i)
    dye.fromBufferAttribute(pigment, i)
    const hair = joint === 3 && other === 2 && joints.getZ(i) === 0
    const neck = (joint === 2 && other === 3) || (joint === 3 && other === 2 && !hair)
    if (joint >= 3 && joint <= 12 && !neck) {
      const { x: u, y: h, z: v } = q.copy(p).applyMatrix4(b[29])
      // Leave a short, round cranium and a narrow jaw in the dark mass.
      p.lerp(crown, 1 - headScale)
      if (hair) {
        // Shave the volume of the curls back towards the crown.
        p.addScaledVector(n, -0.002 * smooth(h, -0.5, 0.52))
        dye.lerp(ash, 0.62).multiplyScalar(0.62 + 0.19 * brush)
      } else {
        const cheek = spot(u - 0.42, h + 0.14, 0.21, 0.33) * smooth(v, 0.19, 0.68)
        if (joint === 4) dye.lerp(ash, 0.76)
        if (joint === 5 || joint === 6) dye.lerp(ash, 0.42)
        if (joint === 3 || joint >= 7) dye.lerp(shadow, 0.57).lerp(scumble, 0.19 * cheek)
        dye.multiplyScalar(0.74 + 0.14 * brush + 0.14 * cheek)
      }
    } else {
      const h = c * (y - pelvis) + s * z - x * dip
      const front = c * z - s * (y - pelvis) + x * Math.sin(yaw)
      const side = Math.abs(x)
      const rear = 1 - smooth(front, -0.097, -0.024)
      const anterior = smooth(front, 0.018, 0.11)
      const scapula = rear * spot(side - (0.086 + 0.23 * (h - 0.41)), h - 0.412, 0.053, 0.097)
      const channel = rear * spot(side, h - 0.32, 0.024, 0.22)
      const rib = anterior * spot(side - 0.078, h - 0.329 + 0.63 * side, 0.088, 0.05)
      if (joint <= 2 && other <= 2) {
        // The blade rises under the folded shoulder. Carry the shallow
        // spinal groove into the waist and the lower rib into the flank.
        const depth = -0.009 * scapula + 0.004 * channel + 0.005 * rib
        p.y -= s * depth
        p.z += c * depth
      }
      if (neck) p.lerp(crown, 0.16 * smooth(h, 0.605, 0.714))
      const plane = 0.23 * scapula + 0.13 * rib + 0.1 * smooth(n.x, 0.1, 0.9)
      dye
        .lerp(shadow, 0.55)
        .lerp(ash, 0.11 * rear)
        .lerp(scumble, plane)
      dye.multiplyScalar(0.81 + 0.15 * brush - 0.13 * channel)
      if ((joint >= 16 && joint <= 18) || joint === 26) {
        q.set(x, y, z).sub(wrist)
        const length = q.dot(along)
        const width = q.dot(across)
        // Two broken strokes on the outward wrist and the knuckles.
        // Their coordinates are anatomical so they bend with the skin.
        const outward = smooth(n.x + 0.12 * n.z, 0.05, 0.72)
        const tendon = spot(length + 0.027 + 0.44 * width, width - 0.008, 0.049, 0.017)
        const ridge = spot(length - 0.081 - 0.27 * width, width + 0.005, 0.032, 0.031)
        const gold = clamp(outward * (0.93 * tendon + ridge) * (0.94 + 0.26 * brush))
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
    follow = 0,
    lower = 0
  const sight = new Vector3(),
    seat = new Vector3(),
    aim = new Vector3()
  const nearHand = () => {
    seat.set(
      0.196 - 0.018 * draw + 0.014 * follow,
      0.984 + 0.058 * draw - 0.04 * lower,
      0.664 + 0.032 * draw
    )
    aim.set(-0.19 + 0.17 * follow, 0.49 + 0.33 * draw, 0.85 - 0.19 * draw).normalize()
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
      seat.set(-0.257 + 0.014 * lower, 0.58 + 0.013 * draw, 0.23 - 0.032 * follow)
      aim.set(-0.13, -0.96, 0.18 - 0.13 * follow).normalize()
    }
    turn.setFromUnitVectors(rest[Number(near)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, near ? 0.46 + 0.33 * draw - 0.18 * lower : -0.17))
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
    lower = pulse(local, 0.64, 1.26, 1.81, 2.82)
    const answer = MathUtils.euclideanModulo(t - call, period)
    follow = ahead ? pulse(answer, 0.27, 0.83, 1.38, 2.38) : 0
    draw = 0.82 * gather + 0.18 * release
    cue.fix = 0.62 * glance + 0.52 * follow
    cue.pitch = 0.089 * glance - 0.097 * follow + 0.052 * lower
    cue.yaw = 0.103 * glance - 0.114 * follow - 0.033 * lower
    cue.tilt = -0.053 * gather + 0.044 * follow
    cue.incline = 0.037 * gather - 0.032 * lower
    cue.brow = -0.22 * glance + 0.24 * follow
    cue.blink = 0.53 * pulse(local, -0.57, -0.2, -0.1, 0.27)
    cue.squint = 0.23 * gather + 0.11 * follow
    cue.smile = -0.24 * release - 0.14 * follow
    cue.breath = 0.35 * gather - 0.37 * release
    cue.part = 0.13 * gather
    cue.leftCurl = 0.11 * follow
    cue.rightCurl = 0.2 * release - 0.13 * gather
    return cue
  }
}
