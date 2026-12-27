import { Matrix4, Quaternion, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { accents, mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings } from '../sculpt.js'

// The short knife has a wide, almost square end. The red trace and
// the foreshortening suggest an attachment just below the shoulder.
function blade(m) {
  const n = m.world.cpu ? 14 : 29
  const bevel = [
    [-1, 0],
    [-0.84, -0.78],
    [-0.72, -0.92],
    [0.77, -1],
    [1, -0.91],
    [1, 0.91],
    [0.77, 1],
    [-0.72, 0.92],
    [-0.84, 0.78],
  ]
  bevel.reverse()
  const light = color(0xfff6d5),
    steel = color(0xbfb698)
  rings(
    m,
    n,
    bevel.length,
    (j, angle) => {
      const [u, v] = bevel[Math.round((angle * bevel.length) / (2 * Math.PI))]
      const t = j / (n - 1)
      return [u * (0.029 + 0.004 * t), t * 0.226 - 0.009 - 0.006 * u * (1 - t), v * 0.0033]
    },
    (x, y, z) => {
      const streak = fb(271 * x - 6 * y, y * 42)
      const bare = 0.38 + 0.24 * streak + (x < -0.025 ? 0.31 : 0) - (x > 0.026 ? 0.31 : 0)
      const tint = steel.clone().lerp(light, bare).multiplyScalar(1.31)
      if (y < 0.018 + 0.009 * Math.sin(128 * x) + 0.012 * (streak - 0.5))
        tint.lerp(color(z > 0 ? 0xae2117 : 0xd62312), 0.96)
      return tint
    }
  )
  for (const d of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = -0.02 + i * 0.008
      m.curl(
        [
          [x, 0.03 + i * 0.007, 0.0033 * d],
          [x - 0.001, 0.127, 0.0033 * d],
          [x + 0.001, 0.208 - 0.015 * (i % 4), 0.0033 * d],
        ],
        [0, 0.00053, 0],
        i % 2 ? 0x928776 : 0xfff2c5,
        6,
        4
      )
    }
  }
}

function scales(m) {
  // The near edge catches a continuous line of light over the hooked cap.
  const handle = [
    [0.214, 0, 0.032, 0.01],
    [0.226, 0, 0.029, 0.013],
    [0.238, -0.001, 0.024, 0.014],
    [0.321, 0, 0.022, 0.015],
    [0.404, 0.004, 0.023, 0.015],
    [0.437, 0.009, 0.026, 0.016],
    [0.464, 0.016, 0.032, 0.017],
    [0.481, 0.021, 0.031, 0.016],
    [0.497, 0.023, 0.022, 0.011],
    [0.503, 0.024, 0.011, 0.007],
    [0.504, 0.024, 0, 0],
  ]
  rings(
    m,
    handle.length,
    m.world.cpu ? 16 : 32,
    (j, angle) => {
      const [y, x, r, h] = handle[j]
      return [x + Math.sin(angle) * r, y, Math.cos(angle) * h]
    },
    (x, y, z) => {
      const sheen = fb(x * 277 + 3.6 * y, y * 32)
      const wood = color(0x281a12).lerp(color(0x765038), 0.22 + 0.59 * sheen)
      return Math.abs(z) < 0.003 ? color(0xc1ae86) : wood
    }
  )
  m.curl(
    handle.map(([y, x, r]) => [x + r, y, -0.002]),
    [0.0001, 0.0014, 0.002, 0.0001],
    0xe1c798,
    22,
    5
  )
  for (const d of [-1, 1])
    for (const y of [0.274, 0.36]) {
      m.oval([0, y, d * 0.014], [0.0074, 0.0077, 0.003], 0x1d1712)
      m.oval([0, y, d * 0.016], [0.0066, 0.0064, 0.0025], 0xcdb791)
      m.oval([0.001, y + 0.001, d * 0.018], [0.002, 0.0018, 0.0009], 0xfff3c9)
    }
}

export function haft(w, a) {
  const m = new Model(w, a.u, a.v, 'Нож с двумя заклёпками')
  blade(m)
  scales(m)
  const knife = mount(m, a.o, [0, 0, 0])
  // Follow a single vertex of this player's sculpted back. Use its
  // two bone weights for the pivot but never stretch the steel.
  const { position: p, joints: j } = a.o.geometry.attributes
  let best = Infinity,
    at
  for (let i = 0; i < p.count; i++) {
    if (j.getX(i) !== 2 || j.getY(i) > 3 || p.getZ(i) > -0.04) continue
    const d = (p.getX(i) + 0.064) ** 2 + (p.getY(i) - 1.195) ** 2
    if (d < best) {
      best = d
      at = i
    }
  }
  const contact = new Vector3().fromBufferAttribute(p, at)
  const first = a.b[j.getX(at)],
    second = a.b[j.getY(at)],
    weight = j.getZ(at) / 255
  const q = new Vector3(),
    next = new Vector3(),
    frame = new Matrix4()
  const [period, breath] = a.character.cue
  const follow = (t) => {
    const dt = (t % period) - breath
    const twitch = pulse(dt, -0.14, 0.09, 0.13, 0.49) - 0.37 * pulse(dt, 0.25, 0.51, 0.6, 1.1)
    q.copy(contact).applyMatrix4(first).lerp(next.copy(contact).applyMatrix4(second), weight)
    knife.rotation.set(-0.71 + 0.044 * twitch, 0.11, 0.161, 'YXZ')
    knife.rotateY(-0.88)
    knife.quaternion.premultiply(turn.setFromRotationMatrix(frame.extractRotation(a.b[2])))
    knife.position.copy(q)
    knife.updateMatrixWorld()
  }
  const turn = new Quaternion()
  follow(0)
  ;(w.afterHands ??= []).push(follow)
  w.animate.push(accents(w, 'rivet', knife, period, [breath - 0.089], [0, 0.318, 0]))
}
