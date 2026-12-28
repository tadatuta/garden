import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { clamp, color, fb, mix, TAU } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, tone } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const ash = color(0x495961),
  ink = color(0x192025),
  silver = color(0xa5b8b8),
  ivory = color(0xefeacb),
  horn = color(0x292624),
  lip = color(0x665453)
const setback = 0.123,
  spread = 0.068
const drop = 0.142,
  reachOut = 0.077
const nose = 24,
  fringe = 25,
  leftHip = 26,
  rightHip = 27

// The hindquarters are seen almost end-on. Carry the two gluteal planes
// down either side of the dock, leaving the bearing surface of the back alone.
function coat(m) {
  const g = m.shapes[0],
    { position: p, color: c, joints: j } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      d = Math.sign(z),
      w = Math.abs(z)
    const rear = 1 - ease(x, -0.94, -0.55)
    const hip = bell((w - 0.218 - 0.05 * (y - 1.3)) / 0.146) * bell((y - 1.337) / 0.304) * rear
    const thigh = bell((x + 0.767 - 0.21 * (y - 1.2)) / 0.202) * bell((y - 1.198) / 0.316)
    const fold = bell((x + 0.468 + 0.39 * (y - 1.22)) / 0.11) * bell((y - 1.235) / 0.238)
    const ham = bell((x + 0.976 + 0.12 * (y - 1)) / 0.094) * bell((y - 1.01) / 0.256)
    const hock = bell((y - 0.557) / 0.088) * ease(-x, 0.52, 0.83)
    const blade = bell((x - 0.626 + 0.471 * (y - 1.31)) / 0.127) * bell((y - 1.317) / 0.309)
    const free = 1 - ease(y, 1.15, 1.29)
    const side = ease(w, 0.061, 0.318)
    const neck = ease(y, 1.389, 2.135) * ease(x, 0.446, 0.934)
    const throat = bell((x - 1.145) / 0.103) * bell((y - 1.829) / 0.193)
    const tuck = bell((x + 0.183) / 0.234) * bell((y - 0.915) / 0.17)
    // The left hind is set out behind its fellow. Carry the change
    // through the whole shank so the hoof remains under the fetlock.
    const step = ease(-x, 0.18, 0.511) * ease(-z, 0.045, 0.139) * (1 - ease(y, 0.261, 1.115))
    p.setXYZ(
      i,
      x - setback * step + reachOut * neck - 0.039 * throat - 0.067 * hip - 0.031 * ham - 0.036 * hock,
      y - drop * neck + 0.04 * tuck * free,
      z -
        spread * step -
        z * 0.109 * neck +
        d * (side * (0.033 * thigh - 0.029 * fold + 0.024 * blade) * free + 0.014 * hip + 0.009 * hock)
    )
    // Contract the upper haunch independently of the hip rotation. Keep
    // the existing two weights wherever the leg has started to hinge.
    if (j.getX(i) === 1 && j.getZ(i) === 0 && hip > 0.003)
      j.setXYZ(i, 1, d < 0 ? leftHip : rightHip, Math.round(255 * hip))
    const grain = fb(22 * z - 3 * y + 8 * x, 7 * y - 4 * x)
    const glint = rear * bell((w - 0.21 + 0.27 * (1.53 - y)) / 0.091) * bell((y - 1.546) / 0.124)
    const tendon = bell((w - 0.206) / 0.047) * ease(-x, 0.59, 0.886) * bell((y - 0.728) / 0.262)
    const shadow = 1 - ease(y + 0.02 * grain, 0.328, 0.754)
    dye
      .copy(ash)
      .lerp(
        ink,
        clamp(
          0.84 * shadow +
            0.446 * fold +
            0.315 * throat +
            0.38 * rear * bell(z / 0.128) +
            0.261 * ease(-x, 0.33, 0.93) * side
        )
      )
      .lerp(
        silver,
        clamp(
          0.369 * hip +
            0.42 * glint +
            0.164 * blade +
            0.17 * thigh * side +
            0.481 * hock +
            0.552 * tendon +
            0.172 * tuck +
            0.099 * neck
        )
      )
      .lerp(ivory, 0.216 * glint + 0.203 * hock * bell((w - 0.198) / 0.041))
      .multiplyScalar(1 + 0.115 * grain)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  // Short broken strokes at the turn of the thigh and the heel. Lay
  // them along the tangent and inherit the skin weights at their centres.
  const n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      nx = n.getX(i)
    if (x > -0.74 || nx > -0.55 || y < 0.48 || y > 1.682 || random(i, 256) > 0.612) continue
    const dy = 0.018 + 0.028 * random(i, 21),
      dz = (y > 1 ? -0.25 : 0.17) * dy * Math.sign(z)
    const dx = -(dy * n.getY(i) + dz * n.getZ(i)) / nx
    dye.fromBufferAttribute(c, i).lerp(i % 5 ? silver : ink, 0.29 + 0.27 * random(i, 41))
    const mark = m.curl(
      [
        [x + dx + 0.007, y + dy, z + dz],
        [x - 0.001, y, z],
        [x - dx + 0.007, y - dy, z - dz],
      ],
      [0.0003, 0.0027, 0.0002],
      () => dye,
      5,
      4
    )
    bind(mark, j.getX(i), j.getY(i), j.getZ(i) / 255)
  }
}

