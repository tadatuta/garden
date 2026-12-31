import { nativeHead } from '../nativeHead.js'
import { supporting } from '../cast.js'
import { MathUtils } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, attach, bind, pivot, pulse } from '../rig.js'
import { join, placeParts, sweep } from '../sculpt.js'

// Museum image, x 37189–37320, y 2074–2169. Work in millimetres about
// the tread. The dark wedge below the raised fist is read as a short staff.
const { smoothstep } = MathUtils
const waist = [9, 193, 0],
  nape = [-133, 333, 0]
const high = [-77, 345, -68],
  low = [-79, 307, 69]
const wrist = [-354, 186, 90],
  grip = [-330, 444, -64]
const soot = color(0x121318),
  glaze = color(0x4b3830),
  ash = color(0x5e5b4e)
const hide = (x, y, z) => {
  const stroke = fb(0.044 * x + 0.013 * y, 0.071 * z - 0.024 * y)
  return soot
    .clone()
    .lerp(glaze, 0.22 + 0.16 * stroke + 0.12 * Math.sin(y * 0.034 - z * 0.027))
    .multiplyScalar(0.89 + 0.23 * fb(0.082 * x, 0.064 * y + 0.012 * z))
}
const horn = (x, y, z) => hide(x, y, z).lerp(ash, 0.26 + 0.14 * fb(0.1 * x, 0.1 * (y + z)))
const ridge = (x, y) => Math.exp(-x * x - y * y)

function back(m) {
  // Continue the raised shoulder through the sunken loin to the crouched hips.
  const g = sweep(
    m,
    [
      [26, 123, 0, 0],
      [26, 134, 0, 34, 45],
      [23, 154, 0, 57, 63],
      [18, 177, 0, 67, 73],
      [13, 201, 0, 62, 64],
      [9, 221, 0, 56, 57],
      [2, 241, 0, 56, 58],
      [-6, 260, 0, 60, 64],
      [-17, 280, 0, 66, 71],
      [-32, 299, 0, 73, 79],
      [-50, 315, 0, 75, 84],
      [-70, 326, 0, 73, 86],
      [-92, 334, 0, 63, 79],
      [-111, 337, 0, 51, 62],
      [-130, 335, 0, 41, 47],
      [-156, 325, 0, 34, 34],
      [-184, 314, 0, 0],
    ],
    0,
    m.world.cpu ? 16 : 32
  )
  const { position: p, color: dye } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const rear = smoothstep(x + 0.68 * y, 138, 198)
    const blade = ridge((Math.abs(z) - 39) / 22, (x + 43) / 58)
    const notch = ridge(z / 12, (y - 274) / 107)
    const fold = ridge((y - 226) / 16, (Math.abs(z) - 39) / 19)
    const relief = rear * (7 * blade - 4 * notch - 3 * fold)
    p.setXYZ(i, x + 0.7 * relief, y + smoothstep(y, 229, 335) * relief, z)
    hide(x, y, z)
      .lerp(ash, 0.31 * blade * rear)
      .multiplyScalar(1 - 0.32 * notch - 0.18 * fold)
      .toArray(dye.array, 3 * i)
  }
  g.computeVertexNormals()
  join(g, [21, 167, 0], [95, 72, 104])
  bind(g, 0, 1, (_, y) => smoothstep(y, 166, 278))
}

function face(m) {
  const start = m.shapes.length
  const skull = sweep(
    m,
    [
      [-132, 334, 0, 0],
      [-145, 327, 0, 36, 36],
      [-164, 319, 0, 52, 46],
      [-185, 308, 0, 57, 49],
      [-203, 295, 0, 51, 45],
      [-218, 281, 0, 37, 33],
      [-231, 269, 0, 24, 25],
      [-247, 261, 0, 12, 16],
      [-254, 257, 0, 0],
    ],
    hide,
    m.world.cpu ? 16 : 28
  )
  nativeHead(skull, supporting(), [-185, 306, 0], -1)
  for (const s of [-1, 1]) {
    // Small pinnae fold back into the contour of the shoulders.
    sweep(
      m,
      [
        [-168, 335, s * 32, 9, 5],
        [-161, 351, s * 36, 13, 7],
        [-154, 371, s * 41, 10, 5],
        [-157, 391, s * 47, 0],
      ],
      horn,
      9
    )
    m.oval([-211, 310, s * 39], [13, 8, 6], 0x0e0b0c, [0, 0, 0.5], 14)
    m.oval([-215, 309, s * 42], [6, 4, 3], 0x937044, [0, 0, 0.48], 12)
    m.oval([-217, 308, s * 44], [2.9, 3, 1.6], 0x16120f, undefined, 10)
    m.curl(
      [
        [-230, 306, s * 26],
        [-215, 319, s * 39],
        [-201, 324, s * 43],
        [-184, 322, s * 43],
      ],
      [1, 6, 7, 1],
      horn,
      12,
      8
    )
    m.curl(
      [
        [-241, 263, s * 12],
        [-227, 260, s * 20],
        [-208, 261, s * 24],
      ],
      [1, 2, 0],
      0x0b090a,
      9,
      6
    )
  }
  m.oval([-244, 270, 0], [12, 9, 17], horn, [0, 0, 0.52], 14)
  assign(m, start, 2)
}

