import { brushTime } from './pond/thicket.js'
import { cueSpeed } from './events.js'
import { BufferGeometry, Float32BufferAttribute, MathUtils, Matrix4, Vector3 } from 'three'
import { color, clamp } from '../paint.js'
import { bind, drift, pivot, pulse, random } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { alert } from './wildlife.js'

const { sin, cos, abs } = Math
const sides = [-1, 1]
const soft = MathUtils.smoothstep
const charcoal = color(0x211f1b),
  grey = color(0x666457),
  fawn = color(0x7a6649),
  pale = color(0xc7b48a),
  earShade = color(0x584031)
function coat(x, y, z) {
  const crown = y - 0.38 * (x + 0.16) ** 2
  const nap = sin(151 * crown - 19 * x + 3 * sin(29 * z)) * cos(51 * z + 12 * x)
  const saddle = soft(crown, 0.245, 0.476) * (1 - soft(x, -0.072, 0.301))
  const throat = soft(x, 0.19, 0.43) * (1 - soft(y, 0.17, 0.28))
  return charcoal
    .clone()
    .lerp(grey, clamp(0.11 + 0.52 * saddle + 0.08 * nap + 0.07 * sin(29 * crown + x * 12 + abs(z) * 6)))
    .lerp(fawn, 0.3 * throat)
}

// One continuous arched back. Guard hairs grow backwards from the same
// weighted surface, including the row on the silhouette above the haunch.
function body(m) {
  const profile = [
    [-0.41, 0.196, 0.009, 0.011],
    [-0.39, 0.211, 0.095, 0.103],
    [-0.37, 0.232, 0.139, 0.151],
    [-0.347, 0.243, 0.179, 0.187],
    [-0.314, 0.251, 0.206, 0.201],
    [-0.273, 0.258, 0.232, 0.206],
    [-0.23, 0.267, 0.242, 0.213],
    [-0.18, 0.272, 0.244, 0.215],
    [-0.093, 0.276, 0.238, 0.206],
    [-0.012, 0.273, 0.218, 0.192],
    [0.08, 0.26, 0.202, 0.176],
    [0.152, 0.245, 0.176, 0.166],
    [0.213, 0.246, 0.156, 0.153],
    [0.28, 0.253, 0.123, 0.128],
    [0.33, 0.261, 0.061, 0.09],
    [0.334, 0.264, 0.002, 0.003],
  ]
  const back = rings(
    m,
    profile.length,
    m.world.cpu ? 18 : 32,
    (j, t) => {
      const [x, y, h, w] = profile[j]
      const v = sin(t)
      return [x, y - h * v, w * cos(t) * (1 - 0.105 * v)]
    },
    coat
  )
  const neck = (x, y) => soft(x + 0.28 * (y - 0.2), 0.109, 0.319)
  bind(back, 7, 1, neck)
  const { position: p, normal: n } = back.attributes
  const strands = [],
    indices = [],
    colours = []
  const root = new Vector3(),
    normal = new Vector3(),
    side = new Vector3()
  const sample = new Vector3(),
    tip = new Vector3()
  // Vary the parting across each triangle instead of following the rings.
  for (let i = 0; i < back.index.count; i += 3) {
    const a = random(i, 5),
      b = random(i, 6) * (1 - a)
    root.set(0, 0, 0)
    normal.set(0, 0, 0)
    for (let k = 0; k < 3; k++) {
      const j = back.index.getX(i + k),
        f = k === 0 ? a : k === 1 ? b : 1 - a - b
      root.addScaledVector(sample.fromBufferAttribute(p, j), f)
      normal.addScaledVector(sample.fromBufferAttribute(n, j), f)
    }
    if (root.y < 0.22 || root.x > 0.15 || root.x < -0.38) continue
    const size = 0.013 + 0.026 * random(i, 11)
    const h = 0.002 + 0.004 * random(i, 13)
    const start = strands.length / 3
    normal.normalize()
    side.set(0, normal.z, -normal.y).normalize()
    tip
      .set(-1, 0.76 * (root.x + 0.16) - 0.18 + 0.23 * random(i, 3), 0)
      .projectOnPlane(normal)
      .normalize()
    const tint = coat(root.x, root.y, root.z).multiplyScalar(0.82 + 0.51 * random(i, 9))
    for (const d of [-1, 1, 0]) {
      sample
        .copy(root)
        .addScaledVector(normal, d ? -0.0007 : h)
        .addScaledVector(side, 0.0023 * d)
        .addScaledVector(tip, d ? 0 : size)
      strands.push(sample.x, sample.y, sample.z)
      colours.push(tint)
    }
    indices.push(start, start + 1, start + 2)
  }
  const fur = new BufferGeometry()
  fur.setAttribute('position', new Float32BufferAttribute(strands, 3))
  fur.setIndex(indices)
  fur.computeVertexNormals()
  bind(
    m.ink(fur, (_x, _y, _z, i) => colours[i]),
    7,
    1,
    neck
  )
  // Preserve all four soles from the shared pose. The hocks cover the
  // backs of the long feet and the elbows fold under the breast.
  for (const d of sides) {
    const thigh = m.oval([-0.141, 0.2, d * 0.139], [0.208, 0.177, 0.105], coat, [0, 0, 0.22], 20)
    bind(thigh, 0, 7, (_, y) => soft(y, 0.127, 0.36))
    const wrist = sweep(
      m,
      [
        [0.202, 0.284, d * 0.093, 0.057, 0.055],
        [0.191, 0.213, d * 0.118, 0.074, 0.06],
        [0.192, 0.145, d * 0.12, 0.057, 0.054],
        [0.232, 0.092, d * 0.104, 0.042, 0.044],
        [0.28, 0.052, d * 0.091, 0.037, 0.044],
        [0.321, 0.045, d * 0.09, 0.013, 0.029],
      ],
      coat,
      14
    )
    bind(wrist, 0, 7, (_, y) => soft(y, 0.123, 0.277))
    // Match the low point of each tilted hind toe to the forefeet.
    for (const k of [-1, 0, 1]) {
      m.oval(
        [0.399 - 0.011 * k * k, 0.02, d * 0.09 + 0.028 * k],
        [0.044, 0.032, 0.019],
        (x, y) => coat(x, y, 0).lerp(pale, 0.75 * soft(y, 0.023, 0.047) * soft(x, 0.363, 0.414)),
        [0, -0.12 * k, -0.05],
        10
      )
      m.oval(
        [0.126 - 0.011 * k * k, 0.025846, d * 0.151 + 0.039 * k],
        [0.045, 0.038, 0.024],
        0x3d362f,
        [0, -0.11 * k, -0.09],
        10
      )
    }
  }
  bind(
    m.oval(
      [-0.409, 0.159, 0],
      [0.085, 0.047, 0.058],
      (x, y, z) => coat(x, y, z).lerp(pale, (1 - soft(x, -0.476, -0.407)) * (1 - soft(y, 0.132, 0.161))),
      [0, 0, 0.38],
      16
    ),
    12
  )
}

