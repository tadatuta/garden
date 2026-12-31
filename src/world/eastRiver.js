import { supporting } from './cast.js'
import { deferSpan, tubeDigit } from './nativeSpan.js'
import { nativePad, nativePalm } from './nativeHand.js'
// Right bank, full reproduction at (27415,6080), 2220 x 985. Keep the
// swimmers' relative sizes. The hidden legs fold back in the shallow channel.
import { Group, MathUtils, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { color, clamp, TAU } from '../paint.js'
import { Model } from './art.js'
import { X, Z } from './map.js'
import { rings, sweep, blend } from './sculpt.js'
import { figure } from './towerFigures.js'
import { riverFace } from './riverFaces.js'
import { pulse } from './rig.js'
import { cueCycle, cueOffset, cueSpeed } from './events.js'
import { seedOf } from './identity.js'
import { cuts } from '../foley.js'
import { rippleFragment } from './ripples.js'
import { eastKnight } from './eastKnight.js'
import { eastBank } from './eastBank.js'

const { sin, cos } = Math
const period = 16
// The library's huff has no mouth track. RMS of the existing 1.63 s
// take at 32.224 in foley.mp3, in the same 50 ms windows as the sigh.
const huff = [
  0.35, 0.14, 0.12, 0.1, 0.19, 0.19, 0.33, 0.52, 0.43, 0.13, 0.1, 0.08, 0.14, 0.1, 0.12, 0.19, 0.23, 0.17,
  0.16, 0.11, 0.61, 0.93, 1, 0.41, 0.13, 0.31, 0.28, 0.21, 0.21, 0.36, 0.34, 0.05, 0.01,
]

// Move the lower lip with the sampled take, including its small variation
// in playback speed. Both curves return to the original vertex positions.
function expression(w, head, swimmer) {
  const { position: p, color: c } = head.geometry.attributes
  const blinkAt = 0.62 + (seedOf(head.name) % 101) / 34
  const features = []
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)),
      y = p.getY(i),
      z = p.getZ(i)
    if (z < 0.042) continue
    const jaw = clamp((0.061 - x) / 0.037) * clamp((-y - 0.063) / 0.008) * clamp((z - 0.042) / 0.029)
    const eyelid =
      clamp((0.031 - Math.abs(x - 0.037)) / 0.011) *
      clamp((0.02 - Math.abs(y + 0.009)) / 0.01) *
      clamp((z - 0.072) / 0.009)
    if (eyelid && c.getX(i) > 0.58 && c.getY(i) > 0.4)
      c.setXYZ(i, c.getX(i) * 0.56, c.getY(i) * 0.56, c.getZ(i) * 0.56)
    if (swimmer && x < 0.031 && Math.abs(y + 0.067) < 0.014 && c.getX(i) > 0.2)
      c.setXYZ(i, c.getX(i) * 0.31, c.getY(i) * 0.31, c.getZ(i) * 0.31)
    if (jaw || eyelid) features.push([i, y, -jaw * 0.011, eyelid * (-0.009 - y) * 0.91])
  }
  let last = 0
  w.animate.push((time) => {
    const blink = pulse((time % 4) - blinkAt, -0.084, -0.014, 0.013, 0.115)
    const f = head.userData.foley
    let open = 0
    if (f) {
      const cycle = cueCycle(time, ...f.cue)
      const cursor = cueOffset(time, f.cue) * 20 * f.profile[4] * cueSpeed(f.cueSeed, cycle)
      const i = Math.floor(cursor),
        curve = f.profile[0] === 'huff' ? huff : cuts[f.profile[0]][2]
      open = (curve[i] || 0) * (1 - cursor + i) + (curve[i + 1] || 0) * (cursor - i)
      // The first 50 ms window already contains the huff. Ease into it
      // from the closed resting jaw without moving the later peaks.
      if (i === 0) open *= MathUtils.smoothstep(cursor, 0, 1)
    }
    if (!(open || blink || last)) return
    last = open + blink
    for (const [i, y, dy, by] of features) p.setY(i, y + dy * open + by * blink)
    p.needsUpdate = true
  })
}
const stroke = [period, 3.2],
  breath = [period, 4.16],
  lift = [period, 6.28],
  turn = [period, 9.5]
