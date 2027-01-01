import * as T from 'three'
import { clamp, color, mix } from '../paint.js'
import { Model, ink, ivory } from './art.js'
import { assign, bind, blink, drift, pivot, pulse, random } from './rig.js'
import { rings, sweep, surfaceSampler } from './sculpt.js'
import { animateModel } from './wildlife.js'

const sides = [-1, 1]
const smooth = T.MathUtils.smoothstep
const umber = color(0x292319),
  tawny = color(0x675333),
  maskShadow = color(0x45372b),
  maskLight = color(0x8e795b),
  pad = 0x574635
function pelt(x, y, z) {
  const stroke = Math.sin(93 * x - 38 * y + 12 * z) * Math.cos(97 * z + 27 * y)
  const knee = Math.exp(-(((x + 0.777) / 0.17) ** 2 + ((y - 4.191) / 0.048) ** 2))
  const turn = smooth(Math.abs(z), 0.18, 0.3)
  return umber
    .clone()
    .lerp(tawny, clamp(0.28 + 0.11 * stroke + 0.14 * Math.cos(12 * x - 5 * y) + 0.33 * knee * turn))
}

// Keep the underside, knuckles and individual foot pads on the actual
// triangles of the elephant. The two meshes share a local coordinate frame.
function fitSeat(m, elephant) {
  const {
    attributes: { position },
    index,
  } = elephant.geometry
  const back = new T.BufferGeometry()
  back.setAttribute('position', position.clone()).rotateX(Math.PI / 2)
  const patch = []
  for (let i = 0; i < index.count; i += 3) {
    const k = index.getX(i)
    if (position.getY(k) > 3 && position.getX(k) < 0.3 && Math.abs(position.getZ(k)) < 1)
      patch.push(k, index.getX(i + 1), index.getX(i + 2))
  }
  back.setIndex(patch)
  const height = surfaceSampler(back, -0.8, 0.8)
  for (const g of m.shapes) {
    const p = g.attributes.position
    let changed = false
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      if (y >= 4.25) continue
      const bend = 1 - smooth(y, 4.025, 4.25)
      p.setY(i, Math.max(y, 3.901) + (height(x, -z, 3.9) - 3.9) * bend)
      changed = true
    }
    if (changed) g.computeVertexNormals()
  }
}

// Brush strokes grow tangent to the nape, cheeks and limbs. Take both
// root colour and direction from the underlying sculpture.
function locks(m, g, flow, length) {
  const { position: p, normal: n, color: c } = g.attributes
  const root = new T.Vector3(),
    normal = new T.Vector3(),
    comb = new T.Vector3()
  const stride = m.world.cpu ? 3 : 2
  for (let i = 1; i < p.count; i += stride) {
    root.fromBufferAttribute(p, i)
    if (root.y < 4.03) continue
    normal.fromBufferAttribute(n, i)
    comb.fromArray(flow).addScaledVector(normal, -comb.dot(normal))
    if (comb.lengthSq() < 0.16) continue
    const f = random(i, 3)
    comb
      .normalize()
      .applyAxisAngle(normal, 0.44 * (random(i, 16) - 0.5))
      .multiplyScalar(length * (0.57 + 0.55 * f))
    const at = (u, d) => root.clone().addScaledVector(comb, u).addScaledVector(normal, d).toArray()
    const col = new T.Color().fromBufferAttribute(c, i).multiplyScalar(0.78 + 0.59 * random(i, 9))
    m.curl(
      [at(0, -0.005), at(0.43, 0.003), at(1, -0.003)],
      [0.003, 0.004 + 0.004 * f, 0.0004],
      () => col,
      5,
      4
    )
  }
}

