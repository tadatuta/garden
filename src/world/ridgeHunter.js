import { clamp, color } from '../paint.js'
import { bind, blink, pivot, pulse } from './rig.js'
import { alert } from './wildlife.js'
import { clearHead } from './footing.js'

// The raised loins, rounded ears and almost bare, doubled-back tail are
// visible at (303,262). The species and the far forepaw are uncertain.
export function hunterCoat(m) {
  const skin = m.shapes[0]
  const { position: p, color: c } = skin.attributes
  const gold = color(0xc4a46c),
    umber = color(0x442912)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const arch = Math.exp(-(((x + 0.19) / 0.67) ** 2)) * clamp((y - 0.22) * 1.96)
    const flank = clamp((y - 0.55) * 1.87)
    const nap = Math.sin(51 * x - 27 * y + 3 * Math.sin(14 * z))
    const dye = umber.clone().lerp(gold, clamp(0.77 * flank + 0.18 * arch + 0.053 * nap))
    p.setXYZ(i, x, y + 0.315 * arch, z * (1 + 0.077 * flank))
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  skin.computeVertexNormals()
  m.shapes = m.shapes.filter((g) => g.attributes.joints.getX(0) !== 10)
  const path = [
    [-0.85, 1.07, 0],
    [-1.12, 0.984, -0.058],
    [-1.4, 0.643, -0.175],
    [-1.79, 0.47, -0.304],
    [-2.126, 0.488, -0.361],
    [-2.328, 0.45, -0.374],
    [-2.37, 0.253, -0.42],
    [-2.241, 0.179, -0.459],
    [-2.029, 0.228, -0.456],
    [-1.951, 0.148, -0.463],
  ]
  const count = m.world.cpu ? 6 : 13
  for (let k = 0; k < count; k++) {
    const t = k * 2.4
    const strand = m.curl(
      path.map(([x, y, z], i) => {
        const d = k ? 0.025 + 0.019 * Math.sin(i * 0.5) : 0
        return [x + d * Math.sin(t + i), y + d * Math.sin(t), z + d * Math.cos(t)]
      }),
      k ? [0.005, 0.008, 0.007, 0.005, 0.001] : [0.061, 0.046, 0.032, 0.029, 0.024, 0.004],
      (x, y) => color(k % 3 ? 0x4d3019 : 0xc4a06a).multiplyScalar(0.86 + 0.17 * Math.sin(19 * x + 8 * y)),
      48,
      k ? 4 : 9
    )
    bind(strand, 10, 11, (x) => clamp((-x - 1.15) * 1.52))
  }
}

// Keep the front feet planted while the shoulder shifts over the quarry.
// Lift the face briefly for the call and return to the same point.
export function feed(a, t, eye, phase, at) {
  const { b, id } = a
  const lift = pulse(phase, at - 1.6, at - 0.26, at + 0.96, at + 2.51)
  const breath = Math.sin(t * 1.97)
  const pull = pulse(t % 5.3, 1.65, 2.11, 2.28, 2.84)
  const rise = 0.37 * lift + 0.046 * pull
  pivot(b[1], b[0], [0, 0.765, 0], 0, 0, 0, 0, 0.009 * breath)
  pivot(b[2], b[1], [0.52, 0.81, 0], 0, 0, -0.23 + rise * 0.48, 0, -0.119 + rise * 0.29)
  pivot(b[3], b[2], [0.89, 0.96, 0], 0, 0.21, -0.167 + rise * 0.49, 0, -0.23 + rise * 0.27)
  pivot(
    b[4],
    b[3],
    [0.971, 1.087, 0],
    0.034 * pull,
    0.44 + 0.42 * lift * alert(a, t, eye),
    0.139 + 0.26 * lift,
    0,
    -0.134
  )
  const bite = (0.5 - 0.5 * Math.cos(7.1 * t)) * (1 - lift)
  pivot(b[5], b[4], [1.184, 0.964, 0], 0, 0, -0.062 * bite - 0.18 * lift)
  const close = blink(t, id)
  for (const d of [-1, 1]) {
    const twitch = pulse((t + d * 0.21 + 5) % 7, 1.1, 1.29, 1.54, 1.79)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [1.006, 1.252, d * 0.135],
      0.22 * d,
      -d * (0.24 + 0.36 * twitch),
      -0.21 + 0.14 * lift
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.94 * close, 1)
      .setPosition(0, 1.155 * 0.94 * close, -d * 0.012 * close)
      .premultiply(b[4])
  }
  pivot(b[10], b[1], [-0.91, 1.067, 0], 0, 0.071 * Math.sin(1.39 * t), -0.047 * lift)
  pivot(
    b[11],
    b[10],
    [-1.45, 0.61, -0.176],
    0,
    0.142 * Math.sin(1.39 * t - 0.67),
    0.036 * Math.sin(2.28 * t)
  )
  clearHead(a)
}
