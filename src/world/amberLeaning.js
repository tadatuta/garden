import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { palmTarget } from './lawnSupports.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'

// Tiles 185–186. A long pale forehead, dark arcs of lowered lids and a
// small pink mouth. Follow the ochre sweep to the nape behind the ear.
function paintLeaning(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const { pelvis, hips, dip, yaw, theta } = o.actor.body
  const { smoothstep } = MathUtils
  const bell = (x) => Math.exp(-x * x)
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let r = 1,
      g = 1.067,
      b = 1.074
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smoothstep(z, 0.18, 0.59)
      if (bone === 3 && joints.getY(i) === 2) {
        const sweep = smoothstep(-y, -0.54, 0.98)
        const tuck = smoothstep(-y, 0.14, 1.87)
        const lock = Math.sin(27 * x + 12 * z - 8 * y + 1.6 * Math.sin(6 * y + x))
        const hairline = front * bell((y - 0.46) / 0.41)
        const angle = Math.atan2(x, -z) * (1 - 0.29 * sweep - 0.37 * tuck)
        const radius = Math.hypot(x, z) * (1 - 0.16 * tuck + 0.024 * lock * sweep)
        p.x = radius * Math.sin(angle)
        p.z = -radius * Math.cos(angle) - 0.065 * hairline
        p.y = y + 0.144 * hairline + 0.38 * Math.min(1.65, Math.max(0, -y - 0.23))
        joints.setZ(i, Math.round(joints.getZ(i) * 0.4))
        const gold = 0.46 + 0.34 * smoothstep(y, -0.92, 0.93) + 0.095 * lock + 0.14 * hairline
        r = gold
        g = gold * 0.98
        b = gold * 0.81
      } else {
        const lid = front * bell((Math.abs(x) - 0.246) / 0.165) * bell((y - 0.04) / 0.051)
        const nose = front * bell((x + 0.01) / 0.102) * bell((y + 0.124) / 0.234)
        const tip = front * bell(x / 0.127) * bell((y + 0.244) / 0.087)
        const cheek = front * bell((Math.abs(x) - 0.376) / 0.184) * bell((y + 0.19) / 0.225)
        const mouth = front * bell(x / 0.168) * bell((y + 0.49) / 0.075)
        const chin = front * bell(x / 0.218) * bell((y + 0.718) / 0.119)
        p.z += 0.041 * nose + 0.019 * tip + 0.024 * chin + 0.021 * cheek
        p.y -= 0.026 * tip
        p.x *= 1 - 0.064 * smoothstep(-y, 0.24, 0.83)
        const light = 1.03 - 0.32 * lid + 0.14 * nose + 0.081 * chin
        r = light + 0.22 * mouth + 0.092 * cheek
        g = light * 1.06 - 0.16 * mouth
        b = light * 1.08 - 0.17 * mouth - 0.047 * cheek
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else if (bone === 1 || bone === 2) {
      const h = p.y - pelvis - dip * p.x
      const x = p.x - hips - h * dip
      const back = smoothstep(theta * h - Math.sin(yaw) * p.x - p.z, 0, 0.088)
      const blade = bell((x + 0.094) / 0.051) * bell((h - 0.376 + 0.31 * x) / 0.096)
      const flank = bell((x - 0.119) / 0.043) * bell((h - 0.243 - 0.48 * x) / 0.149)
      const waist = bell((h - 0.139 + 0.24 * x) / 0.046) * bell((x + 0.089) / 0.063)
      const brush = Math.sin(132 * x + 41 * h + 2 * Math.sin(33 * h))
      const light = 0.034 * brush + 0.14 * flank + 0.107 * blade * back - 0.13 * waist
      r += light
      g += light - 0.043 * waist
      b += light - 0.079 * waist + 0.032 * back
      position.setZ(i, p.z - back * (0.006 * blade - 0.003 * waist))
    }
    tint.setXYZ(i, r * tint.getX(i), g * tint.getY(i), b * tint.getZ(i))
  }
}

