import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { palmTarget } from './lawnSupports.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'

// Tile 185. Ochre sweeps from the crown down to loose ends over the neck.
// Only a sliver of the cheek and the long nose show against the doorway.
function paintBearer(w, o, face, load) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const { pelvis, hips, yaw, dip, theta } = o.actor.body
  const { smoothstep } = MathUtils
  const bell = (x) => Math.exp(-x * x)
  const p = new Vector3()
  const wrist = new Vector3(...load.wrist)
  const axis = wrist
    .clone()
    .sub(new Vector3(...load.elbow))
    .normalize()
  const pad = new Vector3(0, 1, 0).transformDirection(load.hand.clone().invert())
  const across = new Vector3().crossVectors(axis, pad).normalize()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let red = 0.99,
      green = 1.08,
      blue = 1.14
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smoothstep(z, 0.18, 0.6)
      if (bone === 3 && joints.getY(i) === 2) {
        const lock = Math.sin(24 * x + 10 * z + 2.4 * Math.sin(7 * y + 3 * x))
        const ends = smoothstep(-y, 0.09, 0.81)
        const temple = front * bell((y - 0.28) / 0.38)
        p.y += 0.17 * temple - ends * (0.32 + 0.073 * lock)
        p.z -= 0.14 * temple + 0.058 * ends + 0.12 * smoothstep(z, -0.14, 0.48) * ends
        p.x *= 1 + 0.041 * lock * ends
        const gold = 1.05 + 0.34 * smoothstep(y, -0.68, 0.86) + 0.14 * lock
        red = gold
        green = 1.19 * gold
        blue = 0.94 * gold
      } else {
        const ridge = front * bell((x - 0.01) / 0.102) * bell((y + 0.146) / 0.231)
        const tip = front * bell(x / 0.125) * bell((y + 0.265) / 0.081)
        const lid = front * bell((Math.abs(x) - 0.252) / 0.183) * bell((y - 0.117) / 0.082)
        const mouth = front * bell(x / 0.194) * bell((y + 0.492) / 0.073)
        const chin = front * bell(x / 0.21) * bell((y + 0.72) / 0.14)
        p.z += 0.044 * ridge + 0.033 * tip + 0.023 * chin
        p.y -= 0.031 * tip
        p.x *= 1 - 0.056 * smoothstep(-y, 0.21, 0.72)
        const light = 1 + 0.13 * ridge - 0.23 * lid + 0.081 * chin
        red = light + 0.23 * mouth + 0.12 * tip
        green = 1.056 * light - 0.24 * mouth
        blue = 1.1 * light - 0.27 * mouth
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else if (bone === 18 || bone === 26) {
      // Open the thumb and flatten the last joints under the belly.
      // The contact finder in amberGifts then rests on the palm pad.
      p.sub(wrist)
      const length = p.dot(axis)
      const thumb = smoothstep(-p.dot(across), 0.026, 0.041) * smoothstep(length, 0.049, 0.084)
      const fingers = smoothstep(length, 0.109, 0.168)
      const palm = bell((length - 0.056) / 0.032)
      p.addScaledVector(pad, 0.006 * palm - 0.018 * thumb - 0.009 * fingers).add(wrist)
      position.setXYZ(i, p.x, p.y, p.z)
      green -= 0.041 * palm
      blue -= 0.063 * palm
    } else if (bone === 1 || bone === 2) {
      // A diagonal of light across the loaded blade, then a narrow,
      // warm hollow as the back turns into the waist.
      const h = p.y - pelvis - dip * p.x
      const x = p.x - hips - h * dip
      const back = smoothstep(theta * h - p.z - Math.sin(yaw) * p.x, 0.017, 0.085)
      const blade = bell((x - 0.095) / 0.073) * bell((h - 0.378 - 0.3 * x) / 0.121)
      const waist = bell((x - 0.069) / 0.058) * bell((h - 0.177 + 0.4 * x) / 0.084)
      const spine = bell(x / 0.021) * bell((h - 0.332) / 0.22)
      const stroke = Math.sin(166 * x + 39 * h + 2 * Math.sin(24 * h))
      const shade = 0.12 * spine + 0.19 * waist
      const light = back * (0.16 * blade + 0.026 * stroke - shade)
      red += light
      green += light - 0.14 * back * shade
      blue += light - 0.33 * back * shade
      p.z -= back * (0.005 * blade - 0.003 * waist)
      position.setZ(i, p.z)
    }
    tint.setXYZ(i, red * tint.getX(i), green * tint.getY(i), blue * tint.getZ(i))
  }
}

