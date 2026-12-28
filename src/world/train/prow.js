import { Matrix4, Quaternion, Vector3 } from 'three'
import { pivot, pulse } from '../rig.js'

// Work in the palm's own axes. In the sitting study the nearer hand
// lies across a knee and the far one is planted behind the hip.
function palmFrame({ wrist, elbow, d }) {
  const along =
    d < 0
      ? new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
      : new Vector3(0.26, -0.172, 0.95).normalize()
  const palm = d < 0 ? new Vector3(1, 0, 0.18) : new Vector3(0, -1, 0)
  palm
    .addScaledVector(along, -along.dot(palm))
    .normalize()
    .applyAxisAngle(along, d < 0 ? -1.48 : -0.07)
  return new Matrix4()
    .makeBasis(palm, along, new Vector3().crossVectors(palm, along))
    .setPosition(...wrist)
}

// The hair ends in short waves against the nape. Fold the four fingers
// over the blue point, keeping the thumb on the other side of its lip.
function study(w, a, palm) {
  const { b, o, body } = a
  const source = o.geometry
  if (w.poses.get('sit0m') === o) w.poses.set('sit0m', o.clone(false))
  const g = (o.geometry = source.clone())
  g.sitter = body
  const { position, joints } = g.attributes
  const local = palm.clone().invert()
  const v = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 3 && joints.getY(i) === 2) {
      v.fromBufferAttribute(position, i).applyMatrix4(b[29])
      if (v.y > -0.12) continue
      const t = -v.y - 0.12
      v.x *= 1 - 0.075 * t
      v.z += 0.119 * t
      v.y = -0.12 - 0.231 * t + 0.014 * Math.sin(10 * v.x + t) * t
      v.applyMatrix4(b[28])
      joints.setZ(i, 0)
    } else if (joint === 15 && joints.getY(i) === 25) {
      v.fromBufferAttribute(position, i).applyMatrix4(local)
      const l = v.y - 0.091
      if (l <= 0) continue
      const bend = 32 * l
      const r = 0.031 - 0.57 * v.x
      v.y = 0.091 + r * Math.sin(bend)
      v.x = 0.031 - r * Math.cos(bend)
      v.z *= 1 - 2.3 * l
      v.applyMatrix4(palm)
    } else continue
    position.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
}

// Span two moving joints, with a small length correction only along
// the bone. Preserve the girth of the calf and the upper arm.
function segment(start, end) {
  const p = new Vector3(...start)
  const along = new Vector3(...end).sub(p)
  const length = along.length()
  along.normalize()
  const turn = new Quaternion()
  const axis = new Vector3(),
    q = new Vector3()
  const stretch = new Matrix4()
  return (out, from, to) => {
    axis.subVectors(to, from)
    const s = axis.length() / length - 1
    turn.setFromUnitVectors(along, axis.normalize())
    const { x, y, z } = along
    stretch.set(
      1 + s * x * x,
      s * x * y,
      s * x * z,
      0,
      s * x * y,
      1 + s * y * y,
      s * y * z,
      0,
      s * x * z,
      s * y * z,
      1 + s * z * z,
      0,
      0,
      0,
      0,
      1
    )
    out.makeRotationFromQuaternion(turn).multiply(stretch)
    out.setPosition(q.copy(p).applyMatrix4(out).negate().add(from))
  }
}

function legMotion(b, { hip, knee, ankle, d, thigh: i }) {
  const upper = segment(hip, knee)
  const lower = segment(knee, ankle)
  const h = new Vector3(),
    k = new Vector3(),
    j = new Vector3()
  const point = new Vector3()
  const near = d < 0
  return (phase, listen, reply) => {
    const rock = Math.sin(phase + 0.86 * d)
    const lift = (near ? 0.91 : 1.106) + 0.034 * listen + 0.012 * rock
    // Allow for the inclination of the whole hull. In profile the
    // lower legs run almost level and the toes turn sharply upwards.
    const fall = (near ? 0.258 : 0.272) - 0.053 * reply + 0.027 * rock
    h.fromArray(hip).applyMatrix4(b[1])
    k.set(d * 0.007, Math.sin(lift), Math.cos(lift))
      .multiplyScalar(near ? 0.485 : 0.486)
      .add(h)
    j.set(-0.014 * d, -Math.sin(fall), Math.cos(fall))
      .multiplyScalar(0.428)
      .add(k)
    upper(b[i], h, k)
    lower(b[i + 1], k, j)
    b[i + 2].makeRotationX(
      (near ? -0.99 : -0.9) + 0.049 * Math.sin(phase + 0.86 * d - 0.49) - 0.11 * listen
    )
    b[i + 2].setPosition(
      point
        .fromArray(ankle)
        .applyMatrix4(b[i + 2])
        .negate()
        .add(j)
    )
  }
}

