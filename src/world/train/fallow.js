import { cueSpeed } from '../events.js'
import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, color } from '../../paint.js'
import { bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const straw = color(0xf6e6c3),
  russet = color(0xb17443),
  fawn = color(0xd3a361),
  bark = color(0x70503a),
  ink = color(0x30251f)
const reachGain = 0.128,
  drop = 0.046,
  nose = 24

// Pale spots in staggered rows, curving up over the haunch. The lowest
// row runs into a broken stripe above the lighter belly.
function summer(g) {
  const { position: p, color: c } = g.attributes
  const shade = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const grain = Math.sin(51 * x + 17 * z + 2 * Math.cos(13 * y)) * Math.cos(32 * y - 13 * x)
    const side = ease(Math.abs(z), 0.037, 0.23)
    const blade = bell((x - 0.558 + 0.39 * (y - 1.36)) / 0.17) * bell((y - 1.31) / 0.262)
    const thigh = bell((x + 0.722 - 0.26 * (y - 1.24)) / 0.195) * bell((y - 1.215) / 0.29)
    const hollow = bell((x + 0.393 + 0.27 * (y - 1.22)) / 0.159) * bell((y - 1.202) / 0.235)
    const neck = ease(x, 0.524, 0.859) * ease(y, 1.396, 2.158)
    const rib = bell((x + 0.116) / 0.54) * bell((y - 0.922) / 0.16)
    p.setXYZ(
      i,
      x + reachGain * neck,
      y - drop * neck + 0.063 * rib * (1 - ease(y, 1.05, 1.29)),
      z * (1 - 0.134 * neck) +
        Math.sign(z) *
          side *
          (0.022 * blade + 0.013 * thigh - 0.018 * hollow) *
          (1 - ease(y, 1.364, 1.57))
    )
    const line = y + 0.054 * Math.cos(4.11 * x) + 0.014 * grain
    const row = (line - 1.178) / 0.139,
      r = Math.round(row)
    const u = 5.35 * x + 0.53 * r + 0.091 * Math.sin(15 * x + 9 * z) + 0.15 * z
    const spot = bell((u - Math.round(u)) / 0.265) * bell((row - r) / 0.329)
    const flank =
      side *
      ease(line, 1.064, 1.188) *
      (1 - ease(line, 1.59, 1.718)) *
      (1 - ease(Math.abs(x + 0.13), 0.714, 0.971))
    const bib = ease(x, 0.945, 1.119) * bell((y - 1.914) / 0.269)
    const saddle = bell(z / 0.057) * ease(y, 1.39, 1.612)
    const edge = -x - 0.368 * Math.abs(z) - 0.55 * (y - 1.29) ** 2
    const stripe = bell((edge - 0.857) / 0.058)
    shade
      .fromBufferAttribute(c, i)
      .lerp(russet, 0.92)
      .lerp(fawn, 0.62 * blade + 0.55 * thigh + 0.25 * flank)
      .lerp(bark, clamp(0.52 * neck + 0.51 * hollow + 0.76 * (1 - ease(y, 0.19, 0.805))))
      .lerp(ink, Math.max(0.74 * saddle, 0.86 * stripe))
      .lerp(
        straw,
        Math.max(
          ease(edge, 0.851, 0.941),
          0.84 * rib,
          0.79 * bib,
          flank * clamp(1.46 * spot + 0.46 * bell((row + 0.21) / 0.35))
        )
      )
      .multiplyScalar(1 + 0.067 * grain)
    c.setXYZ(i, shade.r, shade.g, shade.b)
  }
  g.computeVertexNormals()
}

