import { Matrix4, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { accents, mount } from '../chorus.js'
import { rings } from '../sculpt.js'

// Two visible lengths of pale steel lie on the same diagonal. Build a
// single blade with a shallow central fuller and a narrow brass cross.
export function sword(w, a, root) {
  const m = new Model(w, a.u, a.v, 'Меч у повязки')
  const count = w.cpu ? 27 : 49
  const section = [
    [-1, 0],
    [-0.89, 0.69],
    [-0.31, 1],
    [-0.24, 0.75],
    [0.23, 0.77],
    [0.34, 1],
    [0.88, 0.72],
    [1, 0],
    [0.88, -0.72],
    [0.34, -1],
    [0.23, -0.77],
    [-0.24, -0.75],
    [-0.31, -1],
    [-0.89, -0.69],
  ]
  rings(
    m,
    count,
    section.length,
    (k, angle) => {
      const [u, v] = section[Math.round((angle * section.length) / (2 * Math.PI))]
      const t = k / (count - 1)
      const span = Math.min(1, t * 9.7 + 0.014)
      return [-0.734 + t * 1.209, u * (0.018 + 0.011 * t) * span, 0.0056 * span * v]
    },
    (x, y, z, i) => {
      const [u, v] = section[i % section.length]
      const line = fb(x * 18, 406 * y)
      const tint = color(0xfff1c7).multiplyScalar(1.38 + 0.3 * line + 0.4 * u)
      if (Math.abs(v) > 0.7 && Math.abs(v) < 0.8) tint.multiplyScalar(0.66)
      if (Math.abs(u) > 0.87) tint.lerp(color(0x767264), 0.45)
      if (Math.abs(x - 0.05) < 0.029 + 0.021 * line) tint.lerp(color(0x994624), 0.55 * (1 - line))
      return tint
    }
  )
  const steel = 0x3d2d22,
    brass = 0xd0a153
  m.oval([0.469, 0, 0], [0.033, 0.034, 0.022], steel)
  for (const s of [-1, 1]) {
    m.curl(
      [
        [0.468, 0, 0],
        [0.47, s * 0.072, 0],
        [0.468, s * 0.151, 0],
      ],
      [0.011, 0.0074, 0.0051],
      brass,
      14,
      8
    )
    m.oval([0.468, s * 0.151, 0], [0.007, 0.008, 0.007], 0xffdea0)
    m.oval([0.471, 0, 0.021 * s], [0.009, 0.009, 0.003], brass)
  }
  m.rod([0.473, 0, 0], [0.675, 0, 0], 0.022, 0.016, 0x402719, 16)
  for (let i = 0; i < 13; i++) {
    const x = 0.488 + i * 0.014
    m.ring(
      [x, 0, 0],
      0.02 - 0.00043 * i,
      0.0025,
      i === 0 || i === 12 ? brass : 0x281a15,
      [0, Math.PI / 2, 0.07],
      14
    )
  }
  m.oval([0.685, 0, 0], [0.025, 0.031, 0.022], 0x4c3621)
  m.ring([0.685, 0, 0], 0.024, 0.003, brass, [0, Math.PI / 2, 0], 18)
  const o = mount(m, a.o, [0, 0, 0])
  o.matrixAutoUpdate = false
  a.o.updateMatrix()
  const relative = root.matrixWorld.clone().invert().multiply(a.o.matrix)
  const inverse = relative.clone().invert()
  const frame = new Matrix4()
  const near = new Vector3(),
    grip = new Vector3(0.57, -0.864, 5.27)
  const axis = new Vector3(),
    up = new Vector3(),
    across = new Vector3()
  const front = new Vector3(0, 0, 1)
  const shift = new Matrix4().makeTranslation(-0.685, 0, 0)
  const scale = new Vector3().setScalar(a.o.scale.y)
  const [period, at] = a.character.cue
  const set = () => {
    near.set(0.11, 1.508, -0.041).applyMatrix4(a.b[2]).applyMatrix4(relative)
    axis.subVectors(grip, near).normalize()
    up.crossVectors(front, axis).normalize()
    across.crossVectors(axis, up)
    frame.makeBasis(axis, up, across).scale(scale).setPosition(grip)
    o.matrix.multiplyMatrices(inverse, frame).multiply(shift)
    o.updateMatrixWorld(true)
  }
  set()
  ;(w.afterHands ??= []).push(set)
  w.animate.push(accents(w, 'quillon', o, period, [at + 0.276], [0.468, 0.092, 0]))
}
