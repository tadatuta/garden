import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, fb, mix, TAU } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, tone } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const fawn = color(0xc7ae7d),
  grey = color(0xa39b82),
  cream = color(0xf5ebc8),
  straw = color(0xdecda0),
  umber = color(0x735133),
  horn = color(0x40332a)
const drop = 0.122,
  advance = 0.044,
  nostril = 24,
  forelock = 25,
  nearHip = 26,
  farHip = 27

// Between the white tail and the chestnut rump the coat changes from
// warm ochre at the spine to a broad grey half-tone and a pale hind edge.
function coat(m) {
  const g = m.shapes[0]
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      w = Math.abs(z),
      d = Math.sign(z)
    const rear = ease(-x, 0.576, 0.971)
    const round = rear * bell((w - 0.217 + 0.113 * (1.24 - y)) / 0.161) * bell((y - 1.259) / 0.33)
    const cleft = rear * bell(w / 0.092) * bell((y - 1.164) / 0.264)
    const thigh = bell((x + 0.764 - 0.262 * (y - 1.171)) / 0.207) * bell((y - 1.17) / 0.347)
    const fold = bell((x + 0.461 + 0.379 * (y - 1.149)) / 0.086) * bell((y - 1.128) / 0.24)
    const hock = bell((y - 0.552) / 0.084) * rear
    const blade = bell((x - 0.605 + 0.46 * (y - 1.33)) / 0.16) * bell((y - 1.339) / 0.331)
    const neck = ease(x, 0.5, 0.931) * ease(y, 1.49, 2.145)
    const free = 1 - ease(y, 1.063, 1.29)
    const haunch = free * round
    // Retain the entire saddle surface, including both thigh contacts.
    p.setXYZ(
      i,
      x + advance * neck + free * (0.033 * cleft - 0.056 * round - 0.024 * hock),
      y - drop * neck,
      z * (1 - 0.127 * neck) +
        d * free * ease(w, 0.101, 0.312) * (0.043 * thigh - 0.021 * fold + 0.018 * blade)
    )
    if (j.getX(i) === 1 && j.getZ(i) === 0 && haunch > 0.008)
      j.setXYZ(i, 1, d < 0 ? nearHip : farHip, Math.round(255 * haunch))
    const grain = fb(19 * x + 25 * z - 7 * y, 10 * y - 4 * x)
    const lower = 1 - ease(y + 0.049 * grain, 0.156, 0.961)
    const band = bell((w - 0.191 + 0.077 * (1.18 - y)) / 0.067) * rear * bell((y - 1.38) / 0.264)
    const tendon = bell((w - 0.227) / 0.027) * bell((y - 0.456) / 0.234) * rear
    const dappling = Math.cos(55 * z - 9 * y + 2.1 * Math.sin(7 * x)) * Math.sin(51 * y + 11 * x)
    dye
      .copy(fawn)
      .lerp(grey, clamp(0.25 + 0.46 * ease(-z, 0.045, 0.369) + 0.311 * neck + 0.42 * thigh))
      .lerp(umber, clamp(0.37 * fold + 0.6 * cleft + 0.49 * lower + 0.39 * ease(y, 1.419, 1.731)))
      .lerp(straw, clamp(0.49 * round + 0.31 * thigh + 0.233 * blade + 0.13 * neck + 0.327 * hock))
      .lerp(cream, 0.539 * band + 0.413 * tendon)
      .lerp(horn, 0.54 * (1 - ease(y, 0.12, 0.368)))
      .multiplyScalar(1 + 0.084 * grain + 0.034 * dappling)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  // Close the small opening behind the dock, including its subdivided edges.
  const index = Array.from(g.index.array),
    rim = []
  for (let i = 0; i < index.length; i += 12) {
    const a = index[i]
    if (a < 24 && index[i + 3] === (a + 1) % 24) rim.push(a, index[i + 1])
  }
  for (let i = 2; i < rim.length; i++) index.push(rim[0], rim[i], rim[i - 1])
  g.setIndex(index)
  g.computeVertexNormals()
  // Tangent strokes fan away from the root of the tail, then converge
  // with the run of the muscles on the inside of the hocks.
  const n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      nx = n.getX(i)
    if (x > -0.714 || nx > -0.49 || y < 0.49 || y > 1.588 || random(i, 12) > (m.world.cpu ? 0.35 : 0.68))
      continue
    const dy = 0.014 + 0.022 * random(i, 21),
      dz = dy * Math.sign(z) * (0.27 - 0.68 * ease(y, 0.87, 1.41))
    const dx = -(dy * n.getY(i) + dz * n.getZ(i)) / nx
    dye.fromBufferAttribute(c, i).lerp(i % 4 ? cream : umber, 0.22 + 0.27 * random(i, 44))
    const hair = m.curl(
      [
        [x + dx + 0.006, y + dy, z + dz],
        [x - 0.001, y, z],
        [x - dx + 0.005, y - dy, z - dz],
      ],
      [0.0002, 0.0023, 0.0002],
      () => dye,
      4,
      4
    )
    bind(hair, j.getX(i), j.getY(i), j.getZ(i) / 255)
  }
}

