import { displayProfile } from '../src/world/resolution.js'
import assert from 'node:assert/strict'
const pc = displayProfile(false, false),
  phone = displayProfile(false, true)
assert(pc.lite === false && phone.lite)
assert(displayProfile(true, false).lite)
assert.equal(pc.resize(2560, 1440, 2), 1)
assert.equal(phone.resize(390, 844, 3), 1.5)
for (const profile of [pc, phone]) {
  for (let i = 0; i < 240; i++) assert.equal(profile.adapt(1 / 60), undefined)
  assert.equal(profile.adapt(2), undefined)
  const full = profile.resize(1200, 800, 2)
  const changes = []
  for (let i = 0; i < 240; i++) {
    const s = profile.adapt(1 / 18)
    if (s) changes.push(s)
  }
  assert.equal(changes.length, 4)
  assert(changes[0] < full && changes.at(-1) > 0.5 * full)
  for (let i = 0; i < 1500; i++) {
    const s = profile.adapt(1 / 60)
    if (s) changes.push(s)
  }
  assert.equal(changes.at(-1), full)
  assert.equal(changes.length, 8)
}
console.log('Desktop, touch, software, frame spikes, sustained load and recovery OK')
