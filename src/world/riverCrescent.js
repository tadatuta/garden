import { supporting } from './cast.js'
import { nativeSpan } from './nativeSpan.js'
import { nativeHead } from './nativeHead.js'
import { articulated, relaxed } from './somaHand.js'
import { CatmullRomCurve3, Group, Vector3 } from 'three'
import { Model } from './art.js'
import { blend, rings, sweep } from './sculpt.js'
import { clamp, color } from '../paint.js'
import { pulse } from './rig.js'

// Original crop (21100,6040)–(22220,6840). Preserve its horizontal scale
// in all three axes, with the water at 0 and the boat's centreline at z=0.
// The broad light rim hides the seats, shins and feet. The little fork
// above the swimmer resolves into the fingers and thumb of a raised hand.
const scale = 1 / 272
const model = (w, name) => new Model(w, 907, 313, name)
const fair = 0xf3dfc2,
  dark = 0x343333
const sides = (m) => (m.world.cpu ? 8 : 14)

function hull(m) {
  // Outer shell, rolled lip, sloping inner wall and a level raised floor.
  const rows = [
    [-57, 513, 0, 0],
    [-55, 513, 142, 65],
    [-27, 511, 188, 91],
    [6, 508, 239, 117],
    [61, 509, 298, 149],
    [123, 514, 335, 168],
    [143, 517, 340, 171],
    [149, 517, 334, 166],
    [148, 517, 321, 150],
    [141, 517, 315, 144],
    [111, 514, 300, 136],
    [87, 512, 282, 127],
    [84, 512, 269, 123],
    [84, 512, 205, 101],
    [84, 512, 136, 80],
    [84, 512, 0, 0],
  ]
  const n = m.world.cpu ? 32 : 64
  rings(
    m,
    rows.length,
    n,
    (j, t) => {
      const [y, x, w, d] = rows[j]
      return [x + w * Math.sin(t), y, d * Math.cos(t)]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      const blush = clamp((440 - x) / 250)
      const tone = color(0xf3ebcf).lerp(color(0xd7b691), blush * 0.5)
      if (j >= 9) {
        const shadow = clamp((152 - y) / 72) * clamp((161 - Math.abs(z)) / 75)
        tone.lerp(color(0x8d6046), shadow * 0.82)
      }
      return tone.multiplyScalar([0.36, 0.46, 0.67, 0.84, 0.96, 1, 1.05, 1.09, 1.05][j] ?? 1)
    }
  )
  // The inside of the curl changes from dark chestnut to pale horn at
  // the crown and back to russet on the thin, downturned hook.
  const path = [
    [279, 101, 0, 33, 80],
    [195, 175, 0, 36, 89],
    [153, 251, 0, 28, 78],
    [145, 329, 0, 23, 67],
    [161, 397, 0, 21, 53],
    [200, 463, 0, 18, 43],
    [256, 507, 0, 15, 34],
    [327, 535, 0, 12, 28],
    [390, 540, 0, 10, 22],
    [444, 531, 0, 9, 18],
    [486, 511, 0, 8, 17],
    [511, 486, 0, 8, 15],
    [526, 452, 0, 8, 12],
    [526, 432, 0, 7, 10],
    [514, 416, 0, 3, 5],
    [512, 415, 0, 0, 0],
  ]
  const spine = new CatmullRomCurve3(path.map(([x, y]) => new Vector3(x, y, 0)))
  const intervals = m.world.cpu ? 2 : 4
  const last = (path.length - 1) * intervals
  const curl = Array.from({ length: last + 1 }, (_, i) => {
    const j = Math.min(Math.floor(i / intervals), path.length - 2)
    return [
      ...spine.getPoint(i / last).toArray(),
      ...blend(path[j].slice(3), path[j + 1].slice(3), i / intervals - j),
    ]
  })
  const count = sides(m) + 4
  sweep(
    m,
    curl,
    (x, y, z, i) => {
      const row = Math.floor(i / count)
      const inner = clamp(Math.sin((i * 2 * Math.PI) / count) * 2.2 - 0.05)
      return color(0xf1e5c1)
        .lerp(color(0x70341d), inner * (1 - 0.63 * clamp((y - 302) / 85) * clamp((454 - x) / 84)))
        .multiplyScalar(row === last ? 0.78 : 1)
    },
    count
  )
}

