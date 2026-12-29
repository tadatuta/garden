import { figure } from './towerFigures.js'
import { Model } from './art.js'
import { X, Z } from './map.js'

// In the original the left climber looks up, while the climber on
// the opposite bow hangs head down. The hands clasp the glass, not
// the fine pink shoots behind it.
export function budFigures(w) {
  const m = new Model(w, 757, 187, 'На дугах лазурного бутона')
  figure(m, {
    hip: [-2.244, 14.024, 1.038],
    neck: [-2.04, 14.581, 0.94],
    head: [-1.979, 14.751, 0.9],
    size: 1.01,
    skin: 0xd7a077,
    hair: 0x39261e,
    yaw: 1.11,
    gaze: 1.08,
    tilt: -0.28,
    arms: [
      [
        [-1.829, 14.456, 1.185],
        [-1.666, 14.548, 0.879],
      ],
      [
        [-1.842, 14.66, 0.582],
        [-1.49, 14.898, 0.634],
      ],
    ],
    legs: [
      [
        [-1.916, 13.738, 1.305],
        [-2.178, 13.36, 1.164],
        [-2.034, 13.345, 1.167],
      ],
      [
        [-2.234, 13.611, 0.828],
        [-2.286, 13.207, 1.012],
        [-2.163, 13.113, 1.121],
      ],
    ],
  })
  figure(m, {
    hip: [2.209, 14.134, 0.963],
    neck: [2.604, 13.673, 1.153],
    head: [2.693, 13.49, 1.194],
    skin: 0xe6b991,
    hair: 0x47291e,
    yaw: -1.38,
    gaze: -1.3,
    roll: 2.84,
    size: 0.96,
    arms: [
      [
        [2.258, 13.727, 0.817],
        [2.026, 13.574, 0.886],
      ],
      [
        [2.333, 13.411, 1.306],
        [2.169, 13.159, 1.16],
      ],
    ],
    legs: [
      [
        [1.799, 14.293, 0.673],
        [1.596, 14.612, 0.873],
        [1.546, 14.756, 0.797],
      ],
      [
        [1.89, 14.264, 1.089],
        [1.716, 14.738, 0.826],
        [1.69, 14.856, 0.702],
      ],
    ],
  })
  // The two feet straddle the long thin branch projecting left.
  figure(m, {
    hip: [-4.693, 9.362, 1.287],
    neck: [-4.713, 9.973, 1.305],
    head: [-4.754, 10.157, 1.31],
    skin: 0xbf865d,
    gaze: -0.917,
    hair: 0x764126,
    arms: [
      [
        [-5.231, 9.978, 1.338],
        [-5.59, 10.053, 1.29],
      ],
      [
        [-4.218, 9.929, 1.243],
        [-3.903, 9.982, 1.216],
      ],
    ],
    legs: [
      [
        [-5.038, 8.961, 1.309],
        [-5.167, 8.522, 1.338],
        [-5.346, 8.456, 1.36],
      ],
      [
        [-4.357, 8.97, 1.212],
        [-4.268, 8.591, 1.225],
        [-4.138, 8.557, 1.218],
      ],
    ],
  })
  // The distant head peers over the upper edge of the blue bract.
  figure(m, {
    hip: [-3.691, 7.721, 1.751],
    neck: [-4.24, 8.027, 1.617],
    head: [-4.369, 8.168, 1.615],
    yaw: -0.81,
    gaze: -0.6,
    skin: 0xd2a07c,
    size: 0.93,
    arms: [
      [
        [-4.604, 8.103, 1.487],
        [-4.835, 8.132, 1.675],
      ],
      [
        [-4.036, 7.862, 1.928],
        [-4.375, 7.925, 1.977],
      ],
    ],
    legs: [
      [
        [-3.344, 7.516, 1.73],
        [-3.001, 7.377, 1.771],
        [-2.855, 7.309, 1.79],
      ],
      [
        [-3.398, 7.541, 2.026],
        [-3.038, 7.387, 2.188],
        [-2.906, 7.317, 2.263],
      ],
    ],
  })
  m.place(1, 0, 0, 0)
  stream(w)
}

// Preserve the wading line down the middle of the eastern arch.
// The group spans the opening in projection, with the darker two
// figures further back in the shade, against the west abutment.
function stream(w) {
  const m = new Model(w, 757, 187, 'Купальщики у истока')
  for (const [i, [x, z, yaw, skin]] of [
    [3.002, 1.855, 0.27, 0x8b5538],
    [2.971, 2.412, 0.37, 0xcb946a],
    [4.108, 2.868, -0.529, 0xffdeb0],
  ].entries()) {
    const p = (dx, y, dz) => [x + dx, y, z + dz]
    const right = i === 2
    figure(m, {
      size: 0.83,
      hip: p(0, 0.094, 0),
      neck: p(0.017, 0.591, 0.03),
      head: p(0.027, 0.736, 0.058),
      yaw,
      gaze: right ? -0.69 : 0.55,
      skin,
      hair: i ? 0x71402a : 0x261e16,
      long: i === 1,
      arms: [
        right
          ? [p(-0.389, 0.404, -0.003), p(-0.638, 0.319, -0.134)]
          : [p(-0.222, 0.296, 0.074), p(-0.251, 0.05, 0.123)],
        right
          ? [p(0.253, 0.276, 0.117), p(0.131, 0.088, 0.165)]
          : [p(0.298, 0.366, 0.12), p(0.396, 0.224, 0.302)],
      ],
      legs: [-1, 1].map((d) => [
        p(0.093 * d, -0.083, 0.233),
        p(0.08 * d, -0.192, -0.021),
        p(0.077 * d, -0.183, -0.171),
      ]),
    })
    w.block(X(m.u) + x, Z(m.v) + z, 0.155)
  }
  m.place(1, 0, 0, 0)
}
