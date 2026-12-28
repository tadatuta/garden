import { CatmullRomCurve3, Group, Vector3 } from 'three'
import { Model } from '../art.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'
import { X, Z, base } from '../map.js'
import { actorAt, study } from '../acting.js'
import { pulse } from '../rig.js'
import { clamp, color } from '../../paint.js'
import { cuts } from '../../foley.js'

const u = 855,
  v = 877,
  scale = 0.045,
  offset = [1.92, 4.39, 1.88],
  feet = [
    {
      contact: [4, -13.6, 6.5],
      hock: [14.1, -4.1, 10.1],
      hip: [-0.5, -3.4, 6.1],
    },
    {
      contact: [7.3, -12.8, -10.4],
      hock: [17.2, -3.9, -8.2],
      hip: [2.1, -2.8, -5.2],
    },
  ],
  period = (6 * Math.PI) / 0.93,
  callAt = 5.45,
  callRate = 0.92,
  skullRoot = [-22, 7, 0],
  // Carry over the berry centre in the first frame of the original scene.
  berryBind = new Vector3(-20.6, -7.61, 0)
    .applyAxisAngle(new Vector3(0, 0, 1), 0.26)
    .add(new Vector3(-18, 10, 0)),
  halfTurn = Math.PI,
  tau = 2 * halfTurn,
  smooth = (x, a, b) => {
    const t = clamp((x - a) / (b - a))
    return t * t * (3 - 2 * t)
  },
  wave = (x, y, z) => 0.045 * Math.cos(x * 13 + y * 7 - z * 9) + 0.033 * Math.sin(4.8 * x + 5.6 * z)

function origin() {
  return new Vector3(X(u) + offset[0], base(u, v) + offset[1], Z(v) + offset[2])
}

// Underside of the load-bearing pads, before the toes curve over the rim.
export function blueDuckFeet() {
  const root = origin()
  return feet.map(({ contact }) => new Vector3(...contact).multiplyScalar(scale).add(root).toArray())
}

function part(m, parent, position = [0, 0, 0]) {
  const mesh = m.place()
  parent.add(mesh)
  mesh.position.fromArray(position)
  return mesh
}

function landmark(parent, name, position = [0, 0, 0]) {
  const group = new Group()
  group.name = name
  group.position.fromArray(position)
  parent.add(group)
  return group
}

// Interpolated loft. The two radii are measured in the directions used by section.
function loft(m, profile, section, dye, sides, steps = 3) {
  const outline = new CatmullRomCurve3(profile.map(([x, y, z]) => new Vector3(x, y, z)))
  const widths = new CatmullRomCurve3(profile.map(([, , , a, b]) => new Vector3(a, b, 0)))
  const rows = steps * (profile.length - 1) + 1
  return rings(
    m,
    rows,
    sides,
    (j, angle) => {
      const t = j / (rows - 1),
        p = outline.getPoint(t),
        r = widths.getPoint(t)
      return section(p, Math.max(0, r.x), Math.max(0, r.y), angle)
    },
    dye
  )
}

function feather(m, from, to, width, depth, camber, dye, lite, lift = 0) {
  const sections = lite ? 8 : 12,
    sides = lite ? 6 : 10,
    [x, y, z] = from,
    dx = to[0] - x,
    dy = to[1] - y,
    dz = to[2] - z
  return sweep(
    m,
    Array.from({ length: sections }, (_, i) => {
      const t = i / (sections - 1),
        bend = Math.sin(halfTurn * t),
        vane = (0.71 + 0.47 * t) * bend ** 0.56 * (1 - 0.17 * t)
      return [
        x + dx * t,
        y + dy * t + camber * bend,
        z + dz * t + lift * bend,
        width * vane,
        depth * vane,
      ]
    }),
    (x, y, z, i) => {
      const t = Math.floor(i / sides) / (sections - 1),
        vane = Math.sin((tau * (i % sides)) / sides),
        shaft = 0.11 * (1 - Math.abs(vane)) ** 7 * Math.sin(halfTurn * t) ** 2,
        grain = wave(x, y, z) * 0.58 + 0.025 * Math.sin(119 * t + 9 * vane)
      return dye(x, y, z, t, vane).multiplyScalar(1 + grain + shaft)
    },
    sides
  )
}

