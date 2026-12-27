import * as T from 'three'
import { Model } from '../art.js'
import { actorAt, study } from '../acting.js'
import { height, X, Z } from '../map.js'
import { pulse } from '../rig.js'
import { color, clamp } from '../../paint.js'

const { PI, sin, cos } = Math
const reach = 3.24
const pivot = 2.94

// Cross sections run from the back, over the convex valve, round the
// rolled lip and back along the nacre. Both valves meet at the left umbo.
function valve(m, d) {
  const n = 72,
    arch = 24,
    inside = 16
  const arc = (a, inset) => [sin(a) * (1 - 0.057 * inset), cos(a) * (1 - 0.19 * inset)]
  const rows = Array.from({ length: arch + 1 }, (_, j) => arc(PI * (j / arch - 0.5), 0))
  rows.push([0.99, -0.015], [0.966, -0.024])
  for (let j = 0; j <= inside; j++) rows.push(arc(PI * (0.5 - j / inside), 1))
  rows.push([-0.966, -0.024], [-0.99, -0.015], [-1, 0])
  const g = new T.PlaneGeometry(1, 1, n, rows.length - 1)
  const p = g.attributes.position
  const colors = []
  const upper = d > 0
  const shadow = color(upper ? 0x10191d : 0x090f12)
  const slate = color(upper ? 0x536166 : 0x283b42)
  const glint = color(upper ? 0x9ba8a2 : 0x607778)
  const ochre = color(0xac9766)
  const nacreShade = color(0x455256)
  const nacreLight = color(0xb4cfd0)
  const nacreWarm = color(0xd4c5a2)
  for (let i = 0; i <= n; i++) {
    const u = (1 - cos((PI * i) / n)) / 2
    const x = reach * (2 * u - 1)
    const span = sin((PI * i) / n)
    const width = span * (1.07 + 1.03 * u)
    const edge = pivot + d * (upper ? 0.48 : 0.91) * u
    const depth = span * (upper ? 1.26 : 0.79)
    rows.forEach(([s, h], j) => {
      const exterior = j <= arch
      // Fine, oblique growth lines fan out from the hinge on both faces.
      const growth = (105 * u) / (1 + 0.35 * h) + 0.62 * sin(15 * u + 3 * h)
      const ridge = exterior ? (0.5 + 0.5 * cos(growth)) ** 3 : 0
      const y = edge + d * depth * (h + 0.018 * ridge)
      p.setXYZ(j * (n + 1) + i, x, y, d * width * s)
      // Dark arcs sit under broken grey and ochre strokes at the broad end.
      const curve = u / (1 + 0.35 * h)
      const band = (0.5 + 0.5 * cos(39 * curve + 0.64 * sin(12 * u + h))) ** 4
      const streak = 0.5 + 0.5 * sin(26 * u - 13 * h + 1.4 * s)
      const sheen = clamp((u - 0.3) * 1.44) * (0.42 + 0.58 * sin(PI * u))
      const rim = Math.abs(s)
      const dye = exterior
        ? shadow
            .clone()
            .lerp(slate, clamp(0.78 * u + 0.2 * h - 0.29 * band * span))
            .lerp(glint, ridge * sheen * (0.16 + 0.53 * streak))
            .lerp(ochre, sheen * band * streak * (upper ? 0.23 : 0.09))
        : nacreShade
            .clone()
            .lerp(nacreLight, clamp(0.18 + 0.41 * u + 0.45 * rim - 0.19 * h))
            .lerp(nacreWarm, 0.18 * (0.5 + 0.5 * sin(24 * curve + 3 * h)))
      if (j === arch + 1 || j === rows.length - 2) dye.copy(shadow)
      if (j === arch + 2 || j === rows.length - 3) dye.lerp(ochre, 0.23 * span)
      colors[j * (n + 1) + i] = dye
    })
  }
  // A real point on the near inner arc moves with the upper valve.
  const glintPoint = upper
    ? new T.Vector3().fromBufferAttribute(p, (arch + 3 + inside / 2 - 1) * (n + 1) + 28)
    : undefined
  g.computeVertexNormals()
  m.ink(g, (x, y, z, i) => colors[i])
  m.wash(g, upper ? [679, 699, 104, 38] : [679, 734, 104, 25], 0.54)
  for (let i = arch * (n + 1); i < p.count; i++) g.attributes.art.setZ(i, 0)
  return glintPoint
}