function legs(m, slope) {
  for (const s of [-1, 1]) {
    const front = s > 0
    const x = front ? -55 : 107,
      y = x * slope,
      z = s * 75
    const hip = [front ? 0 : 29, 181, s * 46]
    const thigh = sweep(
      m,
      [
        [hip[0] + 47, 195, s * 41, 0],
        [hip[0] + 27, 193, s * 47, 40, 41],
        [...hip, 52, 51],
        [front ? -54 : 3, front ? 153 : 161, s * 69, 53, 42],
        [front ? -104 : -21, front ? 118 : 146, s * 91, 41, 32],
        [front ? -147 : -46, front ? 86 : 128, s * 102, 26, 23],
        [front ? -161 : -60, front ? 76 : 118, s * 104, 18, 15],
        [front ? -169 : -66, front ? 71 : 112, s * 104, 0],
      ],
      hide,
      m.world.cpu ? 10 : 18
    )
    join(thigh, hip, [82, 84, 66])
    bind(thigh, 0)
    const knee = front ? [-147, 86, 102] : [-46, 128, -102]
    const shin = sweep(
      m,
      [
        [knee[0] - 21, knee[1] + 6, knee[2], 0],
        [knee[0] - 14, knee[1] + 5, knee[2], 17, 16],
        [...knee, 24, 22],
        [knee[0] + 31, knee[1] - 19, s * 102, 28, 23],
        [x - 24, y + 50, s * 85, 19, 16],
        [x - 4, y + 38, z, 15, 13],
        [x + 3, y + 27, z, 14, 13],
        [x + 4, y + 15, z, 10, 11],
        [x + 3, y + 11, z, 0],
      ],
      hide,
      m.world.cpu ? 10 : 16
    )
    for (const g of [thigh, shin]) join(g, knee, [43, 40, 38])
    bind(shin, 0)
    // Flatten each pad and the three splayed toes on the same inclined plane.
    const start = m.shapes.length
    m.oval([x - 17, 12, z], [39, 17, 20], hide, [0, 0, 0.1], 18)
    for (const d of [-1, 0, 1]) {
      const end = x - 85 + 10 * d * d
      m.curl(
        [
          [x - 35, 11, z + 12 * d],
          [x - 55, 8, z + 14 * d],
          [end + 8, 4, z + 19 * d],
          [end, 5, z + 20 * d],
        ],
        [5, 6, 5, 0],
        horn,
        10,
        8
      )
    }
    for (const g of m.shapes.slice(start)) {
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, p.getY(i)) + slope * p.getX(i))
      g.computeVertexNormals()
      bind(g, 0)
    }
  }
}

