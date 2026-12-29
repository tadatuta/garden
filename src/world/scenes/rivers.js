import { hillFriends } from '../hillFriends.js'
import { shoreDeer } from '../shoreDeer.js'
import { shoreCircle } from '../shoreCircle.js'
import { eastRiver } from '../eastRiver.js'
import { riverBathers } from '../riverBathers.js'
import { riverCrescent } from '../riverCrescent.js'
import { riverSwimmers } from '../riverSwimmers.js'
import { Model } from '../art.js'
import { riverBalcony } from '../riverBalcony.js'
import { riverNiche } from '../riverNiche.js'
import { Group } from 'three'
import { sweep, placeParts } from '../sculpt.js'
import { pulse } from '../rig.js'
import { clamp, color, mix } from '../../paint.js'
import { crossedCue, cueOffset } from '../events.js'
import { cuts } from '../../foley.js'

const period = 19.1
const call = [period, 5.7]

// The jaw articulates each note. The heavier head follows the phrase over
// seven samples, including the lead-in and release outside the recording.
const notes = cuts.warble[2]
const lift = Array.from({ length: notes.length + 6 }, (_, i) => {
  const at = (j) => notes[i - 3 + j] ?? 0
  return (4 * at(0) + 3 * (at(-1) + at(1)) + 2 * (at(-2) + at(2)) + at(-3) + at(3)) / 16
})

