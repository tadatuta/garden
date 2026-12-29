import { clamp, color } from '../paint.js'
import { Model } from './art.js'
import { fitPads } from './footing.js'
import { crossedCue } from './events.js'
import { terrainY } from './grove.js'
import { X, Z } from './map.js'
import { pulse } from './rig.js'
import { sweep } from './sculpt.js'

// At (295,247), immediately left of the long-necked doe, a white rump,
// ochre back, white belly and hind legs disappear behind the hill.
// The lowered neck and the position of the hidden muzzle are inferred.
export function grazingDoe(w, site) {
  const [u, v, size, yaw, , coat, name] = site
  const m = new Model(w, u, v, name)
  const hair = (x, y, z) =>
    color(coat)
      .lerp(color(0xefe0b2), 0.83 * clamp((1.23 - y) * 3.92))
      .multiplyScalar(0.94 + 0.092 * Math.sin(35 * y + 11 * x + 7 * z))
  const hoof = 0x382614
  sweep(
    m,
    [
      [-1.08, 1.25, 0, 0.006, 0.006],
      [-1.015, 1.25, 0, 0.243, 0.219],
      [-0.82, 1.26, 0, 0.379, 0.318],
      [-0.61, 1.27, 0, 0.39, 0.338],
      [-0.365, 1.28, 0, 0.337, 0.292],
      [-0.109, 1.237, 0, 0.37, 0.32],
      [0.138, 1.202, 0, 0.413, 0.327],
      [0.405, 1.187, 0, 0.409, 0.326],
      [0.609, 1.166, 0, 0.34, 0.292],
      [0.78, 1.114, 0, 0.256, 0.22],
      [0.847, 1.112, 0, 0.111, 0.146],
      [0.868, 1.101, 0, 0.006, 0.006],
    ],
    hair,
    w.cpu ? 16 : 27
  )
  m.oval([-1.078, 1.26, 0], [0.066, 0.146, 0.082], 0xe2cf9a, [0, 0, -0.47], 12)
  for (const d of [-1, 1]) {
    for (const hind of [true, false]) {
      const step = (hind ? -0.146 : 0.125) * d
      const x = (hind ? -0.81 : 0.574) + step
      const leg = hind
        ? [
            [-0.756, 1.286, 0.191],
            [-0.717, 1.09, 0.228],
            [-0.602, 0.85, 0.146],
            [-0.742 + step * 0.33, 0.652, 0.075],
            [x - 0.096, 0.519, 0.066],
            [x - 0.065, 0.355, 0.042],
          ]
        : [
            [0.51, 1.264, 0.134],
            [0.546, 1.05, 0.159],
            [0.436, 0.837, 0.109],
            [0.523 + step * 0.63, 0.611, 0.059],
            [x, 0.478, 0.066],
            [x, 0.341, 0.04],
          ]
      leg.push([x - 0.034, 0.18, 0.036], [x - 0.023, 0.13, 0.049], [x + 0.008, 0.081, 0.036])
      sweep(
        m,
        leg.map(([a, y, r]) => [a, y, d * (0.235 - 0.03 * y), r, r * 0.79]),
        (_, y) => color(coat).lerp(color(hoof), clamp(0.91 - y)),
        w.cpu ? 10 : 14
      )
      m.oval([x + 0.022, 0.046, d * 0.232], [0.081, 0.048, 0.059], hoof, [0, 0, -0.09], 10)
    }
  }
  const body = m.place(size, yaw, 0.74, terrainY(w.ground, X(u), Z(v)))
  fitPads(w.ground, body, 0.094, 0.58, -0.003)
  const h = new Model(w, u, v, 'Опущенная голова лани')
  sweep(
    h,
    [
      [0, 0, 0, 0.274, 0.195],
      [0.21, -0.053, 0, 0.224, 0.174],
      [0.347, -0.191, 0, 0.191, 0.15],
      [0.485, -0.416, 0, 0.166, 0.128],
      [0.562, -0.548, 0, 0.125, 0.127],
      [0.672, -0.628, 0, 0.157, 0.142],
      [0.764, -0.694, 0, 0.159, 0.136],
      [0.916, -0.832, 0, 0.106, 0.09],
      [1.038, -0.944, 0, 0.076, 0.087],
      [1.084, -0.967, 0, 0.012, 0.013],
    ],
    (x, y, z) => color(coat).lerp(color(0xc4aa76), clamp(-y * 0.53 - 0.31 * Math.sin(16 * x + 12 * z))),
    w.cpu ? 13 : 22
  )
  h.oval([1.05, -0.941, 0], [0.054, 0.042, 0.083], hoof, [0, 0, -0.66], 11)
  for (const d of [-1, 1]) {
    h.oval([0.816, -0.671, d * 0.124], [0.045, 0.029, 0.019], 0x1b130b, [], 10)
    h.oval([0.83, -0.663, d * 0.14], [0.009, 0.008, 0.004], 0xeee1bd, [], 7)
    h.oval([0.607, -0.459, d * 0.207], [0.079, 0.177, 0.066], coat, [d * 0.811, 0, 0.36], 11)
    h.oval([0.652, -0.439, d * 0.231], [0.038, 0.128, 0.047], 0x63442c, [d * 0.811, 0, 0.36], 10)
  }
  const head = h.place()
  body.add(head)
  head.position.set(0.566, 1.127, 0)
  const period = 12.76
  let prev = -Infinity
  w.animate.push((t) => {
    const s = t % period
    head.rotation.y = 0.08 * Math.sin(1.57 * t)
    head.rotation.z = 0.186 + 0.028 * Math.sin(3.81 * t) + 0.221 * pulse(s, 3.76, 4.43, 5.28, 7.04)
    if (crossedCue(prev, t, period, 3.85, 0.25) != null) w.cue?.('bristle', head)
    prev = t
  })
}
