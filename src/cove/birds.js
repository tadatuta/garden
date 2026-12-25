import { wing, articulate } from './wings.js'
import { blink, drift, pulse } from '../world/rig.js'
import { plume } from './plumage.js'
import { Studio, point } from './studio.js'
import { randomSeed, TAU } from '../paint.js'

const ink = 0x0d0c08
function cover(fallback, alpha) {
  return [fallback, Math.max(0, Math.min(1, alpha))]
}
function eye(s, skin, x, y, r, rim) {
  for (const side of [1, -1]) {
    const d = skin(x, y, side),
      unit = (r * d) / 1660
    s.egg(x, y, d + side * 0.29 * unit, r * 1.42, r * 1.28, r * 0.53, rim, 0, 24)
    s.egg(x, y, d + side * 0.17 * unit, r * 1.12, r * 1.07, r * 0.55, ink, 0, 24)
    s.egg(
      x + r * 0.05,
      y - r * 0.05,
      d - side * 0.24 * unit,
      r * 0.74,
      r * 0.74,
      r * 0.22,
      0x080606,
      0,
      19
    )
    const cover = new Studio(s.world, 'Мигающее веко')
    const depth = d - side * unit * 0.734
    cover.egg(x, y, depth, r * 1.139, r * 1.081, r * 0.212, rim, 0, 16)
    const sheet = cover.finish([x, y, depth])
    const lids = (s.lids ??= [])
    lids.push({ sheet, unit })
    const lid = Array.from({ length: 9 }, (_, j) => {
      const a = Math.PI * (0.03 + (0.94 * j) / 8)
      return [x + Math.cos(a) * r * 1.11, y - Math.sin(a) * r, d - side * 0.14 * unit]
    })
    s.hose(lid, [0.3, 0.69, 0.9, 1.08, 1.07, 1.01, 0.88, 0.68, 0.3], [0x724e2a, 0.38], 5)
    s.egg(
      x + r * 0.24,
      y - r * 0.39,
      d - side * unit * 0.44,
      r * 0.162,
      r * 0.128,
      r * 0.05,
      0xffedc5,
      0,
      9
    )
    s.egg(
      x - r * 0.34,
      y + r * 0.36,
      d - side * unit * 0.414,
      r * 0.071,
      r * 0.062,
      r * 0.049,
      0xa08459,
      0,
      7
    )
  }
}
// Two keratin edges, the line of the gape and the naris follow the actual
// bill section on each side, even while the bird turns its head.
function beak(s, dye, axis, rows) {
  const [root, top, bottom, depth] = rows[1]
  s.bill = [root, (top + bottom) / 2, depth]
  const skin = plume(s, dye, axis, rows, null, 24)
  for (const side of [-1, 1]) {
    const lip = rows.map(([x, a, b]) => {
      const y = a + (b - a) * 0.68
      return [x, y, skin(x, y, side) - side * 0.002]
    })
    const n = lip.length
    s.hose(
      lip,
      lip.map((_, j) => (j === n - 1 ? 0.28 : 1.28 - j * 0.09)),
      0x24160f,
      6
    )
    const [x, a, b] = rows[1],
      h = b - a,
      y = a + h * 0.31
    if (h > 23) {
      const z = skin(x, y, side)
      s.egg(x, y, z, h * 0.124, h * 0.052, h * 0.031, 0x908565, 0.08, 10)
      s.egg(x, y, z - side * 0.009, h * 0.09, h * 0.035, h * 0.025, 0x302118, 0.08, 10)
    }
  }
}
function moveLids(head, s, t, id) {
  for (const e of s.lids || []) {
    const { sheet, unit } = e
    if (!e.rest) {
      sheet.position.sub(head.position)
      head.add(sheet)
      e.rest = sheet.position.clone()
    }
    const close = blink(t * 1.238, id)
    sheet.visible = close > 0.038
    sheet.scale.y = close
    sheet.position.y = e.rest.y - unit * (1 - close)
  }
}
function body(s, x, y, d, k = 0.012) {
  const mesh = s.finish([x, y, d], (m, t) => {
    m.scale.y = 1 + Math.sin(t * (1.21 + 0.44 * Math.sin(d)) + d) * k
    m.rotation.y = 0.017 * drift(t, x, 7, 3.71)
    moveLids(m, s, t, x)
  })
  articulate(s, mesh, x)
  return mesh
}
function bill(parent, s, x, y, d, a = 0.045) {
  const mesh = s.finish([x, y, d], (m, t) => {
    const shift = drift(t, x, 24, 1.917, 0.129)
    const dip = pulse((t + d) % 8.88, 1, 1.279, 1.54, 2.151)
    m.rotation.y = a * (1.891 * shift + 0.42 * Math.cos(1.75 * t + d))
    m.rotation.x = 0.054 * drift(t, x, 14, 2.6)
    m.rotation.z = 0.076 * drift(t, x, 35, 2.71, 0.211) - 0.129 * dip
    moveLids(m, s, t, x)
  })
  // Derive rest positions in the drawing's coordinates before reparenting.
  moveLids(mesh, s, 0, x)
  if (parent) {
    mesh.position.sub(parent.position)
    parent.add(mesh)
  } else articulate(s, mesh, x)
  return mesh
}
function goldfinch(w) {
  const back = new Studio(w, 'Щегол · грудка и хвост')
  plume(
    back,
    'finch',
    'x',
    [
      [534, 997, 998, 9.06, 1, 992, 993],
      [700, 958, 1016, 9.06, 32, 978, 991],
      [815, 872, 1021, 9.15, 78, 951, 998],
      [945, 738, 1019, 9.23, 124, 744, 990],
      [1030, 677, 998, 9.28, 128, 684, 985],
      [1110, 674, 954, 9.31, 95],
      [1152, 687, 857, 9.31, 63],
      [1160, 675, 784, 9.31, 36],
      [1181, 696, 710, 9.31, 2],
    ],
    (u, v) => cover(0x827252, Math.max((u - 940) / 35, (v - 958) / 14))
  )
  for (const side of [1, -1]) {
    const start = back.shapes.length
    plume(
      back,
      'mantle',
      'x',
      [
        [618, 969, 970, 9.12 - side * 0.23, 1, 979, 980],
        [725, 915, 992, 9.13 - side * 0.34, 24, 965, 987],
        [832, 843, 981, 9.15 - side * 0.48, 33, 935, 981],
        [920, 763, 961, 9.23 - side * 0.57, 42, 788, 961],
        [995, 711, 927, 9.23 - side * 0.58, 52],
        [1065, 735, 879, 9.23 - side * 0.59, 45],
        [1106, 745, 824, 9.23 - side * 0.58, 24],
        [1117, 769, 776, 9.23 - side * 0.57, 1],
      ],
      (u, v) => cover(0x302920, Math.max((u - 933) / 41, (v - 923) / 20))
    )
    wing(back, start, side, [1034, 796, 9.23 - side * 0.548], 0.82)
  }
  const backBody = body(back, 1007, 990, 9.25, 0.008)
  const head = new Studio(w, 'Щегол · алая маска')
  const skin = plume(head, 'mask', 'v', [
    [590, 1102, 1111, 9.23, 3],
    [599, 1067, 1150, 9.23, 43],
    [622, 1044, 1182, 9.23, 69],
    [648, 1036, 1199, 9.23, 81],
    [681, 1026, 1190, 9.23, 85],
    [710, 1001, 1186, 9.24, 72],
    [733, 1042, 1168, 9.25, 54],
    [767, 1102, 1155, 9.25, 25],
    [780, 1139, 1141, 9.25, 1],
  ])
  beak(head, 0x8b8569, 'x', [
    [1166, 666, 711, 9.22, 27],
    [1196, 651, 722, 9.22, 32],
    [1237, 675, 717, 9.22, 21],
    [1297, 712, 714, 9.22, 1],
  ])
  eye(head, skin, 1141, 674, 12, 0x502019)
  const mask = bill(backBody, head, 1100, 724, 9.23, 0.066)
  const berry = new Studio(w, 'Ягода на тонком стебле'),
    r = randomSeed(4404)
  berry.hose(
    [
      [1255, 704, 9.19],
      [1239, 720, 9.18],
      [1236, 739, 9.18],
    ],
    [1.5, 2, 2.5],
    0x9b984f
  )
  berry.hose(
    [
      [1261, 698, 9.19],
      [1274, 644, 9.22],
      [1263, 609, 9.22],
      [1274, 631, 9.22],
      [1252, 660, 9.21],
      [1231, 640, 9.22],
    ],
    [1.4, 1.9, 1, 1.2, 1.22, 0.8],
    0xbcb269
  )
  for (const i of [-1, 1]) {
    berry.egg(i < 0 ? 1242 : 1282, i < 0 ? 648 : 682, 9.2, 7, 21, 3, 0xb6ae55, 0.61)
  }
  for (let k = 0; k < 6; k++) {
    const v = (k / 5) * Math.PI * 0.81 + 0.28,
      d = 20 * Math.sin(v),
      count = Math.round(4 + d * 0.34)
    for (let j = 0; j < count; j++) {
      const u = (TAU * j) / count + k
      const z = 9.18 + 0.112 * Math.cos(u) * Math.sin(v)
      const x = 1236 + d * Math.sin(u),
        y = 770 - 31 * Math.cos(v)
      berry.egg(x, y, z, 7, 8, 7, r() > 0.43 ? 0x2e1414 : 0x211215, 0, 9)
      if (j % 3 === 1) berry.egg(x + 2, y - 4, z - 0.028, 1.9, 1.4, 1.9, 0xcfae8c, 0, 7)
    }
  }
  for (let j = 0; j < 7; j++)
    berry.egg(1236 + Math.cos(j) * 10, 736 + Math.sin(j) * 4, 9.13, 10, 2, 3, 0xada574, j * 0.49, 10)
  // The stem stays pinched between the mandibles. Counter a little of
  // the head's pitch so the fruit hangs down even during the dip.
  const fruit = berry.finish([1255, 704, 9.19], (m, t) => {
    m.rotation.z = 0.07 * Math.sin(t * 2.51) - 0.61 * mask.rotation.z
    m.rotation.x = 0.08 * Math.sin(t * 1.09)
  })
  fruit.position.sub(mask.position).sub(backBody.position)
  mask.add(fruit)
}

