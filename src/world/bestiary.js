import * as T from 'three'
import { clamp, color } from '../paint.js'
import { Model, ink, ivory, cream, brown } from './art.js'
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

export function macaque(w, elephant) {
  const m = new Model(w, 148, 333, 'Обезьянка на спине слона')
  const pelt = fur(0x251e1c, 0x584832),
    face = 0x765437
  m.oval([-0.91, 4.16, 0], [0.296, 0.493, 0.24], pelt, [0, 0, -0.31])
  for (const j of sides) {
    m.oval([-0.78, 4.08, j * 0.202], [0.184, 0.223, 0.109], pelt, [0, 0, -0.37], 11)
    m.curl(
      [
        [-0.71, 4.18, j * 0.218],
        [-0.614, 3.99, j * 0.242],
        [-0.74, 3.887, j * 0.239],
      ],
      [0.091, 0.064, 0.042],
      pelt,
      10
    )
    m.oval([-0.686, 3.87, j * 0.234], [0.121, 0.054, 0.07], face, [], 9)
    m.curl(
      [
        [-0.735, 4.371, j * 0.144],
        [-0.569, 4.221, j * 0.191],
        [-0.382, 3.966, j * 0.209],
      ],
      [0.098, 0.076, 0.042],
      pelt,
      10
    )
    for (let i = -1; i <= 1; i++)
      m.rod([-0.383, 3.967, j * 0.21], [-0.26, 3.969, j * 0.205 + i * 0.054], 0.031, 0.012, face, 5)
  }
  const first = m.shapes.length
  m.oval([-0.63, 4.553, 0], [0.237, 0.224, 0.204], pelt)
  m.oval([-0.489, 4.54, 0], [0.13, 0.155, 0.18], face)
  m.oval([-0.392, 4.461, 0], [0.128, 0.085, 0.12], 0xa47a57, [], 12)
  m.oval([-0.334, 4.505, 0], [0.044, 0.029, 0.067], ink, [], 9)
  for (const j of sides) {
    m.oval([-0.688, 4.522, j * 0.196], [0.083, 0.103, 0.036], face, [], 9)
    m.oval([-0.686, 4.526, j * 0.22], [0.056, 0.063, 0.022], brown, [], 8)
    littleEye(m, -0.39, 4.574, 0.096 * j, 0.032)
    m.curl(
      [
        [-0.392, 4.604, 0.018 * j],
        [-0.411, 4.625, 0.098 * j],
        [-0.47, 4.614, 0.154 * j],
        [-0.527, 4.576, 0.175 * j],
      ],
      [0.016, 0.026, 0.019, 0.003],
      pelt,
      10,
      6
    )
    m.curl(
      [
        [-0.262, 4.443, 0],
        [-0.307, 4.443, j * 0.09],
        [-0.388, 4.439, j * 0.119],
      ],
      [0.004, 0.006, 0.001],
      brown,
      8,
      5
    )
    for (let k = 0; k < 5; k++) {
      const h = 4.542 + k * 0.026,
        z = j * (0.162 - 0.014 * k)
      m.curl(
        [
          [-0.528, h, z],
          [-0.557, h - 0.036, z + j * 0.035],
          [-0.562 + k * 0.008, h - 0.089, z + j * 0.046],
        ],
        [0.029, 0.021, 0.001],
        pelt,
        7,
        6
      )
    }
  }
  assign(m, first, 2)
  bind(
    m.curl(
      [
        [-1.07, 4.014, 0],
        [-1.37, 3.9, 0.067],
        [-1.61, 3.783, 0.38],
        [-1.74, 3.41, 0.6],
        [-1.9, 3.34, 0.76],
      ],
      [0.056, 0.041, 0.036, 0.025, 0.005],
      pelt
    ),
    3
  )
  assign(m, 0, 1)
  animateModel(
    m,
    ({ b, id }, t) => {
      // Inherit the actual displacement at the withers, including distant LOD updates.
      b[1].copy(elephant.actor.b[1])
      pivot(
        b[2],
        b[1],
        [-0.69, 4.431, 0],
        0.113 * drift(t, id, 4, 4),
        0.67 * drift(t, id, 1, 2.84),
        -0.169 + 0.29 * drift(t, id, 2, 2.31)
      )
      closeEyes(b, 2, 4.574, t, id)
      pivot(b[3], b[1], [-1.08, 4, 0], 0.076 * Math.cos(2 * t), 0.09 * Math.sin(t), 0)
    },
    {
      beast: { kind: 'macaque', eye: 4.574, reach: -0.39, voiceJoint: 2, voicePoint: [-0.307, 4.443, 0] },
    }
  )
  m.place(elephant.scale.x, elephant.rotation.y, 0, elephant.position.y)
}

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
    animateModel(
      m,
      ({ b, id, noticedAt }, t) => {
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
      },
      {
        beast: {
          kind: 'rabbit',
          eye: y + 0.025,
          reach: x + 0.09,
          voiceJoint: 1,
          voicePoint: [x + 0.238, y - 0.05, 0],
        },
      }
    )
    plant(m, 1.13, seated ? -1.075 : -0.29, 0.19)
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
  animateModel(
    m,
    ({ id, b, noticedAt }, t) => {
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
    },
    {
      beast: {
        kind: 'porcupine',
        eye: 0.335,
        reach: 0.646,
        voiceJoint: 1,
        voicePoint: [0.846, 0.222, 0],
      },
    }
  )
  plant(m, 1.37, -0.14, 0.39)
}

