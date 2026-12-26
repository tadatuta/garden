import { CatmullRomCurve3, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { clearHead } from './footing.js'
import { assign, bind, blink, drift, pivot, pulse, random } from './rig.js'
import { sweep } from './sculpt.js'
import { alert, animalMotion } from './wildlife.js'

const bell = (v) => Math.exp(-v * v)
const brisket = (x, y) => bell((x - 1.04) / 0.21) * bell((y - 1.67) / 0.29)
const throat = (x, y) => bell((y - 2.015) / 0.193) * bell((x - 0.87) / 0.242)

// The little black animal between the two brown backs on the ridge.
// Bring the breast forward below the chin and tuck the belly up behind
// the ribs. Keep the skin at the fetlocks in the original hoof sockets.
function mantle(m) {
  const skin = m.shapes[0]
  const { position: p, color: c, joints } = skin.attributes
  const black = color(0x1b1918),
    slate = color(0x45413b),
    bronze = color(0x6a5031)
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (y < 0.145) continue
    const breast = brisket(x, y)
    const neck = throat(x, y)
    const shoulder = bell((x - 0.49 + 0.31 * (y - 1.33)) / 0.161) * bell((y - 1.343) / 0.29)
    const loin = bell((x + 0.33) / 0.267) * bell((y - 1.14) / 0.29)
    const rib = bell((x - 0.048) / 0.283) * bell((y - 1.308) / 0.231)
    const thigh = bell((x + 0.721 - 0.33 * (y - 1.29)) / 0.193) * bell((y - 1.257) / 0.317)
    const nap = Math.sin(52 * y - 17 * x + 1.9 * Math.sin(8 * x)) * Math.cos(38 * z - 6 * x)
    const side = clamp(Math.abs(z) * 4)
    p.setXYZ(
      i,
      x + 0.074 * breast - 0.039 * neck,
      y + 0.109 * loin - 0.034 * breast,
      z * (1 - 0.16 * loin - 0.104 * neck + 0.057 * thigh + 0.043 * shoulder)
    )
    dye
      .copy(black)
      .lerp(slate, clamp(0.37 * thigh + 0.45 * side * rib + 0.35 * neck + 0.29 * breast))
      .lerp(bronze, 0.39 * shoulder + 0.31 * loin + 0.23 * bell((y - 0.39) / 0.158))
      .multiplyScalar(1 + 0.14 * nap)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  skin.computeVertexNormals()
  // Strands on the crest lean away from the head. Copy both skin
  // weights so the roots follow the bend of the neck.
  const n = skin.attributes.normal
  for (let i = 0; i < p.count; i += m.world.cpu ? 2 : 1) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (y < 1.62 || y > 2.22 || x < 0.35 || n.getX(i) > -0.23 || Math.abs(z) > 0.136) continue
    const len = 0.038 + 0.018 * Math.sin(5.1 * i)
    dye.fromBufferAttribute(c, i).multiplyScalar(1.26 + 0.38 * Math.cos(i * 7.1))
    const lock = m.curl(
      [
        [x + 0.008, y, z],
        [x - 0.43 * len, y - 0.026, z * 1.08],
        [x - len, y - 0.087, z * 1.16],
      ],
      [0.006, 0.009, 0.0003],
      () => dye,
      6,
      4
    )
    bind(lock, joints.getX(i), joints.getY(i), joints.getZ(i) / 255)
  }
}

