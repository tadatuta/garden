import { Vector3 } from 'three'
import { Model, ink, cream } from '../art.js'
import { actorAt, study } from '../acting.js'
import { pulse } from '../rig.js'
import { clamp, color } from '../../paint.js'

// The fork under the feet crosses the rose-coloured fruit. Work in the
// same atlas units as the owl, about the low point of the bough.
export default function (w) {
  // The lower pair glance up and then catch each other's eye. The outward
  // figures follow the cherries on their own side after the wing stretch.
  const wingBeat = (t, start, full, release, end) => pulse(t % 13.12, start, full, release, end)
  const left = actorAt(w, 1262, 747)
  const right = actorAt(w, 1274, 747)
  const fruit = w.scene.getObjectByName('Ветви и плоды совы')
  const leftCherry = fruit?.localToWorld(new Vector3(-3.25, 4.42, -0.41))
  const rightCherry = fruit?.localToWorld(new Vector3(2.81, 4.9, -1.28))
  study(
    w,
    1262,
    747,
    (t) => {
      const up = wingBeat(t, 0.43, 1.16, 1.91, 2.72)
      const across = wingBeat(t, 2.38, 2.98, 3.34, 4.02)
      return {
        pitch: -0.052 * up + 0.019 * across,
        yaw: 0.046 * across,
        brow: 0.15 * up,
        breath: -0.13 * up + 0.2 * wingBeat(t, 2.71, 3.39, 3.67, 4.6),
        fix: 0.42 * across,
      }
    },
    right
  )
  study(
    w,
    1274,
    747,
    (t) => {
      const up = wingBeat(t, 0.89, 1.54, 2.23, 3.06)
      const across = wingBeat(t, 2.86, 3.4, 3.8, 4.53)
      return {
        pitch: -0.038 * up,
        yaw: -0.04 * across,
        brow: 0.1 * up,
        smile: 0.08 * across,
        breath: 0.15 * across,
        fix: 0.42 * across,
        squint: 0.12 * up,
      }
    },
    left
  )
  study(
    w,
    1259,
    742,
    (t) => ({
      brow: 0.11 * wingBeat(t, 1.26, 1.89, 2.43, 3.18),
      breath: 0.14 * wingBeat(t, 2.65, 3.33, 3.62, 4.5),
      fix: 0.4 * wingBeat(t, 1.69, 2.22, 2.93, 3.65),
    }),
    leftCherry
  )
  study(
    w,
    1277,
    742,
    (t) => ({
      brow: -0.08 * wingBeat(t, 1.66, 2.16, 2.59, 3.24),
      breath: 0.16 * wingBeat(t, 3.25, 3.85, 4.16, 4.98),
      fix: 0.38 * wingBeat(t, 2.12, 2.69, 3.26, 4.12),
      part: 0.16 * wingBeat(t, 2.87, 3.43, 3.76, 4.47),
    }),
    rightCherry
  )

  const perch = new Model(w, 1268, 745, 'Развилка под лапами совы')
  const spray = new Model(w, 1268, 745, 'Синие трилистники на ветке')
  const bark = (x, y, z) =>
    color(0x77752d).multiplyScalar(0.8 + 0.18 * Math.sin(x * 0.27 + y * 0.5) + 0.028 * z)
  const fork = perch.curl(
    [
      [-36, 16, -14],
      [-27, 6, -5],
      [-11, 1, 0],
      [0, 0, 0],
      [11, 1, 0],
      [24, 5, -6],
      [39, 2, -15],
    ],
    [0.15, 1, 1.74, 2.05, 1.77, 1.36, 0.22],
    0x77752d,
    36,
    10
  )
  // Olive strokes follow the fork along its length and around its far side.
  const { position, normal, color: pigment } = fork.attributes
  const underside = color(0x383a20),
    flank = color(0x777634),
    crest = color(0xaca25d),
    shade = underside.clone()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      up = normal.getY(i),
      angle = Math.atan2(normal.getZ(i), up)
    const grain = Math.cos(3 * angle + 0.39 * Math.sin(x * 0.13))
    const light = clamp(0.62 + 0.46 * up + 0.12 * grain)
    const ridge = clamp((up - 0.35) / 0.65) * (0.57 + 0.17 * Math.sin(x * 0.17))
    shade.copy(underside).lerp(flank, light).lerp(crest, ridge)
    pigment.setXYZ(i, shade.r, shade.g, shade.b)
  }
  perch.wash(fork, [1240, 675, 75, 12], 0.29)
  // Paired recurved spines at the lower edge of the husk.
  for (const side of [-1, 1]) {
    const path = [
      [10, -12, -2],
      [11, -23, 1],
      [21, -44, 3],
      [45, -72, -2],
    ].map(([x, y, z]) => [side * x, y, z])
    perch.curl(path, [0.09, 1.21, 0.7, 0.032], (x, y, z) => color(z > 2.8 ? 0x824032 : 0x301f1a), 22, 7)
    // Two forward digits close over the bark. The other toes are behind it.
    const foot = 2 + side * 8
    perch.curl(
      [
        [foot, 7, -8],
        [foot, 4, -4],
        [foot, 3, -0.75],
      ],
      [2.9, 2.1, 1.58],
      0x978463,
      9,
      8
    )
    for (const d of [-1, 1]) {
      const x = foot + d * 1.58,
        y = Math.abs(x) * 0.082
      perch.curl(
        [
          [foot, 3, -1],
          [x, y + 2.18, 0.4],
          [x + d * 0.45, y + 1.46, 1.83],
        ],
        [1.28, 1.03, 0.66],
        0xc6a872,
        8,
        7
      )
      perch.curl(
        [
          [x + d * 0.45, y + 1.46, 1.83],
          [x + d * 0.6, y + 0.53, 2.15],
          [x + d * 0.63, y - 0.48, 1.76],
        ],
        [0.69, 0.43, 0.035],
        ink,
        7,
        6
      )
    }
  }
  // The green twig weaves up and back over the main fork.
  spray.curl(
    [
      [0, 0, 0],
      [12, 4, 2],
      [2, 9, 4],
      [-15, 11, 2],
      [-30, 9, -1],
    ],
    [0.91, 1.03, 0.81, 0.53, 0.055],
    bark,
    24,
    7
  )
  spray.curl(
    [
      [0, 0, 0],
      [-9, -5, 4],
      [-12, -14, 5],
      [-19, -28, 1],
    ],
    [1.22, 0.87, 0.56, 0.09],
    bark,
    19,
    7
  )
  function sprig([x, y, z], dx, dy, blue) {
    const tip = [x + dx, y + dy, z + 2]
    spray.rod([x, y, z], tip, 0.32, 0.16, 0x595c28, 5)
    const angle = Math.atan2(-dx, dy)
    for (let k = -1; k <= 1; k++) {
      const a = angle + k * (blue ? 1.94 : 1.03),
        size = k === 0 ? 1.94 : 1.48
      const center = [tip[0] - size * Math.sin(a), tip[1] + size * Math.cos(a), tip[2] + 0.42]
      const tint = blue ? [0x234654, 0x396b7b, 0x193341][k + 1] : [0x73732a, 0x9e923b, 0x665e26][k + 1]
      spray.oval(
        center,
        [size * (blue ? 0.76 : 0.45), size * 1.18, 0.51],
        (u, v, h) => color(tint).multiplyScalar(0.85 + 0.32 * (h - center[2]) + 0.1 * (v - center[1])),
        [0.26, k * 0.28, a],
        9
      )
    }
    if (blue) spray.oval([tip[0], tip[1], tip[2] + 0.81], [0.56, 0.53, 0.39], cream, [], 7)
  }
  for (const [x, y, z, dx, dy] of [
    [-20, 11, 1, -5, 2],
    [2, 9, 4, 4, 3],
    [12, 4, 2, 5, -4],
    [-9, -5, 4, 5, -1],
    [-12, -14, 5, -14, -7],
  ])
    sprig([x, y, z], dx, dy, true)
  for (const [x, y, z, dx, dy] of [
    [-25, 10, 0, -3, -3],
    [-15, 11, 2, 2, -3],
    [-10, 11, 3, -1, 4],
    [-3, 10, 4, 2, 2],
    [11, 5, 2, 3, 5],
    [12, 4, 2, 5, 2],
    [-4, -2, 2, -5, 2],
    [-9, -5, 4, -6, -1],
    [-12, -14, 5, 3, -3],
  ])
    sprig([x, y, z], dx, dy, false)
  const fixed = perch.place(0.05)
  fixed.position.y += 4.3
  fixed.position.z += 0.82
  const twig = spray.place()
  fixed.add(twig)
  twig.position.set(0, 0, 0)
  twig.userData.foley = { profile: ['brush', 12, 0.067, 11, 1.27, 'silk'], point: [-12, 10, 2] }
  w.animate.push((t) => {
    const wind = Math.sin(t * 1.43) + 0.28 * Math.sin(t * 3.79)
    twig.rotation.z = 0.028 * wind
    twig.rotation.x = 0.042 * Math.sin(t * 1.43 - 0.66)
  })
}
