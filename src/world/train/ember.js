import { MathUtils, Matrix4, Vector3 } from 'three'
import { hand } from '../people.js'
import { skins } from '../portrait.js'
import { Model } from '../art.js'
import { pivot, pulse } from '../rig.js'

const { smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)

// Draw the light short wave over the forehead and tuck the ends in
// behind the ear. Keep the glints on the curved ridges of the locks.
function gold(v, c) {
  const { x, y, z } = v
  const a = Math.atan2(x, z + 0.06)
  const turn = a + 0.084 * Math.sin(y * 6 + 1.3 * a) + 0.14 * y
  const wave = Math.cos(13 * turn - 0.64 * Math.sin(7 * y))
  const nape = smoothstep(-y, 0.12, 0.95)
  const fringe = smoothstep(z, 0.28, 0.74) * bell((y - 0.61) / 0.3)
  const radius = 0.077 * bell((y - 0.25) / 0.49) - 0.23 * nape + 0.025 * wave
  v.x += x * radius + 0.048 * fringe
  v.z += (z + 0.07) * radius + 0.063 * nape + 0.04 * fringe
  v.y += nape * (-0.64 - y + 0.038 * wave) * 0.81 - fringe * (0.075 + 0.044 * wave)
  const stroke = 0.054 * Math.cos(32 * turn + 0.48 * wave) + 0.024 * Math.cos(61 * turn + 2 * y)
  const hue =
    0.54 + 0.101 * y - 0.072 * nape + 0.042 * wave + stroke + 0.28 * (c.x - 0.51) + 0.09 * fringe
  c.set(hue, 0.766 * hue - 0.016, 0.414 * hue + 0.014)
}

// The raised blade slopes towards the neck. On the other side the
// scapula comes further round the ribs towards the reaching arm.
function back(v, c, body) {
  const { x, y, z } = v
  const s = Math.sin(body.theta),
    k = Math.cos(body.theta)
  const h = (y - body.pelvis) * k + s * z
  const t = MathUtils.clamp(h / 0.528, 0, 1)
  const lateral = x - 0.007 * Math.sin(6.1 * t)
  const depth =
    s * (y - body.pelvis) - k * z - lateral * Math.sin(body.yaw * t) - 0.022 * Math.sin(t * 5.31)
  const u = Math.abs(lateral)
  const rear = smoothstep(depth, 0.005, 0.077) * (1 - smoothstep(u, 0.164, 0.238))
  if (!rear) return
  const lift = h + (x < 0 ? -0.019 : 0.015)
  const wing = u - 0.086 - (lift - 0.425) * (x < 0 ? 0.41 : 0.13)
  const blade = bell(wing / 0.057) * bell((lift - 0.427) / 0.077)
  const line = bell((wing + 0.026) / 0.017) * bell((lift - 0.42) / 0.062)
  const rim = bell((lift - 0.476 - 0.42 * wing) / 0.022) * bell((u - 0.107) / 0.068)
  const fold = bell((lift - 0.35 - 0.47 * wing) / 0.026) * bell(wing / 0.049)
  const muscle = bell((u - 0.029 - 0.07 * h) / 0.022) * bell((h - 0.258) / 0.16)
  const hollow = bell((u - 0.094) / 0.046) * bell((h - 0.21) / 0.075)
  const crest = bell((h - 0.135 + 0.29 * (u - 0.05)) / 0.027) * bell((u - 0.079) / 0.057)
  const seat = bell((u - 0.081) / 0.066) * bell((h - 0.041 - 0.21 * x) / 0.079)
  const valley = bell(u / 0.015) * bell((h - 0.234) / 0.181)
  const rise =
    rear *
    (0.008 * blade +
      0.004 * rim -
      0.005 * fold +
      0.006 * muscle -
      0.007 * hollow +
      0.006 * crest +
      0.009 * seat -
      0.004 * valley)
  v.y += s * rise
  v.z -= k * rise
  c.multiplyScalar(
    1 +
      rear *
        (0.097 * line +
          0.103 * rim -
          0.101 * fold +
          0.061 * muscle -
          0.083 * hollow +
          0.077 * crest +
          0.089 * seat -
          0.11 * valley)
  )
  c.z += rear * (0.026 * blade - 0.03 * seat - 0.021 * hollow)
}

