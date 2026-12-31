import { fitSkull } from './cast.js'
import { color, clamp } from '../paint.js'
import { Model } from './art.js'
import { sweep, surfaceSampler } from './sculpt.js'

// At the lips of the opening light falls across one cheek, leaving
// the far eye in umber. Paint this gradient on the actual head.
export function portrait(body, w, centre, [pitch, yaw, roll], index) {
  const m = new Model(w, 907, 313, body.name + ' · лицо')
  const skin = [0xf4d3aa, 0xd79573, 0x9f7154, 0x744934][index]
  const hair = [0x37271b, 0x291e18, 0x221b14, 0x241a14][index]
  const shade = [0x49312b, 0x352621, 0x1e1917, 0x211b1b][index]
  const scale = [1.03, 0.94, 0.86, 0.96][index]
  const flesh = (x, y, z) => {
    const light = clamp(0.256 + 4.5 * x + 2 * z + 1.61 * y - 0.35 * Math.exp(-((y + 0.002) ** 2) * 1200))
    return color(shade).lerp(color(skin), light)
  }
  const face = sweep(
    m,
    [
      [0, -0.184, 0.07, 0.001],
      [0, -0.173, 0.064, 0.044, 0.053],
      [0, -0.149, 0.049, 0.074, 0.081],
      [0, -0.102, 0.026, 0.098, 0.112],
      [0, -0.062, 0.011, 0.121, 0.127],
      [0, -0.035, 0.006, 0.132, 0.134],
      [0, 0.003, 0.001, 0.134, 0.133],
      [0, 0.041, 0, 0.132, 0.142],
      [0, 0.094, -0.008, 0.124, 0.134],
      [0, 0.143, -0.016, 0.092, 0.103],
      [0, 0.171, -0.018, 0.052, 0.058],
      [0, 0.179, -0.02, 0.001],
    ],
    (x, y, z) => flesh(x, y, z).lerp(color(hair), clamp((y + 0.41 * Math.abs(x) - 0.129) * 49)),
    w.cpu ? 16 : 24
  )
  fitSkull(face, 0.184)
  const front = surfaceSampler(face, -0.17, 0.1)
  function stroke(nodes, r, c) {
    m.curl(
      nodes.map(([x, y, z = 0]) => [x, y, front(x, y, 0.1) + z]),
      r,
      c,
      8,
      6
    )
  }
  const line = 0x291c17
  // A parting and the two waves at the temples frame a high forehead.
  m.oval([0, 0.04, -0.047], [0.148, 0.164, 0.15], hair, [0.23], 16)
  for (const d of [-1, 1]) {
    m.oval([d * 0.13, -0.034, -0.006], [0.019, 0.039, 0.026], flesh, [0.22], 10)
    m.oval([d * 0.144, -0.035, 0.003], [0.009, 0.021, 0.015], shade, [], 8)
    m.curl(
      [
        [0.014, 0.168, 0.054],
        [d * 0.062, 0.146, 0.083],
        [d * 0.119, 0.096, 0.045],
        [d * 0.139, 0.006, -0.01],
        [d * 0.117, -0.072, -0.085],
      ],
      [0.023, 0.027, 0.027, 0.02, 0.008],
      hair,
      14,
      7
    )
    const cx = d * 0.055,
      cy = -0.006
    m.oval(
      [cx, cy, front(cx, cy)],
      [0.028, 0.009, 0.008],
      index === 0 ? 0xc4a583 : 0x927860,
      [0, d * 0.41, -0.07 * d],
      10
    )
    const ix = cx + [-0.009, 0.008, -0.007, 0][index]
    m.oval([ix, cy, front(ix, cy) + 0.006], [0.0095, 0.009, 0.005], line, [0, d * 0.4], 9)
    stroke(
      [
        [d * 0.026, -0.009, 0.002],
        [d * 0.051, 0.003, 0.005],
        [d * 0.073, 0.001, 0.003],
        [d * 0.087, -0.009],
      ],
      [0.002, 0.0045, 0.004, 0.001],
      line
    )
    stroke(
      [
        [d * 0.018, 0.029],
        [d * 0.048, 0.039],
        [d * 0.074, 0.036],
        [d * 0.101, 0.023],
      ],
      [0.002, 0.006, 0.005, 0.001],
      hair
    )
    m.oval([d * 0.017, -0.069, 0.149], [0.013, 0.011, 0.014], flesh, [], 10)
    m.oval([d * 0.014, -0.075, 0.158], [0.007, 0.004, 0.005], shade, [], 8)
  }
  sweep(
    m,
    [
      [0, -0.079, 0.147, 0.008, 0.011],
      [0, -0.064, 0.156, 0.019, 0.024],
      [0, -0.048, 0.149, 0.016, 0.025],
      [0, 0.011, 0.129, 0.012, 0.015],
      [0, 0.032, 0.123, 0.009],
    ],
    flesh,
    9
  )
  stroke(
    [
      [-0.039, -0.102],
      [-0.012, -0.099, 0.003],
      [0, -0.102, 0.003],
      [0.012, -0.099, 0.003],
      [0.039, -0.102],
    ],
    [0.002, 0.008, 0.007, 0.008, 0.002],
    0x804033
  )
  stroke(
    [
      [-0.034, -0.107],
      [0, -0.116, 0.003],
      [0.034, -0.107],
    ],
    [0.001, 0.009, 0.001],
    index === 0 ? 0xbd6a53 : 0x784434
  )
  stroke(
    [
      [-0.038, -0.102, 0.002],
      [0, -0.107, 0.009],
      [0.038, -0.102, 0.002],
    ],
    [0.001, 0.003, 0.001],
    line
  )
  if (index < 2)
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.041
      m.curl(
        [
          [x * 0.69, 0.11, -0.075],
          [x * 1.02, -0.048, -0.111],
          [x * 1.13, -0.18, -0.139],
          [x * 1.21, -0.287, -0.158],
          [x * 1.14, -0.406 + 0.021 * j, -0.188],
        ],
        [0.022, 0.045, 0.039, 0.031, 0.004],
        j % 2 ? hair : 0x3b2a1c,
        14,
        6
      )
    }
  const o = m.place()
  body.add(o)
  o.position.set(...centre)
  o.scale.setScalar(scale)
  o.rotation.set(pitch, yaw, roll, 'YXZ')
  // Only slight glances are possible under the arch. The two front heads
  // incline to one another, the rear face looks out between them.
  w.animate.push((t) => {
    const a = (t * Math.PI) / 12
    o.rotation.y = yaw + 0.046 * Math.sin((index + 1) * a)
    o.rotation.x = pitch + 0.023 * Math.sin((index + 2) * a)
  })
}
