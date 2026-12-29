import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression } from './acting.js'
import { fitRecliningFigure } from './eggReclining.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'

// Tile 217, near (630, 65). Two dark eyes under the arm, a narrow nose
// and parted lips. Only a little ochre shows by the temple on the grass.
function grassPortrait(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const { smoothstep } = MathUtils
  const bell = (d) => Math.exp(-d * d)
  const contact = new Map()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    if (bone < 3 || bone > 12) {
      const shade = 0.53 + 0.23 * smoothstep(p.z, -0.12, 0.13) + 0.08 * smoothstep(p.y, 1, 1.52)
      tint.setXYZ(i, tint.getX(i) * shade, tint.getY(i) * shade * 1.07, tint.getZ(i) * shade * 1.08)
      continue
    }
    p.applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = p
    const front = smoothstep(z, 0.17, 0.64)
    if (bone === 3 && joints.getY(i) === 2) {
      // Shorten the free locks and gather them behind the ear. The ends
      // now lie beside the cheek, clear of the turning shoulder.
      const lock = smoothstep(-y, 0, 0.84)
      const curl = Math.sin(11 * y - 5 * z + 3 * x)
      p.y += 0.74 * Math.max(0, -y - 0.28) + 0.042 * lock * curl
      p.z -= 0.39 * lock * smoothstep(z, -0.84, 0.22)
      p.x *= 1 + 0.054 * lock * curl
      joints.setZ(i, 0)
      // Keep just the outermost strand per patch for the rolling contact.
      const depth = 0.76 * p.x - 0.48 * p.z - 0.42 * p.y
      if (depth > 0.54) {
        const cell = Math.round(12 * p.y) + 64 * Math.round(12 * (0.44 * p.x + 0.9 * p.z))
        if (!contact.has(cell) || depth > contact.get(cell).depth) contact.set(cell, { depth, i })
      }
      const glint = bell((x - 0.68) / 0.14) * bell((y - 0.19) / 0.41)
      const stroke = Math.sin(31 * x - 7 * y + 4 * z + curl)
      const ochre = 0.31 + 0.28 * front + 0.53 * glint + 0.066 * stroke
      tint.setXYZ(i, tint.getX(i) * ochre, tint.getY(i) * ochre * 1.17, tint.getZ(i) * ochre * 1.23)
    } else {
      const jaw = smoothstep(-y, 0.23, 0.83)
      const socket = front * bell((Math.abs(x) - 0.25) / 0.181) * bell((y - 0.077) / 0.148)
      const ridge = front * bell((x - 0.012) / 0.102) * bell((y + 0.15) / 0.24)
      const cheek = front * bell((Math.abs(x) - 0.33) / 0.221) * bell((y + 0.196) / 0.18)
      const lip = front * bell(x / 0.2) * bell((y + 0.497) / 0.093)
      p.x *= 1 - 0.082 * jaw - 0.09 * ridge
      p.z += 0.064 * ridge + 0.032 * cheek - 0.014 * socket
      p.y -= 0.025 * ridge
      const shade = 0.19 * smoothstep(y + 0.21 * x, 0.09, 0.6)
      const light = 0.73 + 0.14 * front - 0.25 * socket + 0.14 * ridge - 0.08 * jaw - shade
      tint.setXYZ(
        i,
        tint.getX(i) * (light + 0.1 * cheek + 0.11 * lip),
        tint.getY(i) * (1.07 * light + 0.045 * cheek - 0.086 * lip),
        tint.getZ(i) * (1.1 * light + 0.11 * cheek - 0.15 * socket - 0.065 * lip)
      )
    }
    p.multiplyScalar(face.h).applyMatrix4(face.frame)
    position.setXYZ(i, p.x, p.y, p.z)
  }
  return Array.from(contact.values(), ({ i }) => i)
}

