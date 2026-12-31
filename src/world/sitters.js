import { deferSpan } from './nativeSpan.js'
import { principal } from './cast.js'
import { forgedBody } from './humanforge.js'
import { nativePalm, nativePad, sitterHand } from './nativeHand.js'
import { digit } from './extremities.js'
import { color } from '../paint.js'
import { skinCage } from './anatomy.js'
import { bind } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { MathUtils, Vector3 } from 'three'

// Coordinates follow the painted study. The depth of the palm and the
// foreshortening of the thumb are independent of the direction in the panel.
export function palm(f, [x, y, z], angle, d, tint, gesture = 'relax') {
  const ax = Math.cos(angle),
    ay = Math.sin(angle)
  const point = (u, v, h) => f.p(x + ax * u - ay * d * v, y + ay * u + ax * d * v, z + h)
  // Roll the carpus into the heel of the hand, including bent wrists.
  f.oval(point(0.14, 0, 0.04), [2.31, 2.48, 2.19], tint, [], 24)
  if (!f.classic) nativePad(f.shapes.at(-1), f.form)
  const adam = !f.classic && gesture === 'rest'
  const joined = !f.classic && (f.form.feminine || adam)
  const warm = color(tint).lerp(color(0xc17252), adam ? 0.085 : 0.19)
  const knuckle = () => warm
  sweep(
    f,
    [
      [-2, 0, 0, 1.96, 1.72],
      adam ? [0.06, 0, 0, 1.38, 1.19] : [0.6, 0, 0, 2.46, 1.82],
      adam
        ? [2.85, 0.05, 0.16, 3.29, 1.65]
        : joined
          ? [2.35, 0.1, 0.19, 2.71, 1.49]
          : [3.4, 0.1, 0.21, 3.48, 1.58],
      [5, 0.1, 0.31, 3.37, 1.27],
      [6.1, 0, 0.38, 2.7, 0.96],
      [6.8, 0, 0.41, 0.61, 0.27],
    ].map(([a, b, c, r, t]) => [...point(a, b, c), r, t]),
    knuckle,
    18
  )
  const hand = f.shapes.at(-1)
  const start = f.shapes.length
  if (!f.classic && !joined) nativePalm(hand, f.form, 18, d)
  for (let j = 0; j < 4; j++) {
    const k = j - 1.5,
      long = [6.67, 7.24, 6.39, 5.04][j]
    const fold = gesture === 'bless' && j >= 2 ? 1 : gesture === 'hold' ? 0.84 : 0
    // Follow the arc of Adam’s metacarpals. Only the little finger
    // lifts away from the pair in the middle of the planted hand.
    const path = (t) =>
      adam
        ? point(
            4.91 + (long + 0.84) * t,
            k * (1.61 + 0.06 * t) + (d < 0 && j === 3 ? 0.49 : -0.18) * t * t,
            0.24 + 0.38 * Math.sin(t * Math.PI) + (d < 0 ? 0.32 : 0.86) * t * t
          )
        : point(
            5.34 + long * t * (1 - 0.747 * fold * t),
            k * (1.61 + t * (gesture === 'rest' ? 0.92 : 0.46)),
            0.26 + (fold ? fold * 4.09 : 1.04) * t * t + 0.34 * Math.sin(t * 4 + j * 0.36)
          )
    digit(f, path, (adam ? 1.04 : 0.941) - j * 0.044, tint, [0, 0, 1], 0.86, 1, joined ? null : j + 1)
  }
  const thumb = (t) =>
    adam
      ? point(
          1.08 + (d < 0 ? 6.03 : 6.45) * t,
          -1.06 - (d < 0 ? 6.92 : 6.06) * t + 0.64 * t * t,
          0.27 + (d < 0 ? 0.26 : 1.56) * t * t
        )
      : point(
          0.71 + 5.45 * t + (gesture === 'hold' ? 1.51 * t * t : 0),
          -1.07 - 5.57 * t + 1.72 * t * t,
          1.96 * t * t
        )
  if (joined) {
    digit(
      f,
      (t) => thumb(adam ? 0.31 + 0.69 * t : 0.39 + 0.61 * t),
      adam ? 1.31 : 1.29,
      tint,
      [0, 0, 1],
      0.86,
      1,
      null
    )
    sitterHand(hand, f.shapes.splice(start), d, f.form.feminine)
    return
  }
  sweep(
    f,
    [
      [0, 1.33],
      [0.17, 1.51],
      [0.36, 1.36],
      [0.56, 0.98],
    ].map(([v, r]) => [...thumb(v), r, r * 0.86]),
    knuckle,
    14
  )
  if (!f.classic) nativePalm(f.shapes.at(-1), f.form, 14, d)
  digit(f, (t) => thumb(0.36 + 0.64 * t), 1.13, tint, [0, 0, 1], 0.86, 1, 0)
}
function foot(f, eve, d, tint) {
  const x = eve ? 341 + d * 2 : 215,
    y = eve ? 818 + d * 2 : 829 - d * 2,
    z = eve ? d * 6 - 4 : 4 - d * 6.9
  const angle = eve ? 1.37 : -0.07
  const q = (u, v, h) =>
    f.p(
      x + Math.cos(angle) * u - Math.sin(angle) * v,
      y + Math.sin(angle) * u + Math.cos(angle) * v,
      z + h
    )
  const pad = () => color(tint).lerp(color(0xc56c44), 0.133)
  sweep(
    f,
    [
      [-2, 0, 2.94, 2.9],
      [0.4, 1.23, 3.7, 3.02],
      [3, 1.71, 3.74, 3.07],
      [5.3, 1.03, 2.83, 3.42],
      [9.64, 0.91, 2.32, 4.33],
      [11.55, 0.79, 1.79, 4.23],
      [12.67, 0.71, 0.69, 3.41],
      [12.99, 0.69, 0.04, 0.17],
    ].map(([u, v, a, b]) => [...q(u, v, 0), a, b]),
    pad,
    18
  )
  if (!f.classic) deferSpan(f.shapes.at(-1), f.form, 6, 18)
  // The feet face opposite ways in the panel. Put the hallux on the
  // medial edge of each foot and the nail beds on the instep.
  const facing = eve ? -1 : 1
  for (let i = 0; i < 5; i++) {
    const z = (2 - i) * d * facing * 1.51,
      t = 16.6 - 0.62 * i
    digit(
      f,
      (u) =>
        q(
          10.38 + (t - 10.38) * u,
          0.61 - 0.56 * u + 0.217 * Math.sin(Math.PI * u),
          z * (0.89 + 0.16 * u)
        ),
      1.154 - 0.098 * i,
      tint,
      [facing * Math.sin(angle), facing * Math.cos(angle), 0],
      1.17
    )
  }
}
const bell = (x) => Math.exp(-x * x)
export function sitter(f, eve, tint) {
  if (!f.classic) {
    f.form ??= principal(eve)
    forgedBody(f, eve)
    for (const d of [-1, 1]) {
      foot(f, eve, d, tint)
      const wrist = eve
        ? d < 0
          ? [272, 736, 22]
          : [329, 765, 11]
        : d < 0
          ? [122, 809, 13]
          : [172, 784, -4]
      palm(f, wrist, eve ? (d < 0 ? 3.17 : 1.43) : d < 0 ? 2.54 : 0.86, d, tint, eve ? 'relax' : 'rest')
    }
    return
  }
  // A single subdivision cage from the neck to the wrists and ankles.
  // Turn the hip across the profile, then let the shoulders unwind.
  const rows = eve
    ? [
        [759, 309, 16, 12],
        [754, 308, 16, 13],
        [748, 308, 15, 12],
        [743, 308, 13.5, 11],
        [738, 309, 12.3, 10],
        [734, 310, 12, 9.58],
        [730, 311, 12.53, 10],
        [727, 312, 13.47, 10.5],
        [723, 312, 14.34, 10.71],
        [720, 313, 15, 10.16],
        [716, 313, 16, 9.95],
        [713, 313, 16.22, 9.43],
        [710, 313, 14.1, 8],
        [707, 314, 10.48, 7.28],
        [705, 314, 7.61, 6.1],
        [701, 314, 5.81, 5.8],
        [695, 315, 5.79, 5.08],
      ]
    : [
        [787, 145, 15.7, 10.9],
        [782, 145.8, 16.15, 11.6],
        [777, 144, 15, 11],
        [771, 142, 13.7, 10.78],
        [767, 141, 13.29, 10.49],
        [762, 140, 13.71, 10],
        [758, 139, 14.94, 10.43],
        [754, 138, 15.41, 10.9],
        [750, 137, 16.34, 11],
        [746, 137, 16.71, 11.27],
        [743, 136, 17.53, 10.58],
        [740, 136, 17.79, 9.81],
        [737, 135, 15.2, 8.91],
        [735, 134, 11.63, 7.37],
        [733, 134, 7.95, 6.27],
        [729, 134, 5.89, 6.19],
        [724, 133, 5.76, 5.97],
      ]
  const section = (j, side, front, dy = 0) => {
    const [y, x] = rows[j],
      a = (eve ? -1 : 1) * (1.25 - 0.042 * j)
    return f.p(
      x + side * Math.cos(a) + front * Math.sin(a),
      y + dy,
      front * Math.cos(a) - side * Math.sin(a)
    )
  }
  const trunk = rings(
    f,
    rows.length,
    24,
    (j, a) => {
      const [, , w, h] = rows[j],
        v = Math.sin(a),
        b = Math.cos(a),
        k = Math.abs(v)
      const collar = 0.97 * bell((j - 11.91 - k * 0.9) / 0.58)
      const throat = 1.28 * bell((j - 13.93) / 1.27) * bell((k - 0.492) / 0.217)
      const centre = bell(k / 0.152) * bell((j - 4.24) / 2.42)
      const arch = 0.59 * bell((j - 7.44 + k * 1.58) / 0.69) * bell((k - 0.55) / 0.36)
      const ribs =
        bell((j - 8.61) / 1.77) * ((eve ? 2.7 : 1.36) * bell((k - 0.48) / 0.31) - 0.91 * bell(k / 0.129))
      const back = 1.3 * bell((k - 0.47) / 0.31) * bell((j - 10) / 2.1) - 1.22 * bell(k / 0.148)
      return section(
        j,
        w * v,
        b *
          (h +
            (b > 0 ? collar + throat + ribs - 0.58 * centre + arch + 1.56 * bell((j - 3) / 1.9) : back))
      )
    },
    tint
  )
  bind(trunk, 0)
  const limbs = [],
    saddle = [
      [0, 10],
      [eve ? 5.61 : 4.4, 8.63],
      [eve ? 9.74 : 6.5, 3],
      [eve ? 10.71 : 7.5, -3],
      [eve ? 6.7 : 4.9, -9],
      [1, -12],
    ].map(([dy, z]) => section(0, 0, z, dy))
  for (const d of [-1, 1]) {
    const leg = eve
      ? [
          [309 + 3 * d, 758, 7 * d, 8, 8],
          [308 + 3 * d, 766, 7 * d, 9.74, 7.67],
          [307 + 3 * d, 774, 7 * d, 8.4, 7.27],
          [308 + 3 * d, 786, 7 * d, 6.71, 6.33],
          [310 + 3 * d, 794 + 2 * d, 7 * d, 5.39, 5.61],
          [312 + 3 * d, 798 + 2 * d, 7 * d, 5.82, 5.67],
          [315 + 3 * d, 800 + 2 * d, 7 * d, 5.42, 5.51],
          [320 + 2 * d, 802 + 2 * d, 6 * d, 5.26, 5.17],
          [326 + 2 * d, 805 + 2 * d, 6 * d - 2, 5.77, 5.32],
          [332 + 2 * d, 810 + 2 * d, 6 * d - 3, 4.74, 4.39],
          [339 + 2 * d, 815 + 2 * d, 6 * d - 4, 3.23, 3.31],
          [341 + 2 * d, 819 + 2 * d, 6 * d - 4, 3.17, 3.2],
        ]
      : [
          [147, 786, -7 * d, 10, 7.68],
          [155, 792, -9.5 * d, 9.42, 6],
          [162, 795, -8.06 * d, 9.18, 7.26],
          [173, 799 - 2 * d, -7.67 * d, 7.44, 6.37],
          [180, 803 - 2 * d, -7 * d, 5.91, 5.77],
          [184, 805 - 2 * d, -7 * d, 6.53, 5.84],
          [187, 808 - 2 * d, 1 - 7 * d, 5.43, 5.36],
          [192, 811 - 2 * d, 1 - 7 * d, 5.67, 5.21],
          [198, 815 - 2 * d, 2 - 7 * d, 6.02, 5.36],
          [203, 820 - 2 * d, 2 - 7 * d, 5.14, 4.27],
          [211, 826 - 2 * d, 3 - 7 * d, 3.32, 3.07],
          [216, 830 - 2 * d, 4 - 7 * d, 3.28, 3.2],
        ]
    const arm = eve
      ? d < 0
        ? [
            [303, 713, -6, 5.69],
            [300, 717, -5, 5.11],
            [294, 722, -3, 4.6],
            [290, 726, -1, 3.66],
            [288, 728, 1, 3.97],
            [285, 729, 4, 3.87],
            [280, 731, 12, 3.59],
            [276, 734, 18, 2.62],
            [272, 736, 22, 2.27],
          ]
        : [
            [324, 712, 9, 5.34],
            [327, 716, 10, 5.32],
            [329, 724, 10, 4.53],
            [330, 734, 10, 3.57],
            [330, 738, 10, 3.96],
            [330, 742, 10, 4.12],
            [329, 750, 11, 3.58],
            [329, 760, 11, 2.42],
            [329, 765, 11, 2.21],
          ]
      : d < 0
        ? [
            [123, 740, 10, 5.82],
            [121, 745, 11, 5.63],
            [121, 754, 12.1, 4.47],
            [120.3, 764, 13.3, 3.82],
            [120.6, 768, 13.7, 3.98],
            [122, 774, 13, 4.53],
            [123, 784, 13, 3.63],
            [123, 800, 13, 2.44],
            [122, 809, 13, 2.32],
          ]
        : [
            [148, 740, -11, 5.83],
            [150, 746, -12, 5.61],
            [152, 754, -16.4, 4.54],
            [154, 764, -16.5, 4.02],
            [155.1, 768, -15.3, 4.15],
            [157.5, 773, -12.4, 4.31],
            [163, 777, -9.9, 3.71],
            [168, 781, -6, 2.81],
            [172, 784, -4, 2.36],
          ]
    function part(rows, n) {
      const stations = rows.map(([x, y, z, r, h]) => [...f.p(x, y, z), r, h ?? r * 0.94])
      const g = bind(sweep(f, stations, tint, n), 0)
      // Turn the kneecap and elbow point away from the inside of the
      // bend. A straight support has no bisector, so use the sitter's
      // facing direction there. The held forearm turns out of the panel.
      const lower = rows === leg
      const joint = lower ? 5 : 4
      const centre = new Vector3().fromArray(stations[joint])
      const away = (row) => centre.clone().sub(new Vector3().fromArray(row)).normalize()
      const outer = away(stations[0]).add(away(stations.at(-1)))
      const bend = MathUtils.smoothstep(outer.length(), 0.18, 0.72)
      const axis = new Vector3((eve ? -1 : 1) * (lower ? 1 : -1), 0, 0)
        .lerp(outer.normalize(), bend)
        .normalize()
      const radial = new Vector3()
      const { position: p, color: c } = g.attributes
      for (let i = 0; i < p.count; i++) {
        const j = Math.floor(i / n)
        centre.fromArray(stations[j])
        radial.fromBufferAttribute(p, i).sub(centre)
        const radius = radial.length()
        const side = radial.dot(axis) / radius
        const crease = bell((j - joint) / 0.72)
        const front = bell((side - 1) / 0.32)
        const round = bell((j - (lower ? 8 : 5.2)) / 1.1) * bell((side + 0.79) / 0.63)
        const free = lower ? MathUtils.smoothstep(radial.y / radius, -0.75, -0.17) : 1
        const relief = 0.122 * crease * front + 0.091 * round - 0.064 * crease * bell((side + 1) / 0.36)
        radial.multiplyScalar(1 + free * relief).add(centre)
        p.setXYZ(i, radial.x, radial.y, radial.z)
        c.setXYZ(i, c.getX(i), c.getY(i) * (1 - 0.061 * crease), c.getZ(i) * (1 - 0.086 * crease))
      }
      return g
    }
    limbs.push(
      { g: part(leg, 18), n: 18, cut: 1, side: d, curve: saddle },
      { g: part(arm, 18), n: 18, cut: eve ? 0 : 2, port: d < 0 ? 0 : 1 }
    )
    foot(f, eve, d, tint)
    palm(
      f,
      arm.at(-1),
      eve ? (d < 0 ? 3.17 : 1.43) : d < 0 ? 2.54 : 0.86,
      d,
      tint,
      eve ? 'relax' : 'rest'
    )
  }
  const skin = skinCage(
    f,
    trunk,
    24,
    0,
    rows.length - 1,
    [
      [15, 6, 6, 7],
      [3, 6, 6, 7],
    ],
    limbs,
    (p, c) => {
      const y = f.oy - p.y,
        x = p.x + f.ox
      const shadow = 0.13 * bell((y - (eve ? 701 : 735)) / 5) + 0.064 * bell((y - (eve ? 767 : 797)) / 6)
      const rose = 0.103 * bell((y - (eve ? 797 : 804)) / 5) + 0.089 * bell((y - (eve ? 737 : 767)) / 5)
      c.multiplyScalar(1 - shadow + 0.028 * Math.cos(x * 0.36 + y * 0.14))
      c.y *= 1 - 0.62 * rose
      c.z *= 1 - rose
    }
  )
  // Keep the saddle in the same frame as the otherwise stationary figures.
  bind(skin, 0)
  f.surface(skin, 0.37)
}
