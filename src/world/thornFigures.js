import { figure } from './towerFigures.js'
import { Model } from './art.js'
import { color, clamp } from '../paint.js'

// At (1163,122) the raised legs are silhouetted against the sky
// inside the hoop. The seat, hand and feet move in the hoop's frame.
export function hoopRider(w, ring) {
  const m = new Model(w, 1206, 313, 'В подвесном кольце')
  figure(m, {
    hip: [-0.015, -1.94, 0],
    neck: [-0.66, -1.625, 0.002],
    head: [-0.755, -1.432, 0.01],
    size: 1.18,
    skin: 0xf0cda1,
    hair: 0x684026,
    yaw: 1.26,
    gaze: 1.08,
    tilt: -0.36,
    roll: 0.38,
    arms: [
      [
        [-0.789, -1.722, 0.238],
        [-0.922, -1.752, 0.072],
      ],
      [
        [-0.415, -1.374, -0.221],
        [-0.324, -0.939, -0.148],
      ],
    ],
    legs: [
      [
        [0.219, -1.405, 0.105],
        [0.531, -0.916, 0.109],
        [0.701, -0.842, 0.088],
      ],
      [
        [0.529, -1.607, -0.092],
        [0.91, -1.201, -0.093],
        [1.088, -1.083, -0.02],
      ],
    ],
  })
  const rider = m.place()
  ring.add(rider)
  rider.position.set(0, 0, 0)
}

// The green fruit rests on the head, not the tower. Knees and feet
// turn to the viewer's right while the two arms spread apart.
export function fruitBearer(m) {
  figure(m, {
    hip: [0.21, 21.19, 0.084],
    neck: [0.011, 21.94, 0.086],
    head: [-0.012, 22.156, 0.097],
    size: 1.24,
    skin: 0xe7ba8d,
    hair: 0x785137,
    yaw: 1.23,
    gaze: 0.98,
    arms: [
      [
        [-0.569, 22.025, 0.322],
        [-0.978, 22.26, 0.344],
      ],
      [
        [0.383, 22.041, -0.114],
        [0.83, 22.312, -0.184],
      ],
    ],
    legs: [
      [
        [0.738, 21.289, 0.223],
        [0.651, 20.78, 0.274],
        [0.909, 20.67, 0.287],
      ],
      [
        [0.746, 21.337, -0.083],
        [0.529, 20.99, -0.122],
        [0.759, 20.968, -0.152],
      ],
    ],
  })
  m.oval(
    [-0.019, 22.65, 0.094],
    [0.349, 0.338, 0.335],
    (x, y, z) =>
      color(0x475020).lerp(color(0xd9c668), clamp(0.55 - 1.21 * x + 0.8 * (y - 22.65) + 0.18 * z)),
    [],
    22
  )
  m.oval([-0.149, 22.789, 0.352], [0.045, 0.067, 0.02], 0xf9e29c, [], 10)
}