function arms(m) {
  const sides = m.world.cpu ? 10 : 16
  const near = sweep(
    m,
    [
      [-49, 318, 48, 0],
      [...low, 34, 32],
      [-113, 276, 92, 31, 25],
      [-154, 251, 112, 24, 20],
      [-201, 225, 117, 17, 15],
      [-233, 215, 115, 20, 17],
      [-290, 195, 104, 15, 12],
      [...wrist, 10, 10],
      [-371, 185, 88, 6],
    ],
    hide,
    sides
  )
  bind(near, 1, 3, (x) => smoothstep(-x, 65, 126))
  const start = m.shapes.length
  sweep(
    m,
    [
      [-339, 188, 93, 0],
      [...wrist, 11, 10],
      [-376, 184, 82, 15, 22],
      [-398, 190, 79, 11, 24],
      [-410, 192, 78, 0],
    ],
    hide,
    sides
  )
  for (let i = 0; i < 4; i++) {
    const z = 60 + i * 12,
      end = -485 + 6 * (i - 1) ** 2
    bind(
      m.curl(
        [
          [-390, 188, z],
          [-416, 195, z + 2 * i - 4],
          [end + 27, 202 + 4 * i, z + 5 * i - 10],
          [end + 10, 203 + 5 * i, z + 7 * i - 15],
          [end, 196 + 6 * i, z + 8 * i - 17],
        ],
        [5.6, 5.5, 4, 3, 0],
        horn,
        13,
        7
      ),
      4,
      5,
      (x) => smoothstep(-x, 397, 450)
    )
  }
  m.curl(
    [
      [-372, 189, 67],
      [-388, 203, 49],
      [-406, 215, 38],
      [-419, 214, 36],
    ],
    [9, 7, 5, 0],
    horn,
    11,
    7
  )
  assign(m, start, 4)
  const far = sweep(
    m,
    [
      [-53, 325, -48, 0],
      [...high, 31, 30],
      [-113, 374, -92, 27, 25],
      [-157, 390, -116, 21, 17],
      [-191, 400, -124, 16, 15],
      [-225, 411, -119, 20, 17],
      [-263, 419, -96, 17, 15],
      [-299, 431, -78, 12, 11],
      [-313, 431, -70, 5],
    ],
    hide,
    sides
  )
  bind(far, 1, 6, (x) => smoothstep(-x, 64, 139))
  // The shaft, thumb and hooked fingers all share the wrist transform.
  const fist = m.shapes.length
  sweep(
    m,
    [
      [0, 37, 0, 0],
      [0, 31, 0, 9],
      [0, 22, 0, 10],
      [0, -27, 0, 10],
      [-3, -56, 1, 16],
      [3, -98, 0, 10],
      [-2, -135, 4, 9],
      [0, -196, 7, 14],
      [1, -242, 4, 9],
      [12, -259, 3, 5],
      [21, -276, 3, 0],
    ],
    (x, y, z) => color(0x17100e).lerp(glaze, 0.25 + 0.26 * fb(0.24 * x + 0.013 * y, 0.13 * z)),
    sides
  )
  m.oval([19, 0, -6], [10, 24, 15], hide, [0, 0, 0.12], 16)
  for (const y of [-16.5, -5.5, 5.5, 16.5]) {
    m.curl(
      [
        [15, y, -8],
        [4, y, -14],
        [-10, y, -10],
        [-14, y, 3],
        [-7, y, 12],
        [0, y, 12],
      ],
      [5, 5, 5, 4.7, 4, 1],
      horn,
      16,
      7
    )
  }
  m.curl(
    [
      [17, 7, 4],
      [17, 10, 12],
      [12, 8, 21],
      [3, 0, 24],
      [-8, -7, 21],
    ],
    [6, 6, 6, 5, 0],
    hide,
    12,
    8
  )
  placeParts(m, fist, grip, [0, 0, -0.74])
  assign(m, fist, 7)
}

function watch({ b }, t) {
  const s = t % 21
  const breath = Math.sin((5 * TAU * s) / 21)
  const lift = pulse(s, 6.4, 7.18, 7.73, 9.45)
  const lean = pulse(s, 12.76, 13.81, 14.42, 16.43)
  const nod = pulse(s, 13.31, 14.12, 14.27, 15.68)
  const close = pulse(s, 7.01, 7.69, 8.03, 9.64) + pulse(s, 13.77, 14.71, 15.34, 16.87)
  pivot(b[1], b[0], waist, 0.014 * lift, 0, 0.014 * breath - 0.047 * lift + 0.057 * lean)
  pivot(b[2], b[1], nape, 0, 0.084 * lift - 0.061 * lean, 0.025 * breath - 0.093 * lift + 0.138 * nod)
  pivot(b[3], b[1], low, 0, -0.057 * lean, 0.096 * lift - 0.042 * lean)
  pivot(b[4], b[3], wrist, 0, 0, -0.15 * lift + 0.11 * nod)
  pivot(b[5], b[4], [-398, 190, 79], 0, 0, -0.28 * close)
  pivot(b[6], b[1], high, 0, 0.074 * lift, -0.062 * lift + 0.023 * lean)
  pivot(b[7], b[6], grip, 0, 0, 0.115 * lift - 0.089 * lean - 0.022 * breath)
}

export function eastBeam(w, span) {
  const dx = 0.84
  const m = new Model(w, (span.left + span.right) / 2, span.v, 'Согнутая фигура над правым пожаром')
  back(m)
  face(m)
  legs(m, span.slope)
  arms(m)
  const o = m.place(0.001, 0, 0, span.y + dx * span.slope)
  o.position.x += dx
  o.material = w.flesh
  return attach(w, o, watch, { key: 'east-beam' })
}
