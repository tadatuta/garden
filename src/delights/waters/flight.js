import { Group } from 'three'
import { Forms } from '../../forms.js'
import { color } from '../../paint.js'
import { finish, at, bone, red, pearl, straw, indigo, night, rose } from './pigments.js'

const { sin, cos } = Math
// The long flight feathers overlap in the same order on either wing.
// They hinge at the scapulae, leaving both arms free for the burden.
function wings(w, person, tone, shade, span, phase) {
  for (const s of [-1, 1]) {
    const m = new Forms()
    m.curl(
      [
        [0, 0, 0],
        [s * 0.25, 0.13, 0.02],
        [s * 0.68, 0.36, 0.05],
        [s * 0.94, 0.38, 0.17],
      ],
      [0.08, 0.15, 0.088, 0.003],
      tone
    )
    for (let i = 0; i < 20; i++) {
      const t = i / 19
      const x = 0.08 + 0.677 * t,
        y = 0.36 * sin(t * 1.32)
      const length = 0.21 + 0.516 * t
      const pigment = color(tone).lerp(color(shade), 0.27 + 0.23 * cos(i * 7) + 0.33 * t)
      const line = [
        [s * x, y, 0.035],
        [s * (x + length * 0.36), y - 0.11, 0.14],
        [s * (x + length * 0.736), y - 0.14 + 0.124 * t, 0.29],
        [s * (x + length), y - 0.18 + 0.32 * t, 0.48 - 0.19 * t],
      ]
      m.curl(line, [0.056, 0.092, 0.061, 0.004], pigment, 12, 7)
      m.curl(
        line.map(([x, y, z]) => [x, y + 0.048, z]),
        [0.006, 0.012, 0.004, 0.001],
        pearl,
        12,
        4
      )
    }
    const feather = finish(m, 'Маховые перья', person)
    feather.position.set(0.113 * s, 0.23, -0.096).multiplyScalar(person.userData.height)
    feather.scale.setScalar(span)
    w.animate.push((t) => (feather.rotation.z = 0.225 * s * sin(2.88 * t + phase)))
  }
}
function flight(ctx, origin, name, phase, pose) {
  const { w, root, fig } = ctx
  const stage = new Group()
  stage.position.set(...origin)
  root.add(stage)
  const person = fig({
    name,
    xyz: origin,
    pelvis: true,
    size: 2.025,
    block: false,
    motion: 0.18,
    ...pose,
  })
  stage.attach(person)
  w.animate.push((t) => {
    stage.position.y = origin[1] + 0.134 * sin(2.88 * t + phase)
    stage.position.x = origin[0] + 1.402 * sin(0.239 * t + phase)
    stage.position.z = origin[2] + 0.529 * cos(0.239 * t + phase)
    stage.rotation.z = 0.063 * cos(0.92 * t + phase)
  })
  return { stage, person }
}
function ruby(ctx) {
  const { stage, person } = flight(ctx, at(1277, 218, 17.7), 'С алым шаром над головой', 0.31, {
    yaw: 164,
    roll: 14,
    armL: [155, 19, 24, 24],
    armR: [154, 19, 24, 24],
    look: [9, -21],
    skin: 0xe9b490,
    legL: [5, 3, 14, 5, 35],
    legR: [4, 3, 11, 5, 39],
  })
  wings(ctx.w, person, rose, pearl, 1.624, 0.31)
  const m = new Forms()
  m.oval([0, 0, 0], [0.31, 0.31, 0.31], red, [], 24)
  m.oval([-0.114, 0.081, 0.278], [0.06, 0.035, 0.016], pearl)
  for (let i = 0; i < 5; i++)
    m.curl(
      [
        [0, 0.29, 0],
        [0.08 * sin(i), 0.52, 0.09 * cos(i)],
        [0.149 * cos(i), 0.771, 0.075 * sin(i)],
      ],
      [0.011, 0.041, 0.002],
      pearl
    )
  const pos = stage.worldToLocal(bone(person, 'Left').lerp(bone(person, 'Right'), 0.5))
  pos.y += 0.21
  finish(m, 'Красный шар с белой кистью', stage, pos.toArray())
}
function fish(ctx) {
  const { stage, person } = flight(ctx, at(1321, 244, 13.33), 'С рыбою под крыльями', 3.8, {
    yaw: -77,
    pitch: 78,
    lean: 13,
    armL: [34, 22, 36, 23],
    armR: [29, 23, 29, 33],
    look: [18, -26],
    legL: [-7, 9, 27, 8, 39],
    legR: [8, 7, 35, 4, 32],
  })
  wings(ctx.w, person, 0x4991b0, indigo, 2.19, 3.8)
  const m = new Forms()
  m.oval(
    [0, 0, 0],
    [1.053, 0.353, 0.324],
    (x, y, z) =>
      color(0x48818b).lerp(color(0xe9dfbc), 0.43 - 0.72 * y + 0.139 * sin(51 * x + 3 * cos(y * 47))),
    [0, 0, -0.33],
    24
  )
  for (const d of [-1, 1]) {
    m.oval([-0.811, 0.293, d * 0.118], [0.066, 0.065, 0.039], pearl)
    m.oval([-0.834, 0.296, d * 0.142], [0.034, 0.034, 0.029], night)
    m.curl(
      [
        [0.78, -0.273, 0],
        [1.084, -0.309 + d * 0.138, 0],
        [1.32, -0.434 + d * 0.301, 0],
      ],
      [0.108, 0.122, 0.005],
      0x326179
    )
    m.rod([-0.32, 0.066, d * 0.179], [-0.17, -0.273, d * 0.28], 0.079, 0.005, red)
  }
  const p = stage.worldToLocal(bone(person, 'Left').lerp(bone(person, 'Right'), 0.5))
  p.y -= 0.195
  finish(m, 'Серебристая рыба над долиной', stage, p.toArray())
}
function gryphon(ctx) {
  const { stage, person } = flight(ctx, at(521, 229, 18.68), 'Всадник с ветвью', 1.37, {
    yaw: 90,
    lean: -11,
    armL: [106, 51, 22, 13],
    armR: [117, 67, 25, -2],
    look: [-34, -26],
    legL: [80, 48, 74, 6, 27],
    legR: [82, 48, 71, 6, 26],
  })
  const body = new Forms()
  body.oval([0, -0.613, 0], [1.52, 0.474, 0.448], 0x56778a, [0, 0, 0.067], 23)
  body.curl(
    [
      [0.72, -0.492, 0],
      [1.07, -0.19, 0],
      [1.276, 0.12, 0],
      [1.518, 0.138, 0],
    ],
    [0.328, 0.251, 0.124, 0.18],
    indigo
  )
  body.oval([1.48, 0.135, 0], [0.27, 0.201, 0.174], night)
  body.rod([1.61, 0.128, 0], [2.18, 0.295, 0], 0.106, 0.005, night)
  body.curl(
    [
      [-1.36, -0.519, 0],
      [-1.99, -0.417, 0],
      [-2.27, -0.99, 0],
      [-2.78, -1.09, 0],
      [-3.11, -0.75, 0],
      [-3.13, -1.163, 0],
    ],
    [0.091, 0.075, 0.057, 0.036, 0.023, 0.006],
    straw
  )
  for (const d of [-1, 1]) {
    body.oval([1.506, 0.201, d * 0.146], [0.035, 0.038, 0.017], pearl)
    body.curl(
      [
        [-0.89, -0.66, d * 0.19],
        [-1.275, -1.011, d * 0.23],
        [-1.64, -1.28, d * 0.218],
        [-1.897, -1.613, d * 0.188],
      ],
      [0.24, 0.159, 0.117, 0.046],
      0xae702f
    )
    body.rod([0.628, -0.773, d * 0.212], [0.84, -1.36, d * 0.195], 0.128, 0.041, straw)
    body.oval([0.868, -1.399, d * 0.197], [0.152, 0.08, 0.078], straw)
  }
  body.oval([0.884, -1.697, 0], [0.655, 0.274, 0.299], night)
  body.oval([1.471, -1.677, 0], [0.232, 0.227, 0.188], night)
  for (const s of [-1, 1])
    for (const d of [-1, 1])
      body.rod(
        [0.842 + 0.412 * s, -1.748, 0.192 * d],
        [0.841 + 0.639 * s, -2.091, 0.189 * d],
        0.115,
        0.071,
        night
      )
  const beast = finish(body, 'Гриф с чёрной добычей', stage)
  beast.userData.height = 1.36
  const wing = new Group()
  wing.rotation.y = -1.57
  wing.position.x = -0.58
  wing.position.y = -0.913
  wing.userData.height = 1.31
  beast.add(wing)
  wings(ctx.w, wing, 0x59859a, pearl, 2.172, 1.37)
  const branch = new Forms()
  const a = stage.worldToLocal(bone(person, 'Left')),
    b = stage.worldToLocal(bone(person, 'Right'))
  if (a.x > b.x) {
    const p = a.clone()
    a.copy(b)
    b.copy(p)
  }
  const tip = b.clone().setY(b.y + 1.13)
  branch.curl(
    [
      a.clone().add({ x: -0.54, y: -0.23, z: 0 }).toArray(),
      a.toArray(),
      a.clone().lerp(b, 0.47).toArray(),
      b.toArray(),
      tip.toArray(),
    ],
    [0.012, 0.032, 0.037, 0.026, 0.006],
    0x744321,
    31,
    8
  )
  for (let i = 0; i < 28; i++) {
    const x = tip.x + 0.69 * sin(i * 1.54),
      y = tip.y + 0.38 * cos(i * 1.02),
      z = tip.z + 0.44 * cos(i * 2.31)
    branch.rod(tip.toArray(), [x, y, z], 0.011, 0.002, 0x78491b)
    branch.oval([x, y, z], [0.263, 0.221, 0.136], i % 3 ? 0x77783a : 0xa59845, [], 12)
  }
  const p = a.clone().lerp(b, 0.32)
  branch.oval([p.x, p.y + 0.264, p.z], [0.151, 0.333, 0.146], red, [0, 0, -0.349])
  branch.oval([p.x + 0.13, p.y + 0.563, p.z], [0.141, 0.151, 0.133], red)
  branch.rod([p.x + 0.213, p.y + 0.565, p.z], [p.x + 0.327, p.y + 0.509, p.z], 0.035, 0.001, night)
  finish(branch, 'Деревце с алой птицей', stage)
}
export function flights(ctx) {
  ruby(ctx)
  fish(ctx)
  gryphon(ctx)
  ctx.view('wings', 'Летящие над долиной', at(1313, 345, 16.61), at(1321, 244, 13.35))
}
