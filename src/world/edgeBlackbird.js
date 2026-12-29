import { MathUtils, Matrix4, Sphere, Vector3 } from 'three'
import { cuts } from '../foley.js'
import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { assign, attach, bind, pivot, pulse } from './rig.js'
import { sweep, tone } from './sculpt.js'

const ink = 0x151a1b
const slate = 0x252e35
const quill = 0x1c2327
const tarsus = 0x3d3a32
const horn = 0x2a2824
const period = 13.28
const callAt = 5.24
const callRate = 1.39
const callEnvelope = cuts.warble[2]
const chest = [-0.014, 0.043, 0]
const throat = [0.028, 0.083, 0]
const billHinge = [0.055, 0.105, 0]
const eye = [0.056, 0.117, 0.0156]
const tip = [0.099, 0.109, 0]

function plumage(m) {
  const dark = color(ink)
  const dusk = color(slate)
  const mixed = dark.clone()
  const body = sweep(
    m,
    [
      [-0.066, 0.01, 0, 0.003, 0.004],
      [-0.052, 0.015, 0, 0.014, 0.016],
      [-0.036, 0.028, 0, 0.024, 0.023],
      [-0.021, 0.041, 0, 0.028, 0.0265],
      [-0.006, 0.061, 0, 0.0265, 0.025],
      [0.009, 0.079, 0, 0.022, 0.021],
      [0.021, 0.094, 0, 0.019, 0.0176],
      [0.031, 0.107, 0, 0.0192, 0.017],
      [0.041, 0.112, 0, 0.0202, 0.0184],
      [0.052, 0.113, 0, 0.0176, 0.0173],
      [0.061, 0.111, 0, 0.0128, 0.0134],
      [0.068, 0.11, 0, 0.0064, 0.0084],
      [0.071, 0.11, 0, 0.0016, 0.0024],
    ],
    (x, y, z) =>
      mixed
        .copy(dark)
        .lerp(dusk, 0.18 + (0.39 * Math.abs(z)) / 0.027 + 0.09 * Math.sin(x * 137 + y * 143)),
    m.world.cpu ? 11 : 23
  )
  bind(body, 1, 3, (x) => MathUtils.smoothstep(x, 0.009, 0.04))
  bind(
    sweep(
      m,
      [
        [0.058, 0.111, 0, 0.0068, 0.0115],
        [0.07, 0.112, 0, 0.0054, 0.0077],
        [0.083, 0.1115, 0, 0.003, 0.0044],
        [...tip, 0.00028, 0.0004],
      ],
      horn,
      m.world.cpu ? 7 : 12
    ),
    3
  )
  bind(
    sweep(
      m,
      [
        [0.059, 0.1044, 0, 0.0037, 0.0086],
        [0.074, 0.1047, 0, 0.0023, 0.0057],
        [0.088, 0.1072, 0, 0.001, 0.0028],
        [0.096, 0.10865, 0, 0.00018, 0.00025],
      ],
      0x322f29,
      m.world.cpu ? 6 : 10
    ),
    10
  )
  for (const d of [-1, 1]) {
    const rim = [eye[0], eye[1], d * eye[2]]
    bind(m.oval(rim, [0.0057, 0.0049, 0.0026], 0x494641, [0, d * 0.17, 0.05], 14), 3)
    bind(
      m.oval([eye[0] + 0.00035, eye[1] + 0.0002, d * 0.0174], [0.0041, 0.004, 0.00165], 0x161516, [], 14),
      6
    )
    bind(
      m.oval(
        [eye[0] + 0.0014, eye[1] + 0.0017, d * 0.01895],
        [0.00096, 0.00104, 0.00055],
        0xa4a5a0,
        [],
        8
      ),
      6
    )
    bind(m.oval([0.072, 0.1138, d * 0.0066], [0.0015, 0.00065, 0.0005], ink, [], 8), 3)
  }
}