function reach(b, arm, palm) {
  const { id: i, shoulder, elbow, wrist, d, finger } = arm
  const near = d < 0
  const upper = segment(shoulder, elbow)
  const lower = segment(elbow, wrist)
  const s = new Vector3(),
    e = new Vector3(),
    end = new Vector3()
  const aim = new Vector3(),
    normal = new Vector3(),
    edge = new Vector3()
  const inverse = palm.clone().invert()
  return (y, listen, reply, breath) => {
    s.fromArray(shoulder).applyMatrix4(b[2])
    if (near) {
      aim.set(-0.21, 0.112 + 0.066 * reply, 1).normalize()
      normal.set(-1, -0.073, 0)
      end.set(-0.245, y + 0.216, 0.476)
      e.set(-0.284, y + 0.302 + 0.009 * breath + 0.012 * listen, 0.177)
    } else {
      aim.set(-0.37, 1, -0.41 - 0.08 * listen).normalize()
      normal.set(-1, -0.1, 0.16)
      end.set(0.202, y + 0.282 + 0.032 * listen, 0.275 - 0.018 * reply)
      // Keep the upper arm directed out of the shoulder socket even at
      // the deepest breath. The planted palm stays on its original mark.
      e.set(0.227, y + 0.308 + 0.006 * breath, -0.018 + 0.014 * reply)
    }
    edge.crossVectors(normal, aim).normalize()
    normal.crossVectors(aim, edge)
    if (near) end.addScaledVector(aim, -0.091).addScaledVector(normal, -0.031)
    b[i + 2].makeBasis(normal, aim, edge).setPosition(end).multiply(inverse)
    b[finger].copy(b[i + 2])
    upper(b[i], s, e)
    lower(b[i + 1], e, end)
  }
}

export function prow(w, a) {
  const { b, body, o } = a
  const { arms, legs, pelvis, face } = body
  o.name = 'Всадник у острия синего плода'
  const palms = arms.map(palmFrame)
  study(w, a, palms[0])
  // Pale forehead, slightly hollow temples and an upturned chin.
  b[27].elements.splice(0, 8, 0.35, 0.09, -0.22, -0.14, -0.34, 0.61, -0.13, 0)
  b[30].fromArray([
    -0.21, 0.43, -0.17, 0.21, 0.34, 0.57, -0.31, -0.18, 0.12, 0, -0.42, 0.22, -0.91, -0.47, -0.69, 0.18,
  ])
  b[31].elements.splice(0, 7, 0.41, 0.18, -0.22, 0.23, 0.7, 0.43, -0.25)
  a.character = {
    name: o.name,
    cue: [26.7, 9.34],
    voice: 'chuckle',
    rate: 0.873,
    look: 0.39,
    pitch: -0.24,
    brace: 0.23,
    clutch: 0.35,
    breath: 4.45,
  }
  const feet = legs.map((leg) => legMotion(b, leg))
  const hands = arms.map((arm, i) => reach(b, arm, palms[i]))
  const neck = [face.origin[0], face.origin[1] - 0.108, face.origin[2] - 0.018]
  const hip = [0, pelvis, 0]
  const last = new Matrix4()
  const act = a.update
  let listen, reply, phase, breath
  const contacts = () => {
    for (const leg of feet) leg(phase, listen, reply)
    for (const hand of hands) hand(pelvis, listen, reply, breath)
  }
  // The general clearance pass can push a resting elbow away from
  // its own ribs. Replant the two hands after that pass.
  ;(w.afterHands ??= []).push((t) => {
    if (a.last === t) contacts()
  })
  a.update = (actor, t, eye, distance) => {
    act(actor, t, eye, distance)
    // Preserve the gaze, blinking and the recorded lip envelope. His
    // neighbour sighs first. He listens, draws his knees in and answers.
    listen = pulse(t % 26.7, 8.24, 8.81, 9.16, 10.41)
    reply = a.character.braced / a.character.brace
    phase = (t * 2 * Math.PI) / a.character.breath
    breath = Math.sin(phase)
    last.copy(b[3]).invert()
    pivot(
      b[2],
      b[1],
      hip,
      -0.043 + 0.012 * breath + 0.025 * reply,
      0.013 * breath + 0.036 * listen,
      0,
      0,
      0.006 * breath
    )
    pivot(
      b[3],
      b[2],
      neck,
      -0.319 + 0.36 * (a.pitch - 0.2) + 0.082 * reply,
      0.33 + 0.38 * (a.yaw + 0.26) + 0.29 * listen,
      -0.044 * listen
    )
    last.premultiply(b[3])
    for (let i = 4; i <= 12; i++) b[i].premultiply(last)
    contacts()
  }
}
