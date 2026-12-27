import { Vector3 } from 'three'
import { pulse } from '../rig.js'

// Short exhalation measured in 50 ms windows in the existing foley.
// Leave the non-vocal use of this cut on other rigs unchanged.
export const huff = [
  0.45, 0.23, 0.2, 0.18, 0.29, 0.28, 0.44, 0.61, 0.53, 0.21, 0.18, 0.14, 0.23, 0.18, 0.21, 0.28, 0.33,
  0.27, 0.25, 0.2, 0.69, 0.94, 1.0, 0.51, 0.22, 0.41, 0.38, 0.31, 0.31, 0.46, 0.44, 0.11, 0.02, 0,
]

// Three rounds of human voices coincide with fourteen cycles of the hood.
// Choose individual blows, not a metronome shared by the entire audience.
export const round = 100.8
export function attend(w, a) {
  const {
    answer,
    gesture,
    expression,
    relief,
    cue: [period, at],
  } = a.character
  const [key, delay, decay, power] = answer
  const [side, lean, turn] = gesture
  const [squeeze, arch, part, bias] = expression
  if (a.character.voice === 'huff') a.character.envelope = huff
  const accent = w.accents[key]
  const { marks, cycle, offset, emitter } = accent
  // The fourth column is normally reserved for a clasp. On bare skin
  // distinguish four signed relief weights with a positive tag.
  a.b[27].elements.splice(12, 4, ...relief)
  a.b[27].elements[15] += 4
  const target = new Vector3()
  a.focusTarget = () => {
    emitter.object.updateWorldMatrix(true, false)
    return target.copy(emitter.point).applyMatrix4(emitter.object.matrixWorld)
  }
  const beats = []
  for (let k = 0; k < 9; k++) {
    const wanted = at + (period * k) / 3 - delay
    let nearest = Infinity
    for (const mark of marks) {
      const hit = mark - offset + cycle * Math.round((wanted + offset - mark) / cycle)
      if (Math.abs(hit - wanted) < Math.abs(nearest - wanted)) nearest = hit
    }
    beats.push([nearest + delay, k % 3 === 0 ? 1 : k % 3 === 1 ? 0.39 : 0.66])
  }
  const response = {}
  a.choir = { beats, side }
  a.study = (t) => {
    let d = Infinity,
      amount = 0
    for (const [hit, strength] of beats) {
      const u = t - hit - round * Math.round((t - hit) / round)
      if (u >= -0.15 && u < decay + 0.68) {
        d = u
        amount = power * strength
        break
      }
    }
    const see = amount * pulse(d, -delay * 0.26, 0.17, 0.38, 0.61 + decay)
    const duck = amount * pulse(d, 0, 0.19, 0.26, decay)
    const give = amount * pulse(d, 0.077, 0.391, 0.49, decay + 0.45)
    const hand = amount * pulse(d, 0.13, 0.453, 0.548, decay + 0.68)
    const blink = amount * pulse(d, -0.018, 0.094, 0.142, 0.37)
    // Eyes first, then neck and ribs. The fingertips uncurl last.
    response.fix = 0.83 * see
    response.yaw = 0.54 * turn * see
    response.pitch = 0.078 * duck - 0.046 * give
    response.blink = squeeze * blink
    response.startle = 0.8 * duck
    response.reach = hand
    response.tilt = side * (0.067 * duck - 0.032 * give)
    response.incline = lean * 0.424 * give
    response.squint = 0.51 * squeeze * give
    response.breath = 0.4 * duck - 0.285 * hand
    response.brow = 0.32 * arch * see
    response.part = 0.58 * part * give
    response.smile = -0.18 * duck
    response.leftCurl = (side < 0 ? 0.23 : 0.071) * hand
    response.rightCurl = (side > 0 ? 0.23 : 0.071) * hand
    a.choir.bias = bias * give
    return response
  }
}