// The two passengers lean on the curved lip of the boat. Turn the
// thumb towards the interior and let the fingertips follow the rim.
function arm(m, skin, shoulder, elbow, wrist, reach, thumb, side, curl = 0) {
  const seg = (a, b, t, r) => [...blend(a, b, t), r]
  sweep(
    m,
    [
      seg(shoulder, elbow, -0.13, 2),
      seg(shoulder, elbow, -0.08, 13),
      seg(shoulder, elbow, 0.025, 19),
      seg(shoulder, elbow, 0.22, 18),
      seg(shoulder, elbow, 0.43, 15),
      seg(shoulder, elbow, 0.81, 12),
      seg(shoulder, elbow, 1, 13),
      seg(elbow, wrist, 0.21, 14),
      seg(elbow, wrist, 0.48, 12),
      seg(elbow, wrist, 0.9, 8),
      seg(elbow, wrist, 1, 8),
      seg(elbow, wrist, 1.035, 0),
    ],
    skin,
    sides(m)
  )
  nativeSpan(m.shapes.at(-1), supporting(skin === fair), 0, sides(m), 0, 11, 6)
  const palm = articulated({
    origin: wrist,
    along: reach,
    radial: thumb,
    side,
    scale: 57 / 185,
    tint: color(skin),
    pose: relaxed(curl, 1.16),
    high: !m.world.cpu,
    feminine: skin === fair,
  })
  m.shapes.push(palm)
}
function leg(m, skin, hip, knee, ankle, toe, planted = false) {
  const seg = (a, b, t, r, d = r) => [...blend(a, b, t), r, d]
  sweep(
    m,
    [
      seg(hip, knee, -0.19, 2),
      seg(hip, knee, -0.12, 22),
      seg(hip, knee, 0.05, 33, 30),
      seg(hip, knee, 0.29, 31, 28),
      seg(hip, knee, 0.54, 26, 24),
      seg(hip, knee, 0.86, 20),
      seg(hip, knee, 1, 20),
      seg(knee, ankle, 0.15, 17),
      seg(knee, ankle, 0.34, 19),
      seg(knee, ankle, 0.59, 16),
      seg(knee, ankle, 0.88, 10),
      seg(knee, ankle, 1, 11),
      seg(ankle, toe, 0.3, 11, 14),
      seg(ankle, toe, 0.73, 9, 15),
      seg(ankle, toe, 1, 2, 6),
      seg(ankle, toe, 1.012, 0),
    ],
    skin,
    sides(m)
  )
  const limb = nativeSpan(m.shapes.at(-1), supporting(skin === fair), 2, sides(m), 0, 11, 6)
  if (planted) {
    // Recover the planted contact after fitting the oblique shin.
    // The deck under both knees is flat in this local frame.
    const p = limb.attributes.position
    let low = Infinity
    for (let i = 0; i < p.count; i++)
      if (Math.abs(p.getX(i) - knee[0]) < 52) low = Math.min(low, p.getY(i))
    for (let i = 0; i < p.count; i++) {
      const w = clamp((121 - p.getY(i)) / 29) * clamp((69 - Math.abs(p.getX(i) - knee[0])) / 19)
      p.setY(i, Math.max(84.46, p.getY(i) + (84.46 - low) * w))
    }
    limb.computeVertexNormals()
  }
}

function woman(m) {
  sweep(
    m,
    [
      [351, 84.08, -27, 8, 9],
      [351, 94, -27, 41, 39],
      [352, 115, -27, 53, 45],
      [357, 146, -27, 49, 40],
      [362, 184, -27, 38, 32],
      [359, 216, -26, 36, 32],
      [359, 247, -25, 42, 36],
      [359, 280, -24, 51, 40],
      [358, 303, -24, 57, 34],
      [358, 324, -24, 61, 27],
      [358, 335, -24, 51, 22],
      [358, 345, -24, 23, 20],
      [360, 366, -22, 18, 18],
      [364, 397, -20, 19, 19],
    ],
    (x, y, z) =>
      color(fair).lerp(color(0xb26b51), 0.25 * clamp((204 - y) / 75) + 0.17 * clamp((324 - x) / 45)),
    sides(m) + 6,
    [0.32, 0, 1]
  )
  nativeSpan(m.shapes.at(-1), supporting(true), 4, sides(m) + 6)
  for (const d of [-1, 1]) {
    m.oval([367 + d * 24, 271, 3 - d * 8], [23, 21, 19], fair, [], 13)
    m.oval([373 + d * 24, 270, 21 - d * 8], [3.45, 2.75, 1.65], 0xc68b6d, [], 8)
  }
  leg(m, fair, [347, 121, 1], [477, 136, 11], [581, 99, -18], [632, 96, -28])
  leg(m, fair, [364, 121, -58], [492, 148, -69], [578, 99, -97], [633, 95, -93])
  arm(m, fair, [310, 315, -8], [264, 232, 49], [286, 158.02, 109], [1, 0.017, 0.3], [0.2, 0, -1], 1)
  arm(m, fair, [407, 315, -40], [452, 232, -96], [469, 173, -27], [0.88, -0.3, -0.2], [0, 0, 1], -1, 0.12)
  // Long hair hangs behind the shoulders. Keep the loose ends clear of
  // the hands and let the crown move separately with her glance.
  for (let i = -4; i <= 4; i++) {
    const u = i / 4
    const path = [
      [361 + u * 24, 425, -49],
      [354 + u * 52, 373, -66],
      [336 + u * 71, 311, -85],
      [336 + u * 73, 242, -99],
      [329 + u * 48, 167, -78],
      [346 + u * 40, 135 + 8 * Math.sin(i), -70],
    ]
    const dye = i % 2 ? 0xdcb352 : 0xeac967
    m.curl(path, [11, 18, 21, 19, 14, 1], dye, 18, 8)
    if (!m.world.cpu)
      m.curl(
        path.map(([x, y, z]) => [x + 4, y, z - 16]),
        [1, 3, 4, 2, 1, 0.3],
        0xffdf7b,
        17,
        5
      )
  }
}

