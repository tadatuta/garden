import * as T from 'three'
import { Model, Study } from './art.js'
import { pulse } from './rig.js'
import { clamp, color, randomSeed } from '../paint.js'

const scale = 0.05
// The painting places the cherries above the fork. Keep the two
// supporting heads just below the owl's lower plumage.
export const forkHeight = 3.57
const station = 86
const study = (w, name) => new Study(w, 1268, 745, name, 1276, 771)
const model = (w, name) => new Model(w, 1268, 745, name)

function plumage(shadow, light, crown = false) {
  const dark = color(shadow),
    pale = color(light),
    dye = dark.clone()
  return (x, y, z) => {
    const grain = 0.12 * Math.sin(0.69 * x + 0.13 * y) * Math.sin(0.64 * z - 0.52 * y)
    const bars = 0.09 * Math.sin(0.83 * y + 0.33 * x + 0.57 * Math.sin(0.65 * z))
    const wash = crown ? 0.18 + 0.013 * (146 - y) : 0.22 + 0.033 * Math.max(z, 0) - 0.014 * Math.abs(x)
    return dye.copy(dark).lerp(pale, clamp(wash + grain + bars, 0.05, 0.95))
  }
}

function chestSpots(g) {
  const rng = randomSeed(1274657)
  const marks = Array.from({ length: 53 }, () => [
    rng(-17, 17),
    rng(96, 130),
    rng(0.63, 1.21),
    rng(1.15, 2.45),
  ])
  const { position, normal, color: pigment } = g.attributes
  const pale = color(0xbdb5a1),
    dye = pale.clone()
  for (let i = 0; i < position.count; i++) {
    const facing = clamp(1.6 * normal.getZ(i) - 0.44)
    if (facing === 0) continue
    const x = position.getX(i),
      y = position.getY(i)
    let fleck = 0
    for (const [mx, my, width, length] of marks) {
      const dx = (x - mx - (y - my) * 0.19) / width,
        dy = (y - my) / length
      fleck = Math.max(fleck, clamp(1 - dx * dx - dy * dy))
    }
    dye.fromBufferAttribute(pigment, i).lerp(pale, 0.78 * fleck * facing)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
}

function hinge(w, mesh, x, y, z) {
  const pivot = new T.Vector3(x, y, z)
  mesh.geometry.translate(-x, -y, -z)
  mesh.position.addScaledVector(pivot, scale)
  mesh.position.y += forkHeight - station * scale
  const form = w.forms?.at(-1)
  if (form?.mesh !== mesh) return
  for (const { centre } of form.solids) {
    centre[0] -= x
    centre[1] -= y
    centre[2] -= z
  }
}

function wing(w, side) {
  const feathers = study(w, 'Крыло совы')
  const dark = color(0x211d16),
    warm = color(0x514734),
    dye = dark.clone()
  const quill = (x, y, z) =>
    dye.copy(dark).lerp(warm, clamp(0.36 + 0.18 * Math.sin(y * 0.63 + z * 0.31) + 0.018 * z))
  const mantle = feathers.egg(1276 + side * 15, 654, -1.6, 5.7, 21.4, 12.9, quill, 0, 0.13, 43)
  const turn = (g) => {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const s = (117 - p.getY(i)) / 21.4
      p.setX(i, p.getX(i) - side * (2.8 * s ** 2 - 0.8 * s))
      p.setZ(i, p.getZ(i) - 7.3 * Math.max(0, s) ** 2)
    }
    g.computeVertexNormals()
  }
  turn(mantle)

  // Follow the shoulder down to the folded primaries. Each overlapping
  // vane curves inwards at the tip and carries a lighter central rachis.
  const count = w.cpu ? 7 : 10
  for (let j = 0; j < count; j++) {
    const a = (j / (count - 1) - 0.5) * 2.48
    const start = 637 + 3 * Math.cos(3 * a)
    const tip = 673.5 - 1.26 * Math.sin(a)
    const width = w.cpu ? 6 : 10,
      rows = w.cpu ? 9 : 16
    const g = new T.PlaneGeometry(1, 1, width, rows)
    const p = g.attributes.position
    for (let row = 0; row <= rows; row++) {
      const t = row / rows,
        y = T.MathUtils.lerp(start, tip, t),
        spread = Math.sin(Math.PI * t) ** 0.46,
        bend = a - 0.48 * t * t
      for (let i = 0; i <= width; i++) {
        const u = (2 * i) / width - 1
        const angle = bend - (side * u * 2.08 * (0.07 + 0.93 * spread)) / count
        const fan = Math.sqrt(clamp(1 - ((y - 654) / 21.4) ** 2))
        const lift = (0.097 + 0.057 * (1 - u * u)) * spread - 0.06
        const reach = fan + lift
        p.setXYZ(
          row * (width + 1) + i,
          side * (15 + 5.7 * reach * Math.cos(angle)),
          771 - y,
          -1.6 + 12.9 * reach * Math.sin(angle)
        )
      }
    }
    turn(g)
    feathers.ink(g, (x, y, z, i) => {
      const u = Math.abs((2 * (i % (width + 1))) / width - 1)
      const bar = Math.cos(0.94 * y - 1.6 * u + j * 0.41)
      return dye.copy(dark).lerp(warm, 0.29 + 0.13 * bar - 0.14 * u + (u === 0 ? 0.46 : 0))
    })
  }
  const mesh = feathers.place(scale)
  hinge(w, mesh, side * 14, 132, 0)
  mesh.userData.wing = side
  return mesh
}

