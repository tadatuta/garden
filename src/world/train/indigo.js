import { Matrix4, Quaternion, Vector3 } from 'three'
import { bind, pivot, pulse } from '../rig.js'
import { tone } from '../sculpt.js'
import { hairStudy } from './hairStudy.js'

// A broken ridge of short curls, fuller above his left brow.
function curls(m, slot) {
  for (let i = 0; i < 27; i++) {
    const a = (i - 13) * 0.089
    const path = Array.from({ length: 15 }, (_, j) => {
      const t = j / 14
      const turn = 6.1 * t + 0.58 * i
      const angle = a + 0.074 * Math.cos(turn)
      const arc = 0.847 + 0.31 * Math.abs(a) + 0.153 * t + 0.081 * Math.sin(turn)
      const lift = 0.144 * Math.sin(Math.PI * t) - 0.053 + 0.015 * Math.cos(i * 4)
      return [
        (0.759 + lift) * Math.sin(arc) * Math.sin(angle),
        0.14 + (0.955 + lift) * Math.cos(arc),
        -0.057 + (0.871 + lift) * Math.sin(arc) * Math.cos(angle),
      ]
    })
    bind(
      m.curl(
        path,
        [0.003, 0.046, 0.054, 0.041, 0.003],
        tone(0x3b281d, 1 + 0.21 * Math.sin(i * 3.7)),
        17,
        6
      ),
      slot,
      2
    )
  }
}

// Straighten the bind axis onto +Z. The original sitting study has
// dissimilar foreshortening on the two sides. Match the lengths along
// this axis only, keeping the cross sections at the joints intact.
function bone(p, q, length) {
  const v = new Vector3(...q).sub(new Vector3(...p))
  return new Matrix4()
    .makeScale(1, 1, length / v.length())
    .multiply(new Matrix4().makeRotationY(-Math.asin(v.x / v.length())))
    .multiply(new Matrix4().makeRotationX(Math.atan2(v.y, v.z)))
    .multiply(new Matrix4().makeTranslation(-p[0], -p[1], -p[2]))
}

function side(b, { hip, knee, ankle, thigh: i, d }, { shoulder, elbow, wrist, id, finger }) {
  const near = d < 0
  const thigh = bone(hip, knee, 0.483)
  const calf = bone(knee, ankle, 0.425)
  const sole = new Matrix4().makeTranslation(-ankle[0], -ankle[1], -ankle[2])
  const s = new Vector3(...shoulder),
    e = new Vector3(...elbow),
    p = new Vector3(...wrist)
  const arm = e.clone().sub(s),
    forearm = p.clone().sub(e)
  const length = arm.lengthSq(),
    reach = forearm.lengthSq()
  const aim = near ? forearm.clone().normalize() : new Vector3(0.26, -0.172, 0.95).normalize()
  const palm = near ? new Vector3(1, 0, 0.18) : new Vector3(0, -1, 0)
  palm
    .addScaledVector(aim, -aim.dot(palm))
    .normalize()
    .applyAxisAngle(aim, near ? -1.48 : -0.07)
  const edge = new Vector3().crossVectors(palm, aim)
  const hand = new Matrix4().makeBasis(palm, aim, edge).setPosition(p).invert()
  const turn = new Quaternion(),
    v = new Vector3(),
    joint = new Vector3()
  arm.normalize()
  forearm.normalize()
  const hinge = (out, axis, from, to, origin) => {
    turn.setFromUnitVectors(axis, v.subVectors(to, from).normalize())
    out
      .makeRotationFromQuaternion(turn)
      .setPosition(v.fromArray(origin).applyQuaternion(turn).negate().add(from))
  }

  return (phase, startle, answer) => {
    const sway = Math.sin(phase + 0.68 * d)
    const lift = (near ? 0.935 : 1.177) + 0.011 * sway + 0.026 * startle
    const slope = (near ? 0.296 : 0.146) + 0.014 * sway + 0.052 * startle - 0.031 * answer
    b[i]
      .makeRotationX(-lift)
      .setPosition(...hip)
      .multiply(thigh)
    joint.fromArray(knee).applyMatrix4(b[i])
    b[i + 1].makeRotationX(-slope).setPosition(joint).multiply(calf)
    // Both toes draw back towards the brow. The far ankle follows
    // the recoil a fraction later than the nearer one.
    v.fromArray(ankle).applyMatrix4(b[i + 1])
    b[i + 2]
      .makeRotationX((near ? -1.939 : -1.905) - 0.041 * sway - 0.091 * startle + 0.052 * answer)
      .setPosition(v)
      .multiply(sole)
    for (let j = i; j <= i + 2; j++) b[j].premultiply(b[1])

    // Hands disappear behind the other two riders. Cup the outside
    // of each knee, with the thumbs above and elbows tucked in.
    p.set(0.179 * d, joint.y - 0.054 + 0.009 * answer, joint.z - 0.078).applyMatrix4(b[1])
    s.fromArray(shoulder).applyMatrix4(b[2])
    const x = (d > 0 ? 0.233 : 0.226) * d
    const a2 = length - (x - s.x) ** 2,
      c2 = reach - (x - p.x) ** 2
    const y = p.y - s.y,
      z = p.z - s.z
    const dist = Math.hypot(y, z)
    const along = (a2 - c2 + dist * dist) / (2 * dist)
    const low = Math.sqrt(Math.max(0, a2 - along * along))
    e.set(x, s.y + (along * y - low * z) / dist, s.z + (along * z + low * y) / dist)
    hinge(b[id], arm, s, e, shoulder)
    hinge(b[id + 1], forearm, e, p, elbow)
    const angle = slope + 0.216 - 0.073 * answer
    aim.set(0, Math.sin(angle), Math.cos(angle))
    palm.set(-d, 0, 0)
    edge.crossVectors(palm, aim)
    b[id + 2].makeBasis(palm, aim, edge).setPosition(p).multiply(hand)
    b[finger].copy(b[id + 2])
  }
}