// The round beam opens into a cupped palm. Its leading edge rolls
// inwards while the fingers on the trailing edge flare out above the ears.
function palm(m, d) {
  const sections = [
    [-0.07, 0.094, 0.111, 0.063, 0.06],
    [-0.083, 0.199, 0.139, 0.065, 0.055],
    [-0.074, 0.315, 0.169, 0.049, 0.045],
    [-0.065, 0.468, 0.245, 0.04, 0.038],
    [-0.083, 0.62, 0.359, 0.046, 0.034],
    [-0.104, 0.743, 0.46, 0.077, 0.033],
    [-0.135, 0.839, 0.528, 0.126, 0.031],
    [-0.155, 0.935, 0.57, 0.156, 0.029],
    [-0.151, 1.021, 0.591, 0.158, 0.026],
    [-0.132, 1.122, 0.592, 0.138, 0.024],
    [-0.108, 1.192, 0.564, 0.106, 0.02],
    [-0.063, 1.256, 0.533, 0.071, 0.017],
    [-0.014, 1.323, 0.475, 0.032, 0.012],
    [0.049, 1.393, 0.402, 0.001, 0.001],
  ]
  const local = ([x, y, z]) => [x + 0.032 * d * y * y, y * (1 + 0.024 * d * y), d * z]
  const bone = (x, y, z) =>
    color(0x634731)
      .lerp(fawn, 0.46 * ease(y, 0.204, 1.235))
      .lerp(straw, 0.66 * ease(y, 1.064, 1.414))
      .multiplyScalar(1 + 0.076 * Math.cos(106 * x + 34 * Math.abs(z) + 2 * Math.sin(y * 7)))
  const blade = rings(
    m,
    sections.length,
    20,
    (j, t) => {
      const [x, y, z, w, h] = sections[j]
      const u = w * Math.sin(t)
      const a = local([x + u, y, z + u * (0.234 * u - 0.28) * ease(y, 0.542, 0.97)])
      a[2] += h * Math.cos(t) * (1 + 0.103 * Math.sin(5 * t + y * 5))
      return a
    },
    bone
  )
  bind(blade, 4)
  const tine = (points, radii) => {
    const path = points.map(local)
    const [a, b, c] = path.at(-1)
    bind(
      m.curl(
        path,
        radii,
        (x, y, z) => bone(x, y, z).lerp(straw, 0.77 * bell(Math.hypot(x - a, y - b, z - c) / 0.092)),
        15,
        8
      ),
      4
    )
  }
  tine(
    [sections[2], [0.064, 0.365, 0.18], [0.192, 0.474, 0.154], [0.248, 0.587, 0.116]],
    [0.036, 0.027, 0.017, 0.001]
  )
  tine(
    [sections[4], [0.049, 0.683, 0.353], [0.138, 0.816, 0.307], [0.149, 0.931, 0.259]],
    [0.032, 0.026, 0.014, 0.001]
  )
  tine(
    [
      [-0.195, 0.848, 0.552],
      [-0.324, 0.913, 0.629],
      [-0.406, 0.972, 0.69],
      [-0.447, 1.046, 0.709],
    ],
    [0.024, 0.021, 0.013, 0.001]
  )
  tine(
    [
      [-0.241, 1.005, 0.624],
      [-0.334, 1.079, 0.652],
      [-0.394, 1.182, 0.671],
      [-0.397, 1.269 + d * 0.043, 0.642],
    ],
    [0.031, 0.024, 0.014, 0.001]
  )
  tine(
    [
      [-0.182, 1.129, 0.612],
      [-0.238, 1.233, 0.601],
      [-0.244, 1.335, 0.579],
      [-0.204, 1.439, 0.527],
    ],
    [0.027, 0.021, 0.013, 0.001]
  )
  tine(
    [
      [-0.106, 1.201, 0.56],
      [-0.11, 1.308, 0.544],
      [-0.069, 1.416, 0.476],
    ],
    [0.019, 0.014, 0.001]
  )
}

// Split the shared hoof around its midline and keep both soles on
// the same terrain joint. The cleft opens towards the pointed toe.
function split(g) {
  const p = g.attributes.position,
    x = p.getX(0),
    z = p.getZ(0)
  return [-1, 1].map((d) => {
    const toe = g.clone(),
      q = toe.attributes.position
    for (let i = 0; i < q.count; i++) {
      const u = q.getX(i) - x,
        h = q.getY(i)
      q.setZ(i, z + d * (0.033 + 0.05 * u - 0.083 * h) + (q.getZ(i) - z) * (0.49 - 1.19 * u))
    }
    toe.computeVertexNormals()
    return toe
  })
}

