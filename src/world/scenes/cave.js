import { Model, ivory } from '../art.js'
import { actorAt, study } from '../acting.js'
import { pulse } from '../rig.js'
import { sweep, placeParts } from '../sculpt.js'
import { color, clamp } from '../../paint.js'

// Two silhouettes on the glass. The lower oval in the painting is read as a lip.
function perch(w, m, upper) {
  const y = upper ? 3.846 : 2.726,
    radius = upper ? 0.524 : 0.562
  const a = upper ? -0.58 : 0.32,
    yaw = upper ? Math.PI + a : a
  const root = [-2.32 + 0.052 * y + radius * Math.sin(a), y, 3.6 + radius * Math.cos(a)]
  const start = m.shapes.length
  const blue = upper ? 0x194558 : 0x30778a,
    black = 0x151d1c
  const plumage = (x, h) => color(0x0c212e).lerp(color(blue), clamp((h - 0.14) * 5))
  const breast = (x, h) => {
    const warm = color(0xab6951).lerp(color(0xd9b795), clamp((x - 0.045) * 8))
    return warm.lerp(plumage(x, h), clamp((h - 0.161 - 0.41 * x) * 17))
  }
  const foldedWing = (x, h) =>
    color(0x112c36).lerp(color(0x286d76), clamp((h - 0.15) * 5 + (x + 0.08) * 0.8))
  const coverts = upper ? [plumage, blue] : [foldedWing, 0x235669]
  const body = sweep(
    m,
    [
      [-0.35, 0.142, 0, 0],
      [-0.185, 0.183, 0, 0.084, 0.074],
      [-0.05, 0.22, 0, 0.131, 0.104],
      [0.084, 0.25, 0, 0.123, 0.102],
      [0.16, 0.288, 0, 0.08, 0.075],
      [0.208, 0.29, 0, 0],
    ],
    upper ? plumage : breast,
    16
  )
  m.wash(body, upper ? [1270, 845, 8, 5] : [1273, 874, 8, 5], upper ? 0.44 : 0.28)
  if (upper) m.oval([0.087, 0.185, 0], [0.104, 0.047, 0.079], 0xcab889, [0, 0, 0.56], 12)
  for (const s of [-1, 1]) {
    const f = s * 0.046
    m.curl(
      [
        [0.048, 0.13, f],
        [-0.019, 0.067, f],
        [0.012, 0, f],
      ],
      [0.018, 0.011, 0.008],
      0x99653b,
      7,
      5
    )
    for (const j of [-1, 1])
      m.curl(
        [
          [0.012, 0, f],
          [0.035 * j, -0.004, f + j * 0.01],
          [0.065 * j, -0.032, f + j * 0.017],
        ],
        [0.009, 0.007, 0.002],
        0xc39c66,
        6,
        5
      )
    if (upper) {
      m.oval([-0.056, 0.264, 0.083 * s], [0.196, 0.09, 0.044], plumage, [0, 0, 0.31], 13)
    } else {
      // The painted fold narrows into the tail, leaving a strip of warm breast exposed.
      sweep(
        m,
        [
          [-0.335, 0.149, s * 0.043, 0],
          [-0.234, 0.206, s * 0.086, 0.039, 0.023],
          [-0.091, 0.257, s * 0.105, 0.066, 0.035],
          [0.035, 0.283, s * 0.091, 0.055, 0.032],
          [0.105, 0.265, s * 0.066, 0],
        ],
        foldedWing,
        w.cpu ? 8 : 12
      )
    }
    for (let k = 0; k < 5; k++) {
      const tail = upper ? 0.29 : -0.043
      const x = -0.57 + k * 0.03
      if (k < 2)
        sweep(
          m,
          [
            [-0.15, 0.202, f, 0.012, 0.03],
            [-0.34, 0.159 + tail * 0.32, f, 0.021, 0.038],
            [x, tail + k * 0.024, f * 1.36, 0.005, 0.018],
            [x - 0.03, tail + k * 0.026, f * 1.34, 0],
          ],
          k ? blue : upper ? black : 0x1a4055,
          8
        )
      const h = 0.32 - k * (upper ? 0.031 : 0.024)
      sweep(
        m,
        [
          [0.048, h, s * 0.11, 0],
          [-0.121, h - 0.049, s * (upper ? 0.119 : 0.13), 0.025, 0.014],
          [-0.216, h - 0.073, s * 0.086, 0.018, 0.009],
          [-0.347 + k * 0.028, h - 0.116, s * 0.041, 0],
        ],
        coverts[k % 2],
        8
      )
    }
  }
  placeParts(m, start, root, [0, yaw, 0])
  const head = new Model(w, 1305, 939, upper ? 'Птица над горлышком' : 'Птица на стекле')
  head.oval(
    [0.012, 0.016, 0],
    [0.123, 0.108, 0.099],
    (x, h) => color(black).lerp(color(blue), clamp(h * 10)),
    [],
    16
  )
  for (const s of [-1, 1]) {
    head.oval([0.055, 0.034, s * 0.092], [0.02, 0.02, 0.011], 0xb99454, [], 10)
    head.oval([0.056, 0.035, s * 0.097], [0.014, 0.016, 0.011], black, [], 9)
    head.oval([0.06, 0.04, s * 0.107], [0.004, 0.004, 0.003], ivory, [], 6)
    head.rod(
      [0.096, 0.006 * s, 0],
      [upper ? 0.258 : 0.21, -0.037 + s * 0.003, 0],
      s > 0 ? 0.027 : 0.021,
      0.002,
      s > 0 ? black : 0x956535
    )
  }
  const bird = head.place(1, yaw)
  bird.position.x += root[0] + Math.cos(yaw) * 0.158
  bird.position.y += root[1] + 0.303
  bird.position.z += root[2] - Math.sin(yaw) * 0.158
  if (!upper) bird.userData.foley = { profile: ['warble', 7, 0.064, 22, 1.14], point: [0.17, 0, 0] }
  w.animate.push((t) => {
    const phase = t * (upper ? 1.12 : 1.47) + a
    bird.rotation.set(
      0,
      yaw + 0.26 * Math.tanh(Math.sin(phase) * 4),
      (upper ? -0.67 : 0.02) - 0.24 * Math.max(0, Math.cos(phase * 2)) ** 12,
      'YXZ'
    )
  })
}
export default function (w) {
  // The face above the pointing hand dips first. The seated figure looks up a beat later.
  study(
    w,
    1294,
    956,
    (t) => {
      const s = t % 19.4
      const check = pulse(s, 2.3, 3.1, 4.0, 5.5)
      const returnGaze = pulse(s, 5.0, 5.7, 6.2, 7.4)
      return {
        yaw: 0.068 * check - 0.029 * returnGaze,
        pitch: 0.054 * check,
        incline: 0.031 * pulse(s, 2.59, 3.48, 3.97, 5.24),
        rightCurl: -0.13 * pulse(s, 2.77, 3.53, 4.1, 5.12),
        fix: 0.32 * check + 0.13 * returnGaze,
        brow: 0.16 * check,
        smile: 0.083 * returnGaze,
        breath: 0.14 * pulse(s, 2.1, 2.9, 3.2, 4.5),
      }
    },
    actorAt(w, 1315, 951)
  )
  study(
    w,
    1315,
    951,
    (t) => {
      const s = t % 19.4
      const notice = pulse(s, 3.15, 3.8, 4.2, 5.1)
      const soften = pulse(s, 4.3, 5.05, 5.7, 6.9)
      return {
        fix: 0.27 * notice + 0.11 * soften,
        part: 0.13 * notice,
        rightCurl: 0.16 * notice - 0.083 * soften,
        brow: 0.22 * notice - 0.055 * soften,
        smile: -0.078 * notice + 0.13 * soften,
        breath: 0.24 * pulse(s, 3.55, 4.4, 4.65, 6.25),
      }
    },
    actorAt(w, 1294, 956)
  )
  const cave = w.scene.getObjectByName('Зелёный грот')
  if (!cave) return
  const m = new Model(w, 1305, 939, 'Обод стекла и две синие птицы')
  m.ring([-2.18, 2.69, 3.6], 0.562, 0.039, (x, y) =>
    color(0x515b48).lerp(color(ivory), clamp((y - 2.69) * 13 + 0.56))
  )
  for (const up of [true, false]) perch(w, m, up)
  const wall = (a, h) => [
    -2.32 + h * 0.052 + Math.sin(a) * (0.66 - 0.037 * h),
    h,
    3.6 + Math.cos(a) * (0.66 - 0.037 * h),
  ]
  for (const a of [-0.98, -0.2, 0.67, 1.72, 3.1]) {
    m.curl(
      [3.66, 3.14, 2.73, 1.87, 0.3].map((h) => wall(a, h)),
      [0.004, 0.014, 0.003, 0.01, 0.002],
      0xb9c8ae,
      12,
      5
    )
  }
  const vine = (i) => wall(i * 0.094 - 1.65, 1.16 + 0.046 * i + 0.13 * Math.cos(i * 0.28))
  m.curl(
    Array.from({ length: 19 }, (_, i) => vine(i * 2)),
    [0.008, 0.021, 0.017, 0.004],
    0x595025,
    32,
    5
  )
  for (let i = 0; i < 36; i++) {
    const [x, h, z] = vine(i)
    m.oval(
      [x, h + 0.041 * (i % 2 ? 1 : -1), z],
      [0.044, 0.08, 0.021],
      i % 3 ? 0x525020 : 0x979137,
      [0.36, i * 0.094 - 1.65, Math.sin(i * 3.42)],
      8
    )
  }
  m.place()
}
