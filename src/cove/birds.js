import { DynamicDrawUsage } from 'three'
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
    const skin = plume(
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
    // Extend the black flights and the gold bar onto the inner faces and the
    // visible reverse. Shorter secondaries overlap the roots of the primaries.
    for (const face of side < 0 ? [-side, side] : [-side]) {
      for (const secondary of [false, true]) {
        const count = secondary ? 7 : 9
        for (let i = 0; i < count; i++) {
          const q = i / (count - 1)
          const toe = secondary ? 795 + 68 * q : 648 + 137 * q
          const edge = secondary ? 917 - 28 * q : 966 - 21 * q
          const root = secondary ? 1020 + 22 * q : 940 + 64 * q
          const shoulder = secondary ? 786 + 49 * q : 812 + 58 * q
          const rows = [0, 0.12, 0.36, 0.62, 0.86, 1].map((t) => {
            const u = toe + (root - toe) * t
            const v = edge + (shoulder - edge) * t + Math.sin(Math.PI * t) * (24 - 12 * q)
            const relief = (secondary ? 0.042 : 0.022) * Math.sin(Math.PI * t)
            const depth = skin(u, v, face) - face * (relief + 0.004 - 0.031 * t ** 4)
            const width = 0.5 + (secondary ? 10 : 7) * Math.sin(Math.PI * t) ** 0.65
            return [u, v - width, v + width, depth, width * 0.22]
          })
          plume(
            back,
            'quill',
            'x',
            rows,
            (u) => {
              if (u > 800 + 30 * q && u < 900 + 36 * q && q > 0.24) return i % 2 ? 0xa48b42 : 0xb49b4e
              return secondary ? 0x453b29 : i % 2 ? 0x2d2821 : 0x373026
            },
            w.cpu ? 6 : 8
          )
        }
      }
    }
    wing(back, start, side, [1034, 796, 9.23 - side * 0.548], side > 0 ? 0.55 : 0.82)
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
  for (const {
    attributes: { uv, dye },
  } of head.shapes) {
    for (let i = 0; i < dye.count; i++) {
      const u = uv.getX(i) * 2250
      const v = (1 - uv.getY(i)) * 1800
      const edge = 1107 + 0.41 * Math.max(0, v - 629)
      const red = Math.max(0, Math.min(1, (u - edge) / 13, (734 - v) / 14, (v - 601) / 24))
      dye.setXYZ(
        i,
        dye.getX(i) * (1 - red) + 0.62 * red,
        dye.getY(i) * (1 - red) + 0.19 * red,
        dye.getZ(i) * (1 - red) + 0.065 * red
      )
    }
  }
  const grip = [1255, 704, 9.19]
  const jaws = [
    [1166, 666, 693, 711, 9.22, 27, 0],
    [1196, 651, 687, 722, 9.22, 32, 0],
    [1237, 675, 699, 717, 9.202, 21, 0.2],
    [grip[0], 686, grip[1], 716, grip[2], 15, 1.05],
    [1277, 700, 709, 715, 9.205, 7.5, 0.5],
    [1297, 712, 713, 714, 9.22, 0.9, 0],
  ]
  const upper = plume(
    head,
    0x8c8d7a,
    'x',
    jaws.map(([u, crown, seam, jaw, d, width, gap]) => [u, crown, seam - gap, d, width]),
    null,
    24
  )
  plume(
    head,
    0x625641,
    'x',
    jaws.map(([u, crown, seam, jaw, d, width, gap]) => [u, seam + gap, jaw, d, width * 0.83]),
    null,
    24
  )
  head.bill = [1196, 686.5, 9.22]
  eye(head, skin, 1141, 674, 12, 0x42231a)
  for (const side of [-1, 1]) {
    const d = skin(1141, 674, side)
    const lid = Array.from({ length: 9 }, (_, j) => {
      const a = ((j + 0.3) / 8.6) * Math.PI
      return [1141 + 13.5 * Math.cos(a), 674 - 12.4 * Math.sin(a), d - side * 0.014]
    })
    head.hose(lid, [0.18, 0.48, 0.66, 0.73, 0.69, 0.59, 0.5, 0.39, 0.15], 0x69402d, 5)
    const naris = upper(1194, 671, side)
    head.egg(1194, 671, naris - side * 0.004, 3.6, 1.55, 1, 0x5a594a, 0.21, 9)
  }
  head.hose(
    [grip, [1261, 680, 9.201], [1274, 644, 9.22], [1263, 609, 9.22]],
    [1.65, 1.42, 1.23, 0.68],
    0xb5a764
  )
  head.hose(
    [
      [1270, 653, 9.219],
      [1252, 660, 9.21],
      [1231, 640, 9.22],
    ],
    [1.1, 0.94, 0.59],
    0xbcb269
  )
  head.egg(1242, 648, 9.2, 7, 21, 3, 0xb6ae55, 0.61)
  head.egg(1282, 682, 9.2, 7, 21, 3, 0xb6ae55, 0.61)
  const headPivot = [1100, 724, 9.23],
    period = 8.88
  const pitch = (t) =>
    0.059 * drift(t, 1100, 35, 2.71, 0.211) -
    0.105 * pulse((t + headPivot[2]) % period, 1, 1.279, 1.54, 2.151)
  const mask = head.finish(headPivot, (m, t) => {
    m.rotation.set(
      0.046 * drift(t, 1100, 14, 2.6),
      0.053 * (1.891 * drift(t, 1100, 24, 1.917, 0.129) + 0.42 * Math.cos(1.75 * t + headPivot[2])),
      pitch(t)
    )
    moveLids(m, head, t, 1100)
  })
  moveLids(mask, head, 0, 1100)
  mask.userData.coveVoiceCue = [period, 1.45 + period - headPivot[2]]
  mask.position.sub(backBody.position)
  backBody.add(mask)
  const berry = new Studio(w, 'Ягода на тонком стебле'),
    r = randomSeed(4404),
    fruitDepth = 9.34
  berry.hose([grip, [1239, 720, 9.26], [1236, 739, fruitDepth]], [1.65, 1.8, 2.5], 0x9b984f)
  for (let k = 0; k < 6; k++) {
    const v = (k / 5) * Math.PI * 0.81 + 0.28,
      d = 20 * Math.sin(v),
      count = Math.round(4 + d * 0.34)
    for (let j = 0; j < count; j++) {
      const u = (TAU * j) / count + k
      const z = fruitDepth + 0.112 * Math.cos(u) * Math.sin(v)
      const x = 1236 + d * Math.sin(u),
        y = 770 - 31 * Math.cos(v)
      berry.egg(x, y, z, 7, 8, 7, r() > 0.43 ? 0x2e1414 : 0x211215, 0, 9)
      if (j % 3 === 1) berry.egg(x + 2, y - 4, z - 0.028, 1.9, 1.4, 1.9, 0xcfae8c, 0, 7)
    }
  }
  for (let j = 0; j < 7; j++)
    berry.egg(
      1236 + Math.cos(j) * 10,
      736 + Math.sin(j) * 4,
      fruitDepth - 0.04,
      10,
      2,
      3,
      0xada574,
      j * 0.49,
      10
    )
  // The sprig is held in the gape. The hanging stem follows the dip with a
  // short delay, turning at the grip shared by the two mandibles.
  const fruit = berry.finish(grip, (m, t) => {
    m.rotation.z = 0.028 * Math.sin(t * 2.39) - 0.86 * pitch(t - 0.18)
    m.rotation.x = 0.047 * Math.sin(t * 1.29)
  })
  fruit.position.sub(mask.position).sub(backBody.position)
  mask.add(fruit)
  return backBody
}