// Each lid follows the eyeball's surface. The outer rows meet the surrounding
// disk, while the leading edges sweep towards a shared seam below the pupil.
function eyelid(w, eye, upper, radius) {
  const across = w.cpu ? 16 : 30,
    depth = w.cpu ? 4 : 7
  const g = new T.PlaneGeometry(1, 1, across, depth)
  if (upper) {
    const a = g.index.array
    for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]]
  }
  const lid = model(w, upper ? 'Верхнее веко совы' : 'Нижнее веко совы')
  const rim = color(0x221b12),
    tan = color(upper ? 0x655338 : 0x736043),
    dye = rim.clone()
  lid.ink(g, (x, y, z, i) => dye.copy(rim).lerp(tan, clamp(Math.floor(i / (across + 1)) / 2)))
  const mesh = lid.place()
  eye.add(mesh)
  mesh.position.set(0, 0, 0)
  mesh.geometry.boundingSphere = new T.Sphere(new T.Vector3(), radius + 0.19)
  const p = mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage),
    n = mesh.geometry.attributes.normal.setUsage(T.DynamicDrawUsage)
  const open = upper ? 1.01 : -1.12
  const fold = upper ? 1.82 : -1.89
  let previous
  const set = (amount) => {
    if (amount === previous) return
    previous = amount
    const margin = T.MathUtils.lerp(open, upper ? -0.224 : -0.197, amount)
    for (let j = 0; j <= depth; j++) {
      const row = j / depth
      for (let i = 0; i <= across; i++) {
        const a = ((i / across) * 2 - 1) * 1.568,
          b = T.MathUtils.lerp(margin + 0.08 * Math.sin(a) ** 2, fold, row),
          x = Math.sin(a),
          y = Math.cos(a) * Math.sin(b),
          z = Math.cos(a) * Math.cos(b),
          r = radius + 0.14 * Math.sin(Math.PI * row),
          k = j * (across + 1) + i
        p.setXYZ(k, r * x, r * y, r * z)
        n.setXYZ(k, x, y, z)
      }
    }
    p.needsUpdate = true
    n.needsUpdate = true
  }
  set(0)
  return set
}

function eyeAt(w, face, side) {
  const eye = model(w, 'Глаз совы')
  const radius = 2.59,
    pupil = color(0x100f0a),
    iris = color(0xe7d37e),
    rim = color(0x3b2d19),
    dye = pupil.clone()
  // Align the sphere's latitude rings with the iris so the thin gold
  // annulus stays round even on the lighter mesh.
  eye
    .oval(
      [0, 0, 0],
      [radius, radius, radius],
      (x, y, z) => {
        const r = Math.hypot(x, z) / radius
        if (y < 0) return rim
        return dye
          .copy(pupil)
          .lerp(iris, clamp((r - 0.52) * 18))
          .lerp(rim, clamp((r - 0.84) * 10))
      },
      [],
      w.cpu ? 45 : 51
    )
    .rotateX(Math.PI / 2)
  eye.oval([-0.36, 0.49, 2.5], [0.24, 0.21, 0.095], 0xfff6d1, [], 12)
  const mesh = eye.place()
  face.add(mesh)
  mesh.position.set(side * 5.23 + 0.19, 6.16 + side * 0.13, 18.11)
  const top = eyelid(w, mesh, true, radius + 0.215)
  const bottom = eyelid(w, mesh, false, radius + 0.185)
  return (amount) => {
    top(amount)
    bottom(amount)
  }
}

