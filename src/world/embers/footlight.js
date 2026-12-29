// Beneath the round opening, around (31184,3550) in the museum image.
// The pale head leads the bent back to the right. The far hand and the
// stagger of the bare feet are inferred where the dark strokes merge.
import { MathUtils, Vector3 } from 'three'
import { clamp, color, fb, TAU } from '../../paint.js'
import { expression } from '../acting.js'
import { Model } from '../art.js'
import { cueOffset } from '../events.js'
import { portraitBody, portraitRig } from '../portraitBody.js'
import { attach, pivot, pulse } from '../rig.js'
import { placeParts } from '../sculpt.js'
import { sitter } from '../sitter.js'

const startle = [19, 3.32]
const scale = 0.218
const { smoothstep } = MathUtils

// Broken olive half-tones on the back and a narrow catch of light on
// the near shoulder. Keep the pink of the cheek distinct from that edge.
function glaze(g, head) {
  const { position: p, color: c, normal: n } = g.attributes
  const shadow = color(0x111612),
    ash = color(0xb6b58d),
    dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const stroke = fb(41 * x + 18 * z, 25 * y - 15 * z)
    const plane = clamp(0.77 * n.getY(i) + 0.56 * n.getZ(i) - 0.28 * n.getX(i))
    dye.fromBufferAttribute(c, i)
    if (head) {
      const light = smoothstep(z + 0.56 * (y - 1.66) - 0.31 * x, -0.036, 0.12)
      dye.multiplyScalar((0.34 + 0.66 * light) * (0.91 + 0.18 * plane + 0.11 * stroke))
    } else {
      const shoulder = smoothstep(-x, 0.06, 0.17) * smoothstep(y, 1.14, 1.4)
      const throat = smoothstep(y, 1.44, 1.61) * smoothstep(z, -0.018, 0.105)
      const rim = clamp(plane ** 3 * (0.21 + 0.7 * shoulder) * (0.87 + 0.56 * stroke))
      dye
        .lerp(shadow, 0.84 - 0.06 * stroke - 0.47 * throat)
        .lerp(ash, rim)
        .multiplyScalar(0.55 + 0.45 * smoothstep(y, 0.1, 1.24))
      // Flatten the two pads resting on the landing, retaining the instep.
      if (y < 0.08) p.setY(i, Math.max(0, y - 0.004 * (1 - smoothstep(y, 0.01, 0.08))))
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
}

function lookUp({ b, face, hips, nape, arms }, time) {
  const t = cueOffset(time, startle, startle[1])
  const breath = 0.5 - 0.5 * Math.cos((5 * TAU * (t + startle[1])) / startle[0])
  // The eyes find the opening first. The chin comes up sharply, then
  // the ribs follow and the fingers curl as the shoulders settle.
  const sight = pulse(t, -0.46, -0.31, 2.41, 3.23)
  const lift = pulse(t, -0.35, 0, 1.96, 3.86)
  const catchBreath = pulse(t, -0.2, 0.26, 0.55, 1.32)
  const recoil = pulse(t, -0.16, 0.48, 1.59, 3.27)
  const seek = pulse(t, 7.43, 8.67, 9.42, 11.37)
  const returnLook = pulse(t, 11.62, 12.45, 13.91, 15.18)
  pivot(
    b[2],
    b[0],
    hips,
    0.026 * seek,
    0.035 * lift - 0.1 * returnLook,
    -0.36 + 0.015 * breath + 0.139 * recoil - 0.05 * seek
  )
  pivot(
    b[3],
    b[2],
    nape,
    0.073 * lift,
    0.157 * sight - 0.27 * returnLook,
    0.225 + 0.67 * lift - 0.181 * seek + 0.019 * breath
  )
  const blink =
    pulse(t, 2.17, 2.26, 2.31, 2.48) +
    pulse(t, 6.49, 6.58, 6.63, 6.84) +
    pulse(t, 11.88, 11.96, 12.01, 12.17)
  expression(
    b,
    face,
    blink,
    0.12 + 0.31 * sight - 0.61 * returnLook,
    -0.09 + 0.81 * sight - 0.32 * seek,
    -0.17 + 0.76 * sight - 0.13 * seek,
    -0.2,
    0.07 + 0.51 * catchBreath + 0.08 * breath,
    0.1 * (1 - lift),
    0.14 * returnLook
  )
  for (const { id, d, shoulder, elbow, wrist, knuckle, finger } of arms) {
    const near = d < 0
    const reach = near ? 0.23 * recoil : 0.12 * seek
    pivot(
      b[id],
      b[2],
      shoulder,
      -d * (0.063 + 0.08 * recoil),
      0,
      (near ? 0.28 : 0.6) - 0.09 * recoil + 0.019 * breath
    )
    pivot(b[id + 1], b[id], elbow, 0, 0, (near ? -0.18 : 0.18) + reach)
    pivot(b[id + 2], b[id + 1], wrist, 0, 0.12 * d * recoil, -0.16 * recoil - 0.08 * seek)
    pivot(b[finger], b[id + 2], knuckle, d * (0.14 * recoil + 0.09 * breath))
  }
}

export function footlight(w, gable, origin, b) {
  const m = new Model(w, 1434.2, 163.2, 'Светлая голова у подножия лестницы')
  const rig = portraitRig(w, m, 5, false)
  const body = rig.actor.body
  const trunk = portraitBody(rig.geometry)
  m.shapes.push(trunk)
  sitter(
    m,
    body.face.origin,
    5,
    [0.07, -0.38, -0.09],
    { skin: 0xf4d9b7, wig: 0x766243, size: 0.136, length: 0.24, sitter: true },
    { tension: 0.84, lean: -0.38, flush: 0.47 }
  )
  for (const g of m.shapes) glaze(g, g !== trunk)
  // Turn the whole bind pose from the portrait's +Z into the gable's +X.
  const frame = placeParts(m, 0, [-0.016, 0, 0], [0, Math.PI / 2, 0], [scale, scale, scale])
  const local = (p) => new Vector3(...p).applyMatrix4(frame).toArray()
  const hips = local([body.hips, body.pelvis, 0])
  const nape = local([-0.016, 1.565, 0.042])
  const arms = body.arms.map(({ id, d, finger, shoulder, elbow, wrist, knuckle }) => ({
    id,
    d,
    finger,
    shoulder: local(shoulder),
    elbow: local(elbow),
    wrist: local(wrist),
    knuckle: local(knuckle),
  }))
  const [face] = m.faces
  face.origin = local(face.origin)
  face.frame.premultiply(frame).scale(new Vector3().setScalar(1 / scale))
  face.inverse.copy(face.frame).invert()
  face.h *= scale
  const o = m.place(b, gable.rotation.y, 0, 0)
  o.position.copy(origin).applyQuaternion(gable.quaternion).add(gable.position)
  o.material = w.flesh
  o.actor = attach(w, o, lookUp, { key: 'ladder-light', u: m.u, v: m.v, hips, nape, arms, face })
  return o.actor
}
