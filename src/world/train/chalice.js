import { MathUtils, Matrix4, Vector3 } from 'three'
import { Model } from '../art.js'
import { hand } from '../people.js'
import { skins } from '../portrait.js'
import { pivot, pulse } from '../rig.js'

const { smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)

function palm(w, a, g, arm) {
  const { d, wrist, knuckle, elbow, finger } = arm
  const near = d > 0
  const dir = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const inner = new Vector3(-d, 0, 0.18)
  inner
    .addScaledVector(dir, -inner.dot(dir))
    .normalize()
    .applyAxisAngle(dir, -0.07 * d)
  const rest = new Matrix4()
    .makeBasis(inner, dir, new Vector3().crossVectors(inner, dir))
    .setPosition(...wrist)
  const inverse = rest.clone().invert()
  const m = new Model(w, a.u, a.v)
  hand(m, elbow, wrist, d, skins[a.k], false, near ? 0.74 : 0.55, -0.07)
  const { position: p, color: c, joints: j } = g.attributes
  let at = 0
  while (at < j.count && j.getY(at) !== finger) at++
  const point = new Vector3()
  for (const [part, shape] of m.shapes.entries()) {
    const { position, color } = shape.attributes
    for (let i = 0; i < position.count; i++, at++) {
      point.fromBufferAttribute(position, i).applyMatrix4(inverse)
      if (!part && point.y < 0.012) {
        // Taper the base of the hand into the flexed wrist.
        const heel = smoothstep(0.012 - point.y, 0, 0.033)
        point.x = point.x * (1 - 0.24 * heel) + (near ? -0.012 : 0.004) * heel
        point.z *= 1 - 0.12 * heel
      }
      if (near && part > 0) {
        const curl = smoothstep(point.y, 0.081, 0.164)
        if (part < 5) point.x += curl * (0.009 - 0.002 * part)
        else {
          const rise = smoothstep(point.y, 0.041, 0.118)
          point.x += 0.024 * rise
          point.y -= 0.013 * rise
          point.z -= 0.013 * rise
        }
      }
      j.setZ(at, 255 * smoothstep(point.y, 0.087, 0.145))
      point.applyMatrix4(rest)
      p.setXYZ(at, point.x, point.y, point.z)
      c.copyAt(at, color, i)
    }
  }
  const along = (near ? new Vector3(-0.092, 0.65, 1) : new Vector3(-0.675, -0.58, 0.43)).normalize()
  const up = near ? new Vector3(0.02, 1, 0) : new Vector3(0.821, -1, -0.46)
  const edge = new Vector3().crossVectors(up, along).normalize()
  up.crossVectors(along, edge)
  const start = new Vector3(-0.224, 0.14, 0.102)
  if (near) {
    a.perch = new Vector3(0.02, 0.057, 0).applyMatrix4(rest)
    start.set(0.1966, 0.7556, 0.54965).addScaledVector(along, -0.057).addScaledVector(up, -0.02)
  }
  return new Matrix4().makeBasis(up, along, edge).setPosition(start).multiply(inverse)
}

// Parted low on the temple, then swept round the ear. Let the short
// locks run into one another in the shade below the occiput.
function hair(p, c) {
  const { x, y, z } = p
  const a = Math.atan2(x, z + 0.059)
  const wave = a + 0.123 * y + 0.055 * Math.cos(5 * y + 3 * a)
  const ridge = Math.sin(21 * wave - 1.1 * Math.cos(3 * y))
  const crown = bell((y - 0.23) / 0.56)
  const brow = bell((y - 0.476) / 0.228) * smoothstep(z, 0.386, 0.7)
  const ear = bell((z - 0.081) / 0.283) * bell((y + 0.19) / 0.381)
  const nape = smoothstep(-y, 0.13, 0.81)
  const depth = 0.13 * crown - 0.169 * nape + 0.021 * ridge
  p.x += x * depth - 0.045 * brow
  p.z += (z + 0.059) * depth + 0.152 * ear + 0.037 * brow + 0.062 * nape
  p.y += nape * (-0.592 - y + 0.068 * ridge + 0.081 * Math.abs(x)) * 0.78 - 0.091 * ear - 0.047 * brow
  const glint =
    0.042 * ridge + 0.032 * Math.sin(36 * wave + 2.97 * y) + 0.025 * Math.cos(57 * wave - 2 * y)
  const umber = 0.389 + 0.063 * y + 0.034 * ear - 0.037 * nape + glint + 0.31 * (c.x - 0.37)
  c.set(umber, umber * 0.809 + 0.014 * crown, umber * 0.493 + 0.024 * crown)
}

