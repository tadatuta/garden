import { MathUtils } from 'three'
import { color } from '../../paint.js'
import { pulse, random } from '../rig.js'
import { sweep } from '../sculpt.js'
import { part } from './bank.js'

const scale = 0.00812
const ink = 0x18201b

// Trace the painted silhouette in palm.jpg. Depth is measured out from the wall.
const point = (x, y, depth) => [(x - 440) * scale, (193 - y) * scale, depth * scale]
const sections = (rows) =>
  rows.map(([x, y, z, width, depth]) => [...point(x, y, z), width * scale, depth * scale])

const legs = [
  {
    path: [
      [434, 169, 10, 4.1, 3.5],
      [440, 163, 9, 3.4, 3],
      [449, 159, 5, 2.7, 2.5],
      [450, 154, 1.25, 1.7, 1.25],
    ],
    toes: [
      [447, 145],
      [450.5, 141.5],
      [452, 146.5],
      [457.5, 146.5],
      [455.7, 150],
    ],
  },
  {
    path: [
      [436, 172, 11, 3.5, 3],
      [438, 180, 8, 2.5, 2.4],
      [439, 189, 4.5, 2.2, 2.1],
      [435.5, 194, 1.25, 1.9, 1.25],
    ],
    toes: [
      [426, 187.5],
      [423.5, 192.5],
      [427, 198.2],
      [431.5, 197.9],
      [435, 197.3],
    ],
  },
  {
    path: [
      [455, 207, 11, 4.9, 3.9],
      [449, 209, 9, 4.7, 3.7],
      [440, 210, 6.5, 3.6, 3.1],
      [440, 217, 3.5, 2.3, 2],
      [441, 221.5, 1.25, 1.6, 1.25],
    ],
    toes: [
      [431, 218],
      [429.6, 222.8],
      [435, 224.7],
      [439, 225.2],
      [443, 224.9],
    ],
  },
  {
    path: [
      [461, 211, 10, 5.2, 4.3],
      [467.5, 217.3, 9, 4, 3.2],
      [466.8, 224.4, 6.3, 2.4, 2.3],
      [464.8, 230.8, 3.5, 1.8, 1.6],
      [467.5, 237.7, 1.25, 1.6, 1.25],
    ],
    toes: [
      [473.4, 241.3],
      [471.4, 247.8],
      [468.1, 244.1],
      [466.1, 242.5],
      [464.7, 239.3],
    ],
  },
]

export function cliff(w, root) {
  const shade = color(ink)
  const pale = color(0x819491)
  const body = part(w, root, 'Чёрная ящерица', (f) => {
    sweep(
      f,
      sections([
        [426.7, 170.8, 10.2, 3.2, 3.1],
        [433, 169.3, 10.6, 4.5, 4.2],
        [440, 171.6, 11.2, 5.6, 5],
        [446.6, 176.7, 12, 7.3, 6.2],
        [450.8, 182.7, 12.8, 8.5, 7],
        [454, 189.4, 13, 9, 7.4],
        [456.6, 196.9, 12.6, 8.7, 7],
        [458.7, 204.1, 11.8, 8.1, 6.4],
        [460.1, 211.2, 10.5, 7, 5.3],
        [460.3, 218.5, 8.5, 4.55, 3.8],
        [458.7, 224.9, 6.6, 3.15, 2.8],
        [455.9, 232.9, 4.8, 2.45, 2.1],
        [452.1, 242.5, 3.6, 1.95, 1.65],
        [448.2, 252.9, 3, 1.55, 1.35],
        [445.3, 263.5, 2.6, 1.25, 1.1],
        [443.7, 274.4, 2.3, 1.05, 0.92],
        [443.8, 284.6, 2.05, 0.91, 0.8],
        [445.7, 296, 1.95, 0.84, 0.73],
        [447, 306.7, 1.8, 0.71, 0.65],
        [446.8, 315.7, 1.6, 0.61, 0.54],
        [444.7, 324, 1.4, 0.48, 0.42],
        [439.3, 333.1, 1.1, 0.12, 0.1],
      ]),
      (x, y, z, i) => {
        const edge = 1 - MathUtils.smoothstep(x + y * 0.53, 0.064, 0.088)
        const flank = pulse(y, -0.085, -0.055, 0.045, 0.12) * (1 - MathUtils.smoothstep(z, 0.085, 0.123))
        return shade
          .clone()
          .lerp(pale, edge * flank * 0.86)
          .multiplyScalar(0.73 + 0.28 * random(i, 32))
      },
      w.cpu ? 10 : 18
    )
  })

  part(w, root, 'Лапы на стене', (f) => {
    for (const { path, toes } of legs) {
      sweep(f, sections(path), ink, 9)
      const [x, y] = path.at(-1)
      f.oval(point(x, y, 1.25), [1.9 * scale, 1.55 * scale, 1.25 * scale], ink, [], 10)
      for (const [tx, ty] of toes) {
        const dx = tx - x,
          dy = ty - y
        sweep(
          f,
          sections([
            [x, y, 1.25, 0.82, 0.65],
            [x + 0.39 * dx, y + 0.4 * dy, 1.06, 0.61, 0.5],
            [tx - 0.18 * dx - 0.5, ty - 0.22 * dy, 0.62, 0.42, 0.38],
            [tx, ty, 0.13, 0.12, 0.13],
          ]),
          ink,
          6
        )
      }
    }
  })

  const joint = point(433, 170, 10.5)
  const head = part(
    w,
    root,
    'Морда ящерицы',
    (f) => {
      sweep(
        f,
        sections([
          [402.7, 181, 8.2, 0.33, 0.3],
          [405, 178, 8.8, 1.6, 1.25],
          [411, 175.2, 9.7, 2.7, 2.1],
          [418.3, 173.5, 10.7, 3.75, 3.1],
          [424, 170.8, 11, 4.1, 3.55],
          [429.9, 170.2, 10.7, 3.6, 3.4],
          [435, 170.5, 10.4, 3.35, 3.1],
        ]),
        (x, y, z, i) => shade.clone().multiplyScalar(0.68 + 0.23 * random(i, 2)),
        14
      )
      f.oval(point(419, 171.9, 13.12), [0.92 * scale, 0.69 * scale, 0.63 * scale], 0x424c3d, [], 10)
      f.oval(point(418.6, 171.9, 13.64), [0.59 * scale, 0.45 * scale, 0.27 * scale], 0x090d0c, [], 8)
      for (const shape of f.shapes) shape.translate(-joint[0], -joint[1], -joint[2])
    },
    ...joint
  )

  let previous
  w.animate.push((t) => {
    const phase = t % 18.3
    const look = pulse(phase, 4.4, 5.13, 5.45, 6.7)
    body.scale.z = 1 + 0.018 * Math.sin(t * 2.3)
    head.rotation.z = 0.087 * look
    head.rotation.y = 0.061 * look
    if (previous < 5.13 && phase >= 5.13 && phase < 5.31) w.cue?.('bristle', head)
    previous = phase
  })
}
