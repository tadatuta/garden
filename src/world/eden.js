import { marsh } from './marsh/index.js'
import { swan } from './pond/swan.js'
import { springIvory } from './pond/springIvory.js'
import { springInk } from './pond/springInk.js'
import { springBlue } from './pond/springBlue.js'
import { frogHunter } from './pond/frogHunter.js'
import { caughtFrog } from './pond/caughtFrog.js'
import { magpie } from './pond/magpie.js'
import { twinNecks } from './pond/twinNecks.js'
import { blueFork, blueForkTail } from './pond/blueFork.js'
import { ringTail } from './pond/ringTail.js'
import { darkHeron } from './pond/darkHeron.js'
import { goldFan, goldFanTail } from './pond/goldFan.js'
import { fitPads } from './footing.js'
import { herd } from './pasture.js'
import { rabbits, porcupine, reader, flyingFish } from './bestiary.js'
import { attach, bind, assign, pivot, pulse, drift } from './rig.js'
import { elephant } from './elephant.js'
import * as T from 'three'
import { rings, sweep } from './sculpt.js'
import { Model, transplant, ink, brown, ivory, teal, blue } from './art.js'
import { X, base } from './map.js'
import { birdRig, placeAnimal, flock } from './fauna.js'
import { color } from '../paint.js'
import { giraffe } from './giraffe.js'
import { lamina } from './botany.js'
import { Forms, radial } from '../forms.js'

