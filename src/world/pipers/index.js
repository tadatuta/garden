import { partner } from './partner.js'
import { Model } from '../art.js'
import { X, Z } from '../map.js'
import { penitent } from '../costume.js'
import { person } from '../people.js'
import { pulse, pivot, assign, attach } from '../rig.js'
import { TAU } from '../../paint.js'
import p94 from './p94.js'
import p95 from './p95.js'
import p96 from './p96.js'
import p97 from './p97.js'
import p98 from './p98.js'
import p99 from './p99.js'
import p100 from './p100.js'
import p101 from './p101.js'
import p102 from './p102.js'
import p103 from './p103.js'
const duets = [
  [p94, p95],
  [p96, p97],
  [p98, p99],
  [p100, p101],
  [p102, p103],
]
const radius = 5.84,
  floor = 11.72 * 0.95,
  rate = 0.0986
const { sin, cos, PI } = Math

// A planted sole stays put as the platter turns beneath its local frame.
// During the swing, interpolate between two fixed footprints on the arc.
function plant(foot, step, frequency, x, z, scale) {
  const f = step - 2 * Math.floor(step * 0.5)
  const air = Math.max(0, f - 1)
  const delta = ((0.5 - f + 2 * air * air * (3 - 2 * air)) * rate) / frequency
  // Match the stationary sole's vertical and angular velocity at both ends.
  const lift = sin(PI * air) ** 2
  foot.yaw = delta
  foot.x = (radius / scale - x) * (1 - cos(delta)) + z * sin(delta)
  foot.z = (radius / scale - x) * sin(delta) - z * (1 - cos(delta))
  foot.y = lift * 0.119
  foot.pitch = lift * cos(PI * air) * 0.29
}

function creature(w, sculpt, i) {
  const m = new Model(w, 1563, 524, 'Процессия у волынки')
  const role = sculpt(m)
  assign(m, 0, 2)
  const o = m.place(0.87, 0, 0, floor)
  o.name = role.name
  o.material = w.flesh
  role.cue = [23.71, 1.24 + i * 4.43]
  const foot = {}
  attach(
    w,
    o,
    (a, t) => {
      const { b, beat } = a,
        phase = beat * PI
      const [period, at] = role.cue
      const signal = pulse((t - at + period + 0.18) % period, 0, 0.25, 0.64, 1.45)
      pivot(
        b[2],
        b[0],
        [0, 0.504, 0],
        0.021 * cos(2 * phase),
        0.072 * cos(phase),
        0.049 * sin(phase),
        0.016 * sin(phase),
        0.008 + 0.016 * sin(phase) ** 2
      )
      for (const j of [0, 1]) {
        const x = (2 * j - 1) * 0.139
        plant(foot, beat + j, a.frequency, x, 0, o.scale.y)
        pivot(b[19 + 3 * j], b[0], [x, 0.09, 0], foot.pitch, foot.yaw, 0, foot.x, foot.y, foot.z)
      }
      role.animate(a, t, phase, signal)
      if (role.light && w.uniforms?.processionLights) {
        const { slot, point } = role.light
        w.uniforms.processionLights.value[i === 0 ? 0 : 1]
          .fromArray(point)
          .applyMatrix4(b[slot])
          .applyMatrix4(o.matrixWorld)
      }
    },
    { masque: role }
  )
  return o
}

export function circleOfPipes(w) {
  for (const [i, [mask, role]] of duets.entries()) {
    const first = creature(w, mask, i)
    const guide = w.cast.at(-1)
    const u = 1563 + 57 * sin((i * TAU) / 5)
    const v = 524 + 39 * cos((i * TAU) / 5)
    const second = person(
      w,
      u,
      v,
      [0.82, 0.91, 0.84, 0.89, 0.81][i],
      0,
      'stand',
      [4, 1, 3, 5, 0][i],
      floor
    )
    penitent(w, second, role, 23.71, guide.masque.cue[1] + (role.reply ?? 2.03))
    second.scale.setScalar(second.scale.y)
    const dancer = second.actor
    partner(dancer, guide, i)
    const stride = { weight: 1, feet: [{}, {}] }
    dancer.stride = stride
    for (const [j, o] of [first, second].entries()) {
      const a = j ? dancer : guide
      // The shell belongs at the left rim, not behind the chanter.
      // The two invented pairs pass behind the bag at the opening.
      const offset = [0, 1.692, 2.845, 4.903, 3.714][i] - j * [0.186, 0.227, 0.238, 0.201, 0.243][i]
      a.frequency = [1.632, 1.414, 1.768, 1.516, 1.683][i] * (j ? 1.039 : 1)
      // A sole lands at the integer beat. Sample the planted location
      // analytically, so a dropped frame cannot drag a footfall forward.
      const phase0 = j ? role.step / PI : i * 0.25
      const sound = j ? 'sole' : ['boot', 'hem', 'talon', 'clog', 'pad'][i]
      let lastBeat
      function dance(t) {
        const angle = offset + rate * t
        o.position.set(X(1551) + 0.95 + radius * sin(angle), floor, Z(524) + radius * cos(angle))
        o.rotation.y = angle + PI / 2
        a.beat = t * a.frequency + phase0
        const count = Math.floor(a.beat)
        if (w.pitSound && lastBeat < count && a.beat - lastBeat < 0.62) {
          const leg = count % 2
          const [x, , z] = j ? a.body.legs[leg].ankle : [(leg * 2 - 1) * 0.139, 0, 0]
          const contact = offset + ((count - phase0 + 0.5) * rate) / a.frequency
          const dist = radius - x * o.scale.y
          w.pitSound(
            X(1551) + 0.95 + dist * sin(contact) + z * o.scale.y * cos(contact),
            Z(524) + dist * cos(contact) - z * o.scale.y * sin(contact),
            sound,
            floor
          )
        }
        lastBeat = a.beat
        if (!j) return
        const phase = PI * a.beat
        stride.swing = cos(phase) * 0.21
        // Keep a little bend in the trailing knee through double support,
        // even on the outside of the turn where the stride is longest.
        stride.rise = -0.06 - 0.024 * cos(2 * phase)
        stride.shift = -(role.gait?.[1] ?? 0.032) * sin(phase)
        stride.twist = 0.095 * cos(phase)
        stride.chest = -0.123 * cos(phase)
        a.body.legs.forEach(({ ankle: [x, , z] }, k) =>
          plant(stride.feet[k], a.beat + k, a.frequency, x, z, o.scale.y)
        )
      }
      dance(0)
      w.animate.push(dance)
    }
  }
}
