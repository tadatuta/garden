import { random } from './rig.js'

// The mouth, the source and responding actors all sample the same take.
// This is a multiplier; retain the original pitch and each clip's sample rate.
export function cueSpeed(seed, cycle) {
  return 0.975 + 0.05 * random(seed, cycle)
}

// Compare in the same coordinates used by the scheduler. For example,
// (32.01 - 0.01) / 32 rounds down below one on the exact cue frame.
export function cueCycle(now, period, at) {
  const n = Math.floor((now - at) / period)
  if (now >= at + (n + 1) * period) return n + 1
  return now < at + n * period ? n - 1 : n
}

// Signed seconds from the active cue, with an explicit anticipation
// window. Partners may react before a sound even when audio is muted.
export function cueOffset(time, [period, at], anticipation = 0) {
  const cycle = cueCycle(time + anticipation, period, at)
  return time - (at + cycle * period)
}

// All times are unwrapped world seconds. A stationary clock, a rewind or
// a long seek must not replay old sounds. Return the cycle (including 0)
// so consumers need not calculate a second, potentially different, phase.
export function crossedCue(previous, now, period, at, maxStep = 0.4) {
  if (!(now > previous && now - previous <= maxStep)) return null
  const cycle = cueCycle(now, period, at)
  return cycle >= 0 && previous < at + cycle * period ? cycle : null
}
