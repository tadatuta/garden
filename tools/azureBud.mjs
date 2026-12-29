import assert from 'node:assert/strict'
import { PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { createScene } from './lib/scene.js'
import { failPose, surface, crossing } from './lib/contacts.mjs'
import { ready, walker } from '../src/walker.js'
import { terrainY } from '../src/world/grove.js'
import { X, Z } from '../src/world/map.js'
import { voices, locate, bearing } from '../src/acoustics.js'

await ready
for (const cpu of [true, false]) {
  const w = createScene('rivers', { cpu })
  w.pose(0)
  const stone = w.scene.getObjectByName('Лазурный бутон')
  const bow = w.scene.getObjectByName('Стеклянная дуга')
  const fan = w.scene.getObjectByName('Опахало над золотой чашей')
  const camera = new PerspectiveCamera()
  const x = X(757),
    z = Z(187)
  // Walk through both arches on Rapier's terrain. The water is on
  // the east side, with a rising dry bank behind the western arch.
  const ray = new Raycaster()
  const start = (dx) => ({ x: x + dx, z: z + 4 })
  const motor = walker(w, camera, start(-4.11))
  try {
    for (const dx of [-4.11, 3.54]) {
      motor.arrive(start(dx))
      // The traced river now reaches into the eastern arch. Wading at
      // 69% speed takes 3.15 s for eight metres even before acceleration.
      for (const dir of [-1, 1]) {
        motor.clear()
        motor.keys.add(dir < 0 ? 'KeyW' : 'KeyS')
        const started = camera.position.clone()
        const limit = dx > 0 ? 252 : 190
        for (let i = 0; i < limit && dir * (camera.position.z - z) < 4; i++) motor.tick(1 / 60)
        if (dir * (camera.position.z - z) < 4 || Math.abs(camera.position.x - started.x) > 0.5)
          failPose('Blocked passage', limit / 60, [stone.name], camera.position)
      }
      for (const dz of [-1.5, -0.75, 0, 0.75, 1.5])
        for (const side of [-0.31, 0, 0.31]) {
          const p = new Vector3(x + dx + side, 0, z + dz)
          p.y = Math.max(0, terrainY(w.ground, p.x, p.z))
          if (dx > 0 && dz >= 0 && p.y > 0) failPose('Dry river mouth', 0, [stone.name], p)
          ray.set(p, new Vector3(0, 1, 0))
          const ceiling = ray.intersectObject(stone, false)[0]
          if (!ceiling || ceiling.distance < 1.79 || ceiling.distance > 4.5)
            failPose('Missing or low vault', 0, [stone.name], p)
        }
    }
  } finally {
    motor.dispose()
  }
  // Look for the physical seats of the bow, excluding the fine opaque
  // highlights painted along the glass above them.
  for (const s of [-1, 1]) {
    const low = (p) => p.y < 8.31 && p.x * s > 1.48 && p.z > 1
    const glass = surface(bow, null, low)
    const cup = surface(stone, null, (p) => low(p) && p.y > 7.4)
    glass.skin()
    cup.skin()
    if (!crossing(glass, cup))
      failPose('Unsupported bow', 0, [bow.name, stone.name], new Vector3(x + s * 2, 8, z + 1.8))
  }
  // Check a support at each end of each climber and under each
  // foot of the walker. The left taper is only a few mm across.
  const occupants = w.scene.getObjectByName('На дугах лазурного бутона')
  const supported = (support, select) => {
    const skin = surface(occupants, null, (a, b, c) => [a, b, c].some(select))
    const seat = surface(support)
    skin.skin()
    seat.skin()
    if (!crossing(skin, seat))
      failPose('Unsupported figure', 0, [occupants.name, support.name], skin.tris[0].tri.a)
  }
  for (const side of [-1, 1]) {
    supported(bow, (p) => side * p.x > 0 && p.y > 14.1)
    supported(bow, (p) => side * p.x > 0 && p.y < 14.1 && p.y > 12)
  }
  for (const foot of [-5.17, -4.25])
    supported(stone, (p) => Math.abs(p.x - foot) < 0.19 && p.y > 8.38 && p.y < 8.64)
  const source = voices(w).find((v) => v.object === fan)
  assert(source?.detail && source.event && source.name === 'brush' && source.gain < 0.12)
  const [period, at] = source.cue
  const origin = (t) => {
    w.pose(t)
    return locate(source, new Vector3())
  }
  const rest = origin(0),
    gust = origin(at + 0.15)
  assert(rest.distanceTo(gust) > 0.04 && gust.distanceTo(origin(period + at + 0.15)) < 1e-5)
  assert(rest.distanceTo(origin(period)) < 1e-5)
  camera.position.set(x + 3.54, 1.4, z + 3)
  assert(bearing(camera, gust, source.range).gain > 0.08)
  camera.position.set(X(907), 2, Z(313))
  assert.equal(bearing(camera, gust, source.range).gain, 0)
  console.log('Azure bud', cpu ? 'lite' : 'full', 'both arches, bow, local wind')
}
