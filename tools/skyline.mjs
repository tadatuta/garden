// Probe both faces of each masonry opening and the depth of the deck.
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3, MeshBasicMaterial, DoubleSide } from 'three'
import { detail } from '../src/forms.js'
import { abutment, burntQuays, crossings } from '../src/world/skyline.js'
import { X, Z } from '../src/world/map.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new Scene(),
    paints: [, , new MeshBasicMaterial({ side: DoubleSide })],
    block() {},
  }
  const roofs = []
  burntQuays(w, (...args) => roofs.push(args))
  w.scene.updateMatrixWorld()
  const ray = new Raycaster()
  const down = new Vector3(0, -1, 0)
  const hit = (x, y, z, direction = down, max = 5) => {
    ray.far = max
    ray.set(new Vector3(x, y, z), direction)
    return ray.intersectObjects(w.scene.children, false)[0]
  }
  for (const span of crossings) {
    const { left, right, v, y, slope, name } = span
    const z = Z(v)
    for (const u of [left, right]) {
      const top = abutment(span, u === left ? -1 : 1)
      const low = span === crossings[2]
      const threshold = low ? (u === left ? 0.4 : 0.78) : 1.66
      if (low) {
        const x = X(u) + (u === left ? 0.9 : -0.885)
        for (const dx of [-0.26, 0.26])
          for (const dz of [0.7, 1.2]) {
            const seat = hit(x + dx, top + threshold + 0.05, z + dz)
            assert(seat && Math.abs(seat.point.y - top - threshold) < 0.001, 'loose sill')
          }
      }
      for (const sign of [-1, 1]) {
        const look = new Vector3(0, 0, -sign)
        assert(!hit(X(u), top + (low ? 0.14 : 0.7), z + sign * 2, look, 4), name + ' blocked aperture')
        assert(hit(X(u), top + threshold - 0.06, z + sign * 2, look, 4), name + ' missing lintel')
      }
    }
    for (let i = 0; i <= 40; i++) {
      const x = X(left) + 1.45 + ((X(right) - X(left) - 2.9) * i) / 40
      const level = y + (x - X((left + right) / 2)) * slope
      const beam = hit(x, level + 0.05, z)
      assert.equal(beam?.object.name, name)
      assert(Math.abs(beam.point.y - level) < 0.001)
    }
  }
  assert.equal(roofs.length, 1)
  const [u, v, scale, y] = roofs[0]
  for (const dx of [-1.8, 0, 1.8]) {
    for (const dz of [-1, 0, 1]) {
      const seat = hit(X(u) + scale * dx, y + 0.03, Z(v) + scale * dz)
      assert(seat && Math.abs(seat.point.y - y) < 0.04, 'fire above the roof')
    }
  }
  console.log(cpu ? 'lite' : 'full', 'three supported crossings, six openings and an east roof fire')
}
