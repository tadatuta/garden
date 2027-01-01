import { color, clamp, TAU } from '../paint.js'
import { Model } from './art.js'
import { casting } from './cast.js'
import { nativeSpan, tubeDigit } from './nativeSpan.js'
import { terrainY } from './grove.js'
import { X, Z } from './map.js'
import { miniatureTorso } from './miniatures.js'
import { riverFace } from './riverFaces.js'
import { join, sweep, blend } from './sculpt.js'
import { pulse } from './rig.js'
import { cueOffset } from './events.js'

// The long ears or horns split at (762,245). Only two thin brown strokes
// survive. We read this as a small horned deer sniffing the sleeper.
// Unfold the overlapping hooves behind the prone body on the incline.
const u = 757,
  v = 245
const part = (w, name) => new Model(w, u, v, name)
const sniff = [18.4, 3.46],
  reply = [18.4, 5.27]
function sleeper(w, ground, y) {
  const m = part(w, 'На траве у лазурной скалы')
  const skin = 0xe9b990
  const light = color(skin),
    warm = color(0xaa5b3c)
  const flesh = (x, h, z) =>
    light.clone().lerp(warm, clamp(0.16 + 0.12 * Math.sin(9 * x + z * 6) - 0.43 * h + 0.37 * Math.abs(z)))
  const spine = [
    [0.167, 0.109, 0.035, 0.044],
    [0.13, 0.111, 0.104, 0.094],
    [0.087, 0.118, 0.137, 0.119],
    [0.023, 0.125, 0.139, 0.119],
    [-0.044, 0.119, 0.123, 0.094],
    [-0.118, 0.11, 0.108, 0.093],
    [-0.192, 0.107, 0.119, 0.106],
    [-0.26, 0.112, 0.139, 0.109],
    [-0.311, 0.119, 0.153, 0.1],
    [-0.347, 0.115, 0.136, 0.083],
    [-0.378, 0.112, 0.078, 0.057],
    [-0.434, 0.113, 0.046, 0.046],
  ]
  miniatureTorso(
    m,
    spine.map(([x, h, r, s]) => [x, h, 0, r, s]),
    flesh,
    w.cpu ? 17 : 27,
    [0, -1, 0],
    spine.map(([x]) => (0.055 - x) / 0.46)
  )
  for (const d of [-1, 1]) {
    const near = d === 1
    const s = [-0.318, 0.11, d * 0.123],
      elbow = [-0.55, 0.044, 0.194 * d],
      wrist = [near ? -0.785 : -0.757, 0.031, d * (near ? 0.2 : 0.16)]
    const row = (a, b, t, r, q = r) => [...blend(a, b, t), r, q]
    const arm = sweep(
      m,
      [
        row(s, elbow, -0.19, 0.021),
        row(s, elbow, 0.02, 0.061),
        row(s, elbow, 0.19, 0.057),
        row(s, elbow, 0.48, 0.044),
        row(s, elbow, 0.87, 0.034),
        row(s, elbow, 1, 0.034),
        row(elbow, wrist, 0.19, 0.041),
        row(elbow, wrist, 0.52, 0.034),
        row(elbow, wrist, 0.92, 0.021),
        row(elbow, wrist, 1, 0.024),
        [wrist[0] - 0.052, 0.018, wrist[2], 0.035, 0.018],
        [wrist[0] - 0.081, 0.015, wrist[2], 0.029, 0.012],
      ],
      flesh,
      11,
      [0, 1, 0]
    )
    nativeSpan(arm, casting(m), 0, 11, 0, 9, 5)
    join(arm, s, [0.129, 0.124, 0.102])
    for (let j = 0; j < 5; j++) {
      const z = wrist[2] + d * (j - 2.25) * 0.017
      const a = wrist[0] - (j ? 0.067 : 0.029)
      m.curl(
        [
          [a, 0.019, z],
          [a - 0.029, 0.014, z - 0.005 * d],
          [a - 0.058 + Math.abs(j - 2) * 0.006, 0.01, z - 0.011 * d],
        ],
        [0.011, 0.008, 0.004],
        flesh,
        6,
        6
      )
      tubeDigit(m.shapes.at(-1), casting(m), j)
    }
    const hip = [0.055, 0.119, d * 0.068],
      knee = [0.363, 0.056, d * (near ? 0.082 : 0.114)],
      ankle = [near ? 0.697 : 0.669, 0.067, d * (near ? 0.086 : 0.14)]
    const thigh = sweep(
      m,
      [
        row(hip, knee, -0.2, 0.033),
        row(hip, knee, -0.048, 0.067, 0.091),
        row(hip, knee, 0.21, 0.074, 0.095),
        row(hip, knee, 0.43, 0.068, 0.076),
        row(hip, knee, 0.81, 0.047, 0.051),
        row(hip, knee, 1, 0.05),
        row(knee, ankle, 0.17, 0.041, 0.049),
        row(knee, ankle, 0.36, 0.049, 0.057),
        row(knee, ankle, 0.66, 0.037),
        row(knee, ankle, 0.93, 0.026),
        row(knee, ankle, 1, 0.029),
        [ankle[0] + 0.035, 0.043, ankle[2] + 0.016 * d, 0.038, 0.03],
        [ankle[0] + 0.108, 0.022, ankle[2] + 0.031 * d, 0.042, 0.02],
        [ankle[0] + 0.151, 0.014, ankle[2] + 0.037 * d, 0.023, 0.011],
      ],
      flesh,
      12,
      [0, 1, 0]
    )
    nativeSpan(thigh, casting(m), 2, 12, 0, 10, 5)
    join(thigh, hip, [0.147, 0.115, 0.102])
    for (let j = 0; j < 5; j++)
      m.oval(
        [ankle[0] + 0.143 - j * 0.002, 0.012, ankle[2] + d * (0.002 + 0.014 * j)],
        [0.022 - j * 0.002, 0.012, 0.01 - j * 0.001],
        skin,
        [],
        8
      )
  }
  // Lay the body along the local slope. Only soft tissue at supports
  // flattens. The arch above the lower back remains clear of the grass.
  for (const g of m.shapes) {
    g.finishSkin?.()
    const p = g.attributes.position
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        z = p.getZ(k)
      p.setY(k, ground(x, z) + Math.max(-0.001, p.getY(k) - 0.008))
    }
    g.computeVertexNormals()
  }
  // Let the back rise independently of the palms, knees and toes.
  const ribs = part(w, 'Лопатки на вдохе')
  ribs.shapes.push(m.shapes.shift())
  const body = m.place(1, 0, 1.06, y)
  const chest = ribs.place()
  body.add(chest)
  chest.position.set(0, 0, 0)
  const face = part(w, 'У травы · висок и закрытые веки')
  riverFace(face, skin, 0x42281a, 0)
  for (const d of [-1, 1]) {
    face.oval([0.037 * d, -0.007, 0.092], [0.023, 0.011, 0.009], skin, [0, d * 0.4], 14)
    face.curl(
      [
        [0.018 * d, -0.011, 0.102],
        [0.036 * d, -0.014, 0.101],
        [0.054 * d, -0.009, 0.09],
      ],
      [0.001, 0.002, 0.0008],
      0x4f3024,
      8,
      5
    )
    for (let j = 0; j < 6; j++)
      face.curl(
        [
          [0.016 * d, 0.131, 0.021 - j * 0.012],
          [0.083 * d, 0.078, 0.031 - j * 0.022],
          [0.103 * d, -0.005, 0.01 - j * 0.021],
          [0.087 * d, -0.07, 0.009 - j * 0.019],
        ],
        [0.007, 0.016, 0.012, 0.002],
        j % 2 ? 0x55311d : 0x432719,
        12,
        6
      )
  }
  const head = face.place(0.826)
  body.add(head)
  head.position.set(-0.483, ground(-0.483, 0) + 0.112, 0)
  head.userData.foley = {
    key: 'rivers/prone',
    point: [0, -0.067, 0.092],
    profile: ['sigh', 5.3, 0.086, reply[0], 0.91],
    cue: reply,
  }
  w.animate.push((t) => {
    const time = cueOffset(t, reply, 1)
    const breath = pulse(time, -0.96, -0.09, 0.04, 1.27)
    head.rotation.set(0.011, -0.72 + breath * 0.113, 1.52 - 0.06 * breath, 'ZXY')
    head.position.y = ground(-0.483, 0) + 0.112 + 0.008 * breath
    chest.scale.y = 1 + 0.005 * Math.sin((t * TAU * 4) / reply[0]) + 0.011 * breath
  })
  return body
}
function deer(w, ground, y) {
  const m = part(w, 'Тонконогий зверь на склоне')
  const coat = (x, h, z) =>
    color(0x523015).lerp(
      color(0xb2763d),
      clamp(
        0.53 + 0.33 * (h - 0.45) + 0.09 * Math.cos(21 * x + 13 * h) + 0.038 * Math.sin(59 * x - 23 * z)
      )
    )
  const pale = 0xd2a466,
    dark = 0x3f2518
  const level = 0.668,
    z0 = -0.444
  sweep(
    m,
    [
      [-0.018, 0.621, z0, 0.023],
      [0.051, 0.632, z0, 0.089, 0.115],
      [0.137, 0.638, z0, 0.125, 0.148],
      [0.25, 0.647, z0, 0.122, 0.139],
      [0.371, 0.658, z0, 0.107, 0.121],
      [0.47, 0.653, z0, 0.116, 0.125],
      [0.55, 0.642, z0, 0.124, 0.133],
      [0.621, 0.64, z0, 0.093, 0.11],
      [0.665, 0.649, z0, 0.013],
    ],
    coat,
    w.cpu ? 12 : 21,
    [0, 1, 0]
  )
  for (const d of [-1, 1]) {
    for (const rear of [true, false]) {
      const z = z0 + d * 0.078,
        x = (rear ? 0.607 : 0.079) + d * (rear ? 0.042 : 0.051)
      const floor = ground(x, z)
      const top = rear ? 0.543 : 0.122
      const mid = floor + (0.56 - floor) * 0.44
      const ankle = x + 0.018
      sweep(
        m,
        [
          [top, 0.681, z, 0.023],
          [top, 0.609, z, 0.071, rear ? 0.091 : 0.062],
          [rear ? 0.554 : top, 0.526, z, 0.047, rear ? 0.068 : 0.044],
          [rear ? x - 0.049 : top, 0.456, z, 0.027, 0.043],
          [rear ? x + 0.023 : x + 0.012, mid + 0.055, z, 0.016, 0.021],
          [rear ? x + 0.028 : x + 0.012, mid + 0.029, z, 0.019, 0.027],
          [ankle + 0.006, floor + 0.084, z, 0.011, 0.013],
          [ankle, floor + 0.061, z, 0.017],
          [x, floor + 0.033, z, 0.012],
        ],
        coat,
        9,
        [1, 0, 0]
      )
      for (const side of [-1, 1]) {
        const toe = z + side * 0.009
        m.oval(
          [x - 0.006, ground(x - 0.006, toe) + 0.023, toe],
          [0.025, 0.024, 0.009],
          dark,
          [0, 0, 0.53],
          10
        )
      }
    }
    m.curl(
      [
        [0.254, 0.527, z0 + 0.047 * d],
        [0.353, 0.555, z0 + 0.053 * d],
        [0.473, 0.559, z0 + 0.055 * d],
      ],
      [0.003, 0.012, 0.002],
      pale,
      11,
      5
    )
  }
  m.curl(
    [
      [0.604, 0.677, z0],
      [0.673, 0.682, z0],
      [0.689, 0.617, z0],
      [0.669, 0.594, z0],
    ],
    [0.019, 0.031, 0.02, 0.002],
    coat,
    12,
    8
  )
  const body = m.place(1, 0, 0, y)
  const bridge = part(w, 'Склонённая шея и тёмная морда')
  // Use a shoulder pivot so lifting the nose also changes the throat.
  const root = [0.097, level, z0]
  const at = (x, h, z) => [x - root[0], h - level, z - z0]
  const rows = [
    [0.17, 0.683, -0.448, 0.058],
    [0.095, 0.657, -0.444, 0.102, 0.115],
    [0.033, 0.605, -0.428, 0.093, 0.102],
    [-0.023, 0.526, -0.39, 0.074, 0.087],
    [-0.049, 0.438, -0.335, 0.056, 0.062],
    [-0.081, 0.404, -0.263, 0.045, 0.053],
    [-0.127, 0.406, -0.224, 0.041, 0.052],
  ]
  sweep(
    bridge,
    rows.map(([x, h, z, ...r]) => [...at(x, h, z), ...r]),
    coat,
    14
  )
  sweep(
    bridge,
    [
      [...at(-0.074, 0.404, -0.255), 0.025],
      [...at(-0.12, 0.418, -0.216), 0.063, 0.069],
      [...at(-0.174, 0.401, -0.183), 0.059, 0.064],
      [...at(-0.202, 0.378, -0.151), 0.041, 0.043],
      [...at(-0.242, 0.345, -0.122), 0.032, 0.032],
      [...at(-0.257, 0.336, -0.108), 0.019],
    ],
    coat,
    15,
    [0, 1, 0]
  )
  const nose = at(-0.257, 0.336, -0.107)
  bridge.oval(nose, [0.023, 0.018, 0.019], 0x291b14, [], 14)
  bridge.curl(
    [at(-0.149, 0.367, -0.197), at(-0.188, 0.341, -0.155), at(-0.245, 0.315, -0.122)],
    [0.022, 0.018, 0.006],
    pale,
    13,
    8
  )
  for (const d of [-1, 1]) {
    const eye = at(-0.166 + d * 0.04, 0.421, -0.187 + d * 0.045)
    bridge.oval(eye, [0.017, 0.012, 0.014], 0x261810, [], 12)
    bridge.oval([eye[0] - 0.004, eye[1] + 0.006, eye[2] + 0.009], [0.004, 0.003, 0.004], 0xffde9f, [], 8)
    bridge.curl(
      [
        at(-0.131 + d * 0.028, 0.44, -0.209 + d * 0.029),
        at(-0.13 + d * 0.033, 0.51, -0.207 + d * 0.047),
        at(-0.152 + d * 0.046, 0.605, -0.209 + d * 0.076),
        at(-0.164 + d * 0.071, 0.704, -0.224 + d * 0.09),
      ],
      [0.018, 0.015, 0.009, 0.001],
      dark,
      18,
      9
    )
  }
  const neck = bridge.place()
  body.add(neck)
  neck.position.set(...root)
  const ears = []
  for (const d of [-1, 1]) {
    const ear = part(w, 'Ухо у основания рога')
    sweep(
      ear,
      [
        [0, 0, 0, 0.008],
        [0.013, 0.027, 0.025 * d, 0.022, 0.01],
        [0.026, 0.051, 0.057 * d, 0.02, 0.012],
        [0.04, 0.082, 0.084 * d, 0.002],
      ],
      coat,
      9,
      [1, -0.15, 0]
    )
    ear.curl(
      [
        [0, 0.01, 0.016 * d],
        [0.013, 0.039, 0.042 * d],
        [0.031, 0.068, 0.07 * d],
      ],
      [0.003, 0.007, 0.001],
      pale,
      9,
      5
    )
    const pinna = ear.place()
    neck.add(pinna)
    pinna.position.set(...at(-0.096 + d * 0.02, 0.431, -0.22 + d * 0.031))
    ears.push(pinna)
  }
  neck.userData.foley = {
    key: 'rivers/sniff',
    point: nose,
    profile: ['huff', 5.7, 0.104, sniff[0], 1.42],
    cue: sniff,
  }
  w.animate.push((t) => {
    const time = cueOffset(t, sniff, 1.64)
    const lean = pulse(time, -1.62, -0.08, 0.25, 1.71)
    const pause = pulse(time, 1.8, 2.67, 3.24, 5.21)
    neck.rotation.z =
      -0.068 + 0.199 * lean - 0.305 * pause - 0.013 * (1 - Math.cos((t * TAU * 3) / sniff[0]))
    neck.rotation.y = 0.026 * lean + 0.13 * pause
    ears.forEach((ear, i) => {
      const flick = pulse(time, 1.7 + i * 0.17, 1.84 + i * 0.17, 1.89 + i * 0.17, 2.41 + i * 0.17)
      ear.rotation.x = (i ? 1 : -1) * (0.69 * flick + 0.071 * Math.sin((5 * time * TAU) / sniff[0] + i))
    })
  })
  return body
}
export function shoreDeer(w) {
  const y = terrainY(w.ground, X(u), Z(v))
  const ground = (x, z) => terrainY(w.ground, X(u) + x, Z(v) + z) - y
  return [sleeper(w, ground, y), deer(w, ground, y)]
}
