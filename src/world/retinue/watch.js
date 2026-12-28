import { throneScale } from '../stature.js'
import { Vector3 } from 'three'
import { period, plunges, stageAt, waterY } from '../cycle.js'
import { base, X, Z } from '../map.js'
import { pulse } from '../rig.js'

// The drapery hides the rows on the panel. Here their eyes follow
// the actual falling feet, then the extended hand of the next body.
// Take the common clock, never a neighbour's last evaluated pose.
export function witness(w, a) {
  const [lead, shock, squeeze, recover] = a.character.response
  const { brace, clutch, look } = a.character
  const side = Math.sign(look)
  const target = (a.focusTarget = new Vector3())
  const x = X(1718),
    z = Z(835),
    baseY = base(1718, 835)
  const delay = 0.048 + 0.18 * (1 - shock) + 0.052 * (1 - brace)
  const cue = {}
  a.study = (seconds) => {
    const t = seconds % period
    const second = t > 17.15
    const hit = plunges[second ? 4 : 0]
    const elapsed = t - hit.t
    // Complete even the slowest first release before switching targets.
    // Preserve the first 450 ms (blink and grasp) at their original speed.
    const release = Math.max(0, elapsed - delay - 0.45)
    const phase = elapsed - delay + (second ? 0 : 4.6 * release * release)
    const follow = second ? 1.45 : 1.32
    // Gaze precedes the splash. A short compression of the eyelids
    // breaks fixation, then the face relaxes before the hands do.
    const track = pulse(
      elapsed,
      -follow - lead,
      -follow + 0.32,
      0.11,
      0.4 + (second ? 0.66 : 0.41) * recover
    )
    if (track > 0) {
      const pose = w.judgement?.pose?.t === t ? w.judgement.pose : stageAt(t)
      const y = second ? 5.031 - pose.upperDrop : 0.932 - pose.drop
      target.set(
        x + throneScale * hit.x,
        baseY + throneScale * Math.max(waterY - baseY, y),
        z + throneScale * hit.z
      )
    }
    const amplitude = second ? shock : 0.54 * brace
    const braceNow = amplitude * pulse(phase, -0.07, 0.106, 0.22, recover)
    const blink = squeeze * pulse(phase, -0.035, 0.068, 0.11, 0.39) * (second ? 1 : 0.59)
    const draw = amplitude * pulse(phase, -lead, -0.05, 0.18, 0.35 + recover * 0.64)
    const hand = amplitude * pulse(phase, 0.025, 0.32, 0.45, recover + 0.39)
    cue.fix = track * (second ? 0.97 : 0.76)
    cue.startle = braceNow
    cue.blink = blink
    cue.incline = -0.049 * braceNow + 0.025 * hand
    cue.breath = 0.45 * draw - 0.29 * hand
    cue.brow = 0.32 * draw - 0.36 * braceNow
    cue.tilt = side * (0.078 * braceNow - 0.039 * hand)
    cue.squint = 0.31 * hand
    cue.smile = -0.35 * braceNow
    cue.part = 0.17 * draw
    cue.leftCurl = hand * (side < 0 ? 0.29 : 0.13) * clutch
    cue.rightCurl = hand * (side > 0 ? 0.29 : 0.13) * clutch
    return cue
  }
}
