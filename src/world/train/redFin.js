import * as T from 'three'
import { clamp, color, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { bind, pivot, pulse } from '../rig.js'
import { blend, rings } from '../sculpt.js'
import { animateModel } from '../wildlife.js'

const period = 28.6,
  cue = 18.25,
  pitch = 1.25
const ease = T.MathUtils.smoothstep

// The section turns from upright between the jaws to horizontal
// under the chin. Outside edge, inside edge and half breadth.
const profile = [
  [0.055, 0, 0.055, 0, 0],
  [0.048, 0.138, 0.048, -0.14, 0.072],
  [0.018, 0.205, 0.018, -0.193, 0.121],
  [-0.02, 0.228, -0.02, -0.216, 0.139],
  [-0.074, 0.239, -0.046, -0.234, 0.144],
  [-0.14, 0.269, -0.069, -0.254, 0.149],
  [-0.224, 0.16, -0.096, -0.271, 0.152],
  [-0.302, 0.056, -0.122, -0.296, 0.155],
  [-0.353, -0.075, -0.144, -0.32, 0.151],
  [-0.387, -0.198, -0.165, -0.355, 0.14],
  [-0.402, -0.325, -0.179, -0.394, 0.124],
  [-0.405, -0.449, -0.185, -0.469, 0.111],
  [-0.397, -0.551, -0.189, -0.553, 0.099],
  [-0.376, -0.656, -0.188, -0.651, 0.09],
  [-0.35, -0.757, -0.183, -0.747, 0.081],
  [-0.329, -0.846, -0.175, -0.833, 0.067],
  [-0.318, -0.922, -0.16, -0.913, 0.05],
  [-0.293, -0.987, -0.177, -0.978, 0.027],
  [-0.237, -1.014, -0.237, -1.014, 0],
]
function flank(t, a, d = 1, lift = 0) {
  const i = Math.min(Math.floor(t), profile.length - 2)
  const [x, y, r, h, w] = blend(profile[i], profile[i + 1], t - i)
  const f = 0.5 - 0.5 * Math.sin(a)
  return [mix(x, r, f), mix(y, h, f), d * (w + lift) * Math.cos(a)]
}
const umber = color(0x562618),
  red = color(0xc45929),
  amber = color(0xe88f49),
  gold = color(0xffeb9d)
function skin(t, a) {
  const side = Math.sin(a)
  const streak = 0.046 * Math.sin(31 * a + 1.7 * t) + 0.022 * Math.cos(7 * t + 21 * a)
  const glow = ease(t, 2, 6) * (1 - 0.69 * ease(t, 9, 17))
  return umber
    .clone()
    .lerp(red, clamp((0.25 + 0.85 * glow) * ease(side + streak, -1.07, 0.26)))
    .lerp(amber, glow * clamp(0.48 - 0.8 * Math.abs(side - 0.22) + streak))
    .multiplyScalar(1 + streak)
}

function sheet(m, n, rows, point, paint) {
  const g = new T.PlaneGeometry(1, 1, n, rows),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, ...point((i % (n + 1)) / n, Math.floor(i / (n + 1)) / rows))
  g.computeVertexNormals()
  return m.ink(g, paint)
}
function side(m, d) {
  const rows = m.world.cpu ? 5 : 9,
    cols = m.world.cpu ? 11 : 18,
    n = m.world.cpu ? 4 : 6
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const t = 6 + (10.3 * (i + 0.5 * (j % 2))) / cols,
        a = (2 * j) / (rows - 1) - 1
      const glint = Math.cos(i * 7.29 + j * 3.74) ** 10
      sheet(
        m,
        n,
        2,
        (u, v) => {
          const q = (2 * u - 1) * d,
            arc = 1 - q * q
          return flank(
            t + (arc * (4.2 - 1.9 * v)) / cols,
            a + (q * 1.2) / rows,
            d,
            0.001 + 0.0016 * arc * Math.sin(Math.PI * v)
          )
        },
        (x, y, z, k) => {
          const edge = Math.floor(k / (n + 1)) === 1
          return skin(t, a).lerp(edge ? gold : umber, edge ? 0.036 + 0.112 * glint : 0.081)
        }
      )
    }
  // Several separate bristle marks narrow into a hairline at the wrist.
  for (const [a, width, start, end, tone] of [
    [0.197, 0.035, 4.0, 16.8, 0.5],
    [0.35, 0.018, 5.27, 13, 0.42],
    [0.126, 0.124, 4.3, 8.53, 0.97],
    [-0.019, 0.033, 5.83, 7.27, 0.84],
    [0.257, 0.045, 5.25, 7.72, 0.79],
    [0.436, 0.022, 5.8, 8.1, 0.53],
  ]) {
    sheet(
      m,
      4,
      22,
      (u, v) => {
        const t = mix(start, end, v)
        const turn = 0.042 * Math.sin(t * 0.9) + 0.021 * Math.sin(2.4 * t)
        return flank(t, a + turn - d * (2 * u - 1) * width * Math.sin(Math.PI * v) ** 0.6, d, 0.0047)
      },
      (x, y, z, k) => amber.clone().lerp(gold, tone * (1 - 0.11 * ((k % 5) - 2) ** 2))
    )
  }
}

