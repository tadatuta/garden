import { cantor, cat, coif } from './masques.js'
import { Vector3, Raycaster } from 'three'
import { Model, blue, brown, cream, gold, ink, ivory } from '../world/art.js'
import { placeParts, rings } from '../world/sculpt.js'
import { color } from '../paint.js'
import { X, Z, height } from '../world/map.js'
import { resonator } from '../world/chorus.js'

const brass = 0xefc764,
  silver = 0xaca997,
  iron = 0x383b35,
  wine = 0x852635
const { sin, cos, PI } = Math
const vec = (p) => new Vector3(...p)
const V = (u, v) => [X(u), Z(v)]
const reach = (target, pole, curl = 0.41) => ({ target, pole, curl })
const point = (person, bone) => person.userData.joint(bone).toArray()
const displace = (p, dx, dy, dz) => [p[0] + dx, p[1] + dy, p[2] + dz]
const carving = (w, name) => new Model(w, 1500, 760, name)
function put(m, p = [0, 0, 0], yaw = 0) {
  const o = m.place(1, yaw, 0, 0)
  o.position.set(...p)
  return o
}
function pin(m, person, bone) {
  const o = put(m)
  person.userData.attach(bone, o)
  return o
}
function cable(m, path, r = 0.018, dye = 0xab7b42) {
  m.curl(
    path,
    path.map(() => r),
    dye,
    Math.max(10, path.length * 4),
    7
  )
}
function binding(m, anchor, limb, r = 0.053) {
  // The free ends wrap around the wrist, so the anchors stay clear of the skin.
  const [x, y, z] = limb
  for (const k of [-1, 1]) {
    const q = [x + k * r, y, z]
    cable(m, [
      anchor,
      vec(anchor)
        .lerp(vec(q), 0.5)
        .add(new Vector3(0, -0.035, k * 0.02))
        .toArray(),
      q,
    ])
  }
  m.ring(limb, r * 1.48, 0.022, 0x956132, [PI / 2, 0.18, 0.17], 16)
}

