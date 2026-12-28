import * as T from 'three'
import { Model, Study } from './art.js'
import { blink, drift, pulse } from './rig.js'
import { clamp, color, randomSeed } from '../paint.js'

const scale = 0.05
const study = (w, name) => new Study(w, 1268, 745, name, 1276, 771)
const model = (w, name) => new Model(w, 1268, 745, name)

function plumage(shadow, light, crown = false) {
  const dark = color(shadow),
    pale = color(light),
    dye = dark.clone()
  return (x, y, z) => {
    const grain = 0.12 * Math.sin(0.69 * x + 0.13 * y) * Math.sin(0.64 * z - 0.52 * y)
    const bars = 0.09 * Math.sin(0.83 * y + 0.33 * x + 0.57 * Math.sin(0.65 * z))
    const wash = crown
      ? 0.29 + 0.015 * (143 - y)
      : 0.23 + 0.025 * Math.max(z, 0) - 0.015 * Math.abs(x - 2)
    return dye.copy(dark).lerp(pale, clamp(wash + grain + bars, 0.05, 0.95))
  }
}

function chestSpots(g) {
  const rng = randomSeed(1274657)
  const marks = Array.from({ length: 47 }, () => [
    rng(-20, 20),
    rng(91, 137),
    rng(0.74, 1.58),
    rng(1.07, 2.61),
  ])
  const { position, normal, color: pigment } = g.attributes
  const pale = color(0xa59a86),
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
  const dark = color(0x2b2418),
    warm = color(0x4a3c2b),
    dye = dark.clone()
  const quill = (x, y, z) =>
    dye.copy(dark).lerp(warm, clamp(0.51 + 0.24 * Math.sin(y * 0.69 + Math.sin(z * 0.73)) + 0.023 * z))
  feathers.egg(1276 + side * 18, 658, -1.8, 7.9, 26.1, 16.8, quill, side * 0.126, 0.26, 33)
  for (let j = 0; j < 7; j++) {
    const z = 11 - j * 3.29,
      x = 1276 + side * (19.1 + 3.7 * Math.sin(j * 0.467)),
      tone = color(j % 3 === 0 ? 0x6a5840 : 0x51432f)
    feathers.line(
      [
        [x - 3.9 * side, 650 + 0.51 * j, 0.14, z + 1.5],
        [x + 1.9 * side, 663, 0.89, z - 1.3],
        [x + 1.55 * side, 677, 0.83, z - 3.5],
        [x - 0.1 * side, 684 - 0.78 * j, 0.08, z - 7],
      ],
      (u, y, d) => dye.copy(tone).multiplyScalar(0.71 + 0.13 * Math.sin(0.58 * y + 0.13 * d + j)),
      0.16,
      8
    )
  }
  const mesh = feathers.place(scale)
  hinge(w, mesh, side * 17, 128, 0)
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
  const rim = color(0x4d402e),
    tan = color(upper ? 0x76664c : 0x817154),
    dye = rim.clone()
  lid.ink(g, (x, y, z, i) => dye.copy(rim).lerp(tan, clamp(Math.floor(i / (across + 1)) / 2)))
  const mesh = lid.place()
  eye.add(mesh)
  mesh.position.set(0, 0, 0)
  mesh.geometry.boundingSphere = new T.Sphere(new T.Vector3(), radius + 0.19)
  const p = mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage),
    n = mesh.geometry.attributes.normal.setUsage(T.DynamicDrawUsage)
  const open = upper ? 1.06 : -1.15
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
  const radius = 3.53,
    pupil = color(0x171712),
    iris = color(0xd8be68),
    rim = color(0x745630),
    dye = pupil.clone()
  eye.oval(
    [0, 0, 0],
    [radius, radius, radius],
    (x, y, z) => {
      const r = Math.hypot(x, y) / radius
      if (z < 0) return rim
      return dye
        .copy(pupil)
        .lerp(iris, clamp((r - 0.59) * 18))
        .lerp(rim, clamp((r - 0.89) * 8))
    },
    [],
    w.cpu ? 39 : 52
  )
  eye.oval([-0.86, 0.94, 3.32], [0.42, 0.3, 0.18], 0xeee4bd, [], 12)
  const mesh = eye.place()
  face.add(mesh)
  mesh.position.set(side * 6.15 - 0.27, 11.22 + side * 0.23, 16.38)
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
    sculpt.p(1276, 637, 0.8),
    [19.7, 13.1, 17.8],
    plumage(0x282319, 0x594a30, true),
    [0, 0, -0.029],
    39
  )
  const p = crown.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      top = clamp((y - 136) / 11)
    p.setY(i, y - 1.2 * top ** 2)
    p.setX(i, p.getX(i) * (1 + 0.14 * top))
  }
  crown.computeVertexNormals()
  sculpt.surface(crown, 0.35)
  const border = color(0x3f3324),
    disc = color(0x907b5b),
    shade = color(0x544432),
    dye = disc.clone()
  for (const side of [-1, 1]) {
    const x = 1276 + 7 * side
    sculpt.egg(
      x,
      640,
      12.8,
      9.9,
      8.6,
      5.8,
      (u, y, z) => {
        const dx = (u - 6.15 * side) / 3.8,
          dy = (y - 134.1) / 3.8
        const socket = clamp(1.29 - 0.54 * Math.hypot(dx, dy))
        const feather = 0.1 * Math.cos(13 * Math.atan2(dy, dx) + 0.61 * y)
        const outer = clamp(0.22 + (z - 15.7) * 0.24 + feather)
        return dye
          .copy(border)
          .lerp(disc, outer)
          .lerp(shade, socket * 0.87)
      },
      -side * 0.315,
      0.22,
      37
    )
  }
  const horn = color(0x534937),
    edge = color(0xb7a37d)
  sculpt.line(
    [
      [1275.86, 638, 0.84, 17],
      [1276.1, 641.13, 2.32, 18.5],
      [1276.36, 644.45, 1.67, 21.1],
      [1276.75, 647.8, 0.64, 21.65],
      [1276.81, 649.4, 0.055, 20.7],
    ],
    (x, y, z) => dye.copy(horn).lerp(edge, clamp(0.25 + 0.25 * x + 0.16 * (z - 20))),
    0.13,
    13
  )
  const face = sculpt.place(scale)
  hinge(w, face, 0, 123, 0)
  return { face, lids: [-1, 1].map((side) => eyeAt(w, face, side)) }
}

