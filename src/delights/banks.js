import * as T from 'three'
import { terrainY } from '../world/grove.js'
import { U, V } from '../world/map.js'
import { shape, cherry, bird } from './tokens.js'
import { color } from '../paint.js'

const fair = 0xf7dfbc,
  dusk = 0x563627
const listening = { armL: [43, 20, 117, 21], armR: [49, 15, 112, 22], look: [12, 20, -8], lean: 15 }
function cove({ w, root, person, view }) {
  const ray = new T.Raycaster()
  function perch(support, x, z, fallback) {
    const o = w.scene.getObjectByName(support)
    if (!o) return fallback
    o.updateWorldMatrix(true, true)
    ray.set(new T.Vector3(x, 7, z), new T.Vector3(0, -1, 0))
    return ray.intersectObject(o, false)[0]?.point.y ?? fallback
  }
  const drake = perch('Селезень · плавучее крыло', -28.36, 7.31, 1.27)
  const finch = perch('Щегол · грудка и хвост', -27.26, 4.72, 1.71)
  person('На крыле селезня', -28.36, 7.31, 1.96, 53, 'sit', {
    xyz: [-28.36, drake + 0.164, 7.31],
    pelvis: true,
    armL: [8, 21, 64, 14],
    armR: [74, 18, 47, 24],
    lean: 2,
    look: [19, -9],
  })
  person('Прислушавшийся на щегле', -27.26, 4.72, 1.98, -16, 'sit', {
    ...listening,
    xyz: [-27.26, finch + 0.169, 4.72],
    pelvis: true,
    hair: 'auburn',
  })
  person('Под крылом зимородка', -31.29, 8.31, 2.04, 33, 'crouch', { skin: dusk, look: [26, -43] })
  person('За золотистым пером', -33.5, 6.33, 2.24, 117, 'stand', { skin: dusk, look: [-36, -17] })
  person('У золотистой совы', -28.36, 10.13, 2.36, -57, 'kneel', {
    armL: [37, 18, 31, 18],
    armR: [54, 18, 31, 22],
    look: [-36, -32, 12],
  })
  const women = [
    [-23.57, 5.61, 44],
    [-22.76, 5.45, -29],
  ]
  for (const [i, [x, z, yaw]] of women.entries())
    person('У клюва щегла · ' + (i + 1), x, z, 2.29, yaw, 'kneel', {
      female: true,
      skin: i ? 0x684a32 : 0x8e795b,
      lean: -21,
      look: [i ? -18 : 22, -37],
      armL: [-24, 13, 18],
      armR: [-9, 25, 24],
    })
  const stem = shape('Ягода в клюве', (m) => cherry(m, 0, 0, 0, 0.218, 0x543047))
  stem.position.set(-23.62, 1.51, 4.76)
  root.add(stem)
  person('Рука над прудом', -21.34, 5.61, 2.78, 66, 'stand', {
    armR: [91, 12, 8, 21],
    armL: [59, 11, 31, 38],
    lean: 14,
    look: [-46, 2],
    motion: 0.21,
  })
  person('Рука у плеча', -20.34, 5.21, 2.74, 134, 'stand', {
    armL: [59, 21, 47, 34],
    armR: [102, 29, 28, 11],
    female: true,
    hair: 'gold',
    look: [-54, -7],
  })
  const jar = shape('Синий плод в заводи', (m) => {
    m.lathe(
      [0, 0, 0],
      [
        [0.28, -0.56],
        [0.51, -0.04],
        [0.57, 0.29],
        [0.48, 0.69],
        [0.38, 0.83],
        [0.33, 0.83],
        [0.41, 0.61],
        [0.445, 0.2],
        [0.41, -0.37],
      ],
      0x295677,
      38
    )
    m.ring([0, 0.83, 0], 0.362, 0.034, 0x76a8b1, undefined, 41)
  })
  // The hollow stem surrounds the feet under water. Simplifying the
  // inner wall can bridge the opening on the intermediate mesh.
  jar.geometry.userData.keepProfile = true
  jar.position.set(-18.56, 0, 4.34)
  root.add(jar)
  person('В голубой чаше', -18.56, 4.34, 1.73, 0, 'stand', {
    armR: [160, 10, 11, 9],
    armL: [154, 10, 13, 7],
    look: [-14, -6],
    motion: 0.14,
  })
  view('finch', 'На крыле щегла', [-26.32, 3.41, 10.86], [-27.35, 2.79, 4.77])
}

