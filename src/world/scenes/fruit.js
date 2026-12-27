import { Model } from '../art.js'
import { actorAt, study } from '../acting.js'
import { pulse } from '../rig.js'
import { point } from '../../cove/studio.js'
import { color, clamp, fb } from '../../paint.js'

export default function (w) {
  const at = (j) => [688 + 11 * j, 624 - 6 * Math.sin(j)]
  const swimmer = (j, target, cue) => study(w, ...at(j), (t) => cue(t % 15.2), target)
  const berry = w.banks?.fruit?.getObjectByName('Тёмное соплодие · купальщики')
  const upperLobe = point(1591, 1178, 5.45).sub(point(1598, 1388, 5.24))
  const worldPoint = upperLobe.clone()
  const berryFocus = () => berry?.localToWorld(worldPoint.copy(upperLobe))

  // The middle swimmer notices the berry, then a glance carries the reaction along the group.
  swimmer(0, actorAt(w, ...at(1)), (t) => {
    const stem = pulse(t, 0.72, 1.48, 2.28, 3.24)
    const reply = pulse(t, 2.77, 3.43, 4.21, 5.37)
    return {
      pitch: -0.046 * stem,
      yaw: 0.061 * reply,
      fix: 0.47 * reply,
      brow: 0.22 * stem,
      smile: 0.14 * reply,
      breath: 0.26 * stem,
    }
  })
  swimmer(1, berryFocus, (t) => {
    const glance = pulse(t, 1.71, 2.41, 3.18, 4.37)
    const smile = pulse(t, 2.53, 3.24, 4.39, 5.72)
    return {
      yaw: -0.054 * glance,
      fix: 0.54 * glance,
      squint: 0.12 * glance,
      brow: 0.13 * glance,
      smile: 0.18 * smile,
      breath: -0.17 * smile,
    }
  })
  swimmer(2, actorAt(w, ...at(6)), (t) => {
    const wait = pulse(t, 3.42, 4.29, 5.03, 6.15)
    const release = pulse(t, 4.81, 5.41, 5.93, 7.23)
    return {
      pitch: -0.032 * wait,
      fix: 0.39 * wait,
      part: 0.13 * release,
      brow: 0.16 * wait,
      smile: 0.1 * release,
      breath: 0.22 * wait - 0.16 * release,
    }
  })

  // Behind the blackberry, a brow and two hands rise from a blue shell.
  // Its curved opening tips toward the viewer.
  const part = (name) => new Model(w, 727, 641, name)
  const m = part('Синяя скорлупа за купальщиками')
  const profile = [
    [0, -35],
    [65, -32],
    [77, -17],
    [79, 1],
    [77, 15],
    [71, 31],
    [62, 47],
    [51, 60],
    [40, 68],
    [37, 70],
    [35, 70],
    [33, 68],
    [35, 65],
    [47, 57],
    [58, 44],
    [65, 28],
    [71, 12],
    [72, -5],
    [65, -25],
    [0, -27],
  ]
  const shell = m.lathe([0, 0, 0], profile, 0x0b2b45, 64)
  const p = shell.attributes.position
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i),
      y = p.getY(i)
    p.setX(i, p.getX(i) * (1 + 0.16 * clamp(y / 68) ** 4))
    p.setY(i, y - 0.55 * z * clamp(y / 70) ** 3)
    p.setZ(i, z * 0.89)
  }
  shell.computeVertexNormals()
  // Sample the blue belly below the opening, clear of the swimmer and water.
  m.wash(shell, [714, 603, 19, 9], 0.31)
  const navy = color(0x0a2942),
    blue = color(0x32617a),
    ochre = color(0xa58169),
    lip = color(0xd6c7a4),
    hollow = color(0x091c2b),
    pigment = navy.clone()
  const rimProfile = [0.18, 0.58, 1, 0.52]
  const { art, color: dye } = shell.attributes
  for (let i = 0; i < p.count; i++) {
    const row = i % profile.length
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const grain = fb(0.092 * x + 0.021 * y, 0.087 * z - 0.016 * y)
    const front = clamp((z + 4) / 37)
    const shoulder = clamp(1 - Math.abs(x - (62 - 0.48 * y)) / 26) * front
    if (row < 8) {
      pigment.copy(navy).lerp(blue, clamp(0.23 + 0.26 * front + 0.64 * shoulder + 0.22 * grain))
      const stroke = shoulder * clamp((y - 14) / 32) * clamp(0.73 + 0.46 * grain)
      pigment.lerp(ochre, 0.62 * stroke)
    } else {
      art.setZ(i, 0)
      if (row < 12) {
        const light = clamp(0.07 + 0.72 * front + 0.28 * shoulder + 0.13 * grain)
        pigment.copy(navy).lerp(lip, rimProfile[row - 8] * light)
      } else {
        pigment.copy(hollow).lerp(blue, clamp((15 - row) * (0.064 + 0.032 * grain)))
      }
    }
    dye.setXYZ(i, pigment.r, pigment.g, pigment.b)
  }
  const skin = (x, y, z) =>
    color(0x805539).lerp(color(0xeed5ac), clamp(0.16 + 0.011 * (y - 36) + z * 0.014 - x * 0.004))
  m.oval([0, 29, 0], [37, 15, 20], skin)
  m.oval([0, 45, 1], [11, 18, 11], skin)
  m.oval([0, 61, 1], [20, 25, 19], skin, [0, -0.11, -0.09], 20)
  m.oval([1, 68, -5], [22, 21, 19], 0x34251e, [], 18)
  for (let j = 0; j < 13; j++) {
    const a = (j - 6) * 0.23
    const y = 78 - 16 * a * a + 1.1 * Math.cos(j * 2.2)
    m.oval(
      [19 * Math.sin(a), y, 15 * Math.cos(a) - 1],
      [4.7, 6.5, 4.3],
      j % 3 ? 0x34261a : 0x503926,
      [0, a, 0.4],
      8
    )
  }
  m.curl(
    [
      [-1, 67, 18],
      [-2, 59, 21],
      [-3, 56, 23],
      [-2, 55, 20],
    ],
    [1.2, 2.1, 2.7, 1.7],
    skin
  )
  for (const d of [-1, 1]) {
    const x = d * 8 - 1
    m.curl(
      [
        [x - 5, 65, 17],
        [x, 67, 18],
        [x + 5, 65, 16],
      ],
      [0.35, 1.1, 0.2],
      0x50331e,
      8,
      5
    )
    m.oval([x, 61, 18], [4.1, 1.7, 1.24], 0xdac6a4, [], 9)
    m.oval([x - 0.8, 60.9, 19], [1.32, 1.52, 0.85], 0x30221c, [], 8)
    m.curl(
      [
        [x - 4, 61, 18],
        [x, 62.6, 19],
        [x + 4, 61, 17.7],
      ],
      [0.3, 0.69, 0.22],
      0x422e21,
      8,
      5
    )
  }
  m.curl(
    [
      [-7, 49, 17],
      [-3, 50, 18.6],
      [2, 49, 17.4],
    ],
    [0.3, 1, 0.3],
    0x8c4936,
    7,
    5
  )
  const hull = m.place(0.011, 0, 0, 0)
  hull.userData.foley = { profile: ['silk', 11, 0.064, 11, 0.79, 'brush'], point: [0, 43, 0] }
  w.animate.push((t) => {
    hull.position.y = 0.022 * Math.sin(1.58 * t)
    hull.rotation.z = 0.021 * Math.sin(1.58 * t - 0.77)
    hull.rotation.x = 0.012 * Math.sin(1.1 * t)
  })
  for (const d of [-1, 1]) {
    const arm = part('Ладонь над краем скорлупы')
    const flesh = (x, y, z) => skin(x + 25 * d, y + 34, z)
    arm.curl(
      [
        [0, 0, 0],
        [d, 20, -1],
        [3 * d, 36, 0],
        [4 * d, 47, 1],
      ],
      [8, 6.6, 4.5, 4.8],
      flesh
    )
    arm.oval([6 * d, 51, 2], [8.6, 11, 4.3], flesh, [0.08, 0, -0.32 * d], 13)
    for (let j = 0; j < 4; j++) {
      const x = (1.8 + j * 4) * d
      const dx = (j * 3.2 - 0.8) * d
      const h = [72, 76, 74, 69][j]
      arm.curl(
        [
          [x, 56, 2],
          [x + dx * 0.55, 63, 2],
          [x + dx, h - 2, 3],
          [x + dx, h, 4],
        ],
        [2.3, 1.94, 1.57, 0.65],
        flesh,
        10,
        6
      )
    }
    arm.curl(
      [
        [2 * d, 48, 3],
        [-3 * d, 53, 5],
        [-8 * d, 58, 7],
        [-10 * d, 61, 7],
      ],
      [3.8, 3, 2, 1],
      flesh,
      10,
      7
    )
    const hand = arm.place()
    hull.add(hand)
    hand.position.set(24 * d, 33, -2)
    w.animate.push((t) => {
      hand.rotation.z = -d * (0.059 + 0.043 * Math.sin(1.51 * t + d))
      hand.rotation.x = 0.042 * Math.sin(1.24 * t + d)
    })
  }
}