function talons(w) {
  const feet = model(w, 'Лапы совы')
  const feather = color(0x484136),
    skin = color(0x897452),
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
  fixed.position.y += 4.3
  fixed.position.z += 0.82
}

export function nightOwl(w) {
  const breast = study(w, 'Сова над садом')
  chestSpots(breast.egg(1278, 657, 0.8, 24.7, 30.5, 21.9, plumage(0x40382b, 0x8b8271), -0.037, 0.29, 57))
  const tail = plumage(0x33291d, 0x65543d)
  for (let i = -1; i <= 1; i++)
    breast.egg(
      1277 + 4.6 * i,
      678 + (1 - Math.abs(i)),
      -12.7 - 0.42 * i,
      4.4,
      13.2,
      4.5,
      tail,
      0.1 * i,
      0.1,
      23
    )
  const torso = breast.place(scale)
  hinge(w, torso, 0, 90, 0)
  const wings = [-1, 1].map((side) => wing(w, side))
  const { face, lids } = head(w)
  talons(w)
  face.userData.callCue = [13.12, 4.32]

  w.animate.push((t) => {
    const stretch = pulse((t + 0.42) % 6.56, 0.6, 1.431, 2.081, 3.211)
    const breath = Math.sin((2 * Math.PI * t) / 4.57) * (1 - 0.47 * stretch)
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

    // Between held glances the owl returns to the forward pose in the panel.
    const glance = pulse(t % 13.12, 3.19, 4.32, 5.55, 6.29) + pulse(t % 13.12, 8.11, 9, 10.4, 11.6)
    face.rotation.y = 0.42 * drift(t, 1276, 0, 2.51, 0.172) * glance
    face.rotation.z = 0.102 * drift(t, 1276, 1, 4.712) * glance
    face.rotation.x = 0.013 * breath - 0.036 * stretch
    face.position.y = torso.position.y + (33 + 0.09 * breath) * scale

    const squint = pulse(t % 13.12, 8.64, 8.88, 9.02, 9.57)
    lids[0](Math.max(blink(t, 1276), 0.23 * squint))
    lids[1](Math.max(blink(t - 0.044, 1276), 0.06 * squint))
  })
  return face
}
