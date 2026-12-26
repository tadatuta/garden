import { hairStudy } from './hairStudy.js'
import { bind, pivot } from '../rig.js'

function temples(m, slot) {
  // Two greying locks follow the temples, curling in opposite directions
  // in front of the ears. The shorter one ends just above the cheek.
  for (const d of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const path = [
        [0.33, 0.89, 0.26],
        [0.53, 0.672, 0.278],
        [0.673, 0.421, 0.342],
        [0.672, 0.219, 0.42],
        [0.72, 0.051, 0.355],
        [0.741, -0.073 + d * 0.048, 0.235],
        [0.764, -0.036 + d * 0.049, 0.157],
        [0.751, 0.037 + d * 0.049, 0.203],
      ].map(([x, y, z]) => [d * (x + k * 0.018), y + k * 0.025, z - k * 0.035])
      bind(
        m.curl(path, [0.016, 0.072, 0.056, 0.043, 0.004], [0x37231c, 0x98683e, 0x513225][k], 32, 8),
        slot,
        2
      )
    }
  }
}
export function damson(w, a) {
  const { b, mount } = a
  a.o.name = 'Всадник на чёрном кабане'
  // Square chin, hollow cheeks, downturned nose, one high mouth corner.
  b[27].elements.splice(0, 8, 0.68, 0.43, -0.42, 0.59, 0.16, 0.48, -0.22, -0.49)
  b[30].fromArray([
    0.32, 0.67, -0.81, 0, -0.71, 0.76, -0.52, 0.65, -0.26, 0.43, -0.46, 0.62, -0.56, 0.27, 0.61, 0.81,
  ])
  b[31].elements.splice(0, 7, 0.54, 0.65, 0.38, 0.53, -0.64, -0.35, 0.71)
  b[31].elements[13] = 1
  const [period, call] = mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 2.34],
    voice: 'chuckle',
    rate: 0.84,
    look: 0.96,
    pitch: 0.58,
    brace: 0.61,
    clutch: 0.49,
    breath: 4.58,
  }
  // He rolls one hand out as the last grunt falls away. The other
  // stays beside the neck while he bends into a low chuckle.
  a.elbowDirection = { [-1]: [-0.47, -1, -0.19], 1: [0.73, -1, -0.27] }
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const { glance, braced, lip } = a.character
    const beat = mount.phase + (mount.rideTime ?? 0) * mount.pace
    const step = (mount.gaitWeight ?? 1) * Math.sin(beat + 0.61 * d)
    if (d > 0) {
      const roll = 0.46 * glance + 0.76 * braced + 0.104 * lip
      pivot(
        target,
        b[2],
        wrist,
        -0.19 - 0.82 * roll,
        0.14 + 0.53 * roll,
        0.86 * roll,
        0.26 + 0.173 * roll - x,
        0.344 + 0.154 * roll + 0.018 * step - y,
        0.38 - 0.062 * roll - z
      )
    } else {
      pivot(
        target,
        b[1],
        wrist,
        0.37,
        -0.24,
        0.11,
        -0.266 - x,
        0.33 + 0.019 * step - y,
        0.4 - 0.023 * braced - z
      )
    }
  }
  hairStudy(w, a, 'Пряди у висков', temples)
}
