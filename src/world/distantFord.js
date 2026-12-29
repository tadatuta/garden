// The crosses of white in the moat, below the bridge at the burning city.
// Museum image 39137 x 22279, crop (30550,4670)–(33390,5480). The crown
// of the painted arch is at x=1889 in the crop. The model arch is at
// u=1518. Unfold the two ranks in depth in front of its stone facing.
import { InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { color, clamp, TAU } from '../paint.js'
import { Model } from './art.js'
import { miniatureTorso } from './miniatures.js'
import { riverFace } from './riverFaces.js'
import { assign, bind, attach, pivot, pulse } from './rig.js'
import { blend, join, placeParts, sweep, tone } from './sculpt.js'
import { cueCycle, cueOffset, crossedCue, cueSpeed } from './events.js'
import { rippleFragment } from './ripples.js'
import { cuts } from '../foley.js'

const { sin, cos } = Math
const period = 21.8
const vec = (p) => new Vector3(...p)
const add = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z]
const station = (a, b, t, w, d = w) => [...blend(a, b, t), w, d]

// From left to right. The two pale shins are a single inverted figure.
// Only a back, a knee or the crowns of the heads break the nearer water.
// key, name, u, v, scale, yaw, pose, pitch of spine, hip height, beat,
// complexion, hair, voice, pitch of take
const ranks = [
  [
    'wrist',
    'Ладонь у тёмного колеса',
    1448,
    236.7,
    0.64,
    -0.61,
    'flail',
    1.32,
    -0.181,
    16.35,
    0xb08061,
    0x342422,
    'brush',
    1.44,
  ],
  [
    'shadow',
    'Серая голова у камня',
    1463,
    236.95,
    0.64,
    -0.32,
    'reach',
    1.02,
    -0.221,
    13.34,
    0x967860,
    0x201c19,
    'sigh',
    0.93,
  ],
  [
    'cry',
    'Раскинутые руки под мостом',
    1477,
    236.62,
    0.64,
    0.32,
    'reach',
    0.854,
    -0.216,
    2.84,
    0xe4ac76,
    0x513022,
    'groan',
    1.235,
  ],
  [
    'knee',
    'Согнутое колено в течении',
    1479,
    250.9,
    0.689,
    -1.27,
    'float',
    -1.58,
    -0.077,
    17.18,
    0xf0cf9f,
    0x30211b,
    'huff',
    0.955,
  ],
  [
    'heels',
    'Две ступни в свете пожара',
    1497.5,
    237.93,
    0.64,
    0.948,
    'heels',
    -2.38,
    0.062,
    4.39,
    0xf5cd8d,
    0x352020,
    'brush',
    1.18,
  ],
  [
    'hair',
    'Тёмный затылок над водой',
    1500.5,
    252,
    0.68,
    -1.33,
    'drift',
    1.562,
    -0.037,
    9.1,
    0xaf8664,
    0x261c18,
    'sigh',
    0.97,
  ],
  [
    'stroke',
    'Светлое плечо перед аркой',
    1511,
    236.8,
    0.653,
    1.46,
    'crawl',
    1.39,
    -0.058,
    6.09,
    0xeacc9e,
    0x2a201e,
    'sigh',
    1.13,
  ],
  [
    'chin',
    'Вдох у ближнего берега',
    1527,
    251,
    0.682,
    1.06,
    'float',
    -1.41,
    -0.143,
    12.02,
    0xebbc8a,
    0x3a201a,
    'huff',
    1.126,
  ],
  [
    'rock',
    'У правого устоя',
    1529,
    236.75,
    0.64,
    -0.48,
    'reach',
    0.961,
    -0.193,
    19.4,
    0xb0734a,
    0x31211d,
    'groan',
    0.87,
  ],
  [
    'wake',
    'Уходящий под воду',
    1552,
    261,
    0.67,
    -1.91,
    'crawl',
    1.405,
    -0.076,
    8.41,
    0xc9966a,
    0x2a1917,
    'huff',
    1.06,
  ],
]