function body(m, mount) {
  const start = m.shapes.length
  const rows = [
    [3.9, -1.03, 0.014, 0.01],
    [3.9, -1.03, 0.136, 0.126],
    [3.926, -1.032, 0.195, 0.178],
    [4.006, -1.015, 0.244, 0.216],
    [4.1, -0.96, 0.294, 0.223],
    [4.211, -0.914, 0.301, 0.207],
    [4.306, -0.89, 0.291, 0.203],
    [4.398, -0.837, 0.278, 0.21],
    [4.486, -0.795, 0.243, 0.193],
    [4.55, -0.765, 0.195, 0.161],
    [4.587, -0.709, 0.144, 0.124],
    [4.61, -0.68, 0.022, 0.02],
  ]
  const trunk = rings(
    m,
    rows.length,
    26,
    (i, t) => {
      const [y, x, r, w] = rows[i]
      return [x + r * Math.sin(t), y, w * Math.cos(t)]
    },
    pelt
  )
  locks(m, trunk, [-0.61, -1, 0.02], 0.091)
  for (const g of m.shapes.slice(start)) bind(g, 1, 4, (_, y) => smooth(y, 4.026, 4.41))
  for (const d of sides) {
    // High folded knee, a narrow heel tucked under the thigh.
    const haunch = sweep(
      m,
      [
        [-1.053, 4, 0.094 * d, 0.049],
        [-0.993, 4.023, 0.155 * d, 0.102, 0.081],
        [-0.893, 4.077, 0.207 * d, 0.126, 0.102],
        [-0.797, 4.152, 0.235 * d, 0.123, 0.089],
        [-0.744, 4.202, 0.251 * d, 0.096, 0.073],
        [-0.707, 4.235, 0.253 * d, 0.059, 0.052],
        [-0.68, 4.256, 0.254 * d, 0.005],
      ],
      pelt,
      14
    )
    locks(m, haunch, [-1, -0.56, 0], 0.071)
    const shin = sweep(
      m,
      [
        [-0.731, 4.246, 0.25 * d, 0.025],
        [-0.717, 4.221, 0.255 * d, 0.055],
        [-0.705, 4.175, 0.26 * d, 0.071],
        [-0.722, 4.12, 0.271 * d, 0.067],
        [-0.767, 4.07, 0.271 * d, 0.063],
        [-0.818, 4.017, 0.262 * d, 0.052],
        [-0.853, 3.972, 0.252 * d, 0.039],
        [-0.867, 3.949, 0.251 * d, 0.032],
        [-0.867, 3.935, 0.251 * d, 0.014],
      ],
      pelt,
      14
    )
    locks(m, shin, [-0.73, -1, 0], 0.056)
    const shoulder = m.shapes.length
    const x = d > 0 ? -0.36 : -0.417,
      z = d > 0 ? 0.223 : 0.196
    const arm = sweep(
      m,
      [
        [-0.826, 4.431, 0.118 * d, 0.017],
        [-0.773, 4.407, 0.15 * d, 0.075],
        [-0.704, 4.36, 0.187 * d, 0.079],
        [-0.647, 4.294, 0.209 * d, 0.069],
        [-0.596, 4.237, 0.234 * d, 0.058],
        [-0.554, 4.19, 0.248 * d, 0.061],
        [x - 0.125, 4.137, 0.244 * d, 0.057],
        [x - 0.067, 4.06, z * d, 0.044],
        [x - 0.022, 3.991, z * d, 0.035],
        [x, 3.941, z * d, 0.029],
      ],
      pelt,
      14
    )
    locks(m, arm, [0.56, -1, 0], 0.067)
    // The shoulder moves with the ribcage, the wrists stay planted.
    for (const g of m.shapes.slice(shoulder)) bind(g, 1, 4, (_, y) => smooth(y, 4.036, 4.348))
    for (const hind of [false, true]) {
      const u = hind ? -0.868 : x,
        side = hind ? 0.251 : z
      m.oval([u + 0.031, 3.931, side * d], [hind ? 0.084 : 0.063, 0.033, 0.049], pad, [0, 0, -0.085], 18)
      for (let j = 0; j < 5; j++) {
        const thumb = j === 4
        const l = (hind && !thumb ? 0.011 : 0) + [0.073, 0.084, 0.08, 0.06, 0.046][j]
        const spread = thumb ? -0.028 : (j - 1.5) * 0.018
        const splay = thumb ? (hind ? 2.25 : 1.15) : 0.54
        const toe = (t) => [
          u + (thumb ? 0.018 : 0.054) + l * t,
          3.921 + 0.009 * Math.sin(t * Math.PI) - 0.019 * t,
          d * (side + spread * (1 + splay * t)),
        ]
        const width = thumb ? 0.014 : 0.011
        m.curl([0, 0.39, 0.77, 1].map(toe), [width, width * 0.9, width * 0.77, width * 0.33], pad, 9, 6)
      }
    }
  }
  const tail = m.curl(
    [
      [-1.109, 4.06, 0],
      [-1.309, 3.98, -0.039],
      [-1.504, 3.957, -0.161],
      [-1.637, 3.951, -0.327],
      [-1.633, 3.947, -0.503],
      [-1.552, 3.956, -0.569],
    ],
    [0.054, 0.045, 0.036, 0.029, 0.02, 0.004],
    pelt,
    25,
    9
  )
  bind(tail, 1, 3, (x) => smooth(-x, 1.18, 1.55))
  assign(m, start, 1)
  fitSeat(m, mount)
}

