import { spectatorKey, spectatorSlots } from '../../src/world/westAudience.js'
import { Raycaster, Vector3 } from 'three'
import { terrainY } from '../../src/world/grove.js'
import { failPose, surface, partition } from './contacts.mjs'

// A drier riverbed used to skip a person and their random draw,
// shifting the animation phase of the entire foreground. Exercise the
// same population on the isolated course and in the assembled world.
export function checkRiver(w) {
  const group = w.swimmers.filter((a) => a.key.startsWith('carousel/') && a.v >= 296 && a.v <= 326)
  if (group.length !== (w.cpu ? 33 : 31)) failPose('Changed river cast: ' + group.length, 0)
  for (const a of group) {
    const p = a.bather.home
    if (terrainY(w.ground, p.x, p.z) >= 0) failPose('Dry swimming lane', 0, [a.key], p)
  }
}

// Reproduce the relevant physical checks before building distant scenery.
export function physicalChecks(w, key) {
  if (key === 'circle') checkRiver(w)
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
  const wings = flocks.map((f) => f.geometry.attributes.stroke.array.slice())
  w.pose(probe)
  for (const [i, birds] of flocks.entries())
    for (const axis of [0, 1]) {
      const moving = birds.geometry.attributes.stroke.array.filter(
        (x, k) => k % 2 === axis && Math.abs(x - wings[i][k]) > 0.1
      )
      if (moving.length <= birds.count * 0.34) failPose('Frozen wings', probe, [birds.name])
    }
  checkFallingWater(jets, (t) => w.pose(t))
}

// Each source has its own phase. Measure the same 130 ms of actual
// descent just before impact, including the two shorter, delayed jets.
export function checkFallingWater(jets, pose) {
  for (const jet of jets) {
    const at = jet.userData.firstHit
    const spray = jet.getObjectByName('Брызги')
    pose(at - 0.17)
    const before = spray.instanceMatrix.array.slice()
    pose(at - 0.04)
    const after = spray.instanceMatrix.array
    const falling = after.filter((y, k) => k % 16 === 13 && y < before[k] - 0.2)
    if (!after.every(Number.isFinite) || falling.length <= spray.count * 0.25)
      failPose('Water stopped', at - 0.04, [jet.name], jet.getWorldPosition(new Vector3()))
  }
}

// The edge of the seated group has a narrow shared space for a shin,
// thigh and two hands. Check the actual posed triangles even when the
// small proxy spheres for wrists and ankles have already cleared.
export function seatedBank(w) {
  const people = [
    [757, 794, 'sit'],
    [760, 802, 'lift'],
    [777, 797, 'sit'],
    [771, 786, 'stand'],
    [786, 791, 'stand'],
  ].map(([u, v, pose]) => {
    const a = w.cast.find((a) => Math.round(a.u) === u && Math.round(a.v) === v && a.pose === pose)
    if (!a) failPose('Missing bank actor', 0, [u + ',' + v])
    const mesh = surface(a.o, a.b)
    return { key: a.key, mesh, intersects: partition(mesh) }
  })
  return (t) => {
    for (const p of people) p.mesh.skin()
    for (const [i, j] of [
      [0, 1],
      [0, 2],
      [3, 4],
    ]) {
      const hit = people[i].intersects(people[j].mesh)
      if (hit) failPose(hit.a + ' crossed ' + hit.b, t, [people[i].key, people[j].key], hit.point)
    }
  }
}

// The same check runs in the two isolated scenes and in the complete world.
// Changing a registration position otherwise desynchronises gaze and voice.
export function checkSpectators(w, seatsOnly = false) {
  const cast = new Map(w.cast.map((a) => [a.key, a]))
  const entries = spectatorSlots.map((slot) => [slot, spectatorKey(slot)])
  if (!seatsOnly) entries.push([521, 'garden/@501,405'], [522, 'garden/@496.75,361'])
  for (const [slot, key] of entries) {
    const actor = cast.get(key)
    if (actor?.id !== slot + (w.cpu ? 0 : 2))
      failPose('Unexpected spectator phase ' + actor?.id, 0, [key], actor?.o.position)
  }
}
