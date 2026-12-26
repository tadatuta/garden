import { Matrix4, Vector3 } from 'three'
import { color } from '../../paint.js'
import { bind, pivot, pulse } from '../rig.js'
import { hairStudy } from './hairStudy.js'

// A shallow wave above the brow rises to a pale round crown, then
// folds into the darker short locks behind the visible temple.
function locks(m, slot) {
  const shade = color(0x87602f),
    light = color(0xe4c982)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const path = Array.from({ length: 27 }, (_, i) => {
        const t = i / 26
        const arc = 1.12 - 0.119 * j + (0.55 + 0.126 * j) * t * t - 0.085 * Math.sin(7 * t + 0.38 * j)
        const turn = 0.18 * (1 - t) + d * ((1.31 + 0.164 * j) * t + 0.071 * Math.sin(10 * t + j * 0.63))
        const r =
          0.059 * Math.sin(Math.PI * t) + 0.027 * Math.cos(10 * t + 0.76 * j) - 0.094 * (2 * t - 1) ** 6
        return [
          (0.751 + r) * Math.sin(arc) * Math.sin(turn),
          0.14 + (0.954 + r) * Math.cos(arc),
          (0.868 + r) * Math.sin(arc) * Math.cos(turn) - 0.057,
        ]
      })
      const lock = m.curl(
        path,
        [0.009, 0.061, 0.067, 0.044, 0.003],
        (x, y, z) => shade.clone().lerp(light, 0.22 + 0.43 * y + 0.115 * Math.cos(43 * z + 16 * x + j)),
        33,
        7
      )
      bind(lock, slot, 2)
    }
  }
}

// Match the palm pad, a little behind the knuckles, to the flank
// or underside of the fish. Directions here are in the lion's frame.
function grip({ d, wrist, knuckle }, seat) {
  const along = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const inward = new Vector3(-d, 0, 0.18)
  inward
    .addScaledVector(along, -inward.dot(along))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  const edge = new Vector3().crossVectors(inward, along)
  const rest = new Matrix4()
    .makeBasis(inward, along, edge)
    .setPosition(...wrist)
    .invert()
  const normal = d < 0 ? new Vector3(0.18, 0.73, -1) : new Vector3(0.04, 1, 0.4)
  const aim = d < 0 ? new Vector3(1, -0.56, -0.61) : new Vector3(0.56, -0.21, 0.84)
  aim.normalize()
  const side = new Vector3().crossVectors(normal, aim).normalize()
  normal.crossVectors(aim, side)
  const point = d < 0 ? new Vector3(-0.083, 0.522, 0.566) : new Vector3(0.489, 0.429, 0.426)
  const pad = point
    .applyMatrix4(seat)
    .addScaledVector(aim.transformDirection(seat), d < 0 ? -0.081 : -0.06)
    .addScaledVector(normal.transformDirection(seat), d < 0 ? -0.031 : -0.036)
  const hand = new Matrix4()
    .makeBasis(normal, aim, side.transformDirection(seat))
    .setPosition(pad)
    .multiply(rest)
  return { hand, edge }
}

export function fisher(w, a) {
  const { o, b, body, mount } = a
  o.name = 'Всадник с большой рыбой на льве'
  o.position.x = -0.14
  o.rotation.x = 0
  // Sloping brows over close-set eyes, a long bridge and a fine jaw.
  b[27].elements.splice(0, 8, 0.34, -0.16, -0.32, 0.23, 0.29, 0.58, -0.21, -0.11)
  b[30].fromArray([
    -0.23, -0.46, 0.53, 0.32, -0.22, 0.67, -0.29, 0.16, 0.07, 0.68, -0.28, 0.51, 0.92, -0.13, -0.37,
    -0.32,
  ])
  b[31].elements.splice(0, 7, 0.36, -0.25, -0.39, 0.24, 0.48, 0.28, 0.36)
  hairStudy(w, a, 'Светлая волна над лбом', locks)
  const [period, call] = mount.beast.voiceCue
  const start = call + 1.25
  a.fishBeat = (t) => pulse(t % period, start, start + 0.13, start + 0.2, start + 0.61)
  a.character = {
    name: o.name,
    cue: [period, start],
    voice: 'sigh',
    rate: 0.94,
    look: -0.81,
    pitch: 0.64,
    brace: 0.47,
    clutch: 0.64,
    breath: period / 5,
  }

  o.updateMatrix()
  const seat = o.matrix.clone().setPosition(o.position.x, 0, 0).invert()
  const hands = body.arms.map((arm) => grip(arm, seat))
  const turn = new Matrix4()
  const waist = [body.hips, body.pelvis, 0]
  const spine = new Vector3(0, Math.cos(body.theta), Math.sin(body.theta))
  const offset = new Vector3()
  const [x, y, z] = body.face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const neckPoint = []
  let beat = 0
  a.elbowDirection = { '-1': [-1.34, 0.27, -1], 1: [0.03, -1, 0.22] }
  a.carry = (d, wrist, target) => {
    if (d < 0) {
      // Draw back the near shoulder over the tail and pass the opposite
      // arm below the belly. Turn the sockets before either IK solve.
      turn.makeRotationAxis(spine, -0.96)
      offset.fromArray(waist).applyMatrix4(turn).negate()
      turn.setPosition(offset.x, offset.y + body.pelvis, offset.z)
      b[2].multiply(turn)
      pivot(turn, b[0], waist, 0.126 - 0.048 * beat, 0, 0.016)
      b[2].premultiply(turn)
      for (let i = 3; i <= 12; i++) b[i].premultiply(turn)
      offset.fromArray(neck).applyMatrix4(b[3])
      pivot(turn, b[0], offset.toArray(neckPoint), -0.105 - 0.09 * beat, -0.53)
      for (let i = 3; i <= 12; i++) b[i].premultiply(turn)
    }
    target.copy(hands[d < 0 ? 0 : 1].hand)
    target.elements[13] += (0.047 * beat) / o.scale.y
  }

  const act = a.update
  a.update = (actor, t, eye, distance) => {
    beat = a.fishBeat(t)
    act(actor, t, eye, distance)
    for (const { d, knuckle, id, finger } of body.arms) {
      const { edge } = hands[d < 0 ? 0 : 1]
      turn.makeRotationAxis(edge, (d < 0 ? 1.05 : 0.86) - 0.07 * beat)
      offset.fromArray(knuckle).applyMatrix4(turn).negate()
      turn.setPosition(offset.x + knuckle[0], offset.y + knuckle[1], offset.z + knuckle[2])
      b[finger].multiplyMatrices(b[id + 2], turn)
    }
    // The near calf hangs almost vertically, with the toes pointed
    // down. Let the hidden heel trail it by a short distance.
    for (const { d, knee, ankle, thigh } of body.legs) {
      pivot(turn, b[0], knee, d < 0 ? -0.39 : -0.29, 0, -d * 0.078)
      b[thigh + 1].premultiply(turn)
      b[thigh + 2].premultiply(turn)
      pivot(turn, b[0], ankle, d < 0 ? 0.86 : 0.72)
      b[thigh + 2].multiply(turn)
    }
  }
}