function portrait(m) {
  const start = m.shapes.length
  const skull = m.oval(
    [-0.644, 4.577, 0],
    [0.213, 0.216, 0.197],
    pelt,
    [0, 0, -0.18],
    m.world.cpu ? 42 : 29
  )
  locks(m, skull, [-1, -0.43, 0], 0.066)
  // A narrow dark mask with a lighter muzzle and lower eyelid.
  const rows = [
    [4.39, -0.454, 0.043, 0.038],
    [4.425, -0.437, 0.094, 0.099],
    [4.475, -0.442, 0.118, 0.139],
    [4.518, -0.464, 0.122, 0.163],
    [4.57, -0.472, 0.105, 0.155],
    [4.613, -0.471, 0.116, 0.157],
    [4.647, -0.483, 0.108, 0.149],
    [4.677, -0.497, 0.081, 0.122],
    [4.707, -0.525, 0.043, 0.051],
    [4.722, -0.54, 0.02, 0.012],
  ]
  rings(
    m,
    rows.length,
    32,
    (i, t) => {
      const [y, x, r, w] = rows[i]
      return [x + r * Math.sin(t), y, w * Math.cos(t)]
    },
    (x, y, z) =>
      maskShadow.clone().lerp(maskLight, clamp(0.38 + 0.19 * Math.cos(38 * y) + 0.09 * Math.cos(53 * z)))
  )
  m.oval([-0.395, 4.476, 0], [0.124, 0.055, 0.106], 0x8a785b, [0, 0, -0.137], 27)
  m.oval([-0.351, 4.522, 0], [0.054, 0.032, 0.059], 0x5b4939, [0, 0, -0.28], 18)
  const jaw = m.shapes.length
  m.oval([-0.394, 4.423, 0], [0.114, 0.046, 0.091], 0x75644d, [0, 0, 0.023], 22)
  m.curl(
    [
      [-0.363, 4.43, -0.089],
      [-0.304, 4.435, -0.064],
      [-0.275, 4.436, 0],
      [-0.304, 4.435, 0.064],
      [-0.363, 4.43, 0.089],
    ],
    [0.001, 0.005, 0.007, 0.005, 0.001],
    0x41231e,
    22,
    6
  )
  assign(m, jaw, 5)
  for (const d of sides) {
    const curve = (path, r, c) =>
      m.curl(
        path.map(([x, y, z]) => [x, y, z * d]),
        r,
        c,
        14,
        6
      )
    m.oval([-0.312, 4.519, d * 0.028], [0.01, 0.009, 0.015], ink, [0, -d * 0.55, 0.13], 13)
    curve(
      [
        [-0.302, 4.501, 0.008],
        [-0.277, 4.479, 0.007],
        [-0.274, 4.45, 0.005],
      ],
      [0.001, 0.002, 0.001],
      0x6f5941
    )
    // Rolled helix, shaded concha and the smaller inner fold.
    m.oval([-0.673, 4.548, 0.187 * d], [0.07, 0.085, 0.027], 0x624e38, [0, 0.21 * d, -0.21], 23)
    m.oval([-0.668, 4.546, 0.206 * d], [0.047, 0.06, 0.012], 0x3b2e22, [0, 0.21 * d, -0.21], 17)
    curve(
      [
        [-0.62, 4.554, 0.211],
        [-0.64, 4.608, 0.214],
        [-0.695, 4.62, 0.216],
        [-0.733, 4.581, 0.21],
        [-0.712, 4.508, 0.211],
        [-0.68, 4.482, 0.204],
      ],
      [0.004, 0.012, 0.012, 0.01, 0.007, 0.002],
      0x716147
    )
    curve(
      [
        [-0.666, 4.512, 0.22],
        [-0.691, 4.54, 0.225],
        [-0.692, 4.577, 0.223],
        [-0.66, 4.583, 0.222],
        [-0.654, 4.567, 0.221],
      ],
      [0.002, 0.01, 0.008, 0.009, 0.001],
      0x5f4a36
    )
    for (let i = 0; i < 26; i++) {
      const f = i / 25,
        x = -0.462 - 0.105 * f + 0.014 * random(i, 8),
        y = 4.548 + 0.114 * f + 0.022 * random(i, 6),
        z = 0.146 + 0.031 * f + 0.008 * random(i, 5)
      const l = 0.094 + 0.063 * random(i, 12)
      curve(
        [
          [x, y, z - 0.015],
          [x - 0.009, y - 0.044, z + 0.018],
          [x - 0.026, y - 0.086, z + 0.021],
          [x - 0.018 + 0.037 * random(i, 7), y - l, z + 0.018],
        ],
        [0.009, 0.012, 0.009, 0.0003],
        i % 7 === 0 ? 0x695334 : i % 3 === 1 ? 0x55432d : 0x483526
      )
    }
    const tilt = [0, -0.47 * d, 0]
    m.oval([-0.382, 4.575, 0.079 * d], [0.022, 0.043, 0.061], 0x48372a, tilt, 21)
    curve(
      [
        [-0.364, 4.61, 0],
        [-0.359, 4.632, 0.065],
        [-0.392, 4.638, 0.117],
        [-0.454, 4.612, 0.164],
        [-0.517, 4.577, 0.169],
      ],
      [0.006, 0.014, 0.016, 0.012, 0.002],
      0x3b3023
    )
    curve(
      [
        [-0.342, 4.561, 0.043],
        [-0.362, 4.545, 0.084],
        [-0.391, 4.551, 0.121],
        [-0.421, 4.571, 0.146],
      ],
      [0.002, 0.008, 0.007, 0.001],
      0x8c795d
    )
    const eye = m.shapes.length
    m.oval([-0.365, 4.574, 0.082 * d], [0.018, 0.025, 0.045], 0x211519, tilt, 22)
    m.oval([-0.352, 4.574, 0.089 * d], [0.008, 0.02, 0.022], 0x6f532d, tilt, 18)
    m.oval([-0.347, 4.576, 0.091 * d], [0.006, 0.015, 0.015], 0x180f10, tilt, 16)
    m.oval([-0.342, 4.585, 0.093 * d], [0.004, 0.005, 0.005], ivory, [], 10)
    curve(
      [
        [-0.345, 4.575, 0.039],
        [-0.347, 4.596, 0.077],
        [-0.369, 4.596, 0.107],
        [-0.398, 4.58, 0.13],
      ],
      [0.002, 0.006, 0.006, 0.001],
      ink
    )
    assign(m, eye, 6)
  }
  assign(m, start, 2)
}

