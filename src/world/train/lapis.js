import { Matrix4, Vector3 } from 'three'
import { color } from '../../paint.js'
import { bind, pivot, pulse } from '../rig.js'
import { hairStudy } from './hairStudy.js'

// A short, broken chestnut fringe. Carry the longer, darker locks
// around the far temple and curl the ends inwards behind the ears.
function fringe(m, slot) {
  const brown = color(0x51321d)
  const honey = color(0xae7c44)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const phase = 0.73 * j + d
      const path = Array.from({ length: 27 }, (_, i) => {
        const t = i / 26
        const wave = Math.sin(11 * t + phase)
        const a = 0.41 * (1 - t) + d * ((0.84 + 0.31 * j) * t + 0.093 * wave)
        const arc = 0.81 - 0.089 * j + (0.69 + 0.21 * j) * t - 0.09 * Math.sin(9 * t + d)
        const r = 0.018 + 0.037 * wave - 0.108 * (2 * t - 1) ** 6
        return [
          (0.766 + r) * Math.sin(arc) * Math.sin(a),
          0.14 + (0.966 + r) * Math.cos(arc),
          -0.057 + (0.872 + r) * Math.sin(arc) * Math.cos(a),
        ]
      })
      bind(
        m.curl(
          path,
          [0.004, 0.068, 0.076, 0.056, 0.002],
          (x, y, z) =>
            brown.clone().lerp(honey, 0.27 + 0.27 * y + 0.16 * Math.sin(39 * x - 24 * z + phase)),
          29,
          7
        ),
        slot,
        2
      )
    }
  }
}

// Align each bone in the asymmetrical seated pose with the forward
// axis before lifting it. The two knees can then bend in parallel planes.
function align(p, q) {
  const v = new Vector3(...q).sub(new Vector3(...p))
  return new Matrix4()
    .makeRotationY(-Math.asin(v.x / v.length()))
    .multiply(new Matrix4().makeRotationX(Math.atan2(v.y, v.z)))
    .multiply(new Matrix4().makeTranslation(-p[0], -p[1], -p[2]))
}

export function lapis(w, a) {
  const { b, body, o } = a
  o.name = 'Средний седок в синей оболочке'
  o.scale.x = 0.842
  b[27].elements.splice(0, 8, 0.27, -0.22, -0.31, -0.19, 0.36, -0.42, 0.24, 0.12)
  b[30].fromArray([
    0.14, -0.59, 0.43, 0.23, 0.48, 0.49, -0.25, 0.27, 0.18, -0.31, 0.35, 0.51, 0.23, 0.01, -0.4, 0.13,
  ])
  b[31].elements.splice(0, 7, 0.18, -0.38, -0.23, 0.24, 0.64, -0.54, 0.46)
  hairStudy(w, a, 'Каштановая чёлка среднего седока', fringe)

  const period = 26.7
  a.character = {
    name: o.name,
    cue: [period, 8.15],
    voice: 'sigh',
    rate: 0.94,
    look: 0,
    pitch: 0,
    brace: 0.18,
    clutch: 0.26,
    breath: period / 6,
  }
  const legs = body.legs.map(({ hip, knee, ankle, d, thigh }) => {
    const upper = align(hip, knee)
    const lower = align(knee, ankle)
    const point = new Matrix4().makeTranslation(-ankle[0], -ankle[1], -ankle[2])
    const joint = new Vector3()
    return (flex) => {
      const near = d < 0
      const lift = (near ? 0.647 : 0.814) + flex
      const slope = (near ? -0.16 : -0.113) + flex
      const shin = b[thigh + 1]
      b[thigh]
        .makeRotationX(-lift)
        .setPosition(...hip)
        .multiply(upper)
      joint.fromArray(knee).applyMatrix4(b[thigh])
      shin.makeRotationX(-slope).setPosition(joint).multiply(lower)
      joint.fromArray(ankle).applyMatrix4(shin)
      b[thigh + 2]
        .makeRotationX((near ? -1.086 : -1.184) - 2 * flex)
        .setPosition(joint)
        .multiply(point)
      for (let i = thigh; i <= thigh + 2; i++) b[i].premultiply(b[1])
    }
  })

  // The hands are hidden between the sitters. Let the near palm rest
  // along the outer knee, the other a little lower on the far thigh.
  // The original far hand lies flat on the ground. Reorient each palm
  // at the wrist so both thumbs face up on the outer sides of the legs.
  const palms = body.arms.map(({ wrist, d }) => {
    const [x, y, z] = wrist
    const angles = d < 0 ? [0.506, 0.06, 1.538] : [-0.279, 0.154, -1.499]
    const palm = pivot(new Matrix4(), b[0], wrist, ...angles, -x, -y, -z)
    if (d > 0) palm.premultiply(new Matrix4().makeRotationY(-0.121))
    return palm
  })
  a.elbowDirection = { '-1': [-0.16, -1, -0.07], 1: [0.13, -1, -0.32] }
  a.carry = (d, wrist, target) => {
    const press = a.character.braced
    if (d < 0) {
      target
        .makeRotationX(0.105 - 0.17 * press)
        .setPosition(-0.176, 0.468 + 0.032 * press, 0.379)
        .multiply(palms[0])
    } else {
      target
        .makeRotationX(-0.694 - 0.13 * press)
        .setPosition(0.202, 0.343 + 0.022 * press, 0.181)
        .multiply(palms[1])
    }
    target.premultiply(b[1])
  }
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    const u = t % period
    const far = pulse(u, 7.32, 7.96, 8.35, 9.12)
    const near = pulse(u, 9.42, 10.01, 10.7, 11.85)
    a.character.look = 1.46 * far - 2.13 * near
    a.character.pitch = -0.24 * far + 1.53 * near
    act(actor, t, eye, distance)
    const { braced, lip } = a.character
    for (const { finger, id } of body.arms) b[finger].copy(b[id + 2])
    legs[0](0.068 * braced + 0.005 * lip)
    legs[1](0.023 * far - 0.014 * near + 0.01 * lip)
  }
}
