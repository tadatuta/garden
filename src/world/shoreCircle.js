import { Group } from 'three'
import { TAU, color, clamp } from '../paint.js'
import { cuts } from '../foley.js'
import { Model } from './art.js'
import { X, Z } from './map.js'
import { terrainY } from './grove.js'
import { miniatureTorso } from './miniatures.js'
import { riverFace } from './riverFaces.js'
import { shoreBerry } from './shoreBerry.js'
import { blend, sweep } from './sculpt.js'
import { pulse, blink } from './rig.js'
import { cueSpeed, cueOffset, cueCycle } from './events.js'

// The head count behind the strawberry is uncertain. Continue the arc
// from the two backs in front out to the hand on the grass on the left.
// Radius, size, forward lean, gaze, and the two visible gestures.
const seats = [
  [1.53, 0.92, 0.035, 0.21, 'low', 'low'],
  [1.52, 0.96, 0.01, 0.49, 'prop', 'across'],
  [1.44, 0.87, 0.012, 0.6, 'low', 'wave'],
  [1.56, 0.9, -0.12, -0.43, 'prop', 'low'],
  [1.51, 0.92, 0.13, -0.53, 'low', 'high'],
  [1.47, 0.87, 0.043, 0.82, 'low', 'low'],
  [1.57, 0.81, -0.1, 0.24, 'high', 'prop'],
  [1.45, 0.93, 0.11, -0.51, 'low', 'low'],
  [1.54, 0.91, 0.036, 0.36, 'wave', 'high'],
  [1.52, 0.87, -0.14, 0.55, 'low', 'prop'],
  [1.43, 0.88, 0.12, -0.26, 'high', 'low'],
  [1.56, 0.96, -0.07, -0.64, 'prop', 'wave'],
  [1.53, 0.85, 0.11, 0.64, 'low', 'low'],
  [1.5, 0.91, 0.03, 0.12, 'low', 'high'],
  [1.57, 0.94, -0.098, -0.3, 'low', 'prop'],
  [1.44, 0.89, 0.133, -0.61, 'high', 'low'],
  [1.56, 0.94, -0.113, 0.55, 'prop', 'low'],
  [1.49, 0.9, 0.048, 0.27, 'wave', 'low'],
  [1.54, 0.94, 0.09, -0.42, 'low', 'low'],
  [1.53, 0.87, 0.107, -0.49, 'low', 'high'],
]
const skins = [0xe7bc8d, 0xf0cfab, 0xe7b687, 0xc8906c, 0xf2c99a, 0xe0a577, 0xb67955]
const hair = [0x4f331f, 0x805334, 0x60412b, 0x51392b, 0x926037, 0x39221b, 0x674b2f]
const u = 731,
  v = 274
