import { Model } from './art.js'
import { figure } from './towerFigures.js'
import { X, Z } from './map.js'
import { terrainY } from './grove.js'

const bronze = 0xb06a43,
  chestnut = 0x623524,
  pale = 0xf3d7b8

function climbers(m) {
  // Two points of support on the inner curve of the sickle. The free
  // arm falls left into the sky. The second climber hugs the pole below.
  figure(m, {
    size: 0.88,
    skin: bronze,
    hair: 0x221c17,
    yaw: 0.84,
    gaze: -0.38,
    tilt: 0.34,
    hip: [-5.11, 16.84, 0],
    neck: [-5.32, 17.28, 0.05],
    head: [-5.39, 17.4, 0.08],
    arms: [
      [
        [-5.64, 17.05, 0.19],
        [-5.93, 16.9, 0.17],
      ],
      [
        [-5.107, 17.415, -0.194],
        [-5.31, 17.64, -0.035],
      ],
    ],
    legs: [
      [
        [-4.78, 16.71, 0.102],
        [-4.62, 16.37, 0.085],
        [-4.5, 16.17, 0.024],
      ],
      [
        [-4.747, 16.86, -0.118],
        [-4.65, 16.51, -0.11],
        [-4.495, 16.36, -0.051],
      ],
    ],
  })
  figure(m, {
    size: 0.96,
    skin: pale,
    hair: 0x241916,
    yaw: 1.43,
    gaze: 1.03,
    tilt: -0.41,
    hip: [-4.75, 10.33, 0.16],
    neck: [-4.68, 10.87, 0.2],
    head: [-4.64, 11.04, 0.21],
    arms: [
      [
        [-4.642, 11.01, -0.225],
        [-4.51, 11.24, -0.07],
      ],
      [
        [-4.41, 10.92, 0.33],
        [-4.12, 11.16, 0.17],
      ],
    ],
    legs: [
      [
        [-4.62, 9.99, -0.16],
        [-4.66, 9.57, -0.1],
        [-4.577, 9.44, -0.028],
      ],
      [
        [-4.39, 10.11, 0.32],
        [-4.42, 9.68, 0.3],
        [-4.34, 9.51, 0.287],
      ],
    ],
  })
}

function cup(m) {
  // The rim slopes to the right. The seated figure looks up from the
  // near side while the higher figure bends both knees beside the pipe.
  figure(m, {
    size: 1.07,
    skin: 0xd9996c,
    hair: 0x9e512b,
    yaw: -1.35,
    gaze: -0.84,
    tilt: 0.43,
    hip: [0.39, 13.01, 0.18],
    neck: [0.12, 13.52, 0.22],
    head: [0.012, 13.68, 0.25],
    arms: [
      [
        [0.43, 13.34, -0.096],
        [0.39, 13.02, 0.025],
      ],
      [
        [-0.18, 13.23, 0.491],
        [-0.515, 13.071, 0.63],
      ],
    ],
    legs: [
      [
        [0.086, 12.69, 0.024],
        [0.215, 12.128, 0.078],
        [0.016, 12.077, 0.06],
      ],
      [
        [0.036, 12.65, 0.37],
        [0.277, 12.17, 0.41],
        [0.056, 12.112, 0.45],
      ],
    ],
  })
  figure(m, {
    size: 1.03,
    skin: 0xbd8b5d,
    hair: 0x432d1e,
    yaw: 1.42,
    gaze: 1.15,
    tilt: -0.42,
    long: true,
    female: true,
    hip: [-0.465, 12.468, 1.05],
    neck: [-0.485, 13.046, 1.007],
    head: [-0.438, 13.211, 0.972],
    arms: [
      [
        [-0.24, 12.751, 1.146],
        [-0.317, 13.062, 1.083],
      ],
      [
        [-0.278, 12.666, 0.806],
        [-0.407, 12.38, 0.711],
      ],
    ],
    legs: [
      [
        [-0.038, 12.733, 1.011],
        [0.235, 12.361, 0.849],
        [0.139, 12.244, 0.749],
      ],
      [
        [-0.114, 12.539, 0.733],
        [-0.281, 12.188, 0.499],
        [-0.452, 12.176, 0.481],
      ],
    ],
  })
}

function balconies(m) {
  // The head projects out of the broken seed below the tree. The little
  // thorn curls up between the fingers and continues into the long horn.
  figure(m, {
    size: 1.22,
    skin: 0xd59a6e,
    hair: 0x39261b,
    yaw: 0.95,
    gaze: 0.76,
    tilt: 0.25,
    long: true,
    hip: [1.51, 10.699, 0.115],
    neck: [2.12, 10.941, 0.245],
    head: [2.254, 11.079, 0.294],
    arms: [
      [
        [2.406, 10.631, 0.571],
        [2.754, 10.24, 0.785],
      ],
      [
        [2.015, 10.691, -0.314],
        [1.759, 10.628, -0.014],
      ],
    ],
  })
  figure(m, {
    size: 1.16,
    skin: 0xc48050,
    hair: chestnut,
    yaw: 1.54,
    gaze: 1.1,
    tilt: 0.15,
    hip: [1.522, 6.028, 1.22],
    neck: [1.65, 6.714, 1.23],
    head: [1.738, 6.894, 1.234],
    arms: [
      [
        [1.812, 6.266, 1.475],
        [2.205, 6.166, 1.421],
      ],
      [
        [1.724, 6.262, 0.944],
        [2.117, 6.277, 0.935],
      ],
    ],
    legs: [
      [
        [2.05, 6.063, 1.367],
        [2.493, 5.751, 1.405],
        [2.719, 5.651, 1.45],
      ],
      [
        [2.04, 6.062, 1.097],
        [2.514, 5.831, 1.105],
        [2.727, 5.742, 1.126],
      ],
    ],
  })
}