export function lowerValve(w) {
  const m = new Model(w, 729, 746, 'Две створки мидии')
  valve(m, -1)
  // Read the three pale dots in the picture as pearls caught along the lip.
  for (const [x, r] of [
    [-0.44, 0.085],
    [1.26, 0.114],
    [2.34, 0.053],
  ]) {
    const u = (x / reach + 1) / 2
    const z = 2 * Math.sqrt(u * (1 - u)) * (1.07 + 1.03 * u) * 0.965
    const y = pivot - 0.91 * u + r * 0.61
    const glaze = (_, py, pz) =>
      color(0x3e5054).lerp(color(0xc8e4d9), clamp(0.32 + (0.54 * (py - y)) / r + (0.24 * (pz - z)) / r))
    m.oval([x, y, z], [r, r, r], glaze, [], 14)
    m.oval([x - r * 0.33, y + r * 0.57, z + r * 0.73], [r * 0.18, r * 0.21, r * 0.13], 0xfff3d2, [], 8)
  }
  for (const detail of m.shapes.slice(1)) m.wash(detail, [750, 744, 3, 3], 0.13)
  m.place(1, 0.02)
}

export default function (w) {
  const shell = w.scene.getObjectByName('Две створки мидии')
  const m = new Model(w, 729, 746, 'Верхняя створка мидии')
  const nacre = valve(m, 1)
  nacre.x += reach
  nacre.y -= pivot
  const focus = new T.Vector3()
  const lid = m.mesh(shell.material)
  lid.name = m.name
  lid.geometry.translate(reach, -pivot, 0)
  lid.position.set(-reach, pivot, 0)
  shell.add(lid)
  const bearer = w.cast.find((a) => a.bearingShell)
  bearer.shellSupport = { lower: shell, upper: lid }
  bearer.bank = w.ground
  lid.userData.foley = {
    profile: ['creak', 8.4, 0.054, 12.8, 1.36],
    cue: [12.8, 1.72],
    point: [0.19, 0, 0],
  }

  // The bent bearer is below the passenger's line of sight. Follow
  // the nacre above the forehead while answering the bearer's breath.
  const ground = new T.Vector3(X(716) - 3.4, 0, Z(746))
  ground.y = height(ground.x, ground.z)
  study(
    w,
    716,
    746,
    (t) => {
      const s = t % 12.8
      const brace = pulse(s, 1.4, 2.04, 2.51, 3.8)
      const release = pulse(s, 2.6, 3.24, 3.85, 5.38)
      return {
        yaw: -0.014 * brace,
        pitch: 0.012 * brace,
        brow: -0.21 * brace,
        smile: -0.13 * brace,
        breath: 0.14 * brace - 0.22 * release,
        fix: 0.24 * brace,
        squint: 0.18 * brace,
      }
    },
    ground
  )
  study(
    w,
    767,
    754,
    (t) => {
      const s = t % 12.8
      const listen = pulse(s, 2.15, 2.63, 3.16, 4.26)
      const settle = pulse(s, 3.36, 4.23, 4.49, 5.88)
      return {
        yaw: 0.008 * listen,
        brow: 0.16 * listen,
        smile: 0.07 * settle,
        breath: -0.13 * listen + 0.12 * settle,
        fix: 0.25 * listen,
        part: 0.15 * settle,
      }
    },
    () => lid.localToWorld(focus.copy(nacre))
  )

  for (const [u, v, at, voice, rate] of [
    [716, 746, 3.24, 'huff', 0.92],
    [767, 754, 4.23, 'sigh', 1.12],
  ]) {
    const actor = actorAt(w, u, v)
    // Portrait geometry is cached across sitters of the same build.
    const face = { ...actor.body.face }
    actor.body = { ...actor.body, face }
    face.breathPeriod = 12.8
    face.breathAt = at
    face.voice = [voice, 7.6, 0.097, 12.8, rate]
  }

  w.animate.push((t) => {
    lid.rotation.z = 0.013 * pulse(t % 12.8, 1.4, 2.04, 2.51, 3.8)
  })
}
