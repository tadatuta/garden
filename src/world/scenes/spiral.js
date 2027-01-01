import { supporting } from '../cast.js'
import { nativeSpan } from '../nativeSpan.js'
import { Vector3 } from 'three'
import { actorAt } from '../acting.js'
import { fitPorters } from '../porters.js'
import { Model } from '../art.js'
import { sweep, join } from '../sculpt.js'
import { pulse } from '../rig.js'
import { color, clamp, TAU } from '../../paint.js'

// The cool rounded patches at the mouth read here as gathered breeches.
const clothSamples = [
  [1182.5, 428.7, 3.4, 7.1],
  [1185.9, 428.1, 3.1, 8.0],
  [1189.5, 428.1, 6.5, 9.2],
  [1198.4, 435.0, 5.9, 7.6],
]
const legGestures = [
  [0.64, 1.18, 1.33, 2.42, 0.079],
  [1.02, 1.66, 1.94, 3.12, 0.052],
  [3.36, 3.96, 4.06, 5.14, -0.063],
  [4.27, 4.79, 5.17, 6.32, -0.039],
]

export default function spiral(w) {
  const shell = w.scene.getObjectByName('Раковина на плечах')
  if (!shell) return
  fitPorters(w, shell)
  const folds = new Model(w, 1227, 460, 'Пассажиры раковины')
  const clothSides = w.cpu ? 12 : 18
  const skinSides = w.cpu ? 12 : 16
  const skinLight = color(0xffe3ad)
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
    const shadow = color(i < 2 ? 0x87523d : 0x9c6242)
    const shade = (light) =>
      skin
        .clone()
        .lerp(shadow, clamp(-light))
        .lerp(skinLight, clamp(light, 0, 0.58))
    const leg = new Model(w, 1227, 460, 'Ступня у края раковины')
    const thighProfile = [
      [hip, top, z, 0.148, 0.14],
      [hip, top - 0.16, z, 0.143, 0.131],
      [(hip + x) / 2, y + 0.22, z, 0.123, 0.113],
      [x + (hip - x) * 0.25, y + 0.156, z, 0.112, 0.102],
      [x, y + 0.09, z, 0.091, 0.084],
      [x, y, z, 0.086, 0.08],
      [x, y - 0.066, z, 0.047, 0.052],
      [x, y - 0.078, z, 0.001],
    ]
    const thigh = sweep(
      folds,
      thighProfile,
      (a, b, c, j) => {
        const [cx] = thighProfile[Math.floor(j / skinSides)]
        const underCloth = clamp((b - top + 0.23) * 8)
        const knee = Math.exp(-((b - y - 0.055) ** 2) / 0.006)
        return shade(0.13 + 3.3 * (cx - a) + 0.9 * (c - z) + 0.16 * knee - 0.55 * underCloth)
      },
      skinSides
    )
    nativeSpan(thigh, supporting(), 9, skinSides)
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
    const shinProfile = [
      [0.061, 0, 0, 0.006],
      [0.032, 0, 0, 0.068],
      [-0.014, 0, 0, 0.082],
      [-0.082, 0, 0, 0.073],
      [-0.165, 0.012, 0, 0.087, 0.079],
      [-0.239, 0.015, 0, 0.08, 0.068],
      [-0.307, 0.012, 0, 0.065, 0.057],
      [-0.357, 0.009, 0, 0.056, 0.052],
      [-0.464, 0, 0, 0.045, 0.042],
      [-0.501, -0.016, 0, 0.054, 0.046],
      [-0.511, -0.067, 0, 0.044, 0.041],
      [-0.545, -0.129, 0, 0.036, 0.055],
      [-0.56, -0.158, 0, 0.032, 0.058],
      [-0.566, -0.18, 0, 0.008, 0.046],
    ]
    const shin = sweep(
      leg,
      shinProfile,
      (a, b, c, j) => {
        const [cx, cy] = shinProfile[Math.floor(j / skinSides)]
        const calf = Math.exp(-((cx + 0.21) ** 2) / 0.025)
        const hollow = Math.exp(-((cx + 0.41) ** 2) / 0.0035)
        return shade(0.18 + 5.1 * (b - cy) + 0.9 * c + 0.15 * calf - 0.22 * hollow)
      },
      skinSides
    )
    nativeSpan(shin, supporting(), 10, skinSides, 0, 9)
    join(shin, [0, 0, 0], [0.12, 0.13, 0.12])
    for (let j = 0; j < 5; j++) {
      const r = 0.015 - j * 0.0016
      leg.oval(
        [-0.573, -0.187 + j * 0.004, (i % 2 ? 1 : -1) * (j - 2) * 0.022],
        [1.4 * r, 2.22 * r, r],
        (_, b, c) => shade(0.16 + 4.6 * (b + 0.177) + 0.9 * c),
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
  // Once the two files turn along the keel the opposite porter is
  // behind the leader's shoulder. Follow the kick that cues his brace.
  const ankle = new Vector3()
  actorAt(w, 1206, 455.7).focusTarget = () => legs[0][0].localToWorld(ankle.set(-0.464, 0, 0))
  const passengers = folds.place()
  shell.add(passengers)
  passengers.position.set(0, 0, 0)
  passengers.userData.foley = { profile: ['silk', 8, 0.068, 15, 0.91, 'brush'], point: [-3.19, 2.41, 0] }
  w.animate.push((t) => {
    const phase = t % (TAU / 0.84)
    for (const [i, [foot, rest]] of legs.entries()) {
      const [start, bend, hold, release, angle] = legGestures[i]
      foot.rotation.z = rest + angle * pulse(phase, start, bend, hold, release)
    }
  })
}
