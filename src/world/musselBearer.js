import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { seatFoot } from './embers/ground.js'
import { sitterPigment } from './people.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const { smoothstep, clamp } = MathUtils
const mark = (x, width) => 1 - smoothstep(Math.abs(x), 0, width)

// Tile 182. The lip shades the brow and the back. A narrow strip of
// light continues from under the eye down the long bridge of the nose.
function underValve(w, o, body) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const { face, theta, pelvis, yaw, dip } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    let joint = joints.getX(i)
    // The shared shader uses (head, chest) to identify the brown locks.
    // Reverse the same blend on the pale skin at the nape so its upper
    // rings retain their flesh colour all the way into the hairline.
    if (joint === 3 && joints.getY(i) === 2 && tint.getY(i) > 0.76 * tint.getX(i)) {
      joints.setXYZ(i, 2, 3, 255 - joints.getZ(i))
      joint = 2
    }
    p.fromBufferAttribute(position, i)
    let shade = 0
    let ochre = 0
    if (joint <= 2) {
      const h = c * (p.y - pelvis) + s * p.z - p.x * dip
      const depth = c * p.z - s * (p.y - pelvis) + p.x * Math.sin(yaw)
      const back = smoothstep(-depth, 0.04, 0.104)
      // Carry the convex underside on the two blades. The farther one
      // is raised a little higher as that arm steadies the moving valve.
      const rise =
        back *
        mark(h - 0.403, 0.16) *
        (0.016 * mark(p.x + 0.056, 0.108) + 0.006 * mark(p.x - 0.064, 0.097))
      p.y += s * rise
      p.z -= c * rise
      shade = back * (0.13 + 0.17 * mark(h - 0.38, 0.25))
      ochre = 0.09 * back + 0.05 * mark(h - 0.18, 0.12)
    } else if (joint <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smoothstep(z, 0.21, 0.58)
      const nose = front * mark(x, 0.138) * mark(y + 0.19, 0.29)
      const cheek = front * mark(Math.abs(x) - 0.34, 0.18) * mark(y + 0.2, 0.24)
      p.z += 0.052 * nose + 0.031 * cheek
      p.y -= 0.045 * nose
      p.x *= 1 - 0.082 * smoothstep(-y, 0.34, 0.76)
      shade = 0.09 + 0.27 * smoothstep(y, 0.01, 0.65) + 0.1 * (1 - front) - 0.12 * nose
      ochre = 0.073 + 0.074 * cheek
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
    } else if (joint <= 18 || joint >= 25) {
      const near = joint === 26 || (joint >= 16 && joint <= 18)
      shade = near ? -0.044 : 0.126
      ochre = 0.055 * mark(p.y - 0.79, 0.091)
    } else {
      // A foot planted well ahead of the knee should turn at the ankle.
      // Let the calf follow the shin right down to the Achilles tendon.
      const other = joints.getY(i)
      const shin = joint < 22 ? 20 : 23
      if (joint + other === 2 * shin + 1) {
        const weight = joints.getZ(i) / 255
        const foot = smoothstep(joint === shin ? weight : 1 - weight, 0.33, 1)
        joints.setZ(i, Math.round(255 * (joint === shin ? foot : 1 - foot)))
      }
      shade = joint < 22 ? 0.14 : 0
      ochre = 0.08 * mark(p.y - 0.39, 0.107)
    }
    position.setXYZ(i, p.x, p.y, p.z)
    const light = 1 - shade
    tint.setXYZ(
      i,
      tint.getX(i) * light,
      tint.getY(i) * (light + 0.038 - ochre * 0.39),
      tint.getZ(i) * (light - ochre)
    )
  }
  o.geometry.computeVertexNormals()
}

// The shared crouch has two different shin lengths. Fit both to the
// same length along their axes without scaling the feet or knee width.
function support(leg) {
  const { knee, ankle, d } = leg
  const along = new Vector3(...ankle).sub(new Vector3(...knee))
  const scale = 0.394 / along.length()
  const end = along
    .clone()
    .multiplyScalar(scale)
    .add(new Vector3(...knee))
  const offset = new Vector3(...ankle).sub(end)
  const adjust = new Matrix4()
  along.normalize()
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      adjust.elements[i * 4 + j] += (scale - 1) * along.getComponent(i) * along.getComponent(j)
  const joint = new Vector3(...knee)
  adjust.setPosition(joint.clone().sub(joint.applyMatrix4(adjust)))
  // Tile 198. The far shin continues forward behind the folded knee.
  // Both feet disappear into the bank. Their spread is inferred.
  const step = d < 0 ? { x: -0.161, z: 0.854 } : { x: 0.03, z: -0.084 }
  const pole = d < 0 ? [-0.55, -0.07, 1] : [0.22, 0, 1]
  return { leg, step, pole, adjust, end: end.toArray(), offset }
}