function mallard(w) {
  const duck = new Studio(w, 'Селезень · плавучее крыло')
  plume(duck, 'mallard', 'x', [
    [42, 1073, 1074, 7.13, 2, 1069, 1074],
    [182, 998, 1091, 7.16, 44, 1047, 1084],
    [291, 977, 1130, 7.18, 72, 1012, 1126],
    [419, 941, 1156, 7.16, 113, 947, 1150],
    [569, 928, 1167, 7.13, 111, 943, 1152],
    [672, 960, 1161, 7.1, 94, 1008, 1150],
    [773, 1035, 1120, 7.08, 48],
    [867, 1044, 1119, 7.09, 34],
    [902, 1082, 1083, 7.07, 1],
  ])
  for (const side of [-1, 1]) {
    const start = duck.shapes.length
    plume(duck, 'drake', 'x', [
      [95, 1067, 1069, 7.14 - side * 0.12, 1],
      [320, 989, 1110, 7.13 - side * 0.27, 22, 1008, 1108],
      [473, 939, 1121, 7.14 - side * 0.4, 25, 947, 1118],
      [579, 935, 1083, 7.14 - side * 0.42, 31, 1002, 1081],
      [711, 1016, 1052, 7.14 - side * 0.27, 15],
      [735, 1041, 1042, 7.14 - side * 0.19, 1],
    ])
    wing(duck, start, side, [605, 1034, 7.14 - side * 0.324], 0.78)
  }
  const duckBody = body(duck, 396, 1115, 7.17, 0.023)
  const face = new Studio(w, 'Селезень · оперение бутылочного цвета')
  const skin = plume(face, 'emerald', 'x', [
    [735, 1042, 1095, 7.09, 26],
    [790, 1046, 1116, 7.06, 39],
    [911, 1023, 1128, 7.04, 57],
    [962, 1029, 1122, 7.02, 41],
    [997, 1052, 1106, 7.03, 30],
    [1008, 1080, 1082, 7.03, 1],
  ])
  beak(face, 0x997326, 'x', [
    [967, 1091, 1110, 7.03, 12],
    [1005, 1072, 1115, 7.03, 19],
    [1042, 1091, 1125, 7.03, 19],
    [1072, 1105, 1127, 7.03, 14],
    [1086, 1114, 1117, 7.03, 1],
  ])
  eye(face, skin, 951, 1071, 7, 0x29271c)
  bill(duckBody, face, 790, 1087, 7.04, 0.098)
}

