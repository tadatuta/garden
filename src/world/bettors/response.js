import { pulse } from '../rig.js'
import { huff } from '../choir/response.js'
import { catches } from './toss.js'

// The two banks see the same catch from opposite sides. A neighbour
// may read a face after the impact while a player is already tracking
// the next arc. Keep the vocal cues independent of these four beats.
export function watch(a, target, player) {
  const { answer, gesture, expression, relief, voice } = a.character
  const [key, delay, decay, power] = answer
  const [side, lean, turn] = gesture
  const [squeeze, arch, part, bias] = expression
  if (voice === 'huff') a.character.envelope = huff
  a.b[27].elements.splice(12, 4, ...relief)
  a.b[27].elements[15] += 8
  a.focusTarget = target
  a.wager = { side, bias: 0 }
  const cue = {}
  a.study = (t) => {
    let follow = 0,
      brace = 0,
      give = 0,
      hand = 0,
      blink = 0,
      intake = 0
    for (let i = 0; i < catches.length; i++) {
      const since = t - catches[i]
      const u = since - 21 * Math.round(since / 21)
      if (u < -1.65 || u > decay + delay + 0.55) continue
      const main = i === key
      const same = (i + key) % 2 === 0
      const weight = main ? 1 : player ? 0.68 : same ? 0.43 : 0.14
      const d = u - delay * (main ? 1 : 1.27)
      const force = weight * power
      follow += weight * pulse(u, player ? -1.6 : -1.2 + delay, -0.17, 0.23 + delay, 1.06 + delay)
      intake += force * pulse(u, -0.79, -0.25, -0.07, 0.28)
      brace += force * pulse(d, 0, 0.195, 0.29, decay)
      give += force * pulse(d, 0.12, 0.41, 0.55, decay + 0.33)
      hand += force * pulse(d, 0.17, 0.51, 0.63, decay + 0.39)
      blink += force * pulse(d, -0.045, 0.078, 0.12, 0.32)
    }
    cue.fix = (player ? 0.58 : 0.44 + power * 0.37) * follow
    cue.pitch = -0.072 * intake + 0.062 * brace
    cue.yaw = turn * (0.36 * follow + 0.43 * give)
    cue.tilt = side * (0.057 * brace - 0.023 * hand)
    cue.incline = lean * (0.18 * intake + 0.51 * give)
    cue.breath = 0.31 * intake - 0.38 * give
    cue.startle = 0.76 * brace
    cue.blink = squeeze * blink
    cue.squint = 0.41 * squeeze * give
    cue.brow = arch * (0.08 * follow + 0.25 * brace)
    cue.smile = (voice === 'chuckle' ? 0.27 : -0.18) * give
    cue.part = 0.46 * part * give
    cue.reach = hand
    cue.leftCurl = player ? 0 : (side < 0 ? 0.23 : 0.056) * hand
    cue.rightCurl = player ? 0 : (side > 0 ? 0.23 : 0.056) * hand
    a.wager.bias = bias * give
    return cue
  }
}

// A wordless exchange between the heads on the left. The listener
// presents an ear to the neighbour behind her rather than looking back.
export function whisper(speaker, listener) {
  const tell = speaker.study,
    hear = listener.study
  const [, breath] = speaker.character.cue,
    [, reply] = listener.character.cue
  speaker.study = (t) => {
    const cue = tell(t)
    const d = (t % 21) - breath
    const lean = pulse(d, -0.69, -0.18, 0.21, 1.09)
    cue.fix = Math.max(cue.fix, 0.74 * lean)
    cue.incline += 0.032 * lean
    cue.tilt += 0.049 * lean
    cue.brow -= 0.14 * lean
    return cue
  }
  listener.study = (t) => {
    const cue = hear(t)
    const d = t % 21
    const turn = pulse(d - breath, 0.12, 0.48, 0.63, 1.38)
    const answer = pulse(d - reply, -0.15, 0.18, 0.35, 1.21)
    cue.tilt -= 0.061 * turn
    cue.yaw -= 0.126 * turn
    cue.part += 0.16 * answer
    cue.squint += 0.16 * answer
    return cue
  }
}
