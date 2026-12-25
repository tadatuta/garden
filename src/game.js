import { movement } from './world/mode.js'
import { views, entrance } from './world/map.js'
import * as T from 'three'
import { clamp, mix } from './paint.js'
import { walker, ready } from './walker.js'
import { assemble } from './world/index.js'
import { loadPanels } from './world/paint.js'
import { loadLevels } from './world/reductions.js'

export async function game(canvas, input, start, angle) {
  let spawnPoint = entrance(start, angle)
  const gl = canvas.getContext('webgl2', { powerPreference: 'high-performance' })
  if (!gl) throw new Error('WebGL 2 недоступен. Включите аппаратное ускорение в браузере.')
  const renderer = new T.WebGLRenderer({ canvas, context: gl })
  const camera = new T.PerspectiveCamera(66, 1, 0.04, 320)
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const cpu = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const [panels, indices] = await Promise.all([loadPanels(), loadLevels(cpu), ready])
  let fullScale, fastScale
  let framing = start === 'world' ? 1 : 0
  function focalAngle() {
    return mix(
      camera.aspect < 1 ? 81 : 62,
      Math.min(104, (2 * Math.atan(1.072 / camera.aspect) * 180) / Math.PI),
      framing
    )
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.fov = focalAngle()
    camera.updateProjectionMatrix()
    const pixels = innerWidth * innerHeight
    fullScale = Math.min(devicePixelRatio, 1.5, Math.sqrt((cpu ? 814000 : 2600000) / pixels))
    fastScale = cpu ? Math.min(fullScale, Math.sqrt(133000 / pixels)) : fullScale
    renderer.setPixelRatio(fullScale)
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  window.addEventListener('resize', resize)
  const progress = document.querySelector('#arrival progress')
  const stages = assemble(renderer, cpu, panels, indices, movement())
  let state = stages.next()
  while (!state.done) {
    progress.value = state.value
    if (globalThis.scheduler?.yield) await globalThis.scheduler.yield()
    else await new Promise((resolve) => setTimeout(resolve, 8))
    state = stages.next()
  }
  const world = state.value
  progress.value = 18
  world.step = input.sound.step
  world.cycle = new URLSearchParams(location.search).get('cycle') === '1'
  world.chime = (x, z, k) => input.sound.ducat(camera, x, z, k)
  if (cpu) cacheReflection(world)
  let player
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
  const reset = () => {
    player?.dispose()
    player = walker(world, camera, spawnPoint)
    input.bind(player)
    framing = start === 'world' ? 1 : 0
    previousPoint.copy(camera.position)
    previousLook.setFromEuler(new T.Euler(spawnPoint.pitch, spawnPoint.yaw, 0, 'YXZ'))
    resting = 1
    canvas.dataset.zone = 'world'
    canvas.dataset.start = start
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Home' && !e.repeat && !input.paused) {
      e.preventDefault()
      reset()
    }
  })
  let elapsed = 0,
    last = 0
  const previousPoint = new T.Vector3(),
    previousLook = new T.Quaternion()
  let resting = 0
  reset()
  input.onVisit(({ start: key, view, mode }) => {
    if (!Object.hasOwn(views, key)) return
    const url = new URL(location.href)
    url.searchParams.set('start', key)
    if (view) url.searchParams.set('view', view)
    else url.searchParams.delete('view')
    if (mode !== world.motion) {
      // Locomotion routes and the static shadow atlas depend on this mode.
      url.searchParams.set('motion', mode)
      location.assign(url)
      return
    }
    history.replaceState(null, '', url)
    start = key
    spawnPoint = entrance(key, view)
    reset()
    camera.fov = focalAngle()
    camera.updateProjectionMatrix()
  })
  function frame(now) {
    if (input.paused && elapsed > 0) {
      last = now
      return
    }
    const dt = Math.max(0, Math.min(cpu ? 0.24 : 0.125, last === 0 ? 0.05 : (now - last) / 1000))
    elapsed += dt
    last = now
    player.tick(dt)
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
    world.uniforms.t.value = elapsed
    for (const fn of world.animate) fn(elapsed, camera.position)
    world.detailAt?.(camera.position, elapsed)
    input.sound.mix(camera, world)
    world.perform(elapsed, camera.position)
    world.draw(renderer, camera)
  }
  renderer.setAnimationLoop(frame)
  frame(performance.now())
  canvas.dataset.loaded = 'true'
}
