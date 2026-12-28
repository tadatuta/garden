import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { clamp, color, fb, mix, TAU } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, tone } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const black = color(0x161719),
  bay = color(0x392e22),
  slate = color(0x54606a),
  ash = color(0xa8aba0),
  blue = color(0x243743),
  silver = color(0xd7ddcc)
const drop = 0.142,
  nose = 24,
  fringe = 25

// The rider sits against an almost black back. Keep its whole contact
// surface intact. Pick out the flanks in cooler light over warm shadows.
function hide(m) {
  const g = m.shapes[0]
  const { position: p, color: c, joints: j } = g.attributes
  const ink = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      w = Math.abs(z)
    const neck = ease(x, 0.44, 0.866) * ease(y, 1.51, 2.116)
    const side = ease(w, 0.08, 0.29)
    const thigh = bell((x + 0.778 - 0.29 * (y - 1.13)) / 0.22) * bell((y - 1.19) / 0.382)
    const flank = bell((x + 0.44 + 0.28 * (y - 1.13)) / 0.096) * bell((y - 1.114) / 0.291)
    const blade = bell((x - 0.63 + 0.5 * (y - 1.283)) / 0.166) * bell((y - 1.263) / 0.328)
    const rear = ease(-x, 0.7, 0.99)
    const seam = rear * bell(z / 0.086) * bell((y - 1.157) / 0.215)
    const round = rear * bell((w - 0.196) / 0.16) * bell((y - 1.211) / 0.3)
    const hock = bell((y - 0.527) / 0.072) * rear
    const tendon = bell((w - 0.238) / 0.024) * bell((y - 0.388) / 0.167)
    const free = 1 - ease(y, 1.057, 1.29)
    p.setXYZ(
      i,
      x + free * (0.035 * seam - 0.048 * round - 0.027 * hock),
      y - drop * neck,
      z * (1 - 0.164 * neck) +
        Math.sign(z) * side * free * (0.043 * thigh - 0.024 * flank + 0.026 * blade)
    )
    const grain = fb(19 * x + 14 * z - 7 * y, 18 * y + 7 * x)
    const sweep = bell((y - 1.593 - 0.36 * (x + 0.8) + 0.032 * grain) / 0.085) * round
    const light =
      0.29 * round +
      0.41 * sweep +
      0.33 * hock +
      0.41 * tendon +
      side * (0.29 * blade + 0.2 * thigh + 0.17 * neck)
    ink
      .copy(black)
      .lerp(bay, clamp((1 - ease(y, 1.21, 1.805)) * (0.79 + 0.17 * grain) - 0.47 * flank - 0.51 * seam))
      .lerp(slate, clamp(light))
      .multiplyScalar(1 + 0.126 * grain + 0.084 * Math.sin(61 * y + 17 * x - 31 * z))
    c.setXYZ(i, ink.r, ink.g, ink.b)
  }
  // Raising the tail exposes the small open end of the subdivided rump.
  const index = Array.from(g.index.array),
    rim = []
  for (let k = 0; k < index.length; k += 12) {
    const a = index[k]
    if (a < 24 && index[k + 3] === (a + 1) % 24) rim.push(a, index[k + 1])
  }
  for (let k = 2; k < rim.length; k++) index.push(rim[0], rim[k], rim[k - 1])
  g.setIndex(index)
  g.computeVertexNormals()
  const n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (
      x > -0.66 ||
      y < 0.55 ||
      y > 1.64 ||
      n.getX(i) > -0.43 ||
      random(i, 14) > (m.world.cpu ? 0.28 : 0.62)
    )
      continue
    const dy = 0.013 + 0.022 * random(i, 16),
      dz = dy * z * (1.4 - 3.1 * ease(y, 0.82, 1.39))
    const dx = -(dy * n.getY(i) + dz * n.getZ(i)) / n.getX(i)
    ink.fromBufferAttribute(c, i).lerp(i % 4 ? slate : ash, 0.21 + 0.26 * random(i, 15))
    const strand = m.curl(
      [
        [x + dx + 0.006, y + dy, z + dz],
        [x - 0.002, y, z],
        [x - dx + 0.005, y - dy, z - dz],
      ],
      [0.0003, 0.0024, 0.0002],
      () => ink,
      4,
      4
    )
    bind(strand, j.getX(i), j.getY(i), j.getZ(i) / 255)
  }
}

function hoof(g) {
  const { position: p, color: c } = g.attributes
  const wall = p.getY(0) < 0.03,
    ink = color(0)
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      z = p.getZ(i)
    const grain = Math.cos(129 * (p.getX(i) + 0.34 * y) + 99 * z)
    ink.copy(black).lerp(bay, 0.46 + 0.24 * grain)
    if (wall) {
      const light = bell((Math.abs(z) - 0.318) / 0.021) * bell((y - 0.072) / 0.037)
      ink.lerp(ash, ease(y, 0.004, 0.036) * (0.085 + 0.119 * y + 0.067 * grain + 0.293 * light))
    } else ink.lerp(slate, 0.28 * ease(y, 0.11, 0.154))
    c.setXYZ(i, ink.r, ink.g, ink.b)
  }
}

