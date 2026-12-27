import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { Model, cream, ink } from '../art.js'
import { mount, accents } from '../chorus.js'
import { base } from '../map.js'
import { clamp, color } from '../../paint.js'

// The fallen pale jug below the board, crop [1512,962,23,27].
// Turn it around the potter's axis first. The lip folds back into a hollow neck.
export default function (w) {
  const part = (name) => new Model(w, 1526, 974, name)
  const m = part('Опрокинутый кувшин')
  const slate = color(0x345b75)
  const pearl = color(0xe9e0c7)
  // The broad pearl patch turns into blue around the belly and foot.
  const glaze = (x, y, z) => {
    const facing = (-0.41 * x - 0.91 * z) / Math.max(0.24, Math.hypot(x, z))
    const belly = Math.exp(-(((y + 0.02) / 0.36) ** 2))
    const foot = 1 - clamp((y + 0.58) / 0.23)
    const turning = 0.023 * Math.sin(49 * y + 6 * x) + 0.019 * Math.sin(31 * y - 9 * z)
    return slate.clone().lerp(pearl, clamp(0.47 + 0.36 * facing + 0.16 * belly - 0.14 * foot + turning))
  }
  const outer = [
    [0, -0.58],
    [0.255, -0.58],
    [0.28, -0.619],
    [0.351, -0.619],
    [0.378, -0.567],
    [0.34, -0.51],
    [0.417, -0.407],
    [0.474, -0.243],
    [0.49, -0.058],
    [0.481, 0.09],
    [0.454, 0.196],
    [0.403, 0.303],
    [0.32, 0.427],
    [0.261, 0.55],
    [0.235, 0.706],
    [0.227, 0.92],
    [0.234, 1.101],
    [0.256, 1.171],
    [0.264, 1.22],
    [0.244, 1.24],
    [0.203, 1.231],
  ]
  const body = m.lathe([0, 0, 0], outer, glaze, 48)
  m.lathe(
    [0, 0, 0],
    [
      outer.at(-1),
      [0.181, 1.198],
      [0.185, 0.734],
      [0.227, 0.526],
      [0.372, 0.24],
      [0.426, 0],
      [0.38, -0.32],
      [0.25, -0.487],
      [0, -0.488],
    ],
    (x, y, z) => color(0x242529).lerp(glaze(x, y, z), clamp((y - 0.83) / 0.4) ** 2),
    48
  )
  for (const [r, y, c] of [
    [0.354, -0.542, 0x577788],
    [0.25, 0.61, 0x8a9a9c],
    [0.235, 1.064, 0x4c6373],
    [0.238, 1.097, 0xa4aeaa],
    [0.253, 1.214, cream],
  ])
    m.ring([0, y, 0], r, 0.014, c)
  // Thumbed ends of a flattened strap joining shoulder and neck.
  const strap = [
    [0.27, 0.235, -0.343],
    [0.393, 0.37, -0.454],
    [0.406, 0.581, -0.464],
    [0.319, 0.811, -0.369],
    [0.264, 0.953, -0.31],
    [0.119, 0.996, -0.162],
  ]
  const handleGlaze = (x, y, z) => {
    const join = clamp(Math.abs(y - 0.62) / 0.39)
    const edge = clamp(0.46 - 3.6 * (0.76 * x + 0.65 * z))
    return slate.clone().lerp(glaze(x, y, z), 0.12 + 0.59 * join + 0.23 * edge)
  }
  m.curl(strap, [0.088, 0.054, 0.047, 0.045, 0.053, 0.08], handleGlaze, 32, 12)
  for (const p of [strap[0], strap.at(-1)]) m.oval(p, [0.092, 0.128, 0.096], handleGlaze, [], 14)
  // In local coordinates +Z now runs out of the mouth.
  for (const g of m.shapes) g.rotateX(Math.PI / 2)
  m.wash(body, [1520, 964, 12, 13], 0.24)
  const jug = m.place(1, -0.54, 0, base(1526, 974) + 0.495)
  // The neck points towards the visitor, leaving clearance at the entrance.
  w.block(jug.position.x, jug.position.z, 0.41)
  w.block(jug.position.x - 0.34, jug.position.z + 0.57, 0.22)
  jug.rotation.order = 'YXZ'
  jug.rotation.x = 0.146

  // An imagined lost die lodged behind the turned rim, ace towards the light.
  const d = part('Кость в горлышке')
  d.ink(mergeVertices(new RoundedBoxGeometry(0.207, 0.207, 0.207, 2, 0.021)), 0xd9bc8b)
  d.oval([0, 0, 0.103], [0.034, 0.034, 0.004], 0x982e22)
  for (const side of [-1, 1]) {
    for (const x of [-0.052, 0.052]) {
      for (const z of [-0.052, 0.052]) {
        if (side > 0 || x === z) d.oval([x, side * 0.103, z], [0.014, 0.003, 0.014], ink, [], 8)
        if (side < 0 || x === z) d.oval([side * 0.103, x, z], [0.003, 0.014, 0.014], ink, [], 8)
      }
    }
    for (const y of [-0.055, 0, 0.055])
      d.oval([side * 0.049, y, -0.103], [0.014, 0.014, 0.003], ink, [], 8)
  }
  d.oval([0, 0.103, 0], [0.014, 0.003, 0.014], ink, [], 8)
  d.oval([0.103, 0, 0], [0.003, 0.014, 0.014], ink, [], 8)
  const die = mount(d, jug, [0, -0.049, 1.092])
  w.jugDie = die
  die.userData.foley = {
    profile: ['dice', 8, 0.145, 13, 0.69, 'chain'],
    point: [0, -0.1, 0.1],
    event: true,
  }
  const tap = accents(w, 'detail', die, 13.7, [2.4])
  w.animate.push((t) => {
    const phase = (t % 13.7) - 2.4
    // Slow tilt on the belly, then a short series of diminishing rebounds.
    const fall = Math.min(1, -phase / 1.34)
    const lift =
      phase < 0
        ? 6.75 * fall * (1 - fall) ** 2
        : 0.54 * Math.abs(Math.sin(10 * phase)) * Math.exp(-1.65 * phase)
    jug.rotation.x = 0.146 - 0.112 * lift
    die.position.z = 1.092 - 0.113 * lift
    die.rotation.z = 0.31 * lift
    die.position.x = 0.049 * Math.sin(die.rotation.z)
    die.position.y = -0.049 * Math.cos(die.rotation.z)
    tap(t)
  })
}