function mallard(w) {
  const unit = (v) => Math.max(0, Math.min(1, v))
  const cue = [9, 2.1]
  const duck = new Studio(w, 'Селезень · плавучее крыло')
  // The breast, narrow throat and green head share a single surface. Extend
  // the belly a little below the lake, leaving the wash of white above it.
  const backSkin = plume(duck, 'mallard', 'x', [
    [42, 1073, 1074, 7.13, 2, 1069, 1074],
    [182, 998, 1091, 7.16, 44, 1047, 1084],
    [291, 977, 1130, 7.18, 72, 1012, 1126],
    [419, 941, 1173, 7.16, 113, 947, 1150],
    [569, 928, 1180, 7.13, 111, 943, 1155],
    [672, 960, 1155, 7.1, 94, 1008, 1150],
    [734, 1003, 1136, 7.085, 67, 1008, 1135],
    [759, 1021, 1128, 7.08, 53],
    [773, 1028, 1122, 7.075, 45],
    [782, 1032, 1118, 7.07, 40],
    [791, 1035, 1114, 7.066, 37],
    [804, 1039, 1113, 7.063, 36],
    [836, 1038, 1119, 7.058, 41],
    [876, 1026, 1124, 7.046, 52],
    [910, 1021, 1128, 7.04, 57],
    [947, 1026, 1124, 7.028, 51],
    [975, 1039, 1117, 7.022, 38],
    [993, 1055, 1105, 7.025, 26],
    [1006, 1079, 1083, 7.03, 2],
  ])
  const shell = duck.shapes[0].attributes
  const bending = []
  for (let i = 0; i < shell.position.count; i++) {
    const x = shell.uv.getX(i) * 2250
    const y = (1 - shell.uv.getY(i)) * 1800
    const wet = unit((0.13 - shell.position.getY(i)) / 0.17)
    const collarX = 787 - 7 * unit((y - 1051) / 68)
    const collar = unit(1.35 - Math.abs(x - collarX) / 8) * unit((y - 1047) / 16)
    const green = unit((x - collarX + 3) / 21)
    const throat = unit((y - 1051) / 70)
    const { dye, brush } = shell
    const blend = (base, crown, lower, white) =>
      ((base * (1 - green) + (crown - throat * (crown - lower)) * green) * (1 - collar) +
        white * collar) *
      (1 - 0.2 * wet)
    dye.setXYZW(
      i,
      blend(dye.getX(i), 0.32, 0.16, 0.72),
      blend(dye.getY(i), 0.38, 0.21, 0.72),
      blend(dye.getZ(i), 0.16, 0.07, 0.59),
      dye.getW(i) * (1 - 0.38 * wet)
    )
    brush.setW(i, brush.getW(i) * (1 - 0.32 * green))
    if (x > 754) {
      const span = unit((x - 754) / 119)
      bending.push([i, span * span * (3 - 2 * span)])
    }
  }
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
    // The near wing bears the weight of the forward sitter.
    wing(duck, start, side, [605, 1034, 7.14 - side * 0.324], side > 0 ? 0.19 : 0.78)
  }
  const waterPivot = [396, 1115, 7.17]
  const floatY = point(...waterPivot).y
  const duckBody = duck.finish(waterPivot, (m, t) => {
    const phase = (TAU * t) / cue[0]
    m.position.y = floatY + 0.017 * Math.sin(2 * phase)
    m.rotation.x = 0.012 * Math.sin(phase)
    m.rotation.z = 0.008 * Math.sin(3 * phase)
  })
  articulate(duck, duckBody, 396)

  const face = new Studio(w, 'Селезень · оперение бутылочного цвета')
  const jaw = new Studio(w, 'Нижняя створка клюва селезня')
  const d = 7.03
  const plates = [
    [969, 1096, 1101, 1105, 7],
    [980, 1089, 1106, 1110, 12],
    [997, 1068, 1111, 1116, 16],
    [1009, 1083, 1115, 1121, 19],
    [1030, 1095, 1120, 1126, 20],
    [1053, 1105, 1124, 1129, 19],
    [1076, 1114, 1125, 1129, 13],
    [1086, 1117, 1122, 1125, 1],
  ]
  const upperSkin = plume(
    face,
    0xa28020,
    'x',
    plates.map(([x, a, b, , r]) => [x, a, b - 0.8, d, r]),
    null,
    24
  )
  const lowerSkin = plume(
    jaw,
    0x8f7336,
    'x',
    plates.map(([x, , b, c, r]) => [x, b + 0.2, c, d, r * 0.91]),
    null,
    24
  )
  for (const side of [-1, 1]) {
    const edge = (skin, x, y, lift = 0.003) => [x, y, skin(x, y, side) - side * lift]
    const lip = plates.map(([x, a, b]) => edge(upperSkin, x, b - 1 - 0.09 * (b - a)))
    face.hose(lip, [0.35, 0.8, 1.4, 1.35, 1.24, 1, 0.6, 0.12], 0x4b3213, 6)
    const rim = plates.map(([x, , b, c]) => edge(lowerSkin, x, b + (c - b) * 0.55))
    jaw.hose(rim, [0.12, 0.53, 0.76, 1.02, 1, 1.1, 0.92, 0.16], 0xbda35e, 6)
    const [x, y, z] = edge(upperSkin, 1023, 1098, 0.0035)
    face.egg(x, y, z, 5.1, 2.05, 0.9, 0x967732, -0.35, 12)
    face.egg(x, y, z - side * 0.0027, 3.8, 1.14, 0.58, 0x332916, -0.35, 10)
  }
  eye(face, backSkin, 951, 1071, 7, 0x29271c)
  face.bill = [1036, 1118, d]

  const lower = jaw.finish([982, 1105, d])
  const { position, normal } = duckBody.geometry.attributes
  position.setUsage(DynamicDrawUsage)
  const restPosition = position.array.slice(0, shell.position.count * 3)
  const restNormal = normal.array.slice(0, shell.normal.count * 3)
  const p = point(0, 0, d),
    q = p.clone()
  const head = face.finish([801, 1080, d], (m, t) => {
    const phase = (TAU * t) / cue[0]
    const call = (t % cue[0]) - cue[1]
    const open = pulse(call, 0.15, 0.35, 0.54, 0.73) + 0.86 * pulse(call, 0.77, 0.93, 1.17, 1.34)
    m.rotation.set(
      0.01 * Math.sin(phase),
      0.048 * Math.sin(phase),
      0.025 * Math.sin(2 * phase) + 0.032 * open
    )
    lower.rotation.z = -0.145 * open
    moveLids(m, face, t, 790)

    // The feathers nearest the collar blend back into the fixed breast;
    // the eye and both plates move rigidly with the forward part of the head.
    for (const [i, weight] of bending) {
      p.fromArray(restPosition, i * 3).sub(m.position)
      q.copy(p).applyQuaternion(m.quaternion)
      p.lerp(q, weight).add(m.position)
      position.setXYZ(i, p.x, p.y, p.z)
      p.fromArray(restNormal, i * 3)
      q.copy(p).applyQuaternion(m.quaternion)
      p.lerp(q, weight).normalize()
      normal.setXYZ(i, p.x, p.y, p.z)
    }
    position.needsUpdate = normal.needsUpdate = true
  })
  head.userData.coveVoiceCue = cue
  moveLids(head, face, 0, 790)
  lower.position.sub(head.position)
  head.add(lower)
  head.position.sub(duckBody.position)
  duckBody.add(head)
  duckBody.geometry.computeBoundingSphere()
  duckBody.geometry.boundingSphere.radius += 0.1
  return { duck: duckBody, backSkin }
}

