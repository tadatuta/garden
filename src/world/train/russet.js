import { MathUtils } from 'three'
import { color, TAU } from '../../paint.js'
import { hairStudy } from './hairStudy.js'
import { bind, pivot } from '../rig.js'
import { sweep } from '../sculpt.js'

function ringlets(m, slot) {
  // Sweep the hair back from the crown. The locks loosen as they pass
  // the ears and turn into uneven corkscrews over the shoulders.
  const weight = (_, y) => 0.82 * MathUtils.smoothstep(-y, 0.53, 2.41)
  for (let k = 0; k < 19; k++) {
    const a = 1.045 + ((TAU - 2.09) * k) / 18
    const phase = k * 2.37
    const side = k < 9 ? 1 : -1
    const length = 2.06 - 0.37 * Math.cos(a) + 0.22 * Math.sin(phase)
    const lock = Array.from({ length: 55 }, (_, j) => {
      const t = j / 54
      const f = Math.max(0, (t - 0.32) / 0.68)
      const arc = 0.28 + Math.min(1, t / 0.32) * (Math.PI / 2 - 0.28)
      const twist = 0.09 * Math.sin(phase) + side * TAU * (2.17 + 0.21 * Math.cos(phase)) * f
      const wave = 0.109 * MathUtils.smoothstep(f, 0, 0.42)
      const angle = a - side * 0.55 * (1 - t) ** 4 + wave * Math.sin(twist)
      const radius = 0.69 + 0.114 * MathUtils.smoothstep(t, 0, 0.24) + wave * Math.cos(twist)
      const r = 0.122 * Math.sin(Math.PI * t ** 0.83) ** 0.44 + 0.001
      return [
        radius * Math.sin(arc) * Math.sin(angle),
        0.14 + 1.018 * Math.cos(arc) - f * length,
        (radius + 0.12) * Math.sin(arc) * Math.cos(angle) - 0.057 - 0.38 * f,
        r,
        r * 0.77,
      ]
    })
    const shade = color([0x77381f, 0x8c4629, 0x63301f, 0x934823, 0x71341d][k % 5])
    const hair = sweep(
      m,
      lock,
      (x, y, z, i) =>
        shade
          .clone()
          .multiplyScalar(0.86 + 0.23 * Math.cos((i * TAU) / 8) + 0.11 * Math.sin(12 * y + phase)),
      8,
      [Math.sin(a), 0, Math.cos(a)]
    )
    bind(hair, slot, 2, weight)
    // The lighter strand winds across the ridge and tapers to a fine point.
    const edge = lock.map(([x, y, z, r], j) => {
      const q = a + 0.64 * Math.cos(phase + j * 0.33)
      return [x + r * 0.82 * Math.sin(q), y, z + r * 0.82 * Math.cos(q)]
    })
    bind(
      m.curl(edge, [0.001, 0.014, 0.012, 0.007, 0.001], k % 2 ? 0xb96933 : 0x9e4a23, 62, 5),
      slot,
      2,
      weight
    )
  }
}

export function russet(w, a) {
  a.o.name = 'Всадник с медными локонами'
  const { b, mount } = a
  a.o.rotation.x = 0.074
  // Wide-set, watchful eyes, arched brows and a slim bridge above a
  // full lower lip. Keep the deep shadows of the short curls underneath.
  b[27].elements.splice(0, 8, 0.36, -0.16, 0.37, 0.58, 0.1, -0.89, -0.23, -0.24)
  b[30].fromArray([
    -0.37, -0.49, 0.61, 0.22, 0.61, 0.35, 0.34, 0.27, 0.16, -0.17, -0.31, 0.67, 0.42, 0.92, -0.4, 0.82,
  ])
  b[31].elements.splice(0, 7, 0.35, -0.31, -0.43, 0.37, 0.55, -0.32, 0.69)
  b[31].elements[13] = 0
  a.character = {
    name: a.o.name,
    cue: [19.65, 6.14],
    voice: 'sigh',
    rate: 1.03,
    look: 1.31,
    pitch: -0.29,
    brace: 0.32,
    clutch: 0.31,
    breath: 4.56,
  }

  // Turn the open hand out with the breath, then let it settle as the
  // passenger answers. Keep both wrists forward and outside the mane.
  a.carry = (d, wrist, target) => {
    const gait = (mount.rideTime ?? 0) * mount.pace + mount.phase
    const rock = (mount.gaitWeight ?? 1) * Math.sin(gait + 0.68 * d)
    const { glance, braced, lip } = a.character
    const lift = d > 0 ? 0.38 * glance + 1.28 * braced + 0.17 * lip : 0
    pivot(
      target,
      b[1],
      wrist,
      0.49 - 0.74 * lift,
      d * (0.59 + 0.18 * lift),
      -0.06 * d + 0.66 * lift,
      d * (0.283 + 0.056 * lift + 0.008 * rock) - wrist[0],
      0.361 + 0.018 * rock + 0.142 * lift - wrist[1],
      0.401 + 0.012 * d - 0.031 * lift - wrist[2]
    )
  }

  hairStudy(w, a, 'Локоны над плечами', ringlets)
}