function plumage(m, skin, rows, dye, lite) {
  const top = surfaceSampler(skin, -16, 18)
  for (const s of [-1, 1])
    for (const [height, from, to, step, length, width, row] of rows)
      for (let x = from; x <= to; x += step) {
        const phase = Math.sin(x * 2.91 + row * 2.17),
          y = height + 0.32 * phase + 0.015 * (x - from),
          half = width * (1 + 0.09 * phase),
          side = top(x, y, -99)
        if (side < 2 || top(x, y - length, -99) < 1 || top(x - half, y, -99) < 1) continue
        const sections = lite ? 6 : 8,
          sides = lite ? 6 : 10
        rings(
          m,
          sections,
          sides,
          (j, a) => {
            const t = j / (sections - 1),
              round = Math.sin(halfTurn * t),
              spread = half * round ** 0.67 * (0.76 + 0.33 * t),
              px = x + spread * Math.cos(a) + 0.17 * t,
              py = y - t * length - 0.36 * round * Math.cos(a) ** 2,
              z = top(px, py, side - 0.6)
            return [px, py, s * (z + round * (0.34 + s * 0.31 * Math.sin(a)) - 0.13)]
          },
          (x, y, z, i) => {
            const t = Math.floor(i / sides) / (sections - 1),
              lip = smooth(t, 0.49, 0.89) * (1 - smooth(t, 0.94, 1))
            return dye(x, y, z).lerp(color(0xa8a58a), lip * (0.47 + 0.15 * phase))
          }
        )
      }
}

function trunk(m, lite) {
  const breast = color(0x8f9586),
    umber = color(0x4b4641),
    back = color(0x353a2c),
    flanks = (x, y, z) =>
      breast
        .clone()
        .lerp(umber, smooth(x, -25, 4) * 0.37 + smooth(y, -0.5, 11.8) * 0.36)
        .lerp(back, smooth(y + 0.08 * x, 5.8, 14.5) * 0.73)
        .multiplyScalar(1 + wave(x, y, z) + 0.03 * Math.cos(8.2 * x + 5.6 * y) * Math.sin(3.4 * y))
  const core = loft(
    m,
    [
      [-34.4, -9.7, 0, 0, 0],
      [-32.8, -6.8, 0, 4.1, 6.3],
      [-28.8, -3.6, 0, 9.8, 10.1],
      [-23, -2, 0, 12.8, 13.1],
      [-14.4, -0.9, 0, 14.4, 15],
      [-4.6, 0.5, 0, 14.2, 15.7],
      [6.5, 1.4, 0, 11.8, 13.8],
      [15.5, 2.2, 0, 8.2, 10.3],
      [24.3, 2.4, 0, 4.7, 6.5],
      [30.7, 2.8, 0, 0, 0],
    ],
    (p, r, d, a) => [p.x, p.y - r * Math.sin(a), d * Math.cos(a)],
    flanks,
    lite ? 22 : 38
  )
  m.wash(core, [854, 826, 74, 35], 0.18)
  const rows = Array.from({ length: lite ? 6 : 8 }, (_, row) => [
    8.4 - row * (lite ? 3.5 : 2.56),
    -31.9 + (row % 2) * 1.2,
    row < 4 ? -11.5 : -7.9,
    lite ? 3.75 : 2.72,
    lite ? 4.3 : 3.8,
    lite ? 1.96 : 1.51,
    row,
  ])
  plumage(m, core, rows, flanks, lite)
}

