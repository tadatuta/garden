import { quilled } from './quilled.js'
import { rabbitSentry } from './rabbitSentry.js'
import { rabbitGrazer } from './rabbitGrazer.js'
import * as T from 'three'
import { clamp, color } from '../paint.js'
import { Model, ink, ivory, brown } from './art.js'
import { terrainY } from './grove.js'
import { assign, bind, blink, drift, pulse, pivot, random } from './rig.js'
import { animateModel } from './wildlife.js'
import { eye } from './fauna.js'
import { sweep } from './sculpt.js'

// Compress only the pupil and its catchlight, in the head's local frame.
function littleEye(m, x, y, z, r) {
  const start = m.shapes.length
  eye(m, x, y, z, r)
  assign(m, start, 6)
}
function closeEyes(b, head, y, t, id) {
  const shut = 0.97 * blink(t, id)
  b[6]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, y * shut, 0)
    .premultiply(b[head])
}
const sides = [-1, 1],
  up = [0, 1, 0]
function fur(shadow, light) {
  return (x, y, z) =>
    color(shadow).lerp(
      color(light),
      clamp(
        0.47 + 0.21 * Math.sin(37 * x - 17 * y + 3 * z) + 0.16 * Math.cos(126 * z + 47 * y) + 0.14 * y
      )
    )
}

// The paws of these small animals sit at different heights on the hill.
function plant(m, s, yaw, r) {
  const o = m.place(s, yaw, r)
  o.updateMatrix()
  const p = o.geometry.attributes.position,
    q = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    if (y > 0.39) continue
    q.fromBufferAttribute(p, i).applyMatrix4(o.matrix)
    const delta = (terrainY(m.world.ground, q.x, q.z) - o.position.y) / s
    p.setY(i, y + delta * (1 - T.MathUtils.smoothstep(y, 0.14, 0.39)))
  }
  o.geometry.computeVertexNormals()
  return o
}

export { macaque } from './macaque.js'