function kneeling(m) {
  // Near knee to the left, rear thigh descending almost vertically.
  // The near hand spans the lip and the far hand rests behind her shoulder.
  sweep(
    m,
    [
      [625, 166, 54, 5],
      [628, 173, 54, 29, 26],
      [628, 185, 54, 43, 39],
      [620, 204, 54, 50, 44],
      [609, 224, 54, 49, 43],
      [593, 244, 54, 43, 40],
      [580, 262, 54, 40, 35],
      [565, 289, 54, 43, 38],
      [546, 318, 54, 54, 43],
      [520, 342, 54, 60, 41],
      [502, 360, 54, 59, 35],
      [489, 372, 54, 41, 30],
      [478, 380, 54, 24, 22],
      [459, 389, 49, 21],
      [451, 405, 46, 19],
    ],
    (x, y, z) => color(dark).lerp(color(0x686b67), 0.44 * clamp((z - 48) / 55) * clamp((y - 188) / 55)),
    sides(m) + 6,
    [-1, 0, -0.1]
  )
  nativeSpan(m.shapes.at(-1), supporting(), 4, sides(m) + 6)
  leg(m, dark, [612, 210, 83], [490, 105.3, 99], [624, 99, 86], [681, 96, 81], true)
  leg(m, dark, [612, 207, 25], [642, 105.3, 17], [734, 99, 12], [772, 96, 13], true)
  arm(m, dark, [498, 351, 105], [455, 253, 122], [402, 161.67, 151], [-1, 0.171, 0.33], [0, 0, -1], -1)
  arm(m, dark, [505, 349, 3], [480, 296, -83], [432, 350.1, -41], [-0.84, 0.13, 0.55], [0, 0, 1], 1)
}