export function fitGrass(w, o, house) {
  const a = o.actor
  const { b, body } = a
  const { face } = body
  const [x, y, z] = face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const nape = grassPortrait(w, o, face)
  b[27].elements[0] = 0.28
  b[27].elements[5] = 0.17
  b[27].elements[7] = 0
  b[30].fromArray([
    -0.08, -0.14, 0.32, 0.09, -0.22, 0.27, -0.26, 0.07, -0.04, 0.04, -0.39, 0.09, -0.24, -0.31, 0.16,
    0.13,
  ])
  b[31].elements.splice(4, 3, 0.18, 0.39, -0.16)

  // The body is concealed. Lay the spine diagonally behind the seated
  // neighbour so the face can turn out without looking over the crown.
  fitRecliningFigure(w, o, house, {
    move,
    centre: [-1.46, 5.76],
    along: [0.88, 0.47],
    heels: [
      [-2.02, 4.89],
      [-2.34, 5.56],
    ],
    wrists: [
      [-0.94, 0.18, 5.09],
      [-1.22, 0.09, 7.08],
    ],
    yaw: -0.64,
    name: 'Лицо в траве у янтарного дома',
  })
  const { position } = o.geometry.attributes
  const frame = new Matrix4()
  const p = new Vector3()
  const up = new Vector3()
  const { clamp, lerp } = MathUtils
  function move(t, eye) {
    // Follow the sigh at the door with the eyes, then shift the weight
    // across the temple. The nearer palm and the heels remain planted.
    const phase = t % 23
    const look = pulse(phase, 6.24, 6.53, 7.54, 8.65)
    const roll = pulse(phase, 6.39, 7.24, 7.79, 9.24)
    const inhale = pulse(phase, 6.61, 7.3, 7.46, 8.82)
    const release = pulse(phase, 13.41, 13.95, 14.09, 15.21)
    const air = 0.69 * Math.sin((10 * Math.PI * phase) / 23) + 0.33 * inhale
    b[31].elements[7] = air
    const noticed = t - (a.noticedAt ?? -20)
    const glance = pulse(noticed, 0.04, 0.27, 1.04, 2.12)
    const turn = pulse(noticed, 0.21, 0.74, 1.23, 2.42)
    const pitch = -0.345 + 0.115 * roll + 0.016 * air + 0.04 * release
    const yaw = 1.56 - 0.164 * roll
    const tilt = 0.68 - 0.054 * roll
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let across = 0
    let high = 0
    if (glance || turn) {
      frame.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
      p.copy(eye).applyMatrix4(frame)
      across = clamp(Math.atan2(p.x, p.z), -0.77, 0.66)
      high = clamp(Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.63, 0.74)
      pivot(b[3], b[2], neck, pitch - 0.12 * turn * high, yaw + 0.14 * turn * across, tilt)
    }
    frame.multiplyMatrices(o.matrixWorld, b[3])
    let gap = Infinity
    for (const i of nape) {
      p.fromBufferAttribute(position, i).applyMatrix4(frame)
      gap = Math.min(gap, p.y - (w.ground ? terrainY(w.ground, p.x, p.z) : height(p.x, p.z)))
    }
    frame.copy(o.matrixWorld).invert()
    up.set(0, 1, 0).applyMatrix4(frame).sub(p.setFromMatrixPosition(frame))
    b[3].setPosition(p.setFromMatrixPosition(b[3]).addScaledVector(up, 0.006 - gap))
    const closed = 0.12 - 0.1 * look + 0.63 * release * (1 - glance)
    expression(
      b,
      face,
      lerp(closed, 1, blink(phase, a.id)),
      lerp(-0.18 - 0.47 * look, across, glance),
      lerp(0.19 + 0.27 * look - 0.48 * release, high, glance),
      0.06 + 0.19 * look,
      -0.06 + 0.09 * roll,
      0.085 + 0.12 * inhale + 0.033 * air,
      0.066,
      -0.12
    )
    const { finger, id, knuckle } = body.arms[0]
    pivot(b[finger], b[id + 2], knuckle, 0, 0, 0.24 + 0.14 * roll - 0.065 * air)
  }
}