// Each pair of curves bounds one ribbed membrane. The long lobe
// hangs down and left, the shorter one curls upwards to the right.
function web(m, left, right, rays, light) {
  const edge = (points) => new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)))
  const l = edge(left),
    r = edge(right)
  const n = 2 * rays,
    rows = m.world.cpu ? 8 : 14
  sheet(
    m,
    n,
    rows,
    (u, v) => {
      const p = l.getPoint(v).lerp(r.getPoint(v), u)
      p.z = Math.sin(Math.PI * v) * (0.016 + 0.003 * Math.cos(TAU * rays * u))
      return p.toArray()
    },
    (x, y, z, k) => {
      const rib = (k % (n + 1)) % 2
      return umber.clone().lerp(red, light + 0.125 * rib + 0.061 * Math.sin(44 * y - 25 * x))
    }
  )
}

function fins(m) {
  web(
    m,
    [
      [-0.338, -0.039],
      [-0.397, -0.133],
      [-0.486, -0.206],
      [-0.578, -0.239],
    ],
    [
      [-0.328, -0.188],
      [-0.374, -0.228],
      [-0.452, -0.252],
      [-0.578, -0.239],
    ],
    6,
    0.57
  )
  web(
    m,
    [
      [-0.21, -0.465],
      [-0.18, -0.509],
      [-0.117, -0.551],
      [-0.029, -0.582],
    ],
    [
      [-0.193, -0.331],
      [-0.158, -0.441],
      [-0.108, -0.525],
      [-0.029, -0.582],
    ],
    5,
    0.29
  )
  const split = [-0.179, -1.057]
  web(
    m,
    [
      [-0.308, -0.892],
      [-0.318, -1.079],
      [-0.359, -1.239],
      [-0.42, -1.355],
      [-0.49, -1.43],
    ],
    [[-0.197, -0.919], split, [-0.212, -1.164], [-0.298, -1.277], [-0.49, -1.43]],
    9,
    0.38
  )
  web(
    m,
    [[-0.255, -0.917], split, [-0.081, -1.081], [0.021, -1.068], [0.08, -0.975]],
    [
      [-0.179, -0.88],
      [-0.139, -0.964],
      [-0.068, -1.003],
      [0.02, -1.007],
      [0.08, -0.975],
    ],
    7,
    0.29
  )
}

const spine = [
  [-0.26, -0.329, 0],
  [-0.28, -0.688, 0],
  [-0.233, -0.968, 0],
  [-0.321, -1.219, 0],
]
function rig(g) {
  // The same weights on every layer keep the highlights on the scales.
  const joints = bind(g, 0).attributes.joints,
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = -p.getY(i)
    let joint = 0
    while (joint < 3 && y > -spine[joint][1] + 0.137) joint++
    const h = -spine[joint][1]
    joints.setXYZ(i, joint, joint + 1, Math.round(255 * ease(y, h - 0.109, h + 0.137)))
  }
}
function pose({ b }, t) {
  for (let j = 0; j < spine.length; j++) {
    const lag = 0.045 * j
    const u = ((t % period) - cue - lag) * pitch
    const flick = pulse(u, -0.12, 0.158, 0.206, 0.398) - 0.83 * pulse(u, 0.361, 0.477, 0.512, 0.93)
    const quiet = pulse(t % 7.7, 0.17, 1.35, 5.87, 7.61)
    const wave = Math.sin(3.45 * t - 0.64 * j + 0.39 * Math.sin(t * 1.37))
    const bend = flick + 0.26 * quiet * wave
    pivot(
      b[j + 1],
      b[j],
      spine[j],
      (0.076 + 0.079 * j) * bend,
      0.041 * j * bend,
      (0.052 + 0.041 * j) * bend
    )
  }
}

export function redFin(w) {
  const m = new Model(w, 1109, 395, 'Рыжая рыбка в пасти синей рыбы')
  const n = w.cpu ? 24 : 40
  rings(m, profile.length, n, flank, (x, y, z, i) => skin(Math.floor(i / n), (TAU * i) / n))
  for (const d of [-1, 1]) side(m, d)
  fins(m)
  for (const g of m.shapes) rig(g)
  animateModel(m, pose, {
    additional: true,
    trackMount: true,
    beast: {
      kind: 'fish',
      reach: 0,
      eye: 0,
      voice: ['silk', 9, 0.084, period, pitch],
      voiceCue: [period, cue],
      voiceJoint: 3,
      voicePoint: [-0.249, -1.112, 0],
    },
  })
  const o = m.place(1, 0, 0, 0)
  o.position.set(0, 0, 0)
  return o
}