function oval(m, foot) {
  // Faces in the smaller dark aperture. In front, one high knee and a
  // trailing leg straddling the lip of the large recess.
  figure(m, {
    size: 0.95,
    skin: 0xcd9163,
    hair: 0x38251e,
    gaze: 0.29,
    tilt: 0.37,
    hip: [1.73, 2.149, 2.48],
    neck: [1.764, 2.46, 2.86],
    head: [1.752, 2.6, 2.952],
    arms: [
      [
        [1.636, 2.342, 3.06],
        [1.894, 2.374, 3.082],
        [1.661, 2.39, 2.815],
      ],
    ],
  })
  figure(m, {
    size: 0.99,
    skin: 0x9c5936,
    hair: 0x2b1911,
    gaze: -0.33,
    tilt: 0.58,
    hip: [2.065, 2.205, 2.382],
    neck: [2.014, 2.54, 2.775],
    head: [2.023, 2.693, 2.882],
  })
  figure(m, {
    size: 1.07,
    skin: pale,
    hair: 0x211c18,
    yaw: -2.38,
    gaze: -2.04,
    tilt: -0.57,
    hip: [1.933, 1.345, 3.746],
    neck: [1.904, 1.932, 3.527],
    head: [1.867, 2.09, 3.46],
    arms: [
      [
        [1.997, 2.156, 3.188],
        [1.907, 2.36, 3.084],
      ],
      [
        [1.411, 2.054, 3.739],
        [1.095, 2.243, 3.95],
      ],
    ],
    legs: [
      [[2.012, 1.012, 4.035], foot(2.13, 4.409, 0.061), foot(1.992, 4.531, 0.035)],
      [
        [1.444, 1.422, 3.59],
        [1.546, 0.918, 3.615],
        [1.584, 0.686, 3.544],
      ],
    ],
  })
}

function stream(m, foot) {
  const w = m.world
  // Offset the waders in depth along opposite jambs. Leave the narrow
  // strip down the middle free for passage in either direction.
  figure(m, {
    size: 1.03,
    skin: 0xb48259,
    hair: 0x38261e,
    yaw: 0.82,
    gaze: 0.51,
    hip: [-1.604, 0.527, 2.46],
    neck: [-1.619, 1.13, 2.513],
    head: [-1.606, 1.296, 2.627],
    arms: [
      [
        [-1.695, 0.779, 2.78],
        [-1.514, 0.731, 2.984],
      ],
      [
        [-1.459, 0.753, 2.421],
        [-1.473, 0.792, 2.781],
      ],
    ],
    legs: [
      [[-1.615, 0.081, 2.719], foot(-1.686, 2.758, 0.063), foot(-1.586, 2.919, 0.035)],
      [[-1.489, 0.071, 2.479], foot(-1.508, 2.316, 0.06), foot(-1.448, 2.455, 0.032)],
    ],
  })
  figure(m, {
    size: 1.055,
    skin: 0xe8c4a0,
    hair: chestnut,
    yaw: -2.74,
    gaze: -2.17,
    long: true,
    female: true,
    hip: [-0.388, 0.789, 3.567],
    neck: [-0.452, 1.381, 3.453],
    head: [-0.488, 1.552, 3.403],
    arms: [
      [
        [-0.218, 0.978, 3.416],
        [-0.28, 0.77, 3.16],
      ],
      [
        [-0.622, 1.114, 3.324],
        [-0.618, 1.222, 3.016],
      ],
    ],
    legs: [
      [[-0.31, 0.332, 3.432], foot(-0.294, 3.411, 0.065), foot(-0.34, 3.218, 0.034)],
      [[-0.553, 0.35, 3.535], foot(-0.487, 3.805, 0.065), foot(-0.545, 3.608, 0.034)],
    ],
  })
  for (const [x, z, r] of [
    [-1.613, 2.543, 0.207],
    [-0.394, 3.547, 0.237],
    [2.043, 4.121, 0.334],
  ])
    w.block(X(m.u) + x, Z(m.v) + z, r)
}

export function moonFigures(w) {
  const m = new Model(w, 1059, 185, 'На месяце и у входа во дворец')
  climbers(m)
  cup(m)
  balconies(m)
  const foot = (x, z, h) => [x, terrainY(w.ground, x + X(m.u), z + Z(m.v)) + h, z]
  oval(m, foot)
  stream(m, foot)
  return m.place(1, 0, 0, 0)
}