// Narrow jaw, high forehead and a short sloping bridge. Use the same
// section for the face and the root of each eyelid on the two grids.
function portrait(m, pale = false, swimming = false) {
  const skin = pale ? fair : dark
  const hair = pale ? 0xeac966 : 0x1b1918
  const cheek = pale ? 0xd58b68 : 0x64413b
  const rows = [
    [-49, 0, 0, 18],
    [-47, 10, 13, 16],
    [-41, 17, 22, 10],
    [-33, 24, 29, 5],
    [-26, 27, 32, 3],
    [-18, 30, 35, 1],
    [-9, 33, 37, -1],
    [0, 34, 37, -2],
    [9, 35, 38, -2],
    [24, 35, 38, -3],
    [33, 31, 34, -4],
    [42, 24, 27, -5],
    [47, 16, 18, -5],
    [50, 0, 0, -5],
  ]
  rings(
    m,
    rows.length,
    m.world.cpu ? 20 : 36,
    (j, a) => {
      const [y, w, d, z] = rows[j]
      const x = Math.sin(a) * w,
        f = Math.cos(a)
      const nose = clamp((y + 26) / 8) * clamp((12 - y) / 26)
      const socket = Math.exp(-((Math.abs(x) - 13) ** 2 + y * y) / 62)
      return [x, y, z + d * f + clamp(f) * (9 * nose * Math.exp((-x * x) / 25) - 2.1 * socket)]
    },
    (x, y, z) => {
      const blush = Math.exp(-((Math.abs(x) - 23) ** 2 + (y + 14) ** 2) / 145) * clamp(z / 12)
      return color(skin)
        .lerp(color(cheek), 0.44 * blush)
        .multiplyScalar(0.84 + 0.18 * clamp((y + 40) / 36))
    }
  )
  nativeHead(m.shapes.at(-1), supporting(pale))
  const spot = (p, r, c, n = 10) => m.oval(p, r, c, [], n)
  for (const d of [-1, 1]) {
    spot([33 * d, -7, -2], [5, 10, 7], skin)
    spot([36 * d, -6, -1], [2.3, 6, 4], cheek, 8)
    const eye = swimming ? 0 : 1
    m.oval([13 * d, eye, 29.5], [6.6, 2.7, 3.2], pale ? 0xe0c9ae : 0x8c7766, [0, 0.35 * d, 0], 11)
    spot([13 * d + (pale ? 1.4 : -1), eye, 32.5], [2.7, 2.65, 1.35], pale ? 0x724232 : 0x211d19)
    spot([13 * d + (pale ? 1 : -1.4), eye + 0.9, 33.7], [0.72, 0.68, 0.57], 0xffe6be, 7)
    m.curl(
      [
        [6 * d, eye + 1, 34],
        [12 * d, eye + 3.5, 32.5],
        [17 * d, eye + 3, 30.5],
        [21 * d, eye, 26.6],
      ],
      [0.7, 1.1, 1.1, 0.4],
      pale ? 0x854e35 : 0x201d1a,
      8,
      5
    )
    m.curl(
      [
        [7 * d, 9, 35],
        [14 * d, 11, 33],
        [20 * d, 10, 29.3],
        [25 * d, 7, 23.8],
      ],
      [1, 1.7, 1.6, 0.43],
      pale ? 0xb57746 : hair,
      8,
      5
    )
    spot([4.7 * d, -15, 36], [3.8, 3.15, 3.5], skin)
    spot([4 * d, -17, 38.5], [2.3, 1.2, 1.6], pale ? 0x994a34 : 0x191615, 8)
  }
  spot([0, -13, 39], [4.7, 4.2, 4.6], skin)
  m.curl(
    [
      [-10, -25, 32],
      [-4, -24, 35],
      [0, -25, 36],
      [4, -24, 35],
      [10, -25, 32],
    ],
    [0.5, 2, 1.8, 2, 0.5],
    pale ? 0xad503c : 0x492b28,
    9,
    6
  )
  m.curl(
    [
      [-9, -26, 32],
      [0, -28, 35],
      [9, -26, 32],
    ],
    [0.5, 2.45, 0.5],
    pale ? 0xcf7256 : 0x643830,
    8,
    6
  )
  // A swept hairline leaves the brow uncovered, all the way round to
  // the nape. Uneven scallops distinguish the two short-haired figures.
  const locks = swimming ? 10 : 13
  const cap = (t, a) => {
    const f = Math.cos(a)
    const start = -0.17 + 0.93 * f + (pale ? 0.14 : 0) + 0.04 * Math.sin(locks * a)
    const arc = start + t * (Math.PI / 2 - start)
    const bulk = 1 + (pale ? 0.008 : 0.026) * (1 - t) * Math.cos(locks * a + t * 6)
    return [
      41.5 * Math.sin(a) * Math.cos(arc) * bulk,
      55.5 * Math.sin(arc) * bulk,
      -5 + 46.8 * f * Math.cos(arc) * bulk,
    ]
  }
  const rowsHair = m.world.cpu ? 9 : 14
  rings(
    m,
    rowsHair,
    m.world.cpu ? 26 : 52,
    (j, a) => (j === 0 ? cap(0, a).map((v) => v * 0.81) : cap((j - 1) / (rowsHair - 2), a)),
    (x, y, z) =>
      color(hair).multiplyScalar(0.93 + 0.12 * Math.sin(locks * Math.atan2(x, z + 5) + y * 0.055))
  )
  for (let i = 0; i < locks; i++) {
    const a = (i * 2 * Math.PI) / locks
    const strand = [0, 0.15, 0.36, 0.59, 0.79].map((t) => cap(t, a - t * 0.36))
    m.curl(
      strand,
      pale ? [0.5, 3.6, 3.2, 2, 0.35] : [1, 4, 4.5, 3, 0.45],
      pale ? 0xe0b14d : i % 3 ? hair : 0x262423,
      9,
      5
    )
  }
}