function wing(m, d) {
  const root = d < 0 ? 4 : 5
  const wrist = d < 0 ? 7 : 8
  const sides = m.world.cpu ? 6 : 10
  const start = m.shapes.length
  m.oval([-0.026, 0.051, 0.018 * d], [0.041, 0.015, 0.0105], slate, [0, 0, 0.88], 22)
  for (let i = 0; i < 7; i++) {
    const t = i / 6
    sweep(
      m,
      [
        [-0.008 + 0.012 * t, 0.068 - 0.017 * t, (0.025 - 0.002 * t) * d, 0.002, 0.002],
        [-0.029 - 0.006 * t, 0.048 - 0.012 * t, (0.03 - 0.003 * t) * d, 0.006, 0.0026],
        [-0.048 - 0.009 * t, 0.031 - 0.012 * t, (0.025 - 0.007 * t) * d, 0.0046, 0.0019],
        [-0.066 - 0.016 * t, 0.012 - 0.013 * t, (0.018 - 0.006 * t) * d, 0.00065, 0.0005],
      ],
      tone(i % 3 === 1 ? slate : quill, 0.95 + 0.18 * (1 - t)),
      sides
    )
  }
  for (let i = 0; i < 5; i++) {
    const t = i / 4
    sweep(
      m,
      [
        [0.008 - 0.013 * t, 0.078 - 0.019 * t, (0.019 + 0.006 * t) * d, 0.0026, 0.0016],
        [-0.003 - 0.017 * t, 0.065 - 0.017 * t, (0.0275 + 0.004 * t) * d, 0.0062, 0.0025],
        [-0.024 - 0.016 * t, 0.047 - 0.016 * t, (0.032 - 0.002 * t) * d, 0.00085, 0.00065],
      ],
      tone(slate, 1.05 - 0.13 * t),
      sides
    )
  }
  for (const g of m.shapes.slice(start))
    bind(g, root, wrist, (x) => MathUtils.smoothstep(-x, 0.023, 0.065))
}

function tail(m) {
  const sides = m.world.cpu ? 6 : 9
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = d * (0.0025 + 0.0045 * i)
      bind(
        sweep(
          m,
          [
            [-0.048, 0.02 + 0.001 * i, z, 0.0034, 0.0058],
            [-0.069, 0.002 + 0.001 * i, z + 0.003, 0.003, 0.006],
            [-0.092, -0.026 + 0.001 * i, z + 0.006, 0.0025, 0.0054],
            [-0.114 + i * 0.0034, -0.063 + i * 0.004, z + 0.008, 0.00165, 0.0037],
            [-0.117 + i * 0.0034, -0.066 + i * 0.004, z + 0.008, 0.00045, 0.0015],
          ],
          tone(quill, 0.75 + i * 0.11),
          sides
        ),
        9
      )
    }
  }
}

function paw(m, d, level) {
  const steps = m.world.cpu ? 15 : 13
  const z = d * 0.012
  const start = m.shapes.length
  const conform = (g) => {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + level(p.getX(i), p.getZ(i)) + 0.00031)
    g.computeVertexNormals()
    return g
  }
  const shin = conform(
    m.curl(
      [
        [-0.022, 0.032, z * 1.12],
        [-0.014, 0.015, z * 1.05],
        [-0.008, 0.007, z],
        [-0.006, 0.003, z],
      ],
      [0.0047, 0.003, 0.002, 0.0018],
      tarsus,
      steps,
      8
    )
  )
  bind(shin, 0, 1, (_, y) => MathUtils.smoothstep(y, 0.006, 0.024))
  conform(m.oval([-0.0055, 0.00315, z], [0.0042, 0.0026, 0.0028], tarsus, [], 12))
  for (const [x, dz] of [
    [0.012, -0.008],
    [0.017, 0.001],
    [0.011, 0.009],
    [-0.016, 0.005],
  ]) {
    const back = x < 0 ? -1 : 1
    const end = z + d * dz
    conform(
      m.curl(
        [
          [-0.006, 0.0026, z],
          [x * 0.37, 0.00275, z + d * dz * 0.62],
          [x * 0.8, 0.00205, end],
          [x, 0.00157, end],
        ],
        [0.00158, 0.00144, 0.00127, 0.00105],
        tarsus,
        steps,
        7
      )
    )
    conform(
      m.curl(
        [
          [x - 0.0006 * back, 0.00164, end],
          [x + 0.002 * back, 0.0016, end],
          [x + 0.00325 * back, 0.00022, end],
        ],
        [0.00114, 0.00072, 0.00014],
        horn,
        m.world.cpu ? 13 : 8,
        6
      )
    )
  }
  assign(m, start, 0)
}

