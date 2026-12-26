import * as T from 'three'
import { Studio, point } from './studio.js'
import { clamp } from '../paint.js'
import { palm, limb, modelTorso, refineTorso } from './anatomy.js'
import { drift, pulse, random } from '../world/rig.js'

const ochre = 0xbc8e64,
  cream = 0xe1cba2,
  slate = 0x3f403a,
  grey = 0x95978a
import { portrait } from './portraits.js'
export { portrait }
// These sitters were sculpted directly in the perspective of the plate.
// Keep their footholds and the painted contact between two hands intact.
const partners = [
  [475, 557],
  [727, 802],
  [1380, 1459],
  [1181, 1303],
  [322, 396],
  [589, 635],
]
function articulate(w, s, parts, anchor, phase) {
  const trunk = s.finish(anchor)
  const head = parts.find((p) => p.head)
  const id = head?.x ?? anchor[0]
  const pair = partners.find((p) => p.includes(id))
  const leader = pair?.[0] ?? id
  const delay = id === leader ? 0 : 0.64
  const turn = pair ? Math.sign((pair[0] + pair[1]) / 2 - id) : 0
  const period = 8.21 + random(leader, 11) * 4.29
  for (const part of parts) {
    part.object.position.sub(trunk.position)
    trunk.add(part.object)
  }
  const target = new T.Vector3()
  let noticed = -50
  w.animate.push((t, eye) => {
    const k = (t + random(leader, 27) * period - delay + period) % period
    const engaged = pulse(k, 0.13, 0.88, 2.76, 3.57)
    const nod = pulse(k, 0.87, 1.27, 1.42, 1.97)
    trunk.scale.y = 1 + 0.006 * Math.sin((1.31 + 0.38 * random(id, 1)) * t + phase)
    trunk.rotation.y = 0.033 * drift(t, id, 8, 4.17) + 0.034 * turn * engaged
    trunk.rotation.z = 0.012 * drift(t, id, 4, 5.38)
    for (const part of parts) {
      const o = part.object
      if (!part.head) {
        const motion = drift(t, part.x, 9, 3.15)
        o.rotation.set(
          0.11 * motion - 0.12 * nod,
          0.159 * drift(t, part.x, 7, 2.92),
          0.126 * motion + 0.14 * engaged
        )
        continue
      }
      let yaw = 0.245 * drift(t, id, 26, 3.16, 0.23) + turn * 0.174 * engaged
      let pitch = 0.121 * drift(t, id, 23, 2.62) + 0.151 * nod
      const actor = part.actor
      actor.reaction = actor.lookX = actor.lookY = 0
      actor.engaged = engaged
      if (eye && (t - noticed < 2.6 || (t - noticed > 16 && t > (w.nextCoveLook ?? 0.86)))) {
        trunk.worldToLocal(target.copy(eye)).sub(o.position)
        const angle = Math.atan2(target.x, target.z) - part.yaw
        if (
          t - noticed > 16 &&
          Math.abs(angle) < 0.94 &&
          target.length() < 2.84 &&
          target.length() > 0.29
        ) {
          noticed = t
          w.nextCoveLook = t + 5.43 + random(id, 2) * 2.74
        }
        const look = pulse(t - noticed, 0.082, 0.53, 1.573, 2.56)
        actor.reaction = look
        actor.lookX = look * clamp((angle - yaw) * 2.2, -0.93, 0.93)
        actor.lookY = look * clamp(Math.atan2(target.y, Math.hypot(target.x, target.z)) * 2, -0.94, 0.94)
        yaw += (clamp(angle, -0.53, 0.53) - yaw) * look
        pitch +=
          (clamp(-Math.atan2(target.y, Math.hypot(target.x, target.z)), -0.31, 0.34) - pitch) * look
      }
      o.rotation.set(pitch, yaw, 0.088 * drift(t, id, 55, 3.21) + turn * 0.059 * engaged, 'YXZ')
    }
  })
}
export function pose(w, name, d, skin = ochre) {
  const s = new Studio(w, name)
  const parts = [],
    joints = []
  const tint = (u, v, z) => [skin, 0.51 * clamp(0.83 + (d - z) * 4.6)]
  function path(points, tone = tint, n = 9) {
    limb(s, points, d, tone, n)
    for (const end of [points[0], points.at(-1)]) joints.push(end)
  }
  let body
  function torso(rows) {
    s.loft(
      'v',
      rows.map(([y, x1, x2, r, z = 0]) => [y, x1, x2, d + z, r]),
      (u, v, z) => [skin, clamp(0.34 + (d - z) * 3.7, 0, 0.64)],
      40
    )
    body = refineTorso(s.shapes.pop())
    s.shapes.push(body)
  }
  function face(x, y, w, h, hair, angle = 0, off = 0) {
    const anchor = [x + 0.44 * h * Math.sin(angle), y + 0.637 * h, d + off]
    const { mesh, yaw, actor } = portrait(s, x, y, d + off, w, h, hair, angle, skin, anchor)
    parts.push({ head: true, x, yaw, actor, object: mesh })
    const drop = h * 0.9
    s.hose(
      [
        [x, y + h * 0.53, d + off],
        [x + drop * Math.sin(angle) * 0.48, y + drop * 0.97, d + off * 0.75],
        [x + drop * Math.sin(angle) * 0.67, y + drop * 1.28, d + off * 0.52],
      ],
      [w * 0.42, w * 0.49, w * 0.54],
      tint,
      10
    )
  }
  function hand(x, y, tx, ty, off = -0.158, scale = 1, open = 0) {
    // Many hands were traced separately from the wrist. The closest
    // forearm station in the drawing is the pivot, also in depth.
    const dist = ([u, v, , z = 0]) => Math.hypot(u - x, v - y, (z - off) * 57)
    const wrist = joints.reduce((best, q) => (!best || dist(q) < dist(best) ? q : best), null)
    const [u, v, r, z] = wrist && dist(wrist) < 29 ? wrist : [x, y, 6 * scale, off]
    const depth = d + (z ?? 0)
    const object = palm(s, u, v, tx, ty, depth, scale, open, skin)
    const radius = Math.max(5 * scale, r * 0.97)
    s.egg(u, v, depth, radius, radius, radius * 0.94, [skin, 0.26], 0, 14)
    parts.push({ x, object })
  }
  function finish(anchor, phase = 0) {
    if (body) modelTorso(body, parts.find((p) => p.head)?.x)
    for (const g of s.shapes) {
      const { position, normal, dye, brush } = g.attributes
      if (brush.getZ(0) > 0) continue
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i) - 2.85,
          z = position.getZ(i) + 25.5
        const facing =
          Math.abs(x * normal.getX(i) + y * normal.getY(i) + z * normal.getZ(i)) / Math.hypot(x, y, z)
        dye.setW(i, dye.getW(i) * clamp(0.11 + facing * 1.97))
        brush.setXYZW(i, (x + 0.58 * z) * 2.9, (y - 0.67 * z) * 2.9, 5, 1)
      }
    }
    articulate(w, s, parts, [anchor[0], anchor[1], d], phase)
  }
  return { s, path, face, hand, torso, finish }
}