export function fitLeaning(w, o, house, targets) {
  o.name = 'Склонившаяся к плечу у янтарного дома'
  const sitter = w.cast.find((person) => person?.u === 1057 && person.v === 784)
  const { b, body } = o.actor
  const { face, hips, pelvis, legs } = body
  const [x, y, z] = face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const waist = [hips, pelvis, 0]
  const knees = [
    [-0.22, 0, 1],
    [0.33, 0, 1],
  ]
  const [reach, hip] = targets
  // The far arm disappears behind the waist. Take the visible fingers
  // below the veil to lie over the sitter's left upper arm.
  const [sx, sy, sz] = sitter.body.arms[1].shoulder
  // The lighter shoulder has a fuller outer contour after fitting.
  // Withdraw along the finger axis without changing the angle of the wrist.
  const inset = w.cpu ? 0.014 : 0.008
  const contact = palmTarget(
    reach,
    -0.07,
    [sx + 0.088 + 0.628 * inset, sy - 0.028 + 0.461 * inset, sz + 0.134 + 0.627 * inset],
    [-0.628, -0.461, -0.627],
    [0.576, 0.264, -0.774]
  )
  reach.pole = [-0.72, -0.93, -0.75]
  hip.hand = palmTarget(hip, -0.07, [0.235, 0.954, 0.015], [0.07, -1, -0.17], [-1, 0, -0.19])
  hip.pole = [1.29, 0.02, -1.35]
  paintLeaning(w, o, face)
  b[27].elements.splice(0, 8, 0.13, -0.094, 0.13, -0.06, 0.05, 0.23, 0.08, -0.1)
  b[30].fromArray([
    -0.09, -0.14, 0.21, 0.07, -0.17, 0.23, -0.29, 0.06, -0.13, 0.07, 0.1, 0.08, -0.22, -0.18, -0.27, 0.02,
  ])
  b[31].elements.splice(0, 7, -0.14, 0.18, -0.09, 0.14, 0.22, -0.15, 0.11)
  const gaze = new Vector3()
  const visitor = new Vector3()
  const inverse = new Matrix4()
  const { clamp, lerp } = MathUtils
  const across = (p) => clamp(Math.atan2(p.x, p.z), -0.77, 0.77)
  const up = (p) => clamp(1.4 * Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.69, 0.65)
  return (actor, t, eye) => {
    const phase = t % 23
    const listen = pulse(phase, 3.64, 4.38, 6.53, 8.2)
    const inhale = pulse(phase, 4.83, 5.94, 6.17, 7.31)
    const sigh = pulse(phase, 5.5, 6.2, 6.8, 8.4)
    const press = pulse(phase, 6.08, 6.87, 7.22, 8.69)
    const lower = pulse(phase, 12.82, 13.13, 14.52, 15.51)
    const nod = pulse(phase, 13.11, 13.89, 14.42, 16.16)
    const air = 0.48 * Math.sin((10 * Math.PI * phase) / 23) + 0.54 * inhale - 0.29 * press
    b[31].elements[7] = air
    pivot(b[1], b[0], waist, 0.218, 0, 0.02, -0.013, -0.062 - 0.011 * press, -0.008 + 0.013 * press)
    pivot(
      b[2],
      b[1],
      waist,
      0.625 - 0.018 * inhale + 0.041 * press,
      0.32 - 0.051 * nod,
      0.125 + 0.009 * air
    )
    for (const [i, leg] of legs.entries())
      plant(b, leg.thigh, leg.hip, leg.knee, leg.ankle, b[1], b[leg.thigh + 2], knees[i], true)
    b[15]
      .copy(o.matrixWorld)
      .invert()
      .multiply(sitter.o.matrixWorld)
      .multiply(sitter.b[16])
      .multiply(contact)
    b[25].copy(b[15])
    b[18].multiplyMatrices(b[1], hip.hand)
    b[26].copy(b[18])
    for (const { id, shoulder, elbow, wrist, pole } of targets)
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], pole)
    const noticed = t - (actor.noticedAt ?? -20)
    const glance = pulse(noticed, 0.03, 0.28, 1.07, 1.94)
    const turn = pulse(noticed, 0.2, 0.69, 1.32, 2.36)
    const pitch = 0.057 - 0.105 * listen + 0.163 * nod + 0.011 * air
    const yaw = -0.2 + 0.12 * listen - 0.08 * nod
    const tilt = 0.225 + 0.044 * press
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
    visitor.copy(eye).applyMatrix4(inverse)
    if (turn) {
      pivot(
        b[3],
        b[2],
        neck,
        pitch - 0.27 * turn * up(visitor),
        yaw + 0.31 * turn * across(visitor),
        tilt
      )
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
    }
    gaze
      .fromArray(sitter.body.face.origin)
      .applyMatrix4(sitter.b[3])
      .applyMatrix4(sitter.o.matrixWorld)
      .applyMatrix4(inverse)
    expression(
      b,
      face,
      blink(phase, actor.id),
      lerp(across(gaze) + 0.09 * listen, across(visitor), glance),
      lerp(lerp(up(gaze), -0.65, lower), up(visitor), glance),
      0.03 + 0.22 * listen,
      0.093 + 0.13 * sigh,
      0.044 + 0.205 * sigh + 0.032 * air,
      0.53 - 0.31 * listen + 0.18 * nod - 0.22 * glance,
      0.07
    )
  }
}