// The submerged end of each tail remains below the water at the top of
// the swell. Both the book and the hands inherit the reader's wrists.
export function reader(w) {
  const m = new Model(w, 387, 947, 'Читатель в чёрной воде')
  const hide = (x, y, z) =>
    color(0x151b1e).lerp(color(0x534840), 0.16 + 0.26 * Math.cos(9 * y + 3 * x) + 0.15 * Math.sin(9 * z))
  const back = sweep(
    m,
    [
      [-0.07, 0.1, 0, 0.215, 0.102],
      [0.31, 0.019, 0, 0.422, 0.305],
      [0.8, -0.026, 0, 0.36, 0.262],
      [1.27, -0.019, 0, 0.216, 0.182],
      [1.721, 0.025, 0, 0.115, 0.095],
      [1.976, 0.17, 0, 0.046, 0.168],
      [2.096, 0.417, 0, 0.027, 0.21],
      [2.133, 0.691, 0, 0.002, 0.002],
    ],
    hide,
    17,
    up
  )
  bind(back, 1, 3, (x) => T.MathUtils.smoothstep(x, 0.819, 1.641))
  sweep(
    m,
    [
      [0.078, -0.125, 0, 0.423, 0.327],
      [0.181, 0.21, 0, 0.346, 0.296],
      [0.162, 0.517, 0, 0.319, 0.271],
      [0.12, 0.692, 0, 0.277, 0.243],
      [-0.026, 0.868, 0, 0.181, 0.159],
      [-0.105, 1.045, 0, 0.13, 0.11],
    ],
    hide,
    19
  )
  const start = m.shapes.length
  m.oval([-0.123, 1.029, 0], [0.24, 0.219, 0.215], hide, [], 19)
  sweep(
    m,
    [
      [-0.181, 1.061, 0, 0.166, 0.145],
      [-0.297, 0.992, 0, 0.136, 0.078],
      [-0.433, 0.976, 0, 0.093, 0.038],
      [-0.53, 0.958, 0, 0.004, 0.013],
    ],
    0x5a4334,
    11,
    up
  )
  for (const j of sides) {
    littleEye(m, -0.274, 1.073, j * 0.151, 0.03)
    m.curl(
      [
        [-0.114, 1.18, j * 0.111],
        [-0.048, 1.212, j * 0.145],
        [0.051, 1.245, j * 0.158],
      ],
      [0.053, 0.033, 0.003],
      hide,
      9
    )
    m.oval([-0.369, 1.03, j * 0.052], [0.022, 0.009, 0.011], ink, [0, 0, 0.197], 9)
    m.curl(
      [
        [-0.297, 0.976, j * 0.14],
        [-0.421, 0.965, j * 0.095],
        [-0.528, 0.955, j * 0.008],
      ],
      [0.004, 0.007, 0.003],
      ink,
      8,
      5
    )
    m.curl(
      [
        [-0.321, 1.102, j * 0.11],
        [-0.262, 1.124, j * 0.156],
        [-0.188, 1.068, j * 0.208],
      ],
      [0.003, 0.015, 0.001],
      0x534135,
      9
    )
  }
  assign(m, start, 2)
  const arms = m.shapes.length
  for (const j of sides) {
    bind(
      m.curl(
        [
          [0.113, 0.636, j * 0.224],
          [-0.142, 0.429, j * 0.321],
          [-0.294, 0.327, j * 0.321],
          [-0.555, 0.287, j * 0.28],
        ],
        [0.108, 0.075, 0.071, 0.042],
        hide,
        14
      ),
      1,
      4,
      (x) => T.MathUtils.smoothstep(-x, 0.012, 0.34)
    )
    // Tilted folios, a dark leather board and individual pen strokes.
    const page = (u, v, h = 0) => [-0.667 + 0.411 * u, 0.459 - 0.339 * u + 0.113 * v + h, j * 0.293 * v]
    for (const cover of [1, 0]) {
      const g = new T.PlaneGeometry(1, 1, 7, 6)
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) * (cover ? 1.07 : 1),
          v = (p.getY(i) + 0.5) * (cover ? 1.05 : 1)
        p.setXYZ(i, ...page(u, v, 0.037 * Math.sin(v * Math.PI) - 0.042 * cover))
      }
      const f = m.ink(g, cover ? brown : cream)
      f.computeVertexNormals()
      if (f.attributes.normal.getY(0) < 0) {
        const idx = f.index.array
        for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]
        f.computeVertexNormals()
      }
      g.deleteAttribute('uv')
    }
    for (let k = 0; k < 7; k++) {
      const u = (k - 3) * 0.113
      m.curl(
        [0.139, 0.361, 0.6, 0.869 - 0.27 * random(k)].map((v) =>
          page(u, v, 0.006 + 0.037 * Math.sin(v * Math.PI))
        ),
        [0.004, 0.009, 0.008, 0.003],
        k === 0 ? 0x92321f : 0x66432b,
        6,
        4
      )
    }
    for (const d of sides) {
      m.curl(
        Array.from({ length: 8 }, (_, i) =>
          page(0.5 * d, i / 7, 0.037 * Math.sin((i * Math.PI) / 7) - 0.019)
        ),
        [0.022, 0.021, 0.021],
        0xb49a6b,
        9,
        7
      )
    }
    m.rod(page(-0.5, 0.99, -0.019), page(0.5, 0.99, -0.019), 0.021, 0.021, 0xb49a6b, 7)
    m.oval([-0.547, 0.34, j * 0.253], [0.106, 0.069, 0.082], 0x50402f, [0, 0, -0.66], 11)
    for (let i = 0; i < 3; i++)
      m.curl(
        [
          [-0.571, 0.343, j * (0.24 + i * 0.024)],
          [-0.561, 0.385, j * 0.318],
          [-0.61 + i * 0.029, 0.524 - i * 0.023, j * 0.253],
        ],
        [0.018, 0.021, 0.009],
        0x614531,
        8,
        6
      )
  }
  assign(m, arms, 4)
  assign(m, 0, 1)
  animateModel(
    m,
    ({ id, b }, t) => {
      const look = pulse(t % 18, 4, 6, 7, 9)
      pivot(
        b[1],
        b[0],
        [0.1, 0, 0],
        0,
        0.025 * Math.sin(0.54 * t),
        0.026 * Math.cos(0.925 * t),
        0,
        0.042 * Math.sin(t * 1.133),
        0
      )
      pivot(
        b[2],
        b[1],
        [-0.08, 0.924, 0],
        0,
        0.106 * drift(t, id, 3, 1.237),
        0.38 - 0.455 * look + 0.041 * Math.sin(t)
      )
      closeEyes(b, 2, 1.073, t, id)
      pivot(b[3], b[1], [1.22, 0, 0], 0.089 * Math.cos(t), 0.227 * Math.sin(1.566 * t))
      pivot(
        b[4],
        b[1],
        [-0.296, 0.33, 0],
        0.023 * Math.sin(t),
        0,
        0.114 * look - 0.058 * Math.sin(t * 0.827)
      )
    },
    {
      beast: { kind: 'reader', eye: 1.073, reach: -0.274, voiceJoint: 2, voicePoint: [-0.433, 0.976, 0] },
    }
  )
  m.place(1.414, 0.104, 0.72, 0)
}

