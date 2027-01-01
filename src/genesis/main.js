import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/latin-500.css'
import './eden.css'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createGroup, lights } from './group.js'
import { unpack } from './soma.js'

const $ = (id) => document.getElementById(id)
const status = (msg) => {
  $('notice').hidden = !msg
  $('notice').textContent = msg
}
const params = new URLSearchParams(location.search)
const lite = params.get('quality') !== 'full'
const frames = {
  all: [512, 342.5, 0, 1],
  adam: [201, 293, 115, 4.6],
  creator: [527, 90, 0, 3.8],
  eve: [799, 181, 50, 4.4],
  blessing: [490, 221, 125, 5],
  hands: [655, 328, 90, 5.8],
  feet: [500, 626, 65, 3.8],
  knees: [359, 547, 110, 2.8],
  ankles: [889, 609, 8, 3.9],
}
const canvas = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  powerPreference: 'high-performance',
})
const gl = renderer.getContext()
const debug = gl.getExtension('WEBGL_debug_renderer_info')
const software = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
const studio = new T.Scene()
lights(studio)
const camera = new T.PerspectiveCamera(28, 1, 0.025, 400)
const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 400)
const controls = new OrbitControls(camera, canvas)
controls.minDistance = 0.45
controls.maxDistance = 65
controls.zoomSpeed = 1.1
const s = 8.4 / 635
const origin = new T.Vector3(-53.6 - 512 * s, 1 + 667 * s, 28.8)
const at = (x, y, z) => new T.Vector3(x, -y, z).multiplyScalar(s).add(origin)
const group = createGroup(unpack(await (await fetch('./genesis/soma.bin')).arrayBuffer()), lite)
group.scale.setScalar(s)
group.position.copy(origin)
studio.add(group)
const actors = group.userData.actors
let modelOnly = params.has('studio'),
  compare = params.has('compare'),
  walking = false
let audio,
  world,
  person,
  views,
  loading = '',
  paused = false,
  changed = true,
  clock = 0,
  last = 0,
  then = 0
let view = Object.hasOwn(frames, params.get('view')) ? params.get('view') : 'all'
const pan = new T.Vector2()
let split = 0.5,
  mag = 1
const pressed = (id, on) => $(id).setAttribute('aria-pressed', String(on))
function cut() {
  $('split').style.left = 100 * split + '%'
  $('original').style.clipPath = 'inset(0 ' + (100 - 100 * split) + '% 0 0)'
}
$('split').onpointerdown = (e) => e.currentTarget.setPointerCapture(e.pointerId)
$('split').onpointermove = (e) => {
  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
  split = T.MathUtils.clamp(e.clientX / innerWidth, 0.02, 0.98)
  cut()
}
const ratio = () => Math.min(innerWidth / 1140, innerHeight / (innerWidth < 760 ? 900 : 855))
function aim() {
  const [cx, cy, z, zoom] = frames[view]
  const x = cx + pan.x
  const y = cy + pan.y
  const pixels = ratio() * zoom * mag
  const ref = $('original').firstElementChild
  // Locate the full-resolution conservation detail in the painting crop.
  if (compare && pixels > 1.35 && !$('detail')) {
    const img = new Image()
    img.id = 'detail'
    img.alt = ''
    img.src = './genesis/detail.webp'
    $('original').append(img)
  }
  const detail = $('detail')
  if (detail) {
    const w = pixels / 6.477,
      h = pixels / 6.48
    Object.assign(detail.style, {
      width: 6400 * w + 'px',
      height: 5600 * h + 'px',
      left: innerWidth / 2 - x * pixels + 199.8 * w + 'px',
      top: innerHeight / 2 - y * pixels - 583.46 * h + 'px',
    })
  }
  Object.assign(ref.style, {
    width: 1024 * pixels + 'px',
    height: 685 * pixels + 'px',
    left: innerWidth / 2 - x * pixels + 'px',
    top: innerHeight / 2 - y * pixels + 'px',
  })
  const w = (innerWidth * s) / (2 * pixels),
    h = (innerHeight * s) / (2 * pixels)
  Object.assign(ortho, { left: -w, right: w, top: h, bottom: -h })
  ortho.position.copy(at(x, y, z))
  ortho.position.z += 30
  ortho.updateProjectionMatrix()
  const target = at(x, y, z)
  controls.target.copy(target)
  const distance = Math.min(21, h / Math.tan((28 * Math.PI) / 360))
  camera.fov = (2 * Math.atan(h / distance) * 180) / Math.PI
  camera.updateProjectionMatrix()
  const pitch = view === 'all' && world && !modelOnly ? 0.22 : 0
  camera.position.set(0, distance * Math.sin(pitch), distance * Math.cos(pitch)).add(target)
  controls.update()
  changed = true
}
function select() {
  if (person && !walking) person.clear()
  if (!walking && camera.fov !== 28) {
    camera.fov = 28
    camera.updateProjectionMatrix()
  }
  controls.enabled = !walking && !compare
  $('original').hidden = $('split').hidden = !compare
  $('destinations').hidden = !walking
  $('walk').textContent = walking ? 'К группе' : 'Прогулка'
  $('back').disabled = compare || walking
  $('studio').textContent = modelOnly ? 'В Рай' : 'Мастерская'
  pressed('walk', walking)
  pressed('studio', modelOnly && !compare)
  pressed('compare', compare)
  for (const button of document.querySelectorAll('[data-view]'))
    button.setAttribute('aria-pressed', !walking && button.dataset.view === view)
  const scene = world && !modelOnly && !compare ? world.scene : studio
  if (group.parent !== scene) scene.add(group)
  if (!modelOnly && !compare && !started) startWorld()
  status(walking ? 'WASD · F — полёт · Esc — к группе' : compare ? '' : modelOnly ? '' : loading)
  mag = 1
  pan.set(0, 0)
  split = 0.5
  cut()
  if (!walking) aim()
  changed = true
}
function resize() {
  renderer.setPixelRatio(software ? 0.8 : Math.min(devicePixelRatio, lite ? 1.5 : 2))
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  if (!walking) aim()
  changed = true
}
window.addEventListener('resize', resize)
controls.addEventListener('change', () => (changed = true))
for (const button of document.querySelectorAll('[data-view]'))
  button.onclick = () => {
    walking = false
    view = button.dataset.view
    select()
  }