// Undo the sweep of the original rib cage. Trace the spines of the
// shoulder blades in this frame, before the loaded shoulder turns up.
function back(p, c, body) {
  const k = Math.cos(body.theta),
    s = Math.sin(body.theta)
  const height = (p.y - body.pelvis) * k + p.z * s
  const t = MathUtils.clamp(height / (0.528 + p.x * body.dip), 0, 1)
  const x = (p.x - 0.007 * Math.sin(6.1 * t)) / Math.cos(body.yaw * t)
  const h = height - t * x * body.dip
  const rear = (p.y - body.pelvis) * s - p.z * k - x * Math.sin(body.yaw * t) - 0.022 * Math.sin(5.31 * t)
  const side = Math.abs(x)
  // Turn the pelvis under the rib cage. The outer thigh remains planted.
  const twist = (1 - smoothstep(side, 0.116, 0.293)) * (1 - smoothstep(h, 0.053, 0.302))
  p.x += twist * (0.011 + 0.12 * rear)
  p.z += twist * (0.116 * x - 0.009)
  p.y += twist * 0.05 * x
  const fade = smoothstep(rear, 0.009, 0.076) * (1 - smoothstep(side, 0.157, 0.232))
  if (!fade) return
  const up = h + (x > 0 ? -0.02 : 0.023)
  const u = side - (x > 0 ? 0.106 : 0.071) - (up - 0.421) * (x > 0 ? 0.327 : 0.215)
  const blade = bell(u / 0.057) * bell((up - 0.42) / 0.071)
  const ridge = bell((up - 0.464 - 0.39 * u) / 0.019) * bell((u - 0.002) / 0.063)
  const inner = bell((u + 0.033) / 0.016) * bell((up - 0.41) / 0.064)
  const angle = bell((up - 0.354 - 0.56 * u) / 0.024) * bell((u - 0.011) / 0.051)
  const neck = bell((side - 0.014 - 0.77 * (0.598 - h)) / 0.021) * bell((h - 0.544) / 0.058)
  const spine = bell(x / 0.014) * bell((h - 0.244) / 0.184)
  const swell = bell((side - 0.032 - 0.074 * h) / 0.027) * bell((h - 0.244) / 0.16)
  const rib = bell((h - 0.323 + 0.287 * side) / 0.042) * bell((side - 0.112) / 0.048)
  const flank = bell((side - 0.114) / 0.039) * bell((h - 0.198 + 0.132 * x) / 0.069)
  const crest =
    bell((h - 0.124 + 0.24 * (side - 0.062) + 0.087 * x) / 0.021) * bell((side - 0.092) / 0.061)
  const dimple = bell((side - 0.044) / 0.016) * bell((h - 0.112) / 0.021)
  const seat = bell((side - 0.088) / 0.071) * bell((h - 0.019 - 0.145 * x) / 0.081)
  const seam = bell(x / 0.013) * bell((h - 0.018) / 0.059)
  // Continue the arc of the loins to the underside of the pelvis. The
  // weight settles below the two dimples, toward the back of the thigh.
  const settle = smoothstep(p.y, 0.008, 0.165) * bell((h - 0.102) / 0.159)
  const arch = 0.026 * bell((h - 0.334) / 0.181) + 0.016 * bell((h - 0.176) / 0.097)
  p.y -= fade * 0.036 * settle
  const relief =
    fade *
    (arch +
      0.009 * blade +
      0.005 * ridge -
      0.004 * angle +
      0.004 * neck -
      0.004 * spine +
      0.006 * swell +
      0.004 * rib -
      0.005 * flank +
      0.005 * crest -
      0.004 * dimple +
      0.005 * seat -
      0.007 * seam)
  p.z -= k * relief
  p.y += s * relief
  const curve = bell((p.y - 0.117 - 0.06 * x) / 0.146) * bell((side - 0.085) / 0.155)
  const rearPlane = -0.068 - 0.126 * curve + 0.044 * x + 0.007 * seam
  const soften =
    smoothstep(-p.z, 0.022, 0.13) * (1 - smoothstep(p.y, 0.154, 0.283)) * smoothstep(p.y, 0.003, 0.086)
  p.z += (rearPlane - p.z) * 0.86 * soften
  const light =
    0.088 * ridge +
    0.079 * inner +
    0.061 * neck +
    0.072 * swell +
    0.044 * rib +
    0.08 * crest +
    0.061 * seat
  const shadow = 0.128 * angle + 0.071 * spine + 0.093 * flank + 0.091 * dimple + 0.114 * seam
  c.multiplyScalar(1 + fade * (light - shadow))
  c.y += fade * (0.01 * blade - 0.014 * seat)
  c.z += fade * (0.027 * blade + 0.018 * rib - 0.025 * flank - 0.034 * seat)
}

