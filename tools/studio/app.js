import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createScene, keys } from '../lib/scene.js'
import { X, Z, base, views } from '../../src/world/map.js'
import { loadPanels } from '../../src/world/paint.js'
import { angles, framing } from '../lib/cameras.js'
import { overlay, inspector } from './overlay.js'
import { audition } from '../lib/audio.js'
import { reference } from '../lib/reference.js'

const el = (id) => document.getElementById(id)
const args = new URLSearchParams(location.search)
const key = args.get('scene') || 'throne'
const studioKey = 'garden-camera-' + key
const full = args.has('full')
const report = (text) => (el('status').textContent = text)
for (const name of keys) el('scene').add(new Option(views[name].name, name))
el('scene').value = key
el('detail').value = full ? 'full' : 'lite'
function navigate() {
  const query = new URLSearchParams({ scene: el('scene').value })
  if (el('detail').value === 'full') query.set('full', '1')
  location.search = query
}
el('scene').onchange = el('detail').onchange = navigate
el('walk').href = './?start=' + key
function toggle(id) {
  const on = el(id).getAttribute('aria-pressed') !== 'true'
  el(id).setAttribute('aria-pressed', on)
  return on
}
async function setup() {
  const canvas = el('frame')
  const draft = args.has('draft')
  const renderer = new T.WebGLRenderer({ canvas, antialias: !draft, preserveDrawingBuffer: true })
  renderer.setClearColor(0x263734)
  const camera = new T.PerspectiveCamera(47, 1, 0.017, 220)
  const orbit = new OrbitControls(camera, canvas)
  const w = createScene(key, {
    cpu: !full,
    panels: await loadPanels(),
    mode: args.get('motion') || 'near',
  })
  const { scene } = w
  if (draft) {
    // Keep skinning, instancing and animated vertex positions identical.
    const materials = new Set()
    scene.traverse((o) => {
      if (o.material?.vertexShader?.includes('wp,norm,tint,uvInk')) materials.add(o.material)
    })
    for (const material of materials)
      material.fragmentShader = `
      varying vec3 norm,tint;
      void main(){
        float diffuse=.57+.54*max(0.,dot(normalize(norm),normalize(vec3(-.6,.85,.51))));
        gl_FragColor=vec4(sqrt(max(vec3(0.),tint*diffuse)),1.);
      }`
  }
  const [u, v, h, d] = framing[key]
  const centre = new T.Vector3(X(u), Math.max(0, base(u, v)) + (key === 'throne' ? 5.8 : h), Z(v))
  const xyz = args.get('point')?.split(',').map(Number)
  const fault = xyz?.length === 3 && xyz.every(Number.isFinite) ? new T.Vector3(...xyz) : null
  let time = Number(args.get('time') || 0),
    playing = false,
    bones = false,
    hit
  const inspect = inspector(w, el('first'), el('second'), report)
  audition(w, el('voice'), el('listen'), report)
  reference(el('bosch'), key)
  let width = 0,
    height = 0
  function draw() {
    if (!width) return
    renderer.render(scene, camera)
    overlay(el('overlay'), camera, w, bones, hit ?? fault)
  }
  function seek(seconds) {
    time = Math.max(0, seconds)
    el('clock').max = Math.max(64, Math.ceil(time))
    el('clock').value = time
    el('time').value = time.toFixed(3)
    w.pose(time, camera.position)
    hit = null
    report(w.cast.length + ' фигур  ·  ' + time.toFixed(3) + ' с')
    draw()
  }
  function angle(name) {
    const [yaw, pitch] = angles[name]
    orbit.target.copy(fault ?? centre)
    camera.position
      .setFromSphericalCoords(fault ? 1.6 : key === 'throne' ? 16 : d, Math.PI / 2 - pitch, yaw)
      .add(orbit.target)
    orbit.update()
  }
  function play(active) {
    el('play').textContent = active ? 'Пауза' : 'Пуск'
    playing = active
  }
  function pauseAt(t) {
    play(false)
    seek(t)
  }
  function resize() {
    if (width === canvas.clientWidth && height === canvas.clientHeight) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!height || !width) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    draw()
  }
  for (const [i, name] of Object.keys(angles).entries()) {
    const button = document.createElement('button')
    button.textContent = ['Спереди', 'Слева', 'Сзади', 'Справа', 'Сверху', 'Снизу'][i]
    button.onclick = () => angle(name)
    el('views').insertBefore(button, el('store'))
  }
  el('compare').onclick = () => {
    el('plate').hidden = !toggle('compare')
  }
  el('play').onclick = () => play(!playing)
  el('back').onclick = () => pauseAt(time - 1 / 30)
  el('next').onclick = () => pauseAt(time + 1 / 30)
  el('time').onchange = (e) => pauseAt(Number(e.target.value))
  el('clock').oninput = (e) => pauseAt(Number(e.target.value))
  el('bones').onclick = () => {
    bones = toggle('bones')
    draw()
  }
  el('inspect').onclick = () => {
    play(false)
    hit = inspect()
    draw()
  }
  el('store').onclick = () => {
    localStorage.setItem(
      studioKey,
      JSON.stringify([camera.position.toArray(), orbit.target.toArray(), time])
    )
    report('Ракурс и время сохранены')
  }
  el('restore').onclick = () => {
    const saved = JSON.parse(localStorage.getItem(studioKey))
    if (!saved) return report('Сначала сохраните ракурс')
    camera.position.fromArray(saved[0])
    orbit.target.fromArray(saved[1])
    orbit.update()
    pauseAt(saved[2])
  }
  function snapshot() {
    const target = document.createElement('canvas')
    target.width = canvas.width
    target.height = canvas.height
    const ctx = target.getContext('2d')
    ctx.drawImage(canvas, 0, 0)
    ctx.drawImage(el('overlay'), 0, 0)
    return target.toDataURL('image/png')
  }
  el('shot').onclick = () => {
    const link = document.createElement('a')
    link.href = snapshot()
    link.download = key + '-' + time.toFixed(3) + '.png'
    link.click()
  }
  angle('front')
  seek(time)
  resize()
  orbit.addEventListener('change', draw)
  new ResizeObserver(resize).observe(el('stage'))
  let last = performance.now()
  function step(now) {
    if (playing) seek(time + Math.min(0.2, (now - last) / 1000) * Number(el('rate').value))
    last = now
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
  window.workshop = { angle, seek: pauseAt, snapshot, resize }
}
setup().catch((e) => {
  report(e.message)
  console.error(e)
  window.studioError = e.message
})