const part = (w, name) => new Model(w, u, v, name)
const at = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z]
const delta = (p, q) => p.map((x, i) => x - q[i])
const period = 23
// Leave space between the three exhales and the answer from across
// the ring. Only the turning faces are heard over the nearer water.
const calls = new Map([
  [17, ['question', 'chuckle', 3.18, 1.06, 0.096]],
  [2, ['answer', 'sigh', 4.91, 1.23, 0.099]],
  [11, ['whisper', 'sigh', 10.4, 0.926, 0.073]],
  [6, ['laugh', 'laugh', 16.22, 1.14, 0.078]],
  [1, ['rest', 'sigh', 20.61, 0.897, 0.061]],
])
function face(w, parent, neck, skin, i, turn) {
  const m = part(w, parent.name + ' · лицо')
  const locks = hair[(i * 3) % hair.length]
  riverFace(m, skin, locks, Math.sign(turn), true)
  // Short curls and a parting that moves from one temple to the other.
  const warm = color(locks).lerp(color(0xe7b171), 0.18)
  const count = 10 + (i % 6)
  const length = [0.045, 0.072, 0.023, 0.119, 0.09, 0.165, 0.058][i % 7]
  for (let j = 0; j < count; j++) {
    const a = 2.5 * (j / (count - 1) - 0.5) + 0.067 * Math.sin(i * 5 + j)
    const root = Math.sin(a),
      back = -Math.cos(a)
    const curl = 0.013 * Math.sin(2 * j + i)
    const h = length * (1 - 0.54 * Math.abs(root)) + 0.009 * Math.sin(j * 4 + i)
    const path = [
      [0.029 * root, 0.133, 0.032 * back],
      [0.074 * root + curl, 0.096, 0.098 * back - 0.014],
      [0.097 * root, 0.032, 0.108 * back - 0.027],
      [0.087 * root + curl, -h * 0.69, 0.098 * back - 0.032],
      [0.084 * root + curl * 1.45, -h, 0.092 * back - 0.045],
      [0.081 * root + curl, -h - 0.014, 0.093 * back - 0.039],
    ]
    m.curl(path, [0.003, 0.012, 0.013, 0.01, 0.007, 0.001], j % 4 ? locks : () => warm, 13, 5)
    if (!w.cpu || j % 3 === 1)
      m.curl(
        path.slice(1, 5).map(([x, y, z]) => [x + 0.01 * root, y + 0.002, z + 0.012 * back]),
        [0.001, 0.0027, 0.002, 0.0002],
        () => warm,
        8,
        4
      )
  }
  const head = m.place()
  parent.add(head)
  head.position.set(...at(neck, 0, 0.142, 0.03))
  head.scale.set(1 + 0.026 * Math.sin(5 * i), 1 - 0.047 * Math.cos(i), 1)
  const lids = part(w, parent.name + ' · веки')
  for (const d of [-1, 1])
    lids.oval([0.037 * d, 0, 0.092], [0.021, 0.009, 0.006], skin, [0, d * 0.42], 10)
  const eyes = lids.place()
  head.add(eyes)
  eyes.position.set(0, -0.008, 0)
  const call = calls.get(i)
  let mouth
  if (call) {
    const [key, name, time, pitch, gain] = call
    const lips = part(w, parent.name + ' · дыхание')
    lips.oval([0, 0, 0], [0.018, 0.009, 0.0045], 0x612c23, [], 12)
    mouth = lips.place()
    head.add(mouth)
    mouth.position.set(0, -0.068, 0.094)
    mouth.userData.foley = {
      key: 'rivers/berry-' + key,
      profile: [name, 6.3, gain, period, pitch],
      cue: [period, time],
      cueSeed: 480 + i,
    }
  }
  const phase = TAU * i * 0.381
  const cue = [period, call?.[2] ?? (i * 3.71) % period]
  const rate = (TAU * (3 + (i % 3))) / period
  const lift = i % 4 === 0 ? 0.17 : -0.075
  const look = (t) => {
    const offset = cueOffset(t, cue, 1.36)
    const attend = pulse(offset, -1.36, -0.31, 0.32, 1.73)
    const inhale = pulse(offset, -0.91, -0.18, 0.02, 1.28)
    let exhale = 0
    if (mouth) {
      const speed = cueSpeed(480 + i, cueCycle(t, ...cue)) * call[3]
      const k = offset * 20 * speed,
        j = Math.floor(k),
        env = cuts[call[1]][2]
      // Lips follow every syllable. The chest and neck respond to a
      // broader breath, centred one sample later even after a time seek.
      const sample = (n) => (env[n] || 0) * (1 + j - k) + (env[n + 1] || 0) * (k - j)
      const voice = sample(j)
      mouth.scale.y = 0.11 + voice
      if (j >= -2 && j < env.length + 3)
        exhale = (sample(j - 3) + 4 * sample(j - 2) + 6 * sample(j - 1) + 4 * voice + sample(j + 1)) / 16
    }
    const air = 0.006 * Math.sin(t * rate + phase) + 0.01 * inhale - 0.003 * exhale
    parent.scale.y = 1 + air
    const shift = cueOffset(t, [period, 3.18 + i * 0.034], 0.25)
    const listen = i === 17 || i === 2 ? 0 : pulse(shift, -0.2, 0.54, 1, 2.51)
    const glance = Math.sin(((TAU * t) / period) * 2 + phase)
    head.rotation.set(
      lift - 0.121 * inhale - 0.064 * glance + 0.062 * exhale,
      turn +
        0.096 * glance +
        Math.sign(turn) * 0.22 * attend -
        0.25 * Math.cos((i * TAU) / seats.length) * listen,
      0.058 * Math.cos(phase + t * rate) - 0.067 * attend,
      'YXZ'
    )
    eyes.scale.y = 0.01 + blink(t, 440 + i)
    return attend
  }
  return look
}

