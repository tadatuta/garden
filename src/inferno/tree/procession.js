import { leader } from './garb.js'
import { Model, ivory, gold, brown, ink } from '../../world/art.js'
import { X, Z } from '../../world/map.js'
import { rings } from '../../world/sculpt.js'
import { color } from '../../paint.js'

// The companions hold hands in pairs. Their wrists aim at opposite sides
// of a single point on the circumference, with the elbows turned out.
function rim(w, fig, to) {
  const couples = [
    [0.002, null, 0xdbc9a5, 0x172e53, 2.18, 1.94],
    [1.34, 'horns', 0x717237, 0x4b4125, 2.08, 1.89],
    [2.49, 'hound', 0x562d27, 0x332415, 1.83, 1.72],
    [-2.61, 'rat', 0x958034, 0x83802c, 1.87, 1.78],
    [-1.24, null, 0x1c4052, 0xdbceb4, 1.79, 1.7],
  ]
  const staff = new Model(w, 1551, 524, 'Жезл предводителя хоровода')
  for (const [i, [a, mask, cloth, skirt, size, mate]] of couples.entries()) {
    const polar = (angle, r, h) => to(1 + r * Math.sin(angle), 11.72 + h, r * Math.cos(angle))
    const yaw = 90 + (a * 180) / Math.PI
    const near = (s, h, r = 5.89) => polar(a + s * 0.083, r, h)
    const torch = polar(a + 0.161, 5.51, 1.377)
    const join = (s) => ({
      target: polar(a + s * 0.017, 5.798, i === 0 ? 1.265 : 1.285),
      pole: near(s, 0.96, s === 1 ? 6.39 : 5.23),
      curl: 0.59,
    })
    const armL =
      i === 0 ? { target: torch, pole: near(1, 1, 4.74), curl: 0.89 } : [26 + 8 * i, 11, 35 + 7 * i, 8]
    const guide = fig({
      name: 'На блюде с волынкой · поводырь ' + (i + 1),
      xyz: near(1, 0, 5.75),
      pose: 'walk',
      demon: mask,
      customHead: i === 0,
      hat: i === 4 ? 'hood' : undefined,
      cloth,
      skirt,
      skin: i === 4 ? 0x996141 : skirt,
      size,
      yaw: yaw + 4,
      look: [22, 3, 4],
      ...(i === 0
        ? { legL: [61, 8, 75, 3, -14], legR: [-5, 7, 27, 2, 2], lean: -6, twist: -12, look: [-4, -11] }
        : i === 4
          ? { legL: [8, 6, 16, 4], legR: [2, 7, 4, 3], lean: 2, look: [11, 0] }
          : {}),
      armR: join(1),
      armL,
      block: false,
    })
    leader(w, guide, i)
    fig({
      name: 'На блюде с волынкой · ведомый ' + (i + 1),
      xyz: near(-1, 0),
      pose: 'walk',
      size: mate,
      yaw: yaw - 4,
      look: [-11, 13, -7],
      armL: join(-1),
      armR: [-5, 19, 26, 21],
      lean: 14 + i * 3,
      ...(i === 0
        ? {
            lean: 29,
            twist: 8,
            look: [2, -15],
            armR: [-4, 8, 8, 11],
            legL: [24, 6, 11, 2, 12],
            legR: [19, 5, 43, 2, 3],
          }
        : {}),
      hair: i % 2 ? 'dark' : 'auburn',
      female: i % 3 === 1,
      block: false,
    })
    if (i === 0) {
      const [x, , z] = guide.userData.joint('LeftHandMiddle2').toArray()
      const p = (h) => [x - X(1551) + 0.041 * (h - 1.308), h, z - Z(524) - 0.061 * (h - 1.308)]
      staff.rod(p(0.618), p(3.06), 0.035, 0.024, 0xeac068)
      staff.rod(p(2.22), p(2.275), 0.067, 0.053, gold)
      staff.oval(p(2.72), [0.119, 0.155, 0.111], ink)
      for (const d of [-1, 1]) staff.rod(p(2.77), [p(3)[0] + d * 0.2, 3.04, p(3)[2]], 0.037, 0.003, gold)
      for (let k = 0; k < 12; k++) {
        const a = k * 2.399
        const q = p(2.844)
        staff.luminous(
          staff.rod(
            [q[0] + 0.093 * Math.cos(a), q[1], q[2] + 0.091 * Math.sin(a)],
            p(3.159 + 0.153 * Math.sin(13 * k)),
            0.044,
            0.003,
            k % 2 ? 0xea8633 : 0xfcc75b
          )
        )
      }
      staff.place(1, 0, 0, 11.72 * 0.95)
    }
  }
}

