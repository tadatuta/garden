import { displayProfile, phoneLaunch } from './world/resolution.js'
import { movement, remember, modes } from './world/mode.js'
import { worldClock } from './world/clock.js'
import { views, entrance } from './world/map.js'
import * as T from 'three'
import { framing } from './world/framing.js'
import { walker, ready } from './walker.js'
import { assemble } from './world/index.js'
import { loadPanels } from './world/paint.js'
import { loadLevels } from './world/reductions.js'

export async function game(canvas, input, start, angle) {
  let spawnPoint = entrance(start, angle)
  const gl = canvas.getContext('webgl2', {
    powerPreference: 'high-performance',
    alpha: false,
    antialias: false,
  })
  if (!gl) throw new Error('WebGL 2 недоступен. Включите аппаратное ускорение в браузере.')
  const renderer = new T.WebGLRenderer({ canvas, context: gl })
  const camera = new T.PerspectiveCamera(66, 1, 0.04, 320)
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software = !!debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const handheld =
    navigator.userAgentData?.mobile ||
    /Android|iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 &&
      matchMedia('(pointer: coarse)').matches &&
      Math.min(screen.width, screen.height) <= 1024)
  const launch = handheld ? phoneLaunch() : undefined
  const recovery = launch?.recovery ?? false
  const profile = displayProfile(software, handheld, recovery)
  const cpu = profile.lite
  // Large landscape files are strictly opt-in on desktop. Keep the
  // handset's progressive, section-by-section memory budget unchanged.
  const useBaked =
    typeof __GARDEN_BAKED__ !== 'undefined' &&
    __GARDEN_BAKED__ &&
    !handheld &&
    new URLSearchParams(location.search).get('geometry') === 'baked'
  const [panels, indices, baked] = await Promise.all([
    loadPanels(handheld),
    loadLevels(cpu),
    useBaked
      ? import('./world/landscape/load.js').then((m) => m.loadBaked(cpu)).catch(() => undefined)
      : undefined,
    ready,
  ])
  let fullScale, fastScale
  let lens = framing(start, spawnPoint)
  let presented = false
  function resize() {
    presented = false
    camera.aspect = innerWidth / innerHeight
    camera.fov = lens.angle(camera.aspect)
    camera.updateProjectionMatrix()
    const pixels = innerWidth * innerHeight
    fullScale = profile.resize(innerWidth, innerHeight, devicePixelRatio)
    fastScale = software ? Math.min(fullScale, Math.sqrt(133000 / pixels)) : fullScale
    renderer.setDrawingBufferSize(innerWidth, innerHeight, fullScale)
  }
  resize()
  window.addEventListener('resize', resize)
  const progress = document.querySelector('#arrival progress')
  const initial = movement()
  const stages = assemble(renderer, cpu, panels, indices, initial === 'still' ? 'near' : initial, {
    handheld,
    recovery,
    baked,
  })
  function checkContext() {
    if (gl.isContextLost())
      throw new Error('Браузер прервал работу WebGL. Закройте другие вкладки и обновите страницу.')
  }
  let state = stages.next()
  while (!state.done) {
    progress.value = state.value
    if (globalThis.scheduler?.yield) await globalThis.scheduler.yield()
    else await new Promise((resolve) => setTimeout(resolve, 8))
    checkContext()
    state = stages.next()
  }
  const world = state.value
  const clock = worldClock(world, initial)
  const animationButton = document.querySelector('[data-do="animation"]')
  function displayMode() {
    canvas.dataset.motion = world.motion
    animationButton.textContent = world.motion === 'still' ? 'Оживить мир' : 'Остановить мир'
  }
  function changePace(mode = world.motion === 'still' ? clock.running : 'still') {
    if (mode !== 'still' && mode !== clock.running) return
    clock.setStill(mode === 'still')
    remember(mode)
    const url = new URL(location.href)
    url.searchParams.set('motion', mode)
    history.replaceState(null, '', url)
    displayMode()
  }
  displayMode()
  input.onPace(changePace)
  world.step = input.sound.step
  world.pitSound = (x, z, kind, y) => input.sound.water(camera, x, z, kind, y)
  world.chime = (x, z, k, y, flat) => input.sound.ducat(camera, x, z, k, y, flat)
  cacheReflection(world)
  let player
  function cacheReflection(world) {
    // The reflector also retains its projection matrix. Invalidate on
    // orientation, parallax and projection changes as well as water time.
    let lastFov = 0,
      lastAspect = 0
    const reflect = world.water.onBeforeRender
    const lastPoint = new T.Vector3(999, 0, 0),
      lastLook = new T.Quaternion()
    let lastTime = -1
    world.water.onBeforeRender = function (...args) {
      if (
        lastFov !== camera.fov ||
        lastAspect !== camera.aspect ||
        lastPoint.distanceToSquared(camera.position) > (software ? 5 : cpu ? 0.04 : 0.0064) ||
        lastLook.angleTo(camera.quaternion) > (software ? 0.21 : cpu ? 0.044 : 0.012) ||
        elapsed - lastTime > (software ? 2.7 : cpu ? 0.098 : 0.047)
      ) {
        reflect.apply(this, args)
        lastLook.copy(camera.quaternion)
        lastPoint.copy(camera.position)
        lastFov = camera.fov
        lastAspect = camera.aspect
        lastTime = elapsed
      }
    }
  }
  const reset = () => {
    if (player) player.arrive(spawnPoint)
    else player = walker(world, camera, spawnPoint)
    input.bind(player)
    lens = framing(start, spawnPoint)
    camera.fov = lens.angle(camera.aspect)
    camera.updateProjectionMatrix()
    previousPoint.copy(camera.position)
    previousLook.setFromEuler(new T.Euler(spawnPoint.pitch, spawnPoint.yaw, 0, 'YXZ'))
    resting = 1
    canvas.dataset.zone = 'world'
    canvas.dataset.start = start
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyP' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat && !input.paused) {
      e.preventDefault()
      changePace()
    }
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
    if (!modes.includes(mode)) return
    if (mode !== world.motion && (mode === 'still' || mode === clock.running)) {
      changePace(mode)
      url.searchParams.set('motion', mode)
    }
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
  })
  // The compositor retains the presented frame. When the visitor stops
  // in the frozen world there is no reason to relight or redraw it.
  const stillPoint = new T.Vector3(),
    stillLook = new T.Quaternion()
  let stillFov = 0
  function frame(now) {
    if (input.paused && elapsed > 0) {
      last = now
      return
    }
    if (!software && last > 0 && world.motion !== 'still') {
      const ratio = profile.adapt((now - last) / 1000)
      if (ratio) renderer.setPixelRatio(ratio)
    }
    const dt = Math.max(0, Math.min(software ? 0.24 : 0.125, last === 0 ? 0.05 : (now - last) / 1000))
    elapsed += dt
    last = now
    player.tick(dt)
    const p = camera.position
    world.cove.visible = Math.hypot(p.x + 26, p.z - 8) < 116
    if (start === 'world' || spawnPoint.portraitAngle) {
      lens.move(p, dt)
      const fov = lens.angle(camera.aspect)
      if (fov !== camera.fov) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
    }
    if (
      world.motion === 'still' &&
      presented &&
      stillPoint.distanceToSquared(p) < 1e-10 &&
      stillLook.equals(camera.quaternion) &&
      stillFov === camera.fov
    ) {
      input.sound.mix(camera, world)
      return
    }
    presented = true
    stillPoint.copy(p)
    stillLook.copy(camera.quaternion)
    stillFov = camera.fov
    if (software) {
      const moved =
        previousPoint.distanceToSquared(camera.position) > 0.001 ||
        previousLook.angleTo(camera.quaternion) > 0.002
      resting = moved ? 0 : resting + dt
      const scale = world.motion === 'still' || elapsed <= 0.05 || resting > 0.34 ? fullScale : fastScale
      if (renderer.getPixelRatio() !== scale) renderer.setPixelRatio(scale)
      previousPoint.copy(camera.position)
      previousLook.copy(camera.quaternion)
    }
    world.detailAt?.(camera.position, elapsed)
    clock.tick(dt, p, () => input.sound.mix(camera, world))
    world.draw(renderer, camera)
  }
  frame(performance.now())
  checkContext()
  renderer.setAnimationLoop(frame)
  progress.value = progress.max
  canvas.dataset.loaded = 'true'
  // Give the GPU a chance to present the first submitted frames.
  if (launch) setTimeout(launch.finish, 1500)
}