function float(m) {
  // The swimmer faces the boat, looking upwards, with the rest of the
  // body trailing into the channel behind the visible shoulders.
  sweep(
    m,
    [
      [1030, -54, 12, 4],
      [1029, -55, 32, 39, 33],
      [1025, -54, 61, 46, 39],
      [1002, -50, 97, 36, 30],
      [979, -47, 135, 42, 34],
      [958, -44, 168, 55, 38],
      [938, -23, 200, 63, 33],
      [925, -11, 218, 43, 26],
      [911, 6, 229, 22],
      [900, 24, 235, 18],
    ],
    dark,
    sides(m),
    [0, 1, 0]
  )
  nativeSpan(m.shapes.at(-1), supporting(), 4, sides(m))
  leg(m, dark, [1000, -55, 45], [1019, -58, -82], [984, -48, -206], [972, -44, -267])
  leg(m, dark, [1053, -54, 55], [1103, -54, -69], [1097, -69, -197], [1102, -68, -256])
}
function local(m, parent, at = [0, 0, 0]) {
  const mesh = m.place()
  mesh.position.set(...at)
  parent.add(mesh)
  return mesh
}

export function riverCrescent(w) {
  const ship = model(w, 'Ладья с загнутым носом')
  hull(ship)
  const boat = ship.place(1.06, 0, 0, 0)
  boat.position.x += 4.85 * 1.06
  boat.position.z += 0.54 * 1.06
  boat.scale.multiplyScalar(scale)
  const base = boat.position.clone()
  for (const [x, r] of [
    [301, 109],
    [512, 161],
    [716, 111],
  ])
    w.block?.(base.x + x * scale * 1.06, base.z, r * scale * 1.06)
  const figure = (name, build, parent = boat, offset) => {
    const m = model(w, name)
    build(m)
    return local(m, parent, offset)
  }
  const womanBody = figure('Светловолосая в ладье', woman)
  const manBody = figure('Опирающийся на борт', kneeling)
  const lady = figure('Лицо под светлой дугой', (m) => portrait(m, true), boat, [364, 415, -16])
  const man = figure('Лицо в профиль', (m) => portrait(m), boat, [456, 417, 54])
  const swimmer = new Group()
  w.scene.add(swimmer)
  swimmer.scale.copy(boat.scale)
  swimmer.position.copy(base)
  const body = figure('Плывущий за ладьёй', float, swimmer)
  const swimmerHead = figure('Взгляд с воды', (m) => portrait(m, false, true), swimmer, [893, 43, 243])
  const gesture = (name, pivot, elbow, wrist, reach, thumb, side) => {
    const part = figure(
      name,
      (m) => arm(m, dark, pivot, elbow, wrist, reach, thumb, side, 0.08),
      swimmer,
      pivot
    )
    part.geometry.translate(-pivot[0], -pivot[1], -pivot[2])
    return part
  }
  const near = gesture(
    'Рука вдоль борта',
    [882, -11, 182],
    [778, 51, 246],
    [699, 107, 219],
    [-1, 0.35, -0.3],
    [0, 1, 0],
    1
  )
  const far = gesture(
    'Поднятая рука',
    [967, -8, 204],
    [974, 89, 182],
    [929, 189, 185],
    [0.1, 1, 0],
    [-1, 0, 0],
    -1
  )
  const cycle = 16
  w.animate.push((t) => {
    const phase = t % cycle
    const answer = pulse(phase, 3.8, 4.8, 5.6, 7.5)
    const listen = pulse(phase, 2.6, 3.5, 4.1, 5.9)
    const wave = pulse(phase, 9.2, 10.6, 11.2, 12.7)
    const swell = Math.sin((t * Math.PI) / 2)
    boat.position.y = 0.007 * swell
    boat.rotation.x = 0.009 * Math.sin((t * Math.PI) / 4)
    boat.rotation.z = 0.003 * Math.sin(t * Math.PI * 0.75)
    lady.rotation.set(0.035 + 0.05 * answer, 0.32 + 0.18 * listen, -0.045 - 0.069 * answer, 'YXZ')
    man.rotation.set(0.099 + 0.09 * listen, -1.85 + 0.18 * wave, -0.04 + 0.06 * answer, 'YXZ')
    swimmer.position.y = 0.009 * Math.sin(t * Math.PI * 0.75)
    swimmer.position.x = base.x + 0.032 * Math.sin(t * Math.PI * 0.25)
    swimmerHead.rotation.set(-0.47 - 0.05 * swell, -1.32 + 0.26 * wave, 0.04, 'YXZ')
    near.rotation.z = 0.068 * swell - 0.08 * wave
    far.rotation.z = 0.057 * Math.sin(t * Math.PI * 0.75) + 0.15 * wave
  })
  return { boat, womanBody, manBody, lady, man, body, swimmerHead, near, far }
}