// The head is behind the other horses. Continue the dark coat over
// the cheek, with a softer grey along the bridge and the folded muzzle.
function head(g, k, { eye, reach }) {
  const { position: p, color: c, joints: j } = g.attributes
  const ink = color(0),
    skull = k === 4 && p.count > 1000
  g.translate(-reach, -eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    ink.fromBufferAttribute(c, i)
    if (k === 6 || k === 7) {
      const tip = ease(y, 0.089, 0.344)
      p.setXYZ(i, x + tip * (k === 6 ? 0.143 : 0.089), y - 0.051 * tip, z * (1 - 0.157 * tip))
      ink.lerp(slate, 0.226).lerp(black, 0.51 + 0.38 * ease(tip, 0.73, 1))
    } else {
      const bridge = ease(x, 0.16, 0.602)
      const brow = bell((x - 0.095) / 0.121) * bell((y - 0.082) / 0.037)
      const cheek = bell((x - 0.012) / 0.124) * bell((y + 0.15) / 0.108)
      const arch = bell((x - 0.3) / 0.104) * ease(y + 0.51 * x, 0.038, 0.148)
      const dx = x - 0.543,
        dy = y + 0.27
      const rim = bell(dx / 0.097) * bell(dy / 0.084) * ease(Math.abs(z), 0.023, 0.088)
      p.setXYZ(
        i,
        x - 0.085 * bridge,
        y - 0.124 * bridge + 0.023 * arch,
        z * (0.86 + 0.098 * cheek + 0.143 * rim)
      )
      if (k === 4) j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.63 * rim)))
      if (skull || k === 5) {
        const hole = bell((0.65 * dx - 0.76 * dy) / 0.058) * bell((0.76 * dx + 0.65 * dy) / 0.038)
        const lip = bell((y + 0.218 + 0.338 * x) / 0.028) * ease(x, 0.32, 0.56)
        const muzzle = ease(x - 0.35 * y + 0.014 * Math.sin(74 * z), 0.481, 0.709)
        ink
          .copy(black)
          .lerp(bay, 0.61 * cheek + 0.72 * muzzle)
          .lerp(slate, 0.44 * arch + 0.34 * brow + 0.27 * cheek + 0.18 * rim + 0.19 * muzzle)
          .lerp(ash, 0.19 * lip)
          .multiplyScalar(1 - 0.88 * hole + 0.056 * Math.cos(89 * x + 67 * y))
      } else if (k === 4) {
        if (y > 0.04 || (rim > 0.42 && y > -0.241)) ink.lerp(slate, 0.53)
        else ink.lerp(black, 0.667)
      } else if (k >= 8 && ink.r > 0.36 && ink.r < 0.49) ink.lerp(ash, 0.145)
    }
    c.setXYZ(i, ink.r, ink.g, ink.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(reach, eye - drop, 0)
}

function mane(m, { reach, eye }) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const weight = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 45; i++) {
    const t = i / 44,
      row = 13.03 + 3.93 * t,
      k = 24 * Math.floor(row)
    const x = mix(p.getX(k), p.getX(k + 24), row % 1),
      y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const w = (i % 4 ? 1 : -1) * (0.248 - 0.119 * t),
      f = 0.016 * Math.cos(4.1 * i)
    const path = [
      [x + 0.019, y - 0.045, 0],
      [x - 0.016, y + 0.042 + f, w * 0.26],
      [x - 0.073 + f, y + 0.029, w * 0.66],
      [x - 0.121 + f, y - 0.055, w * 0.946],
      [x - 0.105, y - 0.15, w * 1.113],
      [x - 0.143 - f, y - 0.228 + 2 * f, w * 1.192],
    ]
    const lock = m.curl(
      path,
      [0.018, 0.033, 0.033, 0.024, 0.016, 0.0004],
      tone(i % 6 ? 0x1a1b1e : 0x29343b, 1 + 0.226 * Math.sin(i * 2.18)),
      16,
      6
    )
    const gain = mix(weight(k), weight(k + 24), row % 1)
    bind(lock, 2, 3, gain)
    if (i % 3 === 1) {
      const rim = path.map(([x, y, z], q) => [
        x - 0.017 + f * Math.sin(q),
        y + 0.026 - 0.007 * q,
        z + Math.sign(w) * 0.022,
      ])
      bind(
        m.curl(
          rim,
          [0.001, 0.005, 0.006, 0.005, 0.003, 0.0003],
          tone(0x515e67, 0.68 + 0.35 * random(i)),
          17,
          4
        ),
        2,
        3,
        gain
      )
    }
  }
  const start = m.shapes.length
  for (let i = -7; i <= 7; i++) {
    const z = 0.008 * i,
      f = 0.017 * Math.sin(i * 1.53)
    const lock = m.curl(
      [
        [-0.113, 0.074, z],
        [-0.049, 0.181 + f, z],
        [0.061, 0.197 + f, z * 1.21],
        [0.166, 0.119, z + 0.034],
        [0.197, 0.071, z + 0.084],
        [0.219 + f, 0.012 + 0.64 * z, z + 0.056],
      ],
      [0.018, 0.025, 0.024, 0.016, 0.009, 0.0004],
      tone(i % 4 ? 0x151619 : 0x3c4851, 1 + 0.21 * Math.cos(4.75 * i)),
      15,
      5
    )
    bind(lock, 4, fringe, (x) => ease(x, 0.018, 0.204))
  }
  placeParts(m, start, [reach, eye, 0], [0, -0.086, 0])
}