function foot(g) {
  const { position: p, color: c } = g.attributes
  const hoof = p.getY(0) < 0.03,
    dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      z = p.getZ(i)
    if (z < 0 && p.getX(i) < 0) p.setXYZ(i, p.getX(i) - setback, y, z - spread)
    const shine = bell((Math.abs(z) - 0.224) / 0.03) * bell((y - 0.063) / 0.039)
    dye
      .copy(ink)
      .lerp(horn, hoof ? 0.68 : 0.14)
      .lerp(silver, hoof ? 0.47 * shine : 0.105)
      .multiplyScalar(0.975 + 0.144 * Math.cos(131 * z + 36 * y + 57 * p.getX(i)))
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
}

// A narrow white lock fans into individual lights. It dies out
// above the hocks, leaving the black ends of the switch visible.
function tail(m) {
  const start = m.shapes.length
  for (let i = 0; i < 24; i++) {
    const angle = (i * TAU) / 24,
      u = Math.cos(angle),
      v = Math.sin(angle)
    const end = 0.079 * Math.sin(1.68 * i) + 0.041 * Math.sin(3.82 * i)
    const wave = 0.016 * Math.sin(4.09 * i)
    const path = [
      [-0.918, 1.543, 0.037 * v],
      [-1.079 + 0.029 * u, 1.553 - 0.033 * u, 0.057 * v],
      [-1.191 + 0.051 * u, 1.397, -0.016 + 0.065 * v],
      [-1.212 + 0.067 * u, 1.163, -0.033 + 0.063 * v],
      [-1.237 + 0.064 * u, 0.919, -0.013 + 0.063 * v],
      [-1.278 + 0.053 * u, 0.708 + end * 0.38, -0.037 + 0.061 * v],
      [-1.31 + 0.043 * u + wave, 0.542 + end * 0.69, -0.069 + 0.051 * v + wave],
      [-1.335 + 0.049 * u + 2 * wave, 0.411 + end, -0.059 + 0.052 * v + wave],
    ]
    const white = bell((angle - 2.88) / 0.89)
    const shade = ink.clone().multiplyScalar(0.947 + 0.233 * Math.cos(i * 2.317))
    m.curl(
      path,
      [0.021, 0.032, 0.032, 0.027, 0.024, 0.019, 0.012, 0.0005],
      (x, y) => {
        const light = ease(y, 0.787 + 3 * wave, 1.315) * (0.59 + 0.41 * bell((y - 1.35) / 0.15))
        return shade
          .clone()
          .lerp(silver, light * 0.37)
          .lerp(ivory, light * white * (i % 3 ? 0.95 : 0.59))
      },
      32,
      6
    )
    const flyaway = path.map(([x, y, z], k) => [
      x + 0.028 * u,
      y - (0.037 * k) / 7,
      z + 0.028 * v + wave * Math.sin(k),
    ])
    m.curl(
      flyaway,
      [0.001, 0.008, 0.007, 0.004, 0.003, 0.001, 0.0002],
      (x, y) =>
        shade
          .clone()
          .lerp(i % 4 ? ivory : silver, ease(y, 0.768 + 3 * wave, 1.287) * (0.114 + 0.882 * white)),
      29,
      4
    )
  }
  for (const g of m.shapes.slice(start)) bind(g, 10, 11, (x, y) => 1 - ease(y, 0.738, 1.409))
}

