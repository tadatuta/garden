import { displayProfile, phoneLaunch } from '../src/world/resolution.js'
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

const recovery = displayProfile(false, true, true)
assert.equal(recovery.resize(390, 844, 3), 1)
assert(recovery.resize(1366, 1024, 3) * Math.sqrt(1366 * 1024) <= Math.sqrt(440000) + 1e-6)
const entries = new Map()
const storage = {
  getItem: (key) => entries.get(key) ?? null,
  setItem: (key, value) => entries.set(key, value),
  removeItem: (key) => entries.delete(key),
}
globalThis.window = Object.assign(new EventTarget(), { sessionStorage: storage })
assert.equal(phoneLaunch().recovery, false)
// Discard the old page without firing pagehide, as happens on process loss.
globalThis.window = Object.assign(new EventTarget(), { sessionStorage: storage })
const retry = phoneLaunch()
assert.equal(retry.recovery, true)
retry.finish()
assert.equal(entries.size, 0)
storage.setItem('hortus.loading', String(Date.now() - 11 * 60 * 1000))
assert.equal(phoneLaunch().recovery, false)
window.dispatchEvent(new Event('pagehide'))
assert.equal(entries.size, 0)
Object.defineProperty(window, 'sessionStorage', {
  get() {
    throw new Error('Disabled')
  },
})
assert.equal(phoneLaunch(), undefined)
delete globalThis.window
console.log('Interrupted phone launch, ordinary navigation, expiry and storage denial OK')