const model = (w, name) => new Model(w, 1300, 308, name)
function add(m, parent, at = [0, 0, 0]) {
  const o = m.place()
  parent.add(o)
  o.position.set(...at)
  return o
}
function source(o, key, cue, sound, range, gain, rate, point) {
  o.userData.foley = {
    key: 'rivers/east-' + key,
    cueSeed: seedOf('rivers/east-' + key),
    cue,
    point,
    profile: [sound, range, gain, cue[0], rate],
  }
}
function portrait(w, body, p, skin, scale, glance, swimmer = false) {
  const m = model(w, body.name + ' · лицо')
  riverFace(m, skin, 0x191615, glance)
  // Tiny clumped highlights break the outline of the close black curls.
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4,
      r = Math.sqrt((i + 0.5) / 20)
    m.oval(
      [0.082 * r * sin(a), 0.131 - 0.075 * r * r - 0.018 * r * cos(a), -0.013 + 0.094 * r * cos(a)],
      [0.026, 0.019, 0.028],
      i % 3 === 2 ? 0x281d1b : 0x201a16,
      [],
      9
    )
  }
  const head = add(m, body, p)
  head.scale.setScalar(scale)
  expression(w, head, swimmer)
  return head
}

function amber(w, parent) {
  const m = model(w, 'Янтарная скорлупа в правом рукаве')
  // Turn the outer wall back on itself. The rising cleft in front and
  // the shallower back rim leave a real opening for the lifted pearl.
  const profile = [
    [-0.926, 0.411, 0, 0, 0],
    [-0.919, 0.413, 0.133, 0.127, 0],
    [-0.862, 0.428, 0.337, 0.321, -0.012],
    [-0.761, 0.453, 0.516, 0.481, -0.026],
    [-0.53, 0.495, 0.654, 0.593, -0.065],
    [-0.262, 0.518, 0.732, 0.67, -0.128],
    [0.012, 0.534, 0.753, 0.703, -0.189],
    [0.27, 0.522, 0.736, 0.685, -0.27],
    [0.5, 0.514, 0.703, 0.655, -0.355],
    [0.74, 0.482, 0.697, 0.62, -0.409],
    [0.94, 0.451, 0.66, 0.576, -0.456],
    [1.065, 0.413, 0.605, 0.55, -0.495],
    [1.068, 0.412, 0.594, 0.538, -0.49],
    [1.047, 0.418, 0.586, 0.526, -0.485],
  ]
  const n = w.cpu ? 40 : 72
  const rows = profile.concat(
    profile
      .slice(0, -3)
      .reverse()
      .map(([x, y, h, d, s]) => [x + 0.035, y, 0.947 * h, 0.947 * d, s])
  )
  const skin = rings(
    m,
    rows.length,
    n,
    (j, t) => {
      const [x, y, h, d, s] = rows[j],
        a = -sin(t),
        b = cos(t)
      const lip = clamp(x) * Math.max(0, b) ** 2
      return [x + s * a - 0.57 * lip, y + h * a, d * b - 0.036 * x]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      const grain = 0.039 * sin(33 * y + 19 * x) * cos(21 * z - 6 * x)
      if (j >= 13)
        return color(0x622610).lerp(color(0xe39031), clamp(0.49 + 0.4 * y + grain - 0.38 * z - 0.27 * x))
      const sheen = Math.exp(-(((x + 0.21 - 0.41 * y) / 0.113) ** 2 + ((y - 0.732) / 0.318) ** 2))
      return color(0x863718)
        .lerp(color(0xe59430), clamp(0.52 + 0.18 * y - 0.26 * x + grain))
        .lerp(color(0xffedbd), j === 11 ? 0.66 : 0.85 * sheen)
    }
  )
  m.wash(skin, [1292.2, 289.8, 14.8, 16.6], 0.125)
  m.curl(
    [
      [-0.804, 0.75, 0],
      [-0.93, 0.804, 0],
      [-1.018, 0.874, 0],
      [-1.089, 0.919, -0.015],
    ],
    [0.034, 0.015, 0.01, 0.004],
    0x773621,
    15,
    9
  )
  m.oval([-1.079, 0.91, -0.007], [0.062, 0.022, 0.036], 0x96321f, [0, 0.37, -0.84], 14)
  return add(m, parent)
}

