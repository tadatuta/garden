import { Vector3 } from 'three'
import { pulse } from './rig.js'
import { cueOffset } from './events.js'

// Tiles 152–153 and 168. Follow the heads from left to right on either
// side of the red wall, then continue behind them. Depth and timing are
// inferred. The two rows must still leave the passage clear.
const portraits = [
  {
    name: 'Под ягодой слева · синие волосы',
    maturity: 0.18,
    face: [0.38, 0.65, 0.28, -0.34, 0.33, -0.23, 0.19, 0.12],
    skin: [0.46, 0.14, -0.41],
    rest: [0.16, -0.21, 0.24],
    lag: 0.12,
    fix: 0.93,
    part: 0.74,
    brow: 0.23,
    hair: [-1.92, -5.25, -0.31],
    turn: 0.75,
  },
  {
    name: 'Приоткрытый рот над тёмными кудрями',
    maturity: 0.24,
    face: [-0.31, -0.48, 0.19, 0.23, 0.41, -0.22, -0.39, -0.17],
    skin: [0.53, -0.18, 0.34],
    rest: [0.14, -0.09, 0.26],
    lag: 0.18,
    fix: 0.89,
    part: 0.76,
    brow: 0.28,
    hair: [-0.68, -0.33, -0.49],
    turn: 0.11,
  },
  {
    name: 'Светлый профиль у левой кромки шатра',
    maturity: 0.31,
    face: [-0.23, -0.37, 0.46, 0.32, 0.26, 0.29, -0.12, -0.08],
    skin: [0.39, -0.43, 0.56],
    rest: [-0.09, -0.14, -0.19],
    lag: 0.37,
    fix: 0.86,
    part: 0.79,
    brow: 0.16,
    hair: [0.7, 0.2, -0.6],
    turn: -0.68,
  },
  {
    name: 'Светлые кудри у правой кромки шатра',
    maturity: 0.27,
    face: [-0.18, 0.23, 0.37, 0.42, 0.29, 0.16, 0.22, -0.28],
    skin: [-0.21, -0.54, 0.48],
    rest: [0.11, -0.29, -0.24],
    lag: 0.46,
    fix: 0.91,
    part: 0.78,
    brow: 0.32,
    hair: [0.54, 0.13, -0.52],
    turn: -0.72,
  },
  {
    name: 'Сероволосый в профиль у правого края шатра',
    maturity: 0.86,
    face: [0.24, 0.31, 0.27, -0.21, 0.17, -0.43, -0.24, 0.05],
    skin: [-0.32, -0.36, -0.48],
    rest: [-0.17, -0.06, -0.04],
    lag: 0.69,
    fix: 0.82,
    part: 0.13,
    brow: -0.09,
    hair: [-0.51, -0.94, 0.23],
    turn: -0.88,
  },
  {
    name: 'Русые волны под ягодой',
    maturity: 0.22,
    face: [0.12, -0.29, 0.35, 0.21, 0.17, 0.38, -0.32, -0.11],
    skin: [0.48, -0.33, -0.39],
    rest: [0.08, -0.28, 0.17],
    lag: 0.07,
    fix: 0.97,
    part: 0.66,
    brow: 0.12,
    hair: [0.48, 0.21, 0.14],
    turn: 0.25,
  },
  {
    name: 'Запрокинутое лицо с пепельно-каштановыми волосами',
    maturity: 0.54,
    face: [0.29, 0.16, 0.49, -0.24, 0.38, -0.36, 0.43, -0.16],
    skin: [0.34, -0.27, -0.52],
    rest: [-0.12, -0.35, 0.29],
    lag: 0.26,
    fix: 0.94,
    part: 0.8,
    brow: 0.19,
    hair: [-0.83, -1.01, 0.02],
    turn: 0.18,
  },
  {
    name: 'Кудрявый за спинами у левого края шатра',
    maturity: 0.21,
    face: [-0.36, -0.26, 0.32, 0.45, 0.44, -0.39, 0.34, -0.06],
    skin: [0.28, -0.51, 0.19],
    rest: [-0.16, -0.18, -0.33],
    lag: 0.53,
    fix: 0.9,
    part: 0.91,
    brow: 0.14,
    hair: [0.39, 0.28, -0.18],
    turn: -0.46,
  },
  {
    name: 'Узкое светлое лицо у правой кромки шатра',
    maturity: 0.32,
    face: [-0.58, -0.42, 0.14, 0.47, 0.09, 0.31, -0.46, -0.07],
    skin: [0.59, -0.28, -0.14],
    rest: [0.19, 0.12, -0.23],
    lag: 0.54,
    fix: 0.71,
    part: 0.24,
    brow: 0.11,
    hair: [0.45, -0.45, 0.46],
    turn: -0.47,
  },
  {
    name: 'Лицо в тени за кудрями справа',
    maturity: 0.35,
    face: [0.14, -0.16, 0.36, 0.21, 0.18, -0.25, -0.13, -0.09],
    skin: [-0.47, -0.61, -0.45],
    rest: [-0.08, 0.09, -0.16],
    lag: 0.81,
    fix: 0.68,
    part: 0.09,
    brow: 0.07,
    hair: [-0.28, -0.47, 0.6],
    turn: -0.57,
  },
  {
    name: 'Дальний профиль за скорлупой слева',
    maturity: 0.26,
    face: [-0.17, -0.21, 0.24, 0.13, 0.31, 0.18, -0.09, 0.04],
    skin: [0.32, -0.24, -0.27],
    rest: [0.21, -0.24, 0.11],
    lag: 0.63,
    fix: 0.87,
    part: 0.22,
    brow: 0.17,
    hair: [-0.63, -0.75, 0.2],
    turn: 0.12,
  },
]

export function tentGuest(o, index, berry, cue) {
  const portrait = portraits[index]
  const { name, maturity, face, skin, hair, turn, rest, fix, lag, brow, part } = portrait
  const a = o.actor
  o.name = name
  // Use the existing sculpt and pigment controls without copying a mesh
  // for every face in the crowd.
  a.b[27].elements[0] = maturity
  a.b[30].elements.splice(0, face.length, ...face)
  a.b[30].elements.splice(12, 3, ...hair)
  a.b[31].elements.splice(4, 3, ...skin)
  o.rotation.y = turn + 0.08 * o.rotation.y
  const target = new Vector3()
  a.focusTarget = () => berry(target)
  const [yaw, pitch, tilt] = rest
  // Begin looking up before sight() has accumulated its first frame of
  // tracking. Let the visitor and the walking routes interrupt the look.
  a.pitch = -0.42 * fix + pitch
  a.yaw = yaw + 0.48 * turn
  a.tentCue = cue
  a.study = (t) => {
    const k = cueOffset(t - lag, cue, 1.1)
    const follow = pulse(k, -0.97, -0.19, 1.84, 3.91)
    const reply = pulse(k, 0, 0.32, 0.88, 1.96)
    const wander = pulse(k, 5.3, 6.7, 8.1, 10.54)
    const here = (1 - wander) * (1 - (a.stride?.weight ?? 0))
    return {
      fix: fix * (0.81 + 0.19 * follow) * (1 - wander),
      yaw: here * yaw,
      pitch: here * (pitch - 0.075 * follow),
      tilt: here * tilt * (1 - 0.28 * reply),
      part: here * part * (0.56 + 0.44 * reply),
      brow: here * brow * (0.41 + 0.59 * follow),
      breath: here * (0.12 * follow - 0.19 * reply),
    }
  }
}