// Fold each ear into a shallow spoon with a dark outer lip. Colour the
// hollow on the inside of the actual shell so it turns with the ear.
function ear(m, x, y, d) {
  const tilt = d > 0 ? 1.031 : 0.772,
    a = sin(tilt),
    b = cos(tilt)
  const rows = [
    [0, 0.022],
    [0.048, 0.033],
    [0.103, 0.043],
    [0.17, 0.049],
    [0.242, 0.044],
    [0.292, 0.031],
    [0.345, 0.016],
    [0.376 + (d < 0 ? 0.012 : -0.014), 0.002],
  ]
  const count = m.world.cpu ? 14 : 22
  const g = rings(
    m,
    rows.length,
    count,
    (j, t) => {
      const [h, w] = rows[j]
      const s = cos(t),
        u = w * (0.31 * sin(t) + 0.48 * s * s) - 0.2 * h * h
      return [x - 0.024 - h * a + b * u, y + 0.095 + h * b + a * u, d * (0.059 + 0.22 * h) + w * s]
    },
    (_, v, z, i) => {
      const t = (2 * Math.PI * (i % count)) / count
      const row = Math.floor(i / count)
      const inner = soft(sin(t), 0.2, 0.67) * soft(row, 0.5, 2) * (1 - soft(row, 5, 7))
      return charcoal
        .clone()
        .lerp(grey, 0.21 * abs(cos(t)))
        .lerp(earShade, inner * (0.7 + 0.15 * sin(34 * v + 17 * z)))
    }
  )
  bind(g, d < 0 ? 2 : 3)
}

