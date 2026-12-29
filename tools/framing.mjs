import assert from 'node:assert/strict'
import { framing } from '../src/world/framing.js'
import { PerspectiveCamera, Vector3 } from 'three'
import { X, Z, closeUps } from '../src/world/map.js'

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
// Follow each roof down to its waterline. The two rear arches must be
// visible on opposite sides of the central sphere even on a narrow phone.
const plate = closeUps.rivers.plate
for (const aspect of [21 / 9, 1100 / 490, 16 / 9, 4 / 3, 1, 9 / 16, 9 / 20]) {
  const lens = framing('rivers', plate)
  assert(lens.active && plate.flight)
  const opening = lens.angle(aspect)
  const eye = new PerspectiveCamera(opening, aspect, 0.04, 320)
  eye.position.copy(plate)
  eye.rotation.set(plate.pitch, plate.yaw, 0, 'YXZ')
  const camera = lens.capture(eye)
  camera.updateMatrixWorld()
  const centre = new Vector3(0, 0, 0).unproject(camera).sub(eye.position).normalize()
  assert(centre.distanceTo(eye.getWorldDirection(new Vector3())) < 1e-9)
  assert.equal(eye.rotation.x, plate.pitch)
  // Measure fractions of the painted width even when the viewport adds sky.
  const width = 2 * Math.min(1, 2.25 / aspect)
  function project(u, y, v) {
    const p = new Vector3(X(u), y, Z(v)).project(camera)
    assert(Math.abs(p.x) < 0.96 && Math.abs(p.y) < 0.96 && Math.abs(p.z) < 1)
    return p
  }
  for (const [u, y, v] of [
    [610, 23, 322],
    [757, 19, 187],
    [907, 22, 313],
    [1059, 18, 185],
    [1206, 22.65, 313],
  ]) {
    const crest = project(u, y, v)
    const foot = project(u, 0, v)
    assert(Math.abs(crest.x - foot.x) / width < 0.017, 'leaning tower ' + u)
    const span = (crest.y - foot.y) / (aspect * width)
    const rear = v < 200
    assert(rear ? span > 0.16 && span < 0.21 : span > 0.26 && span < 0.32, 'height ' + u)
  }
  const left = project(801, 0, 187),
    right = project(1046, 0, 185)
  assert(left.x + width * 0.01 < project(839, 0, 313).x)
  assert(right.x - width * 0.01 > project(975, 0, 313).x)
  // About 125 pixels separate the two waterlines in the 1100px study.
  for (const mouth of [left, right]) {
    const gap = (mouth.y - project(907, 0, 313).y) / (aspect * width)
    assert(gap > 0.1 && gap < 0.13)
  }
  eye.rotation.x += 0.7
  assert.equal(lens.capture(eye), eye)
  eye.rotation.x = plate.pitch
  lens.move({ ...plate, y: plate.y - 5 }, 1)
  lens.move(plate, 1)
  assert.equal(lens.capture(eye), eye)
  assert.equal(lens.angle(aspect), aspect < 1 ? 81 : 62)
  assert.equal(framing('rivers', plate).angle(aspect), opening)
}
console.log('Portrait and river panorama framing, landing, return to foot and reset ok')
