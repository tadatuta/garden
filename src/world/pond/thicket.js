import { cueCycle, cueOffset, cueSpeed } from '../events.js'
import { seedOf } from '../identity.js'

const key = 'creation/thicket'
const cue = [24, 0.71],
  pitch = 0.94,
  cueSeed = seedOf(key)
export const rustle = {
  key,
  cue,
  cueSeed,
  profile: ['brush', 7.8, 0.102, cue[0], pitch],
  point: [0, 0.75, 0],
}

// Time in the recording, shared by the shoot tips and the listening ear.
export function brushTime(t) {
  return cueOffset(t, cue) * pitch * cueSpeed(cueSeed, cueCycle(t, ...cue))
}
