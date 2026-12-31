import { CylinderGeometry, MathUtils, Matrix4, Mesh, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { Model, ivory } from './art.js'
import { glassFilm } from './fruits.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height } from './map.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'

// Tiles 185 and 201. A high, nearly unshaded forehead, quiet lids and
// two ochre curtains of hair picked out in gold under the film.
function portrait(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const { smoothstep } = MathUtils
  const bell = (x) => Math.exp(-x * x)
  const p = new Vector3()
  const palm = []
  const knee = new Vector3(...o.actor.body.legs[0].knee)
  const wrist = new Vector3(...o.actor.body.arms[0].wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...o.actor.body.arms[0].elbow))
    .normalize()
  const back = new Vector3(-1, 0, -0.18).applyAxisAngle(along, -1.48)
  back.addScaledVector(along, -back.dot(along)).normalize()
  const delta = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone === 15 || bone === 25) palm.push(i)
    p.fromBufferAttribute(position, i)
    let r = 1,
      g = 1.07,
      b = 1.09
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smoothstep(z, 0.19, 0.58)
      if (bone === 3 && joints.getY(i) === 2) {
        const part = front * bell((y - 0.32) / 0.42)
        const lock = Math.sin(33 * x + 8 * z + 1.8 * Math.sin(4 * y + x))
        const ends = smoothstep(-y, 0.32, 2.48)
        p.y += 0.19 * part - ends * (0.64 + 0.11 * lock)
        p.x *= 1 + 0.055 * lock * ends
        p.z -= 0.108 * part + 0.11 * ends
        const sun = bell((x + 0.71 + 0.08 * y) / 0.26)
        r = 0.59 + 0.35 * sun + 0.16 * lock + 0.19 * front
        g = r * 0.82
        b = r * 0.52
      } else {
        const lid = front * bell((Math.abs(x) - 0.265) / 0.157) * bell((y - 0.067) / 0.081)
        const ridge = front * bell((x - 0.017) / 0.091) * bell((y + 0.136) / 0.26)
        const tip = front * bell(x / 0.136) * bell((y + 0.251) / 0.083)
        const mouth = front * bell(x / 0.184) * bell((y + 0.49) / 0.065)
        const cheek = front * bell((Math.abs(x) - 0.35) / 0.19) * bell((y + 0.21) / 0.236)
        p.x *= 1 + 0.08 * cheek - 0.04 * smoothstep(-y, 0.34, 0.74)
        p.z += 0.031 * ridge - 0.032 * tip + 0.035 * cheek
        p.y += 0.015 * tip
        const light = 1.04 + 0.16 * ridge + 0.062 * cheek - 0.17 * lid
        r = light + 0.17 * mouth
        g = 1.06 * light - 0.12 * mouth
        b = 1.12 * light - 0.14 * mouth - 0.047 * cheek
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      // The near leg opens out of the tightly bent seated template.
      // Recover the volume lost where thigh and shin rotations blend.
      if ((bone === 19 && joints.getY(i) === 20) || (bone === 20 && joints.getY(i) === 19)) {
        const weight = joints.getZ(i) / 255
        const bend = 4 * weight * (1 - weight)
        delta.subVectors(p, knee)
        p.y += 0.34 * bend * delta.y
        p.z += 0.34 * bend * delta.z
        position.setXYZ(i, p.x, p.y, p.z)
      }
      // Compress the right haunch into the seated plane of the pelvis.
      // Preserve a rounded transition into the unweighted upper thigh.
      if ((bone === 22 && joints.getY(i) === 1) || (bone === 1 && joints.getY(i) === 22)) {
        const compression = 1 - smoothstep(p.y, 0.023, 0.084)
        p.y += 0.028 * compression * smoothstep(p.x, -0.009, 0.031)
        position.setY(i, p.y)
      }
      // Turn the open heel of the palm up into the forearm now that
      // the wrist carries weight rather than resting across the knee.
      if (bone === 15 && joints.getY(i) === 25) {
        const heel = smoothstep(-delta.subVectors(p, wrist).dot(along), 0, 0.021)
        p.lerp(wrist, 0.55 * heel).addScaledVector(back, 0.008 * heel)
        position.setXYZ(i, p.x, p.y, p.z)
      }
      const h = p.y - o.actor.body.pelvis
      const edge = bell((p.x + 0.115 + 0.056 * h) / 0.036) * bell((h - 0.3) / 0.23)
      const stroke = Math.sin(127 * p.x + 19 * h + 3 * Math.sin(14 * h + p.z))
      const glow = 0.027 * stroke + 0.072 * edge - 0.13 * smoothstep(-h, 0, 0.135)
      r += glow
      g += glow
      b += glow + 0.084 * edge
    }
    tint.setXYZ(i, r * tint.getX(i), g * tint.getY(i), b * tint.getZ(i))
  }
  return palm
}

