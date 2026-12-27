import * as T from 'three'
import { Forms } from '../forms.js'
import { color, randomSeed, TAU } from '../paint.js'
import { blink, pulse } from './rig.js'
import { sweep } from './sculpt.js'

// The owl sits inside the throat of the glazed sphere. Its feet remain
// on the inner lip while the face turns within the opening.
export function tawny(w) {
  const r = randomSeed(137),
    bird = new T.Group(),
    f = new Forms()
  bird.name = 'Неясыть у источника'
  bird.position.set(0, 3.61, -8.145)
  bird.scale.setScalar(0.68)
  bird.rotation.y = -0.47
  const dark = 0x332d28,
    umber = 0x5b5247,
    ash = 0x8b8475,
    pale = 0xb5ad99
  function barred(x, y, z) {
    const band = Math.sin(29 * y + 3 * Math.sin(11 * x + z * 6))
    const grain = Math.sin(x * 49 + z * 41 + y * 19)
    return color(0x423b35).lerp(color(ash), 0.41 + 0.18 * band + 0.13 * grain)
  }
  f.oval([0, -0.04, 0], [0.527, 0.753, 0.499], barred, [-0.19], 36)
  // Soft, lengthwise streaks below the facial disc.
  for (let j = 0; j < 10; j++)
    for (let i = -5; i <= 5; i++) {
      const a = (i + 0.48 * (j % 2)) * 0.211
      const y = 0.376 - j * 0.096 + 0.061 * Math.abs(a) + r(-0.015, 0.015)
      const radius = Math.sqrt(1 - ((y + 0.04) / 0.783) ** 2)
      const x = 0.512 * radius * Math.sin(a),
        z = 0.499 * radius * Math.cos(a) - y * 0.12
      const length = r(0.085, 0.136)
      const shade = color(ash)
        .lerp(color(pale), r(0.03, 0.32) + 0.15 * Math.max(y, 0))
        .lerp(color(umber), 0.38 * Math.abs(a) + 0.28 * Math.max(-y, 0))
      const shaft = r(0.01, 0.023)
      const tip = color(umber)
      const pigment = shade.clone()
      f.oval(
        [x, y, z],
        [0.066, length, 0.031],
        (px, py, pz) => {
          const across = (px - x) * Math.cos(a) - (pz - z) * Math.sin(a) + (py - y) * a * 0.2
          const streak = 1 - T.MathUtils.smoothstep(Math.abs(across), shaft * 0.3, shaft * 1.8)
          const edge = T.MathUtils.smoothstep(y - py, length * 0.45, length)
          return pigment.copy(shade).lerp(tip, 0.29 * streak + 0.33 * edge)
        },
        [-y * 0.79, a, a * 0.25],
        10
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
          r() > 0.59 ? 0x766d60 : umber,
          [0.42, -d * a, 0.114 * d],
          10
        )
        f.oval([x + d * 0.032, y - 0.06, z - 0.019], [0.014, 0.031, 0.04], ash, [0.48, -d * a, 0.07], 8)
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
    f.oval([x, -0.023, 0.32], [0.269, 0.289, 0.127], umber, [0, d * 0.31, -0.123 * d], 32)
    for (let i = 0; i < 41; i++) {
      const a = (i / 41) * TAU,
        dx = Math.cos(a),
        dy = Math.sin(a),
        w = r(0.22, 0.29)
      const p = (k, z) => [x + d * dx * k * 0.92, -0.015 + dy * k, z - 0.35 * dx * k]
      f.curl(
        [p(0.056, 0.437), p(0.151, 0.446), p(w, 0.383)],
        [0.011, 0.031, 0.006],
        i % 3 === 1 ? 0x736b5e : i % 4 ? ash : 0xa29b8a,
        7,
        5
      )
    }
    f.oval([x, 0.005, 0.442], [0.143, 0.127, 0.05], dark, [0, d * 0.18], 24)
    eyes.oval([x, 0, 0.48], [0.091, 0.088, 0.029], 0xc6b451, [], 24)
    eyes.oval([x, -0.008, 0.498], [0.063, 0.066, 0.022], 0x1e1c18, [], 20)
    eyes.oval([x - 0.018, 0.019, 0.519], [0.01, 0.01, 0.006], pale, [], 11)
    for (let i = 0; i < 6; i++) {
      const y = 0.075 + i * 0.012
      f.curl(
        [
          [d * 0.017, 0.011 + i * 0.024, 0.506],
          [d * 0.174, y, 0.506],
          [d * 0.308, y + 0.029, 0.455],
          [d * 0.46, 0.147 + i * 0.019, 0.302],
        ],
        [0.012, 0.017, 0.019, 0.003],
        i === 0 ? dark : i % 2 ? ash : 0xa29b8a,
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
      umber,
      14
    )
  }
  for (let i = 0; i < 54; i++) {
    const x = r(-0.423, 0.423),
      y = r(0.195, 0.391),
      k = 1 - (x / 0.57) ** 2 - ((y - 0.015) / 0.46) ** 2
    if (k > 0.11)
      f.oval([x, y, 0.443 * Math.sqrt(k)], [0.011, 0.038, 0.014], ash, [-0.64, x, -0.8 * x], 7)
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
    (x, y) => color(0xbcb26e).lerp(color(dark), Math.max(0, -y * 4.9)),
    14
  )
  const gaze = eyes.mesh(w.paints[0])
  pivot.add(f.mesh(w.paints[0]), gaze)
  bird.voiceAnchor = new T.Object3D()
  bird.voiceAnchor.position.set(0, -0.082, 0.522)
  pivot.add(bird.voiceAnchor)
  bird.add(pivot)
  w.scene.add(bird)
  const visitor = new T.Vector3()
  w.animate.push((t, eye) => {
    const phase = t % 14.73
    const turn = pulse(phase, 4.56, 5.12, 5.49, 6.38)
    const glance = pulse(phase, 4.4, 4.96, 5.49, 6.38)
    let yaw = 0.19,
      pitch = -0.045
    if (eye && glance > 0) {
      bird.worldToLocal(visitor.copy(eye)).sub(pivot.position)
      const reach =
        T.MathUtils.smoothstep(visitor.z, 0.5, 1.8) *
        (1 - T.MathUtils.smoothstep(visitor.length(), 4.5, 7.2))
      const toward = Math.atan2(visitor.x, visitor.z) + 0.14
      const down = Math.atan2(-visitor.y, Math.hypot(visitor.x, visitor.z)) - 0.105
      yaw = T.MathUtils.lerp(yaw, T.MathUtils.clamp(toward, -0.22, 0.35), reach)
      pitch = T.MathUtils.lerp(pitch, T.MathUtils.clamp(down, -0.08, 0.19), reach)
    }
    pivot.rotation.set(0.105 + pitch * turn, -0.14 + yaw * turn, 0.082 - 0.038 * turn, 'YXZ')
    const lid = blink(t, 92)
    gaze.position.set(-0.008 + 0.062 * yaw * glance, -0.004 - 0.062 * pitch * glance - 0.013 * lid, 0)
    gaze.scale.y = 1 - 0.986 * lid
  })
}