function foldedWing(m, s, lite) {
  const charcoal = color(0x20221b),
    soot = color(0x3a3d32),
    olive = color(0x697346),
    chalk = color(0xe1ddc1),
    ash = color(0x59635a),
    rust = color(0x846045)
  const shoulder = loft(
    m,
    [
      [-21.5, 6.7, s * 8.2, 0, 0],
      [-16, 7.4, s * 10.6, 6.7, 4.6],
      [-8, 7.1, s * 11.5, 7.8, 5.3],
      [0, 6.3, s * 10.7, 7.4, 5.3],
      [11.7, 4.7, s * 9, 5.7, 4.7],
      [24.8, 3.9, s * 5.7, 2.9, 4.1],
      [32, 3.7, s * 3.9, 0, 0],
    ],
    (p, a, b, t) => [p.x, p.y - a * Math.sin(t), p.z + b * Math.cos(t)],
    (x, y, z) =>
      ash
        .clone()
        .lerp(rust, (1 - smooth(Math.abs(x + 4.7), 3, 20)) * (1 - smooth(y, 7.2, 13)) * 0.67)
        .lerp(soot, smooth(y + 0.18 * x, 3.7, 12.2) * 0.94)
        .multiplyScalar(1 + wave(x, y, z)),
    lite ? 18 : 29
  )
  if (s === 1) m.wash(shoulder, [874, 828, 41, 19], 0.23)
  // The painted light bar runs across the distal flight feathers.
  const remiges = lite ? 7 : 10
  for (let j = 0; j < remiges; j++) {
    const f = j / (remiges - 1)
    feather(
      m,
      [0.1 + 10.8 * f, 2.2 + 9.3 * f, s * (12.7 - 6.1 * f)],
      [41.4 + 6.4 * f, 2.4 + 3.6 * f, s * (4.4 + 0.41 * Math.sin(halfTurn * f))],
      2.4 - 0.52 * f,
      0.61,
      1.25 * f - 0.49,
      (x, y, z, t, vane) => {
        const band = x - y * 0.86 + 0.51 * Math.sin(11 * f) + 0.38 * vane
        return charcoal
          .clone()
          .lerp(soot, 0.41 * f + 0.13 * vane)
          .lerp(chalk, smooth(band, 17.6, 18.25) * (1 - smooth(band, 27.1, 27.8)) * 0.96)
      },
      lite
    )
  }
  const wingSurface = surfaceSampler(s < 0 ? shoulder.clone().scale(1, 1, -1) : shoulder, -6, 16)
  const laid = (x, y, z, extra) => [x, y, s * (wingSurface(x, y, z) + extra)]
  const secondaries = lite ? 6 : 8
  for (let j = 0; j < secondaries; j++) {
    const f = j / (secondaries - 1)
    feather(
      m,
      laid(-11.9 + 7.6 * f, 0.95 + 9.9 * f, 12.5, -0.42),
      laid(18.2 + 7.0 * f, -4.8 + 12.3 * f, 8.9, 0.65),
      3.02 - 0.68 * f,
      0.91,
      -0.58 + 0.31 * f,
      (x, y, z, t, v) =>
        ash
          .clone()
          .lerp(soot, smooth(f, 0.18, 0.86) * 0.83)
          .lerp(olive, smooth(f, 0.45, 0.68) * (1 - smooth(t, 0.75, 1)) * 0.66)
          .lerp(chalk, (1 - smooth(f, 0.21, 0.55)) * (0.14 * smooth(t, 0.7, 0.99) + 0.16 * v ** 6)),
      lite,
      1.72 * s
    )
  }
  for (let row = 0; row < 3; row++) {
    const count = lite ? 4 : 6
    for (let j = 0; j < count; j++) {
      const f = j / (count - 1),
        x = -16 + 6.75 * row + 1.5 * f,
        y = 0.7 + 9.9 * f + 0.28 * row,
        z = 13.5 + 2.07 * Math.sin(halfTurn * f) - 0.85 * row
      feather(
        m,
        laid(x, y + 1.23, z - 0.9, -0.31),
        laid(x + 10.4 - row * 0.43, y - 2.15, z + 0.09, 0.26),
        1.92,
        0.76,
        0.34,
        (x, y, z, t, v) =>
          ash
            .clone()
            .lerp(rust, (0.72 - 0.15 * row) * smooth(f, 0.17, 0.59) * (1 - smooth(f, 0.7, 1)))
            .lerp(soot, smooth(f, 0.64, 1) * 0.75)
            .lerp(chalk, 0.25 * smooth(t, 0.59, 0.95) * (0.43 + 0.57 * v ** 2)),
        lite,
        (0.76 + 0.26 * row) * s
      )
    }
  }
}

function tail(m, lite) {
  const grey = color(0x3d4037),
    dark = color(0x262822)
  for (let j = -3; j <= 3; j++) {
    const f = Math.abs(j) / 3
    feather(
      m,
      [19.2, 1.6, j * 0.78],
      [47.8 - f * 4.3, 2.1 - 2.4 * f, j * 2.05],
      1.42 + f * 0.25,
      0.68,
      0.45,
      (x, y, z, t, v) => grey.clone().lerp(dark, 0.75 * smooth(t, 0.16, 0.89) + 0.19 * v ** 2),
      lite
    )
  }
}

