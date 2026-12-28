import { bank, blackPool } from '../pond/bank.js'
import { PlaneGeometry } from 'three'
import { Study } from '../art.js'
import { color, mix, clamp } from '../../paint.js'
import { bind, pulse } from '../rig.js'

// Below the gathered sash a pale diagonal returns from the right hip to
// the feet. Interpret the dark strip underneath as the turned lining.
export default function (w) {
  bank(w)
  blackPool(w)
  const group = w.scene.getObjectByName('Сотворение Евы')
  const m = new Study(w, 230, 830, 'Отворот розовой мантии', 232, 835)
  const columns = w.cpu ? 36 : 54,
    rows = w.cpu ? 30 : 48
  const fold = (u, t) => {
    const line = u * 19 + 2.1 * Math.sin(t * 2.7 + u) - 1.35 * t
    return Math.cos(line) + 0.36 * Math.cos(2 * line + 0.8) + 0.27 * Math.sin(u * 53 - 4 * t)
  }
  // The pale fold in tile 194 sweeps toward the viewer's left as it falls.
  // Its broad face rolls into a much narrower red crease on the right.
  function diagonal(u, t) {
    const offset = u - (0.43 - 0.23 * t ** 0.8)
    const weight = clamp((t - 0.12) / 0.28) * clamp((1 - t) / 0.13) * clamp(u * 9) * clamp((1 - u) * 9)
    const face = weight * Math.exp(-((offset / (0.105 - 0.027 * t)) ** 2))
    const crease = weight * Math.exp(-(((offset - 0.104 + 0.027 * t) / 0.043) ** 2))
    return [face, crease]
  }
  function point(u, t, inside = 0) {
    const tuck = clamp(t / 0.17)
    // Pick up the corner above Adam’s toes with the lower gown.
    // The lining and both seams use the same lifted edge.
    const pickup = 17.2 * (1 - clamp((u - 0.025) / 0.35)) ** 2
    const bottom = 831 + 3 * Math.sin(6 * u) - 55 * u ** 1.25 - pickup
    const y = mix(745 - 23 * u, bottom, t) + 1.1 * t * fold(u, t)
    const radius = 17.7 + 0.067 * (y - 722) + 1.4 * clamp((y - 784) / 36)
    const azimuth =
      mix(0.101 + 0.37 * Math.sin(t * 3.22) - 0.32 * t, 1.35 + 0.39 * t, u) + 0.063 * Math.sin(t * 6)
    // Let the selvage curl back into the skirt, leaving a line of shade.
    const turn = clamp((t - 0.932) / 0.068)
    const [face, crease] = diagonal(u, t)
    const roll = 2.65 * face * (1 - 0.58 * crease)
    const pleat = mix(-3.5, 4.5 + 1.05 * fold(u, t), tuck) + roll - inside - 3.4 * turn ** 2
    return m.p(
      236 - 4 * clamp((y - 751) / 80) + (1.276 * radius + pleat) * Math.sin(azimuth),
      y - inside * 0.46 - 1.16 * turn ** 2,
      0.87 + (radius + pleat) * Math.cos(azimuth) + 3.6 * t ** 3 * clamp((0.42 - u) * 4)
    )
  }
  for (const lining of [false, true]) {
    const cloth = new PlaneGeometry(1, 1, columns, rows)
    const p = cloth.attributes.position
    for (let j = 0; j < p.count; j++) {
      const u = (j % (columns + 1)) / columns
      const t = Math.floor(j / (columns + 1)) / rows
      const thickness = Math.min(1, t * 36, u * 36, (1 - u) * 36, (1 - t) * 36)
      p.setXYZ(j, ...point(u, t, lining ? 0.92 * thickness : 0))
    }
    cloth.computeVertexNormals()
    m.ink(cloth, (x, y, z, j) => {
      const u = (j % (columns + 1)) / columns
      const t = Math.floor(j / (columns + 1)) / rows
      const [face, crease] = diagonal(u, t)
      const rosy = color(lining ? 0x933c42 : 0xc25258)
      return rosy
        .lerp(color(lining ? 0xdf8c87 : 0xffceaf), 0.76 - 0.56 * u ** 2)
        .lerp(color(lining ? 0xcd7c72 : 0xf5d3b7), (lining ? 0.28 : 0.72) * face)
        .lerp(color(lining ? 0x7d3935 : 0xa54b48), 0.58 * crease)
        .multiplyScalar(0.97 + 0.066 * fold(u, t) - 0.09 * Math.exp(-t * 7))
    })
    if (!lining) m.wash(cloth, [221, 734, 42, 67], 0.15)
  }
  for (const t of [0.956, 0.984]) {
    const seam = Array.from({ length: columns + 1 }, (_, i) => point(i / columns, t))
    m.curl(seam, [0.1, 0.28, 0.35, 0.17], t > 0.96 ? 0x9e4738 : 0xf8c994, 96, 6)
  }
  const edge = Array.from({ length: rows + 1 }, (_, j) => point(0, j / rows))
  m.curl(edge, [0.24, 0.52, 0.42, 0.12], 0xe8a587, 73, 7)
  const cloth = m.place()
  // The turned lining is a child of the group. Give it the same
  // palette and world-space weave as the gown without an extra pose.
  bind(cloth.geometry, 0)
  cloth.material = w.creationPaint
  cloth.onBeforeRender = group.onBeforeRender
  group.add(cloth)
  const pivot = m.p(244, 734, 17)
  cloth.geometry.translate(...pivot.map((v) => -v))
  cloth.position.set(...pivot)
  cloth.userData.foley = { profile: ['silk', 11.4, 0.085, 12, 0.91, 'brush'], point: [0, -51, 10] }
  // The waist stays pinned. The hem catches up after the blessing hand rises.
  w.animate.push((t) => {
    const lift = pulse(t % 13, 0.88, 2.82, 4.22, 6.64)
    cloth.rotation.z = 0.014 * lift + 0.004 * Math.sin(1.6 * t - 0.81)
    cloth.rotation.x = -0.009 * lift - 0.004 * Math.sin(t * 1.6 - 1.4)
  })
}
