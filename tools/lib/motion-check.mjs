import { Raycaster, Vector3 } from 'three'
import { terrainY } from '../../src/world/grove.js'
import { failPose } from './contacts.mjs'

// Reproduce the relevant physical checks before building distant scenery.
export function physicalChecks(w, key) {
  const probe = 0.13
  if (key === 'animals') {
    const elephant = w.scene.getObjectByName('Слон в роще')
    if (!elephant) failPose('Missing elephant', 0)
    for (const fore of [-1, 1])
      for (const side of [-1, 1]) {
        const foot = elephant.localToWorld(new Vector3(fore * 1.27 + 0.13 * side, 0, 0.729 * side))
        foot.y = terrainY(w.ground, foot.x, foot.z)
        const ray = new Raycaster(foot.clone().add(new Vector3(0, -1, 0)), new Vector3(0, 1, 0))
        const sole = ray.intersectObject(elephant, false)[0]?.point
        if (!sole || sole.y >= foot.y || foot.y - sole.y >= 0.075)
          failPose('Unsupported elephant foot', 0, [elephant.name], foot)
      }
  }
  const flocks = w.scene.children.filter((o) => o.material === w.flightPaint)
  const jets = w.scene.getObjectsByProperty('name', 'Падающая вода')
  if ((key === 'source' || key === 'rivers') && !jets.length) failPose('No falling water', 0)
  if ((key === 'animals' || key === 'circle') && !flocks.length) failPose('No flock', 0)
  if (!flocks.length && !jets.length) return
  w.pose(0)
  const before = jets.map((j) => j.getObjectByName('Брызги').instanceMatrix.array.slice())
  const wings = flocks.map((f) => f.geometry.attributes.stroke.array.slice())
  w.pose(probe)
  for (const [i, jet] of jets.entries()) {
    const spray = jet.getObjectByName('Брызги')
    const falling = spray.instanceMatrix.array.filter((y, k) => k % 16 === 13 && y < before[i][k] - 0.2)
    if (falling.length <= spray.count * 0.25)
      failPose('Water stopped', probe, [jet.name], jet.getWorldPosition(new Vector3()))
  }
  for (const [i, birds] of flocks.entries())
    for (const axis of [0, 1]) {
      const moving = birds.geometry.attributes.stroke.array.filter(
        (x, k) => k % 2 === axis && Math.abs(x - wings[i][k]) > 0.1
      )
      if (moving.length <= birds.count * 0.34) failPose('Frozen wings', probe, [birds.name])
    }
}