function head(w) {
  const sculpt = study(w, 'Голова совы')
  const crown = sculpt.oval(
    sculpt.p(1275.36, 633.4, 5),
    [14.1, 11.9, 13.8],
    plumage(0x211d13, 0x453a25, true),
    [],
    54
  )
  const p = crown.attributes.position
  for (let i = 0; i < p.count; i++) {
    const top = clamp((p.getY(i) - 139) / 11)
    p.setX(i, p.getX(i) * (1 + 0.18 * top))
  }
  crown.computeVertexNormals()

  // Short pale marks fan out above the bridge. Avoid the projected panel
  // eyes here: they would remain visible above the moving eyelids.
  const rng = randomSeed(1276633)
  for (let row = 0; row < 4; row++) {
    for (let i = -2 - row; i <= 2 + row; i++) {
      const x = 0.32 + i * (0.94 + row * 0.17) + rng(-0.17, 0.17),
        y = 140.47 + row * 1.14 + Math.abs(x) * 0.22 + rng(-0.19, 0.19)
      const dx = x / (1 + 0.18 * clamp((y - 139) / 11)) + 0.64
      const z = 4.94 + 13.8 * Math.sqrt(1 - (dx / 14.1) ** 2 - ((y - 137.6) / 11.9) ** 2)
      const tone = color(0xb8a478).multiplyScalar(rng(0.5, 1) * (1 - row * 0.17))
      sculpt.oval(
        [x, y, z],
        [rng(0.1, 0.17), rng(0.29, 0.49), 0.15],
        tone,
        [-Math.atan((y - 137.6) * 0.12), 0, -x * 0.052],
        8
      )
    }
  }
  const border = color(0x251e15),
    disc = color(0x968669),
    shade = color(0x19160e),
    dye = disc.clone()
  for (const side of [-1, 1]) {
    const x = 1276.22 + 5.93 * side
    sculpt.oval(
      sculpt.p(x, 634.14, 14.55),
      [7.27, 5.89, 4.87],
      (u, y, z) => {
        const dx = u - 5.23 * side - 0.19,
          dy = y - 137.16 - side * 0.13
        const socket = clamp((3.83 - Math.hypot(dx, dy)) * 1.38)
        const feather = 0.14 * Math.cos(17 * Math.atan2(dy, dx) + 0.28 * y)
        const outer = clamp(0.31 + (z - 16.9) * 0.26 + feather - 0.055 * dy)
        return dye.copy(border).lerp(disc, outer).lerp(shade, socket)
      },
      [0, 0, 0.21 * side],
      47
    )
    sculpt.line(
      [
        [1276.26 + 0.13 * side, 634.55, 0.21, 18.89],
        [1276.26 + 2.71 * side, 631.26, 0.72, 18.77],
        [1276.26 + 6.43 * side, 630.02, 0.61, 17.95],
        [1276.26 + 10.32 * side, 629.71, 0.04, 15.43],
      ],
      (x, y, z) => dye.copy(border).lerp(disc, clamp(0.13 + (z - 18) * 0.31)),
      0,
      10
    )
  }
  const horn = color(0x443c2e),
    edge = color(0xd5c399)
  sculpt.line(
    [
      [1276.31, 633.73, 0.58, 18.57],
      [1276.53, 635.64, 1.47, 20.96],
      [1276.68, 637.31, 1.11, 21.48],
      [1276.82, 639.83, 0.42, 21.72],
      [1276.81, 641.29, 0.045, 20.56],
    ],
    (x, y, z) => dye.copy(horn).lerp(edge, clamp(0.3 - 0.24 * x + 0.31 * (z - 20))),
    0,
    15
  )
  const face = sculpt.place(scale)
  hinge(w, face, 0, 131, 0)
  return { face, lids: [-1, 1].map((side) => eyeAt(w, face, side)) }
}

function talons(w) {
  const feet = model(w, 'Лапы совы')
  const feather = color(0x484136),
    skin = color(0xb39d77),
    nail = color(0x30271e),
    dye = skin.clone()
  const scaled = (x, y, z) => dye.copy(skin).multiplyScalar(0.87 + 0.11 * Math.cos(3.1 * z + 0.48 * y))
  // The rear hooks and the outer right toe follow the bend instead of
  // closing around a straight cylinder. Points are in the fork's own units.
  const grips = [
    [
      -6,
      [
        [-8.17, 0.15, -1.5],
        [-8.36, -0.02, 1.89],
        [-3.84, -0.09, -1.65],
        [-3.67, 0.02, 1.96],
      ],
    ],
    [
      10,
      [
        [7.91, 0.19, -1.45],
        [7.73, -0.06, 1.99],
        [12.13, 0.61, -2.03],
        [12.13, 0.62, 1.35],
      ],
    ],
  ]
  for (const [x, hooks] of grips) {
    const side = Math.sign(x)
    feet.curl(
      [
        [x + side * 1.1, 13, -8],
        [x + side * 0.55, 8.3, -5.6],
        [x, 4.88, -1.71],
        [x, 3.2, -0.35],
      ],
      [3.38, 2.7, 1.48, 0.74],
      (u, y) => dye.copy(skin).lerp(feather, clamp((y - 4.1) / 4.1)),
      15,
      10
    )
    for (const [toe, y, z] of hooks) {
      const side = Math.sign(toe - x),
        front = Math.sign(z)
      feet.curl(
        [
          [x, 3.31, -0.7],
          [toe - 0.64 * side, y + 2.2, z * 0.52],
          [toe - 0.12 * side, y + 1.2, z + 0.12 * front],
        ],
        [0.92, 0.79, 0.54],
        scaled,
        11,
        8
      )
      feet.curl(
        [
          [toe - 0.12 * side, y + 1.2, z + 0.12 * front],
          [toe, y + 0.53, z + 0.24 * front],
          [toe, y, z],
        ],
        [0.57, 0.36, 0.045],
        nail,
        10,
        8
      )
    }
  }
  const fixed = feet.place(scale)
  fixed.position.y += forkHeight
  fixed.position.z += 0.82
}

