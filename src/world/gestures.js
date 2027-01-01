import { articulated } from './somaHand.js'
import { color } from '../paint.js'

// The angles are in the frame of the palm, before its rotation into
// the painting. Flexion stays independent of the projected silhouette.
export const gestures = {
  bless: {
    origin: [221.38, 706, 29.4],
    along: [0.196, 0.98, 0.095],
    radial: [1, -0.23, -0.72],
    scale: 0.084,
    side: 1,
    pose: [
      [
        [15, 16],
        [9, 13],
        [10, 8],
      ],
      [-4, 2, 11, 5],
      [-3, 5, 11, 5],
      [-13, 68, 76, 40],
      [-18, 66, 77, 38],
    ],
  },
  support: {
    origin: [260.927, 731.563, 27.702],
    along: [0.9171, -0.4386, 0.0375],
    radial: [-0.3811, -0.8997, 0.063],
    scale: 0.083,
    side: -1,
    pose: [
      [
        [-22, 66],
        [-39, 56],
        [-49, 31],
      ],
      [-4, 10, 25, 18],
      [-6, 10, 24, 19],
      [-7, 10, 26, 19],
      [-8, 11, 30, 18],
    ],
  },
  brace: {
    origin: [122, 809, 13],
    along: [-0.78, -0.63, 0.05],
    radial: [0.56, -0.82, 0],
    scale: 0.073,
    side: 1,
    pose: [
      [
        [41, 1],
        [43, 0],
        [45, -6],
      ],
      [-3, 0, 4, 2],
      [-3, 0, 6, 2],
      [-4, 0, 6, 3],
      [-12, 2, 8, 3],
    ],
  },
  far: {
    origin: [171.98, 780.34, -3.8],
    along: [0.61, -0.79, -0.07],
    radial: [-0.33, -0.23, -0.92],
    scale: 0.074,
    side: -1,
    pose: [
      [
        [37, 15],
        [32, 13],
        [30, 10],
      ],
      [-1, 3, 10, 4],
      [-5, 4, 11, 5],
      [-8, 6, 13, 7],
      [-11, 8, 18, 8],
    ],
  },
  held: {
    origin: [272, 736, 22],
    along: [-0.555, -0.84, -0.035],
    radial: [-0.84, 0.55, 0.08],
    scale: 0.081,
    side: 1,
    pose: [
      [
        [43, 17],
        [47, 10],
        [45, 2],
      ],
      [1, -2, 17, 11],
      [0, 1, 20, 12],
      [-3, 5, 21, 13],
      [-7, 10, 25, 13],
    ],
  },
  free: {
    origin: [329, 765, 11],
    along: [0.212, -0.96, 0.025],
    radial: [-0.94, -0.25, -0.32],
    scale: 0.069,
    side: -1,
    pose: [
      [
        [41, 10],
        [41, 7],
        [43, 4],
      ],
      [-4, 1, 9, 7],
      [-4, 1, 13, 7],
      [-5, 2, 17, 9],
      [-8, 5, 21, 12],
    ],
  },
}

export function gesture(f, name, tint) {
  const recipe = gestures[name]
  const g = articulated({
    ...recipe,
    origin: f.p(...recipe.origin),
    tint: color(tint),
    feminine: name === 'held' || name === 'free',
  })
  f.shapes.push(g)
  f.surface(g, 0.24)
  return g
}