function leg(m, { contact, hip, hock }, index, lite) {
  const ochre = color(0xae8544),
    brown = color(0x72522e),
    pad = color(0x805a30),
    horn = (x, y, z) => ochre.clone().lerp(brown, 0.23 + wave(x, y, z) * 1.76)
  const ankle = [contact[0] + 1.65, contact[1] + 1.23, contact[2]],
    tarsus = [ankle, [ankle[0] + 2.6, ankle[1] + 2.29, ankle[2] + (index ? 0.51 : 0.69)], hock]
  m.curl(
    [hip, [(hip[0] + hock[0]) * 0.5, -5.6, (hip[2] + hock[2]) * 0.5], hock],
    [2.1, 1.69, 1.02],
    horn,
    13
  )
  m.curl(tarsus, [0.87, 0.78, 1.01], horn, 19, 12)
  const scales = lite ? 5 : 9
  for (let i = 1; i <= scales; i++) {
    const f = i / (scales + 1),
      x = ankle[0] + (hock[0] - ankle[0]) * f,
      y = ankle[1] + (hock[1] - ankle[1]) * f,
      z = ankle[2] + (hock[2] - ankle[2]) * f
    m.oval([x - 0.18, y + 0.27, z + (index ? -0.44 : 0.55)], [0.64, 0.3, 0.43], horn, [0, 0, -0.78], 8)
  }

  const [x, y, z] = contact
  m.oval([x, y + 0.68, z], [2.04, 0.68, 1.62], horn, [0, 0.11, 0], 16)
  const toe = (digit, t) => {
    const len = digit === 0 ? 5.7 : 4.54 - 0.45 * digit
    return [x + 0.85 - len * t, y + 0.71 - 0.91 * t ** 2, z + (0.8 + 1.81 * t) * digit]
  }
  for (let digit = -1; digit <= 1; digit++) {
    const joint = [toe(digit, 0), toe(digit, 0.42), toe(digit, 0.77), toe(digit, 1)]
    m.curl(joint, [0.69, 0.6, 0.49, 0.29], horn, 16, 9)
    const end = joint[3]
    m.curl([joint[2], end, [end[0] - 0.57, end[1] - 0.37, end[2]]], [0.24, 0.31, 0.023], 0x53442b, 9, 7)
  }
  for (const side of [-1, 1])
    rings(
      m,
      lite ? 7 : 11,
      8,
      (j, a) => {
        const t = j / (lite ? 6 : 10),
          right = (0.5 + 0.5 * Math.cos(a)) * (1 - 0.57 * t ** 3),
          [ax, ay, az] = toe(0, 0.19 + 0.64 * t),
          [bx, by, bz] = toe(side, 0.12 + 0.72 * t)
        return [
          ax + (bx - ax) * right,
          ay + (by - ay) * right - 0.15 * Math.sin(halfTurn * right) + 0.24 * side * Math.sin(a),
          az + (bz - az) * right,
        ]
      },
      (x, y, z) => pad.clone().lerp(ochre, 0.42 + 2.1 * wave(x, y, z))
    )
  // The small hind toe can hook the inner face of the fruit.
  m.curl(
    [
      [x + 1, y + 0.82, z],
      [x + 2.43, y + 0.31, z - 0.51],
      [x + 2.87, y - 0.28, z - 1.13],
    ],
    [0.53, 0.43, 0.12],
    horn,
    12,
    8
  )
}

