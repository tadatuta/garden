import { Model, ink, ivory } from '../art.js'
import { surfaceSampler, sweep } from '../sculpt.js'
import { base } from '../map.js'
import { clamp, color } from '../../paint.js'

// The duck over the open blue fruit. Coordinates in the painting relative to (890,848).
// In the round the bent legs are tucked behind the flank, braced against the torn rim.
export default function (w) {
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
  // Pale scallops on the breast fan out along the curved section.
  const breast = surfaceSampler(flank.clone().scale(-1, 1, 1), -10, 5, 0)
  for (let i = 0; i < 5; i++) {
    for (let k = -4; k <= 4; k++) {
      const y = -8.8 + i * 2.36,
        z = k * 2.4 + 1.2 * (i % 2)
      const scallop = [-1, 0, 1].map((d) => {
        const py = y + 0.84 * Math.abs(d),
          pz = z + d * 1.15
        return [-breast(pz, py, 0) + 0.25 * Math.abs(d), py, pz]
      })
      body.curl(scallop, [0.04, 0.27, 0.04], i % 2 ? 0xd0c6a2 : 0x5c5646, 6, 4)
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
  head.oval([-20.6, -7.61, 0], [2.22, 2.38, 2.18], (x, y, z) =>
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
    const dip = (0.5 + 0.5 * Math.cos(t * 0.93)) ** 6
    skull.rotation.z = 0.05 + dip * 0.21 + 0.026 * Math.sin(t * 2.7)
    skull.rotation.y = 0.12 * Math.sin(t * 0.74) * (1 - dip)
  })
}
