import { Model } from '../art.js'
import { X, Z } from '../map.js'
import { rings } from '../sculpt.js'
import { color, clamp, mix, TAU } from '../../paint.js'

// Span, camber, leading and trailing edges, and depth in each joint's frame.
const upperWing = [
  [-0.025, -0.005, 0.038, -0.04, 0.011],
  [0.019, 0.001, 0.072, -0.108, 0.022],
  [0.081, 0.009, 0.095, -0.132, 0.026],
  [0.154, 0.013, 0.104, -0.116, 0.025],
  [0.222, 0.014, 0.096, -0.084, 0.021],
  [0.265, 0.012, 0.08, -0.053, 0.016],
  [0.302, 0.009, 0.019, 0.017, 0.001],
]
const outerWing = [
  [-0.06, 0.004, 0.004, 0.002, 0.001],
  [-0.036, 0.006, 0.045, -0.054, 0.014],
  [0.016, 0.009, 0.056, -0.096, 0.018],
  [0.094, 0.011, 0.042, -0.128, 0.019],
  [0.188, 0.012, 0.002, -0.158, 0.015],
  [0.294, 0.006, -0.051, -0.185, 0.01],
  [0.385, -0.004, -0.121, -0.203, 0.005],
  [0.464, -0.016, -0.212, -0.213, 0.001],
]

function flightFeathers(m, profile, d, dark, blue, outer) {
  const steps = m.world.cpu ? 3 : 6,
    sides = m.world.cpu ? 8 : 12,
    samples = (profile.length - 1) * steps
  const stations = Array.from({ length: samples + 1 }, (_, i) => {
    const j = Math.min(Math.floor(i / steps), profile.length - 2)
    return profile[j].map((value, k) => mix(value, profile[j + 1][k], i / steps - j))
  })
  const feather = (span, chord) => (outer ? 87 : 103) * span - (outer ? 7.8 : 2.8) * chord
  const dye = dark.clone()
  // A smooth leading edge wraps both faces. The trailing margin has the
  // shallow notches and swept, narrowing tips visible in the painted silhouette.
  rings(
    m,
    stations.length,
    sides,
    (i, a) => {
      const [x, y, front, back, depth] = stations[i]
      const chord = 0.5 - 0.5 * d * Math.sin(a)
      const notch = (0.5 + 0.5 * Math.cos(feather(x, 1))) ** 4
      const relief = Math.min(1, (front - back) * 14) * chord ** 4
      return [
        d * x,
        y + depth * Math.cos(a) * (1 - 0.42 * chord) + 0.003 * (notch - 0.5) * relief,
        mix(front, back, chord) + 0.011 * notch * relief,
      ]
    },
    (x, _y, _z, i) => {
      const a = (TAU * (i % sides)) / sides
      const chord = 0.5 - 0.5 * d * Math.sin(a)
      const barb = 0.5 + 0.5 * Math.cos(feather(d * x, chord))
      const coverts = (1 - chord) * Math.max(0, Math.cos(a))
      return dye.copy(dark).lerp(blue, 0.06 + 0.27 * coverts + 0.15 * barb * chord)
    }
  )
}

// A single black silhouette above the right-hand bathers, atlas 979,417.
// The forked tail and the blue sheen are a swallow's, by interpretation.
export default function circle(w) {
  const model = (name) => new Model(w, 979, 417, name)
  const m = model('Ласточка у купальни')
  const midnight = color(0x11111d),
    blue = color(0x34506a)
  const mantle = (x, y, z) => midnight.clone().lerp(blue, clamp(0.18 + 9 * y + 0.6 * z))
  const body = m.curl(
    [
      [0, 0, -0.21],
      [0, 0, -0.08],
      [0, 0, 0.046],
      [0, 0.015, 0.15],
    ],
    [0.017, 0.048, 0.077, 0.039],
    mantle,
    24,
    16
  )
  m.wash(body, [976, 415, 5, 3], 0.29)
  m.oval([0, 0.02, 0.144], [0.06, 0.059, 0.076], mantle, [], 16)
  m.oval([0, -0.016, 0.166], [0.048, 0.028, 0.044], 0x9a4933, [], 12)
  m.rod([0, 0.016, 0.195], [0, 0.01, 0.253], 0.025, 0.001, 0x271e1e, 9)
  for (const d of [-1, 1]) {
    m.oval([d * 0.051, 0.034, 0.171], [0.011, 0.014, 0.014], 0x080710, [], 10)
    m.oval([d * 0.06, 0.039, 0.176], [0.003, 0.003, 0.003], 0xfbf2bc, [], 6)
    for (let i = 0; i < 5; i++) {
      const reach = 0.086 + 0.004 * i * i
      m.oval(
        [d * (0.009 + i * 0.014), 0.007 - i * 0.002, -0.121 - reach],
        [0.019, 0.007, reach + 0.017],
        i % 2 ? 0x202030 : 0x121320,
        [0.02, -d * (0.076 + i * 0.068)],
        9
      )
    }
  }
  const bird = m.place(1.13)
  bird.userData.foley = { profile: ['wings', 8.9, 0.065, 9, 1.42, 'silk'], point: [0, 0, 0], event: true }
  const wings = []
  for (const d of [-1, 1]) {
    const arm = model('Плечо ласточки'),
      hand = model('Маховые перья')
    flightFeathers(arm, upperWing, d, midnight, blue, false)
    flightFeathers(hand, outerWing, d, midnight, blue, true)
    const shoulder = arm.place(),
      wrist = hand.place()
    shoulder.position.set(d * 0.031, 0.013, 0.014)
    wrist.position.set(d * 0.255, 0.006, 0.029)
    bird.add(shoulder)
    shoulder.add(wrist)
    wings.push({ d, shoulder, wrist })
  }
  let climbing = false
  function glide(t) {
    const q = t * 0.51 - 0.27,
      s = Math.sin(q),
      c = Math.cos(q)
    const speed = Math.hypot(9.1 * c, 2.83 * s)
    // Rise above the crowded ends of the pool. Roll into each bend in
    // proportion to lateral acceleration, then level out to glide.
    bird.position.set(X(913) + 9.1 * s, 1.92 - 0.39 * c + 0.83 * s * s, Z(449) + 2.83 * c)
    const dy = s * (0.39 + 1.66 * c)
    bird.rotation.set(
      -Math.atan2(dy, speed),
      Math.atan2(9.1 * c, -2.83 * s),
      -Math.atan((0.51 ** 2 * 9.1 * 2.83) / (9.81 * speed)),
      'YXZ'
    )
    const beat = t * 26.7,
      effort = clamp(0.32 + 0.87 * dy)
    for (const { d, shoulder, wrist } of wings) {
      shoulder.rotation.z = d * (0.102 + effort * 0.57 * Math.sin(beat))
      wrist.rotation.z = d * (-0.114 + effort * 0.42 * Math.sin(beat - 1.03))
      wrist.rotation.y = d * effort * 0.34 * (0.5 + 0.5 * Math.cos(beat))
    }
    const rise = dy > 0.58 && c > 0
    if (rise && !climbing) w.cue?.('detail', bird)
    climbing = rise
  }
  glide(0)
  w.animate.push(glide)
}