// Two different silhouettes beside Eve. The sentry freezes and raises both
// ears first. The grazer responds after a short delay.
export function rabbits(w) {
  for (const seated of [true, false]) {
    const m = seated
      ? new Model(w, 356, 788, 'Кролик у ног Евы')
      : new Model(w, 401, 801, 'Кролик у норы')
    const pelt = seated ? fur(0x27231e, 0x635448) : fur(0x211f1d, 0x493929)
    const x = seated ? 0.131 : 0.335,
      y = seated ? 0.593 : 0.318
    m.oval([-0.143, 0.245, 0], [0.259, 0.249, 0.213], pelt)
    m.oval([x * 0.27, y * 0.56 + 0.062, 0], [0.208, 0.292, 0.169], pelt, [0, 0, seated ? -0.426 : -1.334])
    m.oval([-0.399, 0.237, 0], [0.092, 0.098, 0.079], 0x9d9175, [], 10)
    for (const j of sides) {
      m.oval([-0.122, 0.176, j * 0.144], [0.195, 0.171, 0.093], pelt, [], 13)
      m.oval([-0.027, 0.047, j * 0.151], [0.189, 0.057, 0.076], pelt, [], 10)
      m.oval([x * 0.81, 0.168, j * 0.089], [0.059, 0.18, 0.055], pelt, [0, 0, 0.125], 10)
      m.oval([x * 0.81 + 0.061, 0.033, j * 0.09], [0.104, 0.045, 0.052], pelt, [], 10)
    }
    const neck = m.shapes.length
    m.oval([x, y, 0], [0.185, 0.177, 0.154], pelt)
    m.oval([x + 0.126, y - 0.065, 0], [0.117, 0.086, 0.108], pelt, [], 12)
    m.oval([x + 0.238, y - 0.05, 0], [0.025, 0.021, 0.032], 0x34201c, [], 9)
    for (const j of sides) {
      littleEye(m, x + 0.091, y + 0.025, j * 0.119, 0.026)
      m.curl(
        [
          [x + 0.044, y + 0.036, j * 0.14],
          [x + 0.084, y + 0.048, j * 0.137],
          [x + 0.123, y + 0.029, j * 0.117],
        ],
        [0.003, 0.012, 0.002],
        pelt,
        7,
        5
      )
      m.oval([x + 0.176, y - 0.088, j * 0.04], [0.058, 0.045, 0.049], fur(0x544437, 0x82745e), [], 10)
      for (let k = -1; k <= 1; k++) {
        m.curl(
          [
            [x + 0.214, y - 0.076 - 0.009 * k, j * 0.059],
            [x + 0.234 + 0.013 * k, y - 0.063 + 0.015 * k, j * 0.14],
            [x + 0.211 + 0.019 * k, y - 0.082 + 0.034 * k, j * (0.23 + 0.021 * k)],
          ],
          [0.0019, 0.0013, 0.0003],
          0xad997f,
          6,
          4
        )
      }
      const ear = m.shapes.length
      const tilt = seated ? 0.14 + j * 0.169 : 0.86 + j * 0.234
      for (const inner of [0, 1]) {
        const stations = [
          [0.0, 0.026],
          [0.11, 0.054],
          [0.261, 0.065],
          [0.345, 0.048],
          [0.41, 0.002],
        ].map(([v, r]) => {
          const h = v * (inner ? 0.85 : 1) + 0.079 + 0.039 * inner
          const a = x - h * Math.sin(tilt) + 0.022 * inner * Math.cos(tilt)
          return [
            a,
            y + h * Math.cos(tilt) + 0.022 * inner * Math.sin(tilt),
            j * (0.052 + h * 0.31),
            r * (inner ? 0.328 : 0.55),
            r * (inner ? 0.73 : 1),
          ]
        })
        sweep(m, stations, inner ? 0x965f4d : pelt, 9)
      }
      assign(m, ear, j < 0 ? 2 : 3)
    }
    assign(m, neck, 1)
    const life = (seated ? rabbitSentry : rabbitGrazer)(m, x, y)
    animateModel(
      m,
      (actor, t, eye) => {
        const { b, id, noticedAt } = actor
        const listen = Math.max(
          pulse((t + (seated ? 0.55 : 0)) % 12, 1, 1.41, 3.7, 4.81),
          pulse(t - (noticedAt ?? -10), 0, 0.36, 2, 3)
        )
        pivot(
          b[1],
          b[0],
          [x - 0.141, y - 0.04, 0],
          0.086 * drift(t, id, 4, 4),
          0.44 * drift(t, id, 6, 2.56),
          seated ? 0.061 * Math.sin(5 * t) : -0.31 + 0.57 * listen + 0.045 * Math.sin(10 * t)
        )
        closeEyes(b, 1, y + 0.025, t, id)
        for (const j of sides) {
          const flick = pulse((t + j * 0.135 + 1) % 4.81, 0.51, 0.62, 0.76, 1.08)
          pivot(
            b[j < 0 ? 2 : 3],
            b[1],
            [x, y + 0.09, j * 0.066],
            j * (0.069 + 0.187 * flick),
            j * 0.49 * drift(t, id, 5 + j, 3.15),
            0.3 * flick - (seated ? 0.08 : 0.59) * listen
          )
        }
        life.update(actor, t, eye)
      },
      {
        beast: {
          kind: 'rabbit',
          voice: life.voice,
          voiceCue: life.voiceCue,
          eye: y + 0.025,
          reach: x + 0.09,
          voiceJoint: 1,
          voicePoint: [x + 0.238, y - 0.05, 0],
        },
      }
    )
    plant(m, 1.13, seated ? 1.55 : -0.29, 0.19)
  }
}