function arm(m, shoulder, elbow, wrist, tint) {
  const cut = (a, b, k, r, d = r) => [...blend(a, b, k), r, d]
  sweep(
    m,
    [
      cut(shoulder, elbow, -0.114, 0.018),
      cut(shoulder, elbow, 0.046, 0.066, 0.063),
      cut(shoulder, elbow, 0.313, 0.059),
      cut(shoulder, elbow, 0.795, 0.043),
      cut(shoulder, elbow, 1, 0.039),
      cut(elbow, wrist, 0.225, 0.046, 0.041),
      cut(elbow, wrist, 0.713, 0.03),
      cut(elbow, wrist, 1, 0.023, 0.027),
    ],
    tint,
    m.world.cpu ? 9 : 14
  )
  deferSpan(m.shapes.at(-1), supporting(), 0, m.world.cpu ? 9 : 14, 0, 7, 4)
}

function wake(w, position) {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { strength: { value: 0 } },
    vertexShader: `varying vec2 p,place;varying float amp;uniform float strength;
    void main(){p=uv-.5;amp=strength;vec4 hit=modelMatrix*vec4(position,1.);
    place=hit.xz;gl_Position=projectionMatrix*viewMatrix*hit;}`,
    fragmentShader: rippleFragment,
  })
  const ring = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material)
  ring.name = 'Волна от пальцев'
  ring.position.copy(position)
  ring.position.y = 0.008
  w.scene.add(ring)
  return (dt) => {
    ring.visible = dt >= 0 && dt < 2.3
    const r = 0.087 + Math.max(0, dt) * 0.496
    ring.scale.set(r, 1, r * 0.84)
    material.uniforms.strength.value = 0.82 * pulse(dt, 0, 0.165, 0.33, 2.3)
  }
}