function foot(g) {
  const { position: p, color: c } = g.attributes
  const hoof = p.getY(0) < 0.03,
    dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const grain = Math.sin(119 * (x + 0.34 * y) + 89 * z)
    if (hoof) {
      const shine = bell((Math.abs(z) - 0.317) / 0.019) * bell((y - 0.068) / 0.04)
      const wall = ease(y, 0.005, 0.042)
      dye
        .copy(horn)
        .lerp(grey, wall * (0.071 + 1.52 * y + 0.068 * grain))
        .lerp(straw, 0.395 * shine)
        .multiplyScalar(0.638 + 0.362 * wall)
    } else dye.copy(horn).lerp(fawn, 0.196 + 0.235 * ease(y, 0.11, 0.178) + 0.114 * grain)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
}

// The head is covered in the panel. Carry the grey of the flanks over
// the cheek and the lighter hair of the tail up to the forelock.
function face(g, joint, { reach, eye }) {
  const { position: p, color: c, joints: j } = g.attributes
  const skull = joint === 4 && p.count > 1000,
    dye = color(0)
  g.translate(-reach, -eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const tip = ease(y, 0.075, 0.345)
      p.setXYZ(i, x + tip * (joint === 6 ? 0.152 : 0.117), y - 0.045 * tip, z * (1 - 0.141 * tip))
      dye.lerp(straw, 0.25).lerp(umber, 0.81 * ease(tip, 0.578, 1))
    } else {
      const bridge = ease(x, 0.15, 0.593)
      const cheek = bell((x - 0.021) / 0.14) * bell((y + 0.161) / 0.116)
      const arch = bell((x - 0.319) / 0.11) * ease(y + 0.57 * x, -0.012, 0.113)
      const dx = x - 0.543,
        dy = y + 0.27
      const rim = bell(dx / 0.094) * bell(dy / 0.092) * ease(Math.abs(z), 0.024, 0.087)
      p.setXYZ(
        i,
        x - 0.067 * bridge,
        y - 0.105 * bridge + 0.015 * arch,
        z * (0.887 + 0.084 * cheek - 0.042 * bridge + 0.122 * rim)
      )
      if (joint === 4) j.setXYZ(i, 4, nostril, Math.round(255 * clamp(1.6 * rim)))
      if (skull || joint === 5) {
        const orbit = bell((x - 0.1) / 0.124) * bell(y / 0.079)
        const hole = bell((0.65 * dx - 0.76 * dy) / 0.063) * bell((0.76 * dx + 0.65 * dy) / 0.036)
        const nose = ease(x - 0.38 * y + 0.011 * Math.sin(61 * z + 31 * x), 0.486, 0.683)
        dye
          .lerp(grey, 0.54)
          .lerp(straw, 0.471 * cheek + 0.57 * arch)
          .lerp(umber, 0.703 * orbit)
          .lerp(horn, 0.639 * nose)
          .lerp(cream, 0.31 * bell(z / 0.05) * arch)
          .multiplyScalar(1 - 0.81 * hole + 0.042 * Math.cos(106 * y - 26 * z))
      } else if (joint === 4 && x < 0.205 && Math.abs(y) < 0.085 && p.count > 30) {
        const outer = ease(Math.abs(x - 0.103) + 0.62 * Math.abs(y), 0.056, 0.129)
        dye.lerp(grey, 0.28 + 0.542 * outer)
      } else if (joint === 4 && y > 0.038) dye.lerp(straw, 0.63)
      else if (joint >= 8 && dye.r > 0.32 && dye.r < 0.48) dye.lerp(umber, 0.33)
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(reach + advance, eye - drop, 0)
}

function mane(m, { reach, eye }) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const weight = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 55; i++) {
    const u = i / 54,
      row = 12.91 + 4.07 * u,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1),
      y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const z = (i % 2 ? -1 : 1) * (0.257 - 0.129 * u),
      wave = 0.021 * Math.sin(i * 3.86)
    const path = [
      [x + 0.033, y - 0.046, 0],
      [x - 0.017, y + 0.029 + wave, 0.24 * z],
      [x - 0.05, y + 0.023, 0.67 * z],
      [x - 0.081 + wave, y - 0.043, 0.94 * z],
      [x - 0.084 + wave, y - 0.121, 1.122 * z],
      [x - 0.142, y - 0.21 + 2 * wave, 1.183 * z],
    ]
    const lock = m.curl(
      path,
      [0.021, 0.033, 0.029, 0.021, 0.015, 0.0003],
      tone(i % 5 ? 0xd2b884 : 0xf7edc3, 0.959 + 0.142 * Math.cos(i * 2.041)),
      14,
      6
    )
    const w = mix(weight(k), weight(k + 24), row % 1)
    bind(lock, 2, 3, w)
    if (i % 3 === 0) {
      const edge = path.map(([x, y, v], k) => [
        x - 0.017 + wave * Math.sin(k),
        y - 0.006 * k,
        v + 0.018 * Math.sign(z),
      ])
      bind(m.curl(edge, [0.002, 0.008, 0.007, 0.005, 0.003, 0.0003], 0xf5e5b8, 15, 4), 2, 3, w)
    }
  }
  const start = m.shapes.length
  for (let i = -7; i <= 7; i++) {
    const z = 0.0085 * i,
      wave = 0.015 * Math.sin(i * 2.018)
    const lock = m.curl(
      [
        [-0.109, 0.093, z],
        [-0.037, 0.183 + wave, z],
        [0.076, 0.193 + wave, 1.23 * z],
        [0.156, 0.135, 1.14 * z - 0.021],
        [0.212, 0.085, z - 0.047],
        [0.248 + wave, 0.031 + z * 0.704, z - 0.059],
      ],
      [0.015, 0.027, 0.026, 0.018, 0.012, 0.0005],
      tone(i % 4 ? 0xe0c998 : 0xfcf0c9, 0.987 + 0.14 * Math.sin(i * 1.46)),
      15,
      5
    )
    bind(lock, 4, forelock, (x) => ease(x, 0.017, 0.203))
  }
  placeParts(m, start, [reach, eye, 0], [0, -0.086, 0])
}

