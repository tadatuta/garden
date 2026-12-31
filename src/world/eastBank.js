import { supporting } from './cast.js'
import { deferSpan, tubeDigit } from './nativeSpan.js'
import { nativePalm } from './nativeHand.js'
// On the grass above the marine knight (1321–1342, 257–277). The open
// hands are separate strokes. Only the far sitter has a raised knee.
import { Group, Vector3 } from 'three'
import { terrainY } from './grove.js'
import { figure } from './towerFigures.js'
import { sweep, blend } from './sculpt.js'
import { pulse } from './rig.js'
import { cueOffset } from './events.js'
import { TAU, color, clamp } from '../paint.js'

const call = [16, 11.92]
const reply = [16, 13.32]

const trio = [
  {
    name: 'Приглашающий с откоса',
    x: 34.105,
    z: -39.162,
    skin: 0xb9815f,
    yaw: 1.925,
    size: 0.91,
    neck: [0.261, 0.51, -0.078],
    face: [0.332, 0.654, -0.061],
    feet: [
      [0.193, 0.245, 0.099, 0.14],
      [0.113, -0.184, -0.092, -0.148],
    ],
    elbows: [
      [
        [0.412, 0.156, 0.054],
        [0.623, -0.049, 0.066],
      ],
      [
        [0.424, 0.105, -0.218],
        [0.637, -0.015, -0.133],
      ],
    ],
  },
  {
    name: 'В ответ на жест',
    x: 35.213,
    z: -39.457,
    skin: 0x916146,
    yaw: -0.916,
    size: 0.832,
    neck: [-0.089, 0.55, 0.036],
    face: [-0.133, 0.663, 0.073],
    feet: [
      [-0.242, -0.022, -0.621, 0.102],
      [-0.375, 0.201, -0.416, 0.366],
    ],
    elbows: [
      [
        [0.097, 0.143, -0.187],
        [-0.092, 0.086, -0.277],
      ],
      [
        [-0.228, 0.212, 0.29],
        [-0.302, 0.457, 0.316],
      ],
    ],
  },
  {
    name: 'Сидящий ближе к воде',
    x: 35.595,
    z: -38.844,
    skin: 0xac7553,
    yaw: -1.186,
    size: 0.973,
    neck: [-0.226, 0.578, 0.037],
    face: [-0.298, 0.698, 0.058],
    feet: [
      [-0.396, -0.085, -0.752, 0.116],
      [-0.315, 0.228, -0.647, 0.455],
    ],
    elbows: [
      [
        [-0.33, 0.266, -0.176],
        [-0.506, 0.186, -0.115],
      ],
      [
        [-0.126, 0.263, 0.253],
        [-0.331, 0.177, 0.368],
      ],
    ],
  },
]