// Resolve all contact points in the instrument's own coordinates, after
// the yaw and tilt of its soundboard. The book has a different local origin.
function strings({ w, fig }) {
  const frame = (name) => {
    const o = w.resonators[name].parent
    o.updateWorldMatrix(true, false)
    return (x, y, z) => o.localToWorld(new Vector3(x, y, z)).toArray()
  }
  const harp = frame('harp'),
    lute = frame('lute'),
    book = frame('folio')
  const m = carving(w, 'Узлы на струнах и натянутые ремни')
  const prisoner = fig({
    name: 'Узник арфы',
    xyz: harp(-0.47, 4.24, 0.85),
    pelvis: true,
    block: false,
    size: 4.26,
    pose: 'hang',
    yaw: 171,
    roll: 24,
    lean: 7,
    tilt: -7,
    twist: -14,
    look: [-24, 32, -26],
    skin: 0xc58a63,
    hair: 'dark',
    armL: reach(harp(-0.546, 6.47, 0.285), harp(-0.57, 5.94, 0.54), 0.025),
    armR: reach(harp(1.22, 5.94, 0.194), harp(0.88, 5.22, 0.32), 0.08),
    legL: [-4, -2, 7, 2, 38],
    legR: [-3, 2, 9, 2, 39],
    motion: 0.6,
  })
  // Several strings pass over the right arm, the others behind the
  // figure. Their X coordinate still vibrates with the soundboard.
  const strings = w.resonators.harp.parent.children.find((o) => o.isMesh)
  const course = strings.geometry.attributes.position
  for (let i = 0; i < course.count; i++) {
    const x = -1.127 + 0.154 * Math.round((course.getX(i) + 1.127) / 0.154),
      y = course.getY(i)
    if (x < 0.34 || x > 0.795) continue
    const bottom =
      0.62 + 1.19 * (x + 2.18) + 0.059 * (x + 2.18) ** 2 - 0.195 * Math.exp(-(((x - 2.03) / 0.7) ** 2))
    const top = 7.81 + 0.135 * (x - 0.71) ** 2 - 0.14 * cos(x * 1.79) + 0.16 * Math.exp(-((x / 0.7) ** 2))
    const h = Math.max(0, Math.min(1, (y - bottom) / (top - bottom)))
    if (h > 0.01 && h < 0.99) course.setZ(i, course.getZ(i) + (1.506 - 0.56 * x) * sin(PI * h) ** 0.389)
  }
  course.needsUpdate = true
  strings.geometry.computeVertexNormals()
  strings.geometry.computeBoundingSphere()
  binding(m, harp(-0.511, 6.38, 0), point(prisoner, 'LeftHand'), 0.062)
  binding(m, harp(1.49, 5.4, 0.26), point(prisoner, 'RightHand'), 0.065)
  const captive = fig({
    name: 'Привязанный к грифу',
    xyz: lute(0.802, 6.36, 1.087),
    pelvis: true,
    block: false,
    size: 3.65,
    pose: 'sit',
    yaw: -79,
    lean: 16,
    portrait: 'bent',
    look: [-4, 29, -16],
    skin: 0xb87e57,
    hair: 'auburn',
    armR: reach(lute(1.94, 6.46, 0.51), lute(1.23, 6.77, 0.25), 0.11),
    armL: reach(lute(1.96, 6.48, 1.95), lute(1.27, 6.78, 2.12), 0.11),
    legR: [111, 3, 129, 8, 48],
    legL: [96, 2, 112, 6, 43],
  })
  // Two dark scythe hooks curl back from the neck. A pair of iron
  // pincers closes below the shin, with a narrow warm edge on each jaw.
  for (const [side, z] of [
    ['Left', 1.61],
    ['Right', 0.61],
  ]) {
    const wrist = point(captive, side + 'Hand')
    const stem = lute(1.31, 6.51, z)
    const path = [
      stem,
      displace(wrist, 0.06, -0.23, 0),
      displace(wrist, 0.125, -0.11, 0.146),
      displace(wrist, 0.062, 0.077, 0.121),
      displace(wrist, -0.057, 0.15, 0.036),
    ]
    m.curl(path, [0.025, 0.047, 0.056, 0.033, 0.003], 0x19130e, 21, 10)
    cable(
      m,
      path.map((p) => displace(p, -0.014, 0, 0.025)),
      0.008,
      0xc1743a
    )
    binding(m, stem, wrist, 0.062)
  }
  const ankle = point(captive, 'LeftFoot'),
    knee = point(captive, 'LeftShin')
  const grasp = vec(ankle).lerp(vec(knee), 0.298).toArray()
  const hinge = lute(-1.338, 3.62, 1.18)
  for (const s of [-1, 1]) {
    const path = [
      lute(-1.47, 2.78, 0.96),
      hinge,
      displace(grasp, -0.18 + s * 0.09, -0.36, -0.04),
      displace(grasp, 0.021, 0, s * 0.163),
      displace(grasp, -0.134, 0.182, s * 0.044),
    ]
    m.curl(path, [0.022, 0.121, 0.088, 0.053, 0.003], 0x17100e, 24, 11)
    cable(
      m,
      path.map((q) => displace(q, -0.033, 0.021, 0.038)),
      0.01,
      0xb46a32
    )
  }
  m.oval(hinge, [0.103, 0.132, 0.123], 0x523427)
  m.oval(displace(hinge, 0, 0, 0.117), [0.049, 0.053, 0.022], gold)
  const reader = fig({
    name: 'У нижнего края фолианта',
    at: [1439, 778],
    size: 4.12,
    pose: 'prone',
    yaw: -75,
    lean: -8,
    motion: 0.09,
    legL: [6, 7, 14, 7, 24],
    legR: [3, 8, 11, 10, 16],
    hair: 'black',
    look: [-55, -15, -8],
    armL: reach(book(-0.24, 0.65, 1.34), book(-0.14, 1.15, 2.13)),
    armR: [149, 24, 26, 12, 0.09],
    skin: 0xe5bf97,
  })
  // Bend the inked stave over the captive's back. Sample the actual low
  // relief, which remains fixed while the shoulders move with each breath.
  reader.updateWorldMatrix(true, true)
  const skin = reader.children.find((o) => o.isMesh)
  const center = reader.userData.joint('Hips')
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const mark = (x, z) => {
    ray.ray.origin.set(center.x + x, center.y + 1.1, center.z + z)
    const hit = ray.intersectObject(skin, false)[0]
    return hit && hit.point.addScaledVector(ray.ray.direction, -0.014).toArray()
  }
  // Two short bands run across the hips, following the page ruling.
  // The lozenges are decorative marks, independent of the audio.
  for (const s of [-1, 1]) {
    const dot = (i, k) => mark(s * 0.152 + i * 0.046 + 0.029 * k, k - 0.021 * s)
    for (let i = -2; i <= 2; i++) {
      const path = Array.from({ length: 25 }, (_, j) => dot(i, -0.25 + 0.021 * j)).filter(Boolean)
      if (path.length > 2) cable(m, path, 0.005, 0x402419)
    }
    for (let i = 0; i < 12; i++) {
      const p = dot(1.76 * sin(i * 2.76 + s * 4), i * 0.038 - 0.215)
      if (!p) continue
      m.box(p, [0.034, 0.014, 0.039], ink, [0, 0.86, 0])
      if (i % 3) cable(m, [p, displace(p, -0.042, 0.001, -0.011)], 0.005, ink)
    }
  }
  const gaoler = fig({
    name: 'Страж переплёта',
    at: [1398, 778],
    size: 2.63,
    demon: 'hound',
    hair: 'black',
    skin: 0x462b22,
    pose: 'lunge',
    yaw: 58,
    armR: reach(point(reader, 'LeftHand'), book(-1.62, 0.61, 1.82)),
    armL: [50, 17, 84, 10, 0.77],
  })
  binding(m, point(gaoler, 'RightHand'), point(reader, 'LeftHand'), 0.063)
  // The spotted creature on the belly of the lute.
  const spot = lute(-1.28, 2.4, 1.56)
  m.oval(spot, [0.17, 0.27, 0.15], 0x2b2019, [0, 0, -0.36])
  for (let i = 0; i < 13; i++) {
    const a = 2.4 * i
    m.oval(
      displace(spot, 0.108 * sin(a), 0.193 * cos(a), 0.117),
      [0.023, 0.027, 0.022],
      i % 3 ? cream : gold,
      [],
      7
    )
  }
  for (const k of [-1, 1]) {
    const p = displace(spot, k * 0.1, 0.19, 0.03)
    cable(m, [p, displace(p, 0.094 * k, 0.17, -0.02), displace(p, 0.035 * k, 0.25, 0.01)], 0.012, ink)
    for (const h of [-0.14, 0.015, 0.15])
      cable(
        m,
        [
          displace(spot, 0.12 * k, h, -0.035),
          displace(spot, 0.22 * k, h + 0.09, 0.03),
          displace(spot, 0.28 * k, h + 0.025, -0.21),
        ],
        0.018,
        ink
      )
  }
  put(m)
}