export function fitCalyx(w, o, house, targets) {
  o.name = 'С синим венчиком перед янтарным домом'
  o.rotation.y = 1.05
  const { b, body } = o.actor
  const { face, pelvis, arms } = body
  const [x, y, z] = face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const waist = [0, pelvis, 0]
  const palm = portrait(w, o, face)
  const { position } = o.geometry.attributes
  b[27].elements.splice(0, 4, 0.08, 0.12, -0.08, 0.06)
  b[27].elements[7] = 0
  b[30].fromArray([
    0.18, 0.13, 0.25, 0.04, -0.11, -0.17, -0.32, 0.13, 0.14, -0.13, -0.27, 0.23, -0.13, -0.35, 0.18, 0.14,
  ])
  b[31].elements.splice(0, 7, -0.11, 0.18, 0.18, -0.03, 0.17, -0.22, 0.05)

  // Tile 217. The thumb points away from the four fingers spread on
  // the grass. The opposite hand follows the slope of the far thigh.
  const [brace] = targets
  brace.hand = palmTarget(brace, 1.48, [-0.207, 0.04, -0.143], [-1, -0.035, -0.11], [0, -1, 0])
  brace.pole = [-0.72, 0, -1]
  const left = arms[1]
  const lap = new Matrix4()
  pivot(lap, b[0], left.wrist, 0.028, 0.064, -0.16, -0.159, 0.3115, 0.612)
  const elbowPole = [1, -0.8, -1]
  const p = new Vector3()
  const inverse = new Matrix4()
  const bank = new Matrix4()
  const { clamp, lerp } = MathUtils
  return (actor, t, eye) => {
    if (!bank.equals(o.matrixWorld)) {
      bank.copy(o.matrixWorld)
      let gap = Infinity
      for (const i of palm) {
        p.fromBufferAttribute(position, i).applyMatrix4(brace.hand).applyMatrix4(bank)
        gap = Math.min(gap, p.y - (w.ground ? terrainY(w.ground, p.x, p.z) : height(p.x, p.z)))
      }
      brace.hand.elements[13] += (0.004 - gap) / o.scale.y
    }

    const phase = t % 23
    const look = pulse(phase, 5.95, 6.28, 7.82, 8.68)
    const turn = pulse(phase, 6.17, 6.93, 7.96, 9.48)
    const lift = pulse(phase, 6.44, 7.34, 7.67, 9.12)
    const down = pulse(phase, 13.13, 13.44, 14.63, 15.41)
    const nod = pulse(phase, 13.34, 14.06, 14.38, 15.96)
    const air = 0.67 * Math.sin((8 * Math.PI * phase) / 23) + 0.23 * lift
    b[31].elements[7] = air
    pivot(b[2], b[1], waist, 0.14 - 0.028 * lift + 0.038 * nod, -0.89 + 0.083 * turn, 0.071 + 0.009 * air)
    b[15].copy(brace.hand)
    b[25].copy(brace.hand)
    plant(b, 13, brace.shoulder, brace.elbow, brace.wrist, b[2], b[15], brace.pole, true)
    b[18].copy(lap)
    b[18].elements[13] += 0.019 * lift
    b[18].elements[14] -= 0.014 * lift
    b[26].copy(b[18])
    plant(b, 16, left.shoulder, left.elbow, left.wrist, b[2], b[18], elbowPole, true)

    const noticed = t - (actor.noticedAt ?? -20)
    const glance = pulse(noticed, 0.02, 0.29, 0.96, 1.82)
    const follow = pulse(noticed, 0.19, 0.71, 1.23, 2.24)
    const pitch = -0.354 - 0.151 * turn + 0.22 * nod + 0.013 * air
    const yaw = 0.39 + 0.578 * turn + 0.128 * nod
    const tilt = -0.085 - 0.042 * lift + 0.012 * air
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let across = 0,
      high = 0
    if (glance || follow) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      p.copy(eye).applyMatrix4(inverse)
      across = clamp(Math.atan2(p.x, p.z), -0.74, 0.74)
      high = clamp(Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.63, 0.63)
      pivot(b[3], b[2], neck, pitch - 0.21 * follow * high, yaw + 0.26 * follow * across, tilt)
    }
    expression(
      b,
      face,
      blink(phase, actor.id),
      lerp(0.15 + 0.58 * look + 0.31 * down, across, glance),
      lerp(-0.17 + 0.46 * look - 0.47 * down, high, glance),
      0.055 + 0.13 * look,
      0.054 + 0.064 * lift,
      0.064 + 0.093 * lift + 0.035 * air,
      0.28 - 0.16 * look + 0.17 * down,
      -0.09
    )
  }
}

// The fine outline below the dark blue lobes is read as a translucent
// cone. Continue the gold threads and pale knots around the hidden back.
export function blueCalyx(w, o) {
  const m = new Model(w, 1057, 784, 'Синий венчик и тонкая вуаль')
  const { b, body } = o.actor
  const { face } = body
  const root = new Vector3(0, 1.03 * face.h, -0.031).applyMatrix4(face.frame)
  const count = 12
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count
    const at = (r, y) => [r * Math.sin(a), y, r * Math.cos(a)]
    if (i % 2 === 0) {
      m.curl(
        [at(0, 0.152), at(0.022, 0.074), at(0.046, -0.014)],
        [0.011, 0.018, 0.001],
        i === 0 ? 0x185879 : 0x113e56,
        10,
        7
      )
    }
    m.rod(at(0.012, 0.136), at(0.236, -0.214), 0.0011, 0.0007, 0xc9ac79, 5)
    m.oval(at(0.236, -0.214), [0.0046, 0.006, 0.0046], ivory, [], 6)
    if (i % 3) m.oval(at(0.156, -0.089), [0.003, 0.004, 0.003], ivory, [], 6)
  }
  m.curl(
    [
      [0, 0.133, 0],
      [-0.009, 0.185, 0.007],
      [-0.036, 0.26, 0.012],
      [-0.073, 0.277, 0.021],
    ],
    [0.006, 0.0032, 0.0023, 0.0014],
    0x393826,
    16,
    6
  )
  const crown = m.place()
  o.add(crown)
  crown.position.copy(root)
  const veil = new Mesh(new CylinderGeometry(0.012, 0.236, 0.35, w.cpu ? 24 : 48, 1, true), glassFilm(w))
  veil.name = 'Прозрачная вуаль над лбом'
  veil.position.y = -0.039
  crown.add(veil)
  ;(w.afterHands ??= []).push(() => {
    crown.quaternion.setFromRotationMatrix(b[3])
    crown.position.copy(root).applyMatrix4(b[3])
  })
}
