import { Model } from '../art.js'
import { Group } from 'three'
import { sweep, placeParts } from '../sculpt.js'
import { clamp, color, TAU } from '../../paint.js'
import { cuts } from '../../foley.js'

// The pale cups and hooked red prongs lie under the two small spires.
// Their backs and the shape of each overlapping valve are inferred.
export default function (w) {
  const model = (name) => new Model(w, 907, 313, name)
  const m = model('Белые чашечки под боковыми шпилями')
  const pearl = (x, y, z) =>
    color(0x547079).lerp(color(0xffefc0), clamp(0.62 + 0.68 * (y - 8.6) + 0.21 * z))
  const dark = 0x151b20,
    horn = 0x683927
  for (const d of [-1, 1]) {
    const p = (x, y, z = 0) => [d * x, y, z]
    m.curl(
      [p(2.45, 7.55), p(2.15, 8.17), p(2.07, 8.71), p(2.07, 9.86)],
      [0.14, 0.24, 0.17, 0.095],
      0xb96143,
      22,
      10
    )
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8
      const edge = (r, y, b, depth) => [...p(2.07 + r * Math.sin(a), y, r * Math.cos(a)), b, depth]
      const shell = sweep(
        m,
        [
          edge(0, 8.03, 0.025, 0.025),
          edge(0.27, 8.24, 0.2, 0.115),
          edge(0.42, 8.57, 0.254, 0.146),
          edge(0.47, 8.87, 0.23, 0.106),
          edge(0.37, 9.04, 0.138, 0.08),
          edge(0.16, 9.14 + 0.09 * (i % 2), 0.014, 0.016),
        ],
        pearl,
        12,
        [d * Math.sin(a), 0, Math.cos(a)]
      )
      m.wash(shell, [d === 1 ? 932 : 874, 178, 15, 15], 0.34)
    }
    m.curl(
      [p(2.04, 8.23, 0.41), p(2.49, 8.71, 0.42), p(3.1, 8.91, 0.33), p(3.55, 8.74, 0.28)],
      [0.113, 0.083, 0.044, 0.003],
      horn,
      20
    )
    m.curl(
      [p(2.27, 8.55, 0.45), p(2.58, 8.97, 0.31), p(3.01, 9.09, 0.3)],
      [0.076, 0.04, 0.002],
      0xb76543,
      14
    )
  }
  const perches = new Group()
  const mount = (part, parent, ...position) => {
    const mesh = part.place()
    parent.add(mesh)
    mesh.position.set(...position)
    return mesh
  }
  // Two small silhouettes balanced on the round spouts. The right one has
  // a pale breast and a trailing dark tail. The song and glances are imagined.
  for (const d of [-1, 1]) {
    const plumage = (x, y, z) =>
      color(dark).lerp(color(d > 0 ? 0x3e575b : 0x897663), clamp(0.45 + y * 0.7 - z * 0.38))
    const body = m,
      start = m.shapes.length
    for (const z of [-0.072, 0.072]) {
      body.curl(
        [
          [0, 0.27, z],
          [-0.07, 0.14, z],
          [0.027, 0.0, z],
        ],
        [0.027, 0.019, 0.016],
        horn,
        9,
        6
      )
      for (const j of [-1, 0, 1]) {
        const x = j === -1 ? -0.14 : 0.18
        body.curl(
          [
            [0.027, 0, z],
            [x / 2, -0.006, z + j * 0.03],
            [x, -0.054, z + j * 0.052],
            [x, -0.094, z + j * 0.052],
          ],
          [0.016, 0.014, 0.011, 0.001],
          horn,
          8,
          5
        )
      }
    }
    const torso = sweep(
      body,
      [
        [-0.33, 0.19, 0, 0.005],
        [-0.14, 0.24, 0, 0.138, 0.113],
        [0.01, 0.32, 0, 0.187, 0.148],
        [0.139, 0.46, 0, 0.145, 0.128],
        [0.18, 0.61, 0, 0.09],
        [0.18, 0.68, 0, 0.01],
      ],
      plumage,
      16
    )
    body.wash(torso, [d > 0 ? 951 : 864, 198, 9, 9], 0.39)
    body.oval([0.126, 0.323, 0], [0.111, 0.187, 0.127], d > 0 ? 0xead5ab : 0xbd9567, [0, 0, -0.54], 14)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const z = side * (0.13 - j * 0.008)
        sweep(
          body,
          [
            [0.127, 0.417, z, 0.006],
            [-0.016, 0.39 - j * 0.023, z, 0.069, 0.041],
            [-0.23, 0.32 - j * 0.027, z * 0.76, 0.05, 0.022],
            [-0.47 + j * 0.03, 0.21 - j * 0.033, z * 0.38, 0.002],
          ],
          j === 2 && d > 0 ? 0xadc2ad : plumage,
          8
        )
      }
      sweep(
        body,
        [
          [-0.15, 0.26, 0, 0.016],
          [-0.39, 0.153, 0.036 * side, 0.047, 0.066],
          [-0.65, 0.118, 0.056 * side, 0.031, 0.059],
          [-0.92, 0.177 + side * 0.05, 0.09 * side, 0.001],
        ],
        plumage,
        10
      )
    }
    const bird = new Group()
    perches.add(bird)
    bird.position.set(d * 3.93, 6.937, 0)
    bird.rotation.y = d === 1 ? -0.22 : Math.PI + 0.31
    placeParts(body, start, bird.position.toArray(), [0, bird.rotation.y, 0])
    const skull = model('Тёмная шапочка')
    skull.oval([0.037, 0.061, 0], [0.162, 0.136, 0.132], plumage, [], 16)
    for (const side of [-1, 1]) {
      skull.oval([0.1, 0.075, side * 0.119], [0.032, 0.032, 0.013], 0xcd9446, [], 10)
      skull.oval([0.104, 0.074, side * 0.129], [0.023, 0.023, 0.011], dark, [], 9)
      skull.oval([0.111, 0.081, side * 0.139], [0.008, 0.008, 0.004], 0xffebbf, [], 7)
    }
    skull.curl(
      [
        [0.142, 0.079, 0],
        [0.241, 0.068, 0],
        [0.407, 0.017, 0],
      ],
      [0.055, 0.035, 0.002],
      dark,
      13
    )
    const head = mount(skull, bird, 0.166, 0.552, 0)
    const jaw = model('Нижняя половина клюва')
    jaw.rod([0, 0, 0], [0.222, 0.0, 0], 0.032, 0.002, horn)
    const beak = mount(jaw, head, 0.157, 0.023, 0)
    const rate = 1.27
    if (d > 0)
      head.userData.foley = {
        profile: ['warble', 19, 0.15, 18, rate],
        point: [0.29, 0.03, 0],
        event: true,
      }
    let previous = 0
    w.animate.push((t) => {
      const phase = (t + 13.4) % 19.1
      if (d > 0 && phase < previous && phase < 0.24) w.cue?.('detail', head)
      previous = phase
      const k = phase * rate * 20,
        i = Math.floor(k),
        env = cuts.warble[2]
      const trill = d > 0 ? (env[i] || 0) * (1 + i - k) + (env[i + 1] || 0) * (k - i) : 0
      head.rotation.y = 0.32 * Math.tanh(2.3 * Math.sin(t * 1.29 + d * 1.7))
      head.rotation.z = 0.088 * Math.sin(2.2 * t + d) + 0.16 * trill
      beak.rotation.z = -0.33 * trill
    })
  }
  m.place(1.06, 0, 0, 0).add(perches)
}