function hurdy({ w, fig }) {
  const m = carving(w, 'Стержень, чаша и подвес лиры')
  const body = w.resonators.wheel.parent
  body.updateWorldMatrix(true, false)
  const p = (x, y, z) => body.localToWorld(new Vector3(x, y, z).divideScalar(0.055)).toArray()
  const peg = p(-0.48, 12.38, 0.84)
  const beggar = fig({
    name: 'Слепец на лире',
    portrait: 'blind',
    xyz: p(0.18, 10.81, 0.33),
    pelvis: true,
    block: false,
    size: 3.28,
    pose: 'ground',
    yaw: -68,
    lean: -41,
    twist: 44,
    look: [9, 49, -12],
    hair: 'bald',
    skin: 0xdfae85,
    legR: [94, 9, 24, 6, 21],
    legL: [105, 8, 39, 8, 31],
    armR: reach(peg, p(-0.09, 11.75, 1.01), 0.8),
    armL: reach(p(1.347, 11.021, 0.404), p(0.947, 10.76, 0.33), 0.73),
  })
  const hand = point(beggar, 'RightHand'),
    bowl = point(beggar, 'LeftHand')
  m.oval(p(0.18, 10.327, 0.33), [0.54, 0.146, 0.42], 0x6c3e29, [0, -0.14, 0])
  m.box(p(-1.16, 10.28, -0.37), [0.927, 0.198, 0.914], 0xba803d, [0, -0.147, 0])
  const crank = p(-0.01, 11.48, 1.62),
    knot = [hand[0], crank[1], hand[2]]
  for (const [a, b] of [
    [p(0, 9.78, 0.68), p(0, 10.06, 1.62)],
    [p(0, 10.06, 1.62), crank],
    [crank, knot],
    [knot, displace(hand, 0, 0.17, 0)],
  ])
    m.rod(a, b, 0.035, 0.04, silver)
  m.oval(displace(hand, 0, 0.21, 0), [0.082, 0.079, 0.082], iron)
  const dish = displace(bowl, 0, 0.096, 0)
  m.lathe(
    dish,
    [
      [0, 0],
      [0.084, -0.03],
      [0.17, 0.033],
      [0.207, 0.144],
      [0.214, 0.159],
      [0.19, 0.159],
      [0.153, 0.061],
      [0, 0.02],
    ],
    gold
  )
  m.ring(displace(dish, 0, 0.157, 0), 0.209, 0.013, brass)
  const edge = displace(dish, 0.208, 0.155, 0)
  m.rod(edge, displace(edge, 0.024, -0.39, 0), 0.009, 0.008, cream)
  m.oval(displace(edge, 0.024, -0.42, 0), [0.051, 0.058, 0.051], brass)
  const carrier = fig({
    name: 'Согбенный носильщик',
    xyz: p(-1.28, 10.38, -0.54),
    size: 2.35,
    pose: 'crouch',
    block: false,
    lean: 72,
    yaw: 36,
    hair: 'dark',
    skin: 0xbca47a,
  })
  const load = carving(w, 'Белая ноша')
  load.oval([0, 0.08, -0.39], [0.38, 0.26, 0.18], 0xe8dfbc, [0.08, 0, -0.34])
  for (let i = -1; i <= 1; i++)
    load.ring([i * 0.129, 0.08, -0.39], 0.211, 0.012, brown, [0, 1.57, 0], 22).scale(1, 1.12, 1)
  pin(load, carrier, 'Chest')
  // Small musicians protrude at the sides of the key box. A projecting
  // brass step connects their feet to the wheel instead of hiding the legs.
  const triangle = p(1.26, 7.07, 1.67)
  const striker = fig({
    name: 'Треугольник у клавиш',
    pose: 'reach',
    size: 2.24,
    block: false,
    xyz: p(0.93, 5.75, 1.19),
    yaw: -5,
    hat: 'hood',
    hair: 'gray',
    cloth: 0xc9b472,
    skirt: brown,
    armL: reach(displace(triangle, 0.01, 0.59, 0), p(1.71, 7.21, 1.6)),
    armR: reach(p(0.62, 6.8, 1.85), p(0.54, 7.14, 1.9), 0.72),
  })
  fig({
    name: 'Из-под крышки клавиш',
    xyz: p(-1.18, 5.85, 1.62),
    pose: 'stand',
    size: 2.17,
    yaw: 28,
    hat: 'hood',
    skin: 0xd4aa7d,
    cloth: 0xe1d8ba,
    skirt: 0x93826a,
    block: false,
    armL: reach(p(-0.67, 6.7, 1.6), p(-1.1, 6.62, 1.83)),
    armR: [15, 17, 91, 32, 0.52],
  })
  for (const [x, y] of [
    [0.93, 5.75],
    [-1.18, 5.85],
  ]) {
    m.box(p(x, y - 0.055, 1.24), [0.86, 0.1, 1.53], 0x976132, [0, -0.147, 0])
    m.rod(p(x, y - 0.8, 0.45), p(x, y - 0.11, 1.44), 0.06, 0.058, gold)
  }
  const ringsAt = (dx, dy) => displace(triangle, dx, dy, 0)
  cable(
    m,
    [
      ringsAt(-0.061, 0.28),
      ringsAt(-0.354, -0.423),
      ringsAt(0.379, -0.423),
      ringsAt(0, 0.41),
      ringsAt(-0.037, 0.34),
    ],
    0.021,
    iron
  )
  for (let i = 0; i < 5; i++)
    m.ring(ringsAt(0.031 + i * 0.047, -0.459), 0.063, 0.01, i % 2 ? brass : iron, [0, 1.56, 0.18 * i], 14)
  cable(m, [point(striker, 'LeftHand'), ringsAt(-0.045, 0.53), ringsAt(0, 0.41)], 0.014, ink)
  const wand = carving(w, 'Палочка треугольника')
  const from = point(striker, 'RightHand')
  wand.rod([0, 0, 0], vec(ringsAt(0.31, -0.282)).sub(vec(from)).toArray(), 0.017, 0.02, silver)
  const rod = put(wand, from)
  const src = resonator(w, 'triangle', rod, [0, 0, 0])
  w.animate.push((t) => {
    rod.rotation.z = 0.105 * (1 - Math.cos((t * PI * 2) / 2.4)) + 0.034 * src.vibration
  })
  put(m)
}