function mane(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const weight = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 43; i++) {
    const t = i / 42,
      row = 12.7 + 4.25 * t,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1),
      y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const d = i % 5 ? -1 : 1,
      w = d * (0.302 - 0.153 * t),
      wave = 0.037 * Math.sin(2.37 * i)
    const fall = (d < 0 ? 0.29 : 0.166) + wave
    const lock = m.curl(
      [
        [x + 0.027, y - 0.049, 0],
        [x - 0.032, y + 0.036 + wave * 0.43, w * 0.23],
        [x - 0.078, y + 0.03, w * 0.62],
        [x - 0.076 + wave, y - 0.064, w * 0.975],
        [x - 0.059 + wave, y - 0.7 * fall, w * 1.12],
        [x - 0.137 + wave, y - fall, w * 1.146],
      ],
      [0.016, 0.032, 0.037, 0.026, 0.017, 0.0004],
      tone(i % 6 ? 0x212934 : 0x62747d, 1 + 0.22 * Math.sin(i * 1.61)),
      18,
      6
    )
    bind(lock, 2, 3, mix(weight(k), weight(k + 24), row % 1))
  }
  const start = m.shapes.length
  for (let i = -8; i <= 8; i++) {
    const u = i / 8,
      wave = 0.012 * Math.sin(1.72 * i)
    const lock = m.curl(
      [
        [-0.11, 0.104, 0.04 * u],
        [-0.045, 0.193 + wave, 0.06 * u],
        [0.051, 0.201 + wave, 0.082 * u],
        [0.145, 0.143, 0.062 * u - 0.031],
        [0.208 + wave, 0.081 + 0.034 * u, 0.053 * u - 0.061],
        [0.26 + wave, 0.027 + 0.03 * u, 0.045 * u - 0.048],
      ],
      [0.013, 0.024, 0.021, 0.016, 0.008, 0.0004],
      tone(i % 5 ? 0x232c32 : 0x899da2, 1 + 0.192 * u),
      15,
      5
    )
    bind(lock, 4, fringe, (x) => ease(x, 0.03, 0.219))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, -0.086, 0])
}

function face(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0),
    skull = joint === 4 && p.count > 1000
  g.translate(-beast.reach, -beast.eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const tip = clamp((y - 0.084) / 0.268)
      p.setXYZ(i, x + (joint === 6 ? 0.174 : 0.116) * tip, y - 0.043 * tip, z * (1 - 0.184 * tip))
      dye.lerp(ash, 0.271).lerp(ink, ease(tip, 0.571, 0.989))
    } else {
      const bridge = ease(x, 0.154, 0.593)
      const ridge = bell((x - 0.322) / 0.144) * ease(y + 0.51 * x, 0.017, 0.11)
      const cheek = bell((x - 0.026) / 0.133) * bell((y + 0.158) / 0.104)
      const dx = x - 0.543,
        dy = y + 0.27
      const pad = bell(dx / 0.097) * bell(dy / 0.089)
      const side = ease(Math.abs(z), 0.035, 0.079)
      p.setXYZ(
        i,
        x - 0.094 * bridge,
        y - 0.139 * bridge + 0.02 * ridge,
        z * (0.894 + 0.071 * cheek - 0.057 * bridge + 0.122 * pad)
      )
      if (joint === 4 && x > 0.293) j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.566 * side * pad)))
      if (skull || joint === 5) {
        const orbit = bell((x - 0.102) / 0.124) * bell((y + 0.013) / 0.067)
        const arch = bell((x - 0.076) / 0.126) * bell((y - 0.079 + 0.99 * (x - 0.067) ** 2) / 0.037)
        const hole = bell((0.65 * dx - 0.76 * dy) / 0.056) * bell((0.76 * dx + 0.65 * dy) / 0.033)
        const grain = fb(28 * x + 18 * z, 42 * y)
        dye
          .copy(ash)
          .lerp(silver, 0.294 * cheek + 0.31 * arch + 0.382 * ridge * bell(z / 0.068))
          .lerp(ink, clamp(0.69 * orbit + 0.738 * bridge))
          .lerp(lip, 0.652 * ease(x - 0.456 * y + 0.023 * grain, 0.647, 0.828))
          .lerp(ink, clamp(1.73 * hole * side))
          .multiplyScalar(1 + 0.093 * grain)
      } else if (joint === 4 && y > 0.04) dye.lerp(silver, 0.551)
      else if (joint === 4 && x > 0.41 && y > -0.245) dye.lerp(silver, 0.366)
      else if ((joint === 8 || joint === 9) && dye.b > dye.r) dye.lerp(silver, 0.34)
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(beast.reach + reachOut, beast.eye - drop, 0)
}