// Scalloped, translucent-looking wings interrupted by the two eye spots.
function moth(w, body) {
  const m = new Model(w, 1451, 570, 'Глазки ночной бабочки')
  for (const d of [-1, 1]) {
    const outline = (t, r) => {
      const x = 0.42 + 0.387 * r * Math.cos(t)
      const y = 0.075 + 0.267 * r * Math.sin(t) + 0.51 * (x - 0.42)
      const hem = 1 + 0.062 * Math.sin(7 * t) * r ** 6
      return [d * x * hem, y * hem, -0.16 - 0.32 * x + 0.046 * Math.sin(Math.PI * r)]
    }
    rings(
      m,
      12,
      43,
      (i, t) => outline(t, (i + 0.02) / 11.02),
      (x, y, z) =>
        color(0xa39c61).multiplyScalar(0.94 + 0.12 * Math.cos(61 * (x + y + z)) + 0.12 * Math.cos(23 * y))
    )
    for (const [r, c, depth] of [
      [0.091, 0x655737, 0],
      [0.066, 0xcbb775, 0.007],
      [0.039, ink, 0.019],
      [0.016, ivory, 0.026],
    ]) {
      m.oval([d * 0.585, 0.154, -0.348 + depth], [r, r, 0.014], c, [0, d * 0.31, 0], 16)
    }
    for (let j = 0; j < 10; j++)
      m.rod([0.036 * d, 0, -0.16], outline(j * 0.603, 0.99), 0.009, 0.002, 0x796638, 5)
  }
  const wings = m.place(1, 0, 0, 0)
  wings.position.set(0, 0, 0)
  body.userData.attach('Chest', wings)
  w.animate.push((t) => {
    wings.rotation.x = 0.098 * Math.cos(6.37 * t) * (0.56 + 0.43 * Math.sin(0.91 * t))
  })
}

