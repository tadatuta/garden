import { BufferGeometry, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { cuts } from '../foley.js'
import { expression } from './acting.js'
import { Model, gold, ink } from './art.js'
import { mount } from './chorus.js'
import { base, X, Z } from './map.js'
import { person } from './people.js'
import { blink, drift, pivot, pulse, random } from './rig.js'

const rim = 0.062
const grip = new Vector3(-0.209, 0.938, 0.16)
const vesselOffset = new Vector3(0.078, 0.018, 0)
const gilt = 0xffd578
function fittings(w, o) {
  // The open upper section of the sound box, in the sitter's frame.
  const m = new Model(w, 1542, 758, 'Кривошип колёсной лиры')
  const ratio = 0.055 / 1.64
  m.rod([0, rim - 0.016, 0], [0, rim, 0], 17.1 * ratio, 17 * ratio, 0xb87d41, 28).scale(1, 1, 7 / 17)
  const path = [
    [-0.088, rim, 0.218],
    [-0.088, 0.56, 0.248],
    [-0.291, 0.56, 0.14],
    [-0.291, 1.123, 0.14],
  ]
  for (let i = 1; i < path.length; i++) {
    m.rod(path[i - 1], path[i], 0.011, 0.011, 0x777367, 10)
    m.oval(path[i], [0.014, 0.014, 0.014], gilt, [], 10)
  }
  m.rod(path[0], [-0.088, 0.106, 0.221], 0.032, 0.02, gold)
  m.rod([-0.291, 0.912, 0.14], [-0.291, 1.038, 0.14], 0.017, 0.017, ink)
  mount(m, o, [0, 0, 0])

  // Hammered bowl with a rolled lip and a small weight hanging from the rim.
  const cup = new Model(w, 1542, 758, 'Золотая чаша с подвеской')
  cup.lathe(
    [0, 0, 0],
    [
      [0, 0],
      [0.029, 0],
      [0.03, 0.009],
      [0.052, 0.017],
      [0.079, 0.046],
      [0.093, 0.079],
      [0.086, 0.079],
      [0.068, 0.046],
      [0.041, 0.023],
      [0, 0.017],
    ],
    gold,
    28
  )
  cup.ring([0, 0.079, 0], 0.091, 0.006, gilt)
  cup.ring([0, 0.046, 0], 0.079, 0.0026, 0x834e29)
  cup.oval([0, 0.059, 0], [0.075, 0.003, 0.075], 0x56271b, [], 24)
  const bowl = mount(cup, o, [0, 0, 0])
  const cord = new Model(w, 1542, 758, 'Подвеска чаши')
  cord.rod([0, 0, 0], [0, -0.169, 0], 0.002, 0.002, gilt, 6)
  cord.oval([0, -0.179, 0], [0.015, 0.021, 0.015], gold, [], 11)
  return [bowl, mount(cord, bowl, [0.093, 0.079, 0])]
}

// Keep the turn of the ribs out of the shoulder seam. Constrain the
// elbow and wrist bends to the joint rather than the whole forearm.
function reweight(o, arms) {
  const source = o.geometry
  const g = new BufferGeometry().setIndex(source.index)
  for (const [name, attr] of Object.entries(source.attributes))
    g.setAttribute(name, name === 'joints' ? attr.clone() : attr)
  g.sitter = source.sitter
  o.geometry = g
  const { position: p, joints: j } = g.attributes
  const v = new Vector3()
  for (const { thigh, knee, ankle } of o.actor.body.legs) {
    const end = new Vector3(...ankle),
      dir = end
        .clone()
        .sub(new Vector3(...knee))
        .normalize()
    for (let i = 0; i < j.count; i++) {
      const x = j.getX(i),
        y = j.getY(i)
      if (Math.min(x, y) !== thigh + 1 || Math.max(x, y) !== thigh + 2) continue
      const h = v.fromBufferAttribute(p, i).sub(end).dot(dir)
      j.setXYZ(i, thigh + 1, thigh + 2, Math.round(255 * MathUtils.smoothstep(h, -0.068, 0.027)))
    }
  }
  for (const { id, shoulder, elbow, wrist } of arms) {
    const mid = new Vector3(...elbow)
    const axis = new Vector3(...wrist).sub(mid)
    const upper = mid.clone().sub(new Vector3(...shoulder))
    const length = axis.length(),
      start = upper.length()
    axis.normalize()
    upper.normalize()
    for (let i = 0; i < j.count; i++) {
      const x = j.getX(i),
        y = j.getY(i)
      if ((x === id && y <= 2) || (y === id && x <= 2)) {
        const weight = v.fromBufferAttribute(p, i).sub(mid).dot(upper) + start
        j.setXYZ(i, 2, id, Math.round(255 * MathUtils.smoothstep(weight, -0.05, 0.1)))
      }
      if (Math.min(x, y) < id || Math.max(x, y) > id + 2) continue
      v.fromBufferAttribute(p, i).sub(mid)
      const f = v.dot(axis)
      const h = f < 0 ? v.dot(upper) : f
      if (f < 0.116) j.setXYZ(i, id, id + 1, Math.round(255 * MathUtils.smoothstep(h, -0.063, 0.069)))
      else
        j.setXYZ(i, id + 1, id + 2, Math.round(255 * MathUtils.smoothstep(f - length, -0.038, 0.012)))
    }
  }
}

// Map the open and the planted hand frames in extremities.js onto the
// upright grip and the upturned palm respectively.
function armPose(b, arm, along, normal, pole) {
  const { id, finger, d } = arm
  const s = new Vector3(...arm.shoulder),
    e = new Vector3(...arm.elbow),
    w = new Vector3(...arm.wrist)
  const upper = e.clone().sub(s),
    lower = w.clone().sub(e)
  const a = upper.lengthSq(),
    c = lower.lengthSq()
  upper.normalize()
  lower.normalize()
  const axis = d > 0 ? new Vector3(0.26, -0.172, 0.95).normalize() : lower
  const inner = d > 0 ? new Vector3(0, -1, 0) : new Vector3(1, 0, 0.18)
  inner
    .addScaledVector(axis, -inner.dot(axis))
    .normalize()
    .applyAxisAngle(axis, -0.07 * d)
  const v = new Vector3(),
    q = new Quaternion()
  const hinge = new Vector3().crossVectors(along, normal)
  const hand = new Matrix4()
    .makeBasis(v.crossVectors(axis, inner), axis, inner)
    .invert()
    .premultiply(new Matrix4().makeBasis(hinge, along, normal))
  const shoulder = new Vector3(),
    elbow = new Vector3(),
    line = new Vector3()
  const parent = new Quaternion(),
    rotated = new Vector3()
  function aim(out, from, dir, start, end, frame) {
    parent.setFromRotationMatrix(frame)
    rotated.copy(dir).applyQuaternion(parent)
    q.setFromUnitVectors(rotated, v.subVectors(end, start).normalize()).multiply(parent)
    out.makeRotationFromQuaternion(q)
    out.setPosition(v.copy(from).applyQuaternion(q).negate().add(start))
  }
  return (target, curl) => {
    shoulder.copy(s).applyMatrix4(b[2])
    line.subVectors(target, shoulder)
    const distance = line.length()
    line.normalize()
    const run = (distance * distance + a - c) / (2 * distance)
    elbow
      .copy(pole)
      .addScaledVector(line, -pole.dot(line))
      .setLength(Math.sqrt(Math.max(0, a - run * run)))
      .add(shoulder)
      .addScaledVector(line, run)
    aim(b[id], s, upper, shoulder, elbow, b[2])
    aim(b[id + 1], e, lower, elbow, target, b[id])
    b[id + 2].copy(hand).setPosition(v.copy(w).applyMatrix4(hand).negate().add(target))
    const knuckle = line.copy(target).addScaledVector(along, 0.082)
    const fingers = b[finger].makeRotationAxis(hinge, curl)
    fingers.setPosition(v.copy(knuckle).applyMatrix4(fingers).negate().add(knuckle)).multiply(b[id + 2])
  }
}

export function gurdyRider(w) {
  const o = person(w, 1542, 758, 1.64, -0.147, 'sit', 1, base(1540, 758) + 189 * 0.055 - rim * 1.64)
  o.position.x = X(1540)
  o.position.z = Z(758)
  o.scale.setScalar(1.64)
  o.name = 'Слепец с чашей на колёсной лире'
  const { body, b, id } = o.actor
  const { arms, legs, face, pelvis } = body
  reweight(o, arms)
  const [bowl, cord] = fittings(w, o)
  const handle = armPose(
    b,
    arms[0],
    new Vector3(-1, 0, 0),
    new Vector3(0, 0, -1),
    new Vector3(-0.39, -0.61, 0.48)
  )
  const offer = armPose(
    b,
    arms[1],
    new Vector3(1, 0, 0),
    new Vector3(0, 1, 0),
    new Vector3(-0.15, -1, 0.04)
  )
  const rest = new Vector3(),
    hips = [0, pelvis, 0],
    neck = [face.origin[0], face.origin[1] - 0.098, face.origin[2] - 0.023]
  const lean = new Matrix4()
  // Narrow temples, heavy lids and hollow cheeks below a high brow.
  b[27].elements.splice(0, 6, 0.61, -0.29, -0.42, -0.15, -0.48, 0.89)
  b[30].elements.splice(0, 8, -0.37, -0.26, -0.74, 0.44, 0.29, 0.71, -0.26, -0.56)
  b[30].elements.splice(12, 4, -0.72, 0.13, -0.5, 0.38)
  b[31].elements.splice(0, 7, 0.38, 0.19, -0.48, -0.23, -0.3, -0.41, -0.14)
  const cue = [12.83, 5.29],
    rate = 0.823
  const role = (o.actor.character = { name: o.name, voice: 'groan', rate, cue })
  const curve = cuts[role.voice][2]
  o.actor.update = (a, t) => {
    const cycle = Math.floor((t - cue[1]) / cue[0])
    const local = t - cue[1] - cycle * cue[0]
    const beat = local > cue[0] - 1 ? local - cue[0] : local
    const sample = local * rate * (0.975 + 0.05 * random(id, cycle)) * 20
    const i = Math.floor(sample)
    role.lip = 0.83 * ((curve[i] || 0) * (1 + i - sample) + (curve[i + 1] || 0) * (sample - i))
    const plead = pulse(beat, -0.73, 0.31, 0.92, 2.26)
    const breath = Math.sin(1.55 * t + 0.31 * Math.sin(t * 0.63))
    const turn = drift(t, id, 18, 3.71)
    pivot(b[1], b[0], hips, 0, -1.45)
    pivot(
      b[2],
      b[0],
      hips,
      0.12 + 0.018 * breath,
      -0.29 + 0.047 * turn,
      0,
      0,
      0.005 * breath
    ).premultiply(pivot(lean, b[0], hips, 0, 0, -0.734 + 0.024 * plead))
    pivot(b[3], b[2], neck, 0.17 - 0.18 * plead, 0.48 + 0.12 * turn, 0.43 + 0.04 * breath)
    expression(
      b,
      face,
      Math.max(blink(t, id), 0.42 + 0.34 * plead),
      0.2 * turn,
      -0.49,
      0.27 * plead - 0.38,
      -0.54,
      role.lip
    )
    handle(grip, 1.17 + 0.07 * plead)
    rest.set(0.731 + 0.014 * plead, 0.171 + 0.078 * plead + 0.006 * breath, 0.046 + 0.025 * plead)
    offer(rest, 0.13)
    bowl.position.copy(rest).add(vesselOffset)
    cord.rotation.z = 0.048 * Math.sin(3.26 * t) + 0.16 * (plead - pulse(beat, -0.45, 0.61, 1.22, 2.62))
    for (const { hip, knee, ankle, thigh, d } of legs) {
      const near = d < 0
      pivot(b[thigh], b[1], hip, near ? 0.632 : 0.271, near ? -0.046 : -0.012)
      pivot(b[thigh + 1], b[thigh], knee, near ? -1.81 : -0.767)
      pivot(
        b[thigh + 2],
        b[thigh + 1],
        ankle,
        (near ? 1.94 : 1.11) + 0.019 * Math.sin(t * 1.67 + d),
        0.08 * d
      )
    }
  }
  return o
}
