import { principal } from '../cast.js'
import { nativeSpan } from '../nativeSpan.js'
import { BufferAttribute, MathUtils } from 'three'
import { color, fb } from '../../paint.js'
import { bind, pivot, pulse } from '../rig.js'
import { join, sweep } from '../sculpt.js'
import { catches, plunges } from '../cycle.js'

// From the viewer's side the right-hand pot overlaps the second. The long
// axis of each neck continues that of its ankle. Local y = 0 is the lip.
const positions = [
  [-2.258, 5.62, 1.966, 0.15],
  [-2.602, 5.77, 0.436, 0.179],
]
const knees = [
  [-2.628, 8.064, 1.966],
  [-3.021, 8.08, -0.039],
]
const { clamp, smoothstep } = MathUtils

// Coordinates in the 432 x 1296 study of the original 576 x 1728 crop.
// The left 576 pixels of the 2400-wide atlas hold this crop.
// Sample intact strips of glaze, away from the chair post and the loop.
// Roll the same pigment round the far side with a shorter, darker highlight.
function varnish(g, map) {
  const p = g.attributes.position
  const art = new BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < p.count; i++) {
    const [x, y, weight] = map(p.getX(i), p.getY(i), p.getZ(i), i)
    art.setXYZ(i, x / 1800, 1 - y / 1296, weight)
  }
  g.setAttribute('art', art)
}

function ewer(m, side) {
  const [x, y, z, slope] = positions[side]
  const first = m.shapes.length
  const light = color(side ? 0x939039 : 0xe6c562)
  const dark = color(side ? 0x434615 : 0x716122)
  const foot = [
    [0, -1.463],
    [0.074, -1.464],
    [0.102, -1.456],
    [0.112, -1.431],
    [0.101, -1.402],
    [0.113, -1.381],
    [0.162, -1.331],
    [0.209, -1.268],
    [0.262, -1.156],
    [0.297, -1.041],
    [0.321, -0.891],
    [0.326, -0.761],
    [0.315, -0.651],
  ]
  // Throw the ripples into the actual clay, close each turn and leave
  // the throat hollow. A torus at a fixed radius can float off the wall.
  for (let j = 0; j <= 6; j++) {
    const y = -0.638 + j * 0.05
    const r = 0.312 - 0.011 * j - 0.00094 * j * j
    foot.push([r, y], [r + 0.003, y + 0.013], [r - 0.001, y + 0.022], [r - 0.009, y + 0.034])
  }
  foot.push(
    [0.2, -0.288],
    [0.19, -0.253],
    [0.178, -0.152],
    [0.173, -0.063],
    [0.175, -0.043],
    [0.186, -0.038],
    [0.19, -0.024],
    [0.187, -0.01],
    [0.177, 0.002],
    [0.161, 0.004],
    [0.15, -0.005],
    [0.145, -0.021],
    [0.143, -0.12],
    [0.153, -0.246],
    [0.144, -0.295],
    [0, -0.324]
  )
  const shell = m.lathe(
    [0, 0, 0],
    foot,
    (x, y, z, i) => {
      const row = i % foot.length
      const pigment = dark
        .clone()
        .lerp(light, 0.35 + 0.28 * z - 0.42 * x + 0.071 * fb(21 * x - 14 * z, 29 * y))
      if (row >= foot.length - 5) return pigment.multiplyScalar(0.29)
      const glint = smoothstep(y, -0.052, -0.022) + (row >= 13 && row < 41 && row % 4 === 2 ? 0.29 : 0)
      return pigment.lerp(light, 0.81 * glint).multiplyScalar(0.62 + 0.47 * smoothstep(y, -1.44, -0.74))
    },
    72
  )
  varnish(shell, (x, y, z, i) => {
    const t = clamp(-y / 1.46, 0, 1)
    const u = x / Math.max(0.02, Math.hypot(x, z))
    const width = smoothstep(t, 0.14, 0.46) * (1 - smoothstep(t, 0.66, 0.94))
    const cx = side ? 209 + 18 * t : 305 + 54 * t
    const gain = (0.41 + 0.41 * smoothstep(z, -0.08, 0.14)) * (1 - smoothstep(t, 0.835, 0.947))
    return [
      cx + u * (25 + width * (side ? 9 : 23)),
      (side ? 779 : 826) + 424 * t,
      i % foot.length >= foot.length - 5 ? 0 : gain * smoothstep(t, 0.014, 0.064),
    ]
  })
  const handle = [
    [-0.157, -0.06, 0, 0.023, 0.043],
    [-0.206, -0.07, 0, 0.031, 0.041],
    [-0.257, -0.103, 0, 0.028, 0.039],
    [-0.294, -0.15, 0, 0.026, 0.037],
    [-0.306, -0.205, 0, 0.024, 0.036],
    [-0.295, -0.256, 0, 0.023, 0.034],
    [-0.264, -0.29, 0, 0.021, 0.032],
    [-0.211, -0.316, 0, 0.028, 0.036],
    [-0.186, -0.33, 0, 0.033, 0.049],
  ]
  sweep(
    m,
    handle,
    (x, y, z) =>
      dark.clone().lerp(light, clamp(0.78 + 4 * z + 0.98 * y + 0.13 * fb(61 * x, 27 * y), 0, 1)),
    m.world.cpu ? 10 : 20
  )
  for (const g of m.shapes.slice(first)) {
    g.rotateZ(slope).translate(x, y, z)
    bind(g, 1 + side)
  }
}

