import { shape } from './tokens.js'
import { color } from '../paint.js'

// The bird by the left rim has a small crest, a blue-green neck and
// a narrow trailing train nearly down to the bank.
export function peacock(person) {
  const bird = shape('Павлин над вишней', (m) => {
    const blue = 0x15515a
    for (const d of [-1, 1]) {
      m.rod([0, 0, d * 0.024], [-0.016, 0.099, d * 0.024], 0.006, 0.008, 0x7e663d, 7)
      m.rod([-0.021, 0, d * 0.024], [0.045, -0.005, d * 0.024], 0.006, 0.002, 0x917d47, 6)
    }
    for (let i = -3; i <= 3; i++) {
      const f = i / 3
      const colour = color(i % 2 ? 0x625132 : 0x89753a)
      const line = Array.from({ length: 13 }, (_, k) => {
        const t = k / 12
        return [
          -0.061 - 0.52 * t - 0.063 * Math.sin(4 * t) + f * 0.045 * t,
          0.104 - 1.09 * t ** 1.76,
          0.072 * f + 0.021 * Math.sin(t * 5),
        ]
      })
      m.curl(line, [0.028, 0.041, 0.027, 0.009, 0.002], () => colour, 25, 6)
      m.curl(
        line.map(([x, y, z]) => [x - 0.014, y + 0.014, z + 0.021]),
        [0.004, 0.006, 0.003, 0.001],
        0xaa8946,
        25,
        4
      )
      m.oval(line[10], [0.012, 0.042, 0.008], blue, [0, 0, -0.28], 8)
    }
    m.oval([-0.018, 0.154, 0], [0.163, 0.079, 0.078], blue, [0, 0, 0.44], 21)
    for (const d of [-1, 1]) {
      m.oval([-0.048, 0.15, 0.053 * d], [0.137, 0.059, 0.031], 0x554431, [0, 0, 0.49], 20)
      for (let k = 0; k < 7; k++) {
        m.oval(
          [-0.09 + 0.012 * k, 0.146 + 0.008 * k, 0.078 * d],
          [0.087, 0.009, 0.008],
          k % 2 ? 0x826939 : 0x392f26,
          [0, 0, 0.44 + 0.028 * k],
          9
        )
      }
    }
    m.curl(
      [
        [0.06, 0.17, 0],
        [0.122, 0.248, 0],
        [0.11, 0.344, 0],
        [0.06, 0.465, 0],
        [0.082, 0.508, 0],
      ],
      [0.069, 0.049, 0.03, 0.018, 0.019],
      blue,
      32,
      9
    )
    m.oval([0.086, 0.503, 0], [0.047, 0.031, 0.035], blue, [], 15)
    for (const d of [-1, 1]) {
      m.oval([0.092, 0.507, 0.031 * d], [0.019, 0.009, 0.004], 0xf1e5b1, [], 10)
      m.oval([0.093, 0.508, 0.036 * d], [0.005, 0.006, 0.002], 0x190e09, [], 9)
    }
    m.rod([0.12, 0.5, 0], [0.197, 0.512, 0], 0.013, 0.001, 0x372d21, 9)
    for (let i = 0; i < 4; i++) {
      const end = [0.024 - 0.011 * i, 0.573 - 0.012 * i, 0.009 * i]
      m.rod([0.076, 0.52, 0], end, 0.002, 0.001, 0x463d31, 5)
      m.oval(end, [0.009, 0.012, 0.006], blue, [], 8)
    }
  })
  bird.position.y = person.userData.height * 0.102
  bird.rotation.y = -Math.PI / 2
  bird.rotation.x = 0.34
  person.userData.attach('Head', bird)
}
