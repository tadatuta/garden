import assert from 'node:assert/strict'
import { round as choirRound } from '../../src/world/choir/response.js'

// Check the complete motion envelope, including transitions that fall
// between the sparse contact poses in a workshop.
const limits = {
  reach: 1,
  yaw: 0.15,
  pitch: 0.1,
  tilt: 0.07,
  brow: 0.32,
  smile: 0.32,
  breath: 0.4,
  fix: 1,
  squint: 0.4,
  part: 0.45,
  incline: 0.045,
  leftCurl: 0.24,
  rightCurl: 0.24,
  blink: 1,
  startle: 1,
}
// At the red tent the faces start looking up at the fruit. These are
// absolute angles from neutral, including the resting pose, and the
// mouth opens to receive the berry. Check the seam against a full turn.
const tentLimits = { ...limits, yaw: 0.22, pitch: 0.43, tilt: 0.34, part: 0.92 }
export function checkStudy(actor) {
  const bounds = actor.tentCue ? tentLimits : limits
  let peak = 0
  let prev = actor.tentCue
    ? actor.study(actor.tentCue[0])
    : actor.wager
      ? { ...actor.study(21) }
      : actor.choir
        ? { ...actor.study(choirRound) }
        : actor.dance || actor.ice
          ? actor.study(actor.character.cue[0])
          : {}
  const label = [actor.u, actor.v].join(',')
  const fps =
    actor.wager || actor.choir || actor.character?.response || actor.dance || actor.ice ? 160 : 30
  const duration = actor.tentCue
    ? actor.tentCue[0]
    : actor.choir
      ? choirRound
      : actor.wager || actor.character?.response || actor.supper || actor.dance || actor.ice
        ? actor.character.cue[0]
        : Math.max(30, actor.character?.cue?.[0] ?? 0)
  for (let frame = 0; frame <= duration * fps; frame++) {
    const cue = actor.study(frame / fps)
    for (const [field, value] of Object.entries(cue)) {
      assert(Math.abs(value) <= bounds[field], label + ' ' + field + '=' + value + ' at ' + frame / fps)
      if (field === 'fix') {
        assert(value >= -1e-12, label + ' negative fixation')
        const target = actor.focusTarget
        if (value > 0.01) {
          const point = typeof target === 'function' ? target() : target
          assert(point?.isObject3D || point?.body?.face || point?.isVector3, label + ' missing target')
          if (point.isVector3) assert(Number.isFinite(point.lengthSq()), label + ' invalid landmark')
        }
      }
      if (frame === 0) assert(Math.abs(value - (prev[field] ?? 0)) < 1e-6, label)
      assert(Math.abs(value - (prev[field] ?? 0)) < 0.1, label + ' ' + field + ' jump at ' + frame / fps)
      peak = Math.max(peak, Math.abs(value))
    }
    prev = { ...cue }
  }
  assert(peak > 0.03, label)
}