export function blueHorse(m, beast) {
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
  beast.reach += reachOut
  mane(m, beast)
  tail(m)
  beast.voice = ['huff', 8.7, 0.114, 28.6, 0.942]
  beast.voiceCue = [beast.voice[3], 4.57]
  beast.voicePoint = [beast.reach + 0.452, beast.eye - 0.404, 0.039]
  beast.voiceJoint = 4
}

export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    eye,
    reach,
    voice,
    voiceCue: [period, cue],
  } = beast
  const now = t % period
  const s = (now - cue) * voice[4] * cueSpeed(id, Math.floor(t / period))
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const puff =
    0.48 * pulse(s, 0.105, 0.321, 0.413, 0.602) +
    pulse(s, 0.828, 1.066, 1.152, 1.461) +
    0.28 * pulse(s, 1.24, 1.45, 1.513, 1.63)
  const inhale = pulse(s, -0.584, -0.2, 0.051, 0.274)
  const flare = 0.031 * breath + 0.064 * inhale + 0.129 * puff
  const [x, y, z] = beast.voicePoint
  b[nose]
    .makeScale(1 + flare, 1 + 1.373 * flare, 1 + flare)
    .setPosition(-x * flare, -y * 1.373 * flare, -z * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.081, eye - 0.17, 0], 0, 0, -0.008 * breath - 0.028 * puff)
  const gait = a.gaitWeight ?? (a.pace ? 1 : 0)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase,
    beat = gait * Math.sin(2 * step - 0.82)
  pivot(b[fringe], b[4], [reach, eye + 0.173, 0], 0.037 * beat, 0.081 * puff, 0.12 * beat + 0.067 * puff)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (5.87 + 0.62 * d), 2.87, 2.981, 3.09, 3.391)
    const listen = d > 0 ? pulse(now, 6.32, 6.514, 6.898, 7.362) : 0
    const turn = drift(t, id, 47 + d, 2.31)
    pivot(
      b[d > 0 ? 7 : 6],
      b[4],
      [reach - 0.092, eye + 0.099, 0.128 * d],
      d * (0.284 * flick - 0.127 * inhale + 0.084 * turn) + 0.223 * listen,
      0.311 * turn - 0.718 * listen,
      0.273 * flick + 0.089 * puff + 0.138 * listen
    )
  }
  for (const { i, d, hind } of beast.feet) {
    const f = (((step / TAU + (hind === d > 0 ? 0.5 : 0)) % 1) + 1) % 1
    const load = pulse(f, 0.001, 0.099, 0.287, 0.515) * gait
    b[i + 1].elements[13] -= 0.022 * load
    b[i + 1].elements[12] -= 0.012 * load
    if (hind)
      pivot(
        b[d < 0 ? leftHip : rightHip],
        b[1],
        [-0.79, 1.337, 0.21 * d],
        0,
        0,
        0,
        -0.019 * load,
        0.013 * load,
        0.023 * d * load
      )
  }
  // The switch hangs close to the croup. The tips lag behind the dock.
  const swish = pulse((t + phase) % 7.018, 1.1, 1.512, 2.71, 4.23)
  const wave = (0.039 + 0.217 * swish) * Math.sin(3.337 * t + phase)
  pivot(b[10], b[1], [-0.956, 1.519, 0], 0.032 * gait * Math.sin(step), 0.179 * wave, 0.032 * beat)
  pivot(b[11], b[10], [-1.225, 1.127, -0.024], wave, 0.14 * wave, 0.065 * swish + 0.031 * beat)
}