// Build the lower leg between each fixed knee and its own ankle. Rest
// toes and heel on the two ground triangles under that particular foot.
function leg(m, floor, side, foot, standing, raised, yaw, size, tint) {
  const [kx, kz, ax, az] = foot,
    dir = standing ? 1 : -1
  const root = [side * 0.081 * Math.cos(yaw), 0, -side * 0.081 * Math.sin(yaw)]
  const rise = standing ? (side > 0 ? 0.012 : 0.005) : raised ? 0.0016 : 0.0027
  const ankle = [ax, floor(ax, az) + rise + 0.059, az]
  const knee = [kx, standing ? -0.329 : raised ? 0.307 : 0.129, kz]
  const section = (a, b, f, r, d = r) => [...blend(a, b, f), r * size, d * size]
  m.oval(
    [root[0] - 0.03 * Math.sin(yaw), 0.006, root[2] - 0.03 * Math.cos(yaw)],
    [0.095 * size, 0.119 * size, 0.087 * size],
    tint,
    [0, yaw, 0]
  )
  sweep(
    m,
    [
      section(root, knee, -0.139, 0.034),
      section(root, knee, 0.059, 0.101),
      section(root, knee, 0.304, 0.098),
      section(root, knee, 0.711, 0.07),
      section(root, knee, 0.937, 0.058),
      section(root, knee, 1, 0.061),
      section(knee, ankle, 0.155, 0.058),
      section(knee, ankle, 0.362, 0.063),
      section(knee, ankle, 0.611, 0.045),
      section(knee, ankle, 0.915, 0.032),
      [...ankle, 0.034, 0.037],
      section(knee, ankle, 1.038, 0.022),
    ],
    tint,
    m.world.cpu ? 10 : 15
  )
  deferSpan(m.shapes.at(-1), supporting(), 2, m.world.cpu ? 10 : 15, 0, 11, 5)
  const p = (s, d, h) => {
    const x = ax + s * dir,
      z = az + d + s * 0.335
    return [x, floor(x, z) + rise + h, z]
  }
  m.oval(p(-0.017, 0, 0.039), [0.049, 0.038, 0.035], tint, [], 15)
  sweep(
    m,
    [
      [...p(-0.035, 0, 0.039), 0.022, 0.032],
      [...p(0, 0, 0.046), 0.033, 0.043],
      [...p(0.069, 0, 0.044), 0.037, 0.036],
      [...p(0.115, 0, 0.031), 0.046, 0.03],
      [...p(0.143, 0, 0.026), 0.041, 0.021],
    ],
    tint,
    11,
    [0, 1, 0]
  )
  deferSpan(m.shapes.at(-1), supporting(), 6, 11)
  for (let i = -2; i <= 2; i++) {
    const y = 0.016 * i
    m.curl(
      [p(0.112, y, 0.033), p(0.148, y, 0.021), p(0.178 - 0.005 * (2 + i * side), y, 0.015)],
      [0.016, 0.013, 0.007],
      tint,
      6,
      6
    )
  }
}
function hand(m, wrist, forearm, thumb, tint) {
  const v = new Vector3(...wrist).sub(new Vector3(...forearm)).normalize()
  const side = new Vector3().crossVectors(v, new Vector3(0, 0, 1)).normalize()
  const p = (f, d = 0, z = 0) =>
    new Vector3(...wrist)
      .addScaledVector(v, f)
      .addScaledVector(side, d)
      .add(new Vector3(0, 0, z))
      .toArray()
  sweep(
    m,
    [
      [...p(-0.009), 0.022, 0.019],
      [...p(0.025), 0.039, 0.023],
      [...p(0.067), 0.034, 0.017],
      [...p(0.079), 0.019, 0.012],
    ],
    tint,
    12
  )
  nativePalm(m.shapes.at(-1), supporting(), 12, thumb)
  for (let i = -1.5; i < 2; i++) {
    m.curl(
      [p(0.054, i * 0.015), p(0.094, i * 0.018, 0.004), p(0.13 - 0.005 * i * i, i * 0.022, 0.015)],
      [0.012, 0.009, 0.004],
      tint,
      8,
      6
    )
    tubeDigit(m.shapes.at(-1), supporting(), thumb > 0 ? 2.5 - i : 2.5 + i)
  }
  m.curl(
    [p(0.015, 0.021 * thumb), p(0.046, 0.048 * thumb, 0.009), p(0.076, 0.055 * thumb, 0.02)],
    [0.016, 0.01, 0.004],
    tint,
    7,
    6
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
}

export function eastBank(w, { model, add, arm, portrait, source }) {
  const people = []
  for (const [i, pose] of trio.entries()) {
    const { x, z, yaw, skin, name, neck, face, size } = pose
    const root = new Group()
    root.name = name
    root.position.set(
      x,
      terrainY(w.ground, x, z) + (i === 0 ? 0.696 : 0.111 * size + (i === 1 ? 0.0134 : 0.0018)),
      z
    )
    w.scene.add(root)
    const floor = (u, v) => terrainY(w.ground, x + u, z + v) - root.position.y
    const tint = (x, y, z) =>
      color(skin).lerp(
        color(0x653827),
        clamp(0.14 - 0.22 * y - 0.12 * z + 0.09 * Math.cos(29 * x + 23 * y))
      )
    const m = model(w, name)
    figure(m, { hip: [0, 0, 0], neck, yaw, skin, size })
    m.curl([neck, blend(neck, face, 0.47), face], [size * 0.061, size * 0.053, size * 0.054], skin, 9, 12)
    for (const [j, foot] of pose.feet.entries())
      leg(m, floor, j ? 1 : -1, foot, !i, i === 1 && j === 1, yaw, size, tint)
    const body = add(m, root)
    const head = portrait(w, root, face, skin, size, i ? -1 : 1)
    const arms = []
    for (const [j, [elbow, wrist]] of pose.elbows.entries()) {
      const side = (j ? 1 : -1) * 0.157 * size,
        origin = [
          neck[0] * 0.848 + Math.cos(yaw) * side,
          neck[1] * 0.85,
          neck[2] * 0.85 - Math.sin(yaw) * side,
        ]
      const a = model(w, name + ' · ' + (j ? 'левая рука' : 'правая рука'))
      const local = (v) => v.map((n, k) => n - origin[k])
      arm(a, [0, 0, 0], local(elbow), local(wrist), tint)
      hand(a, local(wrist), local(elbow), j ? 1 : -1, tint)
      arms.push(add(a, root, origin))
    }
    if (i < 2)
      source(
        head,
        i ? 'reply' : 'call',
        i ? reply : call,
        i ? 'chuckle' : 'sigh',
        5.6,
        i ? 0.053 : 0.081,
        i ? 0.867 : 1.09,
        [0, -0.066, 0.095]
      )
    w.block?.(x - (i ? 0.205 : -0.134), z + 0.067, i ? 0.53 : 0.406)
    people.push({ body, head, arms })
  }
  w.animate.push((time) => {
    const t = cueOffset(time, call, 2.3),
      u = cueOffset(time, reply, 2)
    const show = pulse(t, -1.82, -0.217, 0.316, 2.152)
    const answer = pulse(u, -0.802, 0.211, 0.45, 1.364)
    const flutter = pulse(u, 0.038, 0.144, 0.168, 0.448) + 0.65 * pulse(u, 0.46, 0.588, 0.674, 0.848)
    const a = (time * TAU) / 16
    people[0].arms[0].rotation.z = 0.169 * show
    people[0].arms[1].rotation.z = 0.074 * pulse(t, -0.827, 0.716, 0.884, 1.63)
    people[0].head.rotation.set(
      0.413 + 0.207 * show,
      1.328 + 0.429 * answer,
      0.019 * Math.sin(a * 4),
      'YXZ'
    )
    people[1].arms[1].rotation.z = 0.197 * answer
    people[1].head.rotation.set(
      0.018 - 0.267 * answer - 0.065 * flutter,
      -1.014 - 0.207 * show,
      -0.123,
      'YXZ'
    )
    people[2].head.rotation.set(
      0.03 - 0.257 * answer,
      -1.103 - 0.739 * pulse(u, -0.081, 0.763, 1.22, 1.879),
      0.058 * Math.sin(3 * a),
      'YXZ'
    )
  })
  return people
}