function face(m, x, y) {
  // The forehead tapers into the nose without a second round muzzle.
  const skull = sweep(
    m,
    [
      [-0.158, 0.006, 0.012, 0.015],
      [-0.121, 0.006, 0.102, 0.105],
      [-0.062, 0.01, 0.135, 0.141],
      [0, 0.005, 0.149, 0.154],
      [0.054, 0.001, 0.146, 0.148],
      [0.1, -0.005, 0.127, 0.134],
      [0.143, -0.018, 0.099, 0.112],
      [0.177, -0.036, 0.072, 0.086],
      [0.216, -0.052, 0.044, 0.053],
      [0.239, -0.056, 0.013, 0.018],
    ].map(([a, b, h, w]) => [x + a, y + b, 0, h, w]),
    (u, v, z) => {
      const ring = Math.hypot((u - x - 0.09) * 0.76, v - y - 0.025)
      return coat(u, v, z).lerp(fawn, 0.32 * (1 - soft(ring, 0.022, 0.061)) * soft(abs(z), 0.08, 0.123))
    },
    m.world.cpu ? 20 : 32
  )
  bind(skull, 1)
  bind(
    m.oval([x + 0.146, y - 0.113, 0], [0.083, 0.033, 0.063], () => fawn, [], 15),
    8
  )
  bind(m.oval([x + 0.233, y - 0.056, 0], [0.021, 0.019, 0.031], 0x40302a, [], 14), 9)
  for (const d of sides) {
    ear(m, x, y, d)
    const point = (u, v, z) => [x + u, y + v, d * z]
    const turn = [0, d * 0.42, 0]
    bind(m.oval(point(0.091, 0.025, 0.132), [0.035, 0.028, 0.016], 0x51341e, turn, 16), 6)
    bind(m.oval(point(0.095, 0.026, 0.138), [0.028, 0.025, 0.013], 0x100e0e, turn, 14), 6)
    bind(m.oval(point(0.106, 0.035, 0.147), [0.003, 0.004, 0.003], 0xb7a781, turn, 8), 6)
    bind(
      m.curl(
        [point(0.056, 0.031, 0.144), point(0.087, 0.052, 0.134), point(0.127, 0.023, 0.122)],
        [0.002, 0.009, 0.002],
        0x251f1b,
        11,
        6
      ),
      6
    )
    bind(m.oval(point(0.245, -0.054, 0.016), [0.006, 0.005, 0.01], 0x180f0f, [0, d * 0.51, 0.45], 10), 9)
    const pad = d < 0 ? 10 : 11
    bind(
      m.oval(
        point(0.19, -0.085, 0.04),
        [0.056, 0.04, 0.05],
        (u, v, z) => coat(u, v, z).lerp(fawn, 0.23),
        [],
        14
      ),
      pad
    )
    bind(
      m.curl(
        [point(0.24, -0.065, 0), point(0.232, -0.103, 0.004), point(0.204, -0.119, 0.056)],
        [0.002, 0.003, 0.001],
        0x231d18,
        8,
        5
      ),
      pad
    )
    for (let k = -2; k <= 2; k++) {
      const spread = 0.197 + 0.049 * random(k + 2, d)
      bind(
        m.curl(
          [
            point(0.209, -0.082 + 0.006 * k, 0.069),
            point(0.235 + 0.01 * k, -0.067 + 0.017 * k, 0.131),
            point(0.212 + 0.03 * k, -0.09 + 0.035 * k, spread),
          ],
          [0.0017, 0.001, 0.0002],
          k % 2 ? 0x554534 : 0x796448,
          8,
          4
        ),
        pad
      )
    }
  }
}