$('studio').onclick = () => {
  modelOnly = !modelOnly
  compare = walking = false
  select()
}
$('compare').onclick = () => {
  walking = false
  compare = !compare
  select()
}
$('nature').onclick = async () => {
  const button = $('nature')
  const on = button.getAttribute('aria-pressed') !== 'true'
  button.disabled = true
  try {
    if (!audio) audio = await (await import('./nature.js')).nature()
    await audio.enable(on && !paused, !on)
    pressed('nature', on)
  } catch (e) {
    status('Звуки природы недоступны.')
    console.error(e)
  } finally {
    button.disabled = false
  }
}
$('bones').onclick = () => {
  for (const a of actors) a.helper.visible = !a.helper.visible
  pressed('bones', actors[0].helper.visible)
  changed = true
}
$('back').onclick = () => {
  camera.position
    .sub(controls.target)
    .applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI)
    .add(controls.target)
  controls.update()
}
$('pause').onclick = () => {
  paused = !paused
  $('pause').textContent = paused ? '▷' : 'Ⅱ'
  pressed('pause', paused)
  if ($('nature').getAttribute('aria-pressed') === 'true') audio.enable(!paused)
  changed = true
}
// Move the painting and the orthographic camera together, leaving the
// comparison divider fixed. Deltas are measured in panel coordinates.
const pointer = new T.Vector2()
canvas.addEventListener('pointerdown', (event) => {
  if (!compare || !event.isPrimary || event.button !== 0) return
  canvas.setPointerCapture(event.pointerId)
  pointer.set(event.clientX, event.clientY)
})
canvas.addEventListener('pointermove', (event) => {
  if (!compare || !event.isPrimary || !canvas.hasPointerCapture(event.pointerId)) return
  const [x, y, , zoom] = frames[view]
  const pixels = ratio() * zoom * mag
  pan.x = T.MathUtils.clamp(pan.x + (pointer.x - event.clientX) / pixels, -x, 1024 - x)
  pan.y = T.MathUtils.clamp(pan.y + (pointer.y - event.clientY) / pixels, -y, 685 - y)
  pointer.set(event.clientX, event.clientY)
  aim()
})
function zoom(factor) {
  if (compare) {
    mag = T.MathUtils.clamp(mag * factor, 0.5, 9)
    aim()
  } else if (walking) {
    camera.fov = T.MathUtils.clamp(camera.fov / factor, 15, 85)
    camera.updateProjectionMatrix()
  } else {
    camera.position.sub(controls.target).divideScalar(factor).add(controls.target)
    controls.update()
  }
}
$('zoomIn').onclick = () => zoom(1.35)
$('zoomOut').onclick = () => zoom(1 / 1.35)
canvas.addEventListener(
  'wheel',
  (e) => {
    if (compare || walking) {
      e.preventDefault()
      zoom(Math.exp(-e.deltaY * 0.001))
    }
  },
  { passive: false }
)
async function travel(key) {
  if (!world) return
  walking = true
  modelOnly = compare = false
  select()
  const spawn = views[key] ?? views.creation
  $('destinations').value = key
  camera.fov = 64
  camera.updateProjectionMatrix()
  if (!person) {
    const { walker, ready } = await import('../walker.js')
    await ready
    person = walker(world, camera, spawn)
  } else person.arrive(spawn)
  canvas.focus()
}
function returnHome() {
  walking = false
  camera.fov = 28
  camera.updateProjectionMatrix()
  view = 'all'
  select()
}
$('walk').onclick = () => (walking ? returnHome() : travel('creation'))
$('destinations').onchange = (e) => travel(e.target.value)
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    compare = false
    returnHome()
  }
  if (!walking || !person) return
  if (e.code === 'KeyF' && !e.repeat) person.toggleFlight()
  if (e.code === 'KeyC' && !e.repeat) person.toggleCrouch()
  person.keys.add(e.code)
})
window.addEventListener('keyup', (e) => person?.keys.delete(e.code))
window.addEventListener('blur', () => person?.clear())
canvas.addEventListener('pointermove', (e) => {
  if (walking && e.buttons) person?.turn(e.movementX * 0.003, e.movementY * 0.003)
})
function draw(ms) {
  requestAnimationFrame(draw)
  const dt = Math.min(0.1, (ms - then) * 0.001)
  then = ms
  if (walking && person) {
    const was = camera.position.clone(),
      rotation = camera.quaternion.clone()
    person.tick(dt)
    changed ||=
      was.distanceToSquared(camera.position) > 1e-6 || rotation.angleTo(camera.quaternion) > 1e-6
  }
  if (!paused) clock += dt
  if (!changed && (paused || ms - last < 40 || (!world && !compare && !modelOnly))) return
  if (
    (ms - last >= 40 || !last) &&
    (!walking || camera.position.distanceToSquared(at(512, 343, 0)) < 900)
  ) {
    if (!paused) group.userData.update(clock)
    last = ms
  }
  if (group.parent === studio) renderer.render(studio, compare ? ortho : camera)
  else {
    const eye = camera.position
    world.uniforms.time.value = clock
    for (const animate of world.animate) animate(clock, eye)
    world.perform(clock, eye)
    world.detailAt(eye, clock)
    world.shadowFocus = walking ? null : controls.target
    world.draw(renderer, camera)
  }
  audio?.update(clock, camera, world)
  changed = false
  document.body.dataset.mode = walking ? 'walk' : compare ? 'compare' : 'orbit'
  document.body.dataset.ready = group.parent === studio ? 'studio' : 'eden'
}
let started = false
resize()
select()
requestAnimationFrame(draw)
async function load() {
  const { landscape } = await import('./landscape.js')
  const result = await landscape(renderer, lite, (step) => {
    loading = 'Загружаем Рай · ' + Math.round((step * 100) / 18) + '%'
    if (!modelOnly && !compare) status(loading)
  })
  world = result.w
  views = {
    creation: { name: 'Рай · Сотворение Евы', x: -55.35, z: 37.2, yaw: -0.205, pitch: 0.3 },
    ...result.views,
  }
  for (const [key, item] of Object.entries(views)) $('destinations').add(new Option(item.name, key))
  lights(world.scene)
  for (const [x, z, r] of [
    [210, 108, 0.87],
    [335, 128, 0.58],
    [456, 70, 0.55],
    [538, 0, 1.45],
    [797, 40, 0.89],
    [867, 0, 0.6],
  ]) {
    const point = at(x, 0, z)
    world.block(point.x, point.z, r)
  }
  $('walk').disabled = false
  loading = ''
  if (!modelOnly && !compare) select()
  if (
    params.get('start') &&
    params.get('start') !== 'creation' &&
    Object.hasOwn(views, params.get('start'))
  )
    await travel(params.get('start'))
}
function startWorld() {
  started = true
  loading = 'Загружаем Рай…'
  load().catch((e) => {
    console.error(e)
    started = false
    modelOnly = true
    select()
    status('Пейзаж не загрузился. Нажмите «В Рай» для повтора.')
  })
}
