import { edenSwift, flightColour } from './edenFlight.js'
import { crossedCue } from './events.js'
import { spiral, course } from './spiral.js'
import * as T from 'three'
import { Forms } from '../forms.js'
import { X, Z } from './map.js'
import { bankPosition } from './pasture.js'
import { animateModel, birdMotion } from './wildlife.js'
import { bind, assign, chain } from './rig.js'
import { animal } from './animal.js'
export { animal }
import { Model, cream, ink, gold, brown, teal, blue, coral, ivory } from './art.js'
import { base } from './map.js'
import { rings, tone } from './sculpt.js'
import { TAU } from '../paint.js'
export function eye(m, x, y, z, r = 0.07) {
  m.oval([x, y, z], [r, r, r * 0.85], ink, [], 10)
  m.oval(
    [x + 0.21 * r, y + 0.33 * r, z + Math.sign(z) * r * 0.72],
    [r * 0.18, r * 0.19, r * 0.15],
    ivory,
    [],
    6
  )
}
export function bird(m, c, wing = c, bill = gold, kind = 'heron') {
  const neck = kind === 'heron',
    long = kind === 'heron' || kind === 'crane'
  const a = long ? 0.68 : 0.53,
    b = neck ? 1.42 : 1
  const body = m.shapes.length
  m.oval([0, 0.668, 0], [0.61, 0.313, 0.277], c, [0, 0, 0.07], 17)
  m.curl(
    [
      [0.3, 0.63, 0],
      [0.52, 0.775, 0],
      [a - 0.064, b - 0.081, 0],
      [a, b, 0],
    ],
    [0.212, 0.142, 0.099, 0.091],
    c,
    12
  )
  m.oval([a, b, 0], [0.202, 0.175, 0.164], c, [], 14)
  m.rod(
    [a + 0.128, b - 0.013, 0],
    [a + (long ? 0.73 : 0.385), b - (neck ? 0.27 : 0.082), 0],
    0.082,
    0.002,
    bill
  )
  bind(m.shapes[body], 1)
  // Weight whole rings together; the last two rings rotate with the skull.
  const throat = m.shapes[body + 1]
  chain(throat, throat.parameters.radialSegments + 1, [1, 2, 3], [0, 0.65, 0.93])
  assign(m, body + 2, 3)
  const gape = m.shapes.length
  const tip = [a + (long ? 0.73 : 0.385), b - (neck ? 0.27 : 0.082), 0]
  for (const sign of [-1, 1]) {
    m.curl(
      [
        [a + 0.105, b - 0.024, sign * 0.089],
        [a + 0.19, b - 0.043, sign * 0.071],
        [a + (tip[0] - a) * 0.72, b + (tip[1] - b) * 0.756, sign * 0.028],
        tip,
      ],
      [0.006, 0.009, 0.004, 0.001],
      ink,
      11,
      6
    )
    m.oval([a + 0.19, b + 0.006, sign * 0.059], [0.031, 0.012, 0.009], brown, [0, 0, -0.27], 11)
    for (let q = 0; q < 3; q++)
      m.curl(
        [
          [a - 0.013, b + 0.119, sign * 0.079],
          [a - 0.099, b + 0.15 + 0.009 * q, sign * 0.062],
          [a - 0.293, b + 0.141, sign * 0.056],
          [a - 0.424 + q * 0.049, b + 0.052, sign * 0.068],
        ],
        [0.031, 0.022, 0.013, 0.001],
        q ? wing : c,
        12,
        5
      )
  }
  assign(m, gape, 3)
  for (const j of [-1, 1]) {
    const start = m.shapes.length
    eye(m, a + 0.071, b + 0.039, j * 0.149, 0.034)
    assign(m, start, 6)
    const leading = m.shapes.length
    m.oval([-0.103, 0.712, 0.208 * j], [0.519, 0.212, 0.114], wing, [0, 0, 0.155], 14)
    // Two overlapping rows of curved vanes with tapered tips and an
    // off-centre rachis. The feathers inherit the wing, including the tip.
    for (let row = 0; row < 2; row++)
      for (let k = 0; k < 8; k++) {
        const u = k / 7
        const spine = (t) => [
          0.224 - 0.11 * u - row * 0.257 - (0.48 - 0.196 * u) * t,
          0.853 - 0.232 * u - (0.056 + u * 0.064) * t + 0.043 * Math.sin(t * 3.14),
          j * (0.232 + 0.082 * Math.sin(u * 2.61 + 0.24) + 0.017 * t - 0.034 * row),
        ]
        const hue = kind === 'jay' && k > 4 ? teal : k % 4 ? wing : c
        rings(
          m,
          9,
          6,
          (r, a) => {
            const t = r / 8,
              [x, y, z] = spine(t),
              breadth = Math.sin(3.13 * t) ** 0.62
            return [
              x + 0.019 * Math.sin(a) * breadth,
              y + 0.045 * Math.sin(a) * breadth,
              z + 0.019 * Math.cos(a) * breadth,
            ]
          },
          tone(hue, 0.79 + 0.213 * Math.cos(12 * u) + 0.099 * row)
        )
        m.curl(
          [0.123, 0.46, 0.738, 0.959].map((t) => {
            const p = spine(t)
            p[2] += 0.019 * j
            return p
          }),
          [0.0021, 0.004, 0.001],
          tone(hue, 1.24),
          8,
          4
        )
      }
    for (const g of m.shapes.slice(leading))
      bind(g, j < 0 ? 4 : 5, j < 0 ? 7 : 8, (x) => T.MathUtils.smoothstep(-x, 0.07, 0.47))
    m.curl(
      [
        [0, 0.51, j * 0.106],
        [0.038, 0.28, j * 0.121],
        [-0.025, 0.043, j * 0.133],
      ],
      [0.047, 0.028, 0.017],
      bill,
      6,
      5
    )
    for (let k = -1; k <= 1; k++)
      m.rod([-0.025, 0.043, j * 0.133], [0.133, 0.018, j * 0.133 + k * 0.06], 0.018, 0.006, bill, 5)
    m.oval([-0.627, 0.66, 0.068 * j], [0.334, 0.041, 0.082], wing, [0, 0, -0.04], 9)
    bind(m.shapes.at(-1), 1)
  }
  birdRig(m, kind)
}
// A portrait can supply its entire surface and keep the common wing,
// neck and eye pivots without building a second, unused bird underneath.
export function birdRig(m, kind) {
  const reach = kind === 'heron' || kind === 'crane' ? 0.68 : 0.53
  animateModel(m, birdMotion, { beast: { reach, eye: kind === 'heron' ? 1.42 : 1, kind: 'bird' } })
}
export function placeAnimal(w, u, v, s, yaw, kind, c) {
  const m = new Model(w, u, v, kind)
  animal(m, kind, c)
  ;[m.u, m.v] = bankPosition(u, v)
  const o = m.place(s, yaw, 0.66)
  o.material = w.coat
  o.actor.u = u
  o.actor.v = v
  o.actor.collider = w.blocks.length - 1
  if (u === 81 || u === 101 || u === 360 || u === 381) {
    o.actor.companion = true
    o.actor.delay = u === 81 || u === 360 ? 0 : -0.731
    o.actor.response = u === 81 || u === 360 ? -0.433 : 0.435
  }
  return o
}
// A shared silhouette per flight. The chord narrows at the wrist and breaks
// into separate primaries, all in the same local frame as the breast.
function swift(c) {
  const f = new Forms(),
    tip = c === ivory ? 0x635745 : 0x171a22
  f.oval([0, 0, 0], [0.037, 0.046, 0.149], c, [], 8)
  f.oval([0, 0.016, 0.119], [0.032, 0.036, 0.047], c, [], 7)
  f.oval([0, 0.013, 0.164], [0.012, 0.011, 0.03], tip, [], 5)
  for (const d of [-1, 1]) {
    f.oval([d * 0.017, -0.009, -0.154], [0.014, 0.008, 0.093], tip, [0, -d * 0.19], 6)
    const p = [],
      index = []
    for (const [x, y, front, back] of [
      [0.038, 0, 0.083, -0.09],
      [0.136, 0.014, 0.112, -0.072],
      [0.235, 0.019, 0.116, -0.057],
      [0.32, 0.016, 0.075, -0.059],
      [0.395, 0, 0.006, -0.076],
      [0.49, -0.041, -0.105, -0.113],
    ]) {
      const j = p.length / 3
      p.push(d * x, y, front, d * x, y + 0.018, front * 0.6 + back * 0.4, d * x, y - 0.006, back)
      if (j) for (const i of [j, j + 1]) index.push(i - 3, i, i + 1, i - 3, i + 1, i - 2)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(d === 1 ? index : index.reverse())
    g.computeVertexNormals()
    f.ink(g, c)
    for (let i = 0; i < 4; i++)
      f.oval(
        [d * (0.331 + 0.031 * i), -0.005 - i * 0.006, -0.065 - 0.009 * i],
        [0.019, 0.006, 0.066],
        tip,
        [-0.15, -d * 0.7],
        5
      )
  }
  return f.mesh().geometry
}
export function flock(w, u, v, start = 7, n = 73, radius = 8, c = ink) {
  const eden = u === 102 || u === 104 || u === 374
  const g = eden ? edenSwift(w.cpu) : swift(c),
    birds = new T.InstancedMesh(g, w.flightPaint, n)
  const stroke = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(T.DynamicDrawUsage)
  g.setAttribute('stroke', stroke)
  birds.instanceMatrix.setUsage(T.DynamicDrawUsage)
  birds.name = 'Кружащая стая'
  birds.position.set(X(u), start, Z(v))
  const cruise = 0.254
  const path = Array.from({ length: n }, (_, i) => ({
    a: (i / n) * TAU * 1.33,
    r: radius * w.r(0.74, 1.12),
    y: w.r(-0.52, 0.51) + 0.068 * i,
    phase: i * 2.399 + u,
    speed: cruise + 0.037 * Math.sin(i * 12.7 + v),
    rate: TAU * (3.13 + 0.64 * Math.cos(i * 1.7 + u)),
  }))
  birds.boundingSphere = new T.Sphere(
    new T.Vector3(0, n * 0.034, 0),
    Math.hypot(1.13 * radius, n * 0.034) + 2
  )
  const { lerp, smoothstep } = T.MathUtils
  if (eden) {
    for (let i = 0; i < n; i++) birds.setColorAt(i, flightColour(u, i))
    spiral(u, path)
    for (const p of path) if (p.passage) p.emitter = { object: birds, point: new T.Vector3() }
    birds.boundingSphere.radius = 16
  }
  const forward = new T.Vector3(),
    back = new T.Vector3()
  const neighbours = eden
    ? path.slice(0, -1).map(({ r, y }, i) => {
        const ahead = path[i + 1]
        const gap = Math.hypot(ahead.r - r, ahead.y - y)
        return { ahead, delay: 0.18 + 0.11 * gap, weight: 1 - smoothstep(gap, 0.43, 1.83) }
      })
    : []
  const pose = new T.Object3D()
  function fly(t) {
    const following = eden ? smoothstep(t, 0.23, 0.83) : 0
    // The two garden flocks gain and yield ground around a common orbit.
    // Bound the lead so faster birds never lap their neighbours.
    const drift = eden ? 0 : Math.sin(t * 0.39) / 0.39
    for (let i = 0; i < n; i++) {
      const { a, r, y, phase, speed, rate } = path[i],
        turn = eden
          ? a + t * speed + 0.007 * Math.sin(t * 0.47 + phase)
          : a + t * cruise + (speed - cruise) * drift
      const bank = phase + 1.23 * t,
        beat = phase + t * rate + 0.34 * Math.sin(bank)
      const power = 0.07 + 0.93 * T.MathUtils.smoothstep(Math.sin(0.69 * bank + 0.47 * i), -0.81, -0.17)
      // On recovery the hand trails the rising forearm. Open the wrist
      // for the glide, keeping the initial strokes recorded in flight.csv.
      const recovery = Math.cos(beat)
      const flex = following * (0.14 * (1 - power) - 0.19 * power * Math.max(0, recovery) ** 2)
      stroke.setXY(
        i,
        0.158 + power * (0.788 * Math.sin(beat) + 0.059 * Math.sin(2 * beat)),
        -0.215 - 0.526 * power * recovery + flex
      )
      pose.position.set(
        Math.cos(turn) * r,
        y + 0.31 * Math.sin(bank) + 0.17 * Math.sin(turn * 2) - 0.026 * power * Math.sin(beat),
        Math.sin(turn) * r
      )
      let pitch = Math.cos(bank),
        roll = Math.sin(turn + phase)
      const neighbour = neighbours[i]
      if (following && neighbour?.weight) {
        const { ahead, delay, weight } = neighbour
        const lead = (ahead.a + t * ahead.speed - turn) % TAU
        const gap = lead < 0 ? lead + TAU : lead
        const close = smoothstep(gap, 0.015, 0.06) * (1 - smoothstep(gap, 0.17, 0.34))
        if (close > 0) {
          // A nearby bird picks up the preceding bird's bank after a short delay.
          const earlier = t - delay
          const signal = Math.sin(ahead.a + earlier * ahead.speed + ahead.phase)
          const answer = 0.57 * following * weight * close * smoothstep(signal, 0.2, 0.84)
          roll = lerp(roll, signal, answer)
          pitch = lerp(pitch, Math.cos(ahead.phase + 1.23 * earlier), 0.48 * answer)
        }
      }
      if (eden) {
        pose.scale.setScalar(u === 374 ? (i === 34 ? 0.95 : 0.8) : 0.69)
        course(path[i], u, turn, pose.position)
        // Sample the incoming and outgoing chords over a fraction of a
        // second. Bank into the actual bend and ease out as it straightens.
        const arc = 0.059
        course(path[i], u, turn + arc, forward).sub(pose.position)
        course(path[i], u, turn - arc, back)
          .sub(pose.position)
          .negate()
        const bend = Math.atan2(
          back.x * forward.z - back.z * forward.x,
          back.x * forward.x + back.z * forward.z
        )
        forward.add(back).normalize()
        pose.position.y +=
          0.139 * Math.sin(bank) + 0.103 * Math.sin(turn * 2) - 0.021 * power * Math.sin(beat)
        const bird = path[i]
        if (bird.emitter) {
          bird.emitter.point.copy(pose.position)
          // The angle is unwrapped, including through the upper aperture.
          if (crossedCue(bird.previousTurn, turn, TAU, bird.lip, speed * 0.4) != null)
            w.cue?.('archFlight', birds, bird.emitter)
          bird.previousTurn = turn
        }
        pose.rotation.set(
          -Math.asin(forward.y) - 0.062 * pitch,
          Math.atan2(forward.x, forward.z),
          0.119 * roll + 0.47 * Math.tanh(5.7 * bend),
          'YXZ'
        )
      } else pose.rotation.set(-0.101 * pitch, -turn, 0.184 + 0.104 * roll, 'YXZ')
      pose.updateMatrix()
      birds.setMatrixAt(i, pose.matrix)
    }
    birds.instanceMatrix.needsUpdate = stroke.needsUpdate = true
  }
  fly(0)
  w.after.push(() => w.scene.add(birds))
  w.animate.push(fly)
}