export function fitBearer(w, o) {
  const a = o.actor
  const { body, b } = a
  const { face, arms, legs, pelvis, hips } = body
  underValve(w, o, body)
  // A narrow jaw, shaded sockets, and a little tension above the blades.
  // Keep rib depth neutral where the back is already modelled to the lip.
  b[27].fromArray([
    0.32, -0.14, 0.21, 0.16, 0.06, 0.34, 0.08, -0.14, 0, -0.62, 0.38, -2, 0.32, 0.15, 0.26, 8.12,
  ])
  b[30].fromArray([
    -0.08, -0.25, 0.31, 0.08, 0.42, 0.36, -0.37, -0.12, 0.27, 0.08, -0.46, -0.28, -0.56, 0.13, -0.14,
    -0.26,
  ])
  b[31].elements.splice(0, 7, 0.098, -0.32, 0.03, 0.12, 0.38, -0.44, 0.15)
  const feet = legs.map(support)
  const waist = [hips, pelvis, 0]
  const turn = new Euler(0, 0, 0, 'YXZ')
  const shifted = new Matrix4()
  const point = new Vector3()
  const visitor = new Vector3()
  const elbows = [
    [-1.02, -1, 0.08],
    [1.24, -0.43, -0.49],
  ]
  supportedPose(w, a, (actor, t, eye) => {
    const s = t % 12.8
    const cue = actor.study?.(t)
    const brace = (cue?.fix ?? 0) / 0.24
    const exhale = pulse(s, 3.06, 3.34, 3.61, 4.23)
    const recover = pulse(s, 5.21, 6.68, 7.02, 8.44)
    const air = 0.42 * Math.sin((Math.PI * s) / 3.2) + (cue?.breath ?? 0) - 0.36 * exhale + 0.38 * recover
    b[31].elements[7] = air
    // The hips take up the breathing motion below the stationary load.
    pivot(b[1], b[0], waist, 0, 0.018 * brace, 0, 0.009 * brace, -0.272 - 0.006 * exhale, 0.006 * air)
    pivot(b[2], b[0], waist, 0.23, 0, 0, 0, -0.271 - 0.001 * air)

    for (const { leg, step, pole, adjust, end, offset } of feet) {
      const { thigh, hip, knee, ankle } = leg
      const sole = b[thigh + 2]
      if (actor.bank) seatFoot(actor, leg, step)
      else pivot(sole, b[0], ankle, 0, 0, 0, step.x, 0, step.z)
      shifted.makeTranslation(offset).premultiply(sole)
      plant(b, thigh, hip, knee, end, b[1], shifted, pole, true)
      b[thigh + 1].multiply(adjust)
    }
    // act() has already placed the fingers in the moving valve frames.
    // Re-solve just the elbows from the settled shoulders.
    for (const { id, d, shoulder, elbow, wrist } of arms)
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], elbows[d < 0 ? 0 : 1], true)

    const since = t - (actor.noticedAt ?? -10)
    const glance = pulse(since, 0.04, 0.29, 1.29, 2.11)
    const follow = pulse(since, 0.17, 0.57, 1.43, 2.34)
    point.set(0.019, 0.742 - 0.006 * exhale, 0.63)
    visitor.copy(eye)
    o.worldToLocal(visitor).sub(point)
    const yaw = Math.atan2(visitor.x, visitor.z)
    const pitch = -Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z))
    const aside = clamp(yaw - 1.04, -0.91, 0.35)
    const down = clamp(pitch - 0.28, -0.6, 0.48)
    turn.set(
      0.28 + 0.08 * exhale + 0.3 * down * follow,
      1.04 - 0.14 * brace + 0.44 * aside * follow,
      -0.55 - 0.07 * brace + 0.044 * recover
    )
    b[3].makeRotationFromEuler(turn).setPosition(point).multiply(face.inverse)
    const watch = pulse(s, 1.19, 1.86, 2.42, 3.62) * (1 - glance)
    expression(
      b,
      face,
      Math.max(pulse(s, 3.15, 3.24, 3.31, 3.48), pulse(s, 8.92, 8.98, 9.02, 9.21)),
      0.21 - 0.67 * watch + 0.72 * aside * glance,
      -0.22 - 0.42 * watch - 0.27 * exhale - down * glance,
      (cue?.brow ?? 0) + 0.21 * exhale,
      (cue?.smile ?? 0) - 0.082,
      0.08 + 0.42 * exhale,
      0.14 + (cue?.squint ?? 0),
      0.08 + 0.12 * brace
    )
  })
}
