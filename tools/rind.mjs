import assert from 'node:assert/strict'
import * as T from 'three'
import { Studio, point, rind } from '../src/cove/studio.js'

// Cast from the cavity. An open lip must pass the central ray while the
// opposite side must have two separate surfaces facing in opposite directions.
for (const cpu of [true, false]) {
  for (const [centre, radii, angle, axis] of [
    [[1706, 951, 10.06], [122, 143, 116], 0.68, [0.045, -0.84, -0.54]],
    [[2067, 1082, 5.65], [242, 248, 217], 0.56, [-0.51, 0.12, -0.86]],
  ]) {
    const studio = new Studio({ cpu }, 'rind')
    const g = rind(studio, centre, radii, angle, axis, 0xaa9988, 0x442233, 0xffccbb)
    const shell = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }))
    const origin = point(...centre)
    const direction = new T.Vector3(...axis).normalize()
    const [x, y, z] = centre
    const forward = point(
      x + radii[0] * direction.x,
      y + radii[1] * direction.y,
      z * (1 + (radii[2] * direction.z) / 1660)
    )
      .sub(origin)
      .normalize()
    const ray = new T.Raycaster(origin, forward)
    assert.equal(ray.intersectObject(shell).length, 0)
    ray.ray.direction
      .negate()
      .add(new T.Vector3(0.12, 0.03, 0))
      .normalize()
    const hits = ray.intersectObject(shell)
    assert.equal(hits.length, 2)
    assert.ok(hits[1].distance - hits[0].distance > 0.012)
    assert.ok(hits[0].face.normal.dot(ray.ray.direction) < 0)
    assert.ok(hits[1].face.normal.dot(ray.ray.direction) > 0)
    for (const attribute of Object.values(g.attributes)) assert.ok(attribute.array.every(Number.isFinite))
  }
}
console.log('Blue shell and pink fruit: open rims, separate inner and outer skins, lite and full')