function tow(w, parent) {
  const m = model(w, 'Пловец у черенка')
  const skin = 0x433934
  const hip = [-1.503, 0.021, 0.015],
    neck = [-1.826, 0.701, 0],
    face = [-1.917, 0.831, 0.014]
  const tint = (x, y, z) =>
    color(0x2c211e).lerp(color(0x735848), clamp(0.31 + 0.4 * y + 0.27 * z + 0.13 * cos(x * 23 - y * 11)))
  figure(m, {
    hip,
    neck,
    skin,
    yaw: 0.38,
    legs: [
      [
        [-1.766, -0.236, -0.226],
        [-1.433, -0.185, -0.435],
        [-1.281, -0.156, -0.541],
      ],
      [
        [-1.612, -0.296, 0.346],
        [-1.214, -0.24, 0.42],
        [-1.041, -0.226, 0.441],
      ],
    ],
  })
  m.curl([neck, blend(neck, face, 0.35), face], [0.06, 0.057, 0.058], tint, 9, 12)
  arm(m, [-1.64, 0.658, -0.035], [-1.299, 0.741, -0.055], [-1.031, 0.825, 0.023], tint)
  m.oval([-0.993, 0.842, 0.038], [0.055, 0.033, 0.026], tint, [0, 0, 0.45], 14)
  nativePad(m.shapes.at(-1), supporting())
  // Four fingertips hook around the stalk, thumb on the near side.
  for (let i = 0; i < 4; i++) {
    const x = -1.013 + i * 0.016,
      y = 0.879 - i * 0.012
    m.curl(
      [
        [x - 0.019, y - 0.018, 0.04],
        [x, y + 0.025, 0.03],
        [x + 0.012, y + 0.031, -0.013],
        [x + 0.005, y - 0.006, -0.03],
      ],
      [0.011, 0.009, 0.01, 0.006],
      tint,
      9,
      6
    )
    tubeDigit(m.shapes.at(-1), supporting(), 4 - i)
  }
  m.curl(
    [
      [-1.018, 0.85, 0.04],
      [-0.992, 0.819, 0.042],
      [-0.958, 0.818, 0.032],
    ],
    [0.018, 0.012, 0.006],
    tint,
    9,
    7
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  const o = add(m, parent)
  const head = portrait(w, o, face, skin, 1.01, 1, true)
  source(head, 'breath', breath, 'huff', 7, 0.089, 0.87, [0, -0.065, 0.111])
  const paddle = model(w, 'Кисть у воды')
  const shoulder = [-1.952, 0.551, 0.078]
  arm(paddle, [0, 0, 0], [-0.245, -0.276, 0.058], [-0.496, -0.442, 0.072], tint)
  paddle.oval([-0.534, -0.471, 0.073], [0.063, 0.034, 0.024], tint, [0, 0, 0.624])
  nativePad(paddle.shapes.at(-1), supporting())
  for (let j = 0; j < 4; j++) {
    const x = -0.568 + 0.012 * j,
      y = -0.47 - 0.013 * j
    paddle.curl(
      [
        [x, y, 0.069],
        [x - 0.035, y - 0.016, 0.081],
        [x - 0.078 + 0.011 * j, -0.511 - 0.013 * j, 0.091],
      ],
      [0.012, 0.009, 0.004],
      tint,
      9,
      6
    )
    tubeDigit(paddle.shapes.at(-1), supporting(), j + 1)
  }
  paddle.curl(
    [
      [-0.523, -0.459, 0.07],
      [-0.56, -0.44, 0.069],
      [-0.615, -0.446, 0.073],
    ],
    [0.017, 0.011, 0.004],
    tint,
    7,
    6
  )
  tubeDigit(paddle.shapes.at(-1), supporting(), 0)
  const hand = add(paddle, o, shoulder)
  // Measure first contact on the actual mesh on each detail level.
  const pos = hand.geometry.attributes.position
  let angle = 1,
    tip
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      r = Math.hypot(x, y)
    if (x > -0.5 || r < shoulder[1]) continue
    const hit = Math.asin(shoulder[1] / r) - Math.atan2(-y, -x)
    if (hit < angle) {
      angle = hit
      tip = [x, y, pos.getZ(i)]
    }
  }
  source(hand, 'paddle', stroke, 'sluice', 6, 0.089, 1.48, tip)
  hand.rotation.z = angle
  const ring = wake(w, hand.localToWorld(hand.position.clone().fromArray(tip)))
  w.animate.push((t) => {
    const dt = cueOffset(t, stroke, 2)
    hand.rotation.z =
      angle +
      0.098 * (2 * pulse(dt, -0.38, 0.38, 0.71, 1.87) - 1) -
      0.065 * pulse(dt, -1.9, -1.42, -1.23, -0.78)
    hand.rotation.y = 0.12 * pulse(dt, 0.01, 0.69, 0.865, 2.29)
    ring(dt)
    const look = pulse(dt, 0.21, 1.04, 2.2, 4.1)
    head.rotation.set(-0.23 + 0.208 * look + 0.034 * sin((TAU * t) / 4), 1.04 + 0.26 * look, 0.18, 'YXZ')
  })
  return { o, head, hand }
}