// Replace the closed grip in the same bind frame, retaining the nail
// strokes and knuckle creases. The thumb spreads away from the index.
function fingers(w, a, g, arm, first) {
  const { elbow, wrist, d } = arm
  const m = new Model(w, a.u, a.v)
  hand(m, elbow, wrist, d, skins[a.k], false, d < 0 ? 1.71 : 0.81, -0.07)
  const { position: p, color: c, joints: j } = g.attributes
  const inv = frame(arm)
  const rest = inv.clone().invert()
  const v = new Vector3()
  let at = first
  for (const [part, surface] of m.shapes.entries()) {
    const { position, color } = surface.attributes
    for (let i = 0; i < position.count; i++, at++) {
      v.fromBufferAttribute(position, i).applyMatrix4(inv)
      if (d < 0) {
        if (part >= 1 && part <= 4) {
          const tip = smoothstep(v.y, 0.084, 0.167)
          v.x -= tip * (0.009 + 0.001 * part)
          v.z += tip * (part - 2.5) * 0.0021
        }
        if (part >= 5) {
          const fan = smoothstep(v.y, 0.025, 0.115)
          v.z -= 0.036 * fan
          v.y -= 0.029 * fan
          v.x -= 0.021 * fan
        }
      }
      j.setZ(at, 255 * smoothstep(v.y, 0.087, 0.148))
      v.applyMatrix4(rest)
      p.setXYZ(at, v.x, v.y, v.z)
      c.copyAt(at, color, i)
    }
  }
}

function study(w, a) {
  const { o, b, body } = a
  const g = (o.geometry = o.geometry.clone())
  g.sitter = body
  const { position: p, joints: j, normal, color } = g.attributes
  const saved = normal.array.slice()
  const v = new Vector3(),
    c = new Vector3()
  let portrait = false
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i),
      other = j.getY(i)
    if (id === 4) portrait = true
    if ((other === 25 || other === 26) && j.getY(i - 1) !== other)
      fingers(w, a, g, body.arms[other - 25], i)
    v.fromBufferAttribute(p, i)
    c.fromBufferAttribute(color, i)
    if (portrait && id === 3 && other === 2) {
      gold(v.applyMatrix4(b[29]), c)
      v.applyMatrix4(b[28])
      j.setZ(i, 0)
    } else if (id < 3 || id >= 13) {
      if (id <= 2 || id === 19 || id === 22) back(v, c, body)
      const { x, y, z } = v
      const brush =
        0.021 * Math.cos(173 * x + 32 * z + 2 * Math.sin(26 * y + 17 * x)) * Math.sin(44 * y - 27 * z) +
        0.012 * Math.sin(233 * y + 82 * x + 31 * z)
      c.multiplyScalar(0.979 + brush)
      c.y *= 0.969
      c.z *= 0.932
      if (id >= 19 && id <= 24) {
        const calf = bell((y + 0.29) / 0.09) * bell((z - 0.197) / 0.064)
        const heel = bell((y + 0.569) / 0.028) * bell(z / 0.036)
        const tendon = bell((Math.abs(x) - 0.501) / 0.015) * bell((y + 0.45) / 0.088)
        const ankle = bell((y + 0.532) / 0.024)
        c.multiplyScalar(1 + 0.071 * calf + 0.061 * heel + 0.081 * tendon - 0.066 * ankle)
        v.z -= 0.008 * calf + 0.001 * heel
      }
    } else continue
    p.setXYZ(i, v.x, v.y, v.z)
    color.setXYZ(i, c.x, c.y, c.z)
  }
  g.computeVertexNormals()
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i)
    if (id >= 3 && id <= 12 && j.getY(i) !== 2)
      normal.setXYZ(i, saved[3 * i], saved[3 * i + 1], saved[3 * i + 2])
  }
  g.computeBoundingBox()
  g.computeBoundingSphere()
}

