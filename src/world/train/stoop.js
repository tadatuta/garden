import { Matrix4, Quaternion, Vector3 } from 'three'
import { color } from '../../paint.js'
import { bind, pivot } from '../rig.js'
import { hairStudy } from './hairStudy.js'

// The brown hair leaves the forehead clear. Comb the short locks back
// past the temples, following the round outline over the ear.
function swept(m, slot) {
  const shade = color(0x59442d)
  const glint = color(0xb1976b)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const line = Array.from({ length: 23 }, (_, i) => {
        const t = i / 22
        const angle = side * (0.12 + 0.17 * j + 1.57 * t) - 0.07
        const arc = 0.49 + 0.144 * j + (1.24 - 0.078 * j) * t ** 1.52
        const r = 0.024 * Math.sin(9 * t + 0.8 * j) - 0.083 * (2 * t - 1) ** 6
        return [
          (0.756 + r) * Math.sin(arc) * Math.sin(angle),
          0.14 + (0.965 + r) * Math.cos(arc),
          (0.87 + r) * Math.sin(arc) * Math.cos(angle) - 0.057,
        ]
      })
      const lock = m.curl(
        line,
        [0.009, 0.047, 0.052, 0.039, 0.003],
        (x, y, z) => shade.clone().lerp(glint, 0.21 + 0.29 * y + 0.12 * Math.cos(27 * y + 9 * z + j)),
        29,
        7
      )
      bind(lock, slot, 2)
    }
  }
}

export function stoop(w, a) {
  const { b, body, mount } = a
  a.o.name = 'Всадник с опущенной рукой на олене'
  a.o.rotation.x = -0.109
  // Slim upper arms, a long cheek, high pale brow and a short chin.
  b[27].elements.splice(0, 8, 0.24, -0.22, -0.36, 0.12, 0.17, 0.52, -0.18, 0.21)
  b[30].fromArray([
    -0.17, -0.23, 0.57, -0.32, 0.42, 0.54, -0.26, 0.27, -0.12, 0.58, -0.72, 0.36, -0.45, -0.63, -0.18,
    0.31,
  ])
  b[31].elements.splice(0, 7, 0.25, -0.34, -0.42, 0.22, 0.85, 0.72, -0.41)
  hairStudy(w, a, 'Гладкие пряди над висками', swept)

  // His sigh precedes the turn of the stag's head and its call.
  const [period, call] = mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call - 1.45],
    voice: 'sigh',
    rate: 0.94,
    look: 0.47,
    pitch: -0.56,
    brace: 0.36,
    clutch: 0.16,
    breath: period / 5,
  }

  // The near wrist drops towards the neighbouring animal. The other
  // elbow opens out, bringing the hand back inside the stag's antlers.
  a.elbowDirection = { '-1': [-0.94, -0.27, -0.16], 1: [1, 0.23, 0.42] }
  const rest = body.arms.map(({ elbow, wrist }) =>
    new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
  )
  const aim = new Vector3()
  const offset = new Vector3()
  const turn = new Quaternion()
  a.carry = (d, wrist, target) => {
    const { glance, braced, lip } = a.character
    const beat = mount.phase + (mount.rideTime ?? 0) * mount.pace
    const step = Math.sin(beat + d * 0.37) * (mount.gaitWeight ?? 1)
    const draw = 0.48 * glance + braced + 0.14 * lip
    if (d < 0) {
      aim.set(-0.14 - 0.24 * draw, -1, -0.26 + 0.11 * step)
      offset.set(-0.426 - 0.026 * draw, 0.096 + 0.024 * draw + 0.008 * step, -0.021)
    } else {
      aim.set(-0.78, -0.65 + 0.18 * draw, 0.07)
      offset.set(0.202, 0.308 + 0.037 * draw, 0.284 + 0.009 * step)
    }
    turn.setFromUnitVectors(rest[d < 0 ? 0 : 1], aim.normalize())
    offset.sub(aim.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(offset).premultiply(b[2])
  }

  const { knuckle, finger } = body.arms[0]
  const across = new Vector3(1, 0, 0.18).cross(rest[0]).normalize()
  const waist = [body.hips, body.pelvis + 0.087, 0.013]
  const [x, y, z] = body.face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const pose = new Matrix4()
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    act(actor, t, eye, distance)
    const { glance, braced } = a.character
    // Uncurl the fingers as the palm reaches down past the flank.
    pose.makeRotationAxis(across, 0.71 + 0.13 * glance)
    offset.fromArray(knuckle).applyMatrix4(pose).negate()
    pose.setPosition(offset.x + knuckle[0], offset.y + knuckle[1], offset.z + knuckle[2])
    b[finger].multiply(pose)

    // Turn the shoulders towards us but lift the face along the path.
    // The thighs stay fitted to the barrel throughout the breath.
    pivot(pose, b[0], neck, -0.284, 0.294)
    for (let i = 3; i <= 12; i++) b[i].premultiply(pose)
    pivot(pose, b[0], waist, -0.057 * braced, -0.56, 0.109 + 0.043 * glance)
    for (let i = 2; i <= 18; i++) b[i].premultiply(pose)
    for (const arm of body.arms) b[arm.finger].premultiply(pose)
  }
}