function inTheCrown(w) {
  let f = pose(w, 'Руки над хохолком', 9.84, grey)
  f.torso([
    [76, 382, 404, 8],
    [98, 348, 405, 27],
    [130, 318, 393, 32],
    [219, 293, 361, 27],
    [262, 313, 321, 2],
  ])
  f.path([
    [339, 121, 16],
    [296, 93, 10],
    [263, 70, 11],
    [230, 48, 6],
  ])
  f.path([
    [382, 116, 15],
    [450, 101, 11],
    [481, 93, 9],
    [529, 77, 6],
  ])
  f.hand(231, 47, 215, 39, 0, 1.15, 2.36)
  f.hand(528, 77, 548, 72, 0, 1.11, 2.17)
  f.face(396, 82, 28, 31, 0x292a20, -0.47)
  f.finish([330, 238], 0.9)
  f = pose(w, 'Слушатель в веере удода', 9.04)
  f.torso([
    [135, 318, 353, 18],
    [149, 307, 380, 30],
    [183, 309, 391, 36],
    [256, 327, 379, 28],
    [284, 333, 387, 24, 0.14],
    [308, 342, 376, 14, 0.32],
    [322, 354, 359, 2, 0.36],
  ])
  f.path([
    [320, 158, 18],
    [279, 221, 13, -0.09],
    [274, 220, 10, -0.111],
    [282, 173, 10, -0.18],
    [288, 146, 7, -0.2],
  ])
  f.path([
    [366, 151, 18],
    [401, 143, 13],
    [438, 147, 11],
    [455, 172, 11, -0.1],
    [471, 205, 7, -0.14],
  ])
  f.hand(288, 145, 285, 121, -0.18, 0.85, 0.37)
  f.hand(469, 202, 484, 222, -0.14, 1.04, 1.62)
  f.face(322, 130, 34, 42, 0x46321f, 0.32, -0.109)
  for (const j of [-1, 1]) {
    f.path(
      [
        [350 + j * 16, 259, 21, 0.057],
        [356 + j * 27, 285, 23, 0.21],
        [351 + j * 42, 263, 17, 0.369],
        [351 + j * 34, 323, 14, 0.51],
        [331 + j * 26, 356, 7, 0.57],
        [345 + j * 15, 374, 3, 0.55],
      ],
      [0x986639, 0.38]
    )
  }
  f.finish([352, 289], 2.3)
}

