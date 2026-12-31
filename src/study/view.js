import './view.css'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { worldClock } from '../world/clock.js'
import { adapt } from './pose.js'

const $ = (id) => document.getElementById(id)
const stage = $('stage'),
  canvas = document.querySelector('canvas')
if (!canvas.getContext('webgl2', { antialias: true, alpha: true })) {
  $('notice').textContent = 'Для просмотра включите WebGL 2 в браузере.'
  throw new Error('WebGL 2 недоступен')
}
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(2, devicePixelRatio))
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(29, 1, 0.025, 30)
const controls = new OrbitControls(camera, canvas)
controls.minDistance = 0.31
controls.maxDistance = 8
controls.maxPolarAngle = Math.PI * 0.87
controls.minPolarAngle = 0.16
controls.enablePan = false
controls.autoRotateSpeed = 1.45
scene.add(new T.HemisphereLight(0xfff7e9, 0xffe4db, 1.25))
for (const [tone, power, x, y, z] of [
  [0xffedda, 2.25, -2, 3, 3],
  [0xc6ddff, 0.79, 2, 0.75, 1],
  [0xffd59c, 2.35, 2, 2, -2],
]) {
  const light = new T.DirectionalLight(tone, power)
  light.position.set(x, y, z)
  scene.add(light)
}
const shadow = new T.Mesh(
  new T.PlaneGeometry(1.45, 0.85),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 p;void main(){gl_FragColor=vec4(.04,.055,.045,.61*exp(-19.*dot(p,p)));}',
  })
)
shadow.rotation.x = -Math.PI / 2
scene.add(shadow)
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const providers = { humanforge: 'HumanForge', rocketbox: 'Rocketbox' }
const query = new URLSearchParams(location.search)
const data = await fetch('./study/models.json').then((r) => r.json())
const initial = data.includes(query.get('model')) ? query.get('model') : data[0]
let model = initial,
  person = query.get('person') === 'woman' ? 'woman' : 'man',
  lens = 'face',
  set = 'studio'
let active,
  token = 0,
  t = 2.58,
  playing = true,
  previous = 0,
  dirty = true
let bones = false,
  wire = false