// From the support at the ischia, through the lumbar hollow to the
// shoulder girdle. The front flattens against the raised thighs.
function sittingBack(m, hip, neck, skin, female) {
  const profile = [
    [-0.187, 0.061, 0.029, -0.014],
    [-0.17, 0.121, 0.085, -0.022],
    [-0.105, 0.161, 0.115, -0.024],
    [-0.025, 0.178, 0.132, -0.02],
    [0.065, 0.17, 0.127, -0.008],
    [0.153, female ? 0.156 : 0.149, 0.11, 0.002],
    [0.29, female ? 0.112 : 0.127, 0.095, 0.012],
    [0.42, 0.129, 0.101, 0.009],
    [0.59, 0.147, 0.109, -0.003],
    [0.715, 0.155, 0.118, -0.014],
    [0.795, female ? 0.161 : 0.174, 0.107, -0.016],
    [0.864, female ? 0.164 : 0.178, 0.091, -0.013],
    [0.913, 0.132, 0.073, -0.009],
    [0.974, 0.072, 0.061, 0],
    [1.02, 0.059, 0.055, 0],
  ]
  const rows = profile.map(([h, w, d, z]) => [...at(blend(hip, neck, h), 0, 0, z), w, d])
  const flesh = color(skin)
  miniatureTorso(
    m,
    rows,
    (x, y, z) => flesh.clone().multiplyScalar(0.918 + 0.062 * Math.cos(x * 9 + z * 5 + y * 14)),
    m.world.cpu ? 18 : 28,
    [0, 0, 1],
    profile.map((r) => r[0]),
    female
  )
}
function foldedLeg(m, root, knee, ankle, skin) {
  const upper = (t, r, d = r) => [...blend(root, knee, t), r, d]
  const lower = (t, r, d = r) => [...blend(knee, ankle, t), r, d]
  const tone = color(skin),
    blush = color(0xb6674b)
  sweep(
    m,
    [
      upper(-0.079, 0.024),
      upper(-0.021, 0.066, 0.065),
      upper(0.09, 0.077, 0.085),
      upper(0.28, 0.083, 0.094),
      upper(0.58, 0.076, 0.084),
      upper(0.82, 0.058, 0.069),
      upper(0.96, 0.059, 0.065),
      upper(1, 0.061, 0.063),
      lower(0.091, 0.054, 0.055),
      lower(0.24, 0.056, 0.061),
      lower(0.41, 0.06, 0.059),
      lower(0.66, 0.045, 0.044),
      lower(0.83, 0.032),
      lower(0.96, 0.036),
      lower(1.06, 0.022),
    ],
    (x, y, z) =>
      tone.clone().lerp(blush, 0.25 * Math.exp(-88 * ((y - knee[1]) ** 2 + (z - knee[2]) ** 2))),
    m.world.cpu ? 9 : 15,
    [0, -1, 0]
  )
}