function sculpture(w, data, index) {
  const [key, name, u, v, size, yaw, pose, pitch, base, at, skin, hair, voice, rate] = data
  const inverted = pose === 'heels',
    reaching = pose === 'reach' || pose === 'flail'
  const floating = pose === 'float',
    crawl = pose === 'crawl',
    silent = voice === 'brush'
  const m = new Model(w, u, v, name)
  const n = w.cpu ? 9 : 14
  const dye = color(skin),
    clay = color(0x64372a),
    light = color(0xffddb1)
  const flesh = (x, y, z) =>
    dye
      .clone()
      .lerp(clay, clamp(0.146 - y * 0.28 + 0.062 * sin(x * 15 + z * 16 + y * 9)))
      .lerp(light, clamp(0.05 + 0.23 * y - 0.08 * x))
  const hip = [0, 0, 0],
    axis = [0, -sin(pitch), cos(pitch)]
  const neck = [0, 0.593 * cos(pitch), 0.593 * sin(pitch)]
  const headAngle = inverted ? pitch : pitch * (reaching ? 0.31 : 0.72)
  const crown = add(neck, 0.017 * sin(index), 0.173 * cos(headAngle), 0.173 * sin(headAngle))
  const widths = [
    [-0.19, 0.005, 0.005],
    [-0.13, 0.122, 0.095],
    [-0.038, 0.156, 0.126],
    [0.044, 0.161, 0.127],
    [0.18, 0.139, 0.114],
    [0.33, 0.124, 0.101],
    [0.49, 0.14, 0.115],
    [0.655, 0.162, 0.122],
    [0.77, 0.178, 0.122],
    [0.85, 0.175, 0.114],
    [0.916, 0.162, 0.088],
    [0.98, 0.08, 0.061],
    [1, 0.067, 0.056],
  ]
  // The underside of a bent neck is exposed in every upward glance.
  // Carry the chest sections all the way to the base of the skull.
  const torso = widths.map(([t, r, d]) => station(hip, neck, t, r, d))
  torso.push(
    station(neck, crown, 0.19, 0.061, 0.057),
    station(neck, crown, 0.42, 0.055, 0.054),
    station(neck, crown, 0.74, 0.056, 0.054),
    station(neck, crown, 0.91, 0.02)
  )
  miniatureTorso(m, torso, flesh, n * 2, axis, [...widths.map(([t]) => t), 1.05, 1.13, 1.22, 1.26])
  const trunk = m.shapes[0]
  bind(trunk, 0, 1, (_x, _y, _z, i) => (Math.floor(i / (2 * n)) - widths.length + 1) / 4)
  const start = m.shapes.length
  const gaze = reaching
    ? index === 2
      ? -0.52
      : 0.63
    : inverted
      ? 0.19
      : floating
        ? -0.245
        : index % 2
          ? -1.14
          : 1.117
  const tilt = reaching ? -0.266 : inverted ? -2.31 : floating ? -1.43 : 0.254
  riverFace(m, skin, hair, Math.sign(gaze), true)
  // The last two face strokes are the lower lip and the seam. Stretch
  // the shadow between the two lips as the breath opens the mouth.
  bind(m.shapes.at(-2), 1, 7, (x) => clamp(1 - (x / 0.022) ** 2))
  const opening = (x, y) => clamp((-0.065 - y) / 0.005) * clamp(1 - (x / 0.022) ** 2)
  bind(m.shapes.at(-1), 1, 7, opening)
  bind(m.oval([0, -0.067, 0.095], [0.02, 0.004, 0.005], 0x3a1917, [], 12), 1, 7, opening)
  // Water draws some locks down in strings, leaving bare temples between.
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.026
    m.curl(
      [
        [x * 0.63, 0.114, -0.056],
        [x, 0.044, -0.117 + 0.004 * i * i],
        [x * 1.045, -0.034, -0.105 + 0.003 * i * i],
        [x * 0.98, -0.119 + 0.035 * sin(i + index), -0.082],
      ],
      [0.009, 0.026, 0.021, 0.002],
      tone(hair, 1 + 0.33 * cos(2.37 * i)),
      10,
      6
    )
  }
  for (const d of [-1, 1]) {
    const lid = m.oval(
      [d * 0.037, -0.01, 0.091],
      [0.022, 0.008, 0.005],
      tone(skin, 0.86),
      [0, d * 0.38],
      11
    )
    bind(lid, 8)
  }
  const frame = placeParts(
    m,
    start,
    crown,
    [tilt, gaze, index === 2 ? -0.32 : 0.13 * sin(index)],
    [1 + 0.055 * cos(index * 1.7), 0.96 + 0.045 * sin(index), 1]
  )
  assign(m, start, 1)
  const lip = new Vector3(0, -0.067, 0.1).applyMatrix4(frame).toArray()
  const lidOffset = new Vector3(0, 0, -0.014).transformDirection(frame).multiplyScalar(0.014)
  const open = new Vector3(0, -1, -0.12).transformDirection(frame)
  const limbs = []
  const marks = []
  function limb(a, b, c, leg, id) {
    const r = leg ? 0.095 : 0.067,
      bend = leg ? 0.059 : 0.043,
      end = leg ? 0.037 : 0.027
    const arc = (t) => {
      const q = b.map((x, i) => x + 0.186 * ((a[i] - x) * (1 - t) ** 2 + (c[i] - x) * t * t))
      return [...q, bend]
    }
    const skin = sweep(
      m,
      [
        station(a, b, -0.147, 0.004),
        station(a, b, -0.086, 0.79 * r),
        station(a, b, 0.021, r),
        station(a, b, 0.16, 1.054 * r),
        station(a, b, 0.384, 0.946 * r),
        station(a, b, 0.726, bend * 1.15),
        arc(0),
        arc(0.24),
        arc(0.5),
        arc(0.76),
        arc(1),
        station(b, c, 0.36, 1.135 * bend),
        station(b, c, 0.62, 0.915 * bend),
        station(b, c, 0.86, end * 1.03),
        station(b, c, 1, end),
        station(b, c, 1.055, end * 0.35),
      ],
      flesh,
      n,
      [1, 0, 0]
    )
    const radius = [r * 1.5, r * 1.5, r * 1.5]
    join(skin, a, radius)
    if (leg) join(skin, c, [0.074, 0.078, 0.077], 0.74)
    join(trunk, a, radius, 0.64)
    bind(skin, 0, id, (_x, _y, _z, i) => (Math.floor(i / n) - 1) / 3)
    // Leave the straight part of the shaft rigid on either side of
    // the hinge, blending just the five rows rounding the joint.
    const link = skin.attributes.joints
    for (let i = 4 * n; i < link.count; i++)
      link.setXYZ(i, id, id + 8, Math.round(255 * clamp((Math.floor(i / n) - 6) / 4)))
    limbs.push({ a, b, id })
  }
  function hand(d, shoulder, elbow, wrist, id) {
    limb(shoulder, elbow, wrist, false, id)
    const begin = m.shapes.length
    const along = vec(wrist).sub(vec(elbow)).normalize()
    const across = along
      .clone()
      .cross(reaching ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0))
      .normalize()
      .multiplyScalar(d)
    const curl = along.clone().cross(across).multiplyScalar(d)
    const at = (l, u = 0, h = 0) =>
      vec(wrist).addScaledVector(along, l).addScaledVector(across, u).addScaledVector(curl, h).toArray()
    sweep(
      m,
      [
        [...at(-0.013), 0.026, 0.017],
        [...at(0.03), 0.036, 0.02],
        [...at(0.066), 0.042, 0.017],
        [...at(0.096), 0.035, 0.012],
        [...at(0.101), 0.014, 0.007],
      ],
      flesh,
      n,
      curl.toArray()
    )
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 0.019
      const l = [0.145, 0.167, 0.176, 0.163][i],
        fan = reaching ? 2.16 : 1.33
      const tip = at(l, u * fan, 0.013 + 0.005 * cos(i + index))
      m.curl(
        [at(0.078, u), at(0.109, u * 1.14, 0.002), at(l - 0.019, u * fan * 0.92, 0.006), tip],
        [0.011, 0.009, 0.007, 0.0035],
        flesh,
        8,
        6
      )
      if (i === 2) marks.push({ id: id + 8, tip })
    }
    m.curl(
      [at(0.018, 0.019), at(0.047, 0.038, 0.004), at(0.077, 0.057, 0.016), at(0.097, 0.06, 0.026)],
      [0.014, 0.015, 0.011, 0.005],
      flesh,
      8,
      6
    )
    assign(m, begin, id + 8)
  }
  function foot(d, knee, ankle, toe, id) {
    limb([d * 0.084, 0, 0], knee, ankle, true, id)
    const begin = m.shapes.length
    const sole = [0, ankle[2] - toe[2], toe[1] - ankle[1]]
    const instep = sweep(
      m,
      [
        station(ankle, toe, -0.217, 0.009),
        station(ankle, toe, -0.143, 0.036, 0.033),
        station(ankle, toe, 0.021, 0.043, 0.059),
        station(ankle, toe, 0.31, 0.041, 0.041),
        station(ankle, toe, 0.58, 0.046, 0.031),
        station(ankle, toe, 0.733, 0.049, 0.029),
        station(ankle, toe, 0.816, 0.038, 0.011),
      ],
      flesh,
      n,
      sole
    )
    join(instep, ankle, [0.074, 0.078, 0.077], 0.74)
    for (let i = -2; i <= 2; i++) {
      const q = (t) => add(blend(ankle, toe, t), i * d * 0.018, 0, 0)
      m.curl(
        [q(0.66), q(0.812), q(0.972 - 0.033 * i - 0.008 * i * i)],
        [0.013, 0.012 - 0.001 * i, 0.005],
        flesh,
        7,
        6
      )
    }
    assign(m, begin, id + 8)
  }
  const highArm = (d) => (d < 0 ? key === 'cry' || key === 'wrist' : key === 'rock' || key === 'shadow')
  for (const d of [-1, 1]) {
    const left = d < 0
    const shoulder = add(blend(hip, neck, 0.865), d * 0.16, 0, 0)
    let elbow, wrist, knee, ankle, toe
    if (reaching) {
      const high = highArm(d)
      elbow = add(
        shoulder,
        d * (high ? (key === 'wrist' ? 0.123 : 0.088) : 0.26),
        high ? 0.301 : 0.141,
        0.061
      )
      wrist = add(elbow, d * (high ? -0.054 : 0.21), high ? 0.242 : 0.141, 0.076)
      if (key === 'wrist' && !left) {
        elbow = add(shoulder, 0.24, -0.155, 0.101)
        wrist = add(elbow, 0.086, -0.072, 0.242)
      }
      knee = key === 'wrist' ? [d * 0.322, -0.22, 0.228] : [d * 0.302, -0.158 + 0.028 * d, 0.305]
      ankle = [d * 0.255, -0.196, knee[2] - 0.408]
      toe = add(ankle, 0.057 * d, -0.124, -0.165)
    } else if (inverted) {
      elbow = add(shoulder, 0.274 * d, -0.089, 0.097)
      wrist = add(elbow, 0.215 * d, -0.062, 0.126)
      knee = [d * 0.142, 0.404, -0.05 + 0.031 * d]
      ankle = add(knee, d * 0.03, 0.326 - 0.021 * d, 0.237 + 0.03 * d)
      toe = add(ankle, -0.009 * d, 0.191, -0.056)
    } else if (floating) {
      elbow = add(shoulder, d * 0.218, -0.079, 0.207)
      wrist = add(elbow, d * 0.048, -0.054, 0.25)
      knee = [d * 0.143, key === 'knee' && !left ? 0.251 : 0.001, 0.339]
      ankle = add(knee, 0.015 * d, key === 'knee' && !left ? -0.236 : -0.108, 0.37)
      toe = add(ankle, d * 0.052, 0.042, 0.195)
    } else {
      const high = crawl && left
      elbow = add(shoulder, d * (high ? 0.127 : 0.196), high ? 0.213 : -0.102, high ? 0.178 : 0.204)
      wrist = add(elbow, d * (high ? -0.114 : -0.041), high ? -0.135 : 0.014, 0.218)
      knee = [d * 0.147, -0.075 + 0.043 * d, -0.41]
      ankle = add(knee, 0.03 * d, 0.066 + 0.025 * d, -0.406)
      toe = add(ankle, 0.044 * d, -0.04, -0.183)
    }
    hand(d, shoulder, elbow, wrist, left ? 2 : 3)
    foot(d, knee, ankle, toe, left ? 4 : 5)
  }
  assign(m, 0, 0)
  const o = m.place(size, yaw, 0, base)
  o.material = w.flesh
  const cue = [period, at]
  const voiceAnchor = inverted ? limbs[1] : limbs[0]
  // A shallow swimmer must finish the whole take, even at its slowest
  // rate, before water closes over the mouth again.
  const crest = silent || reaching ? 0.7 : cuts[voice][1] / (rate * 0.975)
  const actor = attach(
    w,
    o,
    ({ b, id }, t) => {
      const beat = cueOffset(t, cue, 1.1)
      const before = pulse(beat, -0.87, 0.12, crest, crest + 0.95)
      const phase = (TAU * t) / period
      const swell = sin(phase * (5 + (index % 3)) + index * 0.917)
      const stroke = sin(phase * (3 + (index % 2)) + index * 1.26)
      const slip = reaching && pose !== 'flail' ? pulse(beat, 1.44, 2.07, 2.35, 3.85) : 0
      const strain = pulse(beat, -0.45, 0.23, 0.49, 1.45)
      const tick = beat * 20 * rate * cueSpeed(id, cueCycle(t, ...cue))
      const samples = cuts[voice][2]
      const i = Math.floor(tick)
      const gape = (samples[i] ?? 0) * (1 - (tick - i)) + (samples[i + 1] ?? 0) * (tick - i)
      pivot(
        b[0],
        identity,
        hip,
        0.028 * swell - 0.052 * before,
        0.026 * stroke,
        0.027 * stroke,
        0.03 * sin(phase + index),
        0.023 * swell + (inverted ? 0.015 : 0.071) * before,
        0.038 * stroke
      )
      pivot(
        b[1],
        b[0],
        crown,
        -0.054 * swell - 0.097 * strain,
        0.14 * stroke + 0.071 * strain,
        0.034 * swell
      )
      const part = 0.013 * (samples.length ? gape : 0.56 * strain)
      pivot(b[7], b[1], lip, 0, 0, 0, open.x * part, open.y * part, open.z * part)
      const blink = silent
        ? 0
        : 1 - pulse(beat, -0.36, -0.214, -0.133, 0.045) - pulse(beat, 0.63, 0.86, 1.3, 1.59)
      pivot(b[8], b[1], crown, 0, 0, 0, blink * lidOffset.x, blink * lidOffset.y, blink * lidOffset.z)
      for (const { a, b: hinge, id } of limbs) {
        const d = id % 2 ? 1 : -1
        const lift = sin((7 + (index % 3)) * phase + index + 1.53 * d)
        const flex = cos((7 + (index % 3)) * phase + index + 1.53 * d)
        if (id < 4) {
          if (reaching) {
            const lower = !highArm(d)
            pivot(
              b[id],
              b[0],
              a,
              0.097 * lift,
              0.11 * stroke,
              d * (0.125 * stroke + (lower ? 0.163 : 0.102) * strain - (lower ? 1.118 : 0.615) * slip)
            )
          } else
            pivot(
              b[id],
              b[0],
              a,
              (inverted ? 0.117 : crawl ? 0.278 : 0.131) * lift,
              0.06 * d * stroke,
              d * 0.07 * lift
            )
          pivot(
            b[id + 8],
            b[id],
            hinge,
            (reaching ? 0.104 : 0.138) * flex,
            0.064 * d * lift,
            d * 0.073 * strain
          )
        } else {
          pivot(
            b[id],
            b[0],
            a,
            (reaching ? 0.044 : inverted ? 0.126 : 0.112) * lift,
            0.047 * d * stroke,
            d * 0.052 * swell
          )
          pivot(b[id + 8], b[id], hinge, (inverted ? 0.159 : 0.034) * flex, 0, d * 0.024 * lift)
        }
      }
    },
    {
      key: 'moat-' + key,
      masque: {
        voice,
        rate,
        gain: silent ? 0.038 : voice === 'groan' ? 0.09 : 0.075,
        origin: silent ? blend(voiceAnchor.a, voiceAnchor.b, inverted ? 0.05 : 0.69) : lip,
        joint: silent ? voiceAnchor.id : 1,
        cue,
      },
    }
  )
  return { actor, marks }
}
const identity = new Matrix4()