// The brush turns slightly back towards the legs just before its ends
// separate. Each lock follows the same six hinges, including its fine edge.
const hinges = [
  [-0.991, 1.531, 0],
  [-1.148, 1.392, 0.008],
  [-1.192, 1.222, 0.015],
  [-1.205, 1.029, 0.012],
  [-1.202, 0.861, -0.001],
  [-1.219, 0.711, -0.012],
]
const bones = [10, 28, 29, 30, 31, 11]
function tail(m) {
  const start = m.shapes.length
  for (let i = 0; i < 24; i++) {
    const angle = (TAU * i) / 24,
      u = Math.cos(angle),
      v = Math.sin(angle)
    const wave = 0.011 * Math.sin(4.13 * i),
      end = 0.037 * Math.cos(i * 1.3) + 0.045 * Math.sin(2.23 * i)
    const path = [
      [-0.953, 1.526, 0.032 * v],
      [-1.092 + 0.037 * u, 1.503 - 0.031 * u, 0.054 * v],
      [-1.154 + 0.048 * u, 1.393, 0.008 + 0.055 * v],
      [-1.192 + 0.05 * u, 1.222, 0.015 + 0.052 * v],
      [-1.205 + 0.045 * u, 1.029, 0.012 + 0.046 * v],
      [-1.202 + 0.052 * u, 0.861, 0.056 * v + wave],
      [-1.219 + 0.07 * u, 0.711 + end * 0.21, -0.012 + 0.069 * v + wave],
      [-1.247 + 0.074 * u + wave, 0.59 + end * 0.58, -0.015 + 0.073 * v + wave],
      [-1.261 + 0.071 * u + 2 * wave, 0.506 + end, -0.009 + 0.075 * v + 2 * wave],
    ]
    const light = bell((angle - 3.47) / 0.997),
      dye = color(0)
    const paint = (edge) => (x, y) => {
      const fade = ease(y, 0.471 + 3 * wave, 0.981 + 3 * wave)
      return dye
        .copy(umber)
        .lerp(fawn, fade * (0.78 + 0.11 * u))
        .lerp(cream, fade * (0.081 + 0.667 * light + edge))
        .multiplyScalar(0.934 + 0.106 * Math.sin(i * 3.78) + 0.105 * edge)
    }
    m.curl(path, [0.019, 0.028, 0.026, 0.023, 0.022, 0.024, 0.019, 0.012, 0.0004], paint(0), 32, 6)
    const edge = path.map(([x, y, z], k) => [
      x + 0.026 * u,
      y - 0.004 * k,
      z + 0.026 * v + wave * Math.sin(k),
    ])
    m.curl(edge, [0.002, 0.007, 0.006, 0.004, 0.004, 0.003, 0.002, 0.0002], paint(0.246), 27, 4)
  }
  for (const g of m.shapes.slice(start)) {
    bind(g, 1)
    const { position: p, joints: j } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      let k = 0
      while (k < bones.length - 2 && y < hinges[k + 1][1]) k++
      const f = clamp((hinges[k][1] - y) / (hinges[k][1] - hinges[k + 1][1]))
      j.setXYZ(i, bones[k], bones[k + 1], Math.round(f * 255))
    }
  }
}