function neck(m, lite) {
  const grey = color(0x797e6b),
    buff = color(0x9f926e),
    scalp = color(0x26291e),
    stain = color(0x615f46)
  const contour = (x, y, z) => {
    const cheek = (1 - smooth(Math.abs(x + 26), 2.5, 8)) * (1 - smooth(y, 10.7, 16.9))
    return grey
      .clone()
      .lerp(buff, 0.55 * cheek)
      .lerp(stain, 0.36 * (1 - smooth(x, -27, -17)) * (1 - smooth(y, 6, 14)))
      .lerp(scalp, 0.98 * smooth(y + 0.2 * (x + 23), 10.3, 17.25))
      .multiplyScalar(1 + wave(x, y, z))
  }
  const skin = loft(
    m,
    [
      [-22, -11, 0, 0, 0],
      [-22.8, -8, 0, 8.5, 8.7],
      [-23.1, -2.7, 0, 9.5, 9.65],
      [-23.1, 2.4, 0, 8.2, 8.8],
      [-23, 6.2, 0, 7.8, 7.75],
      [-22.9, 9.6, 0, 8.4, 7.95],
      [-22.3, 13.2, 0, 8.06, 8.22],
      [-21.6, 16.5, 0, 6.1, 6.91],
      [-21.1, 18.65, 0, 3.7, 4.75],
      [-21, 19.46, 0, 0, 0],
    ],
    (p, a, b, t) => [p.x + a * Math.sin(t), p.y, b * Math.cos(t)],
    contour,
    lite ? 26 : 43,
    4
  )
  m.wash(skin, [856, 822, 23, 30], 0.21)
  const rows = [
    [10.8, -29.2, -26.7, 2.35, 2.15, 1.0, 0],
    [8.6, -29.5, -25.9, 2.2, 2.15, 1.1, 1],
    [6.7, -29.7, -23.5, 2.15, 2.62, 1.34, 2],
    [4.5, -30.1, -22.1, 2.06, 2.72, 1.18, 3],
    [2.2, -31.1, -21.9, 2.55, 2.91, 1.44, 4],
    [0, -31.3, -23.4, 2.52, 2.85, 1.33, 5],
    [-2.3, -31.9, -23.4, 2.91, 3.12, 1.34, 6],
  ]
  plumage(m, skin, rows, contour, lite)
  return surfaceSampler(skin, 10, 15)
}

function bendNeck(mesh, skull) {
  const { position, normal } = mesh.geometry.attributes,
    rest = position.clone(),
    normals = normal.clone(),
    weights = Array.from({ length: rest.count }, (_, i) => smooth(rest.getY(i), -3.3, 6.55)),
    joint = new Vector3(...skullRoot),
    p = new Vector3(),
    q = new Vector3()
  mesh.geometry.computeBoundingSphere()
  mesh.geometry.boundingSphere.radius += 3
  return () => {
    const rotation = skull.quaternion
    for (let i = 0; i < rest.count; i++) {
      const w = weights[i]
      if (!w) continue
      p.fromBufferAttribute(rest, i)
      q.copy(p).sub(joint).applyQuaternion(rotation).add(skull.position)
      p.lerp(q, w)
      position.setXYZ(i, p.x, p.y, p.z)
      p.fromBufferAttribute(normals, i)
      q.copy(p).applyQuaternion(rotation)
      p.lerp(q, w).normalize()
      normal.setXYZ(i, p.x, p.y, p.z)
    }
    position.needsUpdate = true
    normal.needsUpdate = true
  }
}