// Bend the two knees independently, keeping the heel and the ball of
// each foot on the actual triangles of the bank. All lengths are local.
function seated(w, name, floor, skin, i) {
  const m = part(w, name + ' · колени')
  const hip = [0, 0.112, 0]
  const legs = []
  for (const d of [-1, 1]) {
    const f = 0.5 + 0.5 * Math.sin(i * 2.23 + d * 1.61)
    const x = d * (0.086 + 0.012 * f),
      z = 0.507 + 0.092 * f
    const ankle = [x, floor(x, z) + 0.061, z]
    const root = [d * 0.087, hip[1], 0]
    const half = blend(root, ankle, 0.5)
    const h = ankle[1] - root[1],
      len = Math.hypot(h, z)
    const kneeLift = Math.sqrt(0.408 ** 2 - len * len * 0.25)
    const knee = at(half, d * (0.003 + 0.009 * f), (kneeLift * z) / len, (-kneeLift * h) / len)
    foldedLeg(m, root, knee, ankle, skin)
    legs.push(knee)
    const tip = at(ankle, -0.023 * d, 0, 0.175)
    tip[1] = floor(tip[0], tip[2]) + 0.027
    const s = (k, r, q) => [...blend(ankle, tip, k), r, q]
    sweep(
      m,
      [
        s(-0.24, 0.009, 0.012),
        s(-0.12, 0.043, 0.051),
        s(0.12, 0.046, 0.053),
        s(0.5, 0.047, 0.034),
        s(0.82, 0.054, 0.029),
        s(0.96, 0.037, 0.02),
      ],
      skin,
      9,
      [0, 1, 0]
    )
    for (let j = 0; j < 5; j++) {
      const [a, , b] = at(tip, d * (j - 2) * 0.018, 0, 0.009 - 0.003 * j)
      m.oval(
        [a, floor(a, b) + 0.022, b],
        [0.013 - 0.001 * j, 0.016 - 0.001 * j, 0.027 - j * 0.003],
        skin,
        [],
        8
      )
    }
  }
  fitBank(m, floor)
  return { base: m.place(), legs }
}
function fitBank(m, floor) {
  // Keep the undersides flush on a slope without lifting either hip.
  for (const g of m.shapes) {
    g.finishSkin?.()
    const p = g.attributes.position
    for (let j = 0; j < p.count; j++)
      if (p.getY(j) < 0.26) {
        const x = p.getX(j),
          z = p.getZ(j)
        const ground = floor(x, z)
        p.setY(j, Math.max(ground - 0.002, p.getY(j)))
      }
    g.computeVertexNormals()
  }
}
// A change of support or of address is readable as a silhouette at a
// distance. The thumb opens on the berry side of the raised palm.
function arm(w, body, seat, d, style, shoulder, knee, skin, floor, i) {
  const prop = style === 'prop',
    across = style === 'across'
  const m = part(w, body.name + (d < 0 ? ' · правая рука' : ' · левая рука'))
  let elbow, wrist
  if (prop) {
    const x = d * 0.214,
      z = -0.32
    wrist = [x, floor(x, z) + 0.047, z]
    elbow = at(blend(shoulder, wrist, 0.49), d * 0.027, 0.022, -0.064)
  } else if (across) {
    elbow = [0.443, 0.685, -0.179]
    wrist = [0.733, 0.701, -0.056]
  } else if (style === 'low') {
    elbow = [0.21 * d, 0.392, 0.03]
    wrist = [0.128 * d, knee[1] + 0.142, 0.263]
  } else {
    const open = style === 'wave'
    elbow = [0.173 * d, open ? 0.541 : 0.586, 0.237]
    wrist = [0.116 * d, open ? 0.694 : 0.796, open ? 0.326 : 0.32]
  }
  const rel = (p) => delta(p, shoulder)
  const node = (a, b, t, r, q = r) => [...rel(blend(a, b, t)), r, q]
  const hue = color(skin),
    shade = color(0xa9593f)
  const paint = (x, y, z) =>
    hue
      .clone()
      .lerp(
        shade,
        0.17 * Math.exp(-110 * (y - elbow[1] + shoulder[1]) ** 2) +
          0.054 * (1 + Math.sin(y * 18 - z * 10))
      )
  sweep(
    m,
    [
      // Return the shoulder cap into the socket. Its pivot stays
      // on the original landmark for both the greeting and the brace.
      node(shoulder, elbow, -0.18, 0.002),
      node(shoulder, elbow, -0.13, 0.041),
      node(shoulder, elbow, -0.05, 0.059),
      node(shoulder, elbow, 0.04, 0.065),
      node(shoulder, elbow, 0.21, 0.063),
      node(shoulder, elbow, 0.46, 0.056),
      node(shoulder, elbow, 0.82, 0.042),
      node(shoulder, elbow, 1, 0.043),
      node(elbow, wrist, 0.17, 0.048),
      node(elbow, wrist, 0.42, 0.042),
      node(elbow, wrist, 0.88, 0.027),
      node(elbow, wrist, 1, 0.026),
    ],
    paint,
    w.cpu ? 8 : 12
  )
  const hand = rel(wrist)
  const grip = (x, y, z) =>
    prop
      ? at(hand, x, y, -z)
      : across
        ? at(hand, z, y, x)
        : style === 'low'
          ? at(hand, x, -z * 0.31 + y, z)
          : at(hand, x, z, y)
  const row = (h, r, b) => [...grip(0, 0, h), r, b]
  sweep(
    m,
    [
      row(-0.015, 0.024, 0.021),
      row(0.034, 0.041, 0.021),
      row(0.073, 0.039, 0.015),
      row(0.085, 0.028, 0.01),
    ],
    paint,
    9,
    prop || across || style === 'low' ? [0, 1, 0] : [0, 0, 1]
  )
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.018 * d
    const tip = [0.144, 0.156, 0.15, 0.13][j]
    const stretch = style === 'wave' ? 1.81 : 1.14
    const curl = style === 'high' ? -0.021 : -0.009
    m.curl(
      [grip(x, 0, 0.068), grip(x * 1.08, 0.002, 0.106), grip(x * stretch, curl, tip)],
      [0.012, 0.01, 0.005],
      skin,
      6,
      6
    )
  }
  m.curl(
    [grip(-d * 0.018, 0, 0.024), grip(-d * 0.043, 0.002, 0.05), grip(-d * 0.06, -0.008, 0.077)],
    [0.017, 0.014, 0.007],
    skin,
    7,
    7
  )
  if (prop)
    for (const g of m.shapes) {
      const p = g.attributes.position
      for (let j = 0; j < p.count; j++) {
        const [x, y, z] = at(shoulder, p.getX(j), p.getY(j), p.getZ(j))
        if (z < -0.29)
          p.setY(j, Math.max(floor(x, z) - 0.001, y - 0.049 * clamp((-z - 0.29) / 0.09)) - shoulder[1])
      }
    }
  const o = m.place()
  const anchor = prop ? seat : body
  anchor.add(o)
  o.position.set(...shoulder)
  if (prop || across) return
  return (t, attend) => {
    const phase = Math.sin((TAU * t * 2) / period + i * 2.2)
    const wave = style === 'wave'
    o.rotation.x =
      (wave ? -0.19 * attend : style === 'high' ? -0.083 * attend : -0.043 * attend) + phase * 0.014
    o.rotation.z = d * (wave ? 0.054 * attend : 0.013 * phase)
  }
}