function kingfisher(w, back) {
  const feet = new Studio(w, 'Зимородок · опора')
  // The near foot shows three forward digits and the short hind digit.
  // The second foot curls around the hidden shoulder of the drake's back.
  for (const [side, thigh, ankle, digits] of [
    [
      1,
      [259, 929, 6.86],
      [290, 974],
      [
        [
          [304, 973],
          [333, 968],
          [351, 970],
          [365, 976],
        ],
        [
          [308, 978],
          [334, 984],
          [354, 996],
          [367, 1012],
        ],
        [
          [306, 982],
          [322, 991],
          [331, 1002],
          [338, 1012],
        ],
        [
          [285, 980],
          [281, 984],
          [279, 990],
          [278, 994],
        ],
      ],
    ],
    [
      -1,
      [231, 939, 7.12],
      [270, 987],
      [
        [
          [281, 986],
          [295, 982],
          [309, 982],
          [318, 986],
        ],
        [
          [282, 990],
          [295, 990],
          [307, 996],
          [314, 1003],
        ],
        [
          [281, 993],
          [291, 997],
          [300, 1003],
          [304, 1009],
        ],
        [
          [265, 990],
          [260, 994],
          [255, 1000],
          [254, 1004],
        ],
      ],
    ],
  ]) {
    const contact = ([u, v], radius) => {
      const depth = back(u, v, side)
      return [u, v, depth * (1 - (side * radius * 0.75) / 1660)]
    }
    const heel = contact(ankle, 5)
    const shin = thigh.map((value, i) => value + (heel[i] - value) * 0.58)
    feet.hose([thigh, shin, heel], [8, 6.6, 5], [0x994119, 0.84], 9)
    for (let i = 1; i <= 5; i++) {
      const s = 0.38 + i * 0.095
      const [u, v, depth] = thigh.map((value, axis) => value + (heel[axis] - value) * s)
      feet.egg(u, v, depth - side * 0.009, 6.5 - i * 0.31, 1.8, 4.7, [0xbd6234, 0.44], 0.43, 9)
    }
    for (const digit of digits) {
      const [base, knuckle, nail, tip] = digit
      feet.hose(
        [heel, contact(base, 3.6), contact(knuckle, 2.6), contact(nail, 1.4)],
        [4.1, 3.6, 2.6, 1.35],
        [0xbb5625, 0.8],
        7
      )
      feet.hose([contact(nail, 1.4), contact(tip, 0.2)], [1.48, 0.16], [0x713e25, 0.82], 6)
    }
  }
  const anchor = [256, 930, 7.04]
  const mount = feet.finish(anchor)
  const call = [11.6, 4.18]
  const callTime = (t) => (t % call[0]) - call[1]
  const inhale = (t) => pulse(callTime(t), -0.57, -0.035, 0.12, 1.08)
  const bodyMesh = new Studio(w, 'Зимородок · кобальтовые кроющие')
  plume(bodyMesh, 'king', 'v', [
    [638, 313, 402, 6.99, 46],
    [669, 271, 410, 7, 72],
    [704, 225, 410, 7.01, 95],
    [746, 198, 409, 7.03, 110],
    [790, 177, 399, 7.06, 106],
    [858, 169, 353, 7.09, 91],
    [907, 175, 314, 7.09, 80],
    [937, 173, 274, 7.09, 65],
    [986, 163, 209, 7.09, 47],
    [1041, 157, 170, 7.09, 9],
  ])
  for (const side of [1, -1]) {
    const start = bodyMesh.shapes.length
    plume(bodyMesh, 'cobalt', 'v', [
      [683, 236, 297, 6.98 - side * 0.245, 10],
      [699, 220, 323, 6.99 - side * 0.297, 22],
      [724, 196, 353, 6.99 - side * 0.328, 32],
      [764, 177, 347, 7.01 - side * 0.354, 39],
      [822, 163, 327, 7.02 - side * 0.357, 40],
      [881, 164, 294, 7.04 - side * 0.314, 34],
      [925, 169, 245, 7.05 - side * 0.257, 25],
      [976, 168, 202, 7.08 - side * 0.172, 19],
      [1035, 157, 170, 7.09 - side * 0.052, 4],
    ])
    wing(bodyMesh, start, side, [287, 743, 6.98 - side * 0.321], 0.58)
  }
  for (let i = -4; i <= 4; i++) {
    const spread = i / 4
    const depth = 7.08 + spread * 0.19
    plume(
      bodyMesh,
      'quill',
      'v',
      [
        [821, 193, 220, depth, 11],
        [912, 168, 209, depth + 0.026, 18],
        [982, 158, 189, depth + 0.018, 14],
        [1044 - Math.abs(i) * 5, 156 + i, 163 + i, depth + 0.012, 4],
      ],
      [i % 2 ? 0x11435e : 0x0f3246, 0.62],
      8,
      (u, v) => [206 + (u - 196) * 0.38, 795 + (v - 821) * 0.41]
    )
  }
  const kingfisherBody = bodyMesh.finish(anchor, (mesh, t) => {
    const breath = Math.sin((3 * t * TAU) / call[0])
    mesh.scale.y = 1 + 0.005 * breath + 0.014 * inhale(t)
    mesh.scale.z = 1 + 0.008 * inhale(t)
  })
  articulate(bodyMesh, kingfisherBody, anchor[0])
  kingfisherBody.position.sub(mount.position)
  mount.add(kingfisherBody)

  const head = new Studio(w, 'Зимородок · длинный клюв')
  const skin = plume(head, 'cap', 'v', [
    [558, 367, 380, 7, 6],
    [564, 341, 413, 6.99, 37],
    [576, 311, 435, 6.99, 58],
    [591, 294, 447, 6.99, 72],
    [616, 269, 441, 6.99, 86],
    [638, 249, 423, 7, 92],
    [665, 235, 407, 7.01, 82],
    [686, 231, 390, 7.02, 67],
    [711, 275, 369, 7.03, 40],
    [726, 322, 346, 7.03, 9],
  ])
  const upper = [
    [401, 613, 628, 6.95, 11],
    [430, 590, 619, 6.95, 21],
    [452, 581, 613, 6.95, 21],
    [497, 571, 598, 6.97, 17],
    [551, 561, 581, 7, 12],
    [607, 550, 561, 7.04, 7],
    [663, 541, 543, 7.07, 1],
  ]
  plume(head, 0x404638, 'x', upper, null, 24)
  head.bill = [430, 619, 6.95]
  eye(head, skin, 395, 608, 8, 0x30281d)
  const headPivot = [339, 676, 6.99]
  const face = head.finish(headPivot, (mesh, t) => {
    const phase = t % call[0]
    const glance = pulse(phase, 0.95, 1.52, 2.29, 3.46)
    const song = pulse(callTime(t), 0, 0.11, 1.78, 2.22)
    mesh.rotation.set(0.022 * glance, -0.054 * glance + 0.017 * song, 0.014 * inhale(t) - 0.013 * glance)
    moveLids(mesh, head, t, 339)
  })
  face.userData.coveVoiceCue = call
  moveLids(face, head, 0, 339)
  face.position.sub(mount.position)
  kingfisherBody.add(face)

  const jaw = new Studio(w, 'Нижняя створка клюва зимородка')
  plume(
    jaw,
    0x23251e,
    'x',
    upper.map(([u, , lip, depth, width], i) => [
      u,
      lip - Math.min(3, width * 0.4),
      lip + [6, 9, 8, 6, 5, 3, 0.5][i],
      depth + 0.005,
      width * 0.77,
    ]),
    null,
    20
  )
  const lower = jaw.finish(head.bill, (mesh, t) => {
    const age = callTime(t)
    const syllables = pulse(age, 0, 0.085, 1.86, 2.24)
    mesh.rotation.z = -syllables * (0.013 + 0.009 * Math.sin(age * 28) ** 2)
  })
  lower.position.sub(point(...headPivot))
  face.add(lower)
  return mount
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
      [358, 689, 757, 11.25, 31],
      [395, 637, 761, 11.3, 68],
      [451, 579, 735, 11.38, 74],
      [482, 485, 728, 11.45, 76],
      [523, 425, 717, 11.58, 81],
      [589, 367, 684, 11.63, 86],
      [676, 262, 575, 11.83, 93, 444, 466],
      [813, 191, 488, 12.52, 72, 450, 461],
      [892, 220, 439, 12.36, 61, 444, 461],
      [956, 271, 368, 12.02, 34, 451, 468],
      [993, 296, 299, 11.6, 2, 451, 452],
    ],
    (x, y) => cover(y > 614 ? 0x8d7237 : 0xc4ad49, Math.max((431 - y) / 28, (x - 686) / 15))
  )
  for (const side of [1, -1]) {
    flights(
      yellow,
      yellowSkin,
      side,
      [578, 481, 167],
      [216, 779, 79],
      [0x8b752b, 0xaa893c, 0xaa9146],
      [963, 830, 94, -64]
    )
    // The folded feathers clear the hoopoe and the pale bird as the back rises.
    yellow.wings.at(-1).strength = 0.16
  }
  const cue = [11.4, 5.18]
  const phase = (t) => t % cue[0]
  const yellowBody = yellow.finish([523, 812, 11.28], (mesh, t) => {
    mesh.scale.y = 1 + 0.005 * Math.sin((2 * TAU * phase(t)) / cue[0])
  })
  articulate(yellow, yellowBody, 523)
  const crown = new Studio(w, 'Золотистая птица · красная шапочка')
  // The red cap, pale throat and olive back resemble a green woodpecker.
  const skin = plume(crown, 'cinnamon', 'v', [
    [308, 730, 744, 11.2, 5],
    [316, 693, 772, 11.2, 39],
    [330, 671, 796, 11.2, 60],
    [355, 648, 795, 11.22, 71],
    [384, 632, 775, 11.26, 77],
    [420, 608, 749, 11.32, 71],
    [452, 587, 735, 11.38, 64],
    [483, 610, 724, 11.43, 54],
    [509, 653, 686, 11.48, 14],
  ])
  // Both edges meet along the painted dark seam. The red inside shows at the root.
  const beakRows = [
    [734, 380, 389, 399, 11.23, 5],
    [754, 361, 377, 389, 11.22, 17],
    [778, 345, 366, 378, 11.2, 21],
    [795, 326, 357, 366, 11.18, 20],
    [832, 320, 347, 352, 11.15, 15],
    [890, 316, 329, 333, 11.11, 8],
    [942, 312, 317, 319, 11.07, 3],
    [971, 311, 312, 312.5, 11.05, 0.7],
  ]
  const upperSkin = plume(
    crown,
    0x584b39,
    'x',
    beakRows.map(([u, top, edge, , depth, width]) => [u, top, edge, depth, width]),
    null,
    24
  )
  const jaw = new Studio(w, 'Нижняя створка клюва золотистой птицы')
  const lowerSkin = plume(
    jaw,
    0x77422c,
    'x',
    beakRows.map(([u, , edge, bottom, depth, width]) => [u, edge - 0.2, bottom, depth, width * 0.81]),
    null,
    20
  )
  for (const side of [1, -1]) {
    const edges = beakRows.map(([u, top, edge]) => {
      const v = edge - (edge - top) * 0.22
      return [u, v, upperSkin(u, v, side) - side * 0.002]
    })
    crown.hose(edges, [0.3, 1.1, 1.9, 1.8, 1.5, 1.24, 0.62, 0.08], 0x292219, 6)
    const lining = beakRows.slice(1, 5).map(([u, , edge, bottom]) => {
      const v = (edge + bottom) / 2
      return [u, v, lowerSkin(u, v, side) - side * 0.002]
    })
    jaw.hose(lining, [0.45, 2.5, 2.35, 0.18], [0xaa4f2e, 0.37], 6)
  }
  eye(crown, skin, 763, 347, 9.3, 0x8b694c)
  crown.bill = [778, 370, 11.2]
  const pivot = [677, 458, 11.38]
  const jawPivot = [757, 376, 11.22]
  const lower = jaw.finish(jawPivot)
  const yellowHead = crown.finish(pivot, (mesh, t) => {
    const age = phase(t)
    const turn = pulse(age, 0.9, 1.72, 2.39, 3.38)
    const lift = pulse(age, 4.62, cue[1], 8.76, 10.4)
    const call = age - cue[1]
    const sound = pulse(call, 0, 0.13, 3.43, 4.22)
    const gape = sound * (0.032 + 0.02 * Math.sin(call * 16) ** 2)
    mesh.rotation.set(0.012 * turn, -0.054 * turn + 0.012 * lift, 0.023 * lift - 0.009 * turn)
    lower.rotation.z = -gape
    moveLids(mesh, crown, t, 677)
  })
  yellowHead.userData.coveVoiceCue = cue
  moveLids(yellowHead, crown, 0, 677)
  lower.position.sub(yellowHead.position)
  yellowHead.add(lower)
  yellowHead.position.sub(yellowBody.position)
  yellowBody.add(yellowHead)
}

