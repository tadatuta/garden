import { random } from './rig.js'

// The mouth, the source and responding actors all sample the same take.
// This is a multiplier; retain the original pitch and each clip's sample rate.
export function cueSpeed(seed, cycle) {
  return 0.975 + 0.05 * random(seed, cycle)
}

// Signed seconds from the nearest cue, with an explicit anticipation
// window. Partners may react before a sound even when audio is muted.
export function cueOffset(time, [period, at], anticipation = 0) {
  const elapsed = time - at
  return elapsed - period * Math.floor((elapsed + anticipation) / period)
}

// All times are unwrapped world seconds. A stationary clock, a rewind or
// a long seek must not replay old sounds. Return the cycle (including 0)
// so consumers need not calculate a second, potentially different, phase.
export function crossedCue(previous, now, period, at, maxStep = 0.4) {
  if (!(now > previous && now - previous <= maxStep)) return null
  const cycle = Math.floor((now - at) / period)
  return cycle >= 0 && previous < at + cycle * period ? cycle : null
}