function kingfisher(w) {
  const bodyMesh = new Studio(w, 'Зимородок · лапы и кобальтовые кроющие')
  for (let i = 0; i < 2; i++) {
    const x = i * 28,
      d = 6.97 - i * 0.23
    bodyMesh.hose(
      [
        [208 + x, 899, d],
        [227 + x, 931, d],
        [259 + x, 983, d],
      ],
      [11, 8, 4],
      0x9e4617
    )
    for (let j = 0; j < 8; j++) {
      const t = j / 8
      bodyMesh.egg(232 + x + 26 * t, 941 + 41 * t, d, 8.8 - 3.5 * t, 3.8, 7.7 - 3 * t, 0x743113, 0.49, 9)
    }
    for (let j = 0; j < 4; j++) {
      const z = d + (j - 1.5) * 0.032
      bodyMesh.hose(
        [
          [259 + x, 983, d],
          [278 + x, 978 + 6 * j, d],
          [310 + x, 973 + j * 10, z],
          [331 + x, 977 + j * 13, z],
        ],
        [3.8, 2.9, 2.2, 0.49],
        0xb85723,
        5
      )
      bodyMesh.hose(
        [
          [320 + x, 973 + j * 12, z],
          [332 + x, 979 + j * 13, z],
          [337 + x, 986 + j * 13, z],
        ],
        [2, 1.21, 0.16],
        0x613318
      )
    }
  }
  plume(bodyMesh, 'king', 'v', [
    [582, 321, 366, 6.93, 22],
    [621, 286, 429, 6.96, 64],
    [686, 254, 410, 6.99, 78],
    [738, 206, 407, 7.02, 110],
    [790, 195, 398, 7.06, 106],
    [858, 177, 353, 7.09, 91],
    [937, 179, 285, 7.09, 65],
    [986, 157, 219, 7.09, 47],
    [1041, 158, 170, 7.09, 13],
  ])
  for (const side of [1, -1]) {
    const start = bodyMesh.shapes.length
    plume(bodyMesh, 'cobalt', 'v', [
      [686, 247, 302, 6.97 - side * 0.246, 11],
      [710, 216, 349, 6.98 - side * 0.31, 27],
      [741, 187, 362, 6.98 - side * 0.35, 38],
      [828, 166, 330, 6.98 - side * 0.35, 43],
      [899, 169, 275, 7 - side * 0.32, 28],
      [955, 174, 225, 7.03 - side * 0.21, 31],
      [1035, 160, 169, 7.085 - side * 0.045, 4],
    ])
    wing(bodyMesh, start, side, [287, 743, 6.98 - side * 0.321], 1.15)
  }
  for (let i = -4; i <= 4; i++) {
    const side = i / 4,
      base = 7.06 + side * 0.24
    const y = 1049 - Math.abs(i) * 5
    plume(
      bodyMesh,
      'quill',
      'v',
      [
        [816, 199, 228, base, 12],
        [917, 166, 214, base + 0.036, 22],
        [990, 157, 189, base + 0.021, 16],
        [y, 156 + i, 164 + i, base + 0.018, 5],
      ],
      [i % 2 ? 0x11435e : 0x0f3246, 0.57],
      8,
      (u, v) => [216 + (u - 196) * 0.47, 790 + (v - 811) * 0.37]
    )
  }
  const kingfisherBody = body(bodyMesh, 256, 930, 7.04)
  const head = new Studio(w, 'Зимородок · длинный клюв')
  const skin = plume(head, 'cap', 'v', [
    [562, 366, 387, 6.99, 8],
    [572, 327, 428, 6.99, 48],
    [592, 299, 451, 6.99, 75],
    [623, 268, 444, 6.99, 88],
    [657, 250, 418, 6.99, 86],
    [689, 246, 406, 7, 81],
    [714, 286, 366, 7.02, 31],
    [718, 338, 341, 7.02, 2],
  ])
  beak(head, 0x29342c, 'x', [
    [385, 615, 631, 6.94, 12],
    [448, 584, 622, 6.95, 21],
    [576, 557, 577, 7.01, 10],
    [662, 544, 546, 7.07, 1],
  ])
  eye(head, skin, 395, 609, 8, 0x271a13)
  bill(kingfisherBody, head, 339, 676, 6.99, 0.066)
}

