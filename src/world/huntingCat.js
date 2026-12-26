import { MathUtils, Quaternion, Vector3 } from 'three'
import { cuts } from '../foley.js'
import { clamp, color, mix } from '../paint.js'
import { clearHead } from './footing.js'
import { assign, bind, blink, drift, pivot, pulse, random } from './rig.js'
import { sweep } from './sculpt.js'
import { alert, animalMotion } from './wildlife.js'

const bell = (x) => Math.exp(-x * x)
const ease = MathUtils.smoothstep
const ink = 0x261913,
  umber = 0x573420,
  honey = 0xb47e40,
  buff = 0xe4bf80

// Keep the joined shoulder and hip sockets. Narrow the waist behind the
// last rib and bring the folded hind leg forward beneath the abdomen.
function mantle(m, beast) {
  const skin = m.shapes[0]
  m.shapes.length = 1
  const { position: p, color: c, joints } = skin.attributes
  const brown = color(umber),
    gold = color(honey),
    pale = color(buff),
    dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const tuck = bell((x + 0.32) / 0.28) * bell((y - 0.59) / 0.31)
    const blade = bell((x - 0.56 + 0.39 * (y - 0.69)) / 0.156) * bell((y - 0.74) / 0.274)
    const hip = bell((x + 0.71) / 0.25) * bell((y - 0.76) / 0.292)
    const shin = (1 - ease(y, 0.11, 0.59)) * (1 - ease(x, -0.49, 0.23))
    const belly = bell((x - 0.02) / 0.47) * (1 - ease(y, 0.42, 0.655))
    const dust = Math.sin(95 * y + 26 * x + 11 * z) * Math.sin(66 * z + 38 * x)
    p.setXYZ(
      i,
      x + shin * (0.121 - 0.117 * Math.sign(z)) + 0.036 * blade,
      y + 0.084 * tuck + 0.037 * hip,
      z * (1 - 0.18 * tuck + 0.093 * blade + 0.09 * hip)
    )
    dye
      .copy(brown)
      .lerp(gold, clamp(0.14 + 0.64 * bell((y - 0.622) / 0.416) + 0.16 * hip + 0.16 * blade))
      .lerp(pale, 0.79 * belly)
      .multiplyScalar(0.97 + 0.116 * dust)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  skin.computeVertexNormals()

  // Short spots follow the surface normal and inherit both skin weights.
  // The lowest row reverses from dark umber to pinpoints of pale gold.
  const placed = [],
    at = new Vector3(),
    normal = new Vector3(),
    up = new Vector3(0, 1, 0),
    align = new Quaternion()
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i)
    normal.fromBufferAttribute(skin.attributes.normal, i)
    if (at.y < 0.34 || at.x > 0.91 || normal.lengthSq() < 0.9 || random(i, 42) < 0.38) continue
    const light = at.y < 0.577 && Math.abs(at.x) < 0.52
    const spacing = light ? 0.069 : 0.097 + 0.054 * random(i, 78)
    if (placed.some((v) => v.distanceToSquared(at) < spacing * spacing)) continue
    placed.push(at.clone())
    const r = (light ? 0.012 : 0.022) * (0.74 + 0.64 * random(i, 15))
    const spot = m.oval([0, 0, 0], [r * 1.16, 0.009, r], light ? 0xffdf99 : ink, [], 8)
    spot.applyQuaternion(align.setFromUnitVectors(up, normal))
    at.addScaledVector(normal, -0.004)
    spot.translate(at.x, at.y, at.z)
    bind(spot, joints.getX(i), joints.getY(i), joints.getZ(i) / 255)
  }

  for (const foot of beast.feet) {
    const start = m.shapes.length
    foot.x += foot.hind ? 0.121 - 0.234 * foot.d : 0.124 * foot.d
    foot.z = 0.186 * foot.d
    const { x, z } = foot
    m.oval([x + 0.023, 0.067, z], [0.103, 0.065, 0.083], 0x86502c, [0, 0, -0.196], 17)
    for (let j = -1.5; j <= 1.5; j++) {
      const tip = x + 0.122 - 0.014 * j * j
      m.oval(
        [tip, 0.042, z + 0.042 * j],
        [0.063, 0.042, 0.028],
        j * j > 1 ? 0x8a562d : 0x9a6538,
        [0, -0.17 * j, -0.096],
        13
      )
    }
    assign(m, start, foot.i + 2)
  }
}

