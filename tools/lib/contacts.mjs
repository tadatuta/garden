import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
export { surface, partition, crossing } from '../mesh-contact.mjs'

// Points stay in the workshop's world frame, so the diagnostic camera can
// look straight at a contact without guessing the origin of a local rig.
export function failPose(message, time, objects = [], point) {
  const xyz = point?.toArray()
  if (process.env.CHECK_DIAGNOSTIC) {
    writeFileSync(process.env.CHECK_DIAGNOSTIC, JSON.stringify({ message, time, objects, point: xyz }))
  }
  assert.fail([message, objects.join(' ↔ '), 't=' + time, xyz?.join(' ')].filter(Boolean).join(' / '))
}

export function assertClear(hit, time) {
  if (hit) failPose('Surfaces crossed', time, [hit.a, hit.b], hit.point)
}