// Project the contour first. Then wrap each unseen flight feather around
// the breast, sampling clean pigment along the grain of a painted wing.
function flights(s, skin, side, root, tip, colors, patch) {
  const start = s.shapes.length
  const [rx, ry, dr] = root,
    [tx, ty, dt] = tip
  for (let i = 0; i < 10; i++) {
    const q = i / 9
    const x1 = rx + Math.sin(q * Math.PI) * dr * 0.26
    const y1 = ry + q * dr
    const x0 = tx + q * dt * 0.87 + Math.sin(i * 2.58) * 8,
      y0 = ty + dt * q
    const stations = []
    for (const t of [0, 0.13, 0.34, 0.63, 0.86, 0.97, 1]) {
      const u = x0 + (x1 - x0) * t,
        v = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * (17 - 12 * q)
      const width = (0.018 + Math.sin(Math.PI * t) ** 0.58) * dr * 0.146
      const z = skin(u, v, side) - side * (0.008 + 0.061 * Math.sin(t * Math.PI) - 0.235 * t ** 5)
      stations.push([u, v - width, v + width, z, width * 0.47])
    }
    plume(s, 'quill', 'x', stations, [colors[i % colors.length], 0.45], 8, (u, v) => {
      const t = (u - x0) / (x1 - x0)
      const edge = v - y0 - (y1 - y0) * t
      return [patch[0] + t * patch[2], patch[1] + t * patch[3] + edge * 0.69 + i * 1.2]
    })
  }
  const shoulder = ry + dr * 0.46
  wing(s, start, side, [rx, shoulder, skin(rx, shoulder, side) + 0.15 * side])
}