function eye(w, skull, s, surface) {
  const x = -24.8,
    y = 13.17,
    z = surface(x, y, 7.58) - 0.37,
    orbit = landmark(skull, s === 1 ? 'Ближняя глазница утки' : 'Дальняя глазница утки', [
      x - skullRoot[0],
      y - skullRoot[1],
      s * z,
    ]),
    lite = w.cpu,
    socket = new Model(w, u, v, 'Край глазницы утки'),
    globe = new Model(w, u, v, 'Радужка и зрачок утки')
  orbit.rotation.set(-0.1, s === 1 ? -0.29 : halfTurn + 0.29, -s * 0.14)
  socket.oval([0, 0.045, -0.14], [1.69, 1.51, 1.08], (x, y, z) =>
    color(0x6a6350).lerp(color(0x3d382a), smooth(z, 0.2, 0.9) * 0.8 + wave(x, y, z))
  )
  part(socket, orbit)

  if (lite) {
    globe.oval([0, 0, 0], [1.27, 1.2, 1.01], 0x534027, [], 20)
    globe.oval([-0.095 * s, 0.02, 0.44], [0.95, 0.91, 0.6], 0x100e0b, [], 20)
    globe.oval([-0.38 * s, 0.5, 0.83], [0.16, 0.13, 0.13], 0xe2dac6, [], 9)
  } else
    globe.oval(
      [0, 0, 0],
      [1.35, 1.26, 1.09],
      (x, y, z) => {
        const r = Math.hypot(x + 0.16 * s, (y - 0.05) * 1.08),
          gleam = 1 - smooth(Math.hypot(x + 0.42 * s, y - 0.43), 0.085, 0.18)
        return color(0x130f0b)
          .lerp(color(0x775636), smooth(r, 0.83, 1.2) * smooth(z, 0.09, 0.64))
          .lerp(color(0x3e3322), 0.6 * smooth(r, 1.23, 1.41))
          .lerp(color(0xe6dfc9), gleam * smooth(z, 0.62, 0.84))
      },
      [],
      42
    )
  const pupil = part(globe, orbit)
  const lids = [false, true].map((upper) => {
    const model = new Model(w, u, v, upper ? 'Верхнее веко утки' : 'Нижнее веко утки'),
      rows = lite ? 6 : 9,
      sides = lite ? 18 : 32,
      points = new Float32Array(rows * sides * 3)
    function surface(blink) {
      const open = upper ? 0.7 : -0.76,
        rim = open + (-0.14 - open) * blink
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < sides; i++) {
          const a = (tau * i) / sides,
            k = j / (rows - 1),
            corner = 0.09 * Math.cos(a) * (1 - blink),
            lo = upper ? rim + corner : -halfTurn * 0.5,
            hi = upper ? halfTurn * 0.5 : rim + corner,
            t = lo + (hi - lo) * k,
            radius = Math.cos(t),
            index = 3 * (j * sides + i)
          points[index] = 1.41 * radius * Math.cos(a)
          points[index + 1] = 1.35 * Math.sin(t)
          points[index + 2] = -1.18 * radius * Math.sin(a)
        }
    }
    surface(0)
    rings(
      model,
      rows,
      sides,
      (j, a) => {
        const at = 3 * (j * sides + Math.round((a / tau) * sides))
        return [points[at], points[at + 1], points[at + 2]]
      },
      (x, y, z, i) => {
        const row = Math.floor(i / sides),
          distance = upper ? row : rows - 1 - row,
          cap = upper ? 0x676451 : 0x8c8165
        return color(cap).lerp(color(0x42382a), distance === 0 ? 0.69 : 0.1 + wave(x, y, z))
      }
    )
    const lid = part(model, orbit)
    return (blink) => {
      surface(blink)
      lid.geometry.attributes.position.array.set(points)
      lid.geometry.attributes.position.needsUpdate = true
      lid.geometry.computeVertexNormals()
    }
  })
  let closed = 0
  return (blink, look) => {
    pupil.rotation.y = s * look * 0.52
    if (blink === closed) return
    closed = blink
    for (const cover of lids) cover(blink)
  }
}

