import { BufferAttribute } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, pivot } from '../rig.js'
import { sweep } from '../sculpt.js'

// Sweep the parting across the forehead. At the temple the ends turn
// back under the pin, leaving a small open loop above the sideburn.
function quiff(m, slot) {
  const wave = [
    [0.327, 0.565, 0.54],
    [0.197, 0.489, 0.735],
    [-0.044, 0.457, 0.823],
    [-0.318, 0.522, 0.714],
    [-0.552, 0.56, 0.464],
    [-0.706, 0.414, 0.269],
    [-0.796, 0.279, 0.142],
    [-0.811, 0.13, 0.209],
    [-0.761, 0.123, 0.314],
    [-0.708, 0.222, 0.32],
    [-0.715, 0.232, 0.236],
  ]
  for (const k of [-1, 0, 1]) {
    const path = wave.map(([x, y, z], j) => {
      const rise = 0.067 * k * Math.sin((Math.PI * j) / 10)
      return [x - rise * 0.31, y + rise, z - rise * 0.38]
    })
    const lock = m.curl(
      path,
      [0.026, 0.071, 0.062, 0.054, 0.033, 0.002],
      [0x45261b, 0x80492b, 0x623723][k + 1],
      49,
      9
    )
    bind(lock, slot, 2)
  }
}

// The two leaves share a short stalk. Corrugate the margins, then run
// the lateral veins from the raised midrib out to alternate teeth.
function blade(m, base, rise, reach, spread, tint) {
  const [x, y, z] = base
  const rows = Array.from({ length: 29 }, (_, i) => {
    const t = i / 28
    const width = spread * Math.sin(Math.PI * t) ** 0.55 * (1.38 - 0.87 * t)
    const arch = Math.sin(t * Math.PI)
    const tooth = i % 2 ? 1.054 : 0.944
    return [
      x - 0.071 * arch + 0.057 * t * t,
      y + rise * t + 0.068 * arch,
      z - reach * t,
      0.001 + width * tooth,
      0.001 + width * 0.167,
    ]
  })
  const pigment = color(tint)
  const leaf = sweep(
    m,
    rows,
    (x, y, z, i) => {
      const fold = 1 + 0.096 * Math.cos((TAU * i) / 32)
      const plane = [1.51, 1.28, 0.83, 0.62, 0.43, 0.62, 1.17, 0.94][i % 8]
      return pigment.clone().multiplyScalar(plane * fold)
    },
    8,
    [-1, 0, 0]
  )
  const p = leaf.attributes.position
  function point(i, side = 0) {
    const j = 8 * i + side
    return [p.getX(j), p.getY(j), p.getZ(j)]
  }
  m.curl(
    rows.map((_, i) => point(i)),
    [0.013, 0.01, 0.004, 0.001],
    0xc9b55b,
    31,
    5
  )
  for (const sign of [-1, 1]) {
    for (let i = 1; i < 23; i += 4) {
      m.curl(
        [point(i), point(i + 2, sign < 0 ? 7 : 1), point(i + 4, sign < 0 ? 6 : 2)],
        [0.006, 0.005, 0.001],
        0xa9a858,
        7,
        4
      )
    }
  }
}

function pin(w, a) {
  const m = new Model(w, a.u, a.v, 'Ореховая веточка с бирюзовой булавкой')
  const { slot } = a.body.face
  quiff(m, slot)
  const fork = [-0.862, 0.488, -0.041]
  const upper = [-0.857, 0.642, -0.109]
  const lower = [-0.878, 0.536, -0.221]
  m.curl(
    [[-0.644, 0.17, 0.084], [-0.828, 0.319, 0.063], fork, upper],
    [0.034, 0.025, 0.017],
    0x825224,
    17,
    6
  )
  m.curl([fork, [-0.87, 0.51, -0.156], lower], [0.026, 0.015, 0.012], 0x958135, 8, 6)
  blade(m, upper, 0.608, 0.357, 0.232, 0x849842)
  blade(m, lower, 0.088, 0.615, 0.189, 0x48682f)
  m.oval(fork, [0.061, 0.111, 0.096], 0xba7731, [-0.31, 0, 0], 14)
  m.oval([-0.903, 0.489, -0.04], [0.039, 0.085, 0.072], 0xf0c65a, [-0.31, 0, 0], 14)
  m.oval([-0.926, 0.491, -0.039], [0.045, 0.072, 0.054], 0x187373, [-0.31, 0, 0], 14)
  m.oval([-0.961, 0.52, -0.018], [0.011, 0.018, 0.013], 0xc8f5d8, [], 8)
  assign(m, 0, slot)
  const sprig = m.mesh(w.flesh)
  const g = sprig.geometry.applyMatrix4(a.b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  sprig.name = m.name
  sprig.onBeforeRender = a.o.onBeforeRender
  a.o.add(sprig)
}

export function hazel(w, a) {
  a.o.name = 'Всадник с веткой орешника'
  const { b } = a
  // A weathered, long face with a dropped nasal tip, square chin,
  // narrow eyes and pale streaks at the temples.
  b[27].elements.splice(0, 8, 0.74, 0.22, -0.38, 0.47, -0.22, 0.48, -0.34, 0.31)
  b[30].fromArray([
    -0.55, 0.43, 0.56, 0.58, -0.53, 0.87, 0.46, 0.32, -0.23, 0.47, -0.65, 0.52, -0.16, 0.76, 0.42, -0.26,
  ])
  b[31].elements.splice(0, 7, 0.41, -0.28, -0.57, -0.43, 0.58, -0.36, -0.22)
  a.character = {
    name: a.o.name,
    cue: [22.1, 6.53],
    voice: 'chuckle',
    rate: 0.89,
    look: -0.41,
    pitch: -1.16,
    brace: 0.46,
    clutch: 0.61,
    breath: 4.27,
  }
  // Follow the kingfisher with his eyes, then tip a loose fist up as
  // he laughs. Both wrists stay behind the front rider's hips.
  // As the shoulder dips, the resting upper arm almost lines up with
  // the low wrist. Keep this elbow outside the ribs through the dip.
  a.elbowDirection = { 1: [0.53, -1, -0.16] }
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const { glance, braced, lip } = a.character
    if (d < 0) {
      const lift = 0.39 * glance + 1.07 * braced + 0.116 * lip
      pivot(
        target,
        b[2],
        wrist,
        -0.22 - 0.93 * lift,
        -0.28 + 0.28 * lift,
        0.15 * lift,
        -0.269 + 0.067 * lift - x,
        0.365 + 0.202 * lift - y,
        0.373 - 0.049 * lift - z
      )
    } else {
      pivot(target, b[1], wrist, 0.42, 0.53, -0.13, 0.27 - x, 0.26 - 0.042 * braced - y, 0.346 - z)
    }
  }
  pin(w, a)
}