export function porcupine(w) {
  const m = new Model(w, 332, 308, 'Дикобраз над рощей')
  const coat = fur(0x211f20, 0x554c42)
  m.oval([-0.105, 0.389, 0], [0.636, 0.339, 0.321], coat, [], 21)
  for (const j of sides)
    for (const d of sides) {
      m.oval([d * 0.302, 0.173, j * 0.159], [0.12, 0.164, 0.094], coat, [], 10)
      m.oval([d * 0.302 + 0.053, 0.05, j * 0.159], [0.145, 0.063, 0.099], ink, [], 9)
    }
  for (let k = 0; k < 99; k++) {
    const a = (random(k, 4) - 0.5) * 3.36,
      v = random(k, 5),
      u = 0.412 - 0.979 * v
    const y = 0.39 + 0.28 * Math.cos(a) * (1 - 0.44 * v),
      z = 0.239 * Math.sin(a)
    const length = 0.31 + 0.612 * v + 0.154 * random(k)
    const tip = (s) => [
      u - s * length * (0.41 + 0.519 * v),
      y + s * Math.cos(a) * (0.536 + 0.12 * Math.sin(v * 4)) * (1 - 0.42 * s * v),
      z + 0.429 * s * Math.sin(a),
    ]
    const bands = k % 3 ? [ink, 0xb79e76, ink, ivory] : [0x383433, ink, 0x75664d, ink]
    const quill = sweep(
      m,
      [
        [...tip(0), 0.028],
        [...tip(0.54), 0.019],
        [...tip(0.69), 0.016],
        [...tip(0.888), 0.012],
        [...tip(1), 0.001],
      ],
      (x, y, z, i) => color(bands[Math.min(3, Math.floor(i / 5))]),
      5
    )
    bind(quill, 0, 2, (_x, _y, _z, i) => T.MathUtils.smoothstep(i, 4, 14))
  }
  const head = m.shapes.length
  sweep(
    m,
    [
      [0.206, 0.392, 0, 0.124],
      [0.467, 0.361, 0, 0.251],
      [0.633, 0.29, 0, 0.193],
      [0.81, 0.236, 0, 0.084],
      [0.868, 0.222, 0, 0.017],
    ],
    coat,
    16,
    up
  )
  for (const j of sides) {
    m.oval([0.459, 0.444, j * 0.21], [0.069, 0.095, 0.047], brown, [], 10)
    littleEye(m, 0.646, 0.335, j * 0.178, 0.031)
  }
  m.oval([0.846, 0.222, 0], [0.067, 0.063, 0.087], ink, [], 9)
  assign(m, head, 1)
  const life = quilled(m)
  animateModel(
    m,
    (actor, t, eye) => {
      const { id, b, noticedAt } = actor
      const alert = Math.max(
        pulse(t % 14, 1, 1.58, 3.17, 5.46),
        pulse(t - (noticedAt ?? -10), 0, 0.355, 1.78, 3.18)
      )
      pivot(
        b[1],
        b[0],
        [0.356, 0.341, 0],
        0.082 * drift(t, id, 0, 3),
        0.441 * drift(t, id, 1, 2),
        -0.116 + 0.214 * alert + 0.06 * Math.sin(5.47 * t)
      )
      closeEyes(b, 1, 0.335, t, id)
      pivot(
        b[2],
        b[0],
        [0.23, 0.45, 0],
        0.034 * alert * Math.sin(t * 15),
        0,
        -0.148 * alert + 0.029 * Math.sin(4 * t)
      )
      life.update(actor, t, eye)
    },
    {
      beast: {
        kind: 'porcupine',
        voice: life.voice,
        voiceCue: life.voiceCue,
        eye: 0.335,
        reach: 0.646,
        voiceJoint: 1,
        voicePoint: [0.846, 0.222, 0],
      },
    }
  )
  plant(m, 1.37, -0.14, 0.39)
}

export { reader } from './pond/reader.js'
export { flyingFish } from './pond/flyingFish.js'