function bill(w, skull) {
  const angle = 0.64,
    start = new Vector3(-5.8, -2.1, 0),
    axis = new Vector3(0, 0, 1),
    frame = landmark(skull, 'Шарнир клюва утки', start.toArray()),
    p = berryBind
      .clone()
      .sub(new Vector3(...skullRoot))
      .sub(start)
      .applyAxisAngle(axis, -angle),
    radius = 1.98,
    upperSlope = -0.083,
    lowerSlope = 0.46,
    upperInset = radius * Math.hypot(1, upperSlope),
    lowerInset = radius * Math.hypot(1, lowerSlope),
    upperB = p.y + upperInset - upperSlope * p.x,
    lowerB = p.y - lowerInset - lowerSlope * p.x,
    upperLip = (x) => upperSlope * x + upperB,
    lowerLip = (x) => lowerSlope * x + lowerB,
    bridge = color(0x3f3a2b),
    horn = color(0xb98f42),
    rim = color(0xb6a36b),
    dark = color(0x57462c),
    peak = (x) => 0.65 + 3.05 * (1 - smooth(-x, 1.3, 10.8))
  frame.rotation.z = angle

  const jaws = [true, false].map((upper) => {
    const model = new Model(w, u, v, upper ? 'Верхняя створка клюва утки' : 'Нижняя створка клюва утки'),
      rows = w.cpu ? 18 : 29,
      sides = w.cpu ? 16 : 27,
      wide = upper ? 4.35 : 3.32,
      span = upper ? 13.22 : 12.86,
      section = (x, a) => {
        const t = -x / span,
          taper = smooth(t, 0, 0.17) ** 0.65 * (1 - smooth(t, 0.8, 1)) ** 0.47,
          w = wide * taper * (1 - 0.43 * t + 0.2 * smooth(t, 0.56, 0.77)),
          face = Math.sin(a),
          lip = upper
            ? upperLip(x) + 0.62 * (1 - smooth(-x, 0, 7))
            : Math.min(lowerLip(x), upperLip(x) - 0.33),
          relief = upper
            ? peak(x) * (0.42 + 0.58 * face) * taper
            : -(0.61 + 0.63 * (1 - t)) * (0.42 - 0.58 * face) * taper,
          floor = upper ? Math.max(0, relief) : Math.min(0, relief)
        return [x, lip + floor, w * Math.cos(a)]
      }
    rings(
      model,
      rows,
      sides,
      (j, a) => section((-span * j) / (rows - 1), a),
      (x, y, z) => {
        const visible = (y - (upper ? upperLip(x) : lowerLip(x))) / peak(x),
          tip = smooth(-x, 4.7, 12.8),
          bronze = upper ? 0.4 * tip + 0.68 * (1 - smooth(visible, 0.16, 0.67)) : 0.27 * tip
        return (upper ? bridge : dark)
          .clone()
          .lerp(horn, clamp(bronze) * 0.87)
          .lerp(rim, 0.39 * (1 - smooth(Math.abs(visible), 0, 0.21)))
          .multiplyScalar(1 + 0.66 * wave(x, y, z))
      }
    )
    for (const s of [-1, 1]) {
      if (upper) {
        const nostril = section(-4.31, s === 1 ? 0.72 : halfTurn - 0.72)
        nostril[1] += 0.052
        nostril[2] += s * 0.035
        model.oval(nostril, [0.77, 0.115, 0.38], 0x2a2b1e, [-s * 0.61, -s * 0.08, 0.02], 13)
      }
      const count = w.cpu ? 6 : 10
      for (let i = 0; i < count; i++) {
        const x = -2.6 - (6.71 * i) / (count - 1),
          [a, y, z] = section(x, s === 1 ? 0 : halfTurn)
        model.oval([a, y + (upper ? -0.019 : 0.032), z], [0.18, 0.27, 0.094], 0x9b8859, [0, 0, -0.15], 8)
      }
    }
    return part(model, frame)
  })
  const fruit = new Model(w, u, v, 'Ягода между створками клюва')
  fruit.oval(
    [0, 0, 0],
    [radius, radius, radius],
    (x, y, z) => {
      const goldLight = 0.29 + 0.32 * smooth(y + 0.54 * z - 0.28 * x, -1.45, 1.24) + wave(x, y, z)
      const falloff = Math.hypot(x + 0.56, y - 0.88, z - 1.51)
      return color(0x81240e)
        .lerp(color(0xdf6636), goldLight)
        .lerp(color(0xe09a66), 0.58 * (1 - smooth(falloff, 0.02, 0.45)))
    },
    [],
    w.cpu ? 17 : 26
  )
  const berry = part(fruit, frame, p.toArray()),
    contacts = [
      landmark(jaws[0], 'Контакт ягоды с верхней створкой'),
      landmark(jaws[1], 'Контакт ягоды с нижней створкой'),
    ]
  return {
    berry,
    close(grip) {
      const c = Math.cos(grip),
        s = Math.sin(grip),
        lowerNormalX = -lowerSlope * c - s,
        lowerNormalY = c - lowerSlope * s,
        // Intersect the two lip planes offset one berry radius into the gape.
        x =
          (lowerB + lowerInset - lowerNormalY * (upperB - upperInset)) /
          (lowerNormalX + lowerNormalY * upperSlope),
        y = upperLip(x) - upperInset
      berry.position.set(x, y, 0)
      jaws[1].rotation.z = grip
      contacts[0].position.set(
        x - (radius * upperSlope) / Math.hypot(1, upperSlope),
        y + radius / Math.hypot(1, upperSlope),
        0
      )
      contacts[1].position
        .set(
          x - (radius * lowerNormalX) / Math.hypot(1, lowerSlope),
          y - (radius * lowerNormalY) / Math.hypot(1, lowerSlope),
          0
        )
        .applyAxisAngle(axis, -grip)
    },
  }
}

