import { movement } from './world/mode.js'
import { entrance } from './world/map.js'
import * as T from 'three'
import { paints, randomSeed, clamp, mix } from './paint.js'
import { landscape } from './land.js'
import { berry, fountain, roseHouse } from './towers.js'
import { detail } from './forms.js'
import { airFish, flock, finch, lilies, pollen } from './life.js'
import { walker, ready } from './walker.js'

import { paradise, inferno } from './wings.js'
import { swans, orchard } from './waterlife.js'

import { glimpses } from './cove/register.js'
import { cove } from './cove/index.js'
import { loadPlumage, perch, viewAngle } from './cove/studio.js'
function garden(world) {
  cove(world)
  fountain(world)
  roseHouse(world, -19, -12, 1.13)
  roseHouse(world, 19, -16, 1.25)
  roseHouse(world, -12, -30, 1.52, true)
  roseHouse(world, 19, 27, 1.2, true)
  berry(world, -4.4, 14.6, 1.55)
  finch(world, 5.48, 11.95, 0.97)
  lilies(world)
  airFish(world, -0.865, 0.87)
  orchard(world)
}
export function createScene(renderer, zone, cpu) {
  detail(cpu)
  const scene = new T.Scene(),
    paint = paints(zone === 2, cpu, zone === 0),
    blocks = []
  const world = {
    scene,
    ...paint,
    blocks,
    cpu,
    dark: zone === 2,
    r: randomSeed(15735),
    animate: [],
    after: [],
    zone,
    block: (x, z, r) => blocks.push([x, z, r]),
  }
  landscape(world)
  const build = [paradise, garden, inferno][zone]
  build(world)
  if (!world.dark) swans(world)
  flock(world)
  paint.bake(scene, renderer)
  for (const add of world.after) add()
  pollen(world)
  return world
}
export async function game(canvas, zone, input, study = false) {
  const panoramic = zone === 3
  const start = new URLSearchParams(location.search).get('start')
  const full = panoramic
    ? Promise.all([import('./world/index.js'), import('./world/paint.js').then((m) => m.loadPanels())])
    : null
  const angle = new URLSearchParams(location.search).get('view')
  const spawnPoint = panoramic
    ? entrance(start, angle)
    : study
      ? Object.hasOwn(glimpses, angle)
        ? glimpses[angle]
        : perch
      : undefined
  const framed = spawnPoint === perch
  const painting = loadPlumage()
  const gl = canvas.getContext('webgl2', { powerPreference: 'high-performance' })
  if (!gl) throw new Error('WebGL 2 недоступен. Включите аппаратное ускорение в браузере.')
  const renderer = new T.WebGLRenderer({ canvas, context: gl })
  const camera = new T.PerspectiveCamera(66, 1, 0.04, 320)
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const cpu = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const reduced = panoramic ? import('./world/reductions.js').then((m) => m.loadLevels(cpu)) : null
  const [scan, region, indices] = await Promise.all([painting, full, reduced, ready])
  if (cpu) scan.anisotropy = 1
  let fullScale, fastScale
  let framing = framed || start === 'world' ? 1 : 0
  function focalAngle() {
    if (panoramic)
      return mix(
        camera.aspect < 1 ? 81 : 62,
        Math.min(104, (2 * Math.atan(1.072 / camera.aspect) * 180) / Math.PI),
        framing
      )
    return mix(camera.aspect < 1 ? 79 : 64, viewAngle(camera.aspect), framing)
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.fov = focalAngle()
    camera.updateProjectionMatrix()
    const pixels = innerWidth * innerHeight
    fullScale = Math.min(
      devicePixelRatio,
      1.5,
      Math.sqrt((cpu ? (study ? 1440000 : panoramic ? 814000 : 544000) : 2600000) / pixels)
    )
    fastScale = cpu ? Math.min(fullScale, Math.sqrt(133000 / pixels)) : fullScale
    renderer.setPixelRatio(fullScale)
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  window.addEventListener('resize', resize)
  const mist = document.getElementById('mist')
  const cache = new Map()
  let player, world
  function enter(next, spawn) {
    const previous = player
    zone = next
    if (!cache.has(zone)) {
      const area = panoramic
        ? region[0].triptych(renderer, cpu, region[1], indices, movement())
        : createScene(renderer, zone, cpu)
      area.step = input.sound.step
      cache.set(zone, area)
      if (cpu) cacheReflection(area)
    }
    world = cache.get(zone)
    player = walker(world, camera, spawn)
    previousPoint.copy(camera.position)
    previousLook.setFromEuler(new T.Euler(spawn?.pitch ?? 0.086, spawn?.yaw ?? 0, 0, 'YXZ'))
    resting = 1
    if (previous) {
      Object.assign(player.stick, previous.stick)
      for (const key of previous.keys) player.keys.add(key)
      previous.dispose()
    }
    input.bind(player)
    canvas.dataset.zone = ['eden', 'garden', 'hell', 'world'][zone]
  }
  function cacheReflection(world) {
    // Avoid repeating the full reflection pass on software renderers.
    const reflect = world.water.onBeforeRender
    const lastPoint = new T.Vector3(999, 0, 0),
      lastLook = new T.Quaternion()
    let lastTime = -1
    world.water.onBeforeRender = function (...args) {
      if (
        lastPoint.distanceToSquared(camera.position) > 5 ||
        lastLook.angleTo(camera.quaternion) > 0.21 ||
        elapsed - lastTime > 2.7
      ) {
        reflect.apply(this, args)
        lastLook.copy(camera.quaternion)
        lastPoint.copy(camera.position)
        lastTime = elapsed
      }
    }
  }
  const startZone = zone
  const reset = () => {
    player?.clear()
    framing = framed || start === 'world' ? 1 : 0
    fade = pending = 0
    enter(startZone, spawnPoint)
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Home' && !e.repeat) {
      e.preventDefault()
      reset()
    }
  })
  let elapsed = 0,
    last = 0,
    fade = 0,
    pending = 0
  const previousPoint = new T.Vector3(),
    previousLook = new T.Quaternion()
  let resting = 0
  reset()
  function frame(now) {
    const dt = Math.max(0, Math.min(cpu ? 0.24 : 0.125, last === 0 ? 0.05 : (now - last) / 1000))
    elapsed += dt
    last = now
    if (pending) {
      const spawn = { x: -25 * pending, z: 9, yaw: camera.rotation.y, pitch: camera.rotation.x }
      enter(zone + pending, spawn)
      pending = 0
      fade = 1
    }
    player.tick(dt)
    if (panoramic) {
      const p = camera.position
      world.cove.visible = Math.hypot(p.x + 26, p.z - 8) < 116
      if (start === 'world') {
        framing = 1 - clamp(Math.hypot(p.x - spawnPoint.x, p.z - spawnPoint.z) / 18)
        const fov = focalAngle()
        if (fov !== camera.fov) {
          camera.fov = fov
          camera.updateProjectionMatrix()
        }
      }
    }
    if (framed) {
      const distance = Math.hypot(camera.position.x - perch.x, camera.position.z - perch.z)
      const target = zone === 1 ? 1 - clamp(distance * 0.41) : 0
      framing += (target - framing) * (1 - Math.exp(-dt * 5))
      if (Math.abs(framing - target) < 0.001) framing = target
      const fov = focalAngle()
      if (camera.fov !== fov) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
    }
    if (world.rookery) {
      const visibility = clamp((1 - camera.position.z) / 11)
      world.rookery.visible = visibility > 0
      world.varnish.uniforms.approach.value = visibility
    }
    if (cpu) {
      const moved =
        previousPoint.distanceToSquared(camera.position) > 0.001 ||
        previousLook.angleTo(camera.quaternion) > 0.002
      resting = moved ? 0 : resting + dt
      const scale = elapsed <= 0.05 || resting > 0.34 ? fullScale : fastScale
      if (renderer.getPixelRatio() !== scale) renderer.setPixelRatio(scale)
      previousPoint.copy(camera.position)
      previousLook.copy(camera.quaternion)
    }
    const x = camera.position.x,
      dir = Math.sign(x)
    const canCross = !panoramic && zone + dir >= 0 && zone + dir <= 2
    const fog = canCross ? clamp((Math.abs(x) - 22) / 6.5) : 0
    if (!fade) {
      mist.style.background = zone === 0 || (zone === 1 && dir < 0) ? '#e1d7b9' : '#351e1c'
    }
    mist.style.opacity = Math.max(fade, fog * fog * (3 - 2 * fog))
    fade = Math.max(0, fade - dt * 0.72)
    if (fog === 1 && !fade) pending = dir
    input.sound.mix(camera, zone)
    world.uniforms.t.value = elapsed
    for (const fn of world.animate) fn(elapsed, camera.position)
    world.detailAt?.(camera.position, elapsed)
    world.perform?.(elapsed, camera.position)
    if (world.draw) world.draw(renderer, camera)
    else renderer.render(world.scene, camera)
  }
  renderer.setAnimationLoop(frame)
  frame(performance.now())
  canvas.dataset.loaded = 'true'
}