function manuscript(w, fig, ice) {
  const blue = 0x275774,
    indigo = 0x1e3540
  const habit = (c) => ({ cloth: c, skirt: c, hat: 'hood' })
  fig({
    name: 'Под синей ризой',
    xyz: ice(1398, 571),
    size: 1.98,
    pose: 'crawl',
    yaw: -28,
    look: [57, -29],
  })
  const anchor = ice(1398, 571, 1.082)
  const local = (x, y, z) => [anchor[0] + x, anchor[1] + y, anchor[2] + z]
  const grip = (d) => ({
    target: local(0.284 + 0.175 * d, 0.366, 0.283 - 0.15 * d),
    pole: local(0.32 * d, 0.111, 0.262),
    curl: 0.46,
  })
  fig({
    name: 'Чтец в синем',
    xyz: anchor,
    pelvis: true,
    size: 2.03,
    pose: 'sit',
    yaw: 45,
    look: [4, 24],
    ...habit(blue),
    armL: grip(1),
    armR: grip(-1),
  })
  const book = new Model(w, 1398, 571, 'Раскрытая книга')
  for (const d of [-1, 1]) {
    const p = (x, y, z) => [
      0.33 + 0.707 * (d * x + z),
      0.357 + y + 0.326 * z + 0.091 * x,
      0.33 + 0.707 * (z - d * x),
    ]
    book.box(p(0.131, 0, 0), [0.264, 0.044, 0.314], ivory, [-0.29, Math.PI / 4, 0])
    book.rod(p(0.251, 0, -0.168), p(0.251, 0, 0.168), 0.022, 0.021, brown)
    for (let i = -5; i <= 5; i++)
      book.rod(
        p(0.043, 0.039, 0.021 * i),
        p(0.212 - 0.029 * (i % 3), 0.039, 0.021 * i),
        0.003,
        0.003,
        i === 4 ? 0x8e4438 : ink,
        4
      )
  }
  book.place(1, 0, 0, anchor[1])
  fig({
    name: 'За спиной чтеца',
    xyz: ice(1384, 561),
    size: 2.4,
    pose: 'guard',
    yaw: 41,
    ...habit(blue),
    demon: 'bird',
    skin: indigo,
  })
  fig({
    name: 'В тени конского черепа',
    xyz: ice(1394, 539),
    size: 1.69,
    pose: 'cover',
    yaw: 28,
    ...habit(indigo),
  })
  fig({
    name: 'Синий сборщик',
    xyz: ice(1444, 527),
    size: 1.73,
    pose: 'crouch',
    yaw: -57,
    ...habit(indigo),
    demon: 'rat',
    skin: indigo,
  })
  fig({
    name: 'Со щитом и косой',
    xyz: ice(1437, 558),
    size: 2.28,
    pose: 'guard',
    yaw: 34,
    ...habit(indigo),
    hat: 'helmet',
  })
  const blade = new Model(w, 1437, 558, 'Коса и круглый щит')
  blade.rod([0.409, 0.001, 0.113], [0.229, 2.89, 0.14], 0.026, 0.017, brown)
  blade.curl(
    [
      [0.23, 2.66, 0.148],
      [-0.16, 2.629, 0.149],
      [-0.582, 2.34, 0.157],
      [-0.814, 2.021, 0.163],
    ],
    [0.106, 0.072, 0.045, 0.001],
    0x83928b,
    18,
    6
  )
  blade.oval([-0.269, 1.466, 0.513], [0.319, 0.367, 0.041], 0x777357, [0, 0.34, 0], 22)
  blade.oval([-0.25, 1.465, 0.563], [0.079, 0.079, 0.044], gold, [0, 0.34, 0])
  blade.place(1, 0, 0, 0)
  fig({
    name: 'Перед крылатым бесом',
    xyz: ice(1446, 569),
    yaw: 69,
    size: 2.21,
    pose: 'walk',
    lean: 21,
    look: [-4, -11],
    armL: [13, 33, 43, 52],
    armR: [-19, 30, 38, 15],
  })
  const bug = fig({
    name: 'Бес с крыльями бабочки',
    xyz: ice(1458, 571),
    size: 1.84,
    pose: 'guard',
    yaw: -53,
    look: [-14, 0],
    demon: 'bird',
    cloth: 0x574c34,
    skin: 0x413326,
  })
  moth(w, bug)
  // The little figure swings from the cords like a balance pan.
  const yoke = new Model(w, 1417, 550, 'Подвесная чаша')
  for (const d of [-1, 1]) {
    yoke.rod([0, 5.94, 0], [0.172 * d, 2.94, 0], 0.008, 0.011, brown)
    yoke.rod([0.172 * d, 2.94, 0], [0.714 * d, 1.82, 0], 0.011, 0.012, brown)
    yoke.rod([0.714 * d, 1.82, 0], [0.48 * d, 0.947, 0], 0.01, 0.008, gold)
  }
  yoke.rod([-0.718, 1.82, 0], [0.718, 1.82, 0], 0.018, 0.019, gold)
  yoke.lathe(
    [0, 0.89, 0],
    [
      [0.02, 0],
      [0.141, 0.008],
      [0.481, 0.051],
      [0.493, 0.081],
      [0.423, 0.082],
      [0.176, 0.031],
      [0.01, 0.023],
    ],
    0x6c542c,
    26
  )
  yoke.place(1, 0, 0, 0)
  fig({
    name: 'Взвешиваемый',
    xyz: ice(1417, 550, 0.951),
    size: 1.61,
    demon: 'frog',
    skin: 0x6c6136,
    pose: 'crouch',
    armL: [107, 41, 28, 6],
    armR: [89, 61, 33, 36],
  })
}

export function procession(w, fig, to, ice) {
  rim(w, fig, to)
  manuscript(w, fig, ice)
}