function spires(w) {
  const m = new Model(w, 100, 202, 'Золотая скала со стаей птиц')
  m.lathe(
    [0, 0, 0],
    [
      [6.1, -2],
      [5.91, 0],
      [3.1, 4.32],
      [2.35, 6.2],
      [3.06, 6.51],
      [3.06, 6.99],
      [1.4, 7.41],
      [0.43, 10.41],
      [0.11, 15.2],
      [0, 16.3],
    ],
    0xc69843,
    28
  )
  m.ring([0, 6.84, 0], 2.99, 0.34, 0x7f792c)
  m.oval([0, 4.6, 2.55], [1.17, 0.84, 0.21], ink)
  m.oval([0, 2.96, 3.79], [1.02, 1.19, 0.8], ink)
  for (const k of [-1, 1]) {
    m.ring([0.18, 8.9 + k * 1.81, 0.65], 1.61, 0.283, 0xd5a351, [0, 0.28 * k, 0])
    m.rod([0, 7, 1.04], [k * 2.34, 11.6, 0.04], 0.324, 0.016, 0xefce72)
  }
  m.place(1, 0, 5.73)
  for (const [i, u, v, h] of [
    [0, 193, 182, 11],
    [1, 223, 181, 14],
    [2, 315, 187, 16],
    [3, 366, 184, 10],
    [4, 279, 176, 9],
  ]) {
    const t = new Model(w, u, v, 'Синие скалы')
    const g = t.curl(
      [
        [0, -1, 0],
        [-0.9, h * 0.36, 0],
        [1, h * 0.71, 0],
        [i % 2 ? 2 : -0.23, h * 0.946, 0],
        [i % 2 ? 1.73 : -1.84, h, 0],
      ],
      [5.11, 4, 2.11, 0.64, 0.04],
      i % 2 ? 0x3b6373 : 0x254f68,
      29,
      21
    )
    t.wash(g, [u - 31, 98, 61, 81], 0.81)
    t.curl(
      [
        [0, h - 1, 0],
        [2, h + 1, 0],
        [3.16, h + 1.16, 0],
        [3.51, h - 0.18, 0],
      ],
      [0.13, 0.077, 0.06, 0.034],
      teal
    )
    t.oval([3.51, h - 0.33, 0], [0.37, 0.372, 0.37], blue)
    t.rod([3.51, h - 0.33, 0], [3.7, h - 2.36, 0], 0.21, 0.002, blue)
    for (let j = 0; j < 34; j++) {
      const y = w.r(0.18, 0.77),
        a = w.r(0.3, 2.8),
        r = (1 - y) * 5.24
      t.oval(
        [Math.cos(a) * r, y * h, Math.sin(a) * r],
        [0.098, 0.198, 0.103],
        0x8bb9b4,
        [0, 0, w.r(-0.44, 0.44)],
        7
      )
    }
    t.place(1, 0, 4.11)
  }
  flock(w, 102, 205, 4, 102, 5.4)
  flock(w, 104, 204, 11, 73, 6.5)
  flock(w, 374, 176, 14, 52, 8, ivory)
  // Track a real bird near the bottom of each spiral. The instances are
  // added after the depth atlas is baked, before the other two panels' flocks.
  w.after.push(() => {
    for (const flight of w.scene.children) {
      if (flight.name !== 'Кружащая стая' || flight.position.x >= X(432)) continue
      const anchor = new T.Object3D()
      anchor.matrixAutoUpdate = false
      flight.voiceAnchor = anchor
      flight.add(anchor)
      const follow = () => {
        flight.getMatrixAt(Math.floor(flight.count / 5), anchor.matrix)
        anchor.matrixWorldNeedsUpdate = true
      }
      follow()
      w.animate.push(follow)
    }
  })
}
// The fan, magpie streamers and blue fork have different outlines in
// the foreground. Each tail tilts in response to the wing beat.
function streamers(f) {
  for (let i = 0; i < 4; i++) {
    const k = (2 * i) / 3 - 1
    const length = 1 - 0.24 * k * k
    const sections = [0, 0.28, 0.74, 0.91, 1].map((t) => [
      -0.425 - length * t * Math.cos(0.094),
      0.672 + length * t * Math.sin(0.094) - 0.091 * t * t,
      k * (0.103 * t + 0.027),
      0.06 * (0.11 + Math.sin(t * Math.PI) ** 0.44),
      0.013,
    ])
    sweep(f, sections, i % 2 ? ink : 0x223336, 5)
  }
}
function pondTail(w, o, draw) {
  const f = new Forms()
  draw(f)
  const tail = f.mesh(w.coat)
  tail.name = 'Рулевые перья'
  bind(tail.geometry, 11)
  tail.onBeforeRender = o.onBeforeRender
  o.add(tail)
  const fly = o.actor.update
  o.actor.update = (a, t, eye) => {
    fly(a, t, eye)
    const sway = 0.121 * Math.sin(t * 3.3 + a.phase)
    const flutter = a.b[4].elements[2] - a.b[1].elements[2]
    pivot(
      a.b[11],
      a.b[1],
      [-0.425, 0.672, 0],
      sway,
      0.7 * sway,
      0.076 * Math.cos(t * 2.5 + a.phase) - 0.38 * flutter
    )
  }
}
// Two animals, one skeleton. The frog holds its place under the upper
// tooth while the bird opens its lower jaw. Each has a separate throat.
function hunterAndFrog(m) {
  const hunter = frogHunter(m)
  const frog = caughtFrog(m)
  return {
    ...hunter,
    passenger: {
      voice: ['croak', 3.4, 0.057, 16.42, 1.69],
      voiceCue: [16.42, 10.91],
      voicePoint: [0.576, 1.1, 0],
      voiceJoint: 21,
    },
    update(a, t, eye) {
      hunter.update(a, t, eye)
      frog(a, t, eye)
    },
  }
}
export function pondCreatures(w) {
  const r = w.r
  // Keep the cast in order. The roots follow feet on the atlas, not the
  // midpoint of the wings, and neighbouring animals keep their phases.
  for (const [u, v, s, yaw, kind, name, portrait, tail, elevation] of [
    [54, 981, 1.39, 2.84, 'heron', 'Птица с серповидным клювом', darkHeron],
    [121, 981, 1.04, 3, 'crane', 'Золотистая птица у берега', goldFan, goldFanTail],
    [166, 986, 0.84, 0, 'heron', 'Птица с полосатым пером', ringTail],
    [259, 891, 1.47, -0.73, 'crane', 'Трёхголовая птица у берега', twinNecks],
    [163.5, 879.6, 1, -0.25, 'jay', 'Сорока у берега', magpie, streamers],
    [338, 895, 1.1, -0.21, 'jay', 'Синяя птица у берега', blueFork, blueForkTail],
    [389.55, 890.07, 1.04, -2.93, 'crane', 'Зубастая птица с лягушкой', hunterAndFrog],
    [255.8, 569, 0.78, -2.93, 'crane', 'Синяя птица на горном хрустале', springBlue, null, 2.35],
    [123.8, 534.1, 0.9, -0.04, 'heron', 'Селезень с белым ошейником', springIvory],
    [307.9, 482.2, 0.65, -1.735, 'heron', 'Лягушка с поднятыми лапками', springInk],
    [312.4, 493.8, 1, -0.06, 'crane', 'Белый лебедь у источника', swan],
  ]) {
    const m = new Model(w, u, v, name)
    birdRig(m, kind)
    const { update, ...voice } = portrait(m)
    const o = m.place(s, yaw, 0, elevation ?? Math.max(-0.22, base(u, v)))
    if (tail) pondTail(w, o, tail)
    const { actor } = o,
      move = actor.update
    const chestSize = portrait === twinNecks ? 1.33 : portrait === springInk ? 0.64 : 1
    Object.assign(actor.beast, voice, { portrait: u, chestSize })
    actor.update = (a, t, eye) => {
      move(a, t, eye)
      update(a, t, eye)
    }
    const { reach, eye } = o.actor.beast
    o.actor.beast.voicePoint ??= [reach + 0.156, eye - 0.02, 0]
  }
  reader(w)
  flyingFish(w)
  // Preserve the original stream for every figure downstream of the pool.
  for (let i = 0; i < 22 * 4; i++) r()
  marsh(w)
}
// Retain the painted neck and mane of the standing sculpture. A bend
// through the long neck carries the skull, including its independent turn.
function spottedGiraffe(w) {
  const local = transplant(w, (t) => giraffe(t, 0, 0, 1.22), 336, 404, 1, 0, 0, base(336, 404))
  const [animal] = local.scene.children
  const [body, head] = animal.children
  animal.name = 'Жираф у источника'
  fitPads(w.ground, body, 0.17, 1.33, -0.038)
  const muzzle = new T.Object3D()
  muzzle.position.set(0.893, -0.079, 0)
  head.add(muzzle)
  animal.voiceAnchor = muzzle
  const neck = new T.Group()
  neck.matrixAutoUpdate = false
  animal.add(neck)
  neck.add(head)
  bind(body.geometry, 0, 1, (_x, y) => T.MathUtils.smoothstep(y, 3.36, 5.92))
  body.material = w.tableau
  // Late registration leaves the existing characters' seeded phases intact.
  w.after.push(() => {
    attach(w, body, ({ b }, t) => {
      const dip = pulse(t % 21, 4, 6.8, 9.64, 12.23)
      pivot(
        b[1],
        b[0],
        [1.41, 3.57, 0],
        0.089 * drift(t, 47, 1, 4.9),
        0,
        -0.218 * dip + 0.022 * Math.sin(t)
      )
      neck.matrix.copy(b[1])
      neck.matrixWorldNeedsUpdate = true
    })
  })
}
function catchOfCat(w, cat) {
  const f = new Forms()
  f.oval([0.029, -0.195, 0], [0.088, 0.167, 0.08], ink, [0, 0, 0.15], 7)
  f.oval([0.017, -0.067, 0.03], [0.089, 0.074, 0.103], 0x392f27, [], 6)
  for (const d of [-1, 1]) {
    f.oval([0.053, -0.037, d * 0.07], [0.04, 0.05, 0.022], brown, [], 5)
    for (const k of [-1, 1]) {
      const y = k < 0 ? -0.117 : -0.288
      f.rod([0.046, y, 0.033 * d], [0.134 + 0.052 * k, y - 0.093, 0.112 * d], 0.035, 0.013, ink, 4)
    }
  }
  f.curl(
    [
      [0.03, -0.31, 0],
      [0.06, -0.448, -0.036],
      [0.034, -0.584, -0.04],
      [0.046, -0.689, 0.011],
    ],
    [0.02, 0.012, 0.007, 0.002],
    ink,
    8,
    4
  )
  const catchMesh = f.mesh(w.paints[0])
  catchMesh.name = 'Добыча кошки'
  cat.add(catchMesh)
  const { actor } = cat
  const move = actor.update
  // Hold the prey at the lower jaw, but let it hang vertically while the
  // cat walks. The hunting cat cannot graze with its mouth full.
  actor.fixed = true
  actor.update = (a, t, ...args) => {
    move(a, t, ...args)
    catchMesh.position.set(1.398, 0.927, 0.058).applyMatrix4(a.b[5])
    catchMesh.rotation.z =
      0.083 * Math.sin(3.61 * t) + (a.stride?.weight ?? 0) * 0.15 * Math.sin(a.stride?.angle ?? 0)
    // The tail trails the jaw as the head turns, without leaving the grip.
    catchMesh.rotation.x = 0.065 * Math.sin(3.61 * t - 0.72) + 0.21 * a.b[5].elements[2]
  }
  catchMesh.position.set(1.398, 0.927, 0.058)
}
export function eden(w) {
  spires(w)
  elephant(w)
  spottedGiraffe(w)
  for (const [u, v, s, a, k, c] of herd) {
    const o = placeAnimal(w, u, v, s, a, k, c)
    const beast = o.actor.beast
    const length = { cat: 0.307, dog: 0.47, stag: 0.414, boar: 0.558 }[k] ?? 0.609
    beast.voicePoint ??= [
      beast.reach + length,
      beast.eye - (k === 'cat' ? 0.171 : k === 'boar' ? 0.091 : 0.296),
      0.04,
    ]
    if (u === 59) catchOfCat(w, o)
  }
  rabbits(w)
  porcupine(w)
  pondCreatures(w)
  const m = new Model(w, 391, 472, 'Дерево со змеёй')
  const stem = (h) => [0.217 * Math.sin(h * 0.75), h, 0.136 * Math.sin(h * 0.917)]
  const at = (h, a, r) => {
    const [x, y, z] = stem(h)
    return [x + r * Math.cos(a), y, z + r * Math.sin(a)]
  }
  rings(
    m,
    123,
    28,
    (j, a) => {
      const h = j * 0.069 - 0.22
      return at(
        h,
        a,
        0.348 + 0.14 * Math.exp(-h * 2) + 0.031 * Math.sin(a * 7 + h) + 0.018 * Math.sin(h * 29 + a * 3)
      )
    },
    (x, y, z) =>
      color(0x725233).multiplyScalar(
        0.901 + 0.166 * Math.sin(y * 27 + 3 * z) + 0.122 * Math.sin(39 * x + 16 * z)
      )
  )
  radial(32, (dx, dz, a, i) => {
    const len = w.r(0.86, 3.63),
      rise = w.r(1.17, 3.36),
      tint = w.r() > 0.5 ? 0x58742d : 0x84902b
    lamina(m, ...stem(7.8), a, len, rise, 0.234, 0.63, dx * 0.62, tint, false, 0.117)
    lamina(
      m,
      ...stem(7.67),
      a + 0.131,
      len * 0.893,
      -rise * 0.39,
      0.183,
      0.93,
      dz * 0.76,
      i % 2 ? 0x51742b : 0x65732b,
      false,
      0.161
    )
    if (i % 4 === 1)
      m.curl(
        [stem(0.81), at(0.286, a, 0.261), at(0.044, a, 0.513), at(-0.23, a, 0.983)],
        [0.076, 0.143, 0.082, 0.016],
        0x604534,
        14
      )
  })
  // The fruit hangs in compact red-gold clusters on arching stems.
  radial(7, (_dx, _dz, a, i) => {
    const reach = 2.213 + 0.61 * Math.cos(i * 4)
    const fruit = at(6.58 + 0.508 * Math.sin(i * 3.9), a, reach)
    m.curl(
      [stem(7.63), at(7.842, a, reach * 0.57), at(fruit[1] + 0.47, a, reach - 0.039), fruit],
      [0.061, 0.049, 0.033, 0.021],
      0x896330,
      14
    )
    const [x, y, z] = fruit
    for (let k = 0; k < 26; k++) {
      const t = k / 25,
        b = a + k * 2.39996,
        r = 0.227 * Math.sin(0.354 + t * 2.707)
      m.oval(
        [x + r * Math.cos(b), y - 0.68 * t, z + r * Math.sin(b)],
        [0.092, 0.133, 0.089],
        [0x8d4231, 0xc37546, 0xb55b35, 0xd69957][(k + i) % 4],
        [0.14 * Math.cos(b), 0, 0.26 * Math.sin(b)],
        7
      )
    }
  })
  const coil = Array.from({ length: 65 }, (_, i) => at(0.037 + i * 0.099, i * 0.307, 0.384 + 0.00083 * i))
  const serpent = m.curl(
    coil,
    coil.map((_, i) => 0.017 + i * 0.00143),
    (x, y, z) => color(0x24241d).lerp(color(0x868241), 0.21 + 0.167 * Math.sin(y * 46 + 9 * z)),
    178,
    13
  )
  const [x, y, z] = coil.at(-1)
  bind(serpent, 0, 1, (_x, h) => T.MathUtils.smoothstep(h, y - 0.49, y - 0.056))
  const head = m.shapes.length
  m.oval([x, y, z], [0.236, 0.144, 0.212], 0x575028, [], 26)
  for (const d of [-1, 1]) {
    m.oval([x + d * 0.149, y + 0.032, z + 0.137], [0.041, 0.042, 0.031], 0xc39844, [], 12)
    m.oval([x + d * 0.157, y + 0.032, z + 0.161], [0.012, 0.029, 0.011], ink, [], 10)
  }
  assign(m, head, 1)
  assign(m, 0, 0)
  const tree = m.place(1, 0, 0.49)
  w.trees?.push({ x: tree.position.x, z: tree.position.z, r: 1.03 })
  tree.material = w.tableau
  const snake = new T.Group()
  snake.name = 'Змея на пальме'
  tree.add(snake)
  snake.matrixAutoUpdate = false
  const f = new Forms()
  f.curl(
    [
      [0, 0, 0],
      [0, -0.012, 0.043],
      [0, -0.018, 0.118],
    ],
    [0.009, 0.007, 0.005],
    0x92352b,
    6,
    4
  )
  for (const d of [-1, 1])
    f.rod([0, -0.018, 0.118], [0.034 * d, -0.024, 0.184], 0.006, 0.001, 0xb44d34, 5)
  const tongue = f.mesh(w.paints[0])
  tongue.position.set(x, y - 0.047, z + 0.192)
  tongue.scale.z = 0.01
  snake.add(tongue)
  snake.voiceAnchor = tongue
  w.after.push(() => {
    attach(w, tree, ({ b }, t) => {
      const u = t % 8.43
      const flick = pulse(u, 1.7, 1.81, 1.94, 2.06) + pulse(u, 2.08, 2.17, 2.23, 2.36)
      tongue.scale.z = 0.01 + 0.99 * flick
      pivot(
        b[1],
        b[0],
        coil[62],
        -0.11 * Math.sin(1.32 * t),
        0.36 * drift(t, 82, 3, 3.1),
        0.09 * Math.cos(1.07 * t)
      )
      snake.matrix.copy(b[1])
      snake.matrixWorldNeedsUpdate = true
    })
  })
}