export function shoreCircle(w) {
  const fruit = shoreBerry(w, u, v)
  const people = seats.map(([radius, size, lean, turn, left, right], i) => {
    const a = (TAU * i) / seats.length - 0.031
    const x = X(u) + radius * Math.sin(a),
      z = Z(v) + radius * Math.cos(a)
    const y = terrainY(w.ground, x, z)
    const floor = (p, q) =>
      (terrainY(
        w.ground,
        x - size * (p * Math.cos(a) + q * Math.sin(a)),
        z + size * (p * Math.sin(a) - q * Math.cos(a))
      ) -
        y) /
      size
    const seat = new Group()
    const name = 'Круг у земляники · ' + (i + 1)
    seat.name = name + ' · место'
    w.scene.add(seat)
    seat.position.set(x, y, z)
    seat.rotation.y = a + Math.PI
    seat.scale.setScalar(size)
    const skin = skins[(i * 5 + 1) % skins.length]
    const { base, legs } = seated(w, name, floor, skin, i)
    seat.add(base)
    base.position.set(0, 0, 0)
    const model = part(w, name)
    const hip = [0, 0.112, 0],
      neck = [0.022 * Math.cos(i * 2.4), 0.112 + Math.sqrt(0.596 ** 2 - lean ** 2), lean]
    const female = i % 3 === 2 || i === 4 || i === 13
    sittingBack(model, hip, neck, skin, female)
    model.curl(
      [blend(hip, neck, 0.936), neck, at(neck, 0, 0.072, 0.012), at(neck, 0, 0.143, 0.029)],
      [0.05, 0.064, 0.055, 0.06],
      skin,
      10,
      10
    )
    fitBank(model, floor)
    const torso = model.place()
    seat.add(torso)
    torso.position.set(0, 0, 0)
    const look = face(w, torso, neck, skin, i, turn)
    const motion = [left, right]
      .map((style, k) => {
        const d = k * 2 - 1
        const shoulder = at(blend(hip, neck, 0.854), d * (female ? 0.16 : 0.176), 0, 0)
        return arm(w, torso, seat, d, style, shoulder, legs[k], skin, floor, i)
      })
      .filter(Boolean)
    w.animate.push((t) => {
      const attend = look(t)
      for (const f of motion) f(t, attend)
    })
    return seat
  })
  return { fruit, people }
}
