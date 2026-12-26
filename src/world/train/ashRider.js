import { MathUtils, Matrix4, Vector3 } from 'three'
import { pivot, pulse } from '../rig.js'

const bell = (x) => Math.exp(-x * x)
const { smoothstep } = MathUtils

// Draw the short hair in the portrait's own frame. The bronze light on
// the crown falls in narrow, nearly straight strokes to the tucked ends.
function page(v, tint) {
  const { x, y, z } = v
  const side = 1 - smoothstep(z, 0.05, 0.57)
  const bottom = smoothstep(-y, 0.28, 0.96)
  const part = Math.atan2(x, z + 0.075)
  const comb = 28 * part + 2.4 * y + 0.55 * Math.sin(5 * part - y)
  const edge = -0.834 + 0.062 * Math.abs(x) + 0.026 * Math.sin(comb)
  v.y += bottom * (edge - y) * 0.69 - 0.084 * side * bell((y + 0.27) / 0.33)
  // Fair the locks to a single round profile behind the ear. Leave
  // some of each individual ridge in relief against that surface.
  const volume = Math.sqrt(Math.max(0.13, 1 - ((v.y - 0.059) / 1.072) ** 2))
  const radial = Math.hypot(x / 0.867, (z + 0.062) / 1.019)
  const weight = side * smoothstep(radial, 0.42, 0.77) * (1 - smoothstep(y, 0.53, 0.91))
  const roll = 1 + weight * (0.79 * (volume / Math.max(radial, 0.2) - 1) + 0.009 * Math.sin(comb))
  v.x *= roll
  v.z = (z + 0.062) * roll - 0.062 + 0.139 * bell((y + 0.24) / 0.49) * bell(z / 0.32)
  const streak = 0.044 * Math.cos(comb) + 0.022 * Math.sin(2.37 * comb)
  const ochre = 0.605 + 0.055 * y + streak - 0.058 * bottom + 0.24 * (tint.x - 0.36)
  tint.set(ochre, ochre * 0.812, ochre * 0.493)
}

// Work back along the curved centre of the rib cage. The blade nearer
// the fish lifts a little higher, while the opposite flank bears weight.
function back(v, tint, body) {
  const c = Math.cos(body.theta),
    s = Math.sin(body.theta)
  const y = v.y - body.pelvis
  const t = MathUtils.clamp((c * y + s * v.z) / (0.528 + v.x * body.dip), 0, 1)
  const signed = (v.x - 0.007 * Math.sin(t * 6.1)) / Math.cos(t * body.yaw)
  const x = Math.abs(signed)
  const h = c * y + s * v.z - signed * body.dip * t
  const rear = s * y - c * v.z - signed * Math.sin(t * body.yaw) - 0.022 * Math.sin(t * 5.31)
  const fade = smoothstep(rear, 0.012, 0.083) * (1 - smoothstep(x, 0.162, 0.226))
  if (!fade) return
  const height = h + (signed < 0 ? -0.014 : 0.009)
  const wing = x - 0.094 - 0.21 * (height - 0.415)
  const blade = bell(wing / 0.044) * bell((height - 0.421) / 0.077)
  const lip = bell((wing + 0.032) / 0.019) * bell((height - 0.408) / 0.069)
  const under = bell((height - 0.342 - 0.52 * wing) / 0.023) * bell(wing / 0.047)
  const shoulder = bell((height - 0.492 - 0.26 * wing) / 0.023) * bell((x - 0.119) / 0.063)
  const channel = bell((x - 0.028 - 0.064 * h) / 0.027) * bell((h - 0.242) / 0.142)
  const hollow = bell((x - 0.097) / 0.048) * bell((h - 0.204) / 0.094)
  const crest = bell((h - 0.137 + 0.29 * (x - 0.053)) / 0.028) * bell((x - 0.094) / 0.069)
  const seat = bell((x - 0.08) / 0.058) * bell((h - 0.037 + 0.17 * signed) / 0.064)
  const relief =
    fade *
    (0.0065 * blade +
      0.003 * shoulder -
      0.004 * under +
      0.006 * channel -
      0.007 * hollow +
      0.004 * crest +
      0.004 * seat)
  v.z -= c * relief
  v.y += s * relief
  const stroke =
    Math.sin(172 * signed + 2.1 * Math.sin(18 * h + 5 * signed)) * Math.cos(46 * h - 31 * signed)
  const umber = 0.094 * under + 0.072 * hollow + 0.085 * bell(x / 0.016) * bell((h - 0.23) / 0.15)
  const light =
    0.091 * shoulder + 0.067 * lip + 0.05 * channel + 0.064 * crest + 0.071 * seat + 0.023 * stroke
  tint.multiplyScalar(1 + fade * (light - umber))
  tint.z += fade * (0.029 * blade - 0.027 * hollow - 0.023 * seat)
}