export function fallow(m, beast) {
  const { reach, eye } = beast
  const frame = new Matrix4()
    .makeRotationFromEuler(new Euler(0, -0.118, -0.028, 'YXZ'))
    .scale(new Vector3(0.826, 0.826, 0.826))
    .setPosition(reach + reachGain, eye - drop, 0)
  const point = (x, y, z) => new Vector3(x, y, z).applyMatrix4(frame).toArray()
  const dye = color(0)
  m.shapes = m.shapes.flatMap((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 1 || joint === 2) summer(g)
    if (joint >= 12 && p.getY(0) < 0.03) return split(g)
    if (joint === 10) {
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i),
          z = p.getZ(i)
        p.setY(i, y - 0.147 * (1 - ease(y, 1.29, 1.55)))
        dye.copy(straw).lerp(ink, 0.96 * bell((z - 0.052 * (1 - ease(y, 1.31, 1.485))) / 0.048))
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
      g.computeVertexNormals()
    }
    if (joint < 4 || joint > 9) return g
    g.translate(-reach, -eye, 0)
      .rotateY(-0.227)
      .rotateZ(-0.084)
      .scale(1 / 0.826, 1 / 0.826, 1 / 0.826)
    g.computeBoundingBox()
    if (joint === 4 && g.boundingBox.max.y > 0.35) return []
    const skull = joint === 4 && p.count > 1000
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      dye.fromBufferAttribute(c, i)
      if (joint === 6 || joint === 7) {
        const tip = ease(Math.abs(z) + 0.31 * y, 0.175, 0.592)
        p.setXYZ(i, x - 0.071 * tip, y + 0.034 * tip, z * (1 + 0.075 * tip))
        dye.lerp(fawn, 0.38).lerp(ink, 0.86 * ease(tip, 0.69, 1))
      } else {
        const bridge = ease(x, 0.157, 0.498)
        p.setXYZ(i, x + 0.039 * bridge, y - 0.036 * bridge, z * (0.914 - 0.151 * bridge))
        if (joint === 4) {
          const pad = bell((x - 0.478) / 0.095) * bell((y + 0.271) / 0.087)
          j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.54 * pad) * ease(Math.abs(z), 0.027, 0.095)))
        }
        if (skull || joint === 5) {
          const orbit = bell((x - 0.097) / 0.118) * bell((y + 0.019) / 0.093)
          const run = clamp((x - 0.135) / 0.17)
          const tear = bell((y + 0.024 + 0.141 * run) / (0.016 + 0.027 * run)) * bell((x - 0.227) / 0.075)
          const cheek = bell((x - 0.028) / 0.124) * bell((y + 0.146) / 0.085)
          dye
            .lerp(fawn, 0.71)
            .lerp(bark, 0.51 * bridge + 0.39 * cheek)
            .lerp(straw, Math.max(0.76 * orbit, 0.91 * ease(-y, 0.304, 0.405)))
            .lerp(ink, clamp(1.69 * tear * ease(Math.abs(z), 0.065, 0.12) + 0.53 * ease(x, 0.42, 0.51)))
        } else if (joint === 4 && y > 0.124) dye.lerp(bark, 0.641)
        else if (joint === 4 && x < 0.264 && y < 0.047) dye.lerp(bark, 0.66)
        else if (joint === 4 && x > 0.4 && dye.r > 0.25) dye.lerp(ink, 0.683)
      }
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    g.computeVertexNormals()
    g.applyMatrix4(frame)
    return g
  })
  const start = m.shapes.length
  for (const d of [-1, 1]) palm(m, d)
  bind(m.oval([0.422, -0.389, 0], [0.131, 0.032, 0.078], 0x64372d, [0, 0, -0.42], 16), 5)
  for (const g of m.shapes.slice(start)) g.applyMatrix4(frame)
  beast.reach += reachGain
  beast.eye -= drop
  beast.hinge = point(0.087, -0.177, 0)
  beast.ears = [-1, 1].map((d) => point(-0.096, 0.081, d * 0.132))
  beast.voice = ['huff', 11.8, 0.176, 17.8, 1.161, 'stag']
  beast.voiceCue = [beast.voice[3], 7.57]
  beast.voicePoint = point(0.519, -0.318, 0)
  beast.voiceJoint = 4
}

export function react(a, t) {
  const { beast, b, id, phase } = a
  const {
    reach,
    eye,
    voice,
    voiceCue: [period, at],
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - at) * voice[4] * cueSpeed(id, cycle)
  const call = cycle % 3 === 1
  // Two downward snorts. Every third pass he holds the head out
  // and the jaw opens on the delayed, rising part of the stag call.
  const snort = call
    ? 0
    : 0.64 * pulse(s, 0.094, 0.345, 0.411, 0.638) + pulse(s, 0.838, 1.071, 1.157, 1.509)
  const cry = call ? pulse(s, 1.271, 1.491, 1.892, 2.472) * (0.862 + 0.138 * Math.cos(29 * s)) : 0
  const listen = pulse(s, -0.85, -0.172, call ? 2.082 : 1.196, call ? 3.049 : 2.086)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const step = (a.rideTime ?? t) * a.pace + phase
  const toss = 0.031 * (a.gaitWeight ?? 1) * Math.sin(2 * step + 1.22)
  pivot(
    b[4],
    b[3],
    [reach - 0.115, eye - 0.056, 0],
    0.068 * drift(t, id, 26, 2.14),
    0.079 * drift(t, id, 17, 3.02) + 0.167 * listen,
    toss - 0.163 * snort + 0.099 * cry
  )
  pivot(b[5], b[4], beast.hinge, 0, 0, -0.012 * breath - 0.05 * snort - 0.224 * cry)
  const flare = 0.037 * breath + 0.189 * snort + 0.073 * cry
  const [x, y, z] = beast.voicePoint
  b[nose]
    .makeScale(1 + flare, 1 + flare, 1 + flare)
    .setPosition(-x * flare, -y * flare, -z * flare)
    .premultiply(b[4])
  const shut = Math.max(blink(t, id + 33), 0.42 * snort)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (4.36 + d * 0.68), 0.362, 0.502, 0.593, 0.957)
    const swivel = drift(t, id, 42 + d, 1.67)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      beast.ears[d < 0 ? 0 : 1],
      d * (0.31 * flick - 0.079 * listen + 0.103 * swivel),
      d * (0.338 * swivel - 0.31 * flick + 0.17 * listen),
      0.174 * flick + 0.154 * snort
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.944 * shut, 1)
      .setPosition(0, (eye - 0.004) * 0.944 * shut, -d * 0.012 * shut)
      .premultiply(b[4])
  }
}