function frame({ d, wrist, knuckle }) {
  const along = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const palm = new Vector3(-d, 0, 0.18)
  palm
    .addScaledVector(along, -palm.dot(along))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  return new Matrix4()
    .makeBasis(palm, along, new Vector3().crossVectors(palm, along))
    .setPosition(...wrist)
    .invert()
}
function hold(arm) {
  const right = arm.d < 0
  const along = (right ? new Vector3(-0.12, 1, 0.096) : new Vector3(1, -0.51, -0.16)).normalize()
  const palm = right ? new Vector3(0.113, 0, 1) : new Vector3(0, -1, 0.36)
  const edge = new Vector3().crossVectors(palm, along).normalize()
  palm.crossVectors(along, edge)
  return new Matrix4()
    .makeBasis(palm, along, edge)
    .setPosition(...(right ? [-0.315, 0.85, 0.29] : [0.56, 0.32, 0.04]))
    .multiply(frame(arm))
}

export function ember(w, a) {
  const { o, b, body } = a
  o.name = 'Золотистый всадник под хвостом синей рыбы'
  o.position.x = -0.11
  o.rotation.x = -0.146
  o.scale.x = 1.21
  study(w, a)
  // Narrow smiling mouth below a long bridge and a high swept brow.
  b[27].elements.splice(0, 8, 0.32, -0.204, -0.14, -0.23, 0.31, 0.38, -0.12, 0)
  b[30].fromArray([
    -0.25, -0.35, 0.14, 0.18, -0.19, 0.84, -0.39, 0.151, 0.03, 0, 0.081, 0.19, 0.015, 0.025, -0.13, -0.24,
  ])
  b[31].elements.splice(0, 7, 0.28, -0.19, -0.61, 0.11, 0.31, 0.21, 0.12)
  const period = 28.6
  a.character = {
    name: o.name,
    cue: [period, 14.8],
    voice: 'laugh',
    rate: 0.958,
    look: 0.49,
    pitch: 0.13,
    brace: 0.32,
    clutch: 0.27,
    breath: period / 6,
  }
  const hands = body.arms.map(hold)
  const waist = [body.hips, body.pelvis, 0]
  const [x, y, z] = body.face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const shift = new Matrix4()
  let glance = 0,
    nod = 0,
    breath = 0
  a.elbowDirection = { '-1': [-0.78, -1, 0.451], 1: [0.01, -0.67, 0.98] }
  a.carry = (d, wrist, target) => {
    if (d < 0) {
      shift.copy(b[3]).invert()
      pivot(
        b[2],
        b[1],
        waist,
        -0.094 + 0.018 * breath + 0.038 * nod,
        0.281 + 0.057 * glance,
        -0.056 - 0.031 * glance,
        0,
        0.005 * breath + 0.008 * a.character.lip
      )
      pivot(
        b[3],
        b[2],
        neck,
        0.037 + 0.33 * (a.pitch - 0.1) + 0.084 * nod,
        1.024 + 0.164 * a.yaw + 0.082 * glance,
        0.037 * glance
      )
      shift.premultiply(b[3])
      for (let i = 4; i <= 12; i++) b[i].premultiply(shift)
      target.copy(hands[0])
    } else target.copy(hands[1])
  }
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    const beat = (t % period) - 13.02
    glance = pulse(beat, 0.08, 0.62, 1.64, 2.96)
    nod = pulse(beat, 0.52, 0.86, 0.94, 1.44) + 0.55 * pulse(beat, 1.78, 1.98, 2.12, 2.58)
    breath = Math.sin((t * 2 * Math.PI) / a.character.breath + a.phase)
    act(actor, t, eye, distance)
    // Let the laugh reach the corners of his mouth before the voice.
    b[10].elements[13] += 0.0027 * glance + 0.0014 * a.character.lip
    b[25].copy(b[15])
    for (const { d, knee, ankle, thigh } of body.legs) {
      pivot(shift, b[0], knee, d < 0 ? -0.47 : -0.29, 0, -d * (d < 0 ? 0.115 : 0.092))
      b[thigh + 1].premultiply(shift)
      b[thigh + 2].premultiply(shift)
      pivot(shift, b[0], ankle, d < 0 ? 1.233 : 0.723, d < 0 ? 0.026 : 0.08)
      b[thigh + 2].multiply(shift)
    }
  }
}