function percussion({ w, fig }) {
  const drum = w.resonators.reed.parent
  drum.updateWorldMatrix(true, false)
  const p = (x, y, z) => drum.localToWorld(new Vector3(x, y, z)).toArray()
  const m = carving(w, 'У синего барабана')
  const drummer = fig({
    name: 'Внутри барабана',
    xyz: p(-0.31, 1.678, 0.64),
    pelvis: true,
    pose: 'stand',
    size: 1.39,
    yaw: 15,
    block: false,
    hair: 'dark',
    look: [-16, -16, 0],
    armL: reach(p(-0.21, 2.26, 0.68), p(-0.4, 1.78, 0.62)),
  })
  m.box(p(-0.31, 0.919, 0.62), [0.716, 0.089, 0.551], brown, [0, 0.31, 0])
  m.rod(p(-0.31, 0.1, 0.62), p(-0.31, 0.919, 0.62), 0.041, 0.052, iron)
  const bludgeon = carving(w, 'Молоточек с обмоткой')
  bludgeon.rod([0, 0, 0], [0.17, -0.82, 0], 0.031, 0.037, brown, 10)
  bludgeon.oval([0.17, -0.82, 0], [0.106, 0.133, 0.107], 0x967441, [0, 0, 0.2])
  for (const h of [-0.04, 0, 0.04]) bludgeon.ring([0.17, -0.82 + h, 0], 0.103, 0.007, brass)
  const beater = put(bludgeon, p(-0.21, 1.82, 1.18), 0.31)
  const drumPulse = resonator(w, 'drum', drum, [0, 1, 1.04])
  const handle = point(drummer, 'LeftHand')
  cable(m, [handle, p(-0.12, 2.26, 0.84), p(-0.09, 2.12, 1.18), p(-0.21, 1.82, 1.18)], 0.036, brown)
  w.animate.push((t) => {
    const phase = (PI * (t - 0.86)) / 2.4
    beater.rotation.x = -0.67 * (1 - Math.exp(-13 * sin(phase) ** 2)) + 0.02 * drumPulse.vibration
  })
  const wind = fig({
    name: 'Духовой заплечных дел',
    xyz: p(0.98, 3.12, -1.09),
    pelvis: true,
    block: false,
    pose: 'sit',
    size: 3.1,
    yaw: 46,
    lean: 9,
    look: [-14, 18, 0],
    hair: 'black',
    hat: 'hood',
    skin: 0x9a5838,
    cloth: 0x223647,
    skirt: 0x243742,
    armL: reach(p(1.73, 4.12, 0.46), p(1.03, 3.86, 0.64), 0.68),
    armR: reach(p(2.09, 4.69, 0.17), p(1.66, 4.22, -0.32), 0.62),
  })
  const mouth = displace(point(wind, 'Head'), 0.232, -0.04, 0.23)
  const pipe = p(2.36, 4.94, 0.24)
  m.rod(mouth, pipe, 0.035, 0.113, brass, 13)
  m.oval(pipe, [0.174, 0.178, 0.197], gold)
  m.box(p(0.98, 2.86, -1.08), [1.12, 0.14, 1.17], brown, [0, 0.31, 0])
  for (const x of [0.46, 1.48]) m.rod(p(x, 2.85, -0.98), p(0.48, 1.62, -0.3), 0.046, 0.081, iron)
  const pole = p(1.62, 3.94, 0.43)
  fig({
    name: 'Под раструбом',
    at: [1623, 764],
    pose: 'bent',
    size: 3.45,
    yaw: 72,
    lean: 59,
    look: [2, -38],
    hair: 'auburn',
    armR: [65, 16, 21, -7],
    armL: [75, 25, 11, 28],
  })
  fig({
    name: 'Оглушённый звоном',
    at: [1634, 741],
    size: 3.18,
    pose: 'cover',
    yaw: 9,
    lean: 35,
    look: [6, 21],
    skin: 0xcd906b,
  })
  fig({
    name: 'За шалмеем',
    at: [1603, 731],
    size: 3.8,
    pose: 'reach',
    yaw: -16,
    lean: 27,
    tilt: 32,
    armL: reach(pole, p(1.74, 4.24, -0.42)),
    hair: 'black',
  })
  fig({
    name: 'Тянущийся к колотушке',
    at: [1574, 772],
    size: 2.35,
    pose: 'crouch',
    yaw: 63,
    skin: 0x52452b,
    demon: 'horns',
    armL: reach(p(-1.09, 1.17, 0.62), p(-1.48, 0.95, 1.32)),
  })
  put(m)
}

// The lower voices turn inwards. Taller singers behind them remain visible
// in the narrowing wedge between the harp, the pink cloak and the keys.
function choir({ w, fig }) {
  const ranks = [
    [1443, 692, 3.91, 'cover', 44],
    [1459, 684, 4.02, 'sing', 9],
    [1479, 689, 4.75, 'sing', -19],
    [1496, 689, 4.82, 'sing', 15],
    [1512, 692, 4.85, 'guard', 35],
    [1534, 681, 4.34, 'despair', -29],
    [1461, 711, 4.37, 'sing', 29],
    [1481, 710, 4.17, 'sing', 6],
    [1499, 712, 4.28, 'cover', -32],
    [1515, 714, 4.59, 'sing', -25],
    [1475, 732, 4.07, 'sing', 18],
    [1492, 731, 4.03, 'guard', 6],
    [1507, 733, 3.94, 'sing', -38],
    [1479, 747, 3.36, 'sing', -5],
    [1493, 746, 3.43, 'sing', -41],
    [1460, 751, 3.32, 'kneel', 32],
    [1476, 762, 3.21, 'lunge', -9],
    [1379, 734, 3.16, 'sing', 35],
    [1395, 729, 3.36, 'despair', 27],
    [1388, 749, 2.68, 'guard', 52],
    [1557, 704, 3.54, 'sing', -46],
    [1574, 704, 3.49, 'plead', 12],
    [1587, 715, 3.26, 'sing', 44],
    [1562, 721, 3.01, 'sing', -13],
    [1578, 732, 3.12, 'sing', -24],
  ]
  const paints = [0xc48f69, 0xb7855c, 0xdcaf87, 0xe9be91, 0xbd8355, 0x9f6c4c]
  for (const [i, [u, v, size, pose, yaw]] of ranks.entries()) {
    const shade = i % paints.length
    const singer = fig({
      portrait: 'chorus',
      ...(i === 13 ? { customHead: true, cloth: 0x211915, skirt: 0x191212 } : {}),
      ...(i === 13
        ? {
            armR: reach([45.73, 3.19, 20.03], [45.54, 3.26, 19.38]),
            armL: reach([46.39, 3.16, 19.97], [46.7, 3.43, 19.41]),
          }
        : {}),
      name: 'Хор осуждённых · ' + (i + 1),
      at: [u, v],
      pose,
      yaw,
      size,
      hair: ['auburn', 'dark', 'black', 'bald', 'gold'][i % 5],
      skin: i === 13 ? 0x211b17 : paints[shade],
      look: i === 13 ? [0, 8, 1] : [24 * sin(i * 2), 6 - 18 * cos(3 * i), 12 * sin(i)],
      motion: 0.55 + (i % 4) * 0.21,
      female: [2, 5, 9, 11, 14, 17, 22].includes(i),
    })
    if (i === 13) {
      const book = carving(w, 'Замкнутый переплёт')
      cat(book)
      book.box([0, 0.318, 0], [0.956, 0.091, 0.59], 0xb79862)
      for (const y of [0.261, 0.375]) book.box([0, y, 0], [1.05, 0.035, 0.66], wine)
      for (const s of [-1, 1]) {
        book.box([s * 0.405, 0.381, 0], [0.094, 0.039, 0.683], gold)
        book.oval([s * 0.405, 0.405, 0], [0.044, 0.028, 0.047], brass)
      }
      pin(book, singer, 'Head')
    }
  }
  const [x, z] = V(1499, 768)
  const singer = fig({
    name: 'Розовый запевала',
    at: [1499, 768],
    yaw: -32,
    size: 3.54,
    demon: 'frog',
    skin: 0xdf9483,
    pose: 'stand',
    customHead: true,
    look: [-11, -10, -9],
    motion: 1.13,
    cloth: 0xca7973,
    skirt: 0xaf4044,
    armR: [14, 21, 81, 46, 0.31],
    armL: [-4, 17, 79, 33, 0.55],
  })
  const gown = carving(w, 'Карминная мантия запевалы')
  rings(
    gown,
    34,
    52,
    (j, a) => {
      const t = j / 33,
        hem = (1 - t) ** 7
      const fold = sin(11 * a + 0.52 * t) + 0.3 * sin(17 * a - t)
      const breadth = 0.65 + 0.21 * hem + 0.073 * fold - 0.26 * t ** 5
      return [
        sin(a) * breadth,
        3.04 * t - 0.037 + 0.04 * hem * cos(a * 5),
        cos(a) * (0.526 + 0.17 * hem + 0.073 * fold) - 0.08,
      ]
    },
    (x, y, z) =>
      color(0xac3b3d).lerp(
        color(0xfbe8d3),
        Math.max(
          0,
          Math.min(0.96, 0.18 * y + 0.22 + 0.33 * x + 0.126 * sin(7 * x - y) + 0.046 * cos(99 * z))
        )
      )
  )
  for (const sign of [-1, 1]) {
    cable(
      gown,
      [
        [sign * 0.17, 2.8, 0.19],
        [sign * 0.28, 2.34, 0.46],
        [sign * 0.452, 1.54, 0.411],
        [sign * 0.42, 0.81, 0.43],
        [sign * 0.61, 0, 0.39],
      ],
      0.021,
      cream
    )
    gown.oval([sign * 0.42, 2.37, -0.27], [0.32, 0.62, 0.34], 0xdb8880, [0, 0.12 * sign, 0.24 * sign], 22)
  }
  // A separate cowl closes the scalloped shoulder opening. Its two
  // layers overlap the sleeves when the precentor draws breath.
  gown.oval([0, 2.873, -0.026], [0.67, 0.272, 0.49], 0xe5a19a, [0, 0, 0.035], 27)
  gown.ring([0, 3.073, 0], 0.36, 0.047, cream)
  for (const s of [-1, 1]) {
    const shoulder = [s * 0.42, 2.857, -0.12]
    gown.curl(
      [shoulder, [s * 0.548, 2.59, 0.059], [s * 0.626, 2.31, 0.18], [s * 0.65, 2.13, 0.22]],
      [0.238, 0.26, 0.246, 0.216],
      0xd7877f,
      18,
      14
    )
    gown.ring([s * 0.65, 2.13, 0.22], 0.231, 0.018, cream, [0.48, 0, s * 0.23])
  }
  // A short mantle bridges both upper arms without covering the hands.
  gown.oval([0, 2.697, -0.066], [0.712, 0.491, 0.466], 0xd0857e, [0.07, 0, 0.03], 26)
  const cape = put(gown, [x, height(x, z), z], -0.56)
  const hat = carving(w, 'Колпак с жемчужиной')
  cantor(hat)
  for (const g of hat.shapes) g.translate(0, 0.134, 0.09)
  pin(hat, singer, 'Head')
  const src = resonator(w, 'cantor', cape, [0, 3.19, 0.3])
  w.animate.push((t) => {
    cape.scale.z = 1 + 0.009 * sin(2.1 * t) + 0.018 * src.vibration
  })
}