function glass(w, s, x, y, d, r, tip, h) {
  const t = new Studio(w, 'Сосуд · тонкое стекло')
  const rows = [
    [y - h, x + tip - 0.5, x + tip + 0.5, d, 0.41],
    [y - h * 0.47, x - r * 0.51, x + r * 1.03, d, 0.6 * r],
    [y, x - r, x + r, d, r],
    [y + r * 0.6, x - r * 0.75, x + r * 0.85, d, r * 0.81],
    [y + r, x - 0.5, x + 0.5, d, 1],
  ]
  t.loft('v', rows, cream, 26)
  glaze(t.finish())
  s.egg(x + tip, y - h, d, 6, 7, 5, cream)
}
export function glaze(m) {
  m.material = new T.ShaderMaterial({
    uniforms: { sun: m.material.uniforms.sun },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec3 vn,dir;
      void main(){vec4 wp=modelMatrix*vec4(position,1.);vn=mat3(modelMatrix)*normal;
      dir=cameraPosition-wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: `varying vec3 vn,dir;uniform vec3 sun;
      void main(){vec3 n=normalize(vn),v=normalize(dir);
      float fres=1.-abs(dot(n,v));float light=pow(max(0.,dot(reflect(-v,n),sun)),65.);
      gl_FragColor=vec4(vec3(.78,.89,.82)+light,.022+.43*fres*fres+light*.76);}`,
  })
}
function riders(w) {
  const f = pose(w, 'Фигура под стеклянной каплей', 10.02, 0xd0ad7d)
  f.torso([
    [327, 539, 577, 21],
    [365, 502, 594, 41],
    [413, 470, 575, 41],
    [470, 453, 525, 37],
    [506, 473, 509, 25],
    [515, 482, 494, 4],
  ])
  f.face(589, 341, 34, 42, 0x6f5735, 0.25)
  f.path([
    [513, 372, 16],
    [521, 319, 13],
    [527, 260, 10],
    [516, 214, 9],
    [518, 176, 6],
  ])
  f.hand(519, 179, 521, 158, 0, 1.03, 1.5)
  f.path([
    [568, 395, 12],
    [552, 432, 10],
    [522, 457, 8],
    [497, 469, 4],
  ])
  f.path([
    [482, 464, 31],
    [485, 489, 26, -0.04],
    [507, 529, 20, -0.117],
    [523, 563, 16, -0.14],
    [497, 631, 14, -0.18],
    [484, 681, 8, -0.213],
    [514, 702, 7, -0.225],
    [534, 708, 3, -0.225],
  ])
  glass(w, f.s, 595, 329, 10, 52, 85, 119)
  f.path(
    [
      [480, 468, 29, 0.12],
      [514, 538, 25, 0.35],
      [550, 609, 19, 0.52],
      [581, 631, 16, 0.63],
      [572, 687, 9, 0.8],
      [598, 715, 6, 0.84],
      [610, 717, 2, 0.86],
    ],
    0xad8454
  )
  f.finish([496, 573], 3.12)
  const p = pose(w, 'Всадник в багряном лепестке', 9.66)
  p.torso([
    [527, 615, 660, 17],
    [575, 579, 666, 41],
    [619, 548, 636, 39],
    [667, 526, 617, 42],
    [689, 538, 621, 37],
    [706, 566, 583, 5],
  ])
  p.path([
    [650, 580, 15],
    [678, 621, 14, -0.1],
    [692, 642, 10, -0.11],
    [695, 689, 7, -0.16],
    [700, 717, 4, -0.14],
  ])
  p.path([
    [586, 670, 32, -0.09],
    [620, 678, 30, -0.13],
    [679, 707, 24, -0.188],
    [696, 722, 16, -0.18],
    [712, 785, 17, -0.25],
    [733, 843, 9, -0.3],
    [754, 852, 11, -0.31],
    [781, 854, 3, -0.311],
  ])
  // The petal folds over the head. Join its tip back to the hidden face.
  p.face(635, 526, 31, 39, 0x3f3022, -0.39, -0.15)
  p.s.loft(
    'v',
    [
      [445, 601, 609, 9.28, 2],
      [459, 605, 631, 9.28, 9],
      [502, 591, 671, 9.26, 34],
      [542, 579, 684, 9.26, 43],
      [611, 537, 630, 9.26, 31],
      [658, 528, 549, 9.28, 7],
      [669, 521, 522, 9.28, 0.5],
    ],
    (u, v, z) => [0x843632, clamp(0.73 + (9.24 - z) * 3)]
  )
  p.path(
    [
      [617, 459, 7, -0.37],
      [604, 448, 4, -0.355],
      [595, 456, 3, -0.34],
      [599, 468, 1, -0.31],
    ],
    0x6c201b
  )
  p.path(
    [
      [647, 543, 4, -0.5],
      [672, 541, 3, -0.52],
      [694, 601, 0.7, -0.51],
    ],
    0xbec8ab
  )
  p.path([
    [565, 660, 36, 0.08],
    [601, 694, 30, 0.18],
    [636, 706, 22, 0.37],
    [675, 743, 14, 0.48],
    [687, 829, 8, 0.55],
    [713, 845, 4, 0.56],
  ])
  p.s.egg(580, 686, 9.72, 44, 28, 38, [0xb98f61, 0.68])
  for (const g of p.s.shapes) {
    const { dye, uv } = g.attributes
    for (let i = 0; i < dye.count; i++) {
      const x = uv.getX(i) * 2250,
        y = (1 - uv.getY(i)) * 1800
      if (y > 646 && y < 730 && x < 614) dye.setW(i, dye.getW(i) * 0.18)
    }
  }
  p.finish([601, 689], 1.3)
}
function onDuck(w) {
  const dark = pose(w, 'На спине селезня · дальняя фигура', 6.83, 0x343334)
  dark.torso([
    [716, 549, 569, 6],
    [759, 501, 599, 37],
    [816, 492, 623, 51],
    [858, 509, 621, 43],
    [895, 525, 633, 36],
    [911, 579, 604, 8],
  ])
  dark.face(557, 705, 40, 45, 0x201e1d, -0.13, -0.097)
  dark.path([
    [590, 765, 17, -0.1],
    [626, 812, 16, -0.15],
    [648, 850, 14, -0.17],
    [663, 901, 9, -0.14],
    [685, 920, 4, -0.17],
  ])
  dark.path([
    [588, 872, 33],
    [632, 901, 27],
    [681, 934, 15],
    [720, 985, 9],
    [732, 997, 12],
    [757, 1005, 5],
  ])
  dark.path([
    [564, 888, 33, 0.069],
    [592, 909, 34, 0.09],
    [629, 930, 27, 0.08],
    [662, 952, 17, 0.042],
    [702, 998, 11, 0.033],
    [738, 1011, 3, 0.018],
  ])
  dark.path([
    [522, 770, 16, 0.04],
    [498, 840, 12, 0.053],
    [524, 861, 9, 0.023],
    [568, 866, 5, 0.006],
  ])
  dark.s.egg(563, 910, 6.94, 57, 32, 56, [0x242725, 0.89])
  dark.hand(667, 901, 684, 916, -0.159, 0.91, 0.66)
  dark.hand(552, 864, 582, 870, 0.013, 1.02, 0.46)
  dark.finish([572, 901], 1)
  const pale = pose(w, 'На спине селезня · ближняя фигура', 6.53, 0xd0b58b)
  pale.torso([
    [710, 459, 491, 19],
    [747, 432, 493, 25],
    [793, 409, 494, 38],
    [853, 409, 478, 29],
    [905, 404, 487, 43],
    [932, 413, 468, 23],
    [939, 427, 450, 8],
  ])
  pale.face(475, 700, 38, 44, 0x2a2519, 0.251)
  pale.path([
    [439, 909, 31, 0.07],
    [499, 897, 25, 0.03],
    [548, 882, 20, 0.01],
    [566, 902, 17, 0.04],
    [625, 984, 10, 0.09],
    [642, 998, 11, 0.091],
    [666, 1008, 3, 0.05],
  ])
  pale.path([
    [437, 911, 28, -0.04],
    [489, 904, 28, -0.127],
    [553, 889, 21, -0.168],
    [570, 907, 16, -0.18],
    [589, 941, 18, -0.18],
    [623, 992, 9, -0.186],
    [640, 1003, 10, -0.202],
    [673, 1013, 3, -0.18],
  ])
  pale.path([
    [465, 773, 17, -0.084],
    [491, 804, 14, -0.137],
    [506, 837, 12, -0.215],
    [524, 817, 12, -0.159],
    [549, 772, 7, -0.087],
  ])
  pale.hand(548, 771, 572, 752, -0.09, 0.98, 0.54)
  pale.s.egg(448, 921, 6.62, 44, 28, 46, [0xba9865, 0.61], -0.15)
  pale.path([
    [464, 769, 15, 0.082],
    [492, 829, 15, 0.12],
    [510, 851, 10, 0.097],
    [555, 862, 6, 0.063],
  ])
  pale.finish([457, 926], 0.15)
}
function hushed(w) {
  const f = pose(w, 'Слушатель на крыле щегла', 8.48, ochre)
  f.torso([
    [628, 909, 939, 14],
    [647, 891, 969, 28],
    [691, 901, 998, 46],
    [748, 902, 961, 29],
    [804, 898, 923, 13],
    [816, 901, 904, 1],
  ])
  f.face(901, 632, 40, 48, 0x67462a, -0.388, -0.158)
  f.path([
    [927, 755, 30, 0.057],
    [899, 751, 23, 0.062],
    [852, 766, 21, 0.046],
    [827, 807, 16, 0.067],
    [821, 849, 13, 0.07],
    [812, 881, 8, 0.05],
    [789, 901, 5, 0.057],
    [779, 903, 2, 0.054],
  ])
  f.path([
    [946, 744, 29, -0.019],
    [905, 761, 27, -0.06],
    [889, 785, 21, -0.085],
    [873, 853, 18, -0.11],
    [858, 903, 9, -0.18],
    [839, 922, 10, -0.21],
    [832, 930, 4, -0.25],
  ])
  f.path([
    [918, 663, 17],
    [880, 717, 14, -0.051],
    [862, 743, 13, -0.078],
    [866, 687, 9, -0.24],
    [870, 664, 6, -0.294],
  ])
  f.path([
    [950, 662, 17, -0.032],
    [943, 701, 16, -0.145],
    [934, 742, 12, -0.226],
    [922, 695, 10, -0.283],
    [925, 651, 7, -0.315],
  ])
  f.hand(925, 654, 927, 635, -0.326, 0.91, 0.84)
  f.hand(866, 671, 861, 652, -0.306, 0.84, 0.52)
  f.s.egg(927, 762, 8.57, 37, 38, 37, [0x9a7150, 0.65])
  f.s.hose(
    [
      [944, 689, 8.45],
      [962, 721, 8.52],
      [948, 766, 8.53],
    ],
    [33, 38, 25],
    [0xb8875c, 0.31],
    13
  )
  f.finish([917, 758], 3)
}
function berryGroup(w) {
  for (const dir of [-1, 1]) {
    const f = pose(w, 'Под ягодой · тень', 9.19, slate)
    const x = dir < 0 ? 1181 : 1303
    f.face(x, 810, 29, 39, 0x171917, dir * 0.88, -0.082)
    f.path([
      [x - 26 * dir, 800, 11, -0.12],
      [x - 19 * dir, 790, 8, -0.154],
      [x - 25 * dir, 814, 9, -0.13],
    ])
    f.torso([
      [827, x - 8, x + 8, 7],
      [853, x - 29, x + 29, 25],
      [893, x - 43, x + 42, 29],
      [1009, x - 47, x + 57, 38],
    ])
    f.path(
      [
        [x - 24, 859, 12],
        [x - 43, 909, 11],
        [x - 36, 960, 7],
        [x - 28, 998, 3],
      ],
      [slate, 0.46]
    )
    f.path(
      [
        [x + 28, 860, 14],
        [x + 48, 890, 11],
        [x + 46, 931, 9],
        [x + 27, 991, 4],
      ],
      [slate, 0.43]
    )
    f.finish([x, 938], dir * 0.9)
  }
  const b = pose(w, 'Под ягодой · спина купальщика', 8.94, grey)
  b.torso([
    [842, 1202, 1226, 11],
    [861, 1176, 1241, 31],
    [886, 1158, 1243, 37],
    [939, 1161, 1218, 26],
    [968, 1150, 1218, 32],
    [1018, 1148, 1211, 27],
    [1040, 1163, 1207, 11],
  ])
  b.face(1233, 842, 24, 31, 0x606253, 0.58)
  b.path([
    [1175, 879, 16],
    [1156, 918, 12],
    [1149, 976, 6],
    [1118, 970, 4],
  ])
  b.path([
    [1234, 879, 15, -0.046],
    [1243, 916, 13, -0.079],
    [1238, 968, 10, -0.12],
    [1191, 1013, 7, -0.11],
    [1169, 1032, 3, -0.075],
  ])
  b.hand(1190, 1012, 1194, 1042, -0.16, 0.84, 1.11)
  b.finish([1188, 984], 2)
}
function pair(w) {
  const p = pose(w, 'В воде · золотые волосы', 8.38, cream)
  p.torso([
    [801, 1441, 1461, 10],
    [840, 1400, 1487, 39],
    [890, 1381, 1472, 42],
    [944, 1370, 1444, 33],
    [978, 1365, 1444, 37],
    [1016, 1383, 1444, 31],
    [1108, 1391, 1436, 24],
  ])
  p.face(1459, 795, 37, 43, 0xab7631, -0.23, 0.017)
  for (let j = 0; j < 6; j++) {
    const x = 1465 + j * 5
    p.path(
      [
        [x - 7, 756 + j * 4, 5],
        [x, 786, 11],
        [x + 2, 849, 10],
        [x - 2, 922, 8],
        [x - 18, 1010, 3],
        [x - 19, 1069, 1],
      ],
      (u, v, z) => [j % 2 ? 0xa3752a : 0x996627, 0.68],
      6
    )
  }
  p.path([
    [1463, 861, 16, -0.1],
    [1512, 892, 14, -0.18],
    [1541, 909, 11, -0.228],
    [1559, 832, 7, -0.23],
  ])
  p.hand(1557, 834, 1584, 804, -0.216, 1.22, 0.72)
  p.path([
    [1403, 848, 11],
    [1368, 884, 11],
    [1302, 877, 6, -0.14],
    [1284, 863, 4, -0.17],
  ])
  p.finish([1412, 1011], 1)
  const b = pose(w, 'В воде · объятие', 8.41, 0xdabe99)
  b.torso([
    [790, 1357, 1384, 12],
    [824, 1320, 1392, 28, -0.049],
    [865, 1292, 1393, 43, -0.12],
    [905, 1273, 1360, 37, -0.14],
    [937, 1252, 1336, 37, -0.18],
    [966, 1254, 1334, 41, -0.13],
    [1001, 1281, 1371, 27, -0.076],
    [1033, 1332, 1383, 26],
    [1078, 1354, 1381, 21],
  ])
  b.face(1380, 773, 39, 49, 0x704524, 0.19, -0.15)
  b.path([
    [1341, 828, 21, -0.139],
    [1407, 834, 18, -0.254],
    [1464, 853, 13, -0.287],
    [1509, 851, 13, -0.311],
    [1550, 854, 8, -0.358],
  ])
  b.hand(1535, 854, 1561, 861, -0.361, 0.992, 0.23)
  b.path([
    [1310, 877, 11, 0.052],
    [1343, 904, 10, 0.09],
    [1435, 929, 9],
    [1452, 953, 4],
  ])
  b.finish([1302, 989], 0.19)
}
function blueShell(w) {
  const f = pose(w, 'Синяя скорлупа', 10.05, ochre)
  f.s.loft(
    'v',
    [
      [812, 1701, 1733, 10.06, 16],
      [824, 1666, 1764, 10.06, 51],
      [859, 1620, 1799, 10.06, 89],
      [915, 1591, 1821, 10.06, 115],
      [971, 1584, 1825, 10.06, 116],
      [1050, 1622, 1786, 10.06, 79],
      [1080, 1710, 1712, 10.06, 2],
    ],
    (u, v) => (v < 868 && u > 1656 && u < 1787 ? 0x17242c : v > 950 ? 0x1d4e61 : null)
  )
  f.face(1715, 863, 39, 38, 0x46311f, -0.33, -0.491)
  f.path([
    [1673, 880, 13, -0.448],
    [1663, 822, 11, -0.51],
    [1664, 798, 16, -0.522],
  ])
  f.path([
    [1744, 879, 16, -0.44],
    [1765, 833, 11, -0.525],
    [1762, 808, 14, -0.531],
  ])
  f.hand(1661, 817, 1655, 791, -0.519, 1.27, 2.97)
  f.hand(1762, 822, 1778, 796, -0.562, 1.23, 2.82)
  f.finish([1712, 943], 1)
}
function watchers(w) {
  const listener = pose(w, 'Тень за крылом удода', 10.17, 0x3a3021)
  listener.face(418, 509, 22, 27, 0x24211b, 0.71)
  listener.torso([
    [517, 386, 412, 11],
    [543, 335, 416, 35],
    [578, 324, 388, 27],
    [625, 301, 377, 39],
    [663, 328, 359, 19],
  ])
  listener.path([
    [381, 543, 13],
    [361, 592, 10],
    [369, 642, 6],
    [388, 670, 4],
  ])
  listener.path([
    [334, 630, 19],
    [329, 707, 16],
    [370, 727, 11],
    [377, 818, 9],
    [391, 850, 3],
  ])
  // The narrow sliver on the panel is bordered by yellow wing and green
  // leaves. Behind the wing it is the earth pigment of the figure that shows.
  for (const g of listener.s.shapes) {
    const dye = g.attributes.dye
    for (let i = 0; i < dye.count; i++) dye.setW(i, dye.getW(i) * 0.17)
  }
  listener.finish([334, 641])
  const group = new Studio(w, 'Лица в тени птиц')
  for (const [x, y, d, r] of [
    [98, 423, 10.74, 26],
    [164, 460, 10.61, 25],
    [155, 412, 10.89, 30],
    [44, 718, 9.08, 34],
    [112, 684, 9.04, 24],
    [81, 661, 9.24, 22],
    [39, 654, 9.3, 25],

    [347, 928, 7.58, 33],
  ]) {
    portrait(group, x, y, d, r, r * 1.13, 0x1a1711, 0.31)
    const tint = (u, v, depth) => [
      0x443c30,
      0.72 * clamp(0.49 + (d - depth) * 4) * clamp((y + r * 3.1 - v) / r),
    ]
    const rows = [
      [0.54, 0, 0.37, 0.39],
      [1.04, -0.09, 0.49, 0.5],
      [1.36, -0.19, 1, 0.71],
      [1.8, -0.27, 1.15, 0.85],
      [2.26, -0.29, 1.09, 0.88],
      [3.52, -0.39, 0.87, 0.74],
      [4.42, -0.5, 1.15, 0.91],
      [5.22, -0.44, 1, 0.73],
    ]
    group.loft(
      'v',
      rows.map(([t, dx, rw, rh]) => [y + t * r, x + (dx - rw) * r, x + (dx + rw) * r, d, rh * r]),
      tint,
      14
    )
    for (const j of [-1, 1]) {
      const leaning = x === 347 || x === 112
      const at = (v, u, depth) => [x + (u * j - 0.32) * r, y + v * r, d - (depth * r * d) / 1660]
      const elbow = leaning ? at(2.57, 1.53, 0.48) : at(2.93, 1.28, 0.13)
      const wrist = leaning ? at(1.49, 1.52, 1.38) : at(4.14, 0.85, 0.75)
      const palm = leaning ? at(1.29, 1.37, 1.65) : at(4.48, 0.68, 0.78)
      group.hose(
        [at(1.57, 0.93, 0), at(1.88, 1.13, 0.06), elbow, wrist, palm],
        [0.41, 0.46, 0.31, 0.18, 0.105].map((k) => k * r),
        tint,
        8
      )
      group.egg(...palm, 0.19 * r, 0.28 * r, 0.13 * r, tint, -j * 0.34, 8)
      if (y + 5 * r < 487 + 4910 / d) {
        group.hose(
          [
            at(4.57, 0.53, 0),
            at(5.57, 0.53, 0.09),
            at(7.03, 0.49, 0.35),
            at(7.66, 0.52, 0.24),
            at(9.23, 0.65, -0.12),
            at(10.21, 0.59, 0),
          ],
          [0.56, 0.59, 0.38, 0.43, 0.22, 0.16].map((k) => k * r),
          tint,
          8
        )
      }
    }
  }
  group.finish()
}
export function figures(w) {
  inTheCrown(w)
  riders(w)
  onDuck(w)
  hushed(w)
  berryGroup(w)
  pair(w)
  blueShell(w)
  watchers(w)
  for (const [x, y, d, r] of [
    [57, 750, 9.17, 0.38],
    [1347, 941, 8.4, 0.3],
    [1186, 882, 8.99, 0.31],
    [1732, 911, 10, 0.71],
    [923, 819, 8.44, 0.27],
    [486, 802, 6.55, 0.25],
  ]) {
    const p = point(x, y, d)
    w.block(p.x, p.z, r)
  }
}