// The bird at left perches on the hook above the pale ball, the one
// at right on the lower water outlet. The reverse is reconstructed.
export function riverCups(w) {
  const model = (name) => new Model(w, 907, 313, name)
  const m = model('Белые чашечки под боковыми шпилями')
  for (const d of [-1, 1]) {
    const cx = (d * 137) / 65,
      cy = (1384 - 743) / 65
    const pearl = (x, y, z) =>
      color(0x435966).lerp(
        color(0xfde5a1),
        clamp(0.62 + (y - cy) * 0.48 + z * 0.32 + 0.121 * Math.cos(12 * x + 3 * y))
      )
    const orb = m.oval([cx, cy, 0], [0.55, 0.57, 0.55], pearl, [], 38)
    m.wash(orb, [d === 1 ? 932 : 874, 178, 15, 15], 0.18)
    for (let j = 0; j < 5; j++) {
      const pt = (angle, t) => [
        cx + 0.551 * Math.cos(t) * Math.sin(angle),
        cy + 0.571 * Math.sin(t),
        0.551 * Math.cos(t) * Math.cos(angle),
      ]
      const a = j * 1.2566
      const nodes = [-1.36, -0.85, -0.51, -0.21, 0.13, 0.46, 0.68, 1.23].map((t, k) =>
        pt(a + 0.16 * Math.sin(k * 2.3 + j * 2), t)
      )
      m.curl(nodes, [0.001, 0.013, 0.018, 0.003], 0x395069, 36, 5)
      m.curl(
        [nodes[3], pt(a + 0.38, 0.05), pt(a + 0.85, -0.1), pt(a + 1.25, -0.28)],
        [0.012, 0.016, 0.011, 0.003],
        0x526773,
        25,
        5
      )
    }
    m.curl(
      [
        [d * 2.38, 9.91, 0.42],
        [d * 2.67, 10.13, 0.47],
        [d * 3.06, 10.19, 0.45],
        [d * 3.32, 10.05, 0.43],
        [d * 3.42, 9.73, 0.4],
      ],
      [0.065, 0.055, 0.061, 0.035, 0.003],
      0x873f22,
      33,
      10
    )
  }
  return m
}
export default function (w) {
  riverBalcony(w)
  riverNiche(w)
  riverSwimmers(w)
  riverCrescent(w)
  riverBathers(w)
  const m = riverCups(w)
  const model = (name) => new Model(w, 907, 313, name)
  const dark = 0x151b20,
    horn = 0x683927
  const perches = new Group()
  const mount = (part, parent, ...position) => {
    const mesh = part.place()
    parent.add(mesh)
    mesh.position.set(...position)
    return mesh
  }
  // The right silhouette shows a pale breast, rust wing and trailing dark
  // tail (tile 56). The darker bird at left is read from tile 39.
  // The plumage on the hidden flank, song and glances are inferred.
  for (const d of [-1, 1]) {
    const right = d > 0
    const plumage = (x, y, z) =>
      color(dark).lerp(color(right ? 0x3e575b : 0x897663), clamp(0.45 + y * 0.7 - z * 0.38))
    const breast = (x, y, z) => {
      const light = clamp(0.27 + 3.5 * x + 0.92 * y - 3.4 * Math.abs(z))
      const contour = clamp((z - 0.045) * 7 + (0.34 - y) * 1.3)
      return color(right ? 0x777e73 : 0x5d6258)
        .lerp(color(right ? 0xf1e6ca : 0xbea583), light)
        .lerp(color(right ? 0xd1b38b : 0x947b5f), contour * 0.27)
    }
    const covert = (rank) => {
      const rust = rank < 3 ? 0xae6d50 : 0x796958
      return (x, y, z) => {
        const shoulder = clamp(0.29 + 2.1 * x + 1.45 * y + 1.4 * Math.abs(z) - rank * 0.12)
        const rim = clamp((Math.abs(z) - 0.12) * 18) * clamp((0.44 - y) * 5)
        return color(right ? 0x24343a : 0x374145)
          .lerp(color(right ? rust : 0x8d8271), shoulder)
          .lerp(color(right ? 0xc08b67 : 0xa7977d), rim * 0.23)
      }
    }
    const crown = (x, y, z) => {
      const cheek = clamp((x + 0.035) * 16) * clamp((0.081 - y) * 21) * clamp((Math.abs(z) - 0.083) * 37)
      return color(0x17262d).lerp(color(0xd6d8bb), cheek)
    }
    const bill = (x, y) =>
      color(dark).lerp(color(right ? 0x406977 : 0x424745), clamp(0.18 + 6 * y - 0.38 * x))
    const body = m,
      start = m.shapes.length
    for (const z of [-0.072, 0.072]) {
      body.curl(
        [
          [0, 0.27, z],
          [-0.07, 0.14, z],
          [0.027, 0.0, z],
        ],
        [0.027, 0.019, 0.016],
        horn,
        9,
        6
      )
      for (const j of [-1, 0, 1]) {
        const x = j === -1 ? -0.14 : 0.18
        body.curl(
          [
            [0.027, 0, z],
            [x / 2, -0.006, z + j * 0.03],
            [x, -0.054, z + j * 0.052],
            [x, -0.094, z + j * 0.052],
          ],
          [0.016, 0.014, 0.011, 0.001],
          horn,
          8,
          5
        )
      }
    }
    const torso = sweep(
      body,
      [
        [-0.33, 0.19, 0, 0.005],
        [-0.14, 0.24, 0, 0.138, 0.113],
        [0.01, 0.32, 0, 0.187, 0.148],
        [0.139, 0.46, 0, 0.145, 0.128],
        [0.18, 0.61, 0, 0.09],
        [0.18, 0.68, 0, 0.01],
      ],
      plumage,
      16
    )
    body.wash(torso, right ? [953, 200, 5.4, 6.5] : [866.4, 172.9, 3.7, 7.7], right ? 0.19 : 0.28)
    body.oval([0.126, 0.323, 0], [0.111, 0.187, 0.127], breast, [0, 0, -0.54], 14)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const z = side * (0.13 - j * 0.008)
        sweep(
          body,
          [
            [0.127, 0.417, z, 0.006],
            [-0.016, 0.39 - j * 0.023, z, right && j < 2 ? 0.078 : 0.069, 0.041],
            [-0.23, 0.32 - j * 0.027, z * 0.76, 0.05, 0.022],
            [-0.47 + j * 0.03, 0.21 - j * 0.033, z * 0.38, 0.002],
          ],
          covert(j),
          8
        )
      }
      sweep(
        body,
        [
          [-0.15, 0.26, 0, 0.016],
          [-0.39, 0.153, 0.036 * side, 0.047, 0.066],
          [-0.65, 0.118, (right ? 0.032 : 0.056) * side, 0.031, right ? 0.044 : 0.059],
          [-0.92, 0.177 + side * (right ? 0.018 : 0.05), (right ? 0.036 : 0.09) * side, 0.001],
        ],
        right ? 0x212c2d : plumage,
        10
      )
    }
    const bird = new Group()
    perches.add(bird)
    bird.position.set(...(right ? [224 / 65, 518 / 65 + 0.413, 0] : [-3.06, 10.255, 0.45]))
    bird.scale.setScalar(right ? 0.79 : 0.7)
    bird.rotation.y = right ? -0.22 : -0.42
    placeParts(body, start, bird.position.toArray(), [0, bird.rotation.y, 0], bird.scale.toArray())
    const skull = model('Тёмная шапочка')
    skull.oval([0.037, 0.061, 0], [0.162, 0.136, 0.132], right ? crown : plumage, [], 16)
    for (const side of [-1, 1]) {
      skull.oval([0.1, 0.075, side * 0.119], [0.032, 0.032, 0.013], right ? 0x505b50 : 0xcd9446, [], 10)
      skull.oval([0.104, 0.074, side * 0.129], [0.023, 0.023, 0.011], dark, [], 9)
      skull.oval([0.111, 0.081, side * 0.139], [0.008, 0.008, 0.004], 0xffebbf, [], 7)
    }
    skull.curl(
      [
        [0.142, 0.079, 0],
        right ? [0.28, 0.064, 0] : [0.241, 0.068, 0],
        right ? [0.572, 0.017, 0] : [0.407, 0.017, 0],
      ],
      [0.055, 0.035, 0.002],
      bill,
      13
    )
    const head = mount(skull, bird, 0.166, 0.552, 0)
    const jaw = model('Нижняя половина клюва')
    jaw.rod([0, 0, 0], [right ? 0.4 : 0.222, 0, 0], 0.032, 0.002, right ? 0x263439 : horn)
    const beak = mount(jaw, head, 0.157, 0.023, 0)
    const rate = 1.27
    if (d > 0)
      head.userData.foley = {
        profile: ['warble', 19, 0.15, 18, rate],
        point: [0.29, 0.03, 0],
        event: true,
      }
    let previous
    w.animate.push((t) => {
      const phase = cueOffset(t, call)
      // The left bird dips towards the water before the call, then listens
      // and gives a second dip in the gap after the right bird's warble.
      if (!right) {
        const inspect = pulse(phase, 14.44, 15.0, 15.28, 16.0)
        const listen = pulse(phase, 0.34, 0.93, 1.88, 2.56)
        const nod = pulse(phase, 2.02, 2.57, 2.82, 3.49)
        head.rotation.y = 0.17 * inspect + 0.39 * listen + 0.19 * nod
        head.rotation.z = -0.115 * inspect + 0.048 * listen - 0.153 * nod
        head.position.y = 0.552 + 0.01 * listen - 0.013 * (inspect + nod)
        return
      }
      if (crossedCue(previous, t, ...call) !== null) w.cue?.('detail', head)
      previous = t
      const age = phase > period - 1 ? phase - period : phase
      const k = age * rate * 20,
        i = Math.floor(k)
      const trill = mix(notes[i] ?? 0, notes[i + 1] ?? 0, k - i)
      const phrase = mix(lift[i + 3] ?? 0, lift[i + 4] ?? 0, k - i)
      const notice = pulse(phase, 15.06, 15.57, 15.79, 16.48)
      const intake = pulse(age, -0.93, -0.41, -0.06, 0.45)
      const settle = pulse(phase, 2.61, 3.19, 3.48, 4.17)
      head.rotation.y = 0.16 * intake - 0.19 * notice - 0.28 * settle
      head.rotation.z = 0.058 * intake - 0.061 * notice + 0.16 * phrase - 0.066 * settle
      head.position.y = 0.552 + 0.007 * intake + 0.018 * phrase - 0.008 * settle
      beak.rotation.z = -0.33 * trill
    })
  }
  m.place(1.06, 0, 0, 0).add(perches)
  shoreCircle(w)
  shoreDeer(w)
  hillFriends(w)
  eastRiver(w)
}