function die(m, p, r) {
  m.box(p, [r, r, r], 0xdec291)
  for (const s of [-1, 1]) {
    m.oval(displace(p, s * r * 0.244, 0, r * 0.503), [r * 0.094, r * 0.094, r * 0.013], ink, [], 10)
    m.oval(
      displace(p, s * r * 0.21, r * 0.503, s * r * 0.211),
      [r * 0.09, r * 0.013, r * 0.09],
      ink,
      [],
      10
    )
    for (const d of [-1, 1])
      m.oval(
        displace(p, r * 0.503, s * r * 0.238, d * r * 0.22),
        [r * 0.014, r * 0.083, r * 0.083],
        ink,
        [],
        10
      )
  }
  m.oval(displace(p, 0, r * 0.503, 0), [r * 0.09, r * 0.013, r * 0.09], ink, [], 10)
}
function pitcher(m, x, y, z, k, dye) {
  const first = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0, 0],
      [0.112, 0],
      [0.1, 0.047],
      [0.192, 0.23],
      [0.176, 0.34],
      [0.079, 0.44],
      [0.085, 0.52],
      [0.11, 0.55],
      [0.099, 0.56],
      [0.07, 0.51],
      [0.072, 0.46],
      [0, 0.42],
    ],
    dye,
    24
  )
  m.ring([0, 0.548, 0], 0.104, 0.013, gold)
  cable(
    m,
    [
      [0.055, 0.49, 0],
      [0.216, 0.456, 0],
      [0.26, 0.32, 0],
      [0.163, 0.204, 0],
    ],
    0.017,
    dye
  )
  placeParts(m, first, [x, y, z], [0, 0.23, 0], [k, k, k])
}