function peckers(w) {
  const yellow = new Studio(w, 'Золотистая птица · спина')
  const yellowSkin = plume(
    yellow,
    'honey',
    'v',
    [
      [342, 710, 763, 11.25, 20],
      [395, 637, 777, 11.24, 76],
      [451, 579, 735, 11.26, 91],
      [482, 485, 734, 11.06, 107],
      [523, 425, 721, 11.05, 118],
      [589, 367, 684, 11.25, 131],
      [676, 262, 575, 11.21, 140, 444, 466],
      [813, 191, 488, 11.17, 140, 450, 461],
      [892, 220, 439, 11.15, 113, 444, 461],
      [956, 271, 368, 11.15, 42, 451, 468],
      [993, 296, 299, 11.15, 2, 451, 452],
    ],
    (x, y) => cover(y > 614 ? 0x8d7237 : 0xc4ad49, Math.max((431 - y) / 28, (x - 686) / 15))
  )
  for (const side of [1, -1])
    flights(
      yellow,
      yellowSkin,
      side,
      [578, 481, 167],
      [199, 779, 105],
      [0x8b752b, 0xaa893c, 0xaa9146],
      [963, 830, 94, -64]
    )
  const yellowBody = body(yellow, 523, 812, 11.28)
  const crown = new Studio(w, 'Золотистая птица · красная шапочка')
  const skin = plume(crown, 'cinnamon', 'v', [
    [308, 730, 744, 11.2, 5],
    [316, 698, 771, 11.2, 42],
    [330, 678, 797, 11.2, 61],
    [355, 656, 802, 11.2, 72],
    [384, 635, 780, 11.21, 81],
    [420, 607, 754, 11.23, 76],
    [458, 588, 720, 11.25, 69],
    [476, 662, 691, 11.26, 12],
  ])
  beak(crown, 0x684930, 'x', [
    [731, 383, 391, 11.19, 9],
    [795, 326, 362, 11.19, 24],
    [890, 318, 332, 11.13, 8],
    [970, 311, 312, 11.05, 1],
  ])
  eye(crown, skin, 763, 347, 10, 0x967854)
  bill(yellowBody, crown, 698, 418, 11.23)
  const robin = new Studio(w, 'Палевая птица · грудь')
  const buffSkin = plume(
    robin,
    'tawny',
    'v',
    [
      [555, 768, 826, 10.37, 22],
      [595, 715, 861, 10.38, 73],
      [652, 611, 830, 10.39, 106],
      [694, 535, 825, 10.36, 143],
      [738, 474, 816, 10.38, 151],
      [817, 370, 789, 10.37, 176],
      [872, 332, 746, 10.38, 181],
      [939, 382, 613, 10.4, 93, 653, 702],
      [969, 397, 562, 10.41, 70, 673, 706],
      [996, 440, 519, 10.43, 35, 662, 704],
      [1007, 479, 481, 10.42, 1, 675, 679],
    ],
    (x, y) => cover(y > 770 ? 0xa19074 : 0xb1885a, Math.min((x - 706) / 28, (848 - y) / 45))
  )
  for (const side of [1, -1])
    flights(
      robin,
      buffSkin,
      side,
      [635, 676, 143],
      [341, 866, 70],
      [0x6c5843, 0x6e5b4b, 0x493f34],
      [955, 837, 102, -73]
    )
  const robinBody = body(robin, 694, 897, 10.38)
  const head = new Studio(w, 'Палевая птица · голова')
  const skin2 = plume(head, 'buff', 'v', [
    [492, 801, 829, 10.4, 10],
    [503, 776, 887, 10.4, 50],
    [530, 742, 904, 10.41, 78],
    [571, 720, 872, 10.38, 84],
    [612, 700, 844, 10.38, 72],
    [659, 712, 814, 10.38, 46],
    [673, 738, 772, 10.38, 12],
  ])
  beak(head, 0x97805d, 'x', [
    [847, 531, 558, 10.36, 20],
    [882, 504, 544, 10.36, 21],
    [947, 492, 508, 10.38, 10],
    [980, 485, 486, 10.38, 1],
  ])
  eye(head, skin2, 822, 537, 9, 0x594631)
  bill(robinBody, head, 770, 615, 10.38)
}