export function indigo(w, a) {
  const { o, b, body } = a
  o.name = 'Дальний седок с поднятыми ступнями'
  o.scale.x = 0.83
  b[27].elements.splice(0, 8, 0.35, -0.15, -0.23, -0.16, 0.56, 0.17, -0.12, 0.21)
  b[30].fromArray([
    0.54, -0.61, 0.65, -0.18, 0.48, 0.21, 0.4, -0.3, -0.53, 0.19, 0.28, 0.4, -0.18, 0.29, -0.62, 0.42,
  ])
  b[31].elements.splice(0, 7, 0.17, -0.23, -0.27, -0.12, 0.55, 0.21, -0.42)
  hairStudy(w, a, 'Короткие завитки дальнего седока', curls)
  const period = 26.7
  const role = (a.character = {
    name: o.name,
    cue: [period, 7.26],
    voice: 'laugh',
    rate: 1.079,
    look: 0,
    pitch: 0,
    brace: 0.25,
    clutch: 0.29,
    breath: period / 5,
  })
  const limbs = body.legs.map((leg, i) => side(b, leg, body.arms[i]))
  const act = a.update
  const hip = [0, body.pelvis, 0]
  const [x, y, z] = body.face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const delta = new Matrix4()
  let phase, flinch, follow, answer
  function hold() {
    limbs[0](phase, flinch, answer)
    limbs[1](phase, follow, answer)
  }
  ;(w.afterHands ??= []).push((t) => {
    if (a.last === t) hold()
  })
  a.update = (actor, t, eye, distance) => {
    const u = t % period
    flinch = pulse(u, 5.39, 5.81, 6.02, 7.09)
    follow = pulse(u, 5.54, 6.07, 6.19, 7.32)
    const listen = pulse(u, 8.26, 8.93, 9.66, 11.37)
    role.look = 1.62 * flinch - 1.24 * listen
    role.pitch = -0.45 * flinch + 0.89 * listen
    act(actor, t, eye, distance)
    answer = role.braced / role.brace
    phase = (t * 2 * Math.PI) / role.breath
    const breath = Math.sin(phase)
    delta.copy(b[3]).invert()
    pivot(
      b[2],
      b[1],
      hip,
      -0.082 - 0.036 * flinch + 0.024 * answer + 0.012 * breath,
      -0.091 - 0.044 * listen,
      0,
      0,
      0.005 * breath
    )
    pivot(
      b[3],
      b[2],
      neck,
      0.072 + 0.56 * (a.pitch - 0.2) - 0.063 * flinch + 0.072 * role.lip,
      0.31 + 0.59 * (a.yaw + 0.26) + 0.18 * flinch - 0.23 * listen,
      0.062 * listen
    )
    delta.premultiply(b[3])
    for (let j = 4; j <= 12; j++) b[j].premultiply(delta)
    hold()
  }
}