function gamblers({ w, fig }) {
  const m = carving(w, 'Тавлеи, клинки и свеча')
  // Figures to the left of the turned table, from the peering faces at
  // the rear down to the blindfold and two palms lifted in alarm.
  const observers = [
    [1380, 877, 4.13, 'guard', 43],
    [1399, 873, 3.94, 'sing', 31],
    [1418, 869, 3.92, 'despair', 12],
    [1436, 871, 4.06, 'sing', -24],
    [1451, 875, 3.96, 'guard', -33],
    [1466, 879, 3.88, 'reach', -28],
    [1389, 890, 3.66, 'cover', 17],
    [1407, 889, 3.43, 'plead', 51],
    [1425, 887, 3.35, 'guard', 131],
    [1440, 891, 3.68, 'bent', -31],
    [1380, 902, 3.57, 'sing', 41],
    [1399, 904, 3.35, 'sing', 25],
    [1417, 905, 3.44, 'plead', -36],
    [1385, 916, 3.13, 'lunge', 22],
    [1408, 921, 4.01, 'reach', -17],
  ]
  for (const [i, [u, v, size, pose, yaw]] of observers.entries()) {
    const a = fig({
      name: 'У края стола · ' + (i + 1),
      portrait: i === 14 ? 'cry' : undefined,
      at: [u, v],
      pose,
      yaw,
      size,
      demon: i === 0 ? 'horns' : undefined,
      skin: [0x6b4936, 0x935737, 0xb57856, 0xdda473, 0xa26c50, 0xc48664][i % 6],
      look: [-8 + 25 * cos(i), 10 + 18 * sin(i), 11 * cos(i)],
      hair: ['black', 'dark', 'auburn', 'gold'][i % 4],
      female: i === 11 || i === 14,
      ...(i === 5 ? { armR: [34, 19, 70, 28, 0.5] } : {}),
      ...(i === 14
        ? { armR: [83, 42, 72, 16, 0.07], armL: [112, 23, 32, 7, 0.06], look: [35, -39, 18] }
        : {}),
    })
    if (i === 5 || i === 0) {
      const grip = point(a, i === 5 ? 'LeftHand' : 'RightHand')
      const dir = i === 0 ? 0.52 : -0.51
      m.rod(
        displace(grip, -0.21 * dir, -0.21, 0),
        displace(grip, dir * 0.22, 0.22, 0),
        0.036,
        0.04,
        brown
      )
      m.rod(
        displace(grip, dir * 0.22 - 0.16, 0.22, 0.01),
        displace(grip, dir * 0.22 + 0.16, 0.22, 0.01),
        0.021,
        0.021,
        gold
      )
      m.rod(displace(grip, dir * 0.22, 0.22, 0), displace(grip, dir, 1.14, 0.15), 0.089, 0.005, silver)
    }
  }
  const hood = fig({
    name: 'Ослеплённый игрок',
    at: [1420, 938],
    size: 3.98,
    pose: 'lunge',
    yaw: -66,
    lean: 60,
    hat: 'blindfold',
    hair: 'dark',
    look: [11, -10, 16],
    armL: [57, 17, 17, 34],
    armR: [66, 14, 16, 16],
  })
  const sword = point(hood, 'RightArm')
  m.rod(displace(sword, -0.82, 0.29, 0.38), displace(sword, 0.73, -0.08, 0.38), 0.006, 0.075, silver)
  m.rod(displace(sword, 0.73, -0.08, 0.38), displace(sword, 1.26, -0.19, 0.38), 0.046, 0.05, brown)
  m.rod(displace(sword, 0.67, -0.29, 0.38), displace(sword, 0.78, 0.11, 0.38), 0.026, 0.026, gold)
  // The board is raised high over the spectators' hands.
  const dealer = fig({
    name: 'Поднявший доску',
    motion: 0.39,
    at: [1451, 911],
    pose: 'hang',
    size: 4.64,
    demon: 'bird',
    yaw: 12,
    look: [-21, 12, -4],
    cloth: 0x213748,
    skin: 0x234c5e,
    skirt: 0x463629,
  })
  const lp = point(dealer, 'LeftHand'),
    rp = point(dealer, 'RightHand')
  const panel = vec(lp).lerp(vec(rp), 0.5).toArray()
  panel[1] = Math.max(lp[1], rp[1]) + 0.448
  const board = m.shapes.length
  m.box(panel, [2.21, 0.128, 1.23], 0x986338)
  for (const s of [-1, 1]) {
    m.box(displace(panel, 0, 0.091, s * 0.586), [2.21, 0.11, 0.069], gold)
    m.box(displace(panel, 1.07 * s, 0.091, 0), [0.067, 0.11, 1.22], gold)
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * 0.181
      for (let k = 0; k < 7; k++)
        m.box(
          displace(panel, x, 0.065, s * (0.505 - k * 0.06)),
          [0.14 - k * 0.02, 0.003, 0.061],
          i % 2 ? wine : ink
        )
    }
  }
  for (const x of [-0.89, -0.26, 0.74]) die(m, displace(panel, x, 0.14, 0.18 * sin(6 * x)), 0.145)
  for (const g of m.shapes.slice(board))
    g.translate(-panel[0], -panel[1], -panel[2])
      .rotateX(0.32)
      .translate(...panel)
  // Hands close round the dowels on the underside, clear of the playing surface.
  for (const side of ['Left', 'Right']) {
    const fist = point(dealer, side + 'HandMiddle2')
    const a = displace(fist, 0, 0.025, 0.015)
    const b = [a[0], panel[1] - (a[2] - panel[2]) * Math.tan(0.32) - 0.048, a[2]]
    m.rod(a, b, 0.046, 0.066, brown, 11)
    m.rod(displace(a, -0.123, 0, 0), displace(a, 0.123, 0, 0), 0.041, 0.038, ink, 11)
  }
  const player = fig({
    name: 'Всматривающийся в карты',
    armL: { elbow: [0.461, 0.12, 0.87], fore: [-0.604, 0.57, -0.42], curl: 0.18 },
    armR: { elbow: [-0.415, 0.18, 0.86], fore: [0.57, 0.47, -0.45], curl: 0.19 },
    at: [1480, 905],
    pose: 'cover',
    yaw: -30,
    lean: 38,
    size: 4.33,
    look: [23, -23, -10],
    hair: 'auburn',
  })
  const mouse = fig({
    name: 'Пятнистый капюшон',
    at: [1487, 898],
    pose: 'stand',
    size: 5.07,
    yaw: -16,
    lean: 24,
    look: [14, -4, 21],
    armL: reach(
      displace(point(player, 'Head'), 0.285, 0.62, -0.116),
      displace(point(player, 'Head'), 1.1, 0.438, 0.01),
      0.29
    ),
    armR: [23, 23, 18, 32, 0.28],
    demon: 'rat',
    skin: 0xc98c6e,
    motion: 0.21,
  })
  const ears = carving(w, 'Жемчужный чепец')
  coif(ears)
  pin(ears, mouse, 'Head')
  const girl = fig({
    name: 'Свеча и белый кувшин',
    portrait: 'cry',
    motion: 0.56,
    at: [1505, 921],
    size: 5.98,
    pose: 'stand',
    yaw: -9,
    lean: 19,
    hair: 'gold',
    female: true,
    skin: 0xe8ba82,
    tilt: 7,
    look: [7, -15, 11],
    armR: [78, 17, 54, 49, 0.8],
    armL: reach([49.01, 5.619, 41.642], [49.64, 5.85, 40.11], 0.07),
  })
  const cube = carving(w, 'Кость на золотых волосах')
  die(cube, [0, 0.778, 0], 0.503)
  pin(cube, girl, 'Head')
  const h = displace(point(girl, 'RightHandMiddle2'), 0.022, -0.076, -0.04)
  const flame = displace(h, 0.494, 0.402, 0.021)
  m.rod(displace(h, -0.271, -0.222, 0), flame, 0.041, 0.045, ivory)
  for (const d of [-1, 1]) {
    const g = m.oval(
      displace(flame, d * 0.016, 0.07, 0),
      [0.051, 0.132, 0.047],
      d > 0 ? 0xf56617 : 0xffda83,
      [0, 0, 0.28 * d]
    )
    m.luminous(g)
  }
  pitcher(m, h[0] - 0.31, h[1] - 0.449, h[2] + 0.066, 1.23, ivory)
  put(m)
}