function horns(m, beast) {
  const { eye, reach } = beast
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints } = g.attributes
    const bone = joints.getX(0)
    if (bone === 4) {
      g.computeBoundingBox()
      if (g.boundingBox.max.y > eye + 0.31 || g.boundingBox.min.y > eye + 0.091) return false
    }
    if (bone < 2 || bone > 10 || bone === 8 || bone === 9) return true
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      if (bone === 2) {
        const shade = 0.131 + 0.031 * Math.sin(41 * z + 33 * y)
        c.setXYZ(i, shade, 0.924 * shade, 0.85 * shade)
        p.setXYZ(
          i,
          x + 0.074 * brisket(x, y) - 0.039 * throat(x, y),
          y - 0.034 * brisket(x, y),
          z * (1 - 0.104 * throat(x, y))
        )
        continue
      }
      const gain =
        bone === 10 ? 0.19 : 0.267 + 0.226 * bell((x - 1.405) / 0.124) + 0.16 * bell((y - 2.318) / 0.037)
      c.setXYZ(i, c.getX(i) * gain, c.getY(i) * gain * 1.16, c.getZ(i) * gain * 1.36)
    }
    if (bone === 2) g.computeVertexNormals()
    return true
  })
  // Two unbranched arcs with short teeth along their concave edges.
  // Lay out the fluting by distance along each shaft, including the
  // last few centimetres where the taller tip turns down.
  const begin = m.shapes.length
  const rows = m.world.cpu ? 64 : 96,
    sides = m.world.cpu ? 8 : 12
  for (const d of [-1, 1]) {
    const curve = new CatmullRomCurve3(
      [
        [-0.042, 0.071, 0.086],
        [-0.061, 0.32, 0.156],
        [-0.143, 0.618, 0.224],
        [-0.326, 0.954, 0.287],
        [-0.611, 1.279, 0.349],
        [-0.947, 1.502, 0.395],
        [-1.112, 1.553, 0.403],
        [-1.22, 1.561 + 0.044 * d, 0.391],
      ].map(([x, y, z]) => new Vector3(reach + x - 0.045 * d * y, eye + y - 0.063 * d * y, z * d + 0.016))
    )
    const stations = curve.getSpacedPoints(rows).map((p, i) => {
      const f = i / rows
      const r =
        (0.063 - 0.049 * f) * clamp((1.002 - f) * 9) * (1 + 0.096 * (1 - f) * Math.cos(TAU * 14 * f))
      return [...p, r, r * 0.86]
    })
    const horn = color(0x241b17),
      edge = color(0xa88d58)
    sweep(
      m,
      stations,
      (_, y, z, i) => {
        const f = Math.floor(i / sides) / rows
        const ridge = Math.cos(TAU * 14 * f)
        return horn
          .clone()
          .lerp(edge, 0.17 * f + 0.049 * ridge + 0.06)
          .multiplyScalar(1 + 0.16 * Math.sin(63 * z + 11 * y))
      },
      sides
    )
    for (let j = 0; j < 5; j++) {
      const f = 0.204 + j * 0.113
      const root = curve.getPointAt(f),
        tangent = curve.getTangentAt(f)
      const length = 0.174 - 0.019 * j
      const tip = root
        .clone()
        .addScaledVector(new Vector3(-tangent.y, tangent.x, d * 0.12), length)
        .addScaledVector(tangent, 0.047)
      m.curl(
        [
          root.toArray(),
          root.clone().lerp(tip, 0.42).addScaledVector(tangent, 0.018).toArray(),
          tip.toArray(),
        ],
        [0.029 - 0.003 * j, 0.016, 0.0005],
        0x39291d,
        10,
        7
      )
    }
  }
  assign(m, begin, 4)
}

export function hillStag(m, beast) {
  horns(m, beast)
  mantle(m)
  const period = 16.72,
    at = 3.81,
    pitch = 1.27
  beast.voice = ['huff', 11.7, 0.186, period, pitch, 'stag']
  beast.voiceCue = [period, at]
  beast.voicePoint = [1.472, 2.047, -0.098]
  beast.voiceJoint = 4
  return (a, t, eye) => {
    // Keep the chin level above the ridge. The shared motion still
    // carries the weight across the back and plants all four hooves.
    a.fixed = true
    animalMotion(a, t, eye)
    const { b, id, phase } = a
    const gait = a.stride?.weight ?? (a.pace ? 1 : 0)
    const step = a.stride?.angle ?? 0
    const cycle = Math.floor(t / period)
    const u = (t % period) - at
    const long = cycle % 3 === 1
    const s = u * pitch * (0.975 + 0.05 * random(id, cycle))
    const cry = long
      ? pulse(s, 1.26, 1.49, 1.88, 2.44)
      : 0.39 * pulse(s, 0.18, 0.33, 0.42, 0.58) + pulse(s, 0.88, 1.05, 1.17, 1.56)
    const survey = pulse(u, -1.72, -0.68, 1.94, 3.83)
    const turn = alert(a, t, eye) + 0.22 * drift(t, id, 23, 2.43) + 0.57 * survey * (1 - 0.74 * gait)
    const dip = pulse(u, 5.65, 6.63, 7.02, 8.37) * (1 - gait)
    const tilt = 0.05 * drift(t, id, 24, 2.07) + 0.042 * gait * Math.cos(2 * step) - 0.32 * dip
    pivot(b[2], b[1], [0.528, 1.383, 0], 0, 0.32 * turn, 0.029 + tilt * 0.72)
    pivot(b[3], b[2], [0.89, 1.77, 0], 0, 0.27 * turn, 0.107 * survey + tilt * 0.45)
    pivot(
      b[4],
      b[3],
      [0.919, 2.214, 0],
      0.121 * dip,
      0.41 * turn,
      0.411 + tilt - 0.083 * survey + (long ? 0.141 : -0.119) * cry
    )
    pivot(b[5], b[4], [1.132, 2.091, 0], 0, 0, -cry * (long ? 0.131 : 0.046))
    const shut = blink(t, id + 33)
    for (const d of [-1, 1]) {
      const ear = pulse(u - 0.17 * d, -2.14, -1.84, 0.73, 1.61)
      const twitch = pulse((t + phase + d * 0.37) % (4.3 + d * 0.74), 0.04, 0.16, 0.23, 0.55)
      pivot(
        b[d < 0 ? 6 : 7],
        b[4],
        [0.962 + 0.024 * d, 2.323, 0.018 + d * 0.106],
        d * (0.29 - 0.27 * ear + 0.19 * twitch),
        d * (-0.56 + 0.61 * ear + 0.25 * twitch),
        0.028 * d
      )
      b[d < 0 ? 8 : 9]
        .makeScale(1, 1 - 0.94 * shut, 1)
        .setPosition(0, 2.271 * 0.94 * shut, -d * 0.012 * shut)
        .premultiply(b[4])
    }
    clearHead(a)
  }
}
