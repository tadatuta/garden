import * as T from 'three'
import { color } from '../paint.js'
import { Model } from './art.js'
import { bind } from './rig.js'

// Find the outer chest in this particular pose. The clasp shares the skin's
// two bone weights, individual shape correction and the turn of the ribs.
function pin(actor) {
  const { pelvis, theta, dip, yaw } = actor.body
  const { position: p, joints: j } = actor.o.geometry.attributes
  const c = Math.cos(theta),
    s = Math.sin(theta)
  let best = Infinity,
    at
  for (let i = 0; i < p.count; i++) {
    if (j.getX(i) !== 2 || j.getY(i) > 3) continue
    const x = p.getX(i),
      y = p.getY(i) - pelvis,
      z = p.getZ(i)
    const h = c * y + s * z - x * dip,
      front = c * z - s * y + x * Math.sin(yaw)
    const d = (x + 0.088) ** 2 + (h - 0.454) ** 2 + (0.166 - front) ** 2 * 0.31
    if (d < best) {
      best = d
      at = i
    }
  }
  return { p: new T.Vector3().fromBufferAttribute(p, at), bone: j.getY(at), weight: j.getZ(at) / 255 }
}

const metals = { iron: [0x665f5a, 0xddd7b9], brass: [0x9d733b, 0xffdb87], bone: [0xb29772, 0xffedc7] }
function clasp(w, a, point) {
  const { metal, cut } = a.character
  const [dye, edge] = metals[metal]
  const m = new Model(w, a.u, a.v, 'Застёжка · ' + a.o.name)
  if (cut === 'cross') {
    m.box([0, 0, 0.003], [0.014, 0.074, 0.011], dye)
    m.box([0, 0.009, 0.004], [0.053, 0.015, 0.012], dye)
  } else if (cut === 'lozenge') {
    m.box([0, 0, 0], [0.043, 0.043, 0.016], dye, [0, 0, 0.7854])
    m.box([0, 0, 0.009], [0.029, 0.029, 0.004], edge, [0, 0, 0.7854])
  } else if (cut === 'leaf') {
    for (const side of [-1, 1])
      m.oval([side * 0.009, side * 0.009, 0], [0.012, 0.027, 0.007], dye, [0, 0, -0.64], 7)
    m.rod([-0.016, -0.029, 0.006], [0.019, 0.028, 0.006], 0.003, 0.001, edge, 5)
  } else {
    m.oval([0, 0, 0], [0.031, 0.032, 0.008], dye, undefined, 7)
    m.ring([0, 0, 0.005], 0.029, 0.003, edge, [0, 0, 0], 9)
  }
  m.oval([0, 0.004, 0.011], [0.009, 0.009, 0.006], edge, undefined, 6)
  const { theta, yaw } = a.body
  const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(theta, yaw - 0.25, 0))
  matrix.setPosition(
    point.p.clone().add(new T.Vector3(0, 0, 0.007).transformDirection(matrix).multiplyScalar(0.006))
  )
  for (const g of m.shapes) {
    g.applyMatrix4(matrix)
    bind(g, 2, point.bone, point.weight)
    // Negative values in this range do not sample the atlas.
    const art = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
    g.setAttribute('art', art)
  }
  const pin = m.place()
  pin.position.setScalar(0)
  pin.material = w.flesh
  pin.onBeforeRender = a.o.onBeforeRender
  a.o.add(pin)
}

// Facial features and movement belong to the person even in the
// absence of a costume. Negative tag for bare skin, positive for
// tailored cloth. Unassigned figures keep the seeded [-1, 1] weights.
export function penitent(w, o, role, period, at) {
  const a = o.actor,
    b = a.b
  o.name = role.name
  b[27].elements.splice(0, 4, ...role.build)
  b[27].elements.splice(8, 4, role.brace, role.look, 0, -2)
  b[30].elements.splice(0, 8, ...role.face)
  const [light, warm, shadow, pallor, cool] = role.tones
  b[30].elements.splice(12, 4, light, warm, light, shadow)
  b[31].elements.splice(4, 3, pallor, cool, shadow)
  a.character = { ...role, cue: [period, at] }
}

// Reserve the sewn trim and pin for clothed figures, e.g. the pikemen.
export function costume(w, o, role, period, at) {
  penitent(w, o, role, period, at)
  const a = o.actor,
    b = a.b
  b[27].elements.splice(8, 4, ...color(role.cloth).toArray(), 2)
  const motif = role.trim ?? ['round', 'lozenge', 'cross', 'leaf'].indexOf(role.cut)
  const edge = role.thread ?? metals[role.metal][0]
  b[27].elements.splice(12, 4, ...color(edge).toArray(), 1 + motif)
  const point = pin(a)
  a.character.pin = point.p.toArray()
  clasp(w, a, point)
}
