import { casting } from './cast.js'
import { tubeFoot } from './nativeSpan.js'
import { nativePad } from './nativeHand.js'
import { modelJoint } from './figurePlanes.js'
import { miniatureTorso, miniatureSkull } from './miniatures.js'
import { blend, sweep, placeParts } from './sculpt.js'
import { color } from '../paint.js'

// Distant groups on the towers. Landmarks are measured in the support's
// frame, so a hand or foot on a moving support stays there. Size controls
// girth, not the position of the joints. +Z faces the viewer.
export function figure(
  m,
  {
    hip,
    neck,
    head,
    arms = [],
    legs = [],
    size = 1,
    yaw = 0,
    gaze = yaw,
    tilt = 0,
    roll = 0,
    skin = 0xe5bb88,
    hair = 0x51342a,
    long = false,
    female = false,
  }
) {
  const model = casting(m, female)
  const s = size,
    n = m.world.cpu ? 7 : 11
  const shade = color(skin).multiplyScalar(0.77)
  const flesh = color(skin),
    dye = color(skin),
    warm = color(0xb46143)
  const brush = (x, y, z) =>
    dye.copy(flesh).lerp(shade, 0.24 + 0.19 * Math.sin((y * 18 + x * 9 - z * 6) / s))
  const limb = (joint) => (x, y, z) => {
    const distance = Math.hypot(x - joint[0], y - joint[1], z - joint[2]) / s
    return brush(x, y, z).lerp(warm, 0.195 * Math.exp(-112 * distance * distance))
  }
  const offset = (p, x, y, z) => [
    p[0] + s * (x * Math.cos(yaw) + z * Math.sin(yaw)),
    p[1] + s * y,
    p[2] + s * (z * Math.cos(yaw) - x * Math.sin(yaw)),
  ]
  const patch = (p, r, c = brush, rotation = [0, yaw, 0]) =>
    m.oval(
      p,
      r.map((x) => s * x),
      c,
      rotation,
      12
    )
  const line = (path, r, c = brush) =>
    m.curl(
      path,
      r.map((x) => x * s),
      c,
      10,
      8
    )
  const section = (a, b, t, r, d = r) => [...blend(a, b, t), s * r, s * d]
  const width = female ? 0.166 : 0.18
  const depth = [Math.sin(yaw), 0, Math.cos(yaw)]
  if (hip && neck) {
    miniatureTorso(
      m,
      [
        section(hip, neck, -0.18, 0.001),
        section(hip, neck, -0.11, 0.126, 0.105),
        section(hip, neck, 0.06, female ? 0.169 : 0.15, 0.127),
        section(hip, neck, 0.32, female ? 0.106 : 0.124, 0.092),
        section(hip, neck, 0.58, 0.143, 0.108),
        section(hip, neck, 0.78, width, 0.117),
        section(hip, neck, 0.91, width, 0.08),
        section(hip, neck, 1, 0.064, 0.058),
        section(hip, neck, 1.04, 0.014),
      ],
      brush,
      m.world.cpu ? 14 : 22,
      depth,
      [-0.18, -0.11, 0.06, 0.32, 0.58, 0.78, 0.91, 1, 1.04],
      female
    )
  }
  for (const [i, arm] of arms.entries()) {
    if (!arm) continue
    const [elbow, hand, from] = arm
    const shoulder = from ?? offset(blend(hip, neck, 0.85), i ? width : -width, 0, 0)
    const tip = blend(elbow, hand, 1.19)
    const armMesh = sweep(
      m,
      [
        section(shoulder, elbow, -0.154, 0.002),
        section(shoulder, elbow, -0.105, 0.041),
        section(shoulder, elbow, -0.025, 0.062),
        section(shoulder, elbow, 0.05, 0.068),
        section(shoulder, elbow, 0.38, 0.057),
        section(shoulder, elbow, 0.9, 0.043),
        section(shoulder, elbow, 1, 0.043),
        section(elbow, hand, 0.23, 0.048),
        section(elbow, hand, 0.74, 0.028),
        section(elbow, hand, 0.96, 0.034, 0.023),
        [...tip, 0.009 * s, 0.01 * s],
      ],
      limb(elbow),
      n
    )
    modelJoint(armMesh, n, 6, false, model)
    nativePad(patch(hand, [0.032, 0.043, 0.028]), model)
  }
  for (const [i, leg] of legs.entries()) {
    if (!leg) continue
    const [knee, ankle, toe, from] = leg
    const root = from ?? offset(hip, i ? 0.087 : -0.087, 0, 0)
    patch(offset(root, 0, 0.007, -0.039), [0.096, 0.117, 0.091])
    const legMesh = sweep(
      m,
      [
        section(root, knee, -0.13, 0.046),
        section(root, knee, 0.06, 0.103),
        section(root, knee, 0.29, 0.093),
        section(root, knee, 0.72, 0.066),
        section(root, knee, 0.96, 0.059),
        section(root, knee, 1, 0.061),
        section(knee, ankle, 0.13, 0.054),
        section(knee, ankle, 0.38, 0.064),
        section(knee, ankle, 0.86, 0.036),
        section(knee, ankle, 1, 0.036),
        // Round the heel behind the foot, including the raised feet.
        section(knee, ankle, 1.05, 0.031),
        section(knee, ankle, 1.08, 0.016),
        section(knee, ankle, 1.085, 0.001),
      ],
      limb(knee),
      n
    )
    modelJoint(legMesh, n, 5, true, model)
    if (toe)
      tubeFoot(
        line([ankle, blend(ankle, toe, 0.32), blend(ankle, toe, 0.83), toe], [0.045, 0.052, 0.04, 0.012]),
        model
      )
  }
  if (!head) return
  if (neck) line([neck, blend(neck, head, 0.5), head], [0.063, 0.055, 0.056])
  const start = m.shapes.length
  const oval = (p, r, c = skin) => m.oval(p, r, c, [], 13)
  miniatureSkull(m, skin, head[0] + head[1])
  oval([0, 0.036, -0.026], [0.102, 0.106, 0.101], hair)
  oval([-0.015, 0.091, 0.026], [0.088, 0.046, 0.073], hair)
  if (long)
    for (let j = -2; j <= 2; j++) {
      const x = 0.037 * j
      m.curl(
        [
          [x, 0.06, -0.056],
          [x * 1.1, -0.07, -0.08],
          [x * 1.45, -0.184, -0.102],
          [x * 1.22, -0.314 + j * 0.015, -0.155],
        ],
        [0.028, 0.038, 0.033, 0.004],
        hair,
        10,
        6
      )
    }
  for (const d of [-1, 1]) {
    oval([d * 0.09, -0.019, 0.005], [0.016, 0.031, 0.022], shade)
    oval([d * 0.038, 0.019, 0.089], [0.022, 0.005, 0.007], hair)
  }
  placeParts(m, start, head, [tilt, gaze, roll], [s, s, s])
  // Head patches were constructed at the origin before the final transform.
  for (let i = start; i < m.shapes.length; i++) delete m.shapes[i].interior
}
