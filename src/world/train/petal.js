import { Matrix4, Vector3 } from 'three'
import { bind, pivot } from '../rig.js'
import { hairStudy } from './hairStudy.js'

// The head is concealed in the panel. Keep the hair close to the
// temples, leaving room for both forearms to pass outside the ears.
function temples(m, slot) {
  for (const d of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const line = Array.from({ length: 21 }, (_, i) => {
        const t = i / 20
        const turn = d * (0.37 + 1.23 * t + 0.15 * j - 0.11 * Math.sin(7 * t))
        const arc = 0.98 - 0.139 * j + (0.62 + 0.147 * j) * t + 0.067 * Math.sin(8 * t)
        const rise = 0.039 * Math.sin(11 * t + j) - 0.084 * (2 * t - 1) ** 6
        return [
          (0.753 + rise) * Math.sin(arc) * Math.sin(turn),
          0.14 + (0.958 + rise) * Math.cos(arc),
          (0.875 + rise) * Math.sin(arc) * Math.cos(turn) - 0.057,
        ]
      })
      const lock = m.curl(line, [0.007, 0.046, 0.059, 0.032, 0.003], j % 2 ? 0x986636 : 0x603e25, 26, 7)
      bind(lock, slot, 2)
    }
  }
}

// Measure the plane of each palm in the riding grip. Use its transverse
// axis to open the fingers without twisting the thumb through the palm.
function palmFrame({ d, wrist, elbow }) {
  const up = new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
  const inward = new Vector3(-d, 0, 0.18)
  inward
    .addScaledVector(up, -inward.dot(up))
    .normalize()
    .applyAxisAngle(up, -0.07 * d)
  const edge = new Vector3().crossVectors(inward, up)
  const rest = new Matrix4()
    .makeBasis(inward, up, edge)
    .setPosition(...wrist)
    .invert()
  return { rest, edge }
}

export function petal(w, a) {
  const { b, body, mount } = a
  a.o.name = 'Передний всадник в красном цветке'
  a.o.rotation.x = -0.26
  // Narrow flanks, high cheekbones, a long bridge and a small mouth.
  b[27].elements.splice(0, 8, 0.31, -0.24, -0.16, 0.09, 0.22, 0.39, -0.12, 0.14)
  b[30].fromArray([
    -0.26, -0.51, 0.67, 0.31, 0.39, 0.72, -0.43, -0.19, 0.13, 0.59, -0.46, 0.32, -0.52, 0.47, -0.41, 0.24,
  ])
  b[31].elements.splice(0, 7, 0.38, -0.46, -0.57, 0.34, 0.41, -0.36, 0.58)
  hairStudy(w, a, 'Короткие волны над висками', temples)
  a.character = {
    name: a.o.name,
    cue: [22.4, 6.64],
    voice: 'sigh',
    rate: 0.94,
    look: -0.31,
    pitch: -0.72,
    brace: 0.36,
    clutch: 0.13,
    breath: 4.48,
  }

  const frames = body.arms.map(palmFrame)
  const up = new Vector3(),
    inward = new Vector3(),
    edge = new Vector3()
  a.elbowDirection = { '-1': [-0.53, 0, 0.82], 1: [0.49, 0, 0.84] }
  a.carry = (d, wrist, target) => {
    const { braced, glance, lip } = a.character
    const gait = mount.phase + (mount.rideTime ?? 0) * mount.pace
    const step = Math.sin(gait + 0.54 * d) * (mount.gaitWeight ?? 1)
    const lift = 0.29 * glance + 1.62 * braced + 0.13 * lip
    // The wrists draw together on the exhale. Keep a small stagger
    // along the horse's back so the fingers read separately in profile.
    up.set(-d * (0.12 - 0.09 * lift), 1, 0.24 + 0.088 * d + 0.037 * step).normalize()
    inward.set(-d, 0, 0.34 + 0.21 * lift)
    edge.crossVectors(inward, up).normalize()
    inward.crossVectors(up, edge)
    target
      .makeBasis(inward, up, edge)
      .setPosition(
        d * (0.083 - 0.014 * lift),
        1.075 + 0.029 * lift + 0.006 * step + 0.004 * d,
        0.266 + 0.037 * d - 0.009 * step
      )
      .multiply(frames[d < 0 ? 0 : 1].rest)
      .premultiply(b[2])
  }

  const pose = new Matrix4(),
    offset = new Vector3()
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    act(actor, t, eye, distance)
    for (const { d, finger, knuckle, id } of body.arms) {
      const { edge } = frames[d < 0 ? 0 : 1]
      pose.makeRotationAxis(edge, 0.72 + 0.12 * a.character.glance - 0.061 * a.character.lip)
      offset.fromArray(knuckle).applyMatrix4(pose).negate()
      pose.setPosition(offset.x + knuckle[0], offset.y + knuckle[1], offset.z + knuckle[2])
      b[finger].multiplyMatrices(b[id + 2], pose)
    }
    // Keep the thighs seated. Fold the calves back outside the flanks,
    // retaining the small trailing movement of the feet on each step.
    for (const { thigh, knee, ankle, d } of body.legs) {
      pivot(pose, b[0], knee, 0.76 + 0.019 * d, 0, 0.055 * d)
      b[thigh + 1].premultiply(pose)
      b[thigh + 2].premultiply(pose)
      pivot(pose, b[0], ankle, 0.31)
      b[thigh + 2].multiply(pose)
    }
  }
}
