import { Model } from '../art.js'
import { X, Z } from '../map.js'
import { color, clamp } from '../../paint.js'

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
    // The overlapping rows end at a shared carpal joint. The outermost
    // primaries are swept back more strongly and bend clear of the wrist.
    const feather = (part, x, z, l, width, angle, hue, y = 0) => {
      const edge = color(hue)
      part.oval(
        [d * x, y, z],
        [l, 0.009, width],
        (a, b, c) => edge.clone().lerp(blue, clamp(0.16 + 9 * b + c * 0.64)),
        [0, d * angle, 0],
        12
      )
    }
    for (let i = 0; i < 8; i++) {
      feather(
        arm,
        0.045 + i * 0.029,
        -0.042 + i * 0.007,
        0.05,
        0.098,
        0.26,
        0x161526,
        0.012 * Math.sin(i * 0.41)
      )
      feather(
        hand,
        0.061 + i * 0.018,
        -0.055 + i * 0.004,
        0.093 + i * 0.018,
        0.038,
        0.46 - i * 0.033,
        i % 2 ? 0x141522 : 0x1b2034,
        0.001 * i
      )
    }
    arm.oval([d * 0.145, 0.012, 0.062], [0.168, 0.022, 0.065], mantle, [0, -0.19 * d], 14)
    hand.oval([d * 0.094, 0.012, 0.046], [0.141, 0.019, 0.059], mantle, [0, 0.32 * d], 14)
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