export function edgeBlackbird(w, seat) {
  const perch = seat.birdPerch
  const local = new Matrix4().makeRotationY(2.91).setPosition(0.009, 0, -0.004)
  const frame = new Matrix4()
  const point = new Vector3()
  const inverse = new Matrix4()
  const target = new Vector3()
  const world = new Matrix4()
  const m = new Model(w, seat.u, seat.v, 'У края сада · тёмная птица на волосах')
  plumage(m)
  tail(m)
  // Fit the toes once in the skull frame that follows the animated head.
  const level = (x, z) => {
    point.set(x, 0, z).applyMatrix4(local)
    return perch.heightAt(point.x, point.z)
  }
  for (const d of [-1, 1]) {
    wing(m, d)
    paw(m, d, level)
  }
  const o = m.place(1, 0, 0, 0)
  o.material = w.coat
  o.boundingSphere = new Sphere(new Vector3(-0.009, 0.039, 0), 0.171)
  const a = attach(w, o, pose, {
    beast: {
      kind: 'bird',
      reach: eye[0],
      eye: eye[1],
      voice: ['warble', 6, 0.07, period, callRate],
      voicePoint: [0.096, 0.109, 0],
      voiceJoint: 3,
      voiceCue: [period, callAt],
    },
  })
  o.actor = a
  let visitor

  function pose(_, t, eyePosition) {
    visitor = eyePosition
  }

  function follow(t) {
    perch.frame(world).multiply(local)
    frame.copy(w.scene.matrixWorld).invert().multiply(world).decompose(o.position, o.quaternion, o.scale)
    o.updateMatrixWorld(true)
    const { b } = a
    const phase = MathUtils.euclideanModulo(t, period)
    const sample = 20 * callRate * (phase - callAt)
    const mark = Math.floor(sample)
    const chirp = MathUtils.lerp(callEnvelope[mark] ?? 0, callEnvelope[mark + 1] ?? 0, sample - mark)
    const singing = pulse(phase, callAt - 0.036, callAt + 0.15, callAt + 1.8, callAt + 2.39)
    const settle = pulse(phase, 9.35, 9.63, 9.97, 10.48)
    const breath = 0.00065 * Math.sin((TAU * 6 * phase) / period)
    const glance = pulse(t - (a.noticedAt ?? -20), 0, 0.34, 1.07, 1.83)
    let yaw = 0
    let pitch = 0
    if (glance && visitor) {
      target.copy(visitor).applyMatrix4(inverse.copy(world).invert()).sub(point.fromArray(throat))
      // Relax the turn behind the nape and when the visitor is directly overhead.
      const bearing = Math.atan2(-target.z, target.x)
      const radius = Math.hypot(target.x, target.z)
      const visibility =
        MathUtils.smoothstep(radius, 0, 0.42) * (1 - MathUtils.smoothstep(Math.abs(bearing), 1.91, 2.48))
      yaw = glance * visibility * MathUtils.clamp(bearing, -0.76, 0.76)
      pitch = glance * MathUtils.clamp(Math.atan2(target.y, radius), -0.21, 0.25)
    }
    pivot(
      b[1],
      b[0],
      chest,
      0.035 * settle,
      0,
      0.029 * singing - 0.034 * settle,
      0,
      breath + 0.0014 * chirp
    )
    pivot(
      b[3],
      b[1],
      throat,
      0,
      yaw + 0.055 * Math.sin((TAU * 2 * phase) / period),
      pitch + 0.066 * singing
    )
    pivot(b[10], b[3], billHinge, 0, 0, -0.21 * chirp)
    const shut =
      0.87 * Math.max(pulse(phase, 2.83, 2.898, 2.95, 3.062), pulse(phase, 10.71, 10.778, 10.82, 10.952))
    b[6]
      .makeScale(1, 1 - shut, 1)
      .setPosition(0, eye[1] * shut, 0)
      .premultiply(b[3])
    for (const d of [-1, 1]) {
      const root = d < 0 ? 4 : 5
      pivot(
        b[root],
        b[1],
        [0.002, 0.068, d * 0.019],
        d * settle * 0.12,
        d * settle * 0.17,
        settle * 0.035
      )
      pivot(b[d < 0 ? 7 : 8], b[root], [-0.041, 0.041, d * 0.025], d * settle * 0.058)
    }
    pivot(
      b[9],
      b[1],
      [-0.049, 0.021, 0],
      0.025 * settle,
      0.022 * settle,
      0.029 * settle - 0.028 * singing
    )
  }
  follow(0)
  ;(w.afterHands ??= []).push(follow)
  return o
}
