import { articulate, wing } from './wings.js'
import { blink, drift, pulse } from '../world/rig.js'
import { plume } from './plumage.js'
import { Studio, point, rind } from './studio.js'
import { focal } from './register.js'
import { portrait, pose, glaze } from './figures.js'
import { clamp, TAU, randomSeed } from '../paint.js'

const brass = 0xc4ae64,
  black = 0x0d0d0d,
  pearl = 0xeadbb1
function oval(s, x, y, d, rx, ry, rz, c, segments = 20, plumage = null) {
  const form = plumage ? (...args) => plume(s, plumage, ...args) : s.loft.bind(s)
  return form(
    'v',
    Array.from({ length: 15 }, (_, i) => {
      const a = (Math.PI * i) / 14,
        k = Math.max(0.004, Math.sin(a))
      return [y - ry * Math.cos(a), x - rx * k, x + rx * k, d, rz * k]
    }),
    c,
    segments
  )
}
function line(s, d, path, c, n = 6) {
  s.hose(
    path.map(([x, y, , z]) => [x, y, z ?? d]),
    path.map(([, , r]) => r),
    c,
    n
  )
}
function float(s, x, y, d, k = 0.013) {
  const base = point(x, y, d).y
  s.finish([x, y, d], (m, t) => {
    m.position.y = base + k * Math.sin(t * 1.19 + x)
    m.rotation.z = k * 0.63 * Math.cos(1.46 * t + d)
  })
}
function owl(w) {
  const s = new Studio(w, 'Сова · золотистое оперение')
  const d = 5.02
  oval(s, 111, 1430, d, 145, 199, 142, (u, v) => [0x625021, clamp((229 - u) * 0.08)], 32, 'ruff')
  for (const side of [-1, 1]) {
    const start = s.shapes.length
    s.egg(111 + side * 119, 1432, d, 37, 136, 74, [0x67502c, 0.69], side * 0.075, 23)
    for (let j = 0; j < 8; j++) {
      const z = d + (j - 3.5) * 0.061
      const x = 111 + side * (129 + 21 * Math.sin(j * 0.449))
      s.hose(
        [
          [x - 12 * side, 1340, z],
          [x, 1413, z],
          [x - 13 * side, 1517, z + 0.02],
          [x - 36 * side, 1577 - j * 4, z + 0.066],
        ],
        [4, 17, 13, 1.8],
        [j % 2 ? 0x674832 : 0x836338, 0.56]
      )
    }
    wing(s, start, side, [111 + side * 101, 1336, d], 0.72, true)
  }
  const face = new Studio(w, 'Сова · лицевой диск')
  face.bill = [141, 1217, 4.67]
  const lids = []
  const skin = oval(
    face,
    119,
    1205,
    d,
    131,
    126,
    118,
    (u, v, z) => [0x4b3617, clamp(0.51 + (d - z) * 3.4)],
    36,
    'owl'
  )
  for (const [x, y, r] of [
    [99, 1203, 25],
    [186, 1205, 22],
  ]) {
    const z = skin(x, y)
    // A forward-looking owl has two facial discs. The rim and the eyelids
    // are anchored in these discs even when the eyes are seen in profile.
    face.egg(x, y, z + 0.067, r * 1.94, r * 2.12, 37, [0x775629, 0.76], 0, 24)
    face.egg(x, y, z + 0.019, r * 1.38, r * 1.34, 19, [0x372613, 0.69], 0, 23)
    const tuft = randomSeed(x * 41)
    for (let i = 0; i < 41; i++) {
      const a = ((i + tuft(-0.29, 0.29)) * TAU) / 41
      const radiate = (t, bend, off) => {
        const u = x + Math.cos(a + bend) * t * r,
          v = y + Math.sin(a + bend) * t * r * 1.11
        return [u, v, Math.min(skin(u, v), z + off)]
      }
      const end = radiate(tuft(1.69, 2.12), 0.075, 0.083)
      if ((end[0] < 139 && x > 160) || (end[0] > 145 && x < 130)) continue
      face.hose(
        [radiate(1.04, 0, -0.012), radiate(1.34, 0.019, -0.016), radiate(1.61, 0.047, 0.012), end],
        [1.05, 2.36, 2.26, 0.29],
        [i % 3 ? 0xc59759 : 0x674821, 0.61],
        4
      )
    }
    face.egg(x, y, z - 0.013, r + 3, r + 2, 10, [0xa69864, 0.44], 0, 24)
    face.egg(x, y, z - 0.025, r, r, 13, [0x070603, 0.49], 0, 22)
    face.egg(x - 5, y - 11, z - 0.059, 2.81, 2, 2.11, 0xffedc7)
    face.egg(x + 4, y + 12, z - 0.057, 1.68, 1.2, 1.23, 0xb49978)
    const lid = new Studio(w, 'Веко совы')
    lid.egg(x, y, z - 0.069, r + 3.6, r + 3, 6, 0x715429, 0, 20)
    const cover = lid.finish([x, y, z - 0.069])
    cover.userData.travel = ((r + 3) * (z - 0.069)) / focal
    lids.push(cover)
  }
  face.loft(
    'v',
    [
      [1196, 139, 144, 4.73, 3],
      [1208, 129, 152, 4.689, 17],
      [1230, 127, 154, 4.64, 12],
      [1255, 134, 153, 4.59, 10],
      [1276, 145, 147, 4.61, 1],
    ],
    [0x807450, 0.88]
  )
  const owl = s.finish([127, 1308, d], (m, t) => {
    m.scale.y = 1 + 0.009 * Math.sin(t * 1.64)
  })
  articulate(s, owl, 111)
  const head = face.finish([127, 1308, d], (m, t) => {
    m.rotation.y = 0.38 * drift(t, 111, 1, 2.78, 0.18)
    m.rotation.z = 0.105 * drift(t, 111, 2, 4.32)
    m.rotation.x = 0.072 * drift(t, 111, 3, 2.26)
    const call = pulse(t % 16, 6.48, 6.94, 7.69, 8.35)
    m.rotation.x -= 0.047 * call
    for (const [i, lid] of lids.entries()) {
      const closed = Math.max(blink(t - i * 0.026, 111), 0.37 * call)
      lid.visible = closed > 0.025
      lid.scale.y = closed
      lid.position.y = lid.userData.openY + lid.userData.travel * closed
    }
  })
  head.userData.coveVoiceCue = [16, 6.84]
  for (const lid of lids) {
    lid.position.sub(head.position)
    lid.userData.openY = lid.position.y - lid.userData.travel
    lid.visible = false
    head.add(lid)
  }
  head.position.sub(owl.position)
  owl.add(head)
  const f = pose(w, 'Руки вокруг совы', 5.09, 0x897659)
  f.face(298, 1165, 47, 54, 0x443521, 0.47)
  f.torso([
    [1199, 278, 308, 17],
    [1231, 245, 328, 41],
    [1292, 234, 313, 42],
    [1410, 207, 316, 51],
    [1531, 209, 318, 50],
  ])
  f.path([
    [305, 1242, 21],
    [267, 1287, 15, -0.21],
    [217, 1320, 12, -0.38],
    [155, 1350, 8, -0.479],
    [126, 1382, 6, -0.49],
    [106, 1393, 2, -0.49],
  ])
  f.hand(146, 1358, 117, 1380, -0.49, 1.05, 0.79)
  f.path(
    [
      [277, 1242, 19, 0.018],
      [239, 1272, 16, 0.19],
      [192, 1319, 12, 0.29],
      [123, 1348, 8, 0.35],
      [91, 1361, 3, 0.344],
    ],
    [0x927958, 0.15]
  )
  f.hand(125, 1346, 98, 1358, 0.35, 1.04, 0.33)
  // The arms and the weight of the owl share the same slow breath.
  f.finish([278, 1380], 0, owl)
}
function orb(w) {
  const d = 4.45
  const sphere = new Studio(w, 'Хрустальная сфера')
  oval(sphere, 696, 1482, d, 285, 312, 287, pearl, 48)
  glaze(sphere.finish())
  const seam = new Studio(w, 'Тонкие прожилки на стекле')
  for (const path of [
    [
      [879, 1267, 1],
      [852, 1324, 0.85],
      [870, 1377, 1],
      [927, 1355, 0.73],
      [944, 1329, 0.1],
    ],
    [
      [857, 1338, 0.68],
      [838, 1336, 0.44],
      [816, 1285, 0.15],
    ],
    [
      [514, 1286, 0.81],
      [590, 1235, 0.93],
      [659, 1234, 0.18],
    ],
    [
      [437, 1450, 0.42],
      [572, 1504, 1],
      [617, 1468, 0.76],
      [628, 1426, 0.19],
    ],
    [
      [565, 1501, 0.47],
      [616, 1534, 0.36],
      [681, 1641, 0.17],
    ],
  ]) {
    line(
      seam,
      d,
      path.map(([x, y, r]) => [
        x,
        y,
        r,
        d - 0.768 * Math.sqrt(Math.max(0.0, 1 - ((x - 696) / 285) ** 2 - ((y - 1482) / 312) ** 2)),
      ]),
      [pearl, 0.68],
      4
    )
  }
  oval(seam, 688, 1744, 4.47, 265, 131, 174, 0x973f29)
  seam.finish()
  const pale = pose(w, 'В сфере · золотые волосы', 4.3, 0xe2d0a7)
  pale.face(802, 1291, 45, 53, 0xbb9659, 0.36)
  pale.torso([
    [1316, 799, 830, 14],
    [1362, 777, 867, 41],
    [1408, 787, 859, 36],
    [1466, 807, 887, 31],
    [1530, 775, 874, 39],
    [1571, 743, 827, 39],
    [1588, 776, 814, 8],
  ])
  pale.path([
    [848, 1361, 17],
    [879, 1423, 14],
    [896, 1489, 12],
    [892, 1549, 7],
    [920, 1608, 3],
  ])
  pale.path([
    [800, 1353, 14],
    [778, 1440, 13, -0.097],
    [736, 1485, 11, -0.122],
    [650, 1524, 8, -0.157],
    [639, 1514, 4, -0.155],
  ])
  for (let i = 0; i < 4; i++)
    pale.path(
      [
        [821 + i * 5, 1267, 8],
        [837 + i * 6, 1311, 10],
        [864 + i * 5, 1376, 9],
        [882 + i * 4, 1440, 7],
        [898 + i * 5, 1547, 2],
      ],
      [0xb08949, 0.66],
      5
    )
  pale.path([
    [812, 1543, 37],
    [752, 1582, 32, -0.077],
    [673, 1620, 25, -0.11],
    [549, 1716, 15, -0.107],
    [508, 1703, 7, -0.1],
  ])
  pale.path([
    [791, 1539, 33],
    [664, 1542, 21],
    [623, 1562, 19],
    [531, 1664, 12],
    [487, 1647, 4],
  ])
  pale.finish([806, 1540], 3)
  const b = pose(w, 'В сфере · собеседник', 4.58, 0xb69d7b)
  b.face(727, 1327, 43, 46, 0x715234, -0.37)
  b.torso([
    [1353, 705, 743, 16],
    [1394, 684, 766, 36],
    [1471, 695, 772, 28],
    [1547, 649, 765, 44],
    [1573, 703, 724, 7],
  ])
  b.path([
    [713, 1394, 14],
    [750, 1477, 13, -0.28],
    [782, 1510, 8, -0.43],
    [826, 1524, 6, -0.47],
  ])
  b.path([
    [709, 1532, 26],
    [629, 1517, 25],
    [603, 1529, 20],
    [508, 1650, 10],
    [481, 1632, 4],
  ])
  b.hand(800, 1516, 827, 1526, -0.46, 0.92, 0.61)
  b.path([
    [736, 1394, 17, 0.034],
    [771, 1447, 15, 0.077],
    [799, 1482, 13, 0.012],
    [846, 1461, 9, -0.091],
    [866, 1427, 6, -0.147],
  ])
  b.hand(864, 1436, 873, 1413, -0.15, 0.99, 0.21)
  b.path([
    [736, 1532, 32, 0.055],
    [691, 1544, 27, 0.123],
    [641, 1532, 20, 0.135],
    [582, 1576, 17, 0.13],
    [534, 1645, 11, 0.088],
    [496, 1634, 4, 0.078],
  ])
  b.finish([704, 1529], 2)
  const fan = new Studio(w, 'Сине-золотая чашечка цветка')
  const z = 4.024
  line(
    fan,
    z,
    [
      [172, 1723, 36],
      [214, 1545, 19],
      [258, 1437, 12],
      [318, 1422, 19],
    ],
    [0xb6a878, 0.94],
    10
  )
  oval(fan, 312, 1439, z, 69, 84, 73, [0xc2b381, 0.91])
  fan.loft(
    'v',
    [
      [1210, 427, 430, z, 2],
      [1264, 385, 482, z, 35],
      [1383, 357, 513, z, 61],
      [1516, 353, 521, z, 72],
      [1640, 383, 487, z, 43],
      [1684, 410, 418, z, 4],
    ],
    [0x12354a, 0.91]
  )
  for (let i = 0; i < 32; i++) {
    const a = -3.61 + i * 0.156,
      len = 175 + Math.cos(i * 1.3) * 22
    const x = 307 + Math.cos(a) * len,
      y = 1446 + Math.sin(a) * len
    line(
      fan,
      z - 0.25,
      [
        [304 + Math.cos(a) * 54, 1446 + Math.sin(a) * 59, 2.2],
        [(334 + x) * 0.5, (y + 1412) * 0.5, 1],
        [x, y, 0.56],
      ],
      [pearl, 0.73],
      4
    )
    if (x > 335) fan.egg(x, y, z - 0.25, 3.2, 3.8, 3, brass, 0, 6)
  }
  float(fan, 289, 1490, z, 0.008)
}
function knot(w) {
  const s = new Studio(w, 'Тёмное соплодие · купальщики')
  const d = 5.24
  const rand = randomSeed(852)
  oval(s, 1591, 1267, d, 128, 138, 122, [0x0b2941, 0.65])
  for (let i = 0; i < 81; i++) {
    const a = i * 2.39996,
      k = ((i + 0.5) / 81) * 2 - 1,
      r = Math.sqrt(1 - k * k)
    const x = 1590 + 109 * r * Math.cos(a),
      y = 1262 + k * 119,
      z = d + Math.sin(a) * 0.347 * r
    const rad = rand(23, 36)
    s.egg(x, y, z, rad, rad * 0.98, rad, (u, v, q) => [0x0e3044, clamp((5.3 - q) * 2.3)], a, 11)
    if (z < d) {
      for (let j = 0; j < 6; j++) {
        s.egg(
          x + rand(-6, 8),
          y + rand(-18, -8),
          z - rad * 0.0032,
          rand(1, 2.11),
          1.35,
          1,
          j % 2 ? 0xc5b36c : 0x789aa6,
          0,
          5
        )
      }
    }
  }
  for (const [x, y, z, r, h] of [
    [1512, 1166, 5.65, 41, 0x795d43],
    [1583, 1151, 5.68, 40, 0x795d43],
    [1654, 1167, 5.61, 43, 0x644627],
    [1445, 1236, 5.47, 46, 0x9f7546],
    [1738, 1239, 5.37, 44, 0xac8354],
    [1431, 1327, 5.04, 52, 0x95764a],
    [1560, 1336, 4.96, 52, 0x916a43],
    [1734, 1310, 5.07, 53, 0x99723e],
  ]) {
    portrait(s, x, y, z, r, r * 1.15, h, x > 1600 ? 0.45 : -0.29)
    line(
      s,
      z,
      [
        [x, y + 33, 26],
        [x + (x - 1591) * 0.17, y + 89, 63],
        [x + (x - 1591) * 0.19, 1514, 58],
      ],
      [0xb69974, 0.75],
      10
    )
  }
  float(s, 1598, 1388, d, 0.009)
  const p = new Studio(w, 'Розовый плод и белая цапля')
  const z = 5.65
  rind(p, [2067, 1082, z], [242, 248, 217], 0.56, [-0.51, 0.12, -0.86], 0xc2706b, 0x52272a, 0xe19985)
  for (const x of [1938, 2003]) {
    portrait(p, x, 1097, 5.13, 38, 53, 0x804323, x === 1938 ? 0.271 : 0.11)
    const front = x === 2003
    const shift = front ? 0 : 0.13
    const skin = front ? 0xe1c69c : 0xad7d54
    p.loft(
      'v',
      [
        [1123, x - 8, x + 12, 5.13, 9],
        [1144, x - 13, x + 17, 5.15, 15],
        [1167, x - 31, x + 42, 5.18 + shift, 30],
        [1191, x - 29, x + 47, 5.23 + shift, 32],
        [1220, x - 23, x + 54, 5.38 + shift, 33],
        [1238, x + 4, x + 52, 5.48 + shift, 18],
        [1245, x + 24, x + 27, 5.5 + shift, 1],
      ],
      [skin, 0.54],
      24
    )
    for (let strand = 0; strand < 6; strand++) {
      const u = x + 22 + strand * 2.6
      p.hose(
        [
          [u - 5, 1073, 5.155],
          [u, 1113, 5.175],
          [u + 2, 1145, 5.175 + shift],
          [u + 9, 1175 + strand * 3, 5.245 + shift],
        ],
        [4.1, 5.4, 4.6, 0.54],
        front ? 0xac834e : 0x633825,
        6
      )
    }
  }
  // The near fingers curl over the fork, leaving the thumb behind it.
  for (let i = 0; i < 4; i++) {
    const x = 1707 + i * 3.2
    p.hose(
      [
        [x + 4, 1136 - i, 5.133],
        [x, 1127 - i, 5.128],
        [x - 4, 1125 - i, 5.14],
        [x - 6, 1131 - i, 5.154],
      ],
      [2.2, 2.1, 1.8, 1.2],
      0xd2ab87,
      6
    )
  }
  p.hose(
    [
      [1951, 1173, 5.32],
      [1914, 1167, 5.24],
      [1883, 1169, 5.13],
    ],
    [16, 16, 14],
    [0xd4b08e, 0.78]
  )
  line(
    p,
    5.13,
    [
      [1883, 1169, 14],
      [1822, 1173, 13],
      [1714, 1135, 8],
      [1712, 1112, 5],
      [1701, 1130, 2],
    ],
    [0xd4b08e, 0.87],
    9
  )
  line(
    p,
    5.16,
    [
      [1653, 1183, 3],
      [1702, 1141, 7],
      [1723, 1090, 6],
      [1712, 1059, 7],
      [1682, 1024, 1],
    ],
    [0x3a2113, 0.72]
  )
  line(
    p,
    5.16,
    [
      [1716, 1065, 6],
      [1747, 1117, 5],
      [1792, 1126, 0.44],
    ],
    0x3a2113
  )
  const heron = new Studio(w, 'Белая цапля у розового плода')
  heron.bill = [1893, 972, 5.11]
  line(
    heron,
    5.11,
    [
      [1791, 1002, 0.3],
      [1893, 972, 4],
      [1908, 970, 9],
      [1938, 979, 8],
      [1981, 1022, 11],
      [2031, 1040, 15],
      [2082, 1023, 6],
    ],
    [pearl, 0.91]
  )
  for (const side of [-1, 1]) {
    heron.egg(1905, 972, 5.11 + side * 0.026, 3, 3, 3, black)
  }
  // Hinge at the base of the neck. The entire pose rides on the fruit,
  // including the eye and the long tip of the bill.
  const neck = heron.finish([2082, 1023, 5.11], (m, t) => {
    const dip = pulse(t % 8.7, 2.13, 2.81, 3.19, 4.55)
    m.rotation.y = 0.134 * drift(t, 1905, 1, 3.42)
    m.rotation.z = 0.04 * Math.sin(t * 1.75) + 0.19 * dip
  })
  neck.userData.coveVoiceCue = [17.4, 4.37]
  p.portraits.push(neck)
  for (let i = 0; i < 11; i++) {
    const a = (i - 5) * 0.265,
      dx = Math.sin(a),
      dy = -Math.cos(a)
    const x = 2055 + dx * rand(149, 254),
      y = 1011 + dy * rand(167, 322)
    line(
      p,
      5.36,
      [
        [2055, 1030, 4],
        [(2107 + x) * 0.5, (913 + y) * 0.5, 2],
        [x, y, 0.88],
      ],
      [0x9e8a39, 0.87]
    )
    for (let j = 0; j < 9; j++)
      p.egg(
        x + rand(-29, 29),
        y + rand(-21, 32),
        5.36 + rand(-0.079, 0.08),
        6,
        11,
        5,
        [0x453912, 0.79],
        rand(-1.4, 1.4),
        6
      )
  }
  float(p, 2036, 1212, z)
}
function smallBirds(w) {
  const s = new Studio(w, 'Красная ягода · пара малых птиц')
  const d = 4.44
  const r = randomSeed(313)
  for (const j of [-1, 1]) {
    line(
      s,
      d,
      [
        [1140 + j * 42, 1644, 53],
        [1145 + j * 41, 1521, 47],
        [1147 + j * 59, 1434, 49],
        [1148 + j * 90, 1384, 40],
        ...(j < 0
          ? [
              [962, 1268, 26],
              [923, 1201, 20],
              [904, 1198, 19],
              [855, 1199, 14],
              [820, 1209, 6],
            ]
          : [
              [1292, 1267, 26],
              [1339, 1169, 20],
              [1355, 1164, 16],
              [1401, 1160, 13],
              [1431, 1168, 5],
            ]),
      ],
      [0xd3c5a4, 0.67],
      13
    )
    line(
      s,
      d - 0.16,
      [
        [1148 + j * 63, 1630, 24],
        [1146 + j * 47, 1556, 16],
        [1147 + j * 11, 1466, 8],
        [1142 + j * 4, 1440, 6],
      ],
      [0xdac4aa, 0.88],
      9
    )
  }
  oval(s, 1140, 1324, d, 95, 89, 87, [0x993415, 0.86])
  for (let i = 0; i < 38; i++) {
    const t = (i / 38) * 2 - 1,
      k = Math.sqrt(1 - t * t),
      a = i * 2.39995
    const x = 1139 + 67 * k * Math.cos(a),
      y = 1321 + 63 * t,
      z = d + k * 0.173 * Math.sin(a)
    s.egg(x, y, z, 27, 27, 26, (u, v, q) => [0xab3819, clamp(0.36 + (d - q) * 1.6)], a, 11)
    if (z < d - 0.05)
      for (let j = 0; j < 5; j++)
        s.egg(x + r(-11, 8), y + r(-20, -11), z - 0.062, 1.54, 1.1, 1.5, brass, 0, 5)
  }
  line(
    s,
    d - 0.14,
    [
      [970, 1155, 1],
      [1077, 1269, 5],
      [1223, 1405, 6],
      [1327, 1532, 7],
      [1312, 1475, 1],
    ],
    0x213035
  )
  line(
    s,
    d - 0.22,
    [
      [1179, 1322, 1],
      [1205, 1277, 4],
      [1248, 1202, 3],
      [1235, 1147, 3],
      [1214, 1132, 2],
      [1192, 1145, 0.7],
    ],
    brass
  )
  for (const [x, y, rz] of [
    [1221, 1165, -37],
    [1195, 1139, 57],
    [1150, 1154, -38],
    [1281, 1204, 31],
    [1335, 1338, 54],
    [1191, 1290, 29],
  ]) {
    const curl = [
      [1200, 1277, 2],
      [(1223 + x) * 0.5, (1224 + y) * 0.5, 1.8],
    ]
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * TAU * 1.1,
        k = rz * (1 - i / 16)
      curl.push([x + Math.sin(a) * k, y + Math.cos(a) * Math.abs(k), 2 - i * 0.11])
    }
    line(s, d - 0.235, curl, brass, 5)
  }
  for (const [x, y] of [
    [1250, 1106],
    [1301, 1109],
    [1342, 1116],
    [1224, 1109],
    [1262, 1174],
  ]) {
    line(
      s,
      4.23,
      [
        [1234, 1221, 1.5],
        [x, y, 0.34],
      ],
      brass
    )
    s.egg(x, y, 4.23, 7, 7, 7, [0x73837a, 0.56])
    s.egg(x - 2, y - 2, 4.206, 2, 1.6, 1.5, pearl)
  }
  const dark = new Studio(w, 'Чёрная птаха на ягоде')
  const pale = new Studio(w, 'Светлая птаха на ягоде')
  line(
    dark,
    4.33,
    [
      [1012, 1304, 0.6],
      [1042, 1222, 13],
      [1068, 1198, 18],
      [1090, 1167, 10],
      [1115, 1153, 0.73],
    ],
    [0x18212a, 0.84],
    9
  )
  line(
    dark,
    4.33,
    [
      [1040, 1230, 6],
      [1054, 1201, 17],
      [1071, 1184, 13],
      [1096, 1172, 8],
    ],
    [0x203548, 0.59],
    9
  )
  line(
    pale,
    4.31,
    [
      [1147, 1303, 5],
      [1159, 1275, 31],
      [1178, 1242, 17],
      [1178, 1185, 7],
      [1190, 1172, 6],
      [1238, 1159, 0.5],
    ],
    [0xd5caa3, 0.84],
    9
  )
  for (const [bird, x, y, z, ex, ey, shade] of [
    [dark, 1064, 1192, 4.33, 1096, 1167, 0x23364a],
    [pale, 1168, 1253, 4.31, 1189, 1172, 0xab8865],
  ]) {
    for (const side of [-1, 1]) {
      bird.egg(ex, ey, z - 0.023 * side, 2, 2, 2, black)
      const start = bird.shapes.length
      for (let j = 0; j < 5; j++) {
        const dz = z - side * (0.033 + 0.007 * Math.sin(j * 0.79))
        bird.hose(
          [
            [x + j * 4, y, z],
            [x - 10 + j * 3, y + 15 + j, dz],
            [x - 23 + j * 4, y + 31, dz],
            [x - 48 + j * 6, y + 53 + j * 3, dz],
          ],
          [3, 6, 6, 0.5],
          [shade, 0.48],
          7
        )
      }
      wing(bird, start, side, [x, y, z - 0.015 * side], 1.82)
    }
    // The black bird braces against the diagonal shaft. Its feet stay
    // with the fruit while the breast tips around the ankles.
    if (bird === dark) {
      for (const side of [-1, 1]) {
        const depth = 4.31 + side * 0.011
        const foot = [1077 + 4 * side, 1268 + 4 * side, depth]
        s.hose([[1053, 1214, depth], [1060 + 3 * side, 1240, depth], foot], [3.6, 2.1, 1.7], 0x596063)
        for (const dir of [-1, 1])
          s.hose(
            [foot, [foot[0] + 4 * dir, foot[1] - 2 * dir, 4.29], [foot[0] + 6 * dir, foot[1] + 2, 4.301]],
            [1.6, 1.2, 0.47],
            0x303731,
            5
          )
      }
    } else {
      for (const side of [-1, 1])
        bird.hose(
          [
            [1195, 1177, z + side * 0.011],
            [1188, 1185, z + side * 0.02],
            [1184, 1194, z + side * 0.012],
          ],
          [1.5, 3.3, 0.6],
          0xb7421d,
          6
        )
    }
    bird.bill = bird === dark ? [1106, 1159, z] : [1201, 1169, z]
    const cue = [17, bird === dark ? 1.65 : 5.32]
    const pivot = bird === dark ? [1053, 1214, z] : [1159, 1275, z]
    const torso = bird.finish(pivot, (o, t) => {
      const age = (t % cue[0]) - cue[1]
      const song = pulse(age, -0.2, 0.23, 2.85, 3.4)
      o.rotation.z =
        0.033 * Math.sin(3.51 * t + y) +
        0.024 * Math.sin(5.131 * t + x) +
        song * (0.061 + 0.017 * Math.sin(29 * age))
    })
    torso.userData.coveVoiceCue = cue
    articulate(bird, torso, x)
    // The birds ride on the fruit; its bob must also carry the wing hinges.
    ;(s.portraits ??= []).push(torso)
  }
  float(s, 1141, 1554, d, 0.0047)
}
function flyingBowl(w) {
  const s = new Studio(w, 'Синее животное в прозрачном шаре')
  const d = 13.44
  oval(s, 1849, 146, d, 68, 38, 42, [0x113751, 0.91])
  line(
    s,
    d,
    [
      [1748, 136, 0.51],
      [1809, 149, 19],
      [1872, 160, 23],
      [1903, 176, 14],
      [1942, 182, 2],
    ],
    [0x133345, 0.93],
    10
  )
  for (let i = 0; i < 31; i++) {
    const a = i * 0.151 - 3.12
    const x = 1857 + Math.cos(a) * 1.02 * (i < 21 ? 103 : 90),
      y = 130 + Math.sin(a) * 118
    if (i <= 15)
      line(
        s,
        d,
        [
          [1846, 119, 6],
          [x * 0.55 + 1841 * 0.45, y * 0.59 + 51, 3],
          [x, y, 0.3],
        ],
        [0x173345, 0.82],
        4
      )
    s.egg(x, y, d - 0.42, 3.1, 3.1, 3, ashColor, 0, 6)
  }
  line(
    s,
    d,
    [
      [1749, 251, 1],
      [1747, 214, 3],
      [1807, 180, 4],
      [1904, 197, 6],
      [1974, 252, 5],
      [1965, 301, 3],
      [1905, 293, 4],
      [1841, 308, 4],
      [1813, 405, 3],
      [1857, 451, 3],
      [1957, 482, 1.2],
    ],
    [0x95502a, 0.73]
  )
  oval(s, 1912, 204, d, 18, 25, 20, [0xcabda6, 0.76])
  s.finish([1908, 209, d], (m, t) => {
    m.rotation.z = Math.sin(t) * 0.04
  })
  const g = new Studio(w, 'Парящий сосуд')
  oval(g, 1851, 109, d, 122, 129, 118, pearl, 28)
  glaze(g.finish())
  const f = pose(w, 'Всадник с лентой', 13.42, 0xc09565)
  f.face(2072, 274, 32, 36, 0x724b2e)
  f.torso([
    [282, 2018, 2064, 24],
    [315, 1999, 2074, 34],
    [373, 2001, 2041, 24],
    [418, 1994, 2042, 26],
    [448, 2005, 2033, 9],
  ])
  f.path([
    [2027, 301, 15],
    [1969, 313, 11],
    [1883, 294, 8],
    [1873, 284, 4],
  ])
  f.path([
    [2028, 422, 23],
    [2090, 494, 17],
    [2064, 587, 11],
    [2081, 628, 4],
  ])
  oval(f.s, 2022, 427, 13.73, 144, 69, 75, [0x95653f, 0.82])
  oval(f.s, 2082, 510, 13.35, 137, 62, 68, [0x938365, 0.92])
  f.path([
    [2005, 493, 23],
    [2014, 565, 19],
    [2021, 652, 11],
    [2095, 700, 6],
  ])
  f.finish([2043, 523], 3)
}
const ashColor = 0x342827
export function shallows(w) {
  owl(w)
  // The full triptych places both groups on their own banks.
  orb({ ...w, rookery: w.banks.glass })
  knot({ ...w, rookery: w.banks.fruit })
  smallBirds(w)
  flyingBowl(w)
  for (const [x, y, d, r] of [
    [118, 1400, 5.04, 0.41],
    [2020, 519, 13.42, 0.71],
  ]) {
    const p = point(x, y, d)
    w.block(p.x, p.z, r)
  }
}