// A shallow dip, a steep upturn and a hook back towards the rump.
// Several locks peel away from the hook, showing the blue and silver inside.
const hinges = [
  [-1.014, 1.563, 0],
  [-1.252, 1.55, 0.012],
  [-1.365, 1.746, 0.038],
  [-1.46, 1.892, 0.044],
]
const bones = [10, 26, 27, 11]
function tail(m) {
  const count = m.world.cpu ? 16 : 24
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count,
      u = Math.cos(a),
      v = Math.sin(a)
    const f = 0.012 * Math.sin(3.68 * i),
      split = i % 4 === 1
    const path = [
      [-0.972, 1.57 + 0.048 * u, 0.045 * v],
      [-1.111, 1.549 + 0.041 * u, 0.047 * v],
      [-1.252 + 0.018 * u, 1.55 + 0.034 * u + f * 0.39, 0.012 + 0.039 * v],
      [-1.342 + 0.047 * u, 1.623 + 0.021 * u + f * 0.81, 0.023 + 0.053 * v],
      [-1.365 + 0.049 * u + f, 1.746 + f, 0.038 + 0.057 * v],
      [-1.411 + 0.049 * u, 1.838 + 0.011 * u, 0.049 + 0.061 * v],
      [-1.46 + 0.054 * u + f, 1.892 + 0.024 * u, 0.044 + 0.058 * v],
      [-1.463 + 0.062 * u + f, 1.958 - 0.018 * u + f, 0.032 + 0.056 * v],
      [-1.403 + 0.037 * u, 2.006 - 0.033 * u + f, 0.006 + 0.048 * v],
      [-1.315 + 1.45 * f, 2.004 - 0.034 * u + f, -0.038 + 0.041 * v],
      [-1.268 + 1.34 * f - 0.024 * u, 1.951 - 0.029 * u + 1.34 * f, -0.076 + 0.033 * v],
      [-1.269 - 0.053 * u + 2.1 * f, 1.914 - 0.019 * u + 3.1 * f, -0.119 + 0.037 * v],
    ]
    if (split)
      path.splice(
        5,
        7,
        [-1.383 + 0.05 * u, 1.828 + 2.3 * f, 0.055 + 0.079 * v],
        [-1.486 + 0.013 * u, 1.863 + 2.4 * f, 0.04 + 0.083 * v],
        [-1.534 + f, 1.839 + 3 * f, 0.024 + 0.092 * v],
        [-1.554 + 2 * f, 1.797 + 0.051 * u, 0.019 + 0.11 * v]
      )
    const ink = color(0)
    const paint = (edge) => (x, y) => {
      const rise = ease(y + f, 1.603, 2.019)
      const glint = bell((u - 0.71) / 0.4) * bell((y - 1.834 + f) / 0.11)
      return ink
        .copy(black)
        .lerp(blue, 0.38 + 0.58 * rise)
        .lerp(ash, 0.37 * rise + 0.229 * glint)
        .lerp(silver, clamp((edge + 0.66 * glint) * ease(y + f, 1.581, 1.852)))
        .multiplyScalar(0.951 + 0.271 * Math.cos(2.66 * i))
    }
    const edge = path.map(([x, y, z], k) => [
      x + 0.025 * u * ease(k, 1, 4) + f * Math.sin(0.86 * k),
      y + 0.024 * u * (1 - ease(k, 1, 4) - ease(k, 6, 8)),
      z + 0.023 * v + f * Math.sin(k),
    ])
    for (const strand of [
      m.curl(
        path,
        [0.031, 0.028, 0.024, 0.026, 0.026, 0.024, 0.021, 0.017, 0.013, 0.008, 0.0004],
        paint(0),
        36,
        6
      ),
      m.curl(
        edge,
        [0.001, 0.005, 0.006, 0.005, 0.004, 0.003, 0.0002],
        paint(i % 4 ? 0.151 : 0.76),
        36,
        4
      ),
    ]) {
      bind(strand, 10)
      const { position: p, joints: j } = strand.attributes
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k),
          y = p.getY(k)
        // Blend across the elbow by distance from the dock. Keep
        // the return curl on the last joint even as it turns down.
        const d = Math.hypot(x + 1.014, y - 1.563)
        if (y > 1.746) j.setXYZ(k, 27, 11, 255 * ease(y, 1.746, 1.892))
        else if (d > 0.238) j.setXYZ(k, 26, 27, 255 * ease(d, 0.238, 0.384))
        else j.setXYZ(k, 10, 26, 255 * ease(d, 0, 0.238))
      }
    }
  }
}

