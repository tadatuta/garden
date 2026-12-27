import { Vector3 } from 'three'
import { Model, ink, ivory } from '../art.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'
import { base } from '../map.js'
import { actorAt, study } from '../acting.js'
import { pulse } from '../rig.js'
import { clamp, color } from '../../paint.js'

// The duck over the open blue fruit. Coordinates in the painting relative to (890,848).
// In the round the bent legs are tucked behind the flank, braced against the torn rim.
export default function (w) {
  const nodRate = 0.93
  const watch = (t, start, full, release, end) =>
    pulse(t % ((6 * Math.PI) / nodRate), start, full, release, end)

  const body = new Model(w, 855, 877, 'Пёстрая утка на синем плоде')
  const head = new Model(w, 855, 877, 'Ягода между створками клюва')
  const fleck = (x, y, z) => 0.06 * Math.cos(x * 13 + y * 7 - z * 9)
  const down = (x, y, z) =>
    color(0xb4b092).lerp(color(0x433e2a), clamp(0.34 + y * 0.029 + x * 0.009 + fleck(x, y, z)))
  const flank = sweep(
    body,
    [
      [-34, -3, 0, 0],
      [-33, -4, 0, 5, 6],
      [-30, -3, 0, 8, 9],
      [-25, 0, 0, 13, 12],
      [-18, 2, 0, 16, 14],
      [-8, 3, 0, 17, 15],
      [1, 4, 0, 16, 14],
      [11, 5, 0, 12, 11],
      [19, 6, 0, 8, 8],
      [32, 6, 0, 3, 5],
      [43, 6, 0, 0],
    ],
    down,
    26
  )
  body.wash(flank, [855, 829, 77, 35], 0.42)
  for (const s of [-1, 1]) {
    // The long black primaries just meet above the tail. A broken ivory bar crosses each side.
    for (let j = 0; j < 5; j++) {
      const y = 1 + j * 2
      sweep(
        body,
        [
          [0, y, s * 10, 0],
          [13, y, s * 9, 2.6, 2.8],
          [26, y + 1, s * 6, 2, 2],
          [47 - j * 2, y - j * 0.6, s * 3, 0],
        ],
        j === 2 ? ivory : j < 2 ? 0x1c201a : 0x343523
      )
    }
    const wing = body.oval([-2, 8, s * 10], [19, 9, 6], down, [0, 0, -0.17], 21)
    body.wash(wing, [866, 830, 38, 19], 0.49)
    for (let j = 0; j < 8; j++) {
      const y = 2 + j * 1.53
      const z = 16 - 0.08 * (y - 8) ** 2
      const shade = j < 4 ? 0x706856 : j < 6 ? 0x805d38 : 0x4e5130
      sweep(
        body,
        [
          [-14, y + 3, s * 11, 0],
          [-5, y + 2, s * z, 2, 1],
          [5, y, s * (z - 0.6), 1.73, 0.84],
          [14 - j, y - 1, s * 12, 0],
        ],
        (x, y, z) => color(shade).multiplyScalar(1 + fleck(x, y, z) + 0.33 * clamp((x - 3) / 6))
      )
    }
    // Paired russet legs turn back and disappear into the cup.
    body.curl(
      [
        [3, -8, s * 4],
        [10, -11, s * 4 - 5],
        [7, -6, -14],
        [3, -5, -16],
      ],
      [1.4, 1, 0.77, 0.3],
      0xa67936,
      14
    )
  }
  // The rounded breast coverts have ash-grey faces and thin pale lower lips.
  // Sink their shoulders into the flank and continue the stagger around the breast.
  const breast = surfaceSampler(flank.clone().scale(-1, 1, 1), -11, 7, 0),
    sections = w.cpu ? 5 : 7,
    sides = w.cpu ? 5 : 7,
    ash = color(0x8c8d79),
    pale = color(0xc4c0a4)
  for (let row = 0; row < 5; row++) {
    const span = row < 2 ? 3 : 4
    for (let col = -span; col <= span; col++) {
      const grain = Math.cos(2.7 * col + 4.2 * row),
        y = -8.8 + row * 2.9 + 0.25 * grain,
        z = col * 2.65 + 1.325 * (row % 2),
        width = 1.23 + 0.13 * grain
      rings(
        body,
        sections,
        sides,
        (j, a) => {
          const u = (2 * j) / (sections - 1) - 1,
            roll = 1 - u * u,
            py = y + 0.9 * u * u - 0.56 * roll * Math.sin(a),
            pz = z + width * u
          return [-breast(pz, py, 0) + 0.17 - roll * (0.23 + 0.31 * Math.cos(a)), py, pz]
        },
        (x, y, z, i) => {
          const a = (2 * Math.PI * (i % sides)) / sides,
            lip = clamp(Math.sin(a) * 1.16)
          return ash
            .clone()
            .lerp(pale, lip * 0.73)
            .multiplyScalar(0.96 + 0.13 * grain + fleck(x, y, z))
        }
      )
    }
  }

  // Rotate the skull and both jaws together about the base of the neck.
  const crown = head.oval(
    [-3, 6, 0],
    [10, 9.4, 9],
    (x, y, z) =>
      color(0xb4a377).lerp(color(0x27291d), clamp(0.16 + 0.05 * y + 0.02 * x + fleck(x, y, z))),
    [0, 0, 0.25],
    24
  )
  head.wash(crown, [857, 823, 21, 19], 0.54)
  for (const s of [-1, 1]) {
    head.oval([-5, 8, s * 8.35], [1.86, 1.7, 0.55], 0x907944)
    head.oval([-5, 8, s * 8.78], [1.29, 1.29, 0.59], 0x100e0b)
    head.oval([-5.44, 8.54, s * 9.3], [0.32, 0.32, 0.17], ivory, [], 8)
    head.oval([-14, 1.8, s * 3.7], [0.92, 0.3, 0.22], ink, [0, 0, 0.77], 9)
  }
  sweep(
    head,
    [
      [-8, 5, 0, 3, 4],
      [-12, 3, 0, 2.2, 4.8],
      [-17, -2, 0, 1.4, 3.5],
      [-21, -5, 0, 1, 4.4],
      [-23, -5, 0, 0],
    ],
    (x, y) => color(y < x * 0.83 + 13 ? 0xba8d32 : 0x433e26),
    16
  )
  sweep(
    head,
    [
      [-8, 2, 0, 1.5, 4],
      [-13, -3, 0, 1, 3.4],
      [-18, -9, 0, 0.86, 3],
      [-21, -10, 0, 0],
    ],
    0x594420,
    14
  )
  const berry = [-20.6, -7.61, 0]
  head.oval(berry, [2.22, 2.38, 2.18], (x, y, z) =>
    color(0x741607).lerp(color(0xe3642d), clamp(0.55 + (y + 7.6) * 0.2 + z * 0.08))
  )
  const bird = body.place(0.045, 0, 0, base(855, 877) + 4.39)
  bird.position.x += 1.92
  bird.position.z += 1.88
  const skull = head.place()
  bird.add(skull)
  skull.position.set(-18, 10, 0)
  bird.userData.foley = { profile: ['mallard', 8, 0.067, 17, 0.92, 'silk'], point: [-22, 11, 0] }
  w.animate.push((t) => {
    const dip = (0.5 + 0.5 * Math.cos(t * nodRate)) ** 6
    skull.rotation.z = 0.05 + dip * 0.21 + 0.026 * Math.sin(t * 2.7)
    skull.rotation.y = 0.12 * Math.sin(t * 0.74) * (1 - dip)
  })

  const berryPoint = new Vector3()
  const berryWorld = () => skull.localToWorld(berryPoint.fromArray(berry))
  // The caught breath draws a neighbour's eyes before the third guest follows the berry.
  study(w, 841, 886, (t) => ({
    brow: 0.18 * watch(t, 5.66, 6.41, 6.94, 7.73),
    breath: -0.12 * watch(t, 6.12, 6.63, 7.13, 7.64) + 0.23 * watch(t, 7.38, 8.07, 8.25, 9.46),
    part: 0.31 * watch(t, 5.99, 6.59, 7.12, 7.81),
  }))
  study(
    w,
    851,
    890,
    (t) => ({
      fix: 0.44 * watch(t, 6.54, 7.17, 7.88, 8.86),
      brow: 0.11 * watch(t, 6.68, 7.23, 7.64, 8.55),
      breath: 0.15 * watch(t, 7.41, 8.12, 8.4, 9.68),
    }),
    actorAt(w, 841, 886)
  )
  study(
    w,
    861,
    886,
    (t) => ({
      fix: 0.42 * watch(t, 7.04, 7.71, 8.6, 9.72),
      yaw: -0.032 * watch(t, 7.44, 8.18, 8.75, 9.71),
      brow: -0.08 * watch(t, 7.73, 8.29, 8.56, 9.3),
      breath: 0.12 * watch(t, 8.15, 8.92, 9.2, 10.32),
    }),
    berryWorld
  )
}
