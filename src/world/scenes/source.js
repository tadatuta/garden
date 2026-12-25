import { Model } from '../art.js'
import { sweep } from '../sculpt.js'
import { color, clamp } from '../../paint.js'
import { cuts } from '../../foley.js'

// A black bird and two trailing quills are visible on the right spur.
// The unseen side, the grip of the feet and the call are interpretations.
export default function (w) {
  const model = (name) => new Model(w, 216, 546, name)
  const m = model('Длиннохвостая птица на выступе источника')
  const blue = (x, y, z) =>
    color(0x16151d).lerp(color(0x286376), clamp(0.21 + 0.6 * y - 0.35 * x + 0.1 * Math.sin(29 * z)))
  const shell = (x, y, z) =>
    color(0xa64c41).lerp(color(0xf8c29e), clamp(0.67 + 0.41 * y + 0.16 * Math.sin(19 * z)))
  const ink = 0x15151a,
    horn = 0x69432c
  // Coordinates relative to the tips of the toes. The spur roots in the globe.
  const base = [-2.99, -0.83, -0.21]
  const spur = m.curl(
    [base, [-2.19, -0.46, -0.08], [-1.03, 0.024, 0], [-0.35, 0.01, 0], [0.12, -0.19, 0]],
    [0.24, 0.2, 0.13, 0.09, 0.002],
    shell,
    32,
    12
  )
  m.wash(spur, [247, 484, 31, 13], 0.31)
  for (let i = 0; i < 3; i++) {
    const z = 0.11 * i
    m.curl(
      [base, [-2.14, -0.46, z], [-1.56, -0.23 * i, z], [-1.24 + 0.49 * i, 0.44 - 0.52 * i, z]],
      [0.19, 0.15, 0.084, 0.002],
      shell,
      17,
      9
    )
  }
  for (const d of [-1, 1]) {
    const z = d * 0.082
    m.curl(
      [
        [0.05, 0.37, z],
        [0.069, 0.21, z],
        [-0.235, 0.078, z],
        [-0.29, 0.064, z],
      ],
      [0.043, 0.03, 0.019, 0.014],
      horn,
      12
    )
    for (const k of [-1, 0, 1]) {
      const b = z + 0.043 * k
      m.curl(
        [
          [-0.25, 0.079, z],
          [-0.35, 0.079, b],
          [-0.4, 0.025, b],
          [-0.36, -0.043, b],
        ],
        [0.017, 0.014, 0.011, 0.002],
        horn,
        9,
        5
      )
    }
  }
  const body = sweep(
    m,
    [
      [0.13, 0.055, 0, 0.005],
      [0.084, 0.19, 0, 0.185, 0.15],
      [0.035, 0.4, 0, 0.252, 0.219],
      [0.062, 0.62, 0, 0.228, 0.21],
      [0.16, 0.91, 0, 0.125],
      [0.178, 1.065, 0, 0.1],
      [0.14, 1.16, 0, 0.014],
    ],
    blue,
    28
  )
  m.wash(body, [279, 475, 6, 17], 0.56)
  for (const d of [-1, 1]) {
    m.oval([0.075, 0.45, d * 0.152], [0.196, 0.358, 0.087], blue, [0, 0, 0.22], 18)
    for (let k = 0; k < 7; k++) {
      const x = 0.042 * k - 0.083,
        z = d * (0.244 - 0.006 * (k - 3) ** 2)
      sweep(
        m,
        [
          [x, 0.57, z * 0.94, 0.009],
          [x, 0.43, z, 0.052, 0.017],
          [x + 0.087, 0.18, z * 0.79, 0.041, 0.014],
          [x + 0.127, 0.01 - 0.041 * k, z * 0.49, 0.001],
        ],
        k % 2 ? blue : 0x182331,
        9
      )
    }
  }
  const bird = m.place(1.07, 0, 0, 4.65 * 1.07)
  bird.position.x += 5.06 * 1.07
  bird.position.z += 0.96 * 1.07
  function mount(part, parent, ...p) {
    const mesh = part.place()
    parent.add(mesh)
    mesh.position.set(...p)
    return mesh
  }
  const fan = model('Ниспадающие перья')
  for (let i = -3; i <= 3; i++) {
    const length = Math.abs(i) === 1 ? 3.47 + 0.12 * i : 1.86 - 0.26 * Math.abs(i)
    const z = 0.036 * i,
      x = 0.046 * i
    sweep(
      fan,
      [
        [0, 0.08, z, 0.04],
        [0.104 + x, -0.37, z, 0.069, 0.024],
        [0.083 + x, -length * 0.69, 2 * z, 0.034, 0.01],
        [-0.02 + x, -length, 3 * z, 0.001],
      ],
      i % 2 ? ink : 0x293539,
      10
    )
  }
  const tail = mount(fan, bird, 0.114, 0.214, 0)
  const skull = model('Голова длиннохвостой птицы')
  skull.oval([-0.055, 0.076, 0], [0.177, 0.136, 0.133], blue, [0, 0, -0.23], 22)
  for (const d of [-1, 1]) {
    skull.oval([-0.127, 0.092, d * 0.122], [0.036, 0.036, 0.012], 0xbd8844, [], 12)
    skull.oval([-0.13, 0.092, d * 0.132], [0.027, 0.027, 0.011], ink, [], 12)
    skull.oval([-0.14, 0.103, d * 0.14], [0.009, 0.009, 0.005], 0xffefd2, [], 8)
  }
  skull.curl(
    [
      [-0.16, 0.076, 0],
      [-0.279, 0.079, 0],
      [-0.456, 0.019, 0],
    ],
    [0.056, 0.034, 0.001],
    horn,
    15
  )
  const head = mount(skull, bird, 0.142, 1.028, 0)
  const lower = model('Подклювье')
  lower.curl(
    [
      [0, 0, 0],
      [-0.1, 0.008, 0],
      [-0.243, -0.01, 0],
    ],
    [0.037, 0.022, 0.001],
    ink,
    12
  )
  const beak = mount(lower, head, -0.19, 0.028, 0)
  const rate = 1.12
  head.userData.foley = {
    profile: ['warble', 16, 0.23, 13, rate],
    point: [-0.24, 0.04, 0],
    event: true,
  }
  let previous = 0
  w.animate.push((t) => {
    const phase = (t + 11) % 17.3
    if (phase < previous && phase < 0.25) w.cue?.('detail', head)
    previous = phase
    const j = phase * 20 * rate,
      envelope = cuts.warble[2],
      k = Math.floor(j)
    const call = (envelope[k] || 0) * (1 - j + k) + (envelope[k + 1] || 0) * (j - k)
    beak.rotation.z = 0.31 * call
    head.rotation.z = 0.083 * Math.sin(2.1 * t) - 0.16 * call
    head.rotation.y = 0.32 * Math.tanh(2 * Math.sin(1.17 * t))
    tail.rotation.x = 0.044 * Math.sin(1.54 * t) + 0.017 * Math.sin(2.31 * t)
    tail.rotation.z = 0.026 * Math.sin(1.31 * t - 0.7)
  })
}