function cluster({ person, root, view }) {
  // A ring of heads in the lower pool, drawn forward around the floating fruit.
  const centre = [-15.6, 9]
  for (let i = 0; i < 7; i++) {
    const a = 0.17 + (i * Math.PI * 2) / 7,
      x = centre[0] + 2.12 * Math.sin(a),
      z = centre[1] + 2.07 * Math.cos(a)
    person(
      'Вокруг ягоды · ' + (i + 1),
      x,
      z,
      2.38 + 0.22 * Math.cos(3 * i),
      (a * 180) / Math.PI + 180,
      i % 3 ? 'kneel' : 'crouch',
      {
        female: i % 2 === 0,
        lean: i % 3 ? 6 : 28,
        look: [8, -23, 6],
        armL: [55, 25, 26, 18],
        armR: [41, 18, 36, 16],
      }
    )
  }
  // Turn the legs up behind the two diving figures, clear of the berry.
  for (const [i, x] of [-19.13, -20.39].entries())
    person('Нырнувший · ' + (i + 1), x, 10.11 + i * 0.52, 2.47, -29 + i * 67, 'hang', {
      pitch: 156,
      legL: [24, 10, 34, 2, 23],
      legR: [-4, 12, 12, 9, 13],
      lean: 12,
      armL: [158, 31, 11],
      armR: [166, 18, 19],
      motion: 0.21,
    })
  const fruit = shape('Зимородок на красной ягоде', (m) => {
    cherry(m, 0, 0, 0, 0.528, 0xc5552a)
    bird(m, -0.13, 1.023, 0, 0.73)
  })
  fruit.position.set(-21.57, -0.21, 10.272)
  root.add(fruit)
  person('В воде у ягод', -22.56, 10.55, 2.38, 105, 'kneel', {
    armL: [37, 21, 68],
    armR: [57, 18, 52],
    look: [-13, -23],
  })
  for (const [i, x] of [-10.92, -9.97].entries())
    person('У цветущей ветви · ' + (i + 1), x, 10.32 - i * 0.073, 2.84, i ? -19 : -66, 'stand', {
      female: true,
      hair: i ? 'gold' : 'dark',
      armR: i ? [12, 16, 42] : [89, 38, 11, -17],
      armL: [-5, 14, 31],
      look: [-23, -5],
    })
  view('berrypool', 'Вокруг ягоды', [-17.74, 3.67, 13.63], [-15.62, 0.79, 9.25])
}

function pavilion({ person, root, view }) {
  // The two crowds are staggered so the upturned faces remain readable.
  for (const d of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const row = i >> 2,
        x = 7.67 + d * (2.74 + 1.085 * (i % 4)) + (row ? d * 0.37 : 0)
      const z = 6.48 + row * 1.29 + 0.28 * Math.cos(i * 2)
      person(
        'У красного шатра · ' + (d < 0 ? 'птица ' : 'шатёр ') + (i + 1),
        x,
        z,
        2.88 + 0.38 * Math.sin(i * 7) ** 2,
        -d * 40 + (i % 3) * 13,
        'stand',
        {
          female: i % 3 !== 0,
          lean: -6,
          look: [d * 5, -29 - (i % 3) * 6, d * 6],
          armL: [-2, 9, 26, 15],
          armR: [12, 11, 43, 28],
          hair: i % 3 ? 'gold' : 'dark',
          skin: i % 4 ? fair : 0xc69973,
        }
      )
    }
  }
  person('Под пологом · слева', 7.25, 9.08, 3.05, 111, 'stand', {
    female: true,
    armR: [22, 17, 63, 11],
    hair: 'gold',
    lean: 3,
  })
  person('Под пологом · справа', 8.24, 8.81, 2.96, -69, 'stand', { armR: [17, 13, 61, 17], lean: 2 })
  view('tent', 'У красного шатра', [5.48, 4.074, 15.47], [5.25, 3.06, 7.42])
}