export function flyingFish(w) {
  const m = new Model(w, 319, 959, 'Серебряная рыба с крыльями')
  const silver = (x, y, z) =>
    color(0x203d4b).lerp(
      color(ivory),
      clamp(0.099 + 1.25 * (y + 0.62 * x) + 0.063 * Math.sin(x * 65 + z * 39))
    )
  const body = sweep(
    m,
    [
      [-0.62, 0.732, 0, 0.006],
      [-0.593, 0.687, 0, 0.082, 0.051],
      [-0.504, 0.604, 0, 0.144, 0.116],
      [-0.419, 0.516, 0, 0.183, 0.174],
      [-0.346, 0.417, 0, 0.214, 0.229],
      [-0.253, 0.34, 0, 0.241, 0.236],
      [-0.147, 0.272, 0, 0.251, 0.231],
      [0.168, 0.106, 0, 0.206, 0.213],
      [0.462, -0.044, 0, 0.094, 0.13],
      [0.819, -0.177, 0, 0.034, 0.086],
      [1.282, -0.293, 0, 0.004, 0.013],
    ],
    silver,
    22,
    up
  )
  bind(body, 1, 4, (x) => T.MathUtils.smoothstep(x, -0.144, 0.689))
  for (const j of sides) {
    m.curl(
      [
        [-0.615, 0.715, 0],
        [-0.571, 0.658, j * 0.093],
        [-0.548, 0.618, j * 0.121],
      ],
      [0.004, 0.009, 0.001],
      ink,
      8,
      5
    )
    m.oval([-0.421, 0.537, j * 0.148], [0.063, 0.063, 0.031], 0xbba763, [], 12)
    eye(m, -0.423, 0.534, j * 0.174, 0.039)
    m.curl(
      [
        [-0.237, 0.509, j * 0.181],
        [-0.216, 0.381, j * 0.239],
        [-0.294, 0.241, j * 0.174],
      ],
      [0.003, 0.015, 0.003],
      ink,
      8
    )
    const first = m.shapes.length
    for (let i = 0; i < 11; i++) {
      const f = i * 0.1
      sweep(
        m,
        [
          [-0.076, 0.364, 0.154 * j, 0.056, 0.032],
          [0.207 - 0.34 * f, 0.672, 0.41 * j, 0.113, 0.037],
          [0.514 - 0.663 * f, 0.96 + 0.168 * f, 0.651 * j, 0.073, 0.032],
          [0.702 - 0.89 * f, 1.061 + 0.312 * f + 0.09 * Math.sin(f * 3), 0.824 * j, 0.051, 0.017],
          [0.776 - 0.983 * f, 1.104 + 0.331 * f + 0.094 * Math.sin(f * 3), 0.864 * j, 0.003, 0.002],
        ],
        i % 2 ? ivory : 0xc7c3ae,
        7
      )
    }
    for (let i = 0; i < 9; i++) {
      const f = i / 8
      sweep(
        m,
        [
          [-0.084, 0.354, 0.139 * j, 0.046, 0.035],
          [0.142 - 0.31 * f, 0.582, 0.448 * j, 0.064, 0.046],
          [0.314 - 0.563 * f, 0.782 + 0.1 * f, 0.609 * j, 0.062, 0.029],
          [0.366 - 0.604 * f, 0.82 + 0.107 * f, 0.643 * j, 0.005, 0.006],
        ],
        i % 2 ? 0xcec4a6 : 0xe6dec5,
        7
      )
    }
    assign(m, first, j < 0 ? 2 : 3)
  }
  assign(m, 0, 1)
  animateModel(
    m,
    ({ b }, t) => {
      const beat = Math.cos(t * 4.3) * (0.09 + 0.47 * pulse(t % 9, 1, 2, 3.92, 5))
      pivot(
        b[1],
        b[0],
        [0.26, 0, 0],
        0.037 * Math.sin(1.36 * t),
        0,
        0.074 * Math.sin(1.705 * t),
        0,
        0.06 * Math.cos(t * 1.11),
        0
      )
      for (const j of sides)
        pivot(b[j < 0 ? 2 : 3], b[1], [-0.076, 0.364, 0.154 * j], j * beat, j * 0.12 * Math.sin(t * 4.3))
      pivot(b[4], b[1], [0.28, 0.07, 0], 0, 0.291 * Math.sin(t * 3.114))
    },
    {
      beast: {
        kind: 'flyingFish',
        eye: 0.534,
        reach: -0.423,
        voiceJoint: 1,
        voicePoint: [-0.076, 0.364, 0],
      },
    }
  )
  m.place(1.703, -0.321, 0, 0)
}