function leg(p, c, d) {
  const { x, y, z } = p
  const side = x * d
  const quad = bell((side - 0.31) / 0.089) * bell((y + 0.009) / 0.069) * bell((z - 0.244) / 0.087)
  const patella = bell((y + 0.148) / 0.035) * bell((z - 0.361) / 0.042)
  const condyle = bell((y + 0.143) / 0.038) * bell((side - 0.471) / 0.029)
  const fold = bell((y + 0.157) / 0.023) * bell((z - 0.257) / 0.038)
  const line = z - 0.315 - 0.652 * (y + 0.158)
  const shin = bell((line - 0.049) / 0.022) * bell((y + 0.327) / 0.15)
  const calf = bell((line + 0.083) / 0.043) * bell((y + 0.291) / 0.084)
  const tendon = bell((side - 0.519) / 0.016) * bell((y + 0.462) / 0.068)
  const ankle = bell((side - 0.541) / 0.021) * bell((y + 0.53) / 0.023)
  const heel = bell(z / 0.039) * bell((y + 0.57) / 0.042)
  const arch = bell((z - 0.119) / 0.034) * bell((y + 0.59) / 0.027)
  const head = bell((y + 0.282) / 0.069) * bell((line + 0.041) / 0.061)
  const hollow = bell((y + 0.382) / 0.114) * bell((line + 0.028) / 0.044)
  const achilles = bell((y + 0.491) / 0.062) * bell((line + 0.039) / 0.026)
  const bone = bell((side - 0.534) / 0.025) * bell((y + 0.526) / 0.022)
  p.z +=
    0.006 * quad +
    0.006 * shin -
    0.012 * calf -
    0.003 * heel +
    0.006 * patella +
    0.004 * fold -
    0.005 * achilles
  p.x += d * (0.007 * condyle + 0.011 * head - 0.006 * hollow + 0.006 * bone)
  c.multiplyScalar(1 + 0.086 * condyle + 0.072 * head - 0.061 * hollow + 0.063 * achilles - 0.133 * fold)
  p.x += d * (0.003 * ankle - 0.003 * tendon)
  p.y += 0.004 * arch
  c.multiplyScalar(
    1 +
      0.053 * quad +
      0.064 * patella +
      0.081 * shin +
      0.052 * calf +
      0.06 * tendon +
      0.086 * ankle +
      0.037 * heel -
      0.091 * arch
  )
  c.y *= 1 - 0.037 * ankle - 0.028 * heel
}

function sculpt(w, a) {
  const { o, b, body } = a
  const g = (o.geometry = o.geometry.clone())
  const hands = body.arms.map((arm) => palm(w, a, g, arm))
  const { position: p, color, joints: j, normal } = g.attributes
  const saved = normal.array.slice()
  const point = new Vector3(),
    c = new Vector3(),
    temp = new Vector3()
  // Flex through the knee in the bind pose. The gait then rotates a
  // straight shin, all the way to the new centre of the ankle.
  const shins = body.legs.map(({ knee, d }) =>
    pivot(new Matrix4(), b[0], knee, d > 0 ? -0.429 : -0.326, 0, -d * 0.189)
  )
  const legs = body.legs.map((leg, i) => ({
    ...leg,
    ankle: new Vector3(...leg.ankle).applyMatrix4(shins[i]).toArray(),
  }))
  a.body = g.sitter = { ...body, legs }
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i)
    if (id >= 3 && id <= 12 && j.getY(i) !== 2) continue
    point.fromBufferAttribute(p, i)
    c.fromBufferAttribute(color, i)
    if (id === 3) {
      hair(point.applyMatrix4(b[29]), c)
      point.applyMatrix4(b[28])
      j.setZ(i, 0)
    } else {
      const { x, y, z } = point
      if (id <= 2 || id === 19 || id === 22) back(point, c, body)
      if (id >= 19 && id <= 24) {
        const index = id < 22 ? 0 : 1
        leg(point, c, legs[index].d)
        // Restrict the final swing to the heel and instep.
        if (id === legs[index].thigh + 1 && j.getY(i) === id + 1)
          j.setZ(i, 255 * smoothstep(-y, 0.393, 0.571))
        point.lerp(temp.copy(point).applyMatrix4(shins[index]), smoothstep(-y, 0.096, 0.229))
      }
      const sweep = 178 * x + 57 * z + 2.68 * Math.sin(33 * y + 17 * x)
      const stroke =
        0.022 * Math.cos(sweep) * Math.cos(47 * y - 13 * z) + 0.013 * Math.sin(209 * y + 69 * x - 34 * z)
      const pale = bell((y - 0.36) / 0.42) * bell((x - 0.061) / 0.223)
      c.multiplyScalar(1.03 + stroke + 0.023 * pale)
      c.y *= 1.022 + 0.011 * pale
      c.z *= 1.039 + 0.012 * pale
    }
    p.setXYZ(i, point.x, point.y, point.z)
    color.setXYZ(i, c.x, c.y, c.z)
  }
  g.computeVertexNormals()
  for (let i = 0; i < p.count; i++)
    if (j.getX(i) >= 3 && j.getX(i) <= 12 && j.getY(i) !== 2)
      normal.setXYZ(i, saved[i * 3], saved[i * 3 + 1], saved[i * 3 + 2])
  g.computeBoundingSphere()
  g.computeBoundingBox()
  return hands
}

