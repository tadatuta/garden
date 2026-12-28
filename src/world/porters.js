import { Matrix4, Ray, Vector3 } from 'three'
import { terrainY } from './grove.js'
import { pivot, pulse } from './rig.js'
import { actorAt, plant } from './acting.js'

// Two files along the axis of the spiral. A deeper stride at the front,
// an upright pair under the lip and a trailing pair climbing the bank.
// x, distance from keel, turn outwards, bend relative to the sculpt,
// stance, wrist lead and wrist offset in the transverse section.
const stations = [
  [-1.6, 0.79, 0.08, -0.26, -0.018, 0.35, 0.35],
  [-1.51, 0.74, 0.14, -0.14, -0.032, 0.28, 0.3],
  [-0.61, 0.76, 0.12, 0.08, -0.064, 0.47, 0.36],
  [-0.48, 0.81, 0.05, -0.31, -0.017, 0.38, 0.39],
  [0.42, 0.69, 0.13, 0.18, -0.059, 0.47, 0.29],
  [0.49, 0.72, 0.18, -0.03, -0.034, 0.35, 0.31],
  [1.45, 0.67, 0.07, -0.11, -0.025, 0.36, 0.28],
  [1.66, 0.67, 0.09, -0.33, -0.008, 0.41, 0.25],
]

function basis(normal, along) {
  along.normalize()
  normal.addScaledVector(along, -normal.dot(along)).normalize()
  return new Matrix4().makeBasis(normal, along, new Vector3().crossVectors(normal, along))
}

// Fit the whole palm to the actual ribs once, including finger tips.
// Only triangles within reach can intersect vertical rays from the hand.
function support(actor, shell, arm, x, z) {
  const { o } = actor
  const { wrist, elbow, d, id } = arm
  const frame = shell.matrixWorld.clone().invert().multiply(o.matrixWorld)
  const normal = new Vector3(-d, 0, 0.18)
  const along = new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
  normal.applyAxisAngle(along, -0.07 * d)
  const bind = basis(normal, along).setPosition(...wrist)
  const forward = new Vector3(-1, 0.04, -0.13 * d)
  const grip = basis(new Vector3(0, 1, -z), forward).setPosition(x, 0, z)
  const target = frame.clone().invert().multiply(grip)
  target.scale(new Vector3().setScalar(o.scale.y)).multiply(bind.invert())
  const map = frame.clone().multiply(target)
  const { position, joints } = o.geometry.attributes
  const hand = []
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) === id + 2)
      hand.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(map))
  }
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    hit = new Vector3()
  const ray = new Ray(new Vector3(), new Vector3(0, 1, 0))
  const { index, attributes } = shell.geometry
  let rise = Infinity
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(attributes.position, index.getX(i))
    b.fromBufferAttribute(attributes.position, index.getX(i + 1))
    c.fromBufferAttribute(attributes.position, index.getX(i + 2))
    if (
      Math.min(a.x, b.x, c.x) > x + 0.07 ||
      Math.max(a.x, b.x, c.x) < x - 0.25 ||
      Math.min(a.z, b.z, c.z) > z + 0.09 ||
      Math.max(a.z, b.z, c.z) < z - 0.09
    )
      continue
    for (const p of hand) {
      ray.origin.copy(p)
      if (ray.intersectTriangle(a, b, c, false, hit)) rise = Math.min(rise, hit.y - p.y)
    }
  }
  if (!Number.isFinite(rise)) throw new Error('Unseated palm at ' + actor.u)
  target.elements[13] += (rise - 0.003) / o.scale.y
  return target
}

export function fitPorters(w, shell) {
  shell.updateMatrixWorld(true)
  for (const [i, [x, width, turn, bow, drop, reach, hold]] of stations.entries()) {
    const side = i % 2 ? 1 : -1,
      row = i >> 1
    const actor = actorAt(w, 1206 + row * 12, 460 + side * 4.3 - row)
    const { o, body, b, update } = actor
    const p = o.position.set(x, 0, side * width).applyMatrix4(shell.matrixWorld)
    p.y = terrainY(w.ground, p.x, p.z)
    o.rotation.y = shell.rotation.y - Math.PI / 2 + side * turn
    o.updateMatrixWorld(true)
    w.blocks[actor.collider].splice(0, 2, p.x, p.z)
    actor.carrier = true
    actor.bank = w.ground
    const arm = body.arms.find((a) => a.d === -side)
    const { id, finger, shoulder, elbow, wrist } = arm
    const hand = support(actor, shell, arm, x - reach, side * hold)
    const pole = [-side, -0.81, -0.58]
    const brace = () => {
      b[id + 2].copy(hand)
      b[finger].copy(hand)
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], pole)
    }
    const hip = [0, body.pelvis, 0]
    const neck = body.neck ?? [
      body.face.origin[0],
      body.face.origin[1] - 0.108,
      body.face.origin[2] - 0.018,
    ]
    const loose = body.arms.find((a) => a !== arm)
    const temp = new Matrix4()
    actor.update = (a, t, eye, d) => {
      update(a, t, eye, d)
      const lift = pulse(
        t % ((4 * Math.PI) / 0.84),
        0.33 + 0.29 * i,
        1.12 + 0.29 * i,
        1.51 + 0.29 * i,
        2.78 + 0.29 * i
      )
      const breath = Math.sin(1.45 * t + i * 2.18)
      pivot(
        b[1],
        b[0],
        hip,
        0,
        0.018 * breath,
        -side * 0.021,
        side * 0.012 * breath,
        drop - 0.019 * lift,
        0.014 * lift
      )
      pivot(
        b[2],
        b[1],
        hip,
        bow + 0.032 * lift + 0.009 * breath,
        side * (0.065 + 0.034 * breath),
        side * 0.042
      )
      // Preserve the blinking and gaze deltas around the new neck pose.
      temp.copy(b[3]).invert()
      pivot(
        b[3],
        b[2],
        neck,
        -body.face.angles[0] - 0.53 * bow + 0.13 + 0.038 * breath,
        side * (0.12 + 0.061 * breath) - body.face.angles[1],
        side * 0.055
      )
      temp.premultiply(b[3])
      for (let j = 4; j <= 12; j++) b[j].premultiply(temp)
      for (const { thigh, hip, knee, ankle } of body.legs)
        plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2])
      const k = loose.id
      pivot(
        b[k],
        b[2],
        loose.shoulder,
        -bow + [0.27, -0.33, 0.05, -0.17][row] + 0.05 * breath,
        0,
        side * 0.22
      )
      pivot(b[k + 1], b[k], loose.elbow, [-0.17, -0.88, -0.42, -0.36][row] - 0.093 * lift)
      pivot(b[k + 2], b[k + 1], loose.wrist, -0.083, side * 0.22)
      b[loose.finger].copy(b[k + 2])
      brace()
    }
    ;(w.afterHands ??= []).push(brace)
  }
}