export function fitFishBearer(w, o, house, targets) {
  o.name = 'С рыбой у входа в янтарный дом'
  const { b, body } = o.actor
  const { face, legs, hips, pelvis } = body
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const [free, load] = targets
  free.hand = palmTarget(free, -0.07, [-0.5, 1.023, -0.006], [-0.78, -0.58, 0.21], [0.42, -0.11, 0.91])
  free.pole = [0.05, -0.15, -0.91]
  load.hand = palmTarget(load, -0.07, [0.38, 1.136, 0.42], [0.56, 0.014, 0.84], [0, 1, 0])
  load.pole = [0.04, -1, -0.83]
  const leftKnee = [-0.12, 0, 1]
  const rightKnee = [0.16, 0, 1]
  const gaze = new Vector3()
  const visitor = new Vector3()
  const inverse = new Matrix4()
  const { clamp, lerp } = MathUtils
  const across = (p) => clamp(Math.atan2(p.x, p.z), -0.76, 0.76)
  const up = (p) => clamp(1.52 * Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.66, 0.59)
  paintBearer(w, o, face, load)
  b[27].elements.splice(0, 4, 0.18, 0.045, 0.11, -0.07)
  b[30].fromArray([
    -0.12, -0.23, 0.24, 0.11, -0.14, 0.39, -0.15, 0.14, 0.12, -0.21, 0.08, 0.32, 0.33, 0.07, 0.08, -0.13,
  ])
  b[31].elements.splice(0, 7, 0.14, -0.24, -0.17, 0.27, 0.18, 0.29, 0.06)

  return (actor, t, eye) => {
    const phase = t % 23
    const attend = pulse(phase, 5.49, 5.8, 6.67, 7.77)
    const nod = pulse(phase, 5.85, 6.32, 6.46, 7.48)
    const brace = pulse(phase, 6.04, 6.59, 6.78, 7.71)
    const lift = pulse(phase, 6.36, 7.22, 7.76, 9.44)
    const glanceDown = pulse(phase, 12.63, 13.06, 14.31, 15.83)
    const settle = pulse(phase, 12.86, 13.91, 14.45, 16.61)
    const air = (10 * Math.PI * phase) / 23
    const breath = 0.74 * Math.sin(air + 0.21 * Math.sin(air)) - 0.16 * brace
    b[31].elements[7] = breath
    const noticed = t - (actor.noticedAt ?? -20)
    const glance = pulse(noticed, 0.03, 0.31, 1.12, 1.98)
    const turn = pulse(noticed, 0.21, 0.64, 1.32, 2.29)

    // Sink into the forward leg before raising the fish. Both feet
    // keep the terrain transforms fitted by lawnSupports.
    pivot(
      b[1],
      b[0],
      waist,
      0,
      -0.164,
      0.026,
      -0.018 + 0.017 * brace,
      -0.006 - 0.019 * brace,
      -0.022 + 0.019 * brace
    )
    pivot(
      b[2],
      b[1],
      waist,
      0.158 + 0.032 * brace - 0.021 * lift,
      -0.711 + 0.061 * settle,
      -0.255 + 0.033 * lift
    )
    for (const leg of legs)
      plant(
        b,
        leg.thigh,
        leg.hip,
        leg.knee,
        leg.ankle,
        b[1],
        b[leg.thigh + 2],
        leg.d < 0 ? leftKnee : rightKnee,
        true
      )

    // The hidden forearm is taken to reach towards the door. Keep
    // the supporting palm level throughout the afterHands fish follow.
    b[15].copy(free.hand)
    b[15].elements[13] += 0.041 * attend - 0.028 * settle
    b[15].elements[14] += 0.028 * lift
    pivot(b[25], b[15], free.knuckle, 0.16 - 0.09 * attend, 0, 0.043)
    b[18].copy(load.hand)
    b[18].elements[12] -= 0.012 * lift
    b[18].elements[13] += 0.005 * breath - 0.016 * brace + 0.057 * lift - 0.022 * settle
    b[18].elements[14] += 0.016 * lift
    b[26].copy(b[18])
    for (const { id, shoulder, elbow, wrist, pole } of targets)
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], pole)

    const pitch = -0.069 + 0.13 * nod + 0.19 * settle - 0.046 * lift
    const yaw = -1.37 + 0.47 * settle
    const tilt = 0.132 + 0.023 * breath - 0.034 * nod
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
    if (turn) {
      visitor.copy(eye).applyMatrix4(inverse)
      pivot(
        b[3],
        b[2],
        neck,
        pitch - 0.25 * turn * up(visitor),
        yaw + 0.26 * turn * across(visitor),
        tilt
      )
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
    }
    gaze
      .set(-0.73 + 0.17 * attend, 3.33 - 0.14 * attend, 1.76)
      .add(house.position)
      .applyMatrix4(inverse)
    visitor.copy(eye).applyMatrix4(inverse)
    expression(
      b,
      face,
      blink(t, actor.id),
      lerp(lerp(across(gaze), 0.72, glanceDown), across(visitor), glance),
      lerp(lerp(up(gaze), -0.61, glanceDown), up(visitor), glance),
      0.064 + 0.17 * attend - 0.11 * brace,
      0.083 + 0.055 * lift,
      0.094 + 0.027 * breath + 0.12 * brace,
      0.03 + 0.14 * settle,
      0.18
    )
  }
}
