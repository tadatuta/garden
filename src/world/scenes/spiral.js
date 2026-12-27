import { Model } from '../art.js'
import { sweep, join } from '../sculpt.js'
import { color, clamp, TAU } from '../../paint.js'

// The cool rounded patches at the mouth read here as gathered breeches.
const clothSamples = [
  [1182.5, 428.7, 3.4, 7.1],
  [1185.9, 428.1, 3.1, 8.0],
  [1189.5, 428.1, 6.5, 9.2],
  [1198.4, 435.0, 5.9, 7.6],
]

export default function spiral(w) {
  const shell = w.scene.getObjectByName('Раковина на плечах')
  if (!shell) return
  const folds = new Model(w, 1227, 460, 'Пассажиры раковины')
  const clothSides = w.cpu ? 12 : 18
  const linenShadow = color(0x535a51)
  const linenLight = color(0xb9c9cf)
  const legs = []
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.315
    const x = [-3.52, -3.4, -3.21, -3.14][i]
    const y = [2.01, 2.03, 1.92, 1.98][i]
    const hip = i < 2 ? -3.28 : -3.23
    const top = y + (i ? 0.49 : 0.43)
    const skin = color(i < 2 ? 0xc3845e : 0xd6a26f)
    const shade = (_, h) => skin.clone().lerp(color(0xffe3ad), clamp(0.21 + h * 1.8, 0, 0.48))
    const leg = new Model(w, 1227, 460, 'Ступня у края раковины')
    const thigh = sweep(
      folds,
      [
        [hip, top, z, 0.148, 0.14],
        [hip, top - 0.16, z, 0.143, 0.131],
        [(hip + x) / 2, y + 0.22, z, 0.123, 0.113],
        [x, y + 0.09, z, 0.091, 0.084],
        [x, y, z, 0.086, 0.08],
        [x, y - 0.066, z, 0.047, 0.052],
        [x, y - 0.078, z, 0.001],
      ],
      (a, b) => shade(a, 0.1 - (b - y) * 0.54),
      16
    )
    join(thigh, [x, y, z], [0.12, 0.13, 0.12])
    const clothProfile = [
      [-2.77, top + 0.03, z, 0.11],
      [-3.05, top + 0.04, z, 0.208, 0.157],
      [hip + 0.067, top + 0.024, z, 0.212, 0.169],
      [hip + 0.025, top + 0.002, z, 0.201, 0.168],
      [hip, top - 0.043, z, 0.182, 0.16],
      [hip + (x - hip) * 0.11, top - 0.118, z, 0.159, 0.149],
      [hip + (x - hip) * 0.14, top - 0.129, z, 0.165, 0.153],
      [hip, top - 0.148, z, 0.124, 0.117],
    ]
    const gather = [0, 0, 0.02, 0.045, 0.09, 0.07, 0.035, 0]
    const crease = (row, side) => {
      const angle = (TAU * side) / clothSides
      return gather[row] * (0.5 + 0.5 * Math.cos(3 * angle + 0.33 * row + 0.58 * i)) ** 4
    }
    const cloth = sweep(
      folds,
      clothProfile,
      (a, b, c, j) => {
        const row = Math.floor(j / clothSides)
        const crown = clamp(0.65 + 2.3 * (b - top) - 1.35 * (a - hip) - 0.3 * Math.abs(c - z))
        return linenShadow.clone().lerp(linenLight, clamp(crown - 2.5 * crease(row, j % clothSides)))
      },
      clothSides
    )
    // Sink the gathers into the cloth while preserving its rim and leg contacts.
    const p = cloth.attributes.position
    for (let j = 0; j < p.count; j++) {
      const row = Math.floor(j / clothSides)
      const [cx, cy] = clothProfile[row]
      const radius = 1 - crease(row, j % clothSides)
      p.setXYZ(
        j,
        cx + (p.getX(j) - cx) * radius,
        cy + (p.getY(j) - cy) * radius,
        z + (p.getZ(j) - z) * radius
      )
    }
    cloth.computeVertexNormals()
    folds.wash(cloth, clothSamples[i], 0.42)
    // The origin stays at the knee, keeping the heel and toes on one arc.
    const shin = sweep(
      leg,
      [
        [0.061, 0, 0, 0.006],
        [0.032, 0, 0, 0.068],
        [-0.014, 0, 0, 0.082],
        [-0.082, 0, 0, 0.073],
        [-0.165, 0.012, 0, 0.087, 0.079],
        [-0.239, 0.015, 0, 0.08, 0.068],
        [-0.357, 0.009, 0, 0.056, 0.052],
        [-0.464, 0, 0, 0.045, 0.042],
        [-0.501, -0.016, 0, 0.054, 0.046],
        [-0.511, -0.067, 0, 0.044, 0.041],
        [-0.545, -0.129, 0, 0.036, 0.055],
        [-0.56, -0.158, 0, 0.032, 0.058],
        [-0.566, -0.18, 0, 0.008, 0.046],
      ],
      shade,
      16
    )
    join(shin, [0, 0, 0], [0.12, 0.13, 0.12])
    for (let j = 0; j < 5; j++) {
      const r = 0.015 - j * 0.0016
      leg.oval(
        [-0.573, -0.187 + j * 0.004, (i % 2 ? 1 : -1) * (j - 2) * 0.022],
        [1.4 * r, 2.22 * r, r],
        shade,
        [0, 0, -0.29],
        9
      )
    }
    const foot = leg.place()
    shell.add(foot)
    foot.position.set(x, y, z)
    foot.rotation.z = [-0.1, 0.1, 0.18, 0.036][i]
    legs.push([foot, foot.rotation.z])
  }
  const passengers = folds.place()
  shell.add(passengers)
  passengers.position.set(0, 0, 0)
  passengers.userData.foley = { profile: ['silk', 8, 0.068, 15, 0.91, 'brush'], point: [-3.19, 2.41, 0] }
  w.animate.push((t) => {
    for (const [i, [foot, rest]] of legs.entries()) {
      const phase = t * 0.84 + i * 2.87
      foot.rotation.z = rest + 0.11 * Math.sin(2.4 * phase) * (0.5 + 0.5 * Math.cos(phase))
    }
  })
}
