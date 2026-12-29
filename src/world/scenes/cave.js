import { cuts } from '../../foley.js'
import { cueCycle, cueOffset, cueSpeed } from '../events.js'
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
    // The feet straddle the tangent of the narrow lip. Curl the toes
    // across its rounded section while the breast moves above them.
    const foot = 0.012 + s * 0.034
    m.curl(
      [
        [0.048, 0.13, f],
        [-0.019, 0.067, f],
        [foot, 0.006, 0.002 * s],
      ],
      [0.018, 0.011, 0.008],
      0x99653b,
      7,
      5
    )
    for (const j of [-1, 1])
      m.curl(
        [
          [foot, 0.006, 0.002 * s],
          [foot + 0.012 * j, -0.004, 0.027 * j],
          [foot + 0.02 * j, -0.032, 0.042 * j],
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
    if (!upper && s === -1) continue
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
  let bill
  const cue = [22, 1.92],
    rate = 1.14,
    cueSeed = 1305939
  if (!upper) {
    const lower = new Model(w, 1305, 939, 'Подклювье птицы на стекле')
    lower.rod([0, 0, 0], [0.114, -0.034, 0], 0.021, 0.002, 0x956535)
    bill = lower.place()
    bird.add(bill)
    bill.position.set(0.096, -0.006, 0)
    bird.userData.foley = {
      profile: ['warble', 7, 0.064, cue[0], rate],
      point: [0.17, -0.03, 0],
      cue,
      cueSeed,
    }
  }
  w.animate.push((t) => {
    if (bill) {
      // Same take and pitch as the spatial voice, including later variations.
      // Ease into the non-zero first sample with the upcoming call's pitch.
      const age = cueOffset(t, cue, 0.05)
      const sample = age * 20 * rate * cueSpeed(cueSeed, cueCycle(t + 0.05, ...cue))
      const envelope = cuts.warble[2],
        i = Math.floor(sample)
      const gape = (envelope[i] ?? 0) * (1 - (sample - i)) + (envelope[i + 1] ?? 0) * (sample - i)
      bill.rotation.z = -0.37 * gape
    }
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
  m.place()
}