function buffBird(w) {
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
  // Two fine dark shafts stand above the grey crown. Their hidden
  // roots run along the curvature of the nape.
  for (const [u, tip] of [
    [797, 462],
    [810, 458],
  ]) {
    head.hose(
      [
        [u - 5, 510, skin2(u - 5, 510, -1)],
        [u, 493, 10.4],
        [u + 7, tip, 10.4],
      ],
      [1.9, 1.2, 0.26],
      0x302e1d,
      5
    )
  }
  const jaw = new Studio(w, 'Палевая птица · подклювье')
  const sections = [
    [848, 529, 548, 559, 17],
    [878, 506, 537, 550, 22],
    [899, 502, 527, 538, 18],
    [936, 495, 510, 518, 11],
    [965, 489, 495, 499, 5],
    [980, 485, 486, 487, 0.6],
  ]
  const upper = plume(
    head,
    0xbca779,
    'x',
    sections.map(([x, top, seam, , r]) => [x, top, seam, 10.37, r])
  )
  plume(
    jaw,
    0xd0bc8f,
    'x',
    sections.map(([x, , seam, base, r]) => [x, seam, base, 10.37, r * 0.84])
  )
  for (const side of [-1, 1]) {
    const edge = sections.map(([x, , seam]) => [x, seam - 0.6, upper(x, seam - 0.6, side)])
    head.hose(edge, [1.4, 1.8, 1.65, 1.35, 1, 0.42], 0x282015, 6)
    head.hose(
      [
        [765, 559],
        [784, 543],
        [803, 532],
      ].map(([x, y]) => [x, y, skin2(x, y, side)]),
      [0.45, 1.4, 0.25],
      0x999281,
      5
    )
  }
  eye(head, skin2, 822, 537, 9, 0x594631)
  head.bill = [875, 537, 10.37]
  const face = bill(robinBody, head, 770, 615, 10.38, 0.031)
  const cue = [15, 7.13]
  face.userData.coveVoiceCue = cue
  const lower = jaw.finish(head.bill, (m, t) => {
    const age = (t % cue[0]) - cue[1]
    m.rotation.z = -0.054 * pulse(age, 0, 0.17, 2.14, 2.38) * (0.72 + 0.28 * Math.sin(32 * t))
  })
  lower.position.sub(point(770, 615, 10.38))
  face.add(lower)
}