function study(w, { o, b, body }) {
  const g = (o.geometry = o.geometry.clone())
  g.sitter = body
  const { position: p, joints: j, color, normal } = g.attributes
  const v = new Vector3(),
    tint = new Vector3()
  const saved = normal.array.slice()
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i)
    v.fromBufferAttribute(p, i)
    tint.fromBufferAttribute(color, i)
    if (id === 3 && j.getY(i) === 2) {
      page(v.applyMatrix4(b[29]), tint)
      v.applyMatrix4(b[28])
      j.setZ(i, 0)
    } else if (id === 1 || id === 2 || id === 19 || id === 22) back(v, tint, body)
    else continue
    p.setXYZ(i, v.x, v.y, v.z)
    color.setXYZ(i, tint.x, tint.y, tint.z)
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

function palm({ d, wrist, knuckle }) {
  const along = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const inward = new Vector3(-d, 0, 0.18)
  inward
    .addScaledVector(along, -inward.dot(along))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  const edge = new Vector3().crossVectors(inward, along)
  const rest = new Matrix4()
    .makeBasis(inward, along, edge)
    .setPosition(...wrist)
    .invert()
  const aim = (d < 0 ? new Vector3(-0.35, 0.06, 1) : new Vector3(-1, 0.14, -0.64)).normalize()
  const normal = d < 0 ? new Vector3(0, 1, 0) : new Vector3(-0.11, 0.18, -1)
  const outer = new Vector3().crossVectors(normal, aim).normalize()
  normal.crossVectors(aim, outer)
  const end =
    d < 0
      ? new Vector3(-0.24, 0.706, 0.362).addScaledVector(aim, -0.076).addScaledVector(normal, -0.03)
      : new Vector3(-0.033, 0.224, 0.216)
  return new Matrix4().makeBasis(normal, aim, outer).setPosition(end).multiply(rest)
}

export function ashRider(w, a) {
  const { b, body, o } = a
  o.name = 'Русый всадник под головой синей рыбы'
  o.position.x = -0.11
  o.rotation.x = -0.143
  o.scale.x = 1.21
  study(w, a)
  // Receding chin, a projecting bridge and the nearly closed eyelids.
  b[27].elements.splice(0, 8, 0.46, -0.23, -0.28, -0.07, 0.36, 0.63, -0.24, 0)
  b[30].fromArray([
    -0.19, -0.42, 0.26, 0.21, -0.28, 0.81, -0.32, -0.06, 0.13, 0, 0.32, -0.16, 0.04, -0.14, -0.27, 0.04,
  ])
  b[31].elements.splice(0, 7, 0.21, -0.21, -0.56, -0.25, 0.38, 0.13, 0.16)
  const period = 28.6
  a.character = {
    name: o.name,
    cue: [period, 11.35],
    voice: 'sigh',
    rate: 0.91,
    look: -0.61,
    pitch: -0.22,
    brace: 0.34,
    clutch: 0.42,
    breath: period / 6,
  }
  const hands = body.arms.map(palm)
  const waist = [body.hips, body.pelvis, 0]
  const [x, y, z] = body.face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const shift = new Matrix4()
  let answer = 0,
    nod = 0,
    breathe = 0
  a.elbowDirection = { '-1': [-0.33, -1, 0.31], 1: [0.88, -0.33, -0.26] }
  a.carry = (d, wrist, target) => {
    if (d < 0) {
      // Turn the shoulder sockets together before the two arm solves.
      shift.copy(b[3]).invert()
      pivot(
        b[2],
        b[1],
        waist,
        -0.084 + 0.017 * breathe + 0.064 * a.character.braced,
        -0.425 - 0.054 * answer,
        -0.038 + 0.012 * breathe,
        0,
        0.006 * breathe
      )
      pivot(
        b[3],
        b[2],
        neck,
        0.055 + 0.38 * (a.pitch - 0.1) + 0.096 * nod,
        -1.06 + 0.23 * a.yaw - 0.117 * answer,
        0.039 * answer
      )
      shift.premultiply(b[3])
      for (let i = 4; i <= 12; i++) b[i].premultiply(shift)
      target.copy(hands[0])
    } else {
      target.multiplyMatrices(b[1], hands[1])
      target.elements[13] += 0.006 * breathe
    }
  }
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    const beat = (t % period) - 13.02
    answer = pulse(beat, 0.08, 0.58, 1.21, 2.28)
    nod = pulse(beat, 0.46, 0.82, 0.91, 1.43)
    breathe = Math.sin((2 * Math.PI * t) / a.character.breath + a.phase)
    act(actor, t, eye, distance)
    for (const { d, thigh, knee, ankle } of body.legs) {
      pivot(shift, b[0], knee, d < 0 ? -0.29 : -0.234, 0, -d * 0.066)
      b[thigh + 1].premultiply(shift)
      b[thigh + 2].premultiply(shift)
      pivot(shift, b[0], ankle, 0.61)
      b[thigh + 2].multiply(shift)
    }
  }
}
