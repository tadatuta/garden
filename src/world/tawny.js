import * as T from 'three'
import { Forms } from '../forms.js'
import { color, randomSeed, TAU } from '../paint.js'
import { blink, drift, pulse } from './rig.js'
import { sweep } from './sculpt.js'

// The owl sits inside the throat of the glazed sphere. Its feet remain
// on the inner lip while the eyes and facial ruff turn together.
export function tawny(w) {
  const r = randomSeed(137),
    bird = new T.Group(),
    f = new Forms()
  bird.name = 'Неясыть у источника'
  bird.position.set(0, 3.61, -8.145)
  bird.scale.setScalar(0.68)
  bird.rotation.y = -0.47
  const dark = 0x332622,
    rust = 0x704833,
    buff = 0xb59769,
    flax = 0xe0c898
  function barred(x, y, z) {
    const band = Math.sin(29 * y + 4 * Math.sin(11 * x + z * 6))
    return color(0x4a362b).lerp(
      color(0xa3825f),
      0.39 + 0.23 * band + 0.14 * Math.sin(x * 57 + z * 62 + y * 31)
    )
  }
  f.oval([0, -0.04, 0], [0.527, 0.753, 0.499], barred, [-0.19], 36)
  // Overlapping, streaked breast feathers. Lighter bib below the chin.
  for (let j = 0; j < 10; j++)
    for (let i = -5; i <= 5; i++) {
      const a = (i + 0.48 * (j % 2)) * 0.211
      const y = 0.376 - j * 0.096 + 0.061 * Math.abs(a) + r(-0.015, 0.015)
      const radius = Math.sqrt(1 - ((y + 0.04) / 0.783) ** 2)
      const x = 0.512 * radius * Math.sin(a),
        z = 0.499 * radius * Math.cos(a) - y * 0.12
      const length = r(0.085, 0.136),
        shade = color(buff)
          .lerp(color(flax), r(0.01, 0.7))
          .lerp(color(rust), 0.53 * Math.abs(a))
      f.oval([x, y, z], [0.072, length, 0.035], () => shade, [-y * 0.79, a, a * 0.25], 10)
      f.oval(
        [x + 0.021 * Math.sin(a), y - 0.019, z + 0.032 * Math.cos(a)],
        [r(0.008, 0.022), length * 0.71, 0.009],
        i % 3 ? rust : dark,
        [-y * 0.79, a, 0.22 * a],
        8
      )
    }
  for (const d of [-1, 1]) {
    const start = f.shapes.length
    f.oval([d * 0.413, -0.047, -0.072], [0.191, 0.644, 0.382], barred, [0.4, 0, d * 0.081], 31)
    for (let i = 0; i < 8; i++) {
      const x = d * (0.489 - 0.006 * i),
        z = 0.207 - 0.073 * i
      sweep(
        f,
        [
          [x, 0.22, z, 0.056, 0.1],
          [x + d * 0.058, -0.11, z - 0.085, 0.057, 0.117],
          [x - d * 0.024, -0.469, z - 0.233, 0.042, 0.094],
          [x - d * 0.143, -0.711 - 0.023 * i, z - 0.363, 0.007, 0.009],
        ],
        barred,
        9
      )
    }
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 6; i++) {
        const a = -0.98 + i * 0.351 + 0.15 * (j % 2)
        const x = d * (0.431 + 0.152 * Math.cos(a) - 0.004 * j),
          y = 0.261 - j * 0.12,
          z = 0.34 * Math.sin(a) + y * 0.44 - 0.031
        f.oval(
          [x, y, z],
          [0.041, 0.136, 0.078],
          r() > 0.59 ? 0x896642 : 0x5f4232,
          [0.42, -d * a, 0.114 * d],
          10
        )
        f.oval([x + d * 0.032, y - 0.06, z - 0.019], [0.014, 0.031, 0.04], buff, [0.48, -d * a, 0.07], 8)
      }
    const parts = new Forms()
    parts.shapes = f.shapes.splice(start)
    const wing = parts.mesh(w.paints[0])
    wing.userData.wing = d
    wing.position.set(0.481 * d, 0.29, 0.027)
    wing.geometry.translate(-wing.position.x, -wing.position.y, -wing.position.z)
    bird.add(wing)
    w.animate.push((t) => {
      // A small stretch inside the tight opening of the sphere.
      const lift = 0.108 * pulse(t % 6.21, 0.71, 1.45, 1.73, 2.42)
      wing.rotation.z = d * (0.019 + 0.017 * Math.cos(2.12 * t) + lift)
      wing.rotation.x = lift * 0.58
    })
    f.oval([d * 0.201, -0.636, 0.043], [0.134, 0.185, 0.122], barred, [], 16)
    for (let i = -1; i <= 1; i++) {
      const x = 0.204 * d + i * 0.076
      f.curl(
        [
          [d * 0.201, -0.683, 0.109],
          [x, -0.726, 0.245],
          [x + 0.024 * i, -0.794, 0.327],
          [x + 0.021 * i, -0.851, 0.32],
        ],
        [0.037, 0.04, 0.028, 0.002],
        0xb4894a,
        12
      )
      f.curl(
        [
          [x + 0.019 * i, -0.774, 0.31],
          [x + 0.027 * i, -0.816, 0.336],
          [x + 0.02 * i, -0.868, 0.3],
        ],
        [0.024, 0.016, 0.001],
        dark,
        9
      )
    }
  }
  bird.add(f.mesh(w.paints[0]))
  const pivot = new T.Group(),
    eyes = new Forms()
  pivot.position.set(0, 0.548, 0.118)
  f.oval([0, 0.015, 0], [0.564, 0.452, 0.445], barred, [], 42)
  for (const d of [-1, 1]) {
    const x = 0.201 * d
    f.oval([x, -0.023, 0.32], [0.269, 0.289, 0.127], rust, [0, d * 0.31, -0.123 * d], 32)
    for (let i = 0; i < 41; i++) {
      const a = (i / 41) * TAU,
        dx = Math.cos(a),
        dy = Math.sin(a),
        w = r(0.22, 0.29)
      const p = (k, z) => [x + d * dx * k * 0.92, -0.015 + dy * k, z - 0.35 * dx * k]
      f.curl(
        [p(0.056, 0.437), p(0.151, 0.446), p(w, 0.383)],
        [0.011, 0.031, 0.006],
        i % 3 === 1 ? 0x907251 : i % 4 ? buff : flax,
        7,
        5
      )
    }
    f.oval([x, 0.005, 0.442], [0.143, 0.127, 0.05], dark, [0, d * 0.18], 24)
    eyes.oval([x, 0, 0.48], [0.091, 0.088, 0.029], 0xb68339, [], 24)
    eyes.oval([x, 0.003, 0.498], [0.067, 0.074, 0.022], 0x180f0e, [], 20)
    eyes.oval([x - 0.018, 0.028, 0.519], [0.012, 0.011, 0.007], flax, [], 11)
    for (let i = 0; i < 6; i++) {
      const y = 0.075 + i * 0.012
      f.curl(
        [
          [d * 0.017, 0.011 + i * 0.024, 0.506],
          [d * 0.174, y, 0.506],
          [d * 0.308, y + 0.029, 0.455],
          [d * 0.46, 0.147 + i * 0.019, 0.302],
        ],
        [0.016, 0.022, 0.023, 0.003],
        i === 0 ? dark : i % 2 ? buff : flax,
        12
      )
    }
    f.curl(
      [
        [d * 0.081, -0.004, 0.502],
        [x, -0.091, 0.482],
        [d * 0.313, 0.006, 0.465],
      ],
      [0.008, 0.014, 0.004],
      0x77553b,
      14
    )
  }
  for (let i = 0; i < 54; i++) {
    const x = r(-0.423, 0.423),
      y = r(0.195, 0.391),
      k = 1 - (x / 0.57) ** 2 - ((y - 0.015) / 0.46) ** 2
    if (k > 0.11)
      f.oval([x, y, 0.443 * Math.sqrt(k)], [0.011, 0.038, 0.014], buff, [-0.64, x, -0.8 * x], 7)
  }
  sweep(
    f,
    [
      [0, 0.096, 0.419, 0.044, 0.037],
      [0, 0.002, 0.488, 0.071, 0.057],
      [0, -0.082, 0.522, 0.049, 0.048],
      [0, -0.151, 0.51, 0.029, 0.023],
      [0, -0.191, 0.477, 0.001, 0.003],
    ],
    (x, y) => color(0xceb075).lerp(color(dark), Math.max(0, -y * 4.9)),
    14
  )
  const gaze = eyes.mesh(w.paints[0])
  pivot.add(f.mesh(w.paints[0]), gaze)
  bird.voiceAnchor = new T.Object3D()
  bird.voiceAnchor.position.set(0, -0.082, 0.522)
  pivot.add(bird.voiceAnchor)
  bird.add(pivot)
  w.scene.add(bird)
  w.animate.push((t) => {
    pivot.rotation.set(
      0.047 + 0.139 * drift(t, 128, 3, 4),
      0.284 + 0.681 * drift(t, 123, 5, 3.81, 0.163),
      0.043 * drift(t, 99, 9, 5.8),
      'YXZ'
    )
    gaze.scale.y = 1 - 0.986 * blink(t, 92)
  })
}