function orchard({ w, person, root, view }) {
  const trio = [
    [18.48, 3.09, 151],
    [19.12, 1.88, 11],
    [19.84, 3.13, -115],
  ]
  for (const [i, [x, z, yaw]] of trio.entries())
    person('Под колпаком · ' + (i + 1), x, z, 2.61, yaw, 'stand', {
      female: i === 1,
      hair: i === 1 ? 'gold' : 'dark',
      armL: [8, 12, 57, 14],
      armR: i === 0 ? [108, 29, 57, -28] : [9, 11, 42, 18],
      lean: 5,
      look: [-22, 17],
    })
  const g = person('Несущий землянику', 24.02, 4.93, 3.09, 65, 'walk', {
    lean: 36,
    twist: 0,
    motion: 0.11,
    portrait: 'berry',
    hair: 'gold',
    skin: 0xeacfae,
    armL: [24, 13, 59, 34, 0.33],
    armR: [24, 13, 59, 34, 0.33],
    pronationL: -27,
    pronationR: 27,
    look: [-14, -13, -8],
  })
  const berry = shape('Земляника у дерева', (m) => {
    m.oval(
      [0, 0, 0],
      [0.39, 0.47, 0.37],
      (x, y, z) => color(0xcf4a24).multiplyScalar(0.93 + 0.14 * Math.sin(y * 12 + z * 7)),
      [],
      23
    )
    for (let i = 0; i < 7; i++) {
      const angle = (i * 2 * Math.PI) / 7
      m.oval(
        [0.089 * Math.cos(angle), 0.453, 0.089 * Math.sin(angle)],
        [0.048, 0.017, 0.13],
        0x8e993e,
        [0.18, Math.PI / 2 - angle, 0],
        13
      )
    }
    for (let j = 0; j < 82; j++) {
      const a = j * 2.39996,
        y = 0.98 - j * 0.024,
        r = Math.sqrt(1 - y * y)
      m.oval(
        [0.392 * r * Math.cos(a), y * 0.472, 0.372 * r * Math.sin(a)],
        [0.015, 0.023, 0.012],
        0xf0c467,
        [],
        7
      )
    }
  })
  berry.position.copy(g.userData.joint('LeftHandMiddle2').lerp(g.userData.joint('RightHandMiddle2'), 0.5))
  // Lift the fruit from the pads of both hands along the carrier’s
  // forward axis. The stem sits below the chin.
  berry.position.add(new T.Vector3(0, 0.456, 0.272).applyQuaternion(g.quaternion))
  berry.geometry.userData.keepProfile = true
  root.add(berry)
  g.userData.attach('LeftHand', new T.Group()).attach(berry)
  person('На траве под деревьями', 26, 5.1, 3.16, 76, 'ground', {
    female: true,
    hair: 'gold',
    look: [-70, -17, 9],
    skin: 0xffebc9,
    tresses: true,
    twist: -36,
    portrait: 'cave',
    armR: [16, 15, 54, 15],
  })
  const seated = person('Сидящий с вишней', 27.69, 3.66, 2.95, 61, 'ground', {
    armR: [146, 31, 11, -4],
    look: [-36, -27],
    legL: [112, 12, 83],
    legR: [81, 12, 29],
  })
  person('Повернувшаяся к дереву', 29.64, 4.43, 3.05, 126, 'kneel', {
    female: true,
    look: [-22, -28],
    armL: [57, 14, 38, 26],
  })
  person('За деревом', 31.85, 4.36, 2.82, -58, 'bent', { look: [35, -33], lean: 36 })
  const picker = person('Дотянувшийся до ветки', 33.41, 6.36, 3.33, -67, 'reach', {
    armL: [158, 16, 13, -8],
    armR: [7, 19, 19],
    look: [22, -36],
  })
  for (const [hand, joint] of [
    [seated, 'RightHandIndex3'],
    [picker, 'LeftHandMiddle2'],
  ]) {
    const d = hand === seated ? -1 : 1
    const o = shape('Сорванная вишня', (m) => {
      m.oval([0.335 * d, -0.163, 0.135], [0.138, 0.137, 0.133], 0xae3521, [], 21)
      m.oval([0.302 * d, -0.114, 0.253], [0.016, 0.022, 0.006], 0xffd7a6, [], 9)
      m.curl(
        [
          [0.014 * d, 0, 0.018],
          [0.156 * d, 0.044, 0.079],
          [0.298 * d, -0.049, 0.124],
        ],
        [0.008, 0.009, 0.014],
        0x53602b,
        16,
        6
      )
    })
    o.position.copy(hand.userData.joint(joint))
    root.add(o)
    hand.userData.attach(joint, new T.Group()).attach(o)
  }
  person('С синей сливой', 22.57, 9.5, 3.43, 88, 'prone', {
    female: true,
    legL: [-2, 13, 96, 9, 16],
    legR: [7, 7, 11, 8, 13],
    look: [-65, -42, 7],
    motion: 0.12,
    portrait: 'cave',
    hair: 'gold',
  })
  const plum = shape('Слива', (m) => {
    m.oval(
      [0, 0, 0],
      [0.49, 0.53, 0.442],
      (x, y, z) =>
        color(0x164574).lerp(
          color(0x4e93b4),
          Math.max(0, 1 - 3 * (x * x + y * y)) * Math.max(0, z * 2.2)
        ),
      [],
      29
    )
    m.curl(
      [
        [0, 0.5, 0],
        [0.04, 0.7, -0.03],
        [0.19, 0.88, -0.04],
      ],
      [0.027, 0.018, 0.004],
      0x404f1d,
      16,
      6
    )
    for (const d of [-1, 1])
      m.oval([d * 0.17, 0.478, 0.111], [0.195, 0.023, 0.08], 0x19372a, [0.21, 0, -0.27 * d], 16)
  })
  plum.geometry.userData.keepProfile = true
  plum.position.set(23.34, terrainY(w.ground, 23.34, 10.532) + 0.525, 10.532)
  root.add(plum)
  view('dome', 'Под стеклянным колпаком', [19.43, 2.81, 8.02], [19.18, 2.23, 2.53])
  view('carrier', 'Земляника у дерева', [23.48, 3.38, 12.24], [24.78, 3.28, 5.25])
  view('orchard', 'Сбор плодов', [30.69, 4.64, 12.12], [27.92, 2.11, 4.44])
}

export function banks(context) {
  const person = (name, x, z, size, yaw, pose, details = {}) =>
    context.fig({ name, at: [U(x), V(z)], size, yaw, pose, motion: 0.32, ...details })
  for (const place of [cove, cluster, pavilion, orchard]) place({ ...context, person })
}