function hunt({ w, fig }) {
  const m = carving(w, 'Шест, горн и сумка охотника')
  const hare = fig({
    name: 'Заяц с рогом',
    at: [1556, 861],
    pose: 'stand',
    size: 5.51,
    demon: 'hare',
    skin: 0x76573a,
    cloth: 0x301e1b,
    skirt: 0x2e2521,
    yaw: 30,
    look: [8, 8, 0],
    armR: [14, 11, 93, 39, 0.8],
    armL: [89, 16, 49, 24, 0.85],
  })
  const grip = point(hare, 'RightHand'),
    mouth = point(hare, 'Head')
  const near = displace(mouth, 0.198, -0.046, 0.243)
  const far = displace(near, 1.13, 0.538, 0.268)
  const hornPath = [
    near,
    displace(near, 0.51, -0.115, 0.127),
    displace(near, 1.062, 0.014, 0.182),
    displace(far, 0.087, -0.315, 0),
    far,
  ]
  m.curl(hornPath, [0.035, 0.051, 0.09, 0.145, 0.227], 0x251c15, 24, 14)
  m.rod(displace(far, 0.082, -0.278, 0), far, 0.138, 0.219, 0x473322)
  m.ring(far, 0.237, 0.026, brass, [0, 0, 0.26])
  m.rod(far, displace(far, 0, 0.006, 0), 0.217, 0.219, ink)
  cable(
    m,
    [near, displace(near, 0.28, -0.45, 0.17), displace(near, 0.93, -0.254, 0.22), hornPath[2]],
    0.015,
    0x261c16
  )
  const wrist = point(hare, 'LeftHandMiddle2')
  cable(
    m,
    [hornPath[2], displace(wrist, -0.09, -0.13, 0.09), wrist, displace(far, 0.03, -0.19, 0)],
    0.024,
    0x221609
  )
  const waist = point(hare, 'Hips')
  m.oval(displace(waist, 0.416, -0.034, 0.435), [0.468, 0.407, 0.149], 0x82633d, [0.18, 0.18, 0.12])
  cable(
    m,
    [
      displace(waist, 0.018, 0.242, 0.484),
      displace(waist, 0.433, 0.134, 0.642),
      displace(waist, 0.79, 0.262, 0.506),
    ],
    0.033,
    brown
  )
  const end = displace(grip, 2.83, -0.88, 0.116)
  const start = displace(grip, -2.52, 0.82, -0.13)
  m.rod(start, end, 0.04, 0.035, brown)
  for (const q of [0.13, 0.32, 0.49]) {
    const joint = displace(start, q, -0.074 * q, 0)
    cable(
      m,
      [
        joint,
        displace(joint, -0.078, -0.278, 0.012),
        displace(joint, -0.197, -0.292, 0.014),
        displace(joint, -0.194, -0.228, 0.022),
      ],
      0.013,
      iron
    )
  }
  const suspended = displace(grip, 1.891, -2.173, 0.043)
  const victim = fig({
    name: 'Добыча на шесте',
    xyz: suspended,
    pelvis: true,
    block: false,
    size: 2.89,
    pose: 'stand',
    yaw: 171,
    roll: 180,
    hair: 'dark',
    legL: [8, 7, 13, 6, 27],
    legR: [0, 6, 10, 4, 31],
    armL: [34, 25, 51, 28],
    armR: [44, 39, 13, 44],
    look: [23, 17, 0],
  })
  for (const s of ['Left', 'Right']) {
    const foot = point(victim, s + 'Foot')
    const t = (foot[0] - start[0]) / (end[0] - start[0])
    const anchor = vec(start).lerp(vec(end), t)
    binding(m, anchor.toArray(), foot, 0.074)
  }
  const pole = put(m)
  resonator(w, 'horn', pole, far)
}

function shield({ w, fig }) {
  const fallen = fig({
    name: 'Под опрокинутым столом',
    portrait: 'cry',
    at: [1512, 960],
    pose: 'lie',
    yaw: 96,
    size: 5.12,
    skin: 0xdfa16b,
    hair: 'auburn',
    look: [-68, 13, -14],
    legL: [55, 4, 101, 6, 27],
    legR: [49, 3, 83, 6, 24],
    armL: { elbow: [0.499, 0.41, 0.73], fore: [-0.75, 0.443, -0.485], curl: 0.21 },
    armR: [158, 38, 14, 20, 0.65],
  })
  const beast = fig({
    name: 'Мышь в горностаевой мантии',
    at: [1504, 960],
    pose: 'stand',
    yaw: -77,
    lean: 66,
    legR: [21, 34, 37, 9],
    legL: [26, 31, 43, 14],
    size: 3.56,
    demon: 'rat',
    cloth: 0xede2c4,
    skirt: 0x41332a,
    skin: 0x382724,
    hat: 'hood',
    armL: reach(
      displace(point(fallen, 'Chest'), -0.15, 0.31, 0.204),
      displace(point(fallen, 'Chest'), 0.14, 0.8, 0.91),
      0.75
    ),
    armR: reach(
      displace(point(fallen, 'Head'), 0.144, 0.338, -0.12),
      displace(point(fallen, 'Head'), 0.416, 0.64, -0.7),
      0.51
    ),
  })
  const m = carving(w, 'Синий щит, кинжал и кость')
  const cloak = carving(w, 'Охотничья накидка')
  cloak.oval([0, -0.07, -0.22], [0.509, 0.552, 0.238], ivory, [0.12, 0, 0.06], 23)
  for (let i = 0; i < 21; i++) {
    const a = i * 2.41,
      r = Math.sqrt(i / 23)
    cloak.oval(
      [0.499 * r * sin(a), -0.07 + 0.523 * r * cos(a), -0.22 - 0.24 * Math.sqrt(1 - r * r)],
      [0.014, 0.034, 0.015],
      ink,
      [0.09, 0, -0.4],
      8
    )
  }
  pin(cloak, beast, 'Chest')
  const coronet = carving(w, 'Латунный обруч')
  coronet.ring([0, 0.213, -0.044], 0.203, 0.022, brass, [1.54, 0, 0.04], 29)
  for (const s of [-1, 1]) {
    coronet.rod([0.168 * s, 0.212, 0.002], [0.21 * s, 0.398, -0.039], 0.05, 0.021, gold, 9)
    coronet.oval([s * 0.21, 0.402, -0.039], [0.03, 0.034, 0.03], brass, [], 9)
  }
  pin(coronet, beast, 'Head')
  const guard = point(beast, 'Chest')
  const boss = displace(guard, 0.347, 0, 0.637)
  const start = m.shapes.length
  m.oval([0, 0, 0], [0.81, 0.884, 0.157], blue)
  for (const r of [0.769, 0.805])
    m.ring([0, 0, 0.04], r, 0.024, r > 0.79 ? 0x4a2c20 : 0xc7c2a4, [0, 0, 0], 44)
  for (let i = 0; i < 20; i++)
    m.oval([0.741 * sin(i * 0.314), 0.741 * cos(i * 0.314), 0.087], [0.026, 0.026, 0.023], brass, [], 8)
  m.oval([0, 0, 0.16], [0.174, 0.187, 0.088], 0x53655e)
  m.rod([0, 0, 0.181], [0.436, 0.47, 0.322], 0.086, 0.012, silver)
  m.rod([0, 0, 0.181], [-0.245, -0.295, 0.108], 0.048, 0.055, ink)
  m.rod([-0.143, 0.124, 0.21], [0.143, -0.124, 0.21], 0.023, 0.023, brass)
  die(m, [-0.251, 0.27, 0.196], 0.166)
  placeParts(m, start, boss, [-0.17, 0.39, -0.18])
  const p = point(fallen, 'RightHandMiddle2')
  m.rod(displace(p, -0.453, -0.036, 0.012), displace(p, 0.208, -0.036, 0.012), 0.003, 0.051, silver, 9)
  m.rod(displace(p, 0.208, -0.036, 0.012), displace(p, 0.451, -0.036, 0.012), 0.036, 0.038, brown)
  m.rod(displace(p, 0.208, -0.137, 0.012), displace(p, 0.208, 0.068, 0.012), 0.023, 0.022, brass)
  const tail = point(beast, 'Hips')
  const path = [
    tail,
    displace(tail, 0.58, -0.27, 0.24),
    displace(tail, 1.14, -0.91, 0.4),
    displace(tail, 2.14, -1.36, 1.31),
    displace(tail, 2.46, -1.59, 1.662),
  ]
  m.curl(path, [0.248, 0.206, 0.129, 0.058, 0.005], ivory, 27, 12)
  for (let i = 0; i < 13; i++) {
    const q = i / 13
    const p = vec(path[1]).lerp(vec(path[2]), q)
    m.oval([p.x + 0.043 * sin(i * 2.1), p.y, p.z + 0.18 - 0.059 * q], [0.018, 0.031, 0.018], ink, [], 7)
  }
  put(m)
}