export function rabbitGrazer(m, x, y) {
  const paws = m.shapes.filter((g) => {
    g.computeBoundingBox()
    return g.boundingBox.max.y < 0.12
  })
  m.shapes.length = 0
  m.shapes.push(...paws)
  body(m)
  face(m, x, y)
  const sentry = m.world.cast?.find((a) => a.beast?.kind === 'rabbit')
  const shift = new Matrix4()
  const period = 12,
    at = 6.28,
    pitch = 1.53
  return {
    voice: ['brush', 5.6, 0.089, period, pitch, 'silk'],
    voiceCue: [period, at],
    update(a, t, eye) {
      const { b, id } = a,
        u = t % period
      const reply = pulse(t - (sentry?.noticedAt ?? -50), 0.49, 0.83, 2.17, 3.38)
      const own = Math.max(pulse(u, 1, 1.41, 3.7, 4.81), pulse(t - (a.noticedAt ?? -50), 0, 0.36, 2, 3))
      const still = Math.max(own, reply)
      const glance = eye ? alert(a, t, eye) : 0
      const breath = sin(5.28 * t + 0.37 * sin(2 * t)) * (1 - 0.59 * still)
      // The two rustles peak 0.46 and 1.15 seconds into the brush cut.
      // The alternate silk recording has one shorter, earlier accent.
      const cycle = Math.floor(t / period)
      const sample = (u - at) * pitch * cueSpeed(id, cycle)
      const tug =
        cycle % 3 === 1
          ? pulse(sample, 0, 0.27, 0.34, 0.63)
          : pulse(sample, 0.06, 0.46, 0.53, 0.76) + pulse(sample, 0.84, 1.15, 1.24, 1.55)
      const feed =
        (1 - still) * (pulse(u, 5.2, 5.94, 7.37, 8.24) + 0.65 * pulse(u, 9.2, 9.66, 10.32, 11.3))
      const chew = feed * (0.5 - 0.5 * cos(21 * t + 0.8 * sin(3 * t)))
      const sniff = sin(t * 28 + 1.9 * sin(t * 3.41)) * (0.63 + 0.37 * sin(t * 4.6)) * (1 - 0.76 * still)
      b[7].makeScale(1, 1 + 0.016 * breath, 1 + 0.024 * breath).setPosition(0, -0.002 * breath, 0)
      // Apply the same correction to the shared head pose and its blink.
      pivot(
        shift,
        b[0],
        [x - 0.141, y - 0.04, 0],
        0,
        0.36 * glance + 0.147 * reply,
        0.53 * (still - own) - feed * (0.082 + 0.052 * tug),
        0,
        0.005 * breath
      )
      b[1].premultiply(shift)
      b[6].premultiply(shift)
      pivot(b[8], b[1], [x + 0.08, y - 0.086, 0], 0, 0, -0.132 * chew, 0, 0, 0.007 * chew)
      pivot(b[9], b[1], [x + 0.209, y - 0.076, 0], 0, 0, 0.15 * sniff, 0.002 * sniff, 0.004 * sniff)
      // On alternate listens the shoot above the burrow brushes twice.
      // Turn one ear first, then the other, leaving the head free to graze.
      const rustle = brushTime(t)
      for (const d of sides) {
        const sound = rustle - (d > 0 ? 0.14 : 0)
        const turn = pulse(sound, 0.49, 0.62, 0.76, 1.06) + 0.65 * pulse(sound, 1.19, 1.34, 1.5, 1.91)
        const flick = pulse((t + d * 0.24) % (d < 0 ? 4.62 : 5.35), 0.8, 0.89, 0.95, 1.23)
        pivot(
          b[d < 0 ? 2 : 3],
          b[1],
          [x - 0.024, y + 0.095, 0.059 * d],
          d * (0.08 + 0.14 * flick),
          d * 0.16 * drift(t, id, 9 + d, 2.03) + 0.31 * glance - 0.19 * turn,
          0.17 * flick + 0.11 * turn - (0.796 + 0.09 * d) * still
        )
        pivot(
          b[d < 0 ? 10 : 11],
          b[1],
          [x + 0.179, y - 0.084, 0.043 * d],
          d * 0.065 * sniff,
          d * (0.11 * sniff + 0.08 * chew),
          0,
          0,
          0.002 * sniff + 0.003 * chew
        )
      }
      pivot(b[12], b[0], [-0.366, 0.189, 0], 0, 0, -0.21 * pulse(u, 4.23, 4.36, 4.45, 4.84))
    },
  }
}