function roll(start, end, angle) {
  const p = new Vector3(...start)
  const axis = new Vector3(...end).sub(p).normalize()
  const m = new Matrix4().makeRotationAxis(axis, angle)
  return m.setPosition(p.clone().sub(p.applyMatrix4(m)))
}

export function chalice(w, a) {
  const { o, b, body } = a
  o.name = 'Согнувшийся всадник с развилкой на ладони'
  o.position.x = -0.11
  o.scale.x = 1.22
  const hands = sculpt(w, a)
  // Low brow and close lids, slender bridge and a short upper lip.
  b[27].elements.splice(0, 8, 0.36, -0.249, -0.15, -0.116, 0.35, 0.56, -0.23, 0)
  b[30].fromArray([
    -0.165, -0.315, 0.174, 0.126, -0.21, 0.684, -0.31, -0.046, 0.088, 0, 0.057, -0.24, -0.1, 0.067,
    -0.157, -0.184,
  ])
  b[31].elements.splice(0, 7, 0.227, -0.22, -0.145, 0.085, -0.24, -0.14, 0.12)
  const period = 24.8
  a.character = {
    name: o.name,
    cue: [period, 6.15],
    voice: 'sigh',
    rate: 0.938,
    look: 0.29,
    pitch: 0.185,
    brace: 0.24,
    clutch: 0.12,
    breath: period / 6,
  }
  const waist = [body.hips, body.pelvis, 0]
  const [x, y, z] = body.face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const shift = new Matrix4()
  let bear = 0,
    bird = 0,
    sigh = 0,
    breath = 0
  a.elbowDirection = { '-1': [-0.93, -0.57, -0.298], 1: [0.228, -0.65, 0.57] }
  a.carry = (d, wrist, target) => {
    if (d > 0) {
      target.copy(hands[1])
      target.elements[13] += 0.006 * breath + 0.012 * bird - 0.009 * sigh + 0.004 * bear
      target.elements[14] += 0.005 * bear - 0.003 * breath
      return
    }
    shift.copy(b[3]).invert()
    pivot(
      b[2],
      b[1],
      waist,
      0.065 + 0.013 * breath + 0.026 * bear - 0.046 * bird + 0.022 * sigh,
      -0.82 + 0.032 * bear - 0.028 * bird,
      0.102 + 0.014 * breath - 0.021 * sigh,
      0.143,
      -0.017 + 0.005 * breath - 0.01 * sigh,
      0.048
    )
    pivot(
      b[3],
      b[2],
      neck,
      0.526 + 0.23 * (a.pitch - 0.1) + 0.179 * bear - 0.635 * bird + 0.073 * sigh,
      0.396 + 0.15 * a.yaw + 0.129 * bird - 0.084 * bear,
      0.09 - 0.07 * bird + 0.044 * bear,
      0.018,
      -0.049,
      0.015
    )
    shift.premultiply(b[3])
    for (let i = 4; i <= 12; i++) b[i].premultiply(shift)
    target.multiplyMatrices(b[1], hands[0])
  }
  const rolls = body.arms.map(({ shoulder, elbow, wrist, d }) => [
    roll(shoulder, elbow, d < 0 ? 0.3 : 0.08),
    roll(elbow, wrist, d < 0 ? -0.14 : -0.49),
  ])
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    const beat = t % period
    bear = pulse(beat, 4.42, 4.84, 5.17, 5.86)
    sigh = pulse(beat, 6.15, 6.74, 6.93, 7.88)
    bird = pulse(beat, 8.71, 9.31, 9.74, 10.86)
    breath = Math.sin((2 * Math.PI * t) / a.character.breath)
    act(actor, t, eye, distance)
    for (const [i, { id, finger }] of body.arms.entries()) {
      b[id].multiply(rolls[i][0])
      b[id + 1].multiply(rolls[i][1])
      b[finger].copy(b[id + 2])
    }
    for (const { d, ankle, thigh } of a.body.legs) {
      pivot(shift, b[0], ankle, d > 0 ? 0.467 : 0.351)
      b[thigh + 2].multiply(shift)
    }
  }
}