// Locate the fingertips in the rig's own phase. An impact belongs to
// its crossing, even when the game skips that exact animation frame.
function entries(actor, marks) {
  const out = []
  const point = new Vector3()
  actor.o.updateMatrixWorld()
  for (const { id, tip } of marks) {
    const height = (t) => {
      actor.update(actor, t)
      point.fromArray(tip).applyMatrix4(actor.b[id]).applyMatrix4(actor.o.matrixWorld)
      return point.y
    }
    let previous = height(0)
    const step = period / 260
    for (let i = 1; i <= 260; i++) {
      const y = height(i * step)
      if (previous >= 0 && y < 0) {
        let lo = (i - 1) * step,
          hi = i * step
        for (let k = 0; k < 14; k++) {
          const t = (lo + hi) / 2
          if (height(t) > 0) lo = t
          else hi = t
        }
        const speed = height(lo - 0.035) / 0.035
        height(hi)
        out.push({ id, tip, cue: [period, hi], point: point.clone().setY(0.008), speed })
      }
      previous = y
    }
  }
  actor.update(actor, 0)
  return out
}

export function distantFord(w) {
  const group = ranks.map((data, index) => sculpture(w, data, index))
  const contacts = []
  for (const { actor, marks } of group) {
    const hits = entries(actor, marks).sort((a, b) => b.speed - a.speed)
    for (const [i, hit] of hits.entries()) {
      hit.actor = actor
      if (i === 0) hit.sound = hit.speed > 0.21 ? 'paddle' : 'web'
      contacts.push(hit)
    }
    const p = actor.o.position
    w.block?.(p.x, p.z, 0.274)
    const head = vec(actor.masque.origin).applyMatrix4(actor.o.matrixWorld)
    if (actor.masque.voice !== 'brush' && head.y > 0.09 && Math.hypot(head.x - p.x, head.z - p.z) > 0.21)
      w.block?.(head.x, head.z, 0.192)
  }
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 p,place;varying float amp;
      void main(){
        p=uv-.5;amp=instanceMatrix[1].y;
        vec4 point=instanceMatrix*vec4(position,1.);
        place=point.xz; gl_Position=projectionMatrix*viewMatrix*point;
      }`,
    fragmentShader: rippleFragment,
  })
  const rings = new InstancedMesh(
    new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    material,
    contacts.length
  )
  rings.frustumCulled = false
  rings.count = 0
  rings.name = 'Разорванные круги под мостом'
  w.scene.add(rings)
  const matrix = new Matrix4()
  let previous
  w.animate.push((t) => {
    let n = 0
    for (const { point, cue, speed, sound } of contacts) {
      if (sound && crossedCue(previous, t, ...cue) != null) w.pitSound?.(point.x, point.z, sound, 0)
      const f = cueOffset(t, cue) / 1.08
      if (f >= 1) continue
      const radius = 0.061 + 0.64 * f
      matrix
        .makeScale(radius, (1 - f) ** 2 * clamp(0.21 + 0.98 * speed), radius * 0.81)
        .setPosition(point)
      rings.setMatrixAt(n++, matrix)
    }
    rings.count = n
    rings.instanceMatrix.needsUpdate = true
    previous = t
  })
  return { group, contacts, rings }
}