const cache = new Map()
const select = (id, value) => {
  for (const b of $(id).querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.value === value))
}
for (const id of data) {
  const b = document.createElement('button')
  b.value = id
  b.textContent = providers[id]
  $('models').append(b)
}
function frame() {
  if (!active) return
  const h = active.height
  const eye = active.eye
  const [y, height] =
    lens === 'face'
      ? [eye - 0.049 * h, 0.323 * h]
      : lens === 'bust'
        ? [0.751 * h, 0.665 * h]
        : [0.52 * h, 1.38 * h]
  const distance =
    (height / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))) * Math.max(1, 0.87 / camera.aspect)
  controls.target.set(0, y, 0)
  camera.position.set(-0.16 * distance, y + 0.035 * distance, 0.988 * distance)
  controls.update()
  dirty = true
}
function resize() {
  const w = stage.clientWidth,
    h = stage.clientHeight
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  frame()
}
new ResizeObserver(resize).observe(stage)
resize()
function updateTools() {
  if (!active) return
  active.helper.visible = bones
  active.root.traverse((o) => {
    if (o.isMesh) o.material.wireframe = wire
  })
  dirty = true
}
async function load(id) {
  const response = await fetch('./study/' + id + '.glb')
  if (!response.ok) throw Error('Не удалось загрузить ' + id)
  const bytes = await response.arrayBuffer()
  const { scene: root } = await loader.parseAsync(bytes, '')
  root.updateMatrixWorld()
  const box = new T.Box3().setFromObject(root, true)
  root.position.y -= box.min.y
  root.updateMatrixWorld()
  const pose = adapt(root)
  const helper = new T.SkeletonHelper(root)
  helper.material.depthTest = false
  helper.renderOrder = 10
  const eye = pose.head.getWorldPosition(new T.Vector3()).y + 0.087
  const height = box.max.y - box.min.y
  const [triangles, count, shapes, draws] = pose.stats
  const stats = [
    [triangles.toLocaleString('ru-RU'), 'треугольников'],
    [count, 'костей'],
    [shapes, 'форм лица'],
    [(bytes.byteLength / 1e6).toFixed(2).replace('.', ',') + ' МБ', 'размер GLB'],
  ]
  return { root, helper, pose, stats, height, eye, draws }
}
async function change() {
  const request = ++token
  select('models', model)
  select('person', person)
  const id = model + '/' + person
  $('notice').textContent = 'Загружаем модель…'
  try {
    if (!cache.has(id)) cache.set(id, load(id))
    const next = await cache.get(id)
    if (request !== token) return
    // Keep the same angle and relative zoom across different heights.
    const offset = active
      ? camera.position
          .clone()
          .sub(controls.target)
          .multiplyScalar(next.height / active.height)
      : null
    if (active) scene.remove(active.root, active.helper)
    active = next
    scene.add(next.root, next.helper)
    $('stats').innerHTML = next.stats
      .map(([n, k]) => '<div><b>' + n + '</b><span>' + k + '</span></div>')
      .join('')
    $('title').textContent = providers[model]
    $('notice').textContent = ''
    history.replaceState(null, '', '?model=' + model + '&person=' + person)
    next.pose.play(t)
    updateTools()
    frame()
    if (offset) {
      camera.position.copy(controls.target).add(offset)
      controls.update()
    }
  } catch (e) {
    cache.delete(id)
    if (request === token) $('notice').textContent = 'Ошибка загрузки. ' + e.message
    console.error(e)
  }
}
for (const id of ['models', 'person', 'lens', 'set'])
  $(id).onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    select(id, b.value)
    if (id === 'models') {
      model = b.value
      change()
    }
    if (id === 'person') {
      person = b.value
      change()
    }
    if (id === 'lens') {
      lens = b.value
      frame()
    }
    if (id === 'set') {
      set = b.value
      stage.classList.toggle('garden', set === 'garden')
    }
  }
select('lens', lens)
select('set', set)
function toggle(id, act) {
  $(id).onclick = () => {
    const state = $(id).getAttribute('aria-pressed') !== 'true'
    $(id).setAttribute('aria-pressed', state)
    act(state)
    updateTools()
  }
}
toggle('wire', (s) => (wire = s))
toggle('bones', (s) => (bones = s))
toggle('spin', (s) => (controls.autoRotate = s))
$('reset').onclick = frame
$('expand').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen()
if (!document.fullscreenEnabled) $('expand').style.display = 'none'
function pause(stop) {
  playing = !stop
  $('glyph').setAttribute('d', playing ? 'M8 5v14m8-14v14' : 'M7 5l11 7-11 7z')
  $('play').setAttribute('aria-label', playing ? 'Пауза' : 'Пуск')
}
$('play').onclick = () => pause(playing)
$('key').onclick = () => {
  pause(true)
  t = 2.58
  lens = 'bust'
  select('lens', lens)
  frame()
}
$('seek').oninput = (e) => {
  pause(true)
  t = +e.target.value
  dirty = true
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && e.target === canvas) {
    e.preventDefault()
    pause(playing)
  }
})
controls.addEventListener('change', () => (dirty = true))
// Use the game's still-frame behaviour and common motion clock. GLB
// bones are driven by the same absolute pose function after a seek.
let lastClock = 0
const clock = worldClock(
  {
    uniforms: { t: { value: 0 } },
    animate: [
      (elapsed) => {
        t = (t + elapsed - lastClock) % 13
        lastClock = elapsed
      },
    ],
    perform() {},
  },
  'posed'
)
function draw(now) {
  const dt = previous ? Math.min(0.25, (now - previous) / 1000) : 0
  previous = now
  controls.update(dt)
  if (!active || (!dirty && !playing)) return
  clock.setStill(!playing)
  clock.tick(dt, camera.position, () => {})
  active.pose.play(t)
  $('time').textContent = t.toFixed(1).replace('.', ',')
  $('seek').value = t
  renderer.render(scene, camera)
  dirty = false
}
change()
renderer.setAnimationLoop(draw)