// Each printed pip follows the slope of the same card. Only the bottom
// layer touches the turf. The upper sheets fan out from under the corner.
function stakes({ w }) {
  const m = carving(w, 'Карты, разбросанные под столом')
  const cards = [
    [-0.21, 0, 0.73, 0],
    [0.04, -0.05, 0.09, -5],
    [0.13, 0.092, 0.53, 2],
    [0.248, -0.031, -0.48, 3],
    [0.79, 0.51, -0.49, -4],
    [2.12, 0.66, 0.73, 1],
  ]
  for (const [j, [sx, sz, yaw, n]] of cards.entries()) {
    const k = m.shapes.length,
      x = 43.15 + sx,
      z = 43.71 + sz
    m.box([0, 0, 0], [0.367, 0.007, 0.57], n ? 0xe7d4ac : 0xc9bb98)
    for (const s of [-1, 1]) {
      m.box([s * 0.16, 0.004, 0], [0.003, 0.001, 0.517], brown)
      m.box([0, 0.004, s * 0.259], [0.323, 0.001, 0.003], brown)
    }
    for (const [i, t] of [
      [0, -1],
      [0, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [0, 0],
    ]) {
      if (i === 0 && t === 0 ? !(n % 2) : i === 0 ? Math.abs(n) < 2 || Math.abs(n) >= 4 : Math.abs(n) < 4)
        continue
      const u = 0.087 * i,
        v = 0.146 * t
      if (n > 0) {
        for (const s of [-1, 1])
          m.oval([u + 0.015 * s, 0.006, v - 0.009], [0.022, 0.002, 0.034], wine, [0, -0.59 * s, 0], 11)
      } else {
        for (const s of [0, 1, -1])
          m.oval([u + 0.02 * s, 0.006, v - (s ? 0 : 0.02)], [0.019, 0.002, 0.019], 0x203138, [], 11)
        m.box([u, 0.006, v + 0.022], [0.014, 0.003, 0.046], ink)
      }
    }
    for (const g of m.shapes.slice(k)) {
      g.rotateY(yaw)
      const pos = g.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const px = x + pos.getX(i),
          pz = z + pos.getZ(i)
        pos.setXYZ(i, px, height(px, pz) + pos.getY(i) + 0.016 + 0.013 * Math.min(j, 3), pz)
      }
      g.computeVertexNormals()
    }
  }
  const pot = [50.92, height(50.92, 46.81) + 0.242, 46.81]
  const first = m.shapes.length
  pitcher(m, 0, 0, 0, 1.19, 0x7eacae)
  placeParts(m, first, pot, [1.44, -2.33, 0])
  put(m)

  const dieModel = carving(w, 'Прыгающая кость')
  die(dieModel, [0, 0, 0], 0.36)
  const landing = [45.19, height(45.19, 44.41) + 0.198, 44.41]
  const tossed = put(dieModel, landing, 0.78)
  resonator(w, 'dice', tossed, [0, 0, 0])
  w.animate.push((t) => {
    const phase = (t + 10.8 - 3.4) % 10.8
    const fall = phase > 9.84 ? (phase - 9.84) / 0.96 : 0
    const height = phase < 0.42 ? 0.12 * sin((PI * phase) / 0.42) : 1.26 * sin(fall * PI)
    tossed.position.y = landing[1] + height
    tossed.rotation.set(PI * 2 * fall, 0.78 + 0.32 * height, -PI * 2 * fall)
  })
}

export function music(scene) {
  const { view } = scene
  strings(scene)
  hurdy(scene)
  percussion(scene)
  choir(scene)
  gamblers(scene)
  hunt(scene)
  shield(scene)
  stakes(scene)
  view('music', 'Музыкальный ад', [48.58, 7.34, 35.38], [45.19, 6.52, 17.63])
  view('choir', 'Хор осуждённых', [47.08, 5.26, 28.56], [46.12, 3.05, 20.91])
  view('wheel', 'На колёсной лире', [54.54, 13.11, 25.13], [51.53, 12.4, 20.14])
  view('dice', 'Игральные кости', [45.11, 9.06, 53.39], [46.24, 3.07, 40.78])
  view('hunt', 'Рог зайца', [55.33, 4.79, 40.56], [53.08, 4.21, 32.17])
}