export default function (w) {
  const lite = w.cpu,
    model = new Model(w, u, v, 'Пёстрая утка на синем плоде')
  trunk(model, lite)
  for (const [i, foot] of feet.entries()) leg(model, foot, i, lite)
  const bird = model.place(scale)
  bird.position.copy(origin())
  for (const [i, { contact }] of feet.entries())
    landmark(bird, i === 0 ? 'Опора ближней лапы утки' : 'Опора дальней лапы утки', contact)

  const tailBase = [21.1, 2.7, 0],
    rump = new Model(w, u, v, 'Рулевые перья утки')
  tail(rump, lite)
  for (const g of rump.shapes) g.translate(-tailBase[0], -tailBase[1], -tailBase[2])
  const tailMesh = part(rump, bird, tailBase)
  const wings = [-1, 1].map((s) => {
    const model = new Model(w, u, v, s === 1 ? 'Ближнее крыло утки' : 'Дальнее крыло утки'),
      joint = [-14.5, 7.1, s * 9.3]
    foldedWing(model, s, lite)
    for (const g of model.shapes) g.translate(-joint[0], -joint[1], -joint[2])
    return part(model, bird, joint)
  })
  const throat = new Model(w, u, v, 'Шея и голова утки'),
    surface = neck(throat, lite),
    skull = landmark(bird, 'Движение головы утки', skullRoot),
    deform = bendNeck(part(throat, bird), skull),
    blink = [-1, 1].map((s) => eye(w, skull, s, surface)),
    grip = bill(w, skull)
  skull.userData.foley = {
    profile: ['mallard', 8, 0.067, period, callRate],
    point: [-7.35, -3.35, 0],
    cue: [period, callAt],
  }

  const ear = new Vector3(),
    watcher = new Vector3(),
    watch = (t, start, full, release, end) => pulse(t % period, start, full, release, end)
  function pose(t, visitor) {
    const time = t % period,
      dip = pulse(time, 3.94, 5.02, 5.69, 7.83),
      swallow = pulse(time, 8.85, 9.2, 9.36, 10.05),
      shake = pulse(time, 11.07, 11.87, 12.76, 14.08),
      glance = pulse(time, 14.2, 15.12, 16.92, 18.85),
      breath = Math.sin((tau * 8 * time) / period) * Math.sin((halfTurn * time) / period) ** 2,
      sample = (time - callAt) * callRate * 20,
      index = Math.floor(sample),
      env = cuts.mallard[2],
      call = (env[index] || 0) + (sample - index) * ((env[index + 1] || 0) - (env[index] || 0))

    ear.copy(bird.position).addScaledVector(skull.position, scale)
    let attention = 0.13
    if (visitor) {
      watcher.copy(visitor).sub(ear)
      if (watcher.lengthSq() < 128)
        attention = 0.32 * Math.max(-1, Math.min(1, Math.atan2(watcher.z, -watcher.x) * 0.62))
    }
    const look = attention * glance,
      bob = 0.025 * breath
    skull.position.set(
      skullRoot[0] - 0.6 * dip,
      skullRoot[1] + 0.45 * swallow + 0.18 * breath - 0.28 * dip,
      0.38 * look
    )
    skull.rotation.set(
      0.041 * dip + 0.075 * look,
      look - 0.055 * dip,
      0.112 * dip - 0.082 * swallow + bob
    )
    deform()
    grip.close(0.017 * dip + 0.039 * call + 0.021 * swallow)
    wings[0].rotation.set(-0.022 * breath - 0.039 * shake, 0.017 * shake, 0.015 * dip)
    wings[1].rotation.set(0.024 * breath + 0.059 * shake, -0.021 * shake, 0.012 * dip)
    tailMesh.rotation.y = 0.025 * shake - 0.026 * look
    tailMesh.rotation.z = -0.043 * dip + 0.033 * swallow + bob
    for (const [s, lid] of blink.entries()) {
      const second = 0.017 * s
      const blinkAt = (at) => pulse(time, at + second, at + 0.071, at + 0.11, at + 0.237 + second)
      lid(
        Math.max(blinkAt(2.61), blinkAt(5.07), blinkAt(9.12), 0.79 * blinkAt(9.41), blinkAt(16.58)),
        look
      )
    }
  }
  pose(0)
  w.animate.push(pose)

  const berryPoint = new Vector3()
  const berryWorld = () => grip.berry.getWorldPosition(berryPoint)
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
