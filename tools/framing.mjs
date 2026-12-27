import assert from 'node:assert/strict'
import { framing } from '../src/world/framing.js'
import { closeUps } from '../src/world/map.js'

const studies = Object.entries(closeUps).flatMap(([key, group]) =>
  Object.values(group)
    .filter((point) => point.portraitAngle)
    .map((point) => [key, point])
)
assert(studies.length >= 9)
for (const aspect of [16 / 9, 4 / 3, 9 / 16]) {
  const normal = aspect < 1 ? 81 : 62
  for (const [key, point] of studies) {
    const lens = framing(key, point)
    const opening = lens.angle(aspect)
    assert(opening > 0 && opening < normal)
    lens.move({ ...point, yaw: point.yaw + 1 }, 1 / 60)
    assert.equal(lens.angle(aspect), opening)
    let last = opening
    for (let i = 1; i <= 90; i++) {
      lens.move({ ...point, y: point.y - i / 8 }, 1 / 60)
      const next = lens.angle(aspect)
      assert(next >= last && next - last < 1.4)
      last = next
    }
    lens.move(point, 1)
    assert.equal(lens.angle(aspect), normal)
    assert.equal(framing(key, point).angle(aspect), opening)
  }
  const shot = framing('dice', closeUps.dice.skewer)
  assert.equal(shot.angle(aspect), normal)
  const bank = framing('world', { x: 0, z: 0 })
  const vista = bank.angle(aspect)
  bank.move({ x: 10, z: 17 }, 1)
  assert.equal(bank.angle(aspect), normal)
  bank.move({ x: 0, z: 0 }, 1)
  assert.equal(bank.angle(aspect), vista)
}
console.log('Portrait framing, landing, return to foot and reset ok')