function hoopoe(w) {
  const call = [14, 11]
  const inhale = (phase) => pulse(phase, 10.28, 10.73, 11.04, 11.39)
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
  // The visible breast keeps its contour. The unseen flank narrows where
  // the shadowed listener leans out behind it.
  for (const {
    attributes: { position },
  } of chest.shapes) {
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i)
      const taper = pulse(x, -4.1, -3.7, -3.15, -3.02) * pulse(y, 1.78, 2.02, 2.69, 2.98)
      if (taper && z < -35.2) position.setZ(i, z + taper * (-35.2 - z) * 0.9)
    }
  }
  for (const shape of chest.shapes) shape.computeVertexNormals()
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
  chest.wings[0].strength = 0.42
  chest.wings[1].strength = 0.46
  const chestBody = chest.finish([246, 749, 9.46], (mesh, t) => {
    const draw = inhale(t % call[0])
    mesh.scale.y = 1 + 0.004 * Math.sin((3 * TAU * t) / call[0]) + 0.008 * draw
    mesh.scale.z = 1 + 0.004 * draw
  })
  articulate(chest, chestBody, 246)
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
  const frontCrown = [head.shapes.at(-1)]
  const billRows = [
    [326, 464, 477, 9.4, 10],
    [376, 447, 464, 9.4, 15],
    [420, 443, 459, 9.4, 14],
    [477, 450, 463, 9.4, 9],
    [532, 463, 475, 9.41, 8],
    [573, 487, 495, 9.42, 4],
    [584, 500, 507, 9.42, 1],
  ]
  plume(head, 0x484531, 'x', billRows, null, 24)
  head.bill = [376, 464, 9.4]
  eye(head, skin, 349, 447, 11, 0x332c21)

  const segments = w.cpu ? 8 : 14
  // The broad feathers frame the elbow on the left and the trailing hand
  // on the right. The clean pigment continues onto the hidden backs.
  for (const [i, [x, y, width, root, depth]] of [
    [194, 222, 10, 240, 9.12],
    [211, 216, 14, 249, 9.115],
    [237, 208, 17, 259, 9.09],
    [263, 197, 18, 273, 9.07],
    [287, 190, 19, 284, 9.11],
    [313, 191, 20, 296, 9.46],
    [343, 192, 23, 308, 9.46],
    [375, 185, 22, 319, 9.46],
    [407, 184, 21, 331, 9.45],
    [435, 183, 18, 358, 9.2],
    [484, 225, 18, 357, 9.02],
    [498, 250, 11, 360, 9.18],
    [492, 305, 10, 367, 9.245],
  ].entries()) {
    const base = 397 + Math.max(i - 4, 0) * 4
    const at = (t) => y + (base - y) * t
    // Hidden vanes bow around the knees and rejoin the crown below the feet.
    const central = i >= 5 && i <= 8
    const bow = (t) => (central ? 0.335 * pulse(at(t), 212, 282, 388, base + 12) : 0)
    const spread = i > 8 ? 0.92 : 0.77
    head.loft(
      'v',
      [
        [y, x - width * 0.54, x + width * 0.27, depth, 2],
        [y + 7, x - width * 0.93, x + width * 0.75, depth + 0.006, 5],
        [at(0.19), x - width, x + width, depth + 0.02 + bow(0.19), 6],
        [
          at(0.49),
          x * spread + root * (1 - spread) - width,
          x * 0.85 + root * 0.15 + width * 0.66,
          0.8 * depth + 0.2 * 9.47 + bow(0.49),
          6,
        ],
        [
          at(0.78),
          x * 0.33 + root * 0.67 - width * 0.78,
          x * 0.41 + root * 0.59 + width * 0.78,
          0.32 * depth + 0.68 * 9.49 + bow(0.78),
          5,
        ],
        ...(central ? [[390, root - 12, root + 12, 9.77, 5]] : []),
        [base, root - 7, root + 7, 9.48, 3],
      ],
      null,
      segments
    )
    const vane = head.shapes.at(-1)
    if (!central) frontCrown.push(vane)
    const { uv, dye, brush } = vane.attributes
    for (let j = 0; j < uv.count; j++) {
      const u = uv.getX(j) * 2250,
        v = (1 - uv.getY(j)) * 1800
      const q = (j % (segments + 1)) / segments
      const dark = Math.max(
        pulse(v - y - 0.32 * (u - x), -14, -9, 25, 36),
        i > 9 ? pulse(v, 304, 311, 320, 331) : 0
      )
      const pigment = 0.72 - 0.55 * dark
      const hidden = q >= 0.5 || (u > 258 && u < 395 && v < 274) || (u > 450 && v < 245)
      const retain = hidden ? 0.12 : 0.91
      dye.setXYZW(j, pigment, pigment * 0.86, pigment * 0.65, retain)
      brush.setXYZW(j, -Math.cos(q * TAU), (v - y) / (base - y), 3, 0.93 + 0.006 * i)
    }
  }
  // Slender pale tips cover the listener's legs at the centre of the fan.
  // The roots sweep back into the crown below the figure's feet.
  for (const [i, [u, v, root, d]] of [
    [308, 203, 289, 8.91],
    [313, 216, 301, 8.88],
    [320, 244, 309, 8.82],
    [327, 265, 316, 8.84],
    [335, 278, 322, 8.86],
    [347, 283, 329, 8.87],
    [357, 283, 337, 8.87],
    [367, 281, 345, 8.88],
    [377, 273, 349, 8.88],
    [386, 254, 354, 8.88],
    [396, 233, 361, 8.94],
    [407, 224, 366, 9.04],
  ].entries()) {
    const tone = [i % 2 ? 0xbda779 : 0xa58e63, 0.6]
    plume(
      head,
      'quill',
      'v',
      [
        [v, u - 0.9, u + 0.9, d, 0.6],
        [v + 24, u - 3, u + 4, d + 0.007, 2.1],
        [Math.max(337, v + 45), (u + root) / 2 - 5, u + 6, 9.06, 3.5],
        [378, root - 5, u - 0.5, 9.126, 4.7],
        [413, root - 3, root + 4, 9.31, 3],
      ],
      (x, y) => (y < 322 && x > 308 && x < 398 ? tone[0] : tone),
      segments
    )
  }

  // Part the rear of the crown under the bent legs without moving the
  // feather edges in the painted view.
  const origin = point(0, 0, 0)
  const forward = point(943, 671, 1).sub(origin)
  const ray = origin.clone()
  for (const shape of frontCrown) {
    const { position, uv } = shape.attributes
    let recessed = false
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i) * 2250
      const v = (1 - uv.getY(i)) * 1800
      const room = pulse(u, 276, 291, 350, 369) * pulse(v, 336, 349, 381, 398)
      if (!room) continue
      ray.fromBufferAttribute(position, i).sub(origin)
      const depth = ray.dot(forward)
      if (depth > 9.43) {
        ray.multiplyScalar(1 - (room * (depth - 9.43)) / depth).add(origin)
        position.setXYZ(i, ...ray)
        recessed = true
      }
    }
    if (recessed) shape.computeVertexNormals()
  }

  const face = head.finish([299, 405, 9.4], (mesh, t) => {
    const phase = t % call[0]
    const glance = pulse(phase, 3.28, 4.59, 5.54, 7.65)
    const draw = inhale(phase)
    mesh.rotation.set(0.009 * glance, -0.012 * glance + 0.007 * draw, 0.01 * draw - 0.008 * glance)
    moveLids(mesh, head, t, 299)
  })
  face.userData.coveVoiceCue = call
  moveLids(face, head, 0, 299)
  face.position.sub(chestBody.position)
  chestBody.add(face)

  const jaw = new Studio(w, 'Удод · нижняя створка клюва')
  plume(
    jaw,
    0x373727,
    'x',
    billRows.map(([x, , lip, depth, width], i) => [
      x,
      lip - Math.min(2.5, width * 0.37),
      lip + [2, 6, 6, 5, 4, 2.5, 1][i],
      depth + 0.008,
      width * 0.72,
    ]),
    null,
    20
  )
  const lower = jaw.finish(head.bill, (mesh, t) => {
    const age = (t % call[0]) - call[1]
    // The pitched owl cut runs for about 1.1 seconds, peaking near 0.75.
    mesh.rotation.z = -0.018 * pulse(age, 0, 0.61, 0.76, 1.1)
  })
  lower.position.sub(point(299, 405, 9.4))
  face.add(lower)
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
  // Narrow ochre streaks rise from the blue-green eye into the dark crest.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = 36 + 7.5 * i
      const nodes = [0, 0.32, 0.76, 1].map((a) => {
        const u = x + (96 - x) * 0.48 * a
        const v = 36 + 12 * Math.sin(3.7 * i) + a * 117
        return [u, v, skin(u, v, side)]
      })
      rear.hose(nodes, [0.16, 1.5, 2.1, 0.25], i % 3 ? 0x544730 : 0x847958, 5)
    }
  }
  eye(rear, skin, 106, 182, 12, 0x779282)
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
  const crest = bill(null, rear, 55, 402, 11.91, 0.018)
  crest.userData.coveVoiceCue = [18, 13.3]
  w.animate.push((t) => {
    // Keep the tip away from the raised arm at the edge of the crest.
    crest.rotation.z = 0.009 * drift(t, 55, 35, 2.71) + 0.012 * pulse(t % 18, 13, 13.4, 13.8, 14.5)
  })
}

function distantDuck(w) {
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
  const duck = body(hen, 63, 491, 10.8)
  duck.userData.coveVoiceCue = [16, 8.24]
  w.animate.push((t) => {
    const age = (t % 16) - 8.24
    duck.rotation.z =
      0.021 * pulse(age, -0.15, 0.24, 0.46, 0.73) + 0.016 * pulse(age, 0.74, 0.94, 1.16, 1.36)
  })
}
export function birds(world) {
  const finch = goldfinch(world)
  const { duck, backSkin } = mallard(world)
  const fisher = kingfisher(world, backSkin)
  // Both pivots are still in plate space. Inherit the drake's heave and
  // yaw once, before the first animation frame.
  fisher.position.sub(duck.position)
  duck.add(fisher)
  world.perches = { finchWing: finch.children.find((o) => o.userData.wing === 1), duck }
  peckers(world)
  buffBird(world)
  hoopoe(world)
  edges(world)
  distantDuck(world)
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