function hoopoe(w) {
  const chest = new Studio(w, 'Удод · грудь')
  const hoopoeSkin = plume(
    chest,
    'hoopoe',
    'v',
    [
      [411, 246, 338, 9.45, 46],
      [492, 191, 373, 9.45, 90],
      [555, 185, 387, 9.47, 118],
      [616, 161, 376, 9.48, 135, 162, 263],
      [688, 128, 319, 9.51, 106, 145, 219],
      [790, 40, 263, 9.56, 108, 137, 199],
      [991, -38, 137, 9.61, 55, 111, 156],
      [1035, -45, 25, 9.6, 11, 45, 61],
    ],
    (u, v) => cover(0x201e1a, (688 - v) / 24)
  )
  for (const side of [1, -1])
    flights(
      chest,
      hoopoeSkin,
      side,
      [246, 546, 146],
      [42, 763, 119],
      [0x0e0d09, 0x100e08, 0xa3a18c, 0x100f0a, 0x131511],
      [1009, 901, 74, -87]
    )
  const chestBody = body(chest, 246, 749, 9.46)
  const head = new Studio(w, 'Удод · раскрытый веер')
  const skin = plume(head, 'crest', 'v', [
    [344, 286, 288, 9.4, 1],
    [370, 227, 342, 9.4, 62],
    [417, 215, 379, 9.4, 91],
    [454, 203, 383, 9.4, 91],
    [482, 211, 362, 9.4, 74],
    [506, 230, 337, 9.4, 56],
    [517, 277, 281, 9.4, 2],
  ])
  beak(head, 0x484531, 'x', [
    [326, 464, 479, 9.4, 10],
    [376, 447, 470, 9.4, 15],
    [420, 443, 466, 9.4, 14],
    [477, 450, 467, 9.4, 9],
    [532, 463, 479, 9.41, 8],
    [573, 487, 498, 9.42, 4],
    [584, 500, 509, 9.42, 2],
  ])
  eye(head, skin, 349, 447, 11, 0x332c21)
  for (const [i, [x, y, w]] of [
    [193, 238, 20],
    [221, 215, 21],
    [251, 208, 22],
    [278, 187, 23],
    [320, 184, 27],
    [351, 173, 31],
    [392, 165, 32],
    [429, 187, 30],
    [454, 221, 24],
    [487, 264, 23],
    [481, 314, 19],
    [455, 344, 16],
  ].entries()) {
    const bx = 244 + i * 11,
      by = 409 + Math.max(i - 6, 0) * 5
    const dx = x - bx,
      dy = y - by
    const pts = [0, 0.17, 0.53, 0.93, 0.99, 1].map((t) => [
      bx + dx * t + (i - 4) * Math.sin(t * Math.PI) * 3,
      by + dy * t,
      9.43 - 0.029 * Math.sin(t * 4 + i),
    ])
    const vane = head.hose(
      pts,
      [13, w * 0.86, w * 1.21, w * 1.16, w * 0.83, 2],
      (u, v) => (v < 300 && u > 268 && u < 395 ? 0xcaae72 : null),
      9
    )
    const { brush, position, dye, uv } = vane.attributes
    for (let j = 0; j < position.count; j++) {
      const l = Math.floor(j / 10) / 18,
        q = (j % 10) / 9
      brush.setXYZW(j, q * 0.71, 1 - l, 2, 0.97)
      const back = position.getZ(j) < point(uv.getX(j) * 2250, (1 - uv.getY(j)) * 1800, 9.47).z
      if (back) {
        const shade = l > 0.78 ? 0.135 : l > 0.63 ? 0.92 : 0.762
        dye.setXYZW(j, shade, shade * 0.84, shade * 0.59, 0.14)
      }
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = (i - 8.5) / 10
    const tipX = 350 + Math.sin(a) * 205,
      tipY = 397 - Math.cos(a) * 235
    const d = 9.49 + Math.sin(i * 3) * 0.04
    head.hose(
      [
        [284 + a * 43, 407, d],
        [306 + a * 127, 277 + a * a * 54, d + 0.033],
        [tipX, tipY, d + 0.061],
        [tipX + a * 9, tipY - 21, d + 0.084],
      ],
      [2.1, 2.3, 1.63, 0.22],
      i % 3 === 0 ? 0x241b0e : 0x4b3822,
      5
    )
  }
  // A short forward row cups the crouching figure where the crest parts.
  for (let i = -6; i <= 6; i++) {
    const u = 346 + i * 11
    const v = 238 + Math.abs(i) * 1.6 + 11 * Math.sin(i * 7.68)
    const c = (x, y) => (y < v + 12 ? 0x47311c : [i % 2 ? 0xd2b881 : 0xc3a072, 0.41])
    head.hose(
      [
        [296 + 6 * i, 399, 9.37],
        [u - 14, 329, 9.17],
        [u, v + 24, 9.06],
        [u + 3, v, 9.059],
      ],
      [5, 10, 11, 1],
      c,
      8
    )
    head.hose(
      [
        [u - 14, 329, 9.11],
        [u, v + 24, 8.998],
        [u + 2, v + 6, 9.028],
      ],
      [0.69, 1.28, 0.38],
      0xe7d198,
      4
    )
  }
  bill(chestBody, head, 299, 472, 9.4, 0.036)
}
function edges(w) {
  const rear = new Studio(w, 'Хохлатая птица в тени')
  const skin = plume(
    rear,
    'shadow',
    'v',
    [
      [-142, 11, 16, 11.91, 2],
      [-54, -25, 98, 11.91, 71],
      [0, -48, 143, 11.91, 88],
      [127, -55, 147, 11.91, 123],
      [181, -54, 142, 11.9, 96],
      [245, -57, 135, 11.94, 94],
      [355, -83, 126, 11.95, 97],
      [610, -140, 94, 11.94, 94],
      [952, -108, 14, 11.91, 75],
      [976, -33, -28, 11.91, 1],
    ],
    (x, y) => cover(0x392e16, Math.min((265 - y) / 19, (x - 12) / 30))
  )
  beak(rear, 0x524c39, 'x', [
    [117, 184, 208, 11.87, 16],
    [148, 159, 215, 11.87, 29],
    [252, 188, 199, 11.87, 7],
    [276, 192, 193, 11.87, 1],
  ])
  eye(rear, skin, 106, 182, 12, 0x8c8854)
  for (const side of [-1, 1])
    flights(
      rear,
      skin,
      side,
      [67, 355, 166],
      [-116, 647, 109],
      [0x4d361f, 0x382b19, 0x887243],
      [814, 969, 86, -56]
    )
  bill(null, rear, 55, 402, 11.91, 0.042)
  const hen = new Studio(w, 'Утка на заднем плане')
  const mask = plume(
    hen,
    'teal',
    'v',
    [
      [256, -1, 11, 10.81, 12],
      [275, -73, 97, 10.81, 80],
      [318, -76, 127, 10.83, 106],
      [366, -71, 91, 10.84, 86],
      [412, -103, 68, 10.86, 89],
      [521, -142, 123, 10.89, 140],
      [613, -125, 155, 10.96, 160],
      [745, -93, 86, 10.99, 76],
      [924, -8, 0, 10.99, 3],
    ],
    (x, y) => cover(0x46351c, Math.min((x - 14) / 22, (654 - y) / 29))
  )
  beak(hen, 0xab842f, 'x', [
    [78, 326, 359, 10.78, 18],
    [121, 307, 364, 10.78, 28],
    [187, 349, 381, 10.81, 21],
    [214, 364, 375, 10.82, 9],
  ])
  eye(hen, mask, 47, 306, 8, 0x40311e)
  for (const side of [1, -1])
    flights(
      hen,
      mask,
      side,
      [42, 481, 115],
      [-102, 621, 101],
      [0x522b14, 0x624322, 0x362915],
      [457, 1042, 98, -41]
    )
  body(hen, 63, 491, 10.8)
}
export function birds(world) {
  goldfinch(world)
  mallard(world)
  kingfisher(world)
  peckers(world)
  hoopoe(world)
  edges(world)
  for (const [x, y, d, r] of [
    [980, 883, 9.18, 0.69],
    [787, 948, 9.11, 0.34],
    [630, 1052, 7.15, 0.46],
    [414, 1043, 7.16, 0.51],
    [233, 1045, 7.16, 0.36],
    [920, 1082, 7.06, 0.29],
    [273, 784, 6.98, 0.45],
    [705, 709, 10.39, 0.68],
    [492, 656, 11.24, 0.71],
    [260, 603, 9.47, 0.64],
    [58, 520, 10.89, 0.68],
    [41, 344, 11.93, 0.57],
  ]) {
    const p = point(x, y, d)
    world.block(p.x, p.z, r)
  }
}