export function macaque(w, elephant) {
  const m = new Model(w, 148, 333, 'Обезьянка на спине слона')
  body(m, elephant)
  portrait(m)
  const { b: mountBones, beast: mount } = elephant.actor
  const [period, trumpet] = mount.voiceCue
  const replyDelay = 1.65
  const voiceCue = [period, trumpet + replyDelay]
  const observer = new T.Vector3(),
    world = new T.Matrix4()
  animateModel(
    m,
    (a, t, eye) => {
      const { id, b } = a
      b[1].copy(mountBones[1])
      // A quick look at a visitor interrupts the slower inspection of its paws.
      const gaze = pulse(t - (a.noticedAt ?? -99), 0, 0.34, 1.224, 1.94)
      const horn = (t % period) - trumpet
      const beat = horn - replyDelay
      const follow = pulse(horn, -1.08, -0.27, 2.17, 3.32)
      const listen = pulse(beat, -1.33, -0.52, 0.48, 1.16) * (1 - gaze)
      const rustle = Math.floor(t / period) % 3 === 1
      const call = rustle ? 0 : pulse(beat, 0.036, 0.105, 0.179, 0.273)
      const check = pulse((t + a.phase) % 12.73, 2.65, 3.31, 4.52, 5.72) * (1 - gaze - listen)
      const breath = Math.sin(t * 2.276 + a.phase)
      pivot(
        b[4],
        b[1],
        [-0.969, 4.046, 0],
        0.038 * drift(t, id, 7, 3.35),
        0,
        0.026 * breath - 0.064 * check + 0.054 * gaze + 0.065 * listen
      )
      let turn = 0.62 * drift(t, id, 1, 2.84, 0.22) * (1 - check - listen) - 0.27 * check
      let nod = -0.118 + 0.153 * drift(t, id, 2, 2.31) - 0.285 * check + 0.24 * listen + 0.05 * call
      if (follow > 0) {
        // Follow the moving trunk tip in the macaque's own chest frame.
        observer
          .fromArray(mount.voicePoint)
          .applyMatrix4(mountBones[mount.voiceJoint])
          .applyMatrix4(world.copy(b[4]).invert())
        const dx = observer.x + 0.644
        turn = mix(turn, clamp(Math.atan2(-observer.z, dx), -0.42, 0.42), 0.37 * follow)
        nod = mix(
          nod,
          clamp(Math.atan2(observer.y - 4.574, Math.hypot(observer.z, dx)), -0.78, 0.29),
          0.18 * follow
        )
      }
      if (gaze > 0) {
        observer.copy(eye).applyMatrix4(world.multiplyMatrices(a.o.matrixWorld, b[4]).invert())
        const dx = observer.x + 0.644
        turn = mix(turn, clamp(Math.atan2(-observer.z, dx), -1.03, 1.03), gaze)
        nod = mix(
          nod,
          clamp(Math.atan2(observer.y - 4.574, Math.hypot(observer.z, dx)), -0.49, 0.41),
          gaze
        )
      }
      pivot(b[2], b[4], [-0.652, 4.526, 0], 0.087 * drift(t, id, 4, 4) + 0.107 * gaze, turn, nod)
      const blinked = 0.97 * blink(t, id)
      const squint = 0.24 * pulse(horn, 0.045, 0.59, 0.81, 1.49) * (1 - gaze)
      const shut = blinked + (1 - blinked) * squint
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 4.574 * shut, 0)
        .premultiply(b[2])
      const lip = check * (0.5 + 0.5 * Math.sin(16 * t)) + 0.66 * gaze
      pivot(b[5], b[2], [-0.465, 4.445, 0], 0, 0, -0.059 * lip - 0.148 * call)
      pivot(
        b[3],
        b[1],
        [-1.22, 3.86, 0],
        0.034 * Math.cos(2.15 * t) - 0.051 * check,
        0,
        -0.06 - 0.046 * Math.sin(t * 1.52)
      )
    },
    {
      beast: {
        kind: 'macaque',
        eye: 4.574,
        reach: -0.365,
        voiceCue,
        voiceJoint: 2,
        voicePoint: [-0.275, 4.436, 0],
        voice: ['croak', 9, 0.133, 13.2, 1.91, 'silk'],
      },
    }
  )
  m.place(elephant.scale.x, elephant.rotation.y, 0, elephant.position.y)
}