export function nightOwl(w) {
  const breast = study(w, 'Сова над садом')
  chestSpots(
    breast.egg(1275.91, 654.1, 1.42, 18.69, 24.75, 16.43, plumage(0x362f24, 0x8c8374), -0.028, 0.38, 77)
  )
  const down = plumage(0x382e21, 0x786f60)
  for (const side of [-1, 1]) {
    breast.egg(1277.42 + side * 8.24, 668.72, 6.21, 6.83, 11.94, 6.43, down, 0.049 * side, 0.09, 31)
  }
  const tail = plumage(0x33291d, 0x65543d)
  for (let i = -2; i <= 2; i++)
    breast.oval(
      breast.p(1276 + 2.67 * i, 665 - Math.abs(i), -11.76 + 0.32 * i * i),
      [2.57, 16.9, 1.63],
      tail,
      [0.24, 0, 0.065 * i],
      25
    )
  const torso = breast.place(scale)
  hinge(w, torso, 0, 90, 0)
  const wings = [-1, 1].map((side) => wing(w, side))
  const { face, lids } = head(w)
  talons(w)
  face.userData.callCue = [13.12, 4.32]

  const blink = (s) =>
    pulse(s, 1.68, 1.76, 1.8, 1.97) +
    pulse(s, 6.01, 6.08, 6.13, 6.33) +
    pulse(s, 11.31, 11.38, 11.43, 11.64)
  w.animate.push((t, eye) => {
    const phase = t % face.userData.callCue[0]
    const stretch = pulse((phase + 0.42) % 6.56, 0.6, 1.431, 2.081, 3.211)
    const breath = Math.sin((6 * Math.PI * phase) / 13.12) * (1 - 0.47 * stretch)
    torso.scale.set(
      scale * (1 + 0.008 * breath),
      scale * (1 + 0.003 * breath),
      scale * (1 + 0.023 * breath)
    )
    for (const mesh of wings) {
      const side = mesh.userData.wing
      mesh.rotation.z = side * (0.015 + 0.009 * breath + 0.164 * stretch)
      mesh.rotation.x = 0.097 * stretch
    }

    // Owl eyes are fixed in their sockets. The quick turn of the head
    // leads the slower tilt towards each cherry, then the face settles.
    const left = pulse(phase, 3.19, 3.77, 5.55, 6.29)
    const right = pulse(phase, 8.11, 8.66, 10.4, 11.6)
    const listen = pulse(phase, 3.42, 4.28, 5.41, 6.24) - pulse(phase, 8.4, 9, 10.28, 11.48)
    const call = pulse(phase, 4.04, 4.32, 4.42, 4.92)
    face.rotation.y = 0.37 * right - 0.31 * left
    face.rotation.z = 0.097 * listen
    face.rotation.x = 0.013 * breath - 0.036 * stretch + 0.087 * (left + right) - 0.068 * call
    face.position.y = torso.position.y + (41 + 0.09 * breath + 0.31 * call) * scale

    // Only notice a walker in front of the bough. Fade the response at
    // the edges of the field of view and clear it before the loop seam.
    if (eye && phase > 11.48) {
      const x = eye.x - face.position.x,
        z = eye.z - face.position.z,
        range = Math.hypot(x, z)
      const notice =
        pulse(phase, 11.48, 11.93, 12.43, 13.06) *
        T.MathUtils.smoothstep(z, 0.68, 2.1) *
        (1 - T.MathUtils.smoothstep(range, 6, 10))
      face.rotation.y += notice * clamp(Math.atan2(x, z), -0.42, 0.42)
      face.rotation.x += notice * clamp(Math.atan2(face.position.y + 0.31 - eye.y, range), -0.15, 0.31)
    }
    const squint = pulse(phase, 8.64, 8.88, 9.02, 9.57)
    lids[0](Math.max(blink(phase), 0.23 * squint))
    lids[1](Math.max(blink(phase - 0.044), 0.06 * squint))
  })
  return face
}
