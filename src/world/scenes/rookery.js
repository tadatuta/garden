import { Studio, point } from '../../cove/studio.js'
import { pulse } from '../rig.js'

export default function rookery(w) {
  const black = w.cove.getObjectByName('Чёрная птаха на ягоде')
  const white = w.cove.getObjectByName('Светлая птаха на ягоде')
  const study = (owner, name) => new Studio({ rookery: owner, covePaint: w.covePaint }, name)

  // The two small throats make opposite strokes against the dark water.
  for (const [bird, pivot, x, y, tip] of [
    [black, [1064, 1192, 4.33], 1096, 1167, 1116],
    [white, [1168, 1253, 4.31], 1189, 1172, 1239],
  ]) {
    const dark = bird === black,
      d = pivot[2]
    const head = study(bird, dark ? 'Палевое горлышко' : 'Рыжая манишка')
    const bib = dark ? 0xe1c780 : 0x983f27
    const cap = dark ? 0x18252a : 0xd8c9a9
    head.egg(x - 3, y + 1, d, 13, 11.5, 11, (u, v) => [v > y + 5 && u > x - 5 ? bib : cap, 0.24], 0.45)
    head.hose(
      dark
        ? [
            [1099, 1172, d],
            [1086, 1194, d],
            [1069, 1215, d],
            [1048, 1229, d],
          ]
        : [
            [1193, 1175, d],
            [1184, 1196, d],
            [1187, 1226, d],
            [1182, 1250, d],
          ],
      dark ? [5, 10, 8, 1] : [4, 5, 9, 2],
      (u, v) => [v > y + 46 ? (dark ? 0xafa262 : 0x743024) : bib, 0.32],
      10
    )
    head.loft(
      'x',
      [
        [x + 5, y - 4, y + 6, d, 4],
        [x + 12, y - 7, y + 1, d, 3],
        [tip, y - 14, y - 13.6, d, 0.2],
      ],
      (u, v) => (v < y - 3 ? 0xb69863 : 0x705136),
      10
    )
    for (const side of [-1, 1]) {
      const z = d - side * 0.027
      head.egg(x, y, z, 3.2, 3, 2, dark ? 0x9a8546 : 0x75604c, 0, 9)
      head.egg(x, y, z - side * 0.003, 2.4, 2.35, 2, 0x131313, 0, 9)
      head.egg(x + 0.7, y - 1, z - side * 0.0075, 0.69, 0.6, 0.7, 0xffefc9, 0, 7)
    }
    head.finish(pivot).position.set(0, 0, 0)
  }

  // Keep the toes in the berry's frame, curving around the diagonal blue
  // pin. The top of each shank disappears into the moving breast feathers.
  const feet = study(black.parent, 'Лапки на синей спице')
  for (const i of [-1, 1]) {
    const x = 1058 + i * 7,
      y = 1250 + i * 7,
      z = 4.3
    feet.hose(
      [
        [1053 + i * 7, 1214, 4.33 - i * 0.014],
        [x - 12, y - 17, z - i * 0.009],
        [x + 3, y - 3, z],
      ],
      [4, 2.6, 2],
      0x88734f
    )
    for (const j of [-1, 0, 1]) {
      const u = x + j * 2,
        v = y + j * 2
      feet.hose(
        [
          [x + 3, y - 3, z],
          [u + 3.5, v - 3.5, z - 0.006],
          [u, v, z - 0.013],
          [u - 3.5, v + 3.5, z - 0.007],
          [u - 3, v + 3, z + 0.005],
        ],
        [1.6, 1.5, 1.35, 1, 0.18],
        (a, b, q) => (q > z ? 0x443525 : 0xb29967),
        5
      )
    }
    feet.hose(
      [
        [x + 3, y - 3, z],
        [x + 1, y - 1, z + 0.013],
        [x - 4, y + 4, z + 0.006],
      ],
      [2, 1.5, 0.2],
      0x735835
    )
  }
  feet.finish([1141, 1554, 4.44]).position.set(0, 0, 0)

  const fan = study(black, 'Рулевые перья на ягоде')
  for (let i = -2; i <= 2; i++) {
    const z = 4.33 + i * 0.006,
      end = 1309 - 4 * Math.abs(i)
    fan.hose(
      [
        [1046, 1218, 4.33],
        [1031, 1240, z],
        [1019 + i, 1277, z + i * 0.005],
        [1011 + i * 2, end, z + i * 0.009],
      ],
      [3, 5, 4, 0.4],
      (u, v) => (v > end - 8 ? 0x504a3a : i % 2 ? 0x182328 : 0x25353c)
    )
  }
  const tail = fan.finish([1046, 1218, 4.33])
  tail.position.sub(point(1064, 1192, 4.33))
  tail.userData.foley = { profile: ['silk', 5, 0.066, 13, 1.57, 'brush'], point: [0, -0.14, 0] }
  w.animate.push((t) => {
    const beat = pulse(t % 6.73, 1.1, 1.33, 1.43, 1.95)
    tail.rotation.z = -0.57 * black.rotation.z - 0.147 * beat
    tail.rotation.x = 0.069 * beat * Math.sin(t * 29)
  })
}