export function feetInClay(m, glaze) {
  for (const side of [0, 1]) {
    const [x, y, z, slope] = positions[side]
    const [kx, ky] = knees[side]
    const path = [
      // Begin both legs inside the pelvis. Seen up the well the far
      // haunch turns back into the body, clear of the seat board.
      [0.053, 8.568, side ? -0.083 : 0.492, 0.059, 0.064],
      [-0.091, 8.546, side ? -0.163 : 0.577, 0.253, 0.208],
      [-0.253, 8.531, side ? -0.245 : 0.653, 0.345, 0.282],
      [-0.412, 8.519, side ? -0.314 : 0.729, 0.378, 0.309],
      [-0.611, 8.516, side ? -0.368 : 0.818, 0.389, 0.304],
      [-0.824, 8.516, side ? -0.392 : 0.911, 0.373, 0.279],
      [-1.158, 8.53, side ? -0.369 : 1.031, 0.341, 0.256],
      [-1.509, 8.521, side ? -0.324 : 1.063, 0.33, 0.252],
      [-1.892, 8.48, side ? -0.245 : 1.166, 0.329, 0.228],
      [kx + 0.539, 8.375, side ? 0.36 : 1.594, 0.305, 0.218],
      [kx + 0.211, 8.302, z, 0.293, 0.259],
      [kx + 0.066, 8.244, z, 0.257, 0.235],
      [kx, ky + 0.09, z, 0.229, 0.21],
      [kx - 0.015, ky - 0.046, z, 0.213, 0.201],
      [kx + 0.017, ky - 0.174, z, 0.209, 0.183],
      [kx + 0.095, ky - 0.403, z, 0.213, 0.176],
      [kx + 0.182, ky - 0.674, z, 0.222, 0.168],
      [kx + 0.203, ky - 0.875, z, 0.197, 0.154],
      [kx + 0.22, ky - 1.104, z, 0.173, 0.139],
      [x - 0.119, y + 0.761, z, 0.131, 0.126],
      [x - 0.052, y + 0.344, z, 0.116, 0.114],
      [x - 0.018, y + 0.119, z, 0.114, 0.111],
      [x, y, z, 0.112, 0.109],
      [x + 0.161 * Math.sin(slope), y - 0.161, z, 0.107, 0.103],
    ]
    if (side) {
      for (const p of path) if (p[0] < -2) p[2] -= 0.475 * smoothstep(p[1], y, ky - 0.4)
    }
    const calf = sweep(
      m,
      path,
      (x, y, z) => {
        const shade = smoothstep(x, -1.72, -0.28) * (1 - smoothstep(y, 8.17, 8.71))
        return glaze(x, y, z).multiplyScalar((side ? 0.72 : 1.19) * (1 - 0.48 * shade))
      },
      m.world.cpu ? 22 : 42
    )
    join(calf, [-0.33, 8.63, side ? -0.195 : 0.599], [0.86, 0.65, 0.628], 0.86)
    varnish(calf, (a, b, c) => {
      const t = clamp((b - y) / (ky - y), 0, 1)
      const axis = x + (kx - x) * t + 0.069 * Math.sin(Math.PI * t)
      const u = clamp((a - axis) / (0.115 + 0.1 * t), -1, 1)
      const cy = (side ? 765 : 807) - t * (side ? 333 : 615)
      const cx = side ? 217 - 72 * t : 305 - 124 * t
      return [
        cx + u * (23 + (side ? 0 : 24) * t),
        cy,
        (0.39 + 0.5 * smoothstep(c - z, -0.05, 0.11)) *
          smoothstep(b, y - 0.055, y + 0.04) *
          (1 - smoothstep(t, 0.74, 0.97)),
      ]
    })
    bind(calf, 0, 1 + side, (_x, y) => 1 - smoothstep(y, ky - 0.33, ky + 0.11))
    // Follow the bottom of the swallow wave, fading to a planted knee.
    const { position: p, joints } = calf.attributes
    for (let i = 0; i < p.count; i++) {
      const w = smoothstep(p.getX(i), -1.43, -0.68) * smoothstep(p.getY(i), 8.486, 9.103)
      if (w) joints.setXYZ(i, 0, 12, Math.round(255 * w))
    }
    const n = m.world.cpu ? 22 : 42
    nativeSpan(calf, principal(), 2, n, 0, path.length - 1, 12)
    // As on the mantle, keep the proximal rim first for the seat contact rays.
    // Native spans normally store both joint rings after the interior.
    const count = calf.attributes.position.count
    for (const attr of Object.values(calf.attributes)) {
      const start = (count - 2 * n) * attr.itemSize
      const rim = attr.array.slice(start)
      attr.array.copyWithin(rim.length, 0, start)
      attr.array.set(rim)
    }
    const ids = calf.index.array
    for (let i = 0; i < ids.length; i++) ids[i] = (ids[i] + 2 * n) % count
    ewer(m, side)
  }
}

// Ankle and clay are rigidly linked below the knee. After a load change
// the two pendulums settle independently, well before the painted hold.
export function balance(b, t) {
  for (const side of [0, 1]) {
    let angle = 0
    for (const at of [catches[0], plunges[0].t, plunges[4].t, catches[1]]) {
      const dt = t - at - 0.086 * side
      if (dt <= 0 || dt >= 3.05) continue
      const sign = at === plunges[0].t || at === plunges[4].t ? 1 : -1
      angle +=
        sign *
        0.029 *
        pulse(dt, 0, 0.23, 0.46, 3.05) *
        Math.sin((side ? 4.9 : 4.48) * dt) *
        Math.exp(-0.69 * dt)
    }
    pivot(b[side + 1], b[0], knees[side], 0.11 * angle, 0, angle)
  }
}
