import * as T from 'three'
import { shape, fish } from './tokens.js'
import { color } from '../paint.js'
const { sin, cos, PI } = Math

export function burden(r, frame, hip, upper) {
  const token = shape(upper ? 'Шар над всадником' : 'Рыба в руках', (m) => {
    if (upper) {
      m.oval(
        [0, 0, 0],
        [0.224, 0.224, 0.224],
        (x, y, z) =>
          color(0xc19773).lerp(
            color(0xeee2c7),
            0.44 + 1.46 * y + 0.23 * x + 0.07 * sin(120 * z + 17 * x)
          ),
        [],
        32
      )
      m.oval([0.062, 0.068, 0.205], [0.024, 0.033, 0.007], 0xf4e8c9, [-0.27, 0.24, -0.2], 11)
    } else silverFish(m)
  })
  // Fingers rest directly on the surface. Keep the contact geometry
  // while the surrounding scene changes its distance detail.
  token.geometry.userData.keepProfile = true
  const pos = upper ? [0.405, 1.29, 0] : [0.462, 0.657, 0]
  token.position.set(pos[0], hip + pos[1], pos[2])
  token.rotation.y = upper ? 0 : 1.2
  frame.add(token)
  // Both arms follow the chest for the raised ball. The fish is held
  // at two fixed IK targets in the moving saddle frame instead.
  if (upper) r.userData.attach('Chest', new T.Group()).attach(token)
}

// Forked blue-black tail, a pale ventral fin and the little backward
// spike on the dorsal ridge, read at (931, 510) in the atlas.
function silverFish(m) {
  fish(m, 0.86)
  const body = m.shapes[0],
    pos = body.attributes.position,
    paint = body.attributes.color
  const cold = color(0x19364c),
    milk = color(0xeee8c7),
    rgb = new T.Color()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    const fleck = 0.07 * cos(122 * x + 72 * y) * cos(79 * y) + 0.025 * cos(167 * x)
    rgb
      .copy(milk)
      .lerp(cold, T.MathUtils.smoothstep(y + 0.024 * cos(x * 3.2), -0.087, 0.105))
      .multiplyScalar(0.98 + fleck)
    rgb.toArray(paint.array, i * 3)
  }
  for (const d of [-1, 1]) {
    m.curl(
      [
        [-0.596, 0, 0],
        [-0.791, 0.039 * d, 0],
        [-0.952, 0.134 * d, 0],
        [-1.038, 0.253 * d, 0],
      ],
      [0.018, 0.081, 0.034, 0.002],
      0x1a3644,
      18,
      7
    )
    m.oval([0.621, 0.035, d * 0.109], [0.009, 0.008, 0.004], 0xfff7df, [], 10)
    m.curl(
      [
        [0.793, -0.055, 0],
        [0.797, -0.038, d * 0.042],
        [0.717, -0.065, 0.059 * d],
      ],
      [0.006, 0.008, 0.002],
      0x684133,
      13,
      5
    )
    m.curl(
      [
        [0.474, -0.08, d * 0.085],
        [0.426, -0.141, d * 0.117],
        [0.37, -0.188, d * 0.135],
      ],
      [0.011, 0.038, 0.001],
      0xc4bd91,
      17,
      7
    )
  }
  for (let i = 0; i < 11; i++) {
    const x = 0.091 + 0.014 * i
    m.rod([x, 0.161, 0], [x - 0.122 + 0.004 * i, 0.289 - 0.01 * i, 0], 0.018, 0.003, 0x284859, 7)
  }
}

export function loop(r, frame) {
  const cord = shape('Завиток рыжей ленты', (m) => {
    const line = [
      [0.013, 0.09, 0.044],
      [-0.014, -0.08, -0.047],
      [-0.13, -0.17, -0.058],
      [-0.31, -0.233, -0.088],
      [-0.449, -0.401, -0.044],
      [-0.452, -0.764, -0.044],
      [-0.349, -0.921, 0.033],
      [-0.124, -1.059, 0.053],
    ]
    m.curl(line, [0.012, 0.013, 0.023, 0.025, 0.012, 0.009, 0.006, 0.0003], 0xa4562b, 39, 7)
    m.curl(
      [
        line[1],
        [-0.016, 0.077, 0.029],
        [-0.139, 0.18, 0.022],
        [-0.278, 0.133, 0.01],
        [-0.302, 0.022, 0],
        [-0.2, -0.04, 0],
        [-0.096, 0.002, 0],
      ],
      [0.012, 0.009, 0.007, 0.006, 0.004, 0.0005],
      0xb87136,
      26,
      6
    )
    for (let i = 0; i < 7; i++) {
      const y = i * 0.018
      m.curl(
        [line[2], [-0.257, -0.229 + y, -0.096], [-0.389, -0.261 + 1.36 * y, -0.107]],
        [0.011, 0.007, 0.0005],
        i % 2 ? 0xcb8d4a : 0x985126,
        13,
        5
      )
    }
  })
  cord.position
    .copy(frame.worldToLocal(r.userData.joint('RightHandMiddle2')))
    .add(new T.Vector3(-0.107, 0, -0.014))
  frame.add(cord)
  r.userData.attach('RightHand', new T.Group()).attach(cord)
}
export function corolla(r) {
  const petals = shape('Алый колокол всадника', (m) => {
    for (let i = 0; i < 8; i++) {
      const a = (PI * i) / 4
      const dye = (x, y, z) =>
        color(i % 2 ? 0xa5301c : 0xc1341a).multiplyScalar(
          0.95 + 0.05 * sin(37 * x + 26 * z + 33 * y) + 0.152 * sin(14 * y)
        )
      m.oval([0.332 * sin(a), 0.12, 0.332 * cos(a)], [0.197, 0.33, 0.055], dye, [-0.445, a, 0], 24)
    }
    m.oval([0, 0.327, 0], [0.274, 0.095, 0.274], 0x902617, [], 24)
    m.curl(
      [
        [0, 0.367, 0],
        [0.082, 0.5, 0.04],
        [0.07, 0.61, 0.113],
        [0.035, 0.617, 0.227],
        [0.024, 0.539, 0.27],
      ],
      [0.028, 0.023, 0.012, 0.006, 0.001],
      0x8f682b,
      21,
      6
    )
  })
  r.userData.attach('Head', petals)
}