function pinna(m, d) {
  const start = m.shapes.length
  sweep(
    m,
    [
      [1.014, 1.227, d * 0.14, 0.071, 0.104],
      [1.021, 1.286, d * 0.153, 0.061, 0.117],
      [1.015, 1.36, d * 0.192, 0.038, 0.08],
      [1.004, 1.424, d * 0.232, 0.023, 0.041],
      [0.992, 1.485, d * 0.267, 0.003, 0.003],
    ],
    (_, y) => color(umber).lerp(color(ink), ease(y, 1.31, 1.46)),
    18
  )
  sweep(
    m,
    [
      [1.068, 1.269, d * 0.155, 0.014, 0.069],
      [1.066, 1.31, d * 0.17, 0.017, 0.08],
      [1.047, 1.367, d * 0.197, 0.009, 0.054],
      [1.019, 1.434, d * 0.239, 0.002, 0.003],
    ],
    (_, y) => color(0x6a3729).lerp(color(0xc68b68), ease(y, 1.29, 1.432)),
    14
  )
  assign(m, start, d < 0 ? 6 : 7)
}

function face(m) {
  const start = m.shapes.length
  sweep(
    m,
    [
      [0.856, 1.096, 0, 0.04, 0.05],
      [0.895, 1.108, 0, 0.153, 0.156],
      [0.978, 1.11, 0, 0.212, 0.23],
      [1.087, 1.108, 0, 0.237, 0.261],
      [1.173, 1.102, 0, 0.226, 0.257],
      [1.244, 1.092, 0, 0.192, 0.224],
      [1.302, 1.068, 0, 0.127, 0.167],
      [1.348, 1.051, 0, 0.084, 0.115],
      [1.401, 1.037, 0, 0.059, 0.081],
      [1.418, 1.036, 0, 0.005, 0.005],
    ],
    (x, y, z) => {
      const brow = bell((y - 1.234) / 0.13) * ease(x, 1.08, 1.29)
      const curl = Math.cos(88 * z + 3 * Math.sin(18 * x)) * Math.sin(73 * y + 29 * x)
      return color(umber)
        .lerp(color(honey), 0.32 + 0.41 * brow + 0.18 * curl)
        .lerp(color(buff), 0.64 * bell((y - 0.965) / 0.092))
    },
    m.world.cpu ? 24 : 44,
    [0, 1, 0]
  )
  // A short lower jaw curls up under the neck of the catch. Its upper
  // rim meets the prey pivot at [1.398, 0.927, 0.058] on bone 5.
  const lower = m.shapes.length
  m.oval([1.244, 0.917, 0], [0.162, 0.071, 0.115], 0xb78653, [0, 0, -0.068], 21)
  m.oval([1.336, 0.935, 0], [0.089, 0.025, 0.106], ink, [], 17)
  assign(m, lower, 5)
  m.oval([1.414, 1.046, 0], [0.033, 0.032, 0.057], 0x48231e, [], 17)
  for (const d of [-1, 1]) {
    pinna(m, d)
    const eye = m.shapes.length
    const tilt = [0, -0.61 * d, 0]
    m.oval([1.272, 1.145, d * 0.165], [0.034, 0.051, 0.08], ink, tilt, 20)
    m.oval([1.285, 1.144, d * 0.172], [0.031, 0.038, 0.059], 0xc9a449, tilt, 18)
    m.oval([1.305, 1.144, d * 0.184], [0.015, 0.037, 0.012], 0x130f0e, tilt, 16)
    m.oval([1.312, 1.162, d * 0.18], [0.008, 0.008, 0.009], 0xffefc7, [], 10)
    assign(m, eye, d < 0 ? 8 : 9)
    m.curl(
      [
        [1.179, 1.193, d * 0.22],
        [1.234, 1.205, d * 0.175],
        [1.293, 1.18, d * 0.107],
        [1.337, 1.11, d * 0.059],
      ],
      [0.001, 0.018, 0.012, 0.001],
      0xcb9857,
      19,
      7
    )
    m.curl(
      [
        [1.303, 1.135, d * 0.112],
        [1.314, 1.085, d * 0.12],
        [1.31, 1.042, d * 0.146],
        [1.265, 0.99, d * 0.173],
      ],
      [0.005, 0.014, 0.01, 0.001],
      ink,
      15,
      6
    )
    m.oval([1.437, 1.047, d * 0.026], [0.011, 0.009, 0.016], ink, [], 10)
    m.oval([1.352, 0.989, d * 0.072], [0.084, 0.062, 0.081], 0xd4aa72, [0, 0, 0.112], 21)
    for (let k = -2; k <= 2; k++) {
      m.curl(
        [
          [1.37, 0.995 + 0.013 * k, d * 0.125],
          [1.392, 0.99 + 0.021 * k, d * 0.207],
          [1.359 + 0.015 * k, 0.977 + 0.037 * k, d * 0.326],
          [1.285 + 0.045 * k, 0.937 + 0.057 * k, d * (0.459 - 0.011 * k * k)],
        ],
        [0.0037, 0.0025, 0.0016, 0.0003],
        k % 2 ? 0x744327 : 0xf6ddad,
        13,
        4
      )
    }
  }
  assign(m, start, 4)
}