export function coal(m, beast) {
  m.shapes = m.shapes.filter((g) => {
    const j = g.attributes.joints,
      k = j.getX(0)
    if (k === 10 || (k === 2 && j.getY(0) === 4)) return false
    if (k >= 4 && k <= 9) head(g, k, beast)
    if (k >= 12) hoof(g)
    return true
  })
  hide(m)
  beast.eye -= drop
  mane(m, beast)
  tail(m)
  beast.voiceCue = [26.4, 21.78]
  beast.voice = ['huff', 8.4, 0.107, beast.voiceCue[0], 0.938]
  beast.voicePoint = [beast.reach + 0.454, beast.eye - 0.388, 0.039]
  beast.voiceJoint = 4
}

const turn = new Matrix4(),
  inverse = new Matrix4()
export function react(a, t) {
  const { b, id, phase, beast } = a
  const {
    eye,
    reach,
    voice,
    voicePoint,
    voiceCue: [period, at],
  } = beast
  const u = t % period
  const s = (u - at) * voice[4] * cueSpeed(id, Math.floor(t / period))
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const step = a.stride?.angle ?? (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = a.stride?.weight ?? a.gaitWeight ?? (a.pace ? 1 : 0)
  const beat = gait * Math.sin(step * 2 - 0.64)
  // The magpie clatters behind the rider at 20.12. One ear swivels
  // back before the other. The horse answers with a two-part snort.
  const listen = pulse(u, 20.22, 20.393, 20.98, 21.86)
  const look = pulse(u, 20.418, 20.937, 21.593, 22.32)
  const draw = pulse(s, -0.536, -0.176, -0.049, 0.189)
  const blow =
    0.56 * pulse(s, 0.103, 0.32, 0.41, 0.624) +
    pulse(s, 0.746, 1.013, 1.139, 1.471) +
    0.204 * pulse(s, 1.331, 1.44, 1.519, 1.63)
  pivot(
    turn,
    b[4],
    [reach - 0.123, eye - 0.049, 0],
    -0.036 * look,
    -0.026 * look,
    0.052 * draw - 0.088 * blow
  )
  turn.multiply(inverse.copy(b[4]).invert())
  for (const k of [4, 8, 9]) b[k].premultiply(turn)
  const [x, y, z] = voicePoint,
    flare = 0.029 * breath + 0.079 * draw + 0.154 * blow
  b[nose]
    .makeScale(1 + flare, 1 + 1.32 * flare, 1 + 0.78 * flare)
    .setPosition(-x * flare, -1.32 * y * flare, -0.78 * z * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.086, eye - 0.172, 0], 0, 0, -0.005 * breath - 0.026 * blow)
  pivot(
    b[fringe],
    b[4],
    [reach, eye + 0.166, 0],
    0.051 * beat,
    -0.115 * look,
    0.128 * beat + 0.108 * blow
  )
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (4.78 + d * 0.61), 1.317, 1.467, 1.52, 1.761)
    const swivel = drift(t, id, 73 + d, 2.162)
    const hear = d > 0 ? listen : 0.56 * look
    pivot(
      b[d > 0 ? 7 : 6],
      b[4],
      [reach - 0.104, eye + 0.11, 0.123 * d],
      d * (0.194 * flick + 0.198 * hear),
      -d * (0.576 * hear + 0.197 * swivel),
      0.19 * flick + 0.12 * swivel + 0.398 * hear - 0.097 * draw
    )
  }
  for (let i = 0; i < bones.length; i++) {
    const lag = 0.079 * i,
      wave = Math.sin((t - lag) * 3.47 + phase)
    const flick = pulse((t + phase - lag + 6.54) % 6.54, 1.314, 1.576, 2.021, 2.82)
    const swing = (0.031 + 0.073 * flick) * wave + 0.028 * gait * Math.sin(step - i * 0.41)
    const lift = 0.022 * gait * Math.sin(2 * step - 0.66 * i) + 0.013 * wave
    pivot(b[bones[i]], b[i ? bones[i - 1] : 1], hinges[i], 0.57 * swing, swing, lift)
  }
}