export function honey(m, beast) {
  m.shapes = m.shapes.filter((g) => {
    const j = g.attributes.joints,
      joint = j.getX(0)
    if (joint === 10 || (joint === 2 && j.getY(0) === 4)) return false
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint >= 12) foot(g)
    return true
  })
  coat(m)
  beast.eye -= drop
  beast.reach += advance
  mane(m, beast)
  tail(m)
  beast.voiceCue = [26.4, 10.48]
  beast.voice = ['whinny', 8.4, 0.108, beast.voiceCue[0], 0.967]
  beast.voicePoint = [beast.reach + 0.474, beast.eye - 0.372, 0.041]
  beast.voiceJoint = 4
}

const turn = new Matrix4(),
  inverse = new Matrix4()
export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    eye,
    reach,
    voice,
    voicePoint,
    voiceCue: [period, cue],
  } = beast
  const now = t % period
  const s = (now - cue) * voice[4] * cueSpeed(id, Math.floor(t / period))
  const env = cuts.whinny[2],
    f = 20 * s,
    k = Math.floor(f)
  const note = mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  // Ear first, then the poll, following the white animal's breath at 7.74.
  const listen = pulse(now, 7.84, 8.081, 9.137, 9.927)
  const look = pulse(now, 8.12, 8.927, 9.717, 10.913)
  const draw = pulse(s, -0.584, -0.137, 0.027, 0.289)
  const call = pulse(s, -0.19, 0.352, 0.759, 2.164)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const step = a.stride?.angle ?? (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = a.stride?.weight ?? a.gaitWeight ?? (a.pace ? 1 : 0)
  const beat = gait * Math.sin(2 * step - 0.67)
  pivot(
    turn,
    b[4],
    [reach - 0.123, eye - 0.043, 0],
    0.043 * look,
    0.106 * look,
    0.157 * call - 0.061 * draw + 0.016 * beat
  )
  turn.multiply(inverse.copy(b[4]).invert())
  for (const j of [4, 8, 9]) b[j].premultiply(turn)
  const [x, y, z] = voicePoint
  const flare = 0.033 * breath + 0.085 * draw + 0.102 * note
  b[nostril]
    .makeScale(1 + flare, 1 + 1.39 * flare, 1 + 0.91 * flare)
    .setPosition(-x * flare, -y * 1.39 * flare, -z * 0.91 * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.082, eye - 0.179, 0], 0, 0, -0.007 * breath - 0.031 * call - 0.135 * note)
  pivot(
    b[forelock],
    b[4],
    [reach, eye + 0.159, 0],
    0.068 * beat,
    0.117 * look,
    0.156 * beat - 0.146 * call
  )
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (5.32 + 0.763 * d), 1.023, 1.168, 1.222, 1.488)
    const tilt = drift(t, id, 67 + d, 2.147, 0.277)
    const hear = d < 0 ? listen : 0.37 * look
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.097, eye + 0.108, d * 0.123],
      d * (0.242 * flick + 0.27 * hear + 0.069 * tilt),
      0.46 * hear + 0.218 * tilt,
      0.097 * tilt + 0.17 * hear + 0.226 * flick - 0.184 * draw
    )
  }

  // Contract the near and far thigh in turn. Let the fetlock yield at
  // touchdown while the hoof retains the inclination of the ground.
  for (const { i, hind, d } of beast.feet) {
    const at = (step / TAU + (hind === d > 0 ? 0.5 : 0) + 8) % 1
    const load = gait * pulse(at, 0, 0.086, 0.268, 0.512)
    b[i + 1].elements[13] -= 0.017 * load
    b[i + 1].elements[12] -= (hind ? 0.018 : 0.009) * load
    if (hind)
      pivot(
        b[d < 0 ? nearHip : farHip],
        b[1],
        [-0.94, 1.082, 0.214 * d],
        0,
        0,
        0,
        -0.027 * load,
        0.019 * load,
        0.023 * d * load
      )
  }

  // Propagate the lateral flick down the hair more slowly than the
  // vertical pulse of a step. The dock shares the rise of the back.
  for (let i = 0; i < bones.length; i++) {
    const delay = 0.061 * i
    const swish = pulse((t + phase - delay + 6.91) % 6.91, 1.218, 1.62, 2.315, 3.032)
    const wave = Math.sin((t - delay) * 4.13 + phase)
    const roll = 0.018 * gait * Math.sin(step - i * 0.431) + (0.006 + 0.043 * swish) * wave
    const lift = 0.012 * gait * Math.sin(2 * step - 0.61 * i) - 0.028 * swish
    pivot(b[bones[i]], b[i ? bones[i - 1] : 1], hinges[i], roll, 0.11 * roll, lift)
  }
}
