import { Matrix4, Vector3 } from 'three'
import { color } from '../../paint.js'
import { bind, pivot } from '../rig.js'
import { hairStudy } from './hairStudy.js'

// The petals hide the head. Continue the short brown waves of the men
// beside the flower, with a little reflected warmth over the temples.
function waves(m, slot) {
  const shadow = color(0x39241d)
  const light = color(0x925b32)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const path = Array.from({ length: 25 }, (_, i) => {
        const t = i / 24
        const a = 0.18 + d * (1.61 + j * 0.17) * t
        const arc = 1.03 - 0.123 * j + (0.72 + 0.171 * j) * t ** 1.7 + 0.077 * Math.sin(9 * t + d)
        const r = 0.029 * Math.sin(12 * t + j * 0.7) + 0.024 - 0.098 * (2 * t - 1) ** 6
        return [
          (0.756 + r) * Math.sin(arc) * Math.sin(a),
          0.14 + (0.96 + r) * Math.cos(arc),
          (0.867 + r) * Math.sin(arc) * Math.cos(a) - 0.057,
        ]
      })
      const wave = m.curl(
        path,
        [0.006, 0.053, 0.062, 0.047, 0.004],
        (x, y, z) => shadow.clone().lerp(light, 0.28 + 0.22 * y + 0.135 * Math.cos(31 * z + 14 * x + j)),
        29,
        7
      )
      bind(wave, slot, 2)
    }
  }
}

// Recover the palm frame used to sculpt the riding grip. Turn the two
// palms inwards so their fingers curl around successive parts of the stem.
function grip({ d, wrist, knuckle }) {
  const up = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const palm = new Vector3(-d, 0, 0.18)
  palm
    .addScaledVector(up, -palm.dot(up))
    .normalize()
    .applyAxisAngle(up, -0.07 * d)
  return new Matrix4()
    .makeBasis(palm, up, new Vector3().crossVectors(palm, up))
    .setPosition(...wrist)
    .invert()
}

export function bud(w, a) {
  const { b, body, mount } = a
  a.o.name = 'Второй всадник под красным цветком'
  // A full thigh and lean forearms. Narrow the lower cheeks towards
  // a square chin, with a slight shadow along the jaw.
  b[27].elements.splice(0, 8, 0.39, 0.12, -0.34, 0.58, 0.29, 0.41, -0.26, -0.13)
  b[30].fromArray([
    0.24, -0.19, 0.57, 0.28, 0.14, 0.56, -0.23, 0.18, -0.19, 0.61, -0.44, 0.33, -0.17, 0.36, -0.51, 0.49,
  ])
  b[31].elements.splice(0, 7, 0.43, -0.24, -0.52, 0.21, 0.87, 0.41, 0.69)
  hairStudy(w, a, 'Короткие волны у висков', waves)
  a.character = {
    name: a.o.name,
    cue: [22.4, 7.55],
    voice: 'sigh',
    rate: 0.93,
    look: -0.71,
    pitch: -0.53,
    brace: 0.34,
    clutch: 0.43,
    breath: 4.48,
  }

  const hands = body.arms.map(grip)
  const palm = new Vector3()
  const up = new Vector3()
  const edge = new Vector3()
  a.elbowDirection = { '-1': [-0.67, 0, -1], 1: [0.72, 0, -1] }
  a.carry = (d, wrist, target) => {
    const { glance, braced, lip } = a.character
    const beat = (mount.rideTime ?? 0) * mount.pace + mount.phase
    const rock = (mount.gaitWeight ?? 1) * Math.sin(beat)
    const lift = 0.009 * glance + 0.011 * braced - 0.006 * lip
    up.set(-d * (0.32 + 0.042 * braced), 1, 0.19 + 0.033 * rock).normalize()
    edge.crossVectors(palm.set(-d, 0, 0), up).normalize()
    palm.crossVectors(up, edge)
    target
      .makeBasis(palm, up, edge)
      .setPosition(d * 0.094, 1.103 + 0.004 * d + lift, 0.221 - 0.047 * d + 0.004 * rock)
      .multiply(hands[d < 0 ? 0 : 1])
      .premultiply(b[1])
  }

  // The near shin passes behind the leading rider's pale ankle. Keep
  // the thigh planted and let the foot trail the forward swing a little.
  const { thigh, knee, ankle } = body.legs[0]
  const swing = new Matrix4()
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    act(actor, t, eye, distance)
    pivot(swing, b[0], knee, -0.93)
    b[thigh + 1].premultiply(swing)
    b[thigh + 2].premultiply(swing)
    pivot(swing, b[0], ankle, 0.88)
    b[thigh + 2].multiply(swing)
  }
}