function pearl(w, parent) {
  const m = model(w, 'Поднимающий синий шар')
  const skin = 0x30281e
  const hip = [1.132, -0.108, 0.234],
    neck = [1.018, 0.413, 0.247],
    face = [0.973, 0.515, 0.281]
  const centre = [0.982, 1.319, 0.265],
    radius = 0.231
  figure(m, {
    hip,
    neck,
    size: 0.837,
    skin,
    yaw: -0.24,
    legs: [
      [
        [1.056, -0.25, 0.584],
        [1.364, -0.22, 0.681],
        [1.489, -0.182, 0.708],
      ],
      [
        [1.574, -0.226, 0.325],
        [1.594, -0.18, 0.664],
        [1.645, -0.126, 0.792],
      ],
    ],
  })
  m.curl([neck, blend(neck, face, 0.4), face], [0.059, 0.05, 0.046], skin, 8, 11)
  const tint = (x, y, z) =>
    color(0x291c1a).lerp(color(0x694534), clamp(0.024 + 0.49 * y + 0.104 * cos(x * 45 + y * 12)))
  for (const d of [-1, 1]) {
    const arc = (a, z, r = 0.244) => {
      const t = Math.sqrt(r * r - z * z)
      return [centre[0] + d * t * sin(a), centre[1] - t * cos(a), centre[2] + z]
    }
    const wrist = arc(0.713, 0.01, 0.288)
    arm(
      m,
      [1.031 + 0.143 * d, 0.338, 0.248 + 0.036 * d],
      [1.004 + 0.218 * d, 0.733, 0.244 + 0.075 * d],
      wrist,
      tint
    )
    sweep(
      m,
      [
        [...wrist, 0.028],
        [...arc(0.757, 0.005, 0.265), 0.038, 0.039],
        [...arc(0.918, 0, 0.261), 0.025, 0.046],
        [...arc(1.02, 0, 0.253), 0.017, 0.042],
      ],
      tint,
      12
    )
    nativePalm(m.shapes.at(-1), supporting(), 12, d)
    for (let i = -2; i <= 1; i++) {
      const z = i * 0.021 + 0.01
      const end = 1.52 - 0.041 * i * i
      m.curl(
        [arc(0.975, z, 0.252), arc(1.16, z), arc(1.31, z, 0.244), arc(end, z, 0.241)],
        [0.013, 0.011, 0.009, 0.006],
        tint,
        12,
        7
      )
      tubeDigit(m.shapes.at(-1), supporting(), 2 - i)
    }
    m.curl(
      [arc(0.728, 0.028, 0.267), arc(0.807, 0.064, 0.252), arc(0.972, 0.093, 0.245)],
      [0.019, 0.014, 0.007],
      tint,
      12,
      7
    )
    tubeDigit(m.shapes.at(-1), supporting(), 0)
  }
  const o = add(m, parent, [0.118, 0, 0.325])
  const head = portrait(w, o, face, skin, 0.867, -1, true)
  source(head, 'pearl', lift, 'sigh', 7.5, 0.099, 1.16, [0, -0.055, 0.086])
  const b = model(w, 'Шар цвета индиго')
  const orb = b.oval(
    [0, 0, 0],
    [radius, radius, radius],
    (x, y, z) => {
      const glint = Math.exp(-(((x - 0.043) / 0.065) ** 2 + ((y - 0.107 + 0.38 * x) / 0.032) ** 2))
      return color(0x091720)
        .lerp(color(0x1f637b), clamp(0.28 + 1.48 * y - 0.85 * x + 0.095 * cos(y * 131 + x * 42)))
        .lerp(color(0xe3f1df), 0.91 * glint * clamp(8 * z))
    },
    [],
    44
  )
  b.wash(orb, [1314.7, 285.5, 5.5, 5.9], 0.13)
  const ball = add(b, o, centre)
  w.animate.push((t) => {
    const dt = cueOffset(t, lift, 2)
    const raise = pulse(dt, -0.56, 0.65, 1.32, 3.56)
    o.position.y =
      0.017 * sin((TAU * t) / 4) - 0.035 * pulse(dt, -1.55, -0.77, -0.43, 0.28) + 0.077 * raise
    head.rotation.set(
      -0.11 - 0.396 * raise,
      -0.47 + 0.352 * pulse(dt, -1.86, -0.11, 1.89, 4.44),
      0.149,
      'YXZ'
    )
    ball.rotation.y = 0.17 * raise
  })
  return { o, head, ball }
}

export function eastRiver(w) {
  const group = new Group()
  group.name = 'Правый рукав'
  group.position.set(X(1300), 0, Z(308))
  w.scene.add(group)
  const fruit = amber(w, group)
  const pull = tow(w, group)
  const lift = pearl(w, group)
  const knight = eastKnight(w, group, { model, add, source, turn, arm })
  for (const [x, z, r] of [
    [-1.95, 0.02, 0.75],
    [0.05, 0, 1.1],
    [1.208, 0.24, 0.674],
    [2.653, 0.461, 0.78],
    [3.58, 0.462, 0.737],
  ]) {
    w.block?.(group.position.x + x, group.position.z + z, r)
  }
  const bank = eastBank(w, { model, add, arm, portrait, source })
  return { group, fruit, pull, lift, knight, bank }
}
