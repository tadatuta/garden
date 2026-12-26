import { Matrix4, Vector3 } from 'three'
import { color } from '../../paint.js'
import { bind, pivot } from '../rig.js'
import { hairStudy } from './hairStudy.js'

// The pale parting breaks into short strokes above the visible temple.
function locks(m, slot) {
  const shade = color(0x705332)
  const light = color(0xc1a268)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const path = Array.from({ length: 25 }, (_, i) => {
        const t = i / 24
        const angle = 0.12 * (1 - t) + d * (1.37 + 0.149 * j) * t
        const arc = 1.11 - 0.102 * j + (0.51 + 0.135 * j) * t ** 2 - 0.048 * Math.sin(8 * t + d)
        const lift =
          0.048 * Math.sin(Math.PI * t) + 0.014 * Math.cos(12 * t + j) - 0.079 * (2 * t - 1) ** 6
        return [
          (0.75 + lift) * Math.sin(arc) * Math.sin(angle),
          0.14 + (0.954 + lift) * Math.cos(arc),
          (0.872 + lift) * Math.sin(arc) * Math.cos(angle) - 0.057,
        ]
      })
      const lock = m.curl(
        path,
        [0.008, 0.044, 0.057, 0.035, 0.003],
        (x, y, z) => shade.clone().lerp(light, 0.24 + 0.35 * y + 0.14 * Math.sin(48 * y + 12 * z + j)),
        30,
        7
      )
      bind(lock, slot, 2)
    }
  }
}

function palmFrame({ wrist, elbow, d }) {
  const along = new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
  const inward = new Vector3(-d, 0, 0.18)
  inward
    .addScaledVector(along, -along.dot(inward))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  const edge = new Vector3().crossVectors(inward, along)
  const frame = new Matrix4().makeBasis(inward, along, edge).setPosition(...wrist)
  return { frame, edge }
}

export function loop(w, a) {
  const { b, body, mount } = a
  a.o.name = 'Всадник с хвостом химеры в руке'
  a.o.rotation.x = 0.04
  // Fine jaw, high cheek, straight bridge and a narrow, lowered eye.
  b[27].elements.splice(0, 8, 0.29, -0.26, -0.23, 0.06, 0.18, 0.68, -0.23, 0.16)
  b[30].fromArray([
    -0.19, -0.52, 0.58, 0.41, -0.17, 0.69, -0.49, -0.22, -0.21, 0.92, -0.47, 0.21, 0.56, -0.42, 0.13,
    0.26,
  ])
  b[31].elements.splice(0, 7, 0.16, -0.41, -0.45, 0.19, -0.24, 0.16, 0.28)
  hairStudy(w, a, 'Короткие светло-русые пряди', locks)
  const [period, call] = mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 2.16],
    voice: 'sigh',
    rate: 0.93,
    look: -0.42,
    pitch: 0.32,
    brace: 0.42,
    clutch: 0.52,
    breath: period / 4,
  }
  const [near, far] = body.arms.map(palmFrame)
  // Centre of the curl between thumb and fingers, in the hand's bind
  // coordinates. The loop passes from the thumb up to the little finger.
  a.tailGrip = new Vector3(0.039, 0.08, 0).applyMatrix4(near.frame)
  a.tailAxis = new Vector3(-0.45, 0.2, 1).transformDirection(near.frame)
  near.frame.invert()
  far.frame.invert()
  const shoulder = body.arms[0].shoulder
  const { origin, frame, slot } = body.face
  const neck = [origin[0], origin[1] - 0.108, origin[2] - 0.018]
  const pivotPoint = new Vector3(body.hips, body.pelvis, 0)
  const spine = new Vector3(0, Math.cos(body.theta), Math.sin(body.theta))
  const turn = new Matrix4(),
    point = new Vector3()
  const along = new Vector3(),
    edge = new Vector3(),
    inward = new Vector3()
  a.elbowDirection = { '-1': [-1, -0.45, 0], 1: [0.54, -0.13, 1] }
  a.carry = (d, wrist, target) => {
    const { glance, braced, lip } = a.character
    const gait = mount.phase + (mount.rideTime ?? 0) * mount.pace
    const rock = (mount.gaitWeight ?? 1) * Math.sin(gait + 0.53)
    if (d < 0) {
      // The near arm is solved first. Turn both shoulder sockets around
      // the spine before planting either wrist. Keep the profile forward.
      turn.makeRotationAxis(spine, -0.84 + 0.062 * braced)
      turn.setPosition(point.copy(pivotPoint).applyMatrix4(turn).negate().add(pivotPoint))
      b[2].multiply(turn)
      pivot(turn, b[0], neck, 0.247 + 0.052 * lip)
      for (let i = slot; i < slot + 10; i++) b[i].premultiply(turn)
      point.fromArray(shoulder).applyMatrix4(b[2])
      point.x -= 0.104
      point.y += -0.012 + 0.013 * rock + 0.024 * glance
      point.z -= 0.566 - 0.018 * braced
      along.set(-0.04, 0.19 + 0.053 * rock, -1).normalize()
      inward.set(1, -0.08, 0)
    } else {
      // His open hand tracks the far temple as the head dips.
      turn.multiplyMatrices(b[slot], frame)
      point.set(0.152 - 0.012 * glance, -0.032 + 0.022 * glance, 0.087 + 0.009 * lip).applyMatrix4(turn)
      along.set(-0.16, 1, -0.62 + 0.09 * braced).transformDirection(turn)
      inward.set(-1, -0.03, -0.29).transformDirection(turn)
    }
    edge.crossVectors(inward, along).normalize()
    inward.crossVectors(along, edge)
    target
      .makeBasis(inward, along, edge)
      .setPosition(point)
      .multiply(d < 0 ? near.frame : far.frame)
  }
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    act(actor, t, eye, distance)
    for (const { id, knuckle, finger, d } of body.arms) {
      const flex = d < 0 ? -0.31 - 0.12 * a.character.braced : 0.74 + 0.07 * a.character.glance
      turn.makeRotationAxis(d < 0 ? near.edge : far.edge, flex)
      point.fromArray(knuckle).applyMatrix4(turn).negate()
      turn.setPosition(point.x + knuckle[0], point.y + knuckle[1], point.z + knuckle[2])
      b[finger].multiplyMatrices(b[id + 2], turn)
    }
  }
}