function tail(m) {
  const arc = m.curl(
    [
      [-0.903, 0.958, 0],
      [-1.094, 1.148, 0],
      [-1.323, 1.316, 0.066],
      [-1.59, 1.408, 0.159],
      [-1.792, 1.378, 0.21],
      [-1.94, 1.287, 0.231],
    ],
    [0.088, 0.069, 0.053, 0.046, 0.036, 0.004],
    (x, y, z) => {
      const ring = Math.cos(35 * x - 16 * y + 4 * z)
      return color(0x986434).lerp(
        color(ink),
        clamp(0.19 + 0.72 * ease(ring, 0.32, 0.89) + ease(-x, 1.804, 1.895))
      )
    },
    74,
    13
  )
  bind(arc, 10, 11, (x) => ease(-x, 1.216, 1.582))
}

export function huntingCat(m, beast) {
  mantle(m, beast)
  face(m)
  tail(m)
  const period = 14.38,
    startAt = 3.69,
    pitch = 0.884
  beast.voice = ['purr', 8.7, 0.298, period, pitch, 'huff']
  beast.voiceCue = [period, startAt]
  beast.voiceJoint = 4
  beast.voicePoint = [1.165, 0.938, 0.017]
  return (a, t, eye) => {
    // The four paws keep the shared terrain and stride solver. Stabilise
    // the bite against the vertical bounce in the shoulders as she walks.
    a.fixed = true
    animalMotion(a, t, eye)
    const { id, b, phase, stride } = a
    const step = stride?.angle ?? 0,
      walk = stride?.weight ?? 0
    const cycle = Math.floor((t - startAt) / period)
    const u = (t - startAt - cycle * period) * pitch * (0.975 + 0.05 * random(id, cycle))
    const f = u * 20,
      k = Math.floor(f),
      env = cuts.purr[2]
    const voice =
      cycle % 3 === 1 ? pulse(u, 0.73, 1.04, 1.2, 1.59) : mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
    const watch = pulse(t - (a.noticedAt ?? -99), 0, 0.388, 1.535, 2.237)
    const brace = pulse(t % period, startAt - 0.82, startAt - 0.2, startAt + 1.06, startAt + 2.83)
    const glance =
      (0.59 + 0.29 * drift(t, id, 37, 3.56)) * (1 - watch) * (1 - 0.87 * walk) + alert(a, t, eye)
    const lift = 0.084 * brace + 0.109 * watch + 0.061 * drift(t, id, 22, 2.93)
    const nod = 0.035 * voice - 0.043 * walk * Math.cos(2 * step)
    pivot(b[2], b[1], [0.528, 0.858, 0], 0, 0.176 * glance, 0.47 * lift + nod)
    pivot(b[3], b[2], [0.866, 0.958, 0], 0, 0.267 * glance, 0.53 * lift, 0, 0.008 * voice)
    pivot(
      b[4],
      b[3],
      [1.011, 1.084, 0],
      0.071 * drift(t, id, 28, 2.63) - 0.063 * brace,
      0.557 * glance,
      -0.45 * lift - 0.56 * nod
    )
    pivot(b[5], b[4], [1.157, 0.957, 0], 0, 0, 0.019 * voice + 0.013 * brace)
    const shut = 0.951 * blink(t, id + 33)
    for (const d of [-1, 1]) {
      const flick = pulse((t + phase + 0.12 * d) % (4.97 + d * 0.534), 0.07, 0.181, 0.26, 0.61)
      const ear = drift(t, id, 56 + d, 1.813, 0.17)
      pivot(
        b[d < 0 ? 6 : 7],
        b[4],
        [1.014, 1.243, d * 0.151],
        d * (0.23 * flick - 0.16 * watch),
        d * (0.28 * ear - 0.267 * brace),
        0.26 * flick + 0.078 * voice
      )
      b[d < 0 ? 8 : 9]
        .makeScale(1, 1 - shut, 1)
        .setPosition(-0.016 * shut, 1.144 * shut, -d * 0.014 * shut)
        .premultiply(b[4])
    }
    const twitch = pulse((t + phase) % 5.47, 0.63, 1.23, 2.15, 3.46)
    pivot(
      b[10],
      b[1],
      [-0.946, 1.005, 0],
      0,
      0.172 * Math.sin(t * 1.716) + 0.126 * walk * Math.cos(step),
      0.09 * walk - 0.039 * watch
    )
    pivot(
      b[11],
      b[10],
      [-1.389, 1.351, 0.098],
      0,
      (0.216 + 0.312 * twitch) * Math.sin(2.37 * t - 1.3),
      0.157 * Math.sin(t * 1.63) + 0.155 * brace
    )
    clearHead(a)
  }
}
